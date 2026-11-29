"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Btn, Card, Header, inputCls } from "@/components/Header";
import { AVATARS, Zukko } from "@/components/Zukko";
import { errorText, useI18n } from "@/lib/i18n";
import { isConfigured, supabase } from "@/lib/supabase";
import type { PlayerSession } from "@/lib/types";

function JoinForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState<string>(AVATARS[0].id);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = params.get("code");
    if (c) setCode(c.replace(/\D/g, "").slice(0, 6));
    try {
      const n = localStorage.getItem("zukko-nick");
      const a = localStorage.getItem("zukko-avatar");
      if (n) setNickname(n);
      if (a) setAvatar(a);
    } catch {}
  }, [params]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isConfigured()) return setError(t.err_config);
    setBusy(true);
    const { data, error } = await supabase().rpc("join_game", {
      p_code: code.trim(),
      p_nickname: nickname.trim(),
      p_avatar: avatar,
    });
    setBusy(false);
    if (error) return setError(errorText(t, error));
    const session = data as PlayerSession;
    try {
      localStorage.setItem(`zukko-player-${session.game_id}`, JSON.stringify(session));
      localStorage.setItem("zukko-nick", nickname.trim());
      localStorage.setItem("zukko-avatar", avatar);
    } catch {}
    router.push(`/play?g=${session.game_id}`);
  }

  return (
    <Card className="w-full max-w-md">
      <form onSubmit={join} className="flex flex-col gap-3">
        <h1 className="text-center text-2xl font-black">{t.joinTitle}</h1>
        <input
          className={`${inputCls} text-center text-3xl font-black tracking-[0.3em]`}
          inputMode="numeric"
          autoComplete="off"
          placeholder={t.codePlaceholder}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          required
          minLength={6}
        />
        <input
          className={inputCls}
          placeholder={t.nicknamePlaceholder}
          value={nickname}
          maxLength={24}
          onChange={(e) => setNickname(e.target.value)}
          required
        />
        <p className="text-sm font-bold">{t.chooseAvatar}</p>
        <div className="grid grid-cols-4 gap-2">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a.id}
              onClick={() => setAvatar(a.id)}
              aria-pressed={avatar === a.id}
              className={`flex justify-center rounded-xl border-2 p-1 ${avatar === a.id ? "border-indigo-600 bg-indigo-100" : "border-transparent"}`}
            >
              <Zukko avatar={a.id} size={56} />
            </button>
          ))}
        </div>
        {error && <p className="rounded-lg bg-red-100 p-2 text-center font-bold text-red-700">{error}</p>}
        <Btn type="submit" disabled={busy || code.length !== 6 || !nickname.trim()} className="text-xl">
          {t.join}
        </Btn>
      </form>
    </Card>
  );
}

export default function Home() {
  const { t } = useI18n();
  return (
    <main className="flex min-h-dvh flex-col">
      <Header
        right={
          <Link href="/dashboard" className="hidden text-sm font-bold text-indigo-900 underline sm:inline">
            {t.teacherLogin}
          </Link>
        }
      />
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-10">
        <p className="text-center text-lg font-bold text-indigo-800">{t.tagline}</p>
        <Suspense>
          <JoinForm />
        </Suspense>
        <Link href="/dashboard" className="font-bold text-indigo-900 underline sm:hidden">
          {t.teacherLogin}
        </Link>
      </div>
    </main>
  );
}
