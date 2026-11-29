"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Btn, Card, Header } from "@/components/Header";
import { ModeBoard, Podium, teamTotals, UPGRADE_ICONS } from "@/components/ModeViews";
import { Zukko } from "@/components/Zukko";
import { errorText, useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import type { PlayerQuestion, PlayerSession } from "@/lib/types";
import { fmtTime, useCountdown, useLiveGame } from "@/lib/useGame";

type Result = { correct: boolean; correct_index: number; gain: number; score: number; streak: number; upgrades: number };

const CHOICE_COLORS = ["bg-sky-500", "bg-amber-500", "bg-emerald-500", "bg-rose-500"];

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Play({ gameId }: { gameId: string }) {
  const { t } = useI18n();
  const [session, setSession] = useState<PlayerSession | null | undefined>(undefined);
  const { game, players } = useLiveGame(session ? gameId : null);
  const [questions, setQuestions] = useState<PlayerQuestion[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [idx, setIdx] = useState(0);
  const [result, setResult] = useState<(Result & { choice: number }) | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [qLeft, setQLeft] = useState<number | null>(null);
  const gameLeft = useCountdown(game?.status === "playing" ? game.ends_at : null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`zukko-player-${gameId}`);
      setSession(raw ? (JSON.parse(raw) as PlayerSession) : null);
    } catch {
      setSession(null);
    }
  }, [gameId]);

  const me = players.find((p) => p.id === session?.player_id);

  // Savollarni o'yin boshlanganda yuklash
  useEffect(() => {
    if (!session || game?.status !== "playing" || questions.length) return;
    supabase()
      .rpc("get_player_questions", { p_player_id: session.player_id, p_token: session.token })
      .then(({ data, error }) => {
        if (error) return setError(errorText(t, error));
        const qs = (data as PlayerQuestion[]) ?? [];
        setQuestions(qs);
        setOrder(shuffle(qs.map((_, i) => i)));
      });
  }, [session, game?.status, questions.length, t]);

  const q = questions.length ? questions[order[idx % order.length]] : null;

  // Har bir savol uchun taymer
  useEffect(() => {
    if (!q || result) return;
    setQLeft(q.time_limit);
    const i = setInterval(() => setQLeft((s) => (s === null ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(i);
  }, [q, result, idx]);

  const answer = useCallback(
    async (choice: number) => {
      if (!session || !q || busy || result) return;
      setBusy(true);
      setError("");
      const { data, error } = await supabase().rpc("submit_answer", {
        p_player_id: session.player_id,
        p_token: session.token,
        p_question_id: q.id,
        p_choice: choice,
      });
      setBusy(false);
      if (error) return setError(errorText(t, error));
      setResult({ ...(data as Result), choice });
    },
    [session, q, busy, result, t],
  );

  // Vaqt tugasa, javob noto'g'ri hisoblanadi
  useEffect(() => {
    if (qLeft === 0 && !result && !busy) answer(-1);
  }, [qLeft, result, busy, answer]);

  const next = () => {
    setResult(null);
    const n = idx + 1;
    if (n % order.length === 0) setOrder(shuffle(order));
    setIdx(n);
  };

  async function buy() {
    if (!session) return;
    setError("");
    const { error } = await supabase().rpc("buy_upgrade", { p_player_id: session.player_id, p_token: session.token });
    if (error) setError(errorText(t, error));
  }

  const price = useMemo(() => 50 * ((me?.upgrades ?? 0) + 1) ** 2, [me?.upgrades]);

  if (session === undefined) return null;
  if (session === null)
    return (
      <div className="flex flex-col items-center gap-3 pt-10">
        <Zukko mood="sad" size={96} />
        <Link href="/" className="font-black underline">
          {t.joinTitle}
        </Link>
      </div>
    );
  if (!game) return <p className="px-4 font-bold">…</p>;

  const statLabel = game.mode === "karvon" ? t.steps : game.mode === "bozor" ? t.coins : t.bricks;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 px-4 pb-16">
      {/* o'yinchi paneli */}
      <div className="flex items-center gap-3 rounded-2xl border-2 border-indigo-900 bg-white p-2">
        <Zukko avatar={me?.avatar} size={48} mood={result ? (result.correct ? "wow" : "sad") : "happy"} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-black">{me?.nickname}</p>
          {session.team && (
            <p className={`text-sm font-bold ${session.team === "a" ? "text-blue-600" : "text-red-600"}`}>
              {t.yourTeam}: {session.team === "a" ? t.teamA : t.teamB}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-xl font-black">
            {me?.score ?? 0}
            {game.mode === "karvon" && ` / ${game.goal}`}
          </p>
          <p className="text-xs font-bold">{statLabel}</p>
        </div>
        {gameLeft !== null && <span className="font-mono font-black">⏱ {fmtTime(gameLeft)}</span>}
      </div>

      {error && <p className="rounded-lg bg-red-100 p-2 text-center font-bold text-red-700">{error}</p>}

      {game.status === "lobby" && (
        <Card className="flex flex-col items-center gap-3 py-10 text-center">
          <Zukko avatar={me?.avatar} size={120} />
          <p className="text-xl font-black">{t.waitingStart}</p>
        </Card>
      )}

      {game.status === "playing" && q && (
        <>
          {!result ? (
            <Card className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm font-bold">
                <span>
                  {t.streak}: {me?.streak ?? 0} 🔥
                </span>
                <span>⏱ {qLeft}</span>
              </div>
              <h2 className="text-center text-2xl font-black">{q.text}</h2>
              {q.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={q.image_url} alt="" className="mx-auto max-h-52 rounded-xl border-2 border-indigo-900 object-contain" />
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {q.choices.map((c, i) => (
                  <button
                    key={i}
                    disabled={busy}
                    onClick={() => answer(i)}
                    className={`min-h-16 rounded-xl border-2 border-b-4 border-indigo-900 p-3 text-lg font-black text-white active:translate-y-0.5 ${CHOICE_COLORS[i]}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </Card>
          ) : (
            <Card className={`animate-pop flex flex-col items-center gap-3 text-center ${result.correct ? "bg-green-50" : "bg-red-50"}`}>
              <p className={`text-3xl font-black ${result.correct ? "text-green-700" : "text-red-700"}`}>
                {result.correct ? t.rightAnswer : t.wrongAnswer}
              </p>
              {result.correct ? (
                <p className="text-xl font-black">
                  +{result.gain} {statLabel}
                </p>
              ) : (
                <p className="font-bold">
                  {t.correctWas}: {q.choices[result.correct_index]}
                </p>
              )}
              <Btn onClick={next} className="text-xl" autoFocus>
                {t.next} →
              </Btn>
            </Card>
          )}

          {game.mode === "bozor" && (
            <Card className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-black">
                  {t.stalls}: {UPGRADE_ICONS.slice(0, me?.upgrades ?? 0).join(" ") || "—"}
                </p>
                <p className="text-sm font-bold">
                  {t.price}: 🪙 {price}
                </p>
              </div>
              <Btn onClick={buy} disabled={(me?.score ?? 0) < price || (me?.upgrades ?? 0) >= 5}>
                {t.buyStall}
              </Btn>
            </Card>
          )}

          <ModeBoard game={game} players={players} me={session.player_id} myTeam={session.team} />
          {game.mode === "qala" && (
            <p className="text-center text-sm font-bold">
              {t.teamA}: {teamTotals(players).a} · {t.teamB}: {teamTotals(players).b}
            </p>
          )}
        </>
      )}

      {game.status === "ended" && (
        <>
          <Podium game={game} players={players} />
          <Link href="/" className="self-center">
            <Btn>{t.playAgain}</Btn>
          </Link>
        </>
      )}
    </main>
  );
}

function PlayInner() {
  const params = useSearchParams();
  const g = params.get("g");
  return (
    <>
      <Header />
      {g && <Play gameId={g} />}
    </>
  );
}

export default function PlayPage() {
  return (
    <Suspense>
      <PlayInner />
    </Suspense>
  );
}
