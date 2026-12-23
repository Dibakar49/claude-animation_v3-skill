// Evidence Board & Vintage Archival Film storytelling engines.
import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { h1 } from "../../core/random.ts";
import { STORY_FONTS, STORY_PALETTES } from "./themes.ts";

export interface BoardCard {
  id: string;
  x: number; // % 0..100
  y: number; // % 0..100
  w: number; // px
  h?: number; // px
  rot?: number; // deg
  title?: string;
  lines?: string[];
  img?: string; // path under public/
  stamp?: string;
  circle?: boolean;
  appearAt?: number;
}

export interface BoardString {
  from: [number, number]; // % coords
  to: [number, number];
  startAt?: number;
  dur?: number;
  sag?: number;
}

export interface EvidenceBoardProps {
  cards: BoardCard[];
  strings?: BoardString[];
  stamp?: { text: string; x?: number; y?: number; appearAt?: number };
  heading?: string;
  subhead?: string;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: number;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

const ease = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const EvidenceBoard: React.FC<EvidenceBoardProps> = ({
  cards,
  strings = [],
  stamp,
  heading,
  subhead,
  zoomFrom = 1.0,
  zoomTo = 1.07,
  panX = 0,
  width = 1080,
  height = 960,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const dur = Math.max(0.1, durationInFrames / fps);
  const p = STORY_PALETTES.docBoard;
  const zoom = interpolate(t, [0, dur], [zoomFrom, zoomTo], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const driftX = interpolate(t, [0, dur], [-panX * 0.5, panX * 0.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: p.bg, ...style }}>
      {/* Warm cork/slate ambient gradient + faint grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at 50% 44%, rgba(255,214,158,0.12) 0%, rgba(20,14,10,0) 52%, rgba(8,5,4,0.62) 100%)",
        }}
      />
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: Math.ceil(width / 90) }, (_, i) => (
          <line key={`v${i}`} x1={i * 90} y1={0} x2={i * 90} y2={height} stroke={p.grid} strokeWidth={1.4} />
        ))}
        {Array.from({ length: Math.ceil(height / 90) }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i * 90} x2={width} y2={i * 90} stroke={p.grid} strokeWidth={1.4} />
        ))}
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate3d(${driftX.toFixed(1)}px, 0, 0) scale(${zoom.toFixed(4)})`,
          transformOrigin: "50% 48%",
        }}
      >
        {/* Sagging quadratic bezier red strings with soft shadow */}
        <svg width={width} height={height} style={{ position: "absolute", inset: 0, zIndex: 2 }}>
          {strings.map((s, i) => {
            const u = ease((t - (s.startAt ?? 0.35)) / Math.max(0.05, s.dur ?? 0.7));
            if (u <= 0) return null;
            const ax = (s.from[0] / 100) * width;
            const ay = (s.from[1] / 100) * height;
            const bx0 = (s.to[0] / 100) * width;
            const by0 = (s.to[1] / 100) * height;
            const bx = ax + (bx0 - ax) * u;
            const by = ay + (by0 - ay) * u;
            const sagPx = (s.sag ?? 38) * Math.max(0.35, u);
            const mx = (ax + bx) * 0.5;
            const my = (ay + by) * 0.5 + sagPx;
            const d = `M ${ax.toFixed(1)},${ay.toFixed(1)} Q ${mx.toFixed(1)},${my.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`;
            const ds = `M ${ax.toFixed(1)},${(ay + 5).toFixed(1)} Q ${mx.toFixed(1)},${(my + 8).toFixed(1)} ${bx.toFixed(1)},${(by + 5).toFixed(1)}`;
            return (
              <g key={i}>
                <path d={ds} fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth={5} strokeLinecap="round" />
                <path d={d} fill="none" stroke={p.red} strokeWidth={4} strokeLinecap="round" />
                <circle cx={ax} cy={ay} r={7.5} fill={p.red} stroke="#5c0f0e" strokeWidth={1.6} />
                <circle cx={bx} cy={by} r={7.5} fill={p.red} stroke="#5c0f0e" strokeWidth={1.6} />
              </g>
            );
          })}
        </svg>

        {/* Archival cards with masking tape corners */}
        {cards.map((c, idx) => {
          const u = ease((t - (c.appearAt ?? idx * 0.15)) / 0.36);
          if (u <= 0) return null;
          const sc = 0.88 + 0.12 * u;
          return (
            <div
              key={c.id}
              style={{
                position: "absolute",
                left: `${c.x}%`,
                top: `${c.y}%`,
                width: c.w,
                minHeight: c.h,
                padding: 18,
                background: `linear-gradient(165deg, #fffdf8 0%, ${p.paper} 100%)`,
                color: p.ink,
                borderRadius: 4,
                border: "1px solid rgba(60,44,28,0.18)",
                boxShadow: "0 22px 46px rgba(0,0,0,0.56), 0 4px 12px rgba(0,0,0,0.28)",
                transform: `translate(-50%, -50%) rotate(${c.rot ?? 0}deg) scale(${sc.toFixed(4)})`,
                opacity: u,
                zIndex: 3 + idx,
                fontFamily: STORY_FONTS.mono,
              }}
            >
              {/* Masking tape strip */}
              <div
                style={{
                  position: "absolute",
                  top: -12,
                  left: "50%",
                  width: 78,
                  height: 22,
                  background: "rgba(238, 224, 184, 0.78)",
                  boxShadow: "0 2px 5px rgba(0,0,0,0.22)",
                  transform: `translateX(-50%) rotate(${idx % 2 === 0 ? -4 : 3}deg)`,
                }}
              />
              {/* Red push pin */}
              <div
                style={{
                  position: "absolute",
                  top: -9,
                  left: "50%",
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: `radial-gradient(circle at 35% 35%, #ff786b 0%, ${p.red} 65%, #7a1210 100%)`,
                  transform: "translateX(-50%)",
                  boxShadow: "0 3px 6px rgba(0,0,0,0.48)",
                }}
              />
              {c.img && (
                <Img src={staticFile(c.img)} style={{ width: "100%", height: c.h ? c.h - 40 : 180, objectFit: "cover", filter: "sepia(0.32) contrast(1.08)", marginBottom: 10 }} />
              )}
              {c.title && (
                <div style={{ fontSize: 18, fontWeight: 700, borderBottom: "2px solid rgba(52,38,26,0.22)", paddingBottom: 6, marginBottom: 8, letterSpacing: 0.4 }}>
                  {c.title}
                </div>
              )}
              {c.lines?.map((ln, li) => (
                <div key={li} style={{ fontSize: 14, lineHeight: 1.55, opacity: 0.92 }}>
                  {ln}
                </div>
              ))}
              {c.circle && (
                <svg
                  viewBox="0 0 420 230"
                  preserveAspectRatio="none"
                  style={{
                    position: "absolute",
                    left: -34,
                    top: -26,
                    width: "calc(100% + 68px)",
                    height: "calc(100% + 52px)",
                    pointerEvents: "none",
                    transform: "rotate(-1.8deg)",
                  }}
                >
                  <ellipse
                    cx={210}
                    cy={115}
                    rx={198}
                    ry={102}
                    fill="none"
                    stroke={p.red}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeDasharray="1040"
                    strokeDashoffset={(1 - u) * 1040}
                  />
                </svg>
              )}
            </div>
          );
        })}

        {/* Red ink stamp */}
        {stamp && t >= (stamp.appearAt ?? 0.65) && (
          <div
            style={{
              position: "absolute",
              left: `${stamp.x ?? 52}%`,
              top: `${stamp.y ?? 76}%`,
              padding: "10px 28px",
              border: `6px solid ${p.red}`,
              background: "rgba(255,248,236,0.08)",
              color: p.red,
              fontFamily: STORY_FONTS.impact,
              fontSize: 54,
              letterSpacing: 4,
              transform: `translate(-50%, -50%) rotate(-9deg) scale(${interpolate(t, [stamp.appearAt ?? 0.65, (stamp.appearAt ?? 0.65) + 0.14], [1.75, 1.0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }).toFixed(4)})`,
              opacity: 0.94,
              zIndex: 20,
              boxShadow: "0 0 0 2px rgba(208,49,45,0.22), 0 8px 20px rgba(0,0,0,0.35)",
            }}
          >
            {stamp.text}
          </div>
        )}
      </div>

      {/* Overhead spotlight vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 50%, rgba(10,6,4,0.56) 100%)",
          zIndex: 25,
        }}
      />

      {/* Typewriter heading tag */}
      {(heading || subhead) && (
        <div
          style={{
            position: "absolute",
            left: 34,
            top: 28,
            background: p.labelBg,
            color: p.labelFg,
            padding: "10px 18px",
            borderLeft: `5px solid ${p.red}`,
            boxShadow: "0 10px 26px rgba(0,0,0,0.42)",
            fontFamily: STORY_FONTS.mono,
            zIndex: 30,
          }}
        >
          {heading && <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 0.6 }}>{heading.slice(0, Math.max(1, Math.floor(t * 28)))}</div>}
          {subhead && <div style={{ fontSize: 14, opacity: 0.8, marginTop: 3 }}>{subhead}</div>}
        </div>
      )}
    </div>
  );
};

