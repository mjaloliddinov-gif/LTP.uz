"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Card, inputCls } from "@/components/Header";
import { errorText, useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import type { Question, QuizSet } from "@/lib/types";

type Draft = Omit<Question, "id" | "set_id" | "position"> & { id?: string; key: string };

const newDraft = (): Draft => ({
  key: crypto.randomUUID(),
  text: "",
  image_url: null,
  choices: ["", "", "", ""],
  correct_index: 0,
  time_limit: 20,
});

function Editor({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [set, setSet] = useState<QuizSet | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = supabase();
    Promise.all([
      sb.from("quiz_sets").select("*").eq("id", id).single(),
      sb.from("questions").select("*").eq("set_id", id).order("position"),
    ]).then(([s, q]) => {
      if (s.error) return setStatus(errorText(t, s.error));
      setSet(s.data as QuizSet);
      const qs = (q.data as Question[]) ?? [];
      setDrafts(qs.length ? qs.map((x) => ({ ...x, key: x.id })) : [newDraft()]);
    });
  }, [id, t]);

  const update = (key: string, patch: Partial<Draft>) =>
    setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...patch } : d)));

  async function save() {
    if (!set) return;
    setBusy(true);
    setStatus("");
    const sb = supabase();
    try {
      const r1 = await sb.from("quiz_sets").update({ title: set.title, description: set.description }).eq("id", id);
      if (r1.error) throw r1.error;
      if (removed.length) {
        const r2 = await sb.from("questions").delete().in("id", removed);
        if (r2.error) throw r2.error;
      }
      const rows = drafts
        .map((d) => ({ ...d, choices: d.choices.map((c) => c.trim()) }))
        .filter((d) => d.text.trim() && d.choices.filter(Boolean).length >= 2)
        .map((d, i) => {
          // Bo'sh javoblarni olib tashlab, to'g'ri javob indeksini moslash
          const correctText = d.choices[d.correct_index];
          const choices = d.choices.filter(Boolean);
          const correct = Math.max(0, choices.indexOf(correctText));
          return {
            ...(d.id ? { id: d.id } : {}),
            set_id: id,
            position: i,
            text: d.text.trim(),
            image_url: d.image_url?.trim() || null,
            choices,
            correct_index: correct,
            time_limit: d.time_limit,
          };
        });
      const existing = rows.filter((r) => "id" in r);
      const fresh = rows.filter((r) => !("id" in r));
      if (existing.length) {
        const r3 = await sb.from("questions").upsert(existing);
        if (r3.error) throw r3.error;
      }
      if (fresh.length) {
        const r4 = await sb.from("questions").insert(fresh);
        if (r4.error) throw r4.error;
      }
      const q = await sb.from("questions").select("*").eq("set_id", id).order("position");
      setDrafts(((q.data as Question[]) ?? []).map((x) => ({ ...x, key: x.id })));
      setRemoved([]);
      setStatus(t.saved);
    } catch (e) {
      setStatus(errorText(t, e));
    }
    setBusy(false);
  }

  async function removeSet() {
    if (!confirm(`${t.delete}?`)) return;
    await supabase().from("quiz_sets").delete().eq("id", id);
    router.push("/dashboard");
  }

  if (!set) return <p className="px-4 font-bold">{status || "…"}</p>;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-32">
      <Link href="/dashboard" className="font-bold underline">
        ← {t.back}
      </Link>
      <Card className="flex flex-col gap-2">
        <input
          className={`${inputCls} text-2xl font-black`}
          value={set.title}
          aria-label={t.setTitle}
          maxLength={120}
          onChange={(e) => setSet({ ...set, title: e.target.value })}
        />
        <textarea
          className={inputCls}
          placeholder={t.description}
          value={set.description}
          onChange={(e) => setSet({ ...set, description: e.target.value })}
        />
      </Card>

      {drafts.map((d, qi) => (
        <Card key={d.key} className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-black">#{qi + 1}</span>
            <button
              className="text-sm font-bold text-red-700 underline"
              onClick={() => {
                if (d.id) setRemoved((r) => [...r, d.id!]);
                setDrafts((ds) => ds.filter((x) => x.key !== d.key));
              }}
            >
              {t.delete}
            </button>
          </div>
          <textarea
            className={inputCls}
            placeholder={t.questionText}
            value={d.text}
            maxLength={500}
            onChange={(e) => update(d.key, { text: e.target.value })}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            {d.choices.map((c, ci) => (
              <label key={ci} className={`flex items-center gap-2 rounded-xl border-2 p-1 pl-2 ${d.correct_index === ci ? "border-green-600 bg-green-50" : "border-transparent"}`}>
                <input
                  type="radio"
                  name={`correct-${d.key}`}
                  checked={d.correct_index === ci}
                  onChange={() => update(d.key, { correct_index: ci })}
                  aria-label={t.correct}
                  className="size-5 accent-green-600"
                />
                <input
                  className={inputCls}
                  placeholder={`${t.choice} ${ci + 1}`}
                  value={c}
                  maxLength={200}
                  onChange={(e) => update(d.key, { choices: d.choices.map((x, i) => (i === ci ? e.target.value : x)) })}
                />
              </label>
            ))}
          </div>
          {d.choices.length < 4 && (
            <button className="self-start text-sm font-bold underline" onClick={() => update(d.key, { choices: [...d.choices, ""] })}>
              + {t.addChoice}
            </button>
          )}
          <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
            <input
              className={inputCls}
              placeholder={t.imageUrl}
              value={d.image_url ?? ""}
              onChange={(e) => update(d.key, { image_url: e.target.value })}
            />
            <label className="flex items-center gap-2 text-sm font-bold">
              {t.timeLimit}
              <input
                type="number"
                min={5}
                max={120}
                className={inputCls}
                value={d.time_limit}
                onChange={(e) => update(d.key, { time_limit: Math.min(120, Math.max(5, Number(e.target.value) || 20)) })}
              />
            </label>
          </div>
        </Card>
      ))}

      <Btn variant="ghost" onClick={() => setDrafts((ds) => [...ds, newDraft()])}>
        + {t.addQuestion}
      </Btn>

      <div className="fixed inset-x-0 bottom-0 border-t-2 border-indigo-900 bg-white/95 p-3">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <Btn onClick={save} disabled={busy} className="flex-1">
            {t.save}
          </Btn>
          <Link href={`/sets/${id}/host`} className="flex-1">
            <Btn variant="ghost" className="w-full">{t.host}</Btn>
          </Link>
          <Btn variant="danger" onClick={removeSet}>
            {t.delete}
          </Btn>
        </div>
        {status && <p className="mx-auto mt-1 max-w-3xl text-center text-sm font-bold">{status}</p>}
      </div>
    </main>
  );
}

export default function SetPage() {
  const { id } = useParams<{ id: string }>();
  return <AuthGate>{() => <Editor id={id} />}</AuthGate>;
}
