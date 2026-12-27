// Editorial storytelling palettes, typography tokens, and re-export of CARD_THEMES.
export { CARD_THEMES } from "../../fx/charts.tsx";

export const STORY_PALETTES = {
  docBoard: {
    bg: "#1f231e",
    grid: "rgba(210, 212, 185, 0.08)",
    paper: "#e9e0cb",
    ink: "#26221e",
    red: "#d0312d",
    labelBg: "#121210",
    labelFg: "#ebebdf",
  },
  vintage: {
    bg: "#16110c",
    paper: "#e2d0ac",
    mid: "#967c5c",
    dark: "#58422e",
    ink: "#34261a",
    red: "#b22820",
  },
  pixel: {
    grass: "#58b040",
    grassDark: "#3a8234",
    grassLight: "#96dc5a",
    skyDay: ["#3a76d6", "#b0dcf6"] as [string, string],
    skyDawn: ["#5a6ebe", "#ffbe8c"] as [string, string],
    skyNight: ["#0a0c22", "#282c5a"] as [string, string],
    captionGold: "#ffd646",
    outline: "#1a141e",
  },
  lowpoly: {
    skyTop: "#7fb4e6",
    skyBottom: "#e9e2cf",
    grass: "#6dae4a",
    sun: "#fff0d8",
    spaceBg: "#05060d",
  },
  cosmos: {
    bgTop: "#140c3f",
    bgMid: "#0c0830",
    bgBottom: "#26103f",
    haze: "#3a1f86",
    mint: "#3cf2a0",
    pink: "#ff3d6e",
    amber: "#ffc93b",
    blue: "#2f8cff",
    violet: "#8d7dff",
  },
} as const;

export const STORY_FONTS = {
  sans: "Poppins, Arial, sans-serif",
  display: "Archivo Black, Poppins, sans-serif",
  impact: "Anton, Poppins, sans-serif",
  serif: "Instrument Serif, Georgia, serif",
  mono: "Space Mono, monospace",
  marker: "Permanent Marker, cursive",
} as const;
