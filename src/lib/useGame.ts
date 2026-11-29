"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Game, Player } from "./types";

// O'yin va o'yinchilarni jonli kuzatish (Supabase Realtime)
export function useLiveGame(gameId: string | null) {
  const [game, setGame] = useState<Game | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    if (!gameId) return;
    const sb = supabase();
    let alive = true;

    const load = async () => {
      const [g, p] = await Promise.all([
        sb.from("games").select("*").eq("id", gameId).single(),
        sb.from("players").select("*").eq("game_id", gameId),
      ]);
      if (!alive) return;
      if (g.data) setGame(g.data as Game);
      if (p.data) setPlayers(p.data as Player[]);
    };
    load();

    const channel = sb
      .channel(`game-${gameId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "games", filter: `id=eq.${gameId}` }, (payload) => {
        if (payload.eventType !== "DELETE") setGame(payload.new as Game);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "players", filter: `game_id=eq.${gameId}` }, (payload) => {
        setPlayers((prev) => {
          if (payload.eventType === "DELETE") return prev.filter((x) => x.id !== (payload.old as Player).id);
          const row = payload.new as Player;
          const rest = prev.filter((x) => x.id !== row.id);
          return [...rest, row];
        });
      })
      .subscribe();

    // Realtime uzilib qolsa ham ma'lumot eskirmasin
    const poll = setInterval(load, 5000);

    return () => {
      alive = false;
      clearInterval(poll);
      sb.removeChannel(channel);
    };
  }, [gameId]);

  return { game, players, setGame };
}

export function ranked(players: Player[]) {
  return [...players].sort(
    (a, b) =>
      b.score - a.score ||
      (a.finished_at ?? "9").localeCompare(b.finished_at ?? "9") ||
      a.nickname.localeCompare(b.nickname),
  );
}

export function useCountdown(endsAt: string | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) {
      setLeft(null);
      return;
    }
    const tick = () => setLeft(Math.max(0, Math.round((new Date(endsAt).getTime() - Date.now()) / 1000)));
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, [endsAt]);
  return left;
}

export function fmtTime(sec: number) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
