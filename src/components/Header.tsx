"use client";

import Link from "next/link";
import { LANGS, useI18n, type Lang } from "@/lib/i18n";
import { Logo } from "./Zukko";

export function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <select
      aria-label="Til / Язык / Language"
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
      className="rounded-full border-2 border-indigo-900 bg-white px-3 py-1 text-sm font-bold text-indigo-900"
    >
      {LANGS.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  );
}

export function Header({ right }: { right?: React.ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4">
      <Link href="/" aria-label="Zukko">
        <Logo size={36} />
      </Link>
      <div className="flex items-center gap-2">
        {right}
        <LangSwitch />
      </div>
    </header>
  );
}

export function Btn({
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const styles = {
    primary: "bg-indigo-600 text-white border-indigo-900 hover:bg-indigo-500",
    ghost: "bg-white text-indigo-900 border-indigo-900 hover:bg-indigo-50",
    danger: "bg-white text-red-700 border-red-700 hover:bg-red-50",
  }[variant];
  return (
    <button
      {...props}
      className={`rounded-xl border-2 border-b-4 px-4 py-2 font-extrabold transition active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export function Card({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={`rounded-2xl border-2 border-indigo-900 bg-white p-4 shadow-[0_4px_0_#312e81] ${className}`} />;
}

export const inputCls =
  "w-full rounded-xl border-2 border-indigo-900 bg-white px-3 py-2 text-lg text-slate-900 outline-none focus:ring-4 focus:ring-indigo-300";
