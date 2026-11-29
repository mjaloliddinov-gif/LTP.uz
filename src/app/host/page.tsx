"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Card } from "@/components/Header";
import { ModeBoard, Podium } from "@/components/ModeViews";
import { Zukko } from "@/components/Zukko";
import { errorText, useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { fmtTime, ranked, useCountdown, useLiveGame } from "@/lib/useGame";

function HostView({ gameId }: { gameId: string }) {
  const { t } = useI18n();
  const { game, players } = useLiveGame(gameId);
  const left = useCountdown(game?.status === "playing" ? game.ends_at : null);
  const [error, setError] = useState("");
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(location.host), []);

  // Vaqt tugaganda o'yinni yopish
  useEffect(() => {
    if (left === 0 && game?.status === "playing") supabase().rpc("finish_game", { p_game_id: gameId });
  }, [left, game?.status, gameId]);

  async function call(fn: "start_game" | "finish_game") {
    setError("");
    const { error } = await supabase().rpc(fn, { p_game_id: gameId });
    if (error) setError(errorText(t, error));
  }

  async function kick(id: string) {
    await supabase().from("players").delete().eq("id", id);
  }

  if (!game) return <p className="px-4 font-bold">…</p>;

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-16">
      {error && <p className="rounded-lg bg-red-100 p-2 font-bold text-red-700">{error}</p>}

      {game.status === "lobby" && (
        <>
          <Card className="flex flex-col items-center gap-1 text-center">
            <p className="font-bold">
              {t.joinAt}: <span className="font-black text-indigo-700">{origin}</span>
            </p>
            <p className="text-sm font-bold">{t.gameCode}</p>
            <p className="font-mono text-6xl font-black tracking-[0.2em] sm:text-8xl">{game.code}</p>
            <p className="font-bold">
              {t[`${game.mode}Name`]} · {t.players}: {players.length}
            </p>
          </Card>
          <div className="flex justify-center">
            <Btn onClick={() => call("start_game")} disabled={players.length === 0} className="px-10 text-2xl">
              {t.start}
            </Btn>
          </div>
          {players.length === 0 && <p className="text-center font-bold">{t.waitingPlayers}</p>}
          <div className="flex flex-wrap justify-center gap-3">
            {players.map((p) => (
              <button
                key={p.id}
                onClick={() => kick(p.id)}
                title={t.delete}
                className="animate-pop flex flex-col items-center rounded-2xl border-2 border-indigo-900 bg-white px-3 py-2 hover:bg-red-50"
              >
                <Zukko avatar={p.avatar} size={56} />
                <span className="max-w-28 truncate font-black">{p.nickname}</span>
                {p.team && <span className={`text-xs font-bold ${p.team === "a" ? "text-blue-600" : "text-red-600"}`}>{p.team === "a" ? t.teamA : t.teamB}</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {game.status === "playing" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-3xl font-black">{t[`${game.mode}Name`]}</h1>
            <div className="flex items-center gap-3">
              {left !== null && (
                <span className="rounded-xl border-2 border-indigo-900 bg-white px-3 py-1 font-mono text-2xl font-black">
                  ⏱ {fmtTime(left)}
                </span>
              )}
              <span className="font-bold">
                {t.gameCode}: <b className="font-mono">{game.code}</b>
              </span>
              <Btn variant="danger" onClick={() => call("finish_game")}>
                {t.end}
              </Btn>
            </div>
          </div>
          <ModeBoard game={game} players={players} />
          {game.mode === "qala" && (
            <Card>
              <h2 className="mb-2 font-black">{t.leaderboard}</h2>
              <ol className="grid gap-1 sm:grid-cols-2">
                {ranked(players).slice(0, 10).map((p, i) => (
                  <li key={p.id} className="flex justify-between font-bold">
                    <span className={p.team === "a" ? "text-blue-700" : "text-red-700"}>
                      {i + 1}. {p.nickname}
                    </span>
                    <span>{p.score}</span>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </>
      )}

      {game.status === "ended" && <Podium game={game} players={players} />}
    </main>
  );
}

function HostInner() {
  const params = useSearchParams();
  const g = params.get("g");
  return <AuthGate>{() => (g ? <HostView gameId={g} /> : null)}</AuthGate>;
}

export default function HostPage() {
  return (
    <Suspense>
      <HostInner />
    </Suspense>
  );
}
