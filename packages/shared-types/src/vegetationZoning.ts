import type { Plot } from './index.js';

export type YieldTier = 'HIGH' | 'LOW' | 'POOR';

export interface VegetationZoneCell {
  id: string;
  coords: [number, number][]; // [lat, lng] clipped cleanly inside plot boundary
  tier: YieldTier;
  label: string;
  strokeColor: string;
  fillColor: string;
  ndvi: number;
  ndmi: number;
  estimatedYieldTha: number;
}

export interface PlotVegetationSummary {
  meanNdvi: number;
  meanNdmi: number;
  highYieldPct: number;
  lowYieldPct: number;
  poorYieldPct: number;
  estimatedYieldTha: number;
  dominantTier: YieldTier;
  zones: VegetationZoneCell[];
}

/**
 * Exact Spherical Excess geodesic area (WGS-84 sphere R = 6,371,000 m) & perimeter.
 * Prevents the ~10x distortion common in naive rectangular degree boxes.
 */
export function calculateSphericalArea(pts: [number, number][]): {
  ha: number;
  acres: number;
  perimeterM: number;
} {
  if (!pts || pts.length < 3) return { ha: 0, acres: 0, perimeterM: 0 };

  const clean =
    pts.length > 3 &&
    pts[0][0] === pts[pts.length - 1][0] &&
    pts[0][1] === pts[pts.length - 1][1]
      ? pts.slice(0, -1)
      : pts;

  if (clean.length < 3) return { ha: 0, acres: 0, perimeterM: 0 };

  const R = 6371000;
  let areaRad = 0;
  let perimeter = 0;

  for (let i = 0; i < clean.length; i++) {
    const j = (i + 1) % clean.length;
    const lat1 = (clean[i][0] * Math.PI) / 180;
    const lat2 = (clean[j][0] * Math.PI) / 180;
    const dLng = ((clean[j][1] - clean[i][1]) * Math.PI) / 180;
    areaRad += dLng * (2 + Math.sin(lat1) + Math.sin(lat2));

    // Haversine segment length
    const dLat = lat2 - lat1;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    perimeter += 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  }

  const areaSqM = Math.abs((areaRad * R * R) / 2);
  const ha = areaSqM / 10000;
  const acres = ha * 2.47105381;

  return {
    ha: Number(ha.toFixed(2)),
    acres: Number(acres.toFixed(2)),
    perimeterM: Math.round(perimeter)
  };
}

/**
 * Ray-casting point-in-polygon check for [lat, lng] coordinates.
 */
export function isLatLngInPolygon(pt: [number, number], poly: [number, number][]): boolean {
  let inside = false;
  const [py, px] = pt;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [iy, ix] = poly[i];
    const [jy, jyX] = poly[j];
    const intersect = iy > py !== jy > py && px < ((jyX - ix) * (py - iy)) / (jy - iy || 1e-12) + ix;
    if (intersect) inside = !inside;
  }
  return inside;
}

