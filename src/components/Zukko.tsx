// "Zukkolar": o'yinning o'z maskotlari. Dumaloq jonivorchalar, boshida do'ppi.

export const AVATARS = [
  { id: "lola", body: "#f472b6", cap: "#1e293b" },
  { id: "anor", body: "#ef4444", cap: "#14532d" },
  { id: "osmon", body: "#38bdf8", cap: "#1e3a8a" },
  { id: "choy", body: "#4ade80", cap: "#7c2d12" },
  { id: "oltin", body: "#facc15", cap: "#581c87" },
  { id: "qovun", body: "#fb923c", cap: "#164e63" },
  { id: "tun", body: "#a78bfa", cap: "#111827" },
  { id: "paxta", body: "#f1f5f9", cap: "#065f46" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export function Zukko({ avatar = "lola", size = 64, mood = "happy" }: { avatar?: string; size?: number; mood?: "happy" | "sad" | "wow" }) {
  const a = AVATARS.find((x) => x.id === avatar) ?? AVATARS[0];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={a.id}>
      {/* tana */}
      <ellipse cx="50" cy="60" rx="36" ry="33" fill={a.body} stroke="#0f172a" strokeWidth="3" />
      {/* do'ppi */}
      <path d="M26 34 Q50 8 74 34 L70 38 Q50 30 30 38 Z" fill={a.cap} stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M38 22 q4 6 0 12 M50 17 q4 7 0 15 M62 22 q4 6 0 12" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* ko'zlar */}
      <circle cx="38" cy="56" r="8" fill="#fff" stroke="#0f172a" strokeWidth="2" />
      <circle cx="62" cy="56" r="8" fill="#fff" stroke="#0f172a" strokeWidth="2" />
      <circle cx={mood === "sad" ? 37 : 40} cy={mood === "sad" ? 59 : 56} r="3.5" fill="#0f172a" />
      <circle cx={mood === "sad" ? 61 : 64} cy={mood === "sad" ? 59 : 56} r="3.5" fill="#0f172a" />
      {/* yonoqlar */}
      <circle cx="28" cy="68" r="4" fill="#fff" opacity="0.45" />
      <circle cx="72" cy="68" r="4" fill="#fff" opacity="0.45" />
      {/* og'iz */}
      {mood === "happy" && <path d="M42 72 Q50 80 58 72" stroke="#0f172a" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {mood === "sad" && <path d="M42 77 Q50 70 58 77" stroke="#0f172a" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {mood === "wow" && <ellipse cx="50" cy="75" rx="5" ry="6" fill="#0f172a" />}
    </svg>
  );
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Zukko avatar="oltin" size={size} />
      <span className="font-black tracking-tight text-indigo-900" style={{ fontSize: size * 0.7 }}>
        Zukko
      </span>
    </span>
  );
}
