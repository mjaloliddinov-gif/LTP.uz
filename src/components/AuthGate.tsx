"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { errorText, useI18n } from "@/lib/i18n";
import { isConfigured, supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { Btn, Card, Header, inputCls } from "./Header";

// O'qituvchi sahifalarini himoyalaydi: kirmagan bo'lsa, kirish formasini ko'rsatadi
export function AuthGate({ children }: { children: (user: User) => React.ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  if (loading) return <Header />;
  if (!isConfigured())
    return (
      <>
        <Header />
        <p className="mx-auto max-w-md rounded-lg bg-red-100 p-3 text-center font-bold text-red-700">{t.err_config}</p>
      </>
    );
  if (!user) return <LoginForm />;
  return (
    <>
      <Header right={<Btn variant="ghost" className="py-1 text-sm" onClick={() => supabase().auth.signOut()}>{t.signOut}</Btn>} />
      {children(user)}
    </>
  );
}

function LoginForm() {
  const { t } = useI18n();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const sb = supabase();
    const res =
      mode === "in"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/dashboard` } });
    setBusy(false);
    if (res.error) return setMsg(errorText(t, res.error));
    if (mode === "up" && !res.data.session) setMsg(t.checkEmail);
  }

  return (
    <>
      <Header />
      <div className="flex justify-center px-4 pt-8">
        <Card className="w-full max-w-sm">
          <form onSubmit={submit} className="flex flex-col gap-3">
            <h1 className="text-center text-2xl font-black">{t.teacherLogin}</h1>
            <input className={inputCls} type="email" placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input
              className={inputCls}
              type="password"
              placeholder={t.password}
              value={password}
              minLength={6}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {msg && <p className="rounded-lg bg-amber-100 p-2 text-center font-bold">{msg}</p>}
            <Btn type="submit" disabled={busy}>
              {mode === "in" ? t.signIn : t.signUp}
            </Btn>
            <button type="button" className="text-sm font-bold underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
              {mode === "in" ? `${t.noAccount} ${t.signUp}` : `${t.haveAccount} ${t.signIn}`}
            </button>
          </form>
        </Card>
      </div>
    </>
  );
}