export interface VintageFilmProps {
  title?: string;
  subtitle?: string;
  year?: string;
  intertitle?: boolean;
  iris?: boolean;
  width?: number;
  height?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export const VintageFilm: React.FC<VintageFilmProps> = ({
  title = "ARCHIVE RECORD",
  subtitle,
  year,
  intertitle = false,
  iris = true,
  width = 1080,
  height = 960,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const dur = Math.max(0.2, durationInFrames / fps);
  // Boiling-line quantization at 12 fps
  const q = Math.floor(t * 12);
  const weaveX = (h1(q * 19 + 3) - 0.5) * 2.6;
  const weaveY = (h1(q * 31 + 7) - 0.5) * 3.0;
  const flicker = 0.95 + h1(frame * 13 + 5) * 0.05;
  const p = STORY_PALETTES.vintage;

  const irisPct = iris
    ? Math.min(
        interpolate(t, [0, 0.45], [0, 120], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        interpolate(t, [dur - 0.4, dur], [120, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      )
    : 120;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        overflow: "hidden",
        background: intertitle ? p.bg : p.paper,
        clipPath: iris ? `circle(${irisPct}% at 50% 50%)` : undefined,
        ...style,
      }}
    >
      <div style={{ position: "absolute", inset: 0, transform: `translate(${weaveX}px, ${weaveY}px)`, filter: `sepia(0.5) contrast(1.06) brightness(${flicker.toFixed(3)})` }}>
        {intertitle ? (
          <div style={{ position: "absolute", inset: 48, border: `4px solid ${p.paper}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", color: p.paper, padding: 36 }}>
            <div style={{ position: "absolute", inset: 12, border: `1px solid ${p.mid}` }} />
            <div style={{ position: "absolute", inset: 22, border: `1px solid ${p.mid}`, opacity: 0.4 }} />
            {year && <div style={{ fontFamily: STORY_FONTS.mono, fontSize: 24, letterSpacing: 5, color: p.mid, marginBottom: 14 }}>{year}</div>}
            <div style={{ fontFamily: STORY_FONTS.serif, fontStyle: "italic", fontSize: 64, lineHeight: 1.08 }}>{title}</div>
            <div style={{ width: 180, height: 4, background: p.red, margin: "20px 0" }} />
            {subtitle && <div style={{ fontFamily: STORY_FONTS.serif, fontSize: 34, opacity: 0.92 }}>{subtitle}</div>}
          </div>
        ) : (
          <>
            {children}
            {title && (
              <div style={{ position: "absolute", left: 42, top: 32, color: p.ink, fontFamily: STORY_FONTS.serif, fontSize: 40, fontWeight: 700 }}>
                {year ? `${title} · ${year}` : title}
              </div>
            )}
          </>
        )}
      </div>

      {/* Vertical film scratches & dust */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {[0, 1].map((i) => {
          const sx = h1(q * 41 + i * 97) * width;
          return <line key={i} x1={sx} y1={0} x2={sx + (h1(q + i) - 0.5) * 14} y2={height} stroke={i === 0 ? "rgba(235,225,200,0.3)" : "rgba(40,30,20,0.3)"} strokeWidth={1.2} />;
        })}
        {[0, 1, 2, 3].map((i) => (
          <circle key={`d${i}`} cx={h1(frame * 17 + i * 53) * width} cy={h1(frame * 29 + i * 71) * height} r={1.4 + h1(frame + i) * 1.8} fill="rgba(25,18,12,0.4)" />
        ))}
      </svg>

      {/* Warm film vignette */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 48%, rgba(16,10,6,0.72) 100%)" }} />
    </div>
  );
};
