// Track 4 — Geopolitical & Route Choreography Engine for Map2D / Globe3D.
// Haversine distance, compass bearings, multi-stop animated map camera tours, and 24 verified world/India hubs.
import { greatCircleArc } from "./Map2D.tsx";

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const EARTH_RADIUS_KM = 6371.0088;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeInOutCubic = (u: number): number => {
  const x = clamp01(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** 24 verified [lon, lat] world, India, and strategic maritime chokepoint coordinates. */
export const GEO_PRESET_HUBS: Record<string, [number, number]> = {
  NewDelhi: [77.209, 28.6139],
  Mumbai: [72.8777, 19.076],
  Bengaluru: [77.5946, 12.9716],
  Kolkata: [88.3639, 22.5726],
  Tokyo: [139.6917, 35.6895],
  Beijing: [116.4074, 39.9042],
  Seoul: [126.978, 37.5665],
  Taiwan: [121.5654, 25.033],
  Singapore: [103.8198, 1.3521],
  Dubai: [55.2708, 25.2048],
  Sydney: [151.2093, -33.8688],
  London: [-0.1276, 51.5072],
  Paris: [2.3522, 48.8566],
  Berlin: [13.405, 52.52],
  Moscow: [37.6173, 55.7558],
  Istanbul: [28.9784, 41.0082],
  Cairo: [31.2357, 30.0444],
  NewYork: [-74.006, 40.7128],
  SanFrancisco: [-122.4194, 37.7749],
  WashingtonDC: [-77.0369, 38.9072],
  SuezCanal: [32.342, 30.5852],
  StraitOfHormuz: [56.25, 26.5667],
  MalaccaStrait: [101.0, 2.5],
  PanamaCanal: [-79.919, 9.08],
};

/** Exact spherical Haversine distance in kilometers between two [lon, lat] points. */
export function haversineKm(a: [number, number], b: [number, number]): number {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = (lat2 - lat1) * DEG2RAD;
  const dLon = (lon2 - lon1) * DEG2RAD;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);
  const h = s1 * s1 + Math.cos(lat1 * DEG2RAD) * Math.cos(lat2 * DEG2RAD) * s2 * s2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(Math.max(0, h))));
}

/** Clean human-readable distance formatter ("1,420 km" or "882 mi"). */
export function formatDistanceKm(km: number, unit: "km" | "mi" = "km"): string {
  const val = unit === "mi" ? km * 0.621371 : km;
  return `${Math.round(val).toLocaleString("en-US")} ${unit}`;
}

/** Initial compass bearing (0..360 deg, 0 = North, 90 = East) along great-circle from a -> b. */
export function routeHeadingDeg(a: [number, number], b: [number, number]): number {
  const lon1 = a[0] * DEG2RAD;
  const lat1 = a[1] * DEG2RAD;
  const lon2 = b[0] * DEG2RAD;
  const lat2 = b[1] * DEG2RAD;
  const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
  return ((Math.atan2(y, x) * RAD2DEG) + 360) % 360;
}

export interface MapTourStop {
  center: [number, number];
  zoom: number;
  holdFrames: number;
  travelFrames?: number; // frames to swoop to next stop
  label?: string;
}

export interface MapCameraTourState {
  center: [number, number];
  zoom: number;
  activeStopIndex: number;
  inTransit: boolean;
  transitProgress: number;
}

/**
 * Multi-stop Johnny-Harris / Vox style animated map camera tour with parabolic swoop zoom-out
 * during travel between distant stops and steady hold-dwell at each destination.
 */
export function evaluateMapCameraTour(stops: readonly MapTourStop[], frame: number): MapCameraTourState {
  if (stops.length === 0) {
    return { center: [0, 20], zoom: 1, activeStopIndex: 0, inTransit: false, transitProgress: 0 };
  }
  if (stops.length === 1) {
    return { center: stops[0].center, zoom: stops[0].zoom, activeStopIndex: 0, inTransit: false, transitProgress: 0 };
  }

  let cursor = 0;
  for (let i = 0; i < stops.length; i++) {
    const cur = stops[i];
    const holdEnd = cursor + Math.max(1, cur.holdFrames);
    if (frame < holdEnd || i === stops.length - 1) {
      return {
        center: cur.center,
        zoom: cur.zoom,
        activeStopIndex: i,
        inTransit: false,
        transitProgress: 0,
      };
    }
    const travelF = Math.max(1, cur.travelFrames ?? 24);
    const travelEnd = holdEnd + travelF;
    if (frame < travelEnd) {
      const next = stops[i + 1];
      const u = clamp01((frame - holdEnd) / travelF);
      const e = easeInOutCubic(u);
      const lon = cur.center[0] + (next.center[0] - cur.center[0]) * e;
      const lat = cur.center[1] + (next.center[1] - cur.center[1]) * e;
      const baseZoom = cur.zoom + (next.zoom - cur.zoom) * e;
      // Parabolic swoop zoom-out proportional to distance
      const distKm = haversineKm(cur.center, next.center);
      const swoopDip = Math.min(0.45, (distKm / 9000) * 0.35) * Math.sin(u * Math.PI);
      const zoom = Math.max(1, baseZoom * (1 - swoopDip));
      return {
        center: [lon, lat],
        zoom,
        activeStopIndex: u < 0.5 ? i : i + 1,
        inTransit: true,
        transitProgress: u,
      };
    }
    cursor = travelEnd;
  }

  const last = stops[stops.length - 1];
  return { center: last.center, zoom: last.zoom, activeStopIndex: stops.length - 1, inTransit: false, transitProgress: 0 };
}

/** Deterministic route travel evaluator returning progress [0..1], current [lon, lat], and heading. */
export function evaluateRouteTravel(
  from: [number, number],
  to: [number, number],
  frame: number,
  startFrame: number,
  durationFrames: number,
): { progress: number; position: [number, number]; headingDeg: number; distanceKm: number } {
  const u = clamp01((frame - startFrame) / Math.max(1, durationFrames));
  const e = easeInOutCubic(u);
  const arc = greatCircleArc(from, to, 64);
  const idx = Math.min(arc.length - 1, Math.floor(e * (arc.length - 1)));
  const nextIdx = Math.min(arc.length - 1, idx + 1);
  const pos = arc[idx] ?? to;
  const headingDeg = idx < nextIdx ? routeHeadingDeg(arc[idx], arc[nextIdx]) : routeHeadingDeg(from, to);
  return {
    progress: e,
    position: pos,
    headingDeg,
    distanceKm: haversineKm(from, to),
  };
}
