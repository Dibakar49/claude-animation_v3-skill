// Track 4 — Story World Visual Engines Upgrade:
// DossierStage2D (declassified redacted document reveal),
// ComicPanelStage2D + computeComicPanels (dynamic multi-panel manga/comic layout),
// BlueprintStage2D (engineering cyanotype technical grid stage).
// 100% deterministic, zero Math.random/Date.now.
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../../core/safeZones.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutQuint = (u: number): number => 1 - Math.pow(1 - clamp01(u), 5);

// ─── 1. DossierStage2D (Declassified / Redacted Document Reveal) ─────────────

export interface DossierLine {
  text: string;
  redacted?: boolean;
  revealAtFrame?: number;
  highlight?: boolean;
}

export interface DossierStage2DProps {
  caseNumber?: string;
  stamp?: string; // e.g. "DECLASSIFIED" | "TOP SECRET"
  stampColor?: string;
  heading: string;
  lines: readonly DossierLine[];
  date?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Documentary classified dossier stage with animated black redaction-bar peels and angled stamp slam. */
export const DossierStage2D: React.FC<DossierStage2DProps> = ({
  caseNumber = "FILE #049-X",
  stamp = "DECLASSIFIED",
  stampColor = "#b91c1c",
  heading,
  lines,
  date = "1999-08-14",
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const stampSp = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 14, stiffness: 210, mass: 0.7 } });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 35%, #2a241d 0%, #120f0c 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "130px 64px",
        fontFamily: "'Courier New', ui-monospace, monospace",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          background: "linear-gradient(165deg, #f5eedc 0%, #e7dbc0 100%)",
          border: "2px solid #b5a382",
          borderRadius: 10,
          padding: "46px 42px",
          boxShadow: "0 34px 72px rgba(0,0,0,0.65)",
          color: "#1c1917",
        }}
      >
        {/* Top dossier metadata bar */}
        <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #292524", paddingBottom: 12, marginBottom: 26, fontSize: 19, fontWeight: 800, letterSpacing: 1.5 }}>
          <span>{caseNumber}</span>
          <span>{date}</span>
        </div>

        {/* Angled classification stamp */}
        <div
          style={{
            position: "absolute",
            top: 38,
            right: 36,
            padding: "8px 18px",
            border: `4px solid ${stampColor}`,
            borderRadius: 8,
            color: stampColor,
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: 2.5,
            transform: `rotate(-11deg) scale(${interpolate(stampSp, [0, 1], [1.85, 1], CLAMP).toFixed(3)})`,
            opacity: frame < 6 ? 0 : clamp01(stampSp * 1.2) * 0.86,
          }}
        >
          {stamp}
        </div>

        <div style={{ fontSize: 38, fontWeight: 900, lineHeight: 1.15, marginBottom: 24, fontFamily: MOTION_THEME.font, letterSpacing: -0.5 }}>
          {heading}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {lines.map((ln, i) => {
            const revealAt = ln.revealAtFrame ?? 16 + i * 12;
            const peel = ln.redacted ? easeOutQuint(interpolate(frame, [revealAt, revealAt + 14], [0, 1], CLAMP)) : 1;
            const barWidthPct = ln.redacted ? (1 - peel) * 100 : 0;
            return (
              <div key={i} style={{ position: "relative", fontSize: 25, fontWeight: 700, lineHeight: 1.38 }}>
                <span
                  style={{
                    background: ln.highlight ? "rgba(250, 204, 21, 0.45)" : "transparent",
                    padding: ln.highlight ? "2px 6px" : 0,
                    borderRadius: 4,
                  }}
                >
                  {ln.text}
                </span>
                {barWidthPct > 0.5 && (
                  <div
                    style={{
                      position: "absolute",
                      right: 0,
                      top: 2,
                      bottom: 2,
                      width: `${barWidthPct.toFixed(1)}%`,
                      background: "#111111",
                      borderRadius: 3,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── 2. ComicPanelStage2D + computeComicPanels ───────────────────────────────

export type ComicLayoutKind = "action3" | "grid4" | "tallSplit" | "heroDiagonal";

export interface ComicPanelRect {
  left: number;   // 0..1
  top: number;    // 0..1
  width: number;  // 0..1
  height: number; // 0..1
  clipPath?: string;
}

/** Pure deterministic normalized [0..1] comic/manga panel layout calculator. */
export function computeComicPanels(layout: ComicLayoutKind, gutter = 0.022): ComicPanelRect[] {
  const g = Math.max(0, Math.min(0.06, gutter));
  const half = (1 - g) / 2;
  if (layout === "grid4") {
    return [
      { left: 0, top: 0, width: half, height: half },
      { left: half + g, top: 0, width: half, height: half },
      { left: 0, top: half + g, width: half, height: half },
      { left: half + g, top: half + g, width: half, height: half },
    ];
  }
  if (layout === "tallSplit") {
    return [
      { left: 0, top: 0, width: half, height: 1 },
      { left: half + g, top: 0, width: half, height: 1 },
    ];
  }
  if (layout === "heroDiagonal") {
    return [
      { left: 0, top: 0, width: 1, height: 0.54, clipPath: "polygon(0 0, 100% 0, 100% 88%, 0 100%)" },
      { left: 0, top: 0.52, width: 1, height: 0.48, clipPath: "polygon(0 12%, 100% 0, 100% 100%, 0 100%)" },
    ];
  }
  // action3: wide hero top + 2 punchy bottom panels
  const topH = 0.52;
  const botH = 1 - topH - g;
  return [
    { left: 0, top: 0, width: 1, height: topH },
    { left: 0, top: topH + g, width: half, height: botH },
    { left: half + g, top: topH + g, width: half, height: botH },
  ];
}

export interface ComicPanelItem {
  content: React.ReactNode;
  caption?: string;
  bg?: string;
  appearAtFrame?: number;
}

/** Manga / comic book multi-panel stage with bold ink frames, staggered slam-ins, and caption boxes. */
export const ComicPanelStage2D: React.FC<{
  layout?: ComicLayoutKind;
  panels: readonly ComicPanelItem[];
  inkColor?: string;
  bgColor?: string;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ layout = "action3", panels, inkColor = "#0b0b10", bgColor = "#f8fafc", staggerFrames = 8, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const rects = computeComicPanels(layout);

  return (
    <AbsoluteFill style={{ background: bgColor, padding: 36, ...style }}>
      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        {rects.map((r, i) => {
          const item = panels[i];
          if (!item) return null;
          const at = item.appearAtFrame ?? i * staggerFrames;
          const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 14, stiffness: 195, mass: 0.68 } });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${(r.left * 100).toFixed(2)}%`,
                top: `${(r.top * 100).toFixed(2)}%`,
                width: `${(r.width * 100).toFixed(2)}%`,
                height: `${(r.height * 100).toFixed(2)}%`,
                background: item.bg ?? "#1e293b",
                border: `7px solid ${inkColor}`,
                boxShadow: `10px 10px 0px ${inkColor}`,
                clipPath: r.clipPath,
                overflow: "hidden",
                boxSizing: "border-box",
                opacity: frame < at ? 0 : clamp01(sp * 1.3),
                transform: `scale(${interpolate(sp, [0, 1], [1.14, 1], CLAMP).toFixed(4)})`,
              }}
            >
              {item.content}
              {item.caption && (
                <div
                  style={{
                    position: "absolute",
                    top: 16,
                    left: 16,
                    padding: "8px 16px",
                    background: "#fde047",
                    border: `4px solid ${inkColor}`,
                    boxShadow: `4px 4px 0px ${inkColor}`,
                    color: inkColor,
                    fontFamily: MOTION_THEME.font,
                    fontSize: 22,
                    fontWeight: 900,
                    textTransform: "uppercase",
                    letterSpacing: 0.6,
                  }}
                >
                  {item.caption}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ─── 3. BlueprintStage2D (Engineering Cyanotype Technical Grid Stage) ─────────

export interface BlueprintStage2DProps {
  title: string;
  specCode?: string;
  scaleLabel?: string;
  children?: React.ReactNode;
  gridSize?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}

/** Engineering cyanotype / technical blueprint grid stage with title block and animated coordinate sweep. */
export const BlueprintStage2D: React.FC<BlueprintStage2DProps> = ({
  title,
  specCode = "DWG-01 // REV 3.0",
  scaleLabel = "SCALE 1:100",
  children,
  gridSize = 54,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const t = frame / Math.max(1, fps);
  const scanY = ((t * 18) % 100);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #0b2545 0%, #133c6e 55%, #0a1f3a 100%)",
        fontFamily: "ui-monospace, Menlo, monospace",
        color: "#e0f2fe",
        ...style,
      }}
    >
      {/* Major + minor blueprint grid */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          backgroundImage: `
            linear-gradient(to right, rgba(125,211,252,0.14) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(125,211,252,0.14) 1px, transparent 1px)
          `,
          backgroundSize: `${gridSize}px ${gridSize}px`,
        }}
      />
      {/* Subtle horizontal scan sweep */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${scanY.toFixed(1)}%`,
          height: 3,
          background: "linear-gradient(90deg, transparent, rgba(56,189,248,0.55), transparent)",
          pointerEvents: "none",
        }}
      />
      {/* Outer technical border */}
      <div style={{ position: "absolute", inset: 34, border: "2px solid rgba(186,230,253,0.45)", pointerEvents: "none" }} />
      {/* Top spec header */}
      <div style={{ position: "absolute", top: 52, left: 56, right: 56, display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 800, color: "#7dd3fc", letterSpacing: 1.5 }}>
        <span>{specCode}</span>
        <span>{scaleLabel}</span>
      </div>
      {/* Inner content slot */}
      <AbsoluteFill style={{ padding: "110px 64px 160px" }}>{children}</AbsoluteFill>
      {/* Bottom architectural title block */}
      <div
        style={{
          position: "absolute",
          bottom: 52,
          left: 56,
          right: 56,
          padding: "16px 22px",
          border: "2px solid rgba(186,230,253,0.55)",
          background: "rgba(9, 26, 48, 0.85)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 26, fontWeight: 900, letterSpacing: 1.4, textTransform: "uppercase" }}>{title}</span>
        <span style={{ fontSize: 16, fontWeight: 700, color: "#7dd3fc" }}>VERIFIED · 9:16</span>
      </div>
    </AbsoluteFill>
  );
};
