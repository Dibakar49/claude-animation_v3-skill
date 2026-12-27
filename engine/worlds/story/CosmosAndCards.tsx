// High-detail Cosmos scale explainer & spring-driven Card Deck Stage.
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { h1 } from "../../core/random.ts";
import { CARD_THEMES, STORY_FONTS, STORY_PALETTES } from "./themes.ts";

export interface PlanetItem {
  name: string;
  radius: number;
  color: string;
  bandColor?: string;
  rings?: boolean;
  meta?: string;
  appearAt?: number;
}

export interface CosmosSpaceProps {
  title?: string;
  badge?: string;
  planets?: PlanetItem[];
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

const springStep = (tau: number, w = 22, z = 0.62): number => {
  if (tau <= 0) return 0;
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + ((z * w) / wd) * Math.sin(wd * tau));
  }
  return 1 - Math.exp(-w * tau) * (1 + w * tau);
};

const DEFAULT_PLANETS: PlanetItem[] = [
  { name: "Earth", radius: 46, color: "#2d8cf0", bandColor: "#38d68f", meta: "12,742 km", appearAt: 0.08 },
  { name: "Mars", radius: 32, color: "#f26b4e", bandColor: "#b83b32", meta: "6,779 km", appearAt: 0.25 },
  { name: "Saturn", radius: 68, color: "#f7dfa4", bandColor: "#dca960", rings: true, meta: "116,460 km", appearAt: 0.42 },
];

