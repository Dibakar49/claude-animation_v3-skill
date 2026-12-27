// Deterministic VO-synced lip-sync helper (new in content-skill-v3).
// Maps word-level timestamps (`[word, onsetS, endS]`) and time `t` to a Character3D `Mouth` shape.
import type { Mouth, Word } from "./types.ts";

const ROUND_VOWELS = /[ouōūओऔउऊ]/i;
const WIDE_VOWELS = /[aeāīअआएऐ]/i;
const CLOSED_CONS = /^[mbpमबपभ]$/i;

export interface MouthSample {
  mouth: Mouth;
  open: number;
  speaking: boolean;
  word: string | null;
}

/** Return the mouth shape and 0..1 openness at time `t` seconds from a `Word[]` transcript. */
export function mouthSampleAt(words: readonly Word[], t: number): MouthSample {
  for (let i = 0; i < words.length; i++) {
    const [raw, a, b] = words[i];
    if (t < a || t > b) continue;
    const dur = Math.max(0.06, b - a);
    const u = (t - a) / dur;
    const clean = raw.replace(/[^\p{L}\p{N}\p{M}]/gu, "");
    const syllables = Math.max(1, Math.min(4, Math.ceil(clean.length / 3)));
    const phase = Math.sin(u * Math.PI * syllables);
    const open = Math.max(0, Math.min(1, Math.abs(phase)));

    if (clean.length === 1 && CLOSED_CONS.test(clean)) {
      return { mouth: "flat", open: 0.05, speaking: true, word: raw };
    }
    if (/[!]$/.test(raw) && open > 0.65) {
      return { mouth: "yell", open, speaking: true, word: raw };
    }
    if (open < 0.16) {
      return { mouth: "smile", open, speaking: true, word: raw };
    }
    if (ROUND_VOWELS.test(clean) && open > 0.45 && (u > 0.25 && u < 0.78)) {
      return { mouth: "o", open, speaking: true, word: raw };
    }
    if (WIDE_VOWELS.test(clean) && open > 0.6) {
      return { mouth: "open", open, speaking: true, word: raw };
    }
    return { mouth: open > 0.4 ? "open" : "grin", open, speaking: true, word: raw };
  }
  return { mouth: "smile", open: 0, speaking: false, word: null };
}

/** Convenience helper matching the V3 spec: `mouthAt(WORDS, t) -> Mouth`. */
export function mouthAt(words: readonly Word[], t: number, idle: Mouth = "smile"): Mouth {
  const s = mouthSampleAt(words, t);
  return s.speaking ? s.mouth : idle;
}
