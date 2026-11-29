"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Card, inputCls } from "@/components/Header";
import { errorText, useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { DEFAULT_GOAL, MODES, type Game, type Mode } from "@/lib/types";

const MODE_ICON: Record<Mode, string> = { karvon: "🐫", bozor: "🪙", qala: "🏰" };

function Setup({ setId }: { setId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("karvon");
  const [goal, setGoal] = useState(DEFAULT_GOAL.karvon);
  const [minutes, setMinutes] = useState<string>("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    const mins = Number(minutes);
    const { data, error } = await supabase().rpc("create_game", {
      p_set_id: setId,
      p_mode: mode,
      p_goal: mode === "bozor" ? 20 : goal,
      p_duration_sec: mins > 0 ? Math.round(mins * 60) : mode === "bozor" ? 600 : null,
    });
    setBusy(false);
    if (error) return setError(errorText(t, error));
    router.push(`/host?g=${(data as Game).id}`);
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-16">
      <Link href={`/sets/${setId}`} className="font-bold underline">
        ← {t.back}
      </Link>
      <h1 className="text-3xl font-black">{t.chooseMode}</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        {MODES.map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setGoal(DEFAULT_GOAL[m]);
            }}
            aria-pressed={mode === m}
            className={`rounded-2xl border-2 border-indigo-900 p-4 text-left shadow-[0_4px_0_#312e81] ${mode === m ? "bg-indigo-600 text-white" : "bg-white"}`}
          >
            <span className="text-4xl" aria-hidden>
              {MODE_ICON[m]}
            </span>
            <p className="mt-1 text-xl font-black">{t[`${m}Name`]}</p>
            <p className="text-sm font-semibold">{t[`${m}Desc`]}</p>
          </button>
        ))}
      </div>
      <Card className="grid gap-3 sm:grid-cols-2">
        {mode !== "bozor" && (
          <label className="flex flex-col gap-1 font-bold">
            {t.goal} ({mode === "karvon" ? t.steps : t.bricks})
            <input type="number" min={5} max={200} className={inputCls} value={goal} onChange={(e) => setGoal(Math.min(200, Math.max(5, Number(e.target.value) || 5)))} />
          </label>
        )}
        <label className="flex flex-col gap-1 font-bold">
          {t.duration}
          <input
            type="number"
            min={1}
            max={60}
            placeholder={mode === "bozor" ? "10" : "—"}
            className={inputCls}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
      </Card>
      {error && <p className="rounded-lg bg-red-100 p-2 font-bold text-red-700">{error}</p>}
      <Btn onClick={create} disabled={busy} className="text-xl">
        {t.createGame}
      </Btn>
    </main>
  );
}

export default function HostSetup() {
  const { id } = useParams<{ id: string }>();
  return <AuthGate>{() => <Setup setId={id} />}</AuthGate>;
}