export const CosmosSpace: React.FC<CosmosSpaceProps> = ({
  title,
  badge,
  planets = DEFAULT_PLANETS,
  width = 1080,
  height = 960,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const k = STORY_PALETTES.cosmos;

  const stars = useMemo(
    () =>
      Array.from({ length: 130 }, (_, i) => {
        const x = h1(i * 11 + 1) * width;
        const y = h1(i * 17 + 3) * (height - 84);
        return {
          x,
          y,
          r: h1(i * 23 + 5) < 0.85 ? 1.2 + h1(i * 3) * 2.1 : 3.6,
          sparkle: h1(i * 37 + 9) > 0.89,
          col: h1(i * 7) < 0.48 ? "#8170f5" : h1(i * 13) < 0.78 ? "#eae4ff" : "#9fe8ff",
          phase: h1(i * 29) * Math.PI * 2,
        };
      }),
    [width, height],
  );

  const belt = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        x: width * (0.08 + (i / 33) * 0.84),
        y: height * 0.54 + Math.sin((i / 33) * Math.PI) * 56 + (h1(i * 41) - 0.5) * 16,
        r: 1.5 + h1(i * 19) * 2.4,
      })),
    [width, height],
  );

  const yTop = badge ? height * 0.31 : height * 0.22;
  const yBot = title ? height * 0.72 : height * 0.8;
  const spanScale = Math.min(1, height / 760);

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: k.bgMid, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id="cosmos-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e0b2e" />
            <stop offset="50%" stopColor={k.bgMid} />
            <stop offset="100%" stopColor="#1b144f" />
          </linearGradient>
          <radialGradient id="cosmos-haze" cx="50%" cy="52%" r="60%">
            <stop offset="0%" stopColor="#7c4dff" stopOpacity={0.42} />
            <stop offset="55%" stopColor={k.violet} stopOpacity={0.14} />
            <stop offset="100%" stopColor={k.haze} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="cosmos-nebula-2" cx="20%" cy="28%" r="44%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="cosmos-nebula-3" cx="82%" cy="72%" r="40%">
            <stop offset="0%" stopColor="#f43f8e" stopOpacity={0.22} />
            <stop offset="100%" stopColor="#f43f8e" stopOpacity={0} />
          </radialGradient>
          <filter id="cosmos-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>

        <rect width={width} height={height} fill="url(#cosmos-bg)" />
        <rect width={width} height={height} fill="url(#cosmos-haze)" />
        <rect width={width} height={height} fill="url(#cosmos-nebula-2)" />
        <rect width={width} height={height} fill="url(#cosmos-nebula-3)" />

        {/* Subtle orbital ellipses behind planets */}
        {planets.map((_, i) => (
          <ellipse
            key={`orb-${i}`}
            cx={width / 2}
            cy={yTop + ((yBot - yTop) * i) / Math.max(1, planets.length - 1)}
            rx={width * (0.28 + i * 0.12)}
            ry={48 + i * 24}
            fill="none"
            stroke="rgba(164,148,255,0.14)"
            strokeWidth={1.6}
            strokeDasharray="6 10"
          />
        ))}

        {/* Twinkling stars & 4-point sparkles */}
        {stars.map((s, i) => {
          const op = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.4 + s.phase));
          if (s.sparkle) {
            const l = s.r * 3.2;
            return (
              <g key={i} transform={`translate(${s.x},${s.y})`} opacity={op}>
                <path d={`M 0 ${-l} L ${l * 0.22} ${-l * 0.22} L ${l} 0 L ${l * 0.22} ${l * 0.22} L 0 ${l} L ${-l * 0.22} ${l * 0.22} L ${-l} 0 L ${-l * 0.22} ${-l * 0.22} Z`} fill={s.col} />
              </g>
            );
          }
          return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.col} opacity={op} />;
        })}

        {/* Asteroid belt curve */}
        {belt.map((a, i) => (
          <circle key={`ast-${i}`} cx={a.x} cy={a.y} r={a.r} fill="#c4bce8" opacity={0.38} />
        ))}

        {/* Dashed scale connector with bracket ticks */}
        <line x1={width / 2} y1={yTop} x2={width / 2} y2={yBot} stroke={k.violet} strokeWidth={3} strokeDasharray="6 12" opacity={0.62} />
        <line x1={width / 2 - 22} y1={yTop} x2={width / 2 + 22} y2={yTop} stroke={k.violet} strokeWidth={2.5} opacity={0.5} />
        <line x1={width / 2 - 22} y1={yBot} x2={width / 2 + 22} y2={yBot} stroke={k.violet} strokeWidth={2.5} opacity={0.5} />

        {/* Detailed planets */}
        {planets.map((pl, i) => {
          const pop = springStep(t - (pl.appearAt ?? i * 0.2), 20, 0.58);
          if (pop <= 0.001) return null;
          const r = pl.radius * spanScale;
          const cy = yTop + ((yBot - yTop) * i) / Math.max(1, planets.length - 1) + Math.sin(t * 1.4 + i * 1.7) * 3.5;
          const cx = width / 2;
          const cid = `cosmos-cp-${i}`;
          const isEarth = pl.name.toLowerCase() === "earth";
          const isMars = pl.name.toLowerCase() === "mars";
          const labelX = pl.rings ? Math.min(width / 2 - 190, r * 2.24 + 20) : r + 28;
          const pillW = Math.max(pl.name.length * 14 + 30, (pl.meta?.length ?? 0) * 10 + 30);

          return (
            <g key={pl.name} transform={`translate(${cx},${cy}) scale(${pop})`}>
              <clipPath id={cid}>
                <circle r={r} />
              </clipPath>
              {/* Atmosphere outer bloom */}
              <circle r={r * 1.32} fill={pl.color} opacity={0.42} filter="url(#cosmos-glow)" />

              {/* Back Saturn rings with Cassini gap */}
              {pl.rings && (
                <g transform="rotate(-14)">
                  <ellipse rx={r * 2.15} ry={r * 0.4} fill="none" stroke="#e8c888" strokeWidth={r * 0.12} opacity={0.82} />
                  <ellipse rx={r * 1.78} ry={r * 0.33} fill="none" stroke="#f5e2b5" strokeWidth={r * 0.14} opacity={0.9} />
                </g>
              )}

              <g clipPath={`url(#${cid})`}>
                <circle r={r} fill={pl.color} />
                {isEarth && (
                  <>
                    <ellipse cx={-r * 0.1} cy={-r * 0.25} rx={r * 0.42} ry={r * 0.28} fill="#3cd288" opacity={0.92} />
                    <ellipse cx={r * 0.36} cy={r * 0.22} rx={r * 0.36} ry={r * 0.3} fill="#2fbf7c" opacity={0.9} />
                    <ellipse cx={r * 0.12} cy={-r * 0.56} rx={r * 0.55} ry={r * 0.14} fill="#eef8ff" opacity={0.78} />
                    <ellipse cx={-r * 0.22} cy={r * 0.08} rx={r * 0.6} ry={r * 0.1} fill="#ffffff" opacity={0.45} />
                  </>
                )}
                {isMars && (
                  <>
                    <ellipse cx={r * 0.15} cy={-r * 0.85} rx={r * 0.42} ry={r * 0.2} fill="#ffe8df" opacity={0.9} />
                    <ellipse cx={r * 0.24} cy={r * 0.18} rx={r * 0.48} ry={r * 0.22} fill={pl.bandColor} opacity={0.75} />
                    <circle cx={-r * 0.12} cy={-r * 0.2} r={r * 0.16} fill="#9e3028" opacity={0.55} />
                  </>
                )}
                {!isEarth && !isMars && pl.bandColor && (
                  <>
                    <rect x={-r} y={-r * 0.48} width={r * 2} height={r * 0.18} fill={pl.bandColor} opacity={0.85} />
                    <rect x={-r} y={-r * 0.14} width={r * 2} height={r * 0.16} fill="#f0cb84" opacity={0.78} />
                    <rect x={-r} y={r * 0.18} width={r * 2} height={r * 0.2} fill="#c8924c" opacity={0.75} />
                    <rect x={-r} y={r * 0.48} width={r * 2} height={r * 0.12} fill={pl.bandColor} opacity={0.65} />
                  </>
                )}
                {/* Smooth curved shadow terminator */}
                <ellipse cx={-r * 0.54} cy={r * 0.08} rx={r * 0.96} ry={r * 1.24} fill="#100c38" opacity={0.64} />
                {/* Specular crescent rim light */}
                <circle r={r * 0.95} fill="none" stroke="#ffffff" strokeOpacity={0.34} strokeWidth={r * 0.08} cx={r * 0.14} cy={-r * 0.14} />
              </g>

              {/* Front Saturn ring arc */}
              {pl.rings && (
                <g transform="rotate(-14)">
                  <path d={`M ${-r * 2.15} 0 A ${r * 2.15} ${r * 0.4} 0 0 0 ${r * 2.15} 0`} fill="none" stroke="#e8c888" strokeWidth={r * 0.12} />
                  <path d={`M ${-r * 1.78} 0 A ${r * 1.78} ${r * 0.33} 0 0 0 ${r * 1.78} 0`} fill="none" stroke="#fae8c0" strokeWidth={r * 0.14} />
                </g>
              )}

              {/* Crisp pill badge + metric subtitle */}
              <g transform={`translate(${labelX}, ${pl.meta ? -26 : -19})`}>
                <line x1={-20} y1={pl.meta ? 26 : 19} x2={0} y2={pl.meta ? 26 : 19} stroke="rgba(255,255,255,0.48)" strokeWidth={2} />
                <rect x={0} y={0} width={pillW} height={pl.meta ? 56 : 38} rx={12} fill="rgba(16, 14, 48, 0.88)" stroke={i % 2 ? k.violet : k.blue} strokeWidth={2} />
                <text x={14} y={24} fill="#ffffff" fontSize={21} fontWeight={800} fontFamily={STORY_FONTS.sans}>
                  {pl.name}
                </text>
                {pl.meta && (
                  <text x={14} y={44} fill="#b8d8ff" fontSize={14} fontWeight={600} fontFamily={STORY_FONTS.mono}>
                    {pl.meta}
                  </text>
                )}
              </g>
            </g>
          );
        })}
      </svg>

      {badge && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: Math.max(20, Math.round(height * 0.05)),
            transform: `translateX(-50%) rotate(-3deg) scale(${springStep(t - 0.5, 24, 0.5) * Math.min(1, width / 680)})`,
            background: "linear-gradient(135deg, #ff3d6e, #ff7a45)",
            color: "#ffffff",
            padding: "12px 28px",
            borderRadius: 16,
            fontFamily: STORY_FONTS.sans,
            fontSize: 30,
            fontWeight: 800,
            boxShadow: "0 12px 32px rgba(255,61,110,0.48)",
          }}
        >
          {badge}
        </div>
      )}

      {title && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 32, textAlign: "center", fontFamily: STORY_FONTS.sans, fontSize: 36, fontWeight: 800, color: "#fff", textShadow: "0 4px 18px rgba(0,0,0,0.52)" }}>
          {title}
        </div>
      )}
    </div>
  );
};

