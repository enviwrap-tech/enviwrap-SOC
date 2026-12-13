import { Plot } from '@enviwrap/shared-types';

export interface MapSearchResult {
  id: string;
  label: string;
  sublabel: string;
  lat: number;
  lng: number;
  zoom: number;
  boundingBox?: [number, number, number, number]; // [southLat, northLat, westLng, eastLng]
}

const TAMIL_NADU_HUBS: Array<{ name: string; district: string; lat: number; lng: number; zoom: number }> = [
  { name: 'Annur', district: 'Coimbatore District, Tamil Nadu (641653)', lat: 11.2336, lng: 77.1332, zoom: 16 },
  { name: 'Karumathampatti', district: 'Annur–Avinashi Belt, Coimbatore', lat: 11.1118, lng: 77.1765, zoom: 16 },
  { name: 'Kariampalayam', district: 'Annur Taluk, Coimbatore', lat: 11.2485, lng: 77.1225, zoom: 16 },
  { name: 'Pasur', district: 'Annur Taluk, Coimbatore', lat: 11.2175, lng: 77.1515, zoom: 16 },
  { name: 'Pogalur', district: 'Annur Taluk, Coimbatore', lat: 11.2580, lng: 77.1120, zoom: 16 },
  { name: 'Kanjapalli', district: 'Annur Taluk, Coimbatore', lat: 11.2090, lng: 77.1450, zoom: 16 },
  { name: 'Alathur', district: 'Annur Taluk, Coimbatore', lat: 11.2640, lng: 77.1180, zoom: 16 },
  { name: 'Mettupalayam', district: 'Coimbatore District, Tamil Nadu', lat: 11.2990, lng: 76.9350, zoom: 15 },
  { name: 'Avinashi', district: 'Tiruppur District, Tamil Nadu', lat: 11.1926, lng: 77.2685, zoom: 15 },
  { name: 'Sulur', district: 'Coimbatore District, Tamil Nadu', lat: 11.0283, lng: 77.1260, zoom: 15 },
  { name: 'Pollachi', district: 'Coimbatore District, Tamil Nadu', lat: 10.6583, lng: 77.0087, zoom: 15 },
  { name: 'Kinathukadavu', district: 'Coimbatore District, Tamil Nadu', lat: 10.8214, lng: 77.0185, zoom: 16 },
  { name: 'Udumalpet', district: 'Tiruppur District, Tamil Nadu', lat: 10.5881, lng: 77.2478, zoom: 15 },
  { name: 'Coimbatore', district: 'Tamil Nadu, India', lat: 11.0168, lng: 76.9558, zoom: 14 },
  { name: 'Tiruppur', district: 'Tamil Nadu, India', lat: 11.1085, lng: 77.3411, zoom: 14 },
  { name: 'Erode', district: 'Tamil Nadu, India', lat: 11.3410, lng: 77.7172, zoom: 14 },
  { name: 'Gobichettipalayam', district: 'Erode District, Tamil Nadu', lat: 11.4540, lng: 77.4420, zoom: 15 },
  { name: 'Sathyamangalam', district: 'Erode District, Tamil Nadu', lat: 11.5050, lng: 77.2380, zoom: 15 },
  { name: 'Salem', district: 'Tamil Nadu, India', lat: 11.6643, lng: 78.1460, zoom: 14 },
  { name: 'Namakkal', district: 'Tamil Nadu, India', lat: 11.2189, lng: 78.1677, zoom: 15 },
  { name: 'Karur', district: 'Tamil Nadu, India', lat: 10.9601, lng: 78.0766, zoom: 15 },
  { name: 'Dindigul', district: 'Tamil Nadu, India', lat: 10.3624, lng: 77.9695, zoom: 15 },
  { name: 'Madurai', district: 'Tamil Nadu, India', lat: 9.9252, lng: 78.1198, zoom: 14 },
  { name: 'Thanjavur', district: 'Cauvery Delta, Tamil Nadu', lat: 10.7870, lng: 79.1378, zoom: 14 },
  { name: 'Tiruchirappalli', district: 'Tamil Nadu, India', lat: 10.7905, lng: 78.7047, zoom: 14 },
  { name: 'Chennai', district: 'Tamil Nadu, India', lat: 13.0827, lng: 80.2707, zoom: 14 }
];

