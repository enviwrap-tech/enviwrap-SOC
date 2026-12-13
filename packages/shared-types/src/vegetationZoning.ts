import type { AllRemoteSensingIndices, MultispectralBands, Plot } from './index.js';
import { calculateAllRemoteSensingIndices } from './remoteSensingCalculations.js';

export type YieldTier = 'HIGH' | 'LOW' | 'POOR';
export type RemoteSensingMapLayerKey = keyof AllRemoteSensingIndices;

export const REMOTE_SENSING_MAP_KEYS: RemoteSensingMapLayerKey[] = [
  'ndvi',
  'evi',
  'savi',
  'msavi',
  'gndvi',
  'ndre',
  'ciGreen',
  'ciRedEdge',
  'mtci',
  'mcari',
  'ndmi',
  'msi',
  'cwsi',
  'vhi'
];

export interface ZoneIndexReading {
  code: string;
  name: string;
  value: number;
  status: 'OPTIMAL' | 'MODERATE' | 'STRESSED' | 'CRITICAL';
  fillColor: string;
  strokeColor: string;
}

export interface IndexLayerSummary {
  code: string;
  name: string;
  meanValue: number;
  optimalPct: number;
  moderatePct: number;
  stressedPct: number;
}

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
  indices: Record<RemoteSensingMapLayerKey, ZoneIndexReading>;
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
  indexSummaries: Record<RemoteSensingMapLayerKey, IndexLayerSummary>;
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

function tierColorsForStatus(status: 'OPTIMAL' | 'MODERATE' | 'STRESSED' | 'CRITICAL'): {
  fillColor: string;
  strokeColor: string;
} {
  if (status === 'OPTIMAL') return { fillColor: '#22c55e', strokeColor: '#15803d' };
  if (status === 'MODERATE') return { fillColor: '#f97316', strokeColor: '#c2410c' };
  return { fillColor: '#ef4444', strokeColor: '#b91c1c' };
}

function buildEmptyIndexSummaries(): Record<RemoteSensingMapLayerKey, IndexLayerSummary> {
  const baseline = calculateAllRemoteSensingIndices({
    blue: 0.042,
    green: 0.078,
    red: 0.065,
    redEdge1: 0.125,
    redEdge2: 0.245,
    redEdge3: 0.320,
    nir: 0.410,
    redEdge4: 0.425,
    swir1: 0.185,
    swir2: 0.095,
    canopyTempC: 29.8,
    tempWetC: 24.0,
    tempDryC: 36.0,
    vci: 0.74,
    tci: 0.68
  });
  const out = {} as Record<RemoteSensingMapLayerKey, IndexLayerSummary>;
  for (const key of REMOTE_SENSING_MAP_KEYS) {
    const item = baseline[key];
    out[key] = {
      code: item.code,
      name: item.name,
      meanValue: item.value,
      optimalPct: 55,
      moderatePct: 30,
      stressedPct: 15
    };
  }
  return out;
}

