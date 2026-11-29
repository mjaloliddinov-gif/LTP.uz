"use client";

import { useI18n } from "@/lib/i18n";
import { ranked } from "@/lib/useGame";
import type { Game, Player } from "@/lib/types";
import { Zukko } from "./Zukko";

// Karvon: har bir o'yinchi Ipak yo'li bo'ylab Samarqand tomon yuradi
export function KarvonTrack({ players, goal, me, limit = 10 }: { players: Player[]; goal: number; me?: string; limit?: number }) {
  const list = ranked(players).slice(0, limit);
  const mine = players.find((p) => p.id === me);
  if (mine && !list.some((p) => p.id === me)) list.push(mine);
  return (
    <div className="flex flex-col gap-2 rounded-2xl border-2 border-indigo-900 bg-amber-100 p-3">
      {list.map((p) => {
        const pct = Math.min(100, (p.score / goal) * 100);
        return (
          <div key={p.id} className={`relative h-12 rounded-full bg-amber-200 ${p.id === me ? "ring-4 ring-indigo-500" : ""}`}>
            <div className="absolute inset-y-0 left-0 rounded-full bg-amber-300 transition-all duration-700" style={{ width: `${pct}%` }} />
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-700" style={{ left: `calc(${pct}% * 0.9 + 5%)` }}>
              <span className="flex items-center gap-1 text-2xl" aria-hidden>
                🐫
              </span>
            </div>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 truncate text-sm font-black text-amber-900" style={{ maxWidth: "40%" }}>
              {p.nickname}
            </span>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xl" title="Samarqand" aria-hidden>
              🕌
            </span>
          </div>
        );
      })}
    </div>
  );
}

const UPGRADE_ICONS = ["🍞", "🍉", "🧵", "🫖", "🏺"];

// Bozor: tangalar va ochilgan do'konlar
export function BozorBoard({ players, me, limit = 10 }: { players: Player[]; me?: string; limit?: number }) {
  const { t } = useI18n();
  const list = ranked(players).slice(0, limit);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {list.map((p, i) => (
        <div
          key={p.id}
          className={`flex items-center gap-3 rounded-2xl border-2 border-indigo-900 bg-white p-2 ${p.id === me ? "ring-4 ring-indigo-500" : ""}`}
        >
          <span className="w-6 text-center font-black">{i + 1}</span>
          <Zukko avatar={p.avatar} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-black">{p.nickname}</p>
            <p className="text-sm" aria-label={t.stalls}>
              {UPGRADE_ICONS.slice(0, p.upgrades).join(" ") || "·"}
            </p>
          </div>
          <span className="font-black text-amber-600">🪙 {p.score}</span>
        </div>
      ))}
    </div>
  );
}

export { UPGRADE_ICONS };

function Castle({ value, goal, color, label, highlight }: { value: number; goal: number; color: string; label: string; highlight?: boolean }) {
  const rows = 10;
  const filled = Math.round(Math.min(1, value / goal) * rows);
  return (
    <div className={`flex flex-1 flex-col items-center gap-2 rounded-2xl border-2 border-indigo-900 bg-white p-3 ${highlight ? "ring-4 ring-indigo-500" : ""}`}>
      <p className="font-black">{label}</p>
      <div className="flex flex-col-reverse gap-1">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-1">
            {Array.from({ length: 5 }).map((__, j) => (
              <div
                key={j}
                className="h-4 w-7 rounded-sm border border-slate-700 transition-colors duration-500 sm:h-5 sm:w-9"
                style={{ background: i < filled ? color : "#e2e8f0" }}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="text-xl font-black">
        {value} / {goal}
      </p>
    </div>
  );
}

export function teamTotals(players: Player[]) {
  return {
    a: players.filter((p) => p.team === "a").reduce((s, p) => s + p.score, 0),
    b: players.filter((p) => p.team === "b").reduce((s, p) => s + p.score, 0),
  };
}

// Qal'a: ikki jamoa o'z qal'asini quradi
export function QalaBoard({ players, goal, myTeam }: { players: Player[]; goal: number; myTeam?: "a" | "b" | null }) {
  const { t } = useI18n();
  const tot = teamTotals(players);
  return (
    <div className="flex gap-3">
      <Castle value={tot.a} goal={goal} color="#3b82f6" label={t.teamA} highlight={myTeam === "a"} />
      <Castle value={tot.b} goal={goal} color="#ef4444" label={t.teamB} highlight={myTeam === "b"} />
    </div>
  );
}

export function ModeBoard({ game, players, me, myTeam }: { game: Game; players: Player[]; me?: string; myTeam?: "a" | "b" | null }) {
  if (game.mode === "karvon") return <KarvonTrack players={players} goal={game.goal} me={me} limit={me ? 5 : 12} />;
  if (game.mode === "bozor") return <BozorBoard players={players} me={me} limit={me ? 5 : 12} />;
  return <QalaBoard players={players} goal={game.goal} myTeam={myTeam} />;
}

export function Podium({ game, players }: { game: Game; players: Player[] }) {
  const { t } = useI18n();
  const top = ranked(players).slice(0, 10);
  const teamLabel = game.winner === "a" ? t.teamA : game.winner === "b" ? t.teamB : game.winner === "draw" ? t.draw : null;
  return (
    <div className="flex flex-col items-center gap-4">
      <h2 className="animate-pop text-4xl font-black">{t.gameOver}</h2>
      {game.winner && (
        <p className="text-2xl font-black text-amber-600">
          🏆 {game.mode === "qala" ? (teamLabel ?? game.winner) : `${t.winner}: ${game.winner}`}
        </p>
      )}
      <ol className="flex w-full max-w-md flex-col gap-2">
        {top.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl border-2 border-indigo-900 bg-white p-2">
            <span className="w-8 text-center text-xl font-black">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
            <Zukko avatar={p.avatar} size={40} />
            <span className="flex-1 truncate font-black">{p.nickname}</span>
            <span className="font-black">{p.score}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