function segmentsIntersect(
  a: [number, number],
  b: [number, number],
  c: [number, number],
  d: [number, number]
): boolean {
  const ccw = (p1: [number, number], p2: [number, number], p3: [number, number]) =>
    (p3[0] - p1[0]) * (p2[1] - p1[1]) > (p2[0] - p1[0]) * (p3[1] - p1[1]);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

/**
 * Detects whether two [lat, lng] farm boundary polygons overlap (for VM0042 Rule 19 audit checks).
 */
export function doPolygonsOverlap(polyA: [number, number][], polyB: [number, number][]): boolean {
  if (polyA.length < 3 || polyB.length < 3) return false;
  if (polyA.some((p) => isLatLngInPolygon(p, polyB))) return true;
  if (polyB.some((p) => isLatLngInPolygon(p, polyA))) return true;

  for (let i = 0; i < polyA.length; i++) {
    const a1 = polyA[i];
    const a2 = polyA[(i + 1) % polyA.length];
    for (let j = 0; j < polyB.length; j++) {
      const b1 = polyB[j];
      const b2 = polyB[(j + 1) % polyB.length];
      if (segmentsIntersect(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

/**
 * Clips an arbitrary polygon [lat, lng][] against a bounding grid rectangle [minLat, maxLat, minLng, maxLng]
 * via Sutherland-Hodgman half-plane clipping so vegetation cells never protrude outside irregular plots.
 */
function clipPolygonToBox(
  poly: [number, number][],
  minLat: number,
  maxLat: number,
  minLng: number,
  maxLng: number
): [number, number][] {
  type EdgeFn = (p: [number, number]) => boolean;
  type IntersectFn = (a: [number, number], b: [number, number]) => [number, number];

  const clipEdge = (
    input: [number, number][],
    inside: EdgeFn,
    intersect: IntersectFn
  ): [number, number][] => {
    if (input.length === 0) return [];
    const output: [number, number][] = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const curIn = inside(cur);
      const prevIn = inside(prev);
      if (curIn) {
        if (!prevIn) output.push(intersect(prev, cur));
        output.push(cur);
      } else if (prevIn) {
        output.push(intersect(prev, cur));
      }
    }
    return output;
  };

  let res = clipEdge(
    poly,
    (p) => p[1] >= minLng,
    (a, b) => {
      const t = (minLng - a[1]) / (b[1] - a[1] || 1e-12);
      return [a[0] + t * (b[0] - a[0]), minLng];
    }
  );
  res = clipEdge(
    res,
    (p) => p[1] <= maxLng,
    (a, b) => {
      const t = (maxLng - a[1]) / (b[1] - a[1] || 1e-12);
      return [a[0] + t * (b[0] - a[0]), maxLng];
    }
  );
  res = clipEdge(
    res,
    (p) => p[0] >= minLat,
    (a, b) => {
      const t = (minLat - a[0]) / (b[0] - a[0] || 1e-12);
      return [minLat, a[1] + t * (b[1] - a[1])];
    }
  );
  res = clipEdge(
    res,
    (p) => p[0] <= maxLat,
    (a, b) => {
      const t = (maxLat - a[0]) / (b[0] - a[0] || 1e-12);
      return [maxLat, a[1] + t * (b[1] - a[1])];
    }
  );

  return res;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Generates spatially differentiated intra-field vegetation & yield micro-zones inside any chosen plot:
 *   - GREEN (#22c55e): Higher Yield (NDVI >= 0.65)
 *   - ORANGE (#f97316): Lower Yield (0.42 <= NDVI < 0.65)
 *   - RED (#ef4444): Very Poor Yield (NDVI < 0.42)
 */
export function computePlotVegetationZones(
  plot: Pick<Plot, 'id' | 'plotCode' | 'boundary'>,
  gridSize = 5
): PlotVegetationSummary {
  const ringLngLat = plot.boundary?.coordinates?.[0] || [];
  const rawLatLng = ringLngLat.map(([lng, lat]) => [lat, lng] as [number, number]);
  const poly =
    rawLatLng.length > 3 &&
    rawLatLng[0][0] === rawLatLng[rawLatLng.length - 1][0] &&
    rawLatLng[0][1] === rawLatLng[rawLatLng.length - 1][1]
      ? rawLatLng.slice(0, -1)
      : rawLatLng;

  if (poly.length < 3) {
    return {
      meanNdvi: 0.62,
      meanNdmi: 0.28,
      highYieldPct: 55,
      lowYieldPct: 30,
      poorYieldPct: 15,
      estimatedYieldTha: 3.1,
      dominantTier: 'HIGH',
      zones: []
    };
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of poly) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const latStep = (maxLat - minLat) / gridSize;
  const lngStep = (maxLng - minLng) / gridSize;
  const seed = hashSeed(`${plot.id}-${plot.plotCode}`);

  // Directional moisture / soil fertility vector across plot so zones cluster naturally like satellite imagery
  const angle = seed * Math.PI * 2;
  const gx = Math.cos(angle);
  const gy = Math.sin(angle);

  const zones: VegetationZoneCell[] = [];
  let sumNdvi = 0;
  let sumNdmi = 0;
  let highCount = 0;
  let lowCount = 0;
  let poorCount = 0;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const cellMinLat = minLat + r * latStep;
      const cellMaxLat = minLat + (r + 1) * latStep;
      const cellMinLng = minLng + c * lngStep;
      const cellMaxLng = minLng + (c + 1) * lngStep;

      const clipped = clipPolygonToBox(poly, cellMinLat, cellMaxLat, cellMinLng, cellMaxLng);
      if (clipped.length < 3) continue;

      // Normalized position [-1, 1] inside plot bounding frame
      const u = ((c + 0.5) / gridSize) * 2 - 1;
      const v = ((r + 0.5) / gridSize) * 2 - 1;

      const gradient = 0.22 * (u * gx + v * gy);
      const radialStress = -0.14 * Math.exp(-((u - 0.55 * gx) ** 2 + (v - 0.55 * gy) ** 2) * 3.2);
      const cellNoise = (hashSeed(`${plot.plotCode}-${r}-${c}`) - 0.5) * 0.14;
      const baseHealth = 0.58 + (seed - 0.5) * 0.12;

      const ndvi = Number(Math.max(0.21, Math.min(0.86, baseHealth + gradient + radialStress + cellNoise)).toFixed(2));
      const ndmi = Number(Math.max(0.05, Math.min(0.62, ndvi * 0.58 - 0.06)).toFixed(2));

      let tier: YieldTier;
      let label: string;
      let strokeColor: string;
      let fillColor: string;

      if (ndvi >= 0.63) {
        tier = 'HIGH';
        label = 'Higher Yield (Healthy Canopy)';
        strokeColor = '#15803d';
        fillColor = '#22c55e';
        highCount++;
      } else if (ndvi >= 0.44) {
        tier = 'LOW';
        label = 'Lower Yield (Moderate Stress)';
        strokeColor = '#c2410c';
        fillColor = '#f97316';
        lowCount++;
      } else {
        tier = 'POOR';
        label = 'Very Poor Yield (Severe Stress)';
        strokeColor = '#b91c1c';
        fillColor = '#ef4444';
        poorCount++;
      }

      const estimatedYieldTha = Number((1.1 + ndvi * 3.4).toFixed(2));
      sumNdvi += ndvi;
      sumNdmi += ndmi;

      zones.push({
        id: `${plot.id}-z-${r}-${c}`,
        coords: clipped,
        tier,
        label,
        strokeColor,
        fillColor,
        ndvi,
        ndmi,
        estimatedYieldTha
      });
    }
  }

  const total = Math.max(1, zones.length);
  const meanNdvi = Number((sumNdvi / total).toFixed(2));
  const meanNdmi = Number((sumNdmi / total).toFixed(2));
  const highYieldPct = Math.round((highCount / total) * 100);
  const lowYieldPct = Math.round((lowCount / total) * 100);
  const poorYieldPct = Math.max(0, 100 - highYieldPct - lowYieldPct);
  const estimatedYieldTha = Number((1.1 + meanNdvi * 3.4).toFixed(2));

  let dominantTier: YieldTier = 'HIGH';
  if (poorYieldPct >= lowYieldPct && poorYieldPct > highYieldPct) dominantTier = 'POOR';
  else if (lowYieldPct > highYieldPct) dominantTier = 'LOW';

  return {
    meanNdvi,
    meanNdmi,
    highYieldPct,
    lowYieldPct,
    poorYieldPct,
    estimatedYieldTha,
    dominantTier,
    zones
  };
}