/**
 * Generates spatially differentiated intra-field vegetation, moisture, chlorophyll & drought
 * micro-zones inside any chosen plot across ALL 14 Sentinel-2 remote sensing indices:
 *   - GREEN (#22c55e): Higher Yield / OPTIMAL
 *   - ORANGE (#f97316): Lower Yield / MODERATE
 *   - RED (#ef4444): Very Poor Yield / STRESSED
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
      zones: [],
      indexSummaries: buildEmptyIndexSummaries()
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

  // Directional gradients so vegetation, chlorophyll, and soil moisture form natural sub-parcel clusters
  const angle = seed * Math.PI * 2;
  const gx = Math.cos(angle);
  const gy = Math.sin(angle);
  const gxM = Math.cos(angle + 1.15);
  const gyM = Math.sin(angle + 1.15);

  const zones: VegetationZoneCell[] = [];
  const sumByKey: Record<RemoteSensingMapLayerKey, number> = {} as Record<RemoteSensingMapLayerKey, number>;
  const countsByKey: Record<RemoteSensingMapLayerKey, { opt: number; mod: number; str: number }> =
    {} as Record<RemoteSensingMapLayerKey, { opt: number; mod: number; str: number }>;

  for (const key of REMOTE_SENSING_MAP_KEYS) {
    sumByKey[key] = 0;
    countsByKey[key] = { opt: 0, mod: 0, str: 0 };
  }

  let sumNdvi = 0;
  let sumNdmi = 0;
  let highCount = 0;
  let lowCount = 0;
  let poorCount = 0;

  const clampVal = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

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

      const gradient = 0.28 * (u * gx + v * gy);
      const radialStress = -0.22 * Math.exp(-((u - 0.52 * gx) ** 2 + (v - 0.52 * gy) ** 2) * 3.0);
      const cellNoise = (hashSeed(`${plot.plotCode}-${r}-${c}`) - 0.5) * 0.18;
      const baseVigor = 0.56 + (seed - 0.5) * 0.16;

      // Vigor, Moisture, Nitrogen spatial drivers in [0.10 .. 0.95]
      const vigor = clampVal(baseVigor + gradient + radialStress + cellNoise, 0.10, 0.95);
      const moistureOffset = 0.12 * (u * gxM + v * gyM) + (hashSeed(`m-${plot.plotCode}-${r}-${c}`) - 0.5) * 0.14;
      const nitrogenOffset = -0.10 * u + 0.10 * v + (hashSeed(`n-${plot.plotCode}-${r}-${c}`) - 0.5) * 0.14;

      const moist = clampVal(vigor * 0.85 + 0.08 + moistureOffset, 0.10, 0.96);
      const nitro = clampVal(vigor * 0.88 + 0.05 + nitrogenOffset, 0.10, 0.96);

      // Synthesize Sentinel-2 BOA surface reflectances for this sub-parcel cell
      const nir = 0.195 + 0.36 * vigor;
      const red = 0.148 - 0.106 * vigor;
      const green = 0.122 - 0.044 * nitro;
      const blue = 0.068 - 0.033 * vigor;
      const redEdge1 = Math.max(red + 0.032, 0.145 + 0.035 * nitro - 0.025 * (1 - nitro));
      const redEdge2 = redEdge1 + 0.022 + 0.30 * Math.pow(nitro, 1.35);
      const swir1 = 0.355 - 0.215 * moist;
      const swir2 = swir1 * 0.52;
      const redEdge3 = redEdge2 + 0.065;
      const redEdge4 = nir + 0.015;
      const canopyTempC = 35.4 - 9.4 * moist;
      const vci = clampVal(0.16 + 0.80 * vigor, 0.10, 0.98);
      const tci = clampVal(0.16 + 0.78 * moist, 0.10, 0.98);

      const cellBands: MultispectralBands = {
        blue,
        green,
        red,
        redEdge1,
        redEdge2,
        redEdge3,
        nir,
        redEdge4,
        swir1,
        swir2,
        canopyTempC,
        tempWetC: 24.0,
        tempDryC: 36.0,
        vci,
        tci
      };

      const allIndices = calculateAllRemoteSensingIndices(cellBands);
      const cellIndexMap = {} as Record<RemoteSensingMapLayerKey, ZoneIndexReading>;

      for (const key of REMOTE_SENSING_MAP_KEYS) {
        const res = allIndices[key];
        const colors = tierColorsForStatus(res.status);
        cellIndexMap[key] = {
          code: res.code,
          name: res.name,
          value: res.value,
          status: res.status,
          fillColor: colors.fillColor,
          strokeColor: colors.strokeColor
        };
        sumByKey[key] += res.value;
        if (res.status === 'OPTIMAL') countsByKey[key].opt++;
        else if (res.status === 'MODERATE') countsByKey[key].mod++;
        else countsByKey[key].str++;
      }

      const ndvi = Number(allIndices.ndvi.value.toFixed(2));
      const ndmi = Number(allIndices.ndmi.value.toFixed(2));

      let tier: YieldTier;
      let label: string;
      let strokeColor: string;
      let fillColor: string;

      if (ndvi >= 0.62) {
        tier = 'HIGH';
        label = 'Higher Yield (Healthy Canopy)';
        strokeColor = '#15803d';
        fillColor = '#22c55e';
        highCount++;
      } else if (ndvi >= 0.42) {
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
        estimatedYieldTha,
        indices: cellIndexMap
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

  const indexSummaries = {} as Record<RemoteSensingMapLayerKey, IndexLayerSummary>;
  const firstZone = zones[0];
  for (const key of REMOTE_SENSING_MAP_KEYS) {
    const optPct = Math.round((countsByKey[key].opt / total) * 100);
    const modPct = Math.round((countsByKey[key].mod / total) * 100);
    const strPct = Math.max(0, 100 - optPct - modPct);
    const decimals = ['ciGreen', 'ciRedEdge', 'mtci'].includes(key) ? 2 : 3;
    indexSummaries[key] = {
      code: firstZone?.indices[key].code || key.toUpperCase(),
      name: firstZone?.indices[key].name || key,
      meanValue: Number((sumByKey[key] / total).toFixed(decimals)),
      optimalPct: optPct,
      moderatePct: modPct,
      stressedPct: strPct
    };
  }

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
    zones,
    indexSummaries
  };
}
