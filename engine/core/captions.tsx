// Burned-in Shorts captions: 1-2 lowercase words per chunk, swapped instantly on onset, shown 2 frames early,
// held until next onset, all-white by default, centered at 70% height in full-screen or yPct=0.49 on SplitScreen2D divider.
import React from "react";
import type { Chunk, Word } from "./types.ts";

export type { Chunk, Word };

const letters = (w: string): number => w.replace(/[^\p{L}\p{N}\p{M}]/gu, "").length;
const norm = (w: string): string => w.toLowerCase().replace(/[^\p{L}\p{N}\p{M}'-]/gu, "");

export const makeChunks = (words: Word[], pictureEnd: number, fps = 30): Chunk[] => {
  const out: Chunk[] = [];
  let i = 0;
  while (i < words.length) {
    const w = words[i];
    const n = words[i + 1];
    const endsSentence = /[.?!,।]$/.test(w[0]);
    const two = !!n && !endsSentence && letters(w[0]) <= 4 && letters(n[0]) <= 5 && letters(w[0]) + letters(n[0]) <= 9;
    const ws = two ? [w[0], n[0]] : [w[0]];
    out.push({ words: ws.map((x) => x.toLowerCase()), a: Math.max(0, w[1] - 2 / fps), b: 0 });
    i += ws.length;
  }
  out.forEach((c, k) => {
    c.b = k + 1 < out.length ? out[k + 1].a : pictureEnd;
  });
  return out;
};

export const Captions: React.FC<{
  chunks: Chunk[];
  t: number;
  accent?: Set<string>;
  accentColor?: string;
  until?: number;
  width?: number;
  height?: number;
  yPct?: number;
  fontScale?: number;
  styleMode?: "clean" | "boldBox" | "softGlow";
}> = ({
  chunks,
  t,
  accent = new Set(),
  accentColor = "#ffffff",
  until = Infinity,
  width = 1080,
  height = 1920,
  yPct = 0.7,
  fontScale = 1,
  styleMode = "clean",
}) => {
  const c = chunks.find((x) => t >= x.a && t < x.b);
  if (!c || t > until) return null;
  const k = (width / 1080) * fontScale;
  let used = false;
  return (
    <div
      style={{
        position: "absolute",
        left: 48 * k,
        right: 48 * k,
        top: height * yPct - 70 * k,
        minHeight: 140 * k,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        alignContent: "center",
        gap: `${10 * k}px ${24 * k}px`,
        textAlign: "center",
        pointerEvents: "none",
      }}
    >
      {c.words.map((w, i) => {
        const key = !used && accent.has(norm(w));
        if (key) used = true;
        return (
          <span
            key={i}
            style={{
              fontFamily: "Poppins, 'Noto Sans Devanagari', sans-serif",
              fontWeight: 800,
              fontSize: 92 * k,
              lineHeight: 1.04,
              letterSpacing: -0.5 * k,
              color: key ? accentColor : "#ffffff",
              WebkitTextStroke: styleMode === "boldBox" ? `${4 * k}px #120a10` : `${14 * k}px #120a10`,
              paintOrder: "stroke fill",
              background: styleMode === "boldBox" ? "rgba(10, 12, 20, 0.78)" : undefined,
              padding: styleMode === "boldBox" ? `${4 * k}px ${18 * k}px` : undefined,
              borderRadius: styleMode === "boldBox" ? 18 * k : undefined,
              textShadow:
                styleMode === "softGlow"
                  ? `0 0 ${24 * k}px rgba(255,255,255,0.4), 0 ${8 * k}px ${18 * k}px rgba(0,0,0,0.7)`
                  : `0 ${8 * k}px ${18 * k}px rgba(0,0,0,0.65)`,
              textWrap: "balance",
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};
