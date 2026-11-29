"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Card, inputCls } from "@/components/Header";
import { errorText, useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import type { QuizSet } from "@/lib/types";

function Sets({ user }: { user: User }) {
  const { t } = useI18n();
  const router = useRouter();
  const [sets, setSets] = useState<(QuizSet & { questions: { count: number }[] })[] | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase()
      .from("quiz_sets")
      .select("*, questions(count)")
      .order("updated_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(errorText(t, error));
        setSets((data as typeof sets) ?? []);
      });
  }, [t]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase().from("quiz_sets").insert({ title: title.trim(), owner_id: user.id }).select().single();
    if (error) return setError(errorText(t, error));
    router.push(`/sets/${data.id}`);
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-16">
      <h1 className="text-3xl font-black">{t.mySets}</h1>
      <Card>
        <form onSubmit={create} className="flex flex-col gap-2 sm:flex-row">
          <input className={inputCls} placeholder={t.setTitle} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
          <Btn type="submit">{t.newSet}</Btn>
        </form>
      </Card>
      {error && <p className="rounded-lg bg-red-100 p-2 font-bold text-red-700">{error}</p>}
      {sets && sets.length === 0 && <p className="font-bold">{t.empty}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sets?.map((s) => (
          <Card key={s.id} className="flex flex-col gap-2">
            <h2 className="text-xl font-black">{s.title}</h2>
            <p className="text-sm font-bold text-indigo-700">
              {t.questions}: {s.questions?.[0]?.count ?? 0}
            </p>
            <div className="mt-auto flex gap-2">
              <Link href={`/sets/${s.id}`} className="flex-1">
                <Btn variant="ghost" className="w-full">{t.edit}</Btn>
              </Link>
              <Link href={`/sets/${s.id}/host`} className="flex-1">
                <Btn className="w-full">{t.host}</Btn>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </main>
  );
}

export default function Dashboard() {
  return <AuthGate>{(user) => <Sets user={user} />}</AuthGate>;
}