export interface CardDeckItem {
  label: string;
  value: string;
  delta?: string;
  accent?: string;
  bars?: number[];
  appearAt?: number;
}

export interface CardDeckStageProps {
  theme?: keyof typeof CARD_THEMES;
  title?: string;
  cards: CardDeckItem[];
  layout?: "grid" | "fan3d" | "stack";
  activeIndex?: number;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

export const CardDeckStage: React.FC<CardDeckStageProps> = ({
  theme = "pop",
  title,
  cards,
  layout = "grid",
  activeIndex,
  width = 1080,
  height = 960,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const th = CARD_THEMES[theme] ?? CARD_THEMES.pop;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        overflow: "hidden",
        background: th.bg,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 48,
        gap: 24,
        fontFamily: STORY_FONTS.sans,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: "radial-gradient(circle at 50% 30%, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0) 60%)",
        }}
      />
      {title && (
        <div style={{ position: "relative", fontSize: 44, fontWeight: 800, color: th.text, transform: `translateY(${(1 - springStep(t, 26, 0.72)) * 28}px)`, opacity: Math.min(1, t / 0.14) }}>
          {title}
        </div>
      )}
      <div
        style={{
          position: "relative",
          display: layout === "grid" ? "grid" : "flex",
          flexDirection: layout === "stack" ? "column" : "row",
          alignItems: "center",
          justifyContent: "center",
          gridTemplateColumns: layout === "grid" ? `repeat(${Math.min(2, Math.max(1, cards.length))}, 1fr)` : undefined,
          gap: layout === "fan3d" ? 0 : 22,
          perspective: layout === "fan3d" ? 1400 : undefined,
        }}
      >
        {cards.map((c, i) => {
          const sp = springStep(t - (c.appearAt ?? i * 0.12), 20, 0.66);
          const accentCol = c.accent ?? th.accent;
          const maxBar = c.bars && c.bars.length ? Math.max(...c.bars, 1) : 1;
          const isFocused = activeIndex === undefined || activeIndex === i;
          const mid = (cards.length - 1) / 2;
          const fanOffset = i - mid;
          const fanTf =
            layout === "fan3d"
              ? `translateX(${(fanOffset * -32).toFixed(1)}px) rotateY(${(fanOffset * -12).toFixed(1)}deg) rotateZ(${(fanOffset * 3.5).toFixed(1)}deg) `
              : "";
          const focusScale = activeIndex === i ? 1.05 : isFocused ? 1.0 : 0.94;
          return (
            <div
              key={c.label}
              style={{
                position: "relative",
                flex: layout === "fan3d" ? "0 0 44%" : undefined,
                width: layout === "stack" ? "100%" : undefined,
                zIndex: activeIndex === i ? 10 : cards.length - Math.abs(Math.round(fanOffset)),
                overflow: "hidden",
                background: th.card,
                borderRadius: 24,
                padding: "28px 30px",
                border: `2.5px solid ${activeIndex === i ? accentCol : th.border}`,
                boxShadow: activeIndex === i ? `0 24px 54px ${accentCol}44` : "0 18px 40px rgba(0,0,0,0.16)",
                transform: `${fanTf}translateY(${((1 - sp) * 42).toFixed(1)}px) scale(${((0.92 + 0.08 * sp) * focusScale).toFixed(4)})`,
                opacity: Math.max(0, Math.min(1, (t - (c.appearAt ?? i * 0.12)) / 0.12)) * (isFocused ? 1 : 0.56),
              }}
            >
              <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 6, background: accentCol, opacity: 0.9 }} />
              <div style={{ fontSize: 20, fontWeight: 600, color: th.muted }}>{c.label}</div>
              <div style={{ fontSize: 54, fontWeight: 800, color: accentCol, marginTop: 8, lineHeight: 1.0 }}>{c.value}</div>
              {c.bars && c.bars.length > 0 && (
                <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 34, marginTop: 14 }}>
                  {c.bars.map((v, bi) => (
                    <div
                      key={bi}
                      style={{
                        flex: 1,
                        height: `${Math.max(12, Math.round((v / maxBar) * 100 * Math.min(1, sp)))}%`,
                        borderRadius: 4,
                        background: accentCol,
                        opacity: 0.45 + (bi / c.bars!.length) * 0.5,
                      }}
                    />
                  ))}
                </div>
              )}
              {c.delta && <div style={{ fontSize: 18, fontWeight: 700, color: th.pillText, background: th.pillBg, display: "inline-block", padding: "4px 12px", borderRadius: 999, marginTop: 12 }}>{c.delta}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};