export function parseCoordinateQuery(raw: string): [number, number] | null {
  const m = raw.trim().match(/^(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

export function getInstantMapSuggestions(query: string, existingPlots: Plot[] = []): MapSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: MapSearchResult[] = [];

  // 1. Direct lat, lng paste
  const coords = parseCoordinateQuery(query);
  if (coords) {
    results.push({
      id: `coord-${coords[0]}-${coords[1]}`,
      label: `GPS Coordinates: ${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}`,
      sublabel: 'Jump directly to exact coordinates (Zoom 19x)',
      lat: coords[0],
      lng: coords[1],
      zoom: 19
    });
  }

  // 2. Existing Plot / Patta / Survey / Farmer match
  for (const plot of existingPlots) {
    const cad = plot.cadastral;
    const hit =
      plot.plotCode.toLowerCase().includes(q) ||
      plot.farmerName.toLowerCase().includes(q) ||
      (cad?.pattaNumber && cad.pattaNumber.toLowerCase().includes(q)) ||
      (cad?.surveyNumber && cad.surveyNumber.toLowerCase().includes(q)) ||
      (cad?.revenueVillage && cad.revenueVillage.toLowerCase().includes(q));

    if (hit && plot.boundary?.coordinates?.[0]?.length) {
      const pts = plot.boundary.coordinates[0];
      const lat = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const lng = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      results.push({
        id: `plot-${plot.id}`,
        label: `${plot.plotCode} — ${plot.farmerName}`,
        sublabel: `${cad?.revenueVillage || 'Parcel'} • Patta ${cad?.pattaNumber || '1428'} • ${cad?.surveyNumber || ''}`,
        lat,
        lng,
        zoom: 18
      });
    }
  }

  // 3. Built-in Tamil Nadu Agro Hubs
  for (const hub of TAMIL_NADU_HUBS) {
    if (hub.name.toLowerCase().includes(q) || hub.district.toLowerCase().includes(q)) {
      results.push({
        id: `hub-${hub.name}`,
        label: hub.name,
        sublabel: hub.district,
        lat: hub.lat,
        lng: hub.lng,
        zoom: hub.zoom
      });
    }
  }

  return results.slice(0, 6);
}

export async function searchMapAreas(
  query: string,
  existingPlots: Plot[] = [],
  signal?: AbortSignal
): Promise<MapSearchResult[]> {
  const local = getInstantMapSuggestions(query, existingPlots);
  const trimmed = query.trim();
  if (trimmed.length < 2 || parseCoordinateQuery(trimmed)) {
    return local;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(
      trimmed
    )}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal
    });
    if (!res.ok) return local;
    const data = (await res.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
      boundingbox?: [string, string, string, string];
      type?: string;
    }>;

    const remote: MapSearchResult[] = data.map(item => {
      const parts = item.display_name.split(',').map(s => s.trim());
      const label = parts[0] || item.display_name;
      const sublabel = parts.slice(1, 4).join(', ') || 'India';
      const bb =
        item.boundingbox && item.boundingbox.length === 4
          ? ([
              Number(item.boundingbox[0]),
              Number(item.boundingbox[1]),
              Number(item.boundingbox[2]),
              Number(item.boundingbox[3])
            ] as [number, number, number, number])
          : undefined;
      return {
        id: `osm-${item.place_id}`,
        label,
        sublabel,
        lat: Number(item.lat),
        lng: Number(item.lon),
        zoom: 16.5,
        boundingBox: bb
      };
    });

    // Combine local matches + remote OSM places without duplicates
    const combined = [...local];
    for (const r of remote) {
      if (!combined.some(c => Math.abs(c.lat - r.lat) < 0.005 && Math.abs(c.lng - r.lng) < 0.005)) {
        combined.push(r);
      }
    }
    return combined.slice(0, 7);
  } catch {
    return local;
  }
}
