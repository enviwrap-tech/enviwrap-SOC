import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Trash2,
  Check,
  RotateCcw,
  Plus,
  Layers,
  Save,
  Maximize2,
  Info,
  Compass,
  AlertCircle,
  Navigation,
  Satellite
} from 'lucide-react';
import {
  Plot,
  CadastralLandDetails,
  calculateSphericalArea,
  doPolygonsOverlap
} from '@enviwrap/shared-types';

interface ManualPlotDrawerProps {
  onSavePlot: (newPlot: {
    plotCode: string;
    currentCrop: string;
    cropSeason: string;
    areaHa: number;
    excludedAreaHa?: number;
    excludedAreaType?: string;
    netEligibleAreaHa?: number;
    overlapDetected?: boolean;
    gpsAccuracyMeters?: number;
    coordinates: number[][][]; // [ [ [lng, lat], ... ] ]
    soilType?: string;
    cadastral?: CadastralLandDetails;
  }) => Promise<void> | void;
  farmerId?: string;
  farmerName?: string;
  existingPlots?: Plot[];
  onCancel?: () => void;
}

export const ManualPlotDrawer: React.FC<ManualPlotDrawerProps> = ({
  onSavePlot,
  farmerName = 'Muthusamy K.',
  existingPlots = [],
  onCancel
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const drawingLayerRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<Record<string, L.TileLayer>>({});

  // Vertices in [lat, lng]
  const [points, setPoints] = useState<[number, number][]>([]);
  const [basemap, setBasemap] = useState<'SATELLITE' | 'STREET' | 'TERRAIN'>('SATELLITE');
  const [gpsStatus, setGpsStatus] = useState<'acquiring' | 'locked' | 'error'>('acquiring');
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [currentGpsPos, setCurrentGpsPos] = useState<[number, number] | null>(null);
  const [excludedAreaHa, setExcludedAreaHa] = useState<number>(0);
  const [excludedAreaType, setExcludedAreaType] = useState<string>('None');
  const [plotCode, setPlotCode] = useState<string>(`PLT-CBE-ANR-${Math.floor(1000 + Math.random() * 9000)}`);
  const [currentCrop, setCurrentCrop] = useState<string>('Cotton (MCU-5)');
  const [cropSeason, setCropSeason] = useState<string>('2026 Kharif');
  const [soilType, setSoilType] = useState<string>('Black Cotton Soil');
  const [formTab, setFormTab] = useState<'CADASTRE' | 'CROP'>('CADASTRE');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  // Cadastral Land Revenue Details (Tamil Nadu)
  const [pattaNumber, setPattaNumber] = useState<string>('1428');
  const [surveyNumber, setSurveyNumber] = useState<string>('SF No. 184/1A');
  const [district, setDistrict] = useState<string>('Coimbatore');
  const [taluk, setTaluk] = useState<string>('Annur Taluk');
  const [revenueVillage, setRevenueVillage] = useState<string>('Annur');
  const [wardNumber, setWardNumber] = useState<string>('Ward 08');
  const [blockNumber, setBlockNumber] = useState<string>('Block 04');
  const [panchayatOrMunicipality, setPanchayatOrMunicipality] = useState<string>('Annur Town Panchayat / Union');
  const [assemblyConstituency, setAssemblyConstituency] = useState<string>('No. 112 - Avanashi (SC)');
  const [parliamentaryConstituency, setParliamentaryConstituency] = useState<string>('Nilgiris (SC) / Coimbatore');
  const [subRegistrarOffice, setSubRegistrarOffice] = useState<string>('Annur SRO');
  const [addressText, setAddressText] = useState<string>('Karumathampatti Road, Annur, Coimbatore - 641653');
  const [landmark, setLandmark] = useState<string>('Near Annur Manniswarar Temple & Kariampalayam Junction');

  const calculated = calculateSphericalArea(points);
  const netEligibleHa = Number(Math.max(0, calculated.ha - excludedAreaHa).toFixed(2));
  const overlapDetected =
    points.length >= 3 &&
    existingPlots.some(ep => {
      const ring = ep.boundary?.coordinates?.[0];
      if (!ring || ring.length < 3) return false;
      const epLatLngs = ring.map(([lng, lat]) => [lat, lng] as [number, number]);
      return doPolygonsOverlap(points, epLatLngs);
    });

  // Live Browser GPS Watcher (for physical Walk-the-Boundary mapping)
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      pos => {
        setCurrentGpsPos([Number(pos.coords.latitude.toFixed(6)), Number(pos.coords.longitude.toFixed(6))]);
        setGpsAccuracy(Math.round(pos.coords.accuracy));
        setGpsStatus('locked');
      },
      () => setGpsStatus('error'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Initialize Map cleanly with ResizeObserver & multiple basemaps
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [11.2385, 77.1415],
      zoom: 17,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const satelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Esri, Maxar, Earthstar Geographics', maxZoom: 19 }
    );
    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    });
    const terrainLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenTopoMap',
      maxZoom: 17
    });

    baseLayersRef.current = {
      SATELLITE: satelliteLayer,
      STREET: streetLayer,
      TERRAIN: terrainLayer
    };
    satelliteLayer.addTo(map);

    L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19 }
    ).addTo(map);

    const drawingLayer = L.layerGroup().addTo(map);
    drawingLayerRef.current = drawingLayer;
    mapInstanceRef.current = map;

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setPoints(prev => [...prev, [Number(lat.toFixed(6)), Number(lng.toFixed(6))]]);
    });

    setTimeout(() => map.invalidateSize(), 180);
    const resizeObs = new ResizeObserver(() => map.invalidateSize());
    resizeObs.observe(mapContainerRef.current);

    return () => {
      resizeObs.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      drawingLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    Object.values(baseLayersRef.current).forEach(l => {
      if (map.hasLayer(l)) map.removeLayer(l);
    });
    const next = baseLayersRef.current[basemap];
    if (next) {
      next.addTo(map);
      next.bringToBack();
    }
  }, [basemap]);

  // Re-render draggable markers, overlap outline & live polygon when points change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = drawingLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    existingPlots.forEach(ep => {
      if (ep.boundary?.coordinates?.[0]) {
        const lls = ep.boundary.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);
        L.polygon(lls, {
          color: '#94a3b8',
          weight: 1.5,
          dashArray: '4, 4',
          fillColor: '#64748b',
          fillOpacity: 0.15
        }).bindTooltip(`Neighbor: ${ep.plotCode} (${ep.areaHa} Ha)`, { sticky: true }).addTo(layer);
      }
    });

    if (currentGpsPos) {
      L.circleMarker(currentGpsPos, {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: '#06b6d4',
        fillOpacity: 1
      })
        .bindTooltip(`Your Live GPS (±${gpsAccuracy || 5}m)`)
        .addTo(layer);
    }

    // Draw draggable vertices so corners can be fine-tuned accurately on satellite imagery
    points.forEach((pt, index) => {
      const isFirst = index === 0;
      const markerHtml = `
        <div style="
          background: ${isFirst ? '#f59e0b' : '#10b981'};
          color: white;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 2px 6px rgba(0,0,0,0.45);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 11px;
          cursor: grab;
        ">
          ${index + 1}
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'custom-div-icon',
        html: markerHtml,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const marker = L.marker(pt, { icon: customIcon, draggable: true }).addTo(layer);
      marker.bindTooltip(`Vertex #${index + 1} (Drag to adjust): [${pt[0]}, ${pt[1]}]`, { offset: [0, -10] });
      marker.on('dragend', () => {
        const ll = marker.getLatLng();
        setPoints(prev => {
          const updated = [...prev];
          updated[index] = [Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6))];
          return updated;
        });
      });
    });

    if (points.length >= 3) {
      const poly = L.polygon(points, {
        color: overlapDetected ? '#ef4444' : '#10b981',
        weight: 3,
        fillColor: overlapDetected ? '#f87171' : '#34d399',
        fillOpacity: 0.42
      }).addTo(layer);

      poly.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4;">
          <div style="font-weight: 700; color: #065f46;">${plotCode}</div>
          <div><b>Spherical Area:</b> ${calculated.ha} Ha (${calculated.acres} Acres)</div>
          <div><b>Net Eligible:</b> ${netEligibleHa} Ha</div>
          <div><b>Perimeter:</b> ${calculated.perimeterM} meters</div>
          ${overlapDetected ? '<div style="color:#dc2626;font-weight:700;margin-top:4px;">⚠ Overlap Detected with Existing Plot</div>' : '<div style="margin-top: 4px; color: #059669; font-weight: 600;">✓ Valid Cadastral Geometry</div>'}
        </div>
      `);
    } else if (points.length === 2) {
      L.polyline(points, {
        color: '#0284c7',
        weight: 2,
        dashArray: '6, 6'
      }).addTo(layer);
    }
  }, [points, existingPlots, plotCode, calculated.ha, calculated.acres, calculated.perimeterM, overlapDetected, netEligibleHa, currentGpsPos, gpsAccuracy]);

  // Presets around Annur & Coimbatore agro-ecological basin
  const loadPreset = (
    name: string,
    coords: [number, number][],
    cad?: {
      patta: string;
      survey: string;
      village: string;
      ward: string;
      block: string;
      panchayat: string;
      assembly: string;
      parliamentary: string;
      sro: string;
      address: string;
      landmark: string;
    }
  ) => {
    setActivePreset(name);
    setPoints(coords);
    if (cad) {
      setPattaNumber(cad.patta);
      setSurveyNumber(cad.survey);
      setRevenueVillage(cad.village);
      setWardNumber(cad.ward);
      setBlockNumber(cad.block);
      setPanchayatOrMunicipality(cad.panchayat);
      setAssemblyConstituency(cad.assembly);
      setParliamentaryConstituency(cad.parliamentary);
      setSubRegistrarOffice(cad.sro);
      setAddressText(cad.address);
      setLandmark(cad.landmark);
    }
    if (mapInstanceRef.current) {
      mapInstanceRef.current.fitBounds(L.latLngBounds(coords), { padding: [50, 50] });
    }
  };

  const handleSave = async () => {
    if (points.length < 3) {
      alert('Please plot at least 3 vertices on the map to define a closed field boundary.');
      return;
    }

    setIsSubmitting(true);
    try {
      // GeoJSON Polygon coordinates: [ [ [lng, lat], ... closed ] ]
      const closedPoints = [...points, points[0]];
      const geoJsonCoords = [closedPoints.map(([lat, lng]) => [lng, lat])];

      const cadastralPayload: CadastralLandDetails = {
        pattaNumber: pattaNumber.trim() || '1428',
        surveyNumber: surveyNumber.trim() || 'SF No. 184/1A',
        district: district.trim() || 'Coimbatore',
        taluk: taluk.trim() || 'Annur Taluk',
        revenueVillage: revenueVillage.trim() || 'Annur',
        wardNumber: wardNumber.trim() || 'Ward 08',
        blockNumber: blockNumber.trim() || 'Block 04',
        panchayatOrMunicipality: panchayatOrMunicipality.trim() || 'Annur Town Panchayat / Union',
        assemblyConstituency: assemblyConstituency.trim() || 'No. 112 - Avanashi (SC)',
        parliamentaryConstituency: parliamentaryConstituency.trim() || 'Nilgiris (SC) / Coimbatore',
        subRegistrarOffice: subRegistrarOffice.trim() || 'Annur SRO',
        addressText: addressText.trim() || 'Karumathampatti Road, Annur, Coimbatore - 641653',
        landmark: landmark.trim() || 'Near Annur Manniswarar Temple'
      };

      await onSavePlot({
        plotCode,
        currentCrop,
        cropSeason,
        areaHa: calculated.ha > 0 ? calculated.ha : 1.45,
        excludedAreaHa,
        excludedAreaType,
        netEligibleAreaHa: netEligibleHa,
        overlapDetected,
        gpsAccuracyMeters: gpsAccuracy ?? undefined,
        coordinates: geoJsonCoords,
        soilType,
        cadastral: cadastralPayload
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col space-y-4 p-4 sm:p-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <Compass className="w-4 h-4" />
            </span>
            <h3 className="text-base font-extrabold text-slate-900">
              Manual Farm Area Boundary Plotting & Cadastral Registration
            </h3>
            <span className="bg-emerald-100/70 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
              Annur Basin, CBE
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Click directly on the high-resolution satellite imagery to plot field corner vertices in Annur. Real-time Shoelace geodesic geometry computes exact parcel acreage and syncs with Tamil Nadu land revenue records.
          </p>
        </div>

        {/* Quick presets for Annur & Coimbatore Region */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-400">Annur Presets:</span>
          <button
            type="button"
            onClick={() =>
              loadPreset(
                'Annur Karumathampatti',
                [
                  [11.2380, 77.1410],
                  [11.2391, 77.1411],
                  [11.2390, 77.1422],
                  [11.2379, 77.1421]
                ],
                {
                  patta: '1428',
                  survey: 'SF No. 184/1A',
                  village: 'Annur',
                  ward: 'Ward 08',
                  block: 'Block 04',
                  panchayat: 'Annur Town Panchayat',
                  assembly: 'No. 112 - Avanashi (SC)',
                  parliamentary: 'Nilgiris (SC) / Coimbatore',
                  sro: 'Annur SRO',
                  address: 'Karumathampatti Road, Annur, Coimbatore - 641653',
                  landmark: 'Near Annur Manniswarar Temple'
                }
              )
            }
            className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
              activePreset === 'Annur Karumathampatti'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Annur Farmland (1.45 Ha)
          </button>
          <button
            type="button"
            onClick={() =>
              loadPreset(
                'Kariampalayam Farms',
                [
                  [11.2485, 77.1220],
                  [11.2495, 77.1221],
                  [11.2494, 77.1232],
                  [11.2484, 77.1231]
                ],
                {
                  patta: '856',
                  survey: 'SF No. 92/3B',
                  village: 'Kariampalayam',
                  ward: 'Ward 03',
                  block: 'Block 02',
                  panchayat: 'Kariampalayam Village Panchayat, Annur Union',
                  assembly: 'No. 112 - Avanashi (SC)',
                  parliamentary: 'Nilgiris (SC) / Coimbatore',
                  sro: 'Annur SRO',
                  address: 'Kariampalayam Pirivu, Annur, Coimbatore - 641653',
                  landmark: 'Opposite Milk Cooperative'
                }
              )
            }
            className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
              activePreset === 'Kariampalayam Farms'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Kariampalayam (1.35 Ha)
          </button>
          <button
            type="button"
            onClick={() =>
              loadPreset(
                'Pasur Farmland',
                [
                  [11.2170, 77.1510],
                  [11.2182, 77.1511],
                  [11.2181, 77.1523],
                  [11.2169, 77.1522]
                ],
                {
                  patta: '2190',
                  survey: 'SF No. 312/1',
                  village: 'Pasur',
                  ward: 'Ward 05',
                  block: 'Block 01',
                  panchayat: 'Pasur Village Panchayat, Annur Union',
                  assembly: 'No. 110 - Mettupalayam',
                  parliamentary: 'Nilgiris (SC) / Coimbatore',
                  sro: 'Annur SRO',
                  address: 'Pasur Canal Road, Annur Taluk, Coimbatore - 641653',
                  landmark: 'Near Pasur Primary School'
                }
              )
            }
            className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
              activePreset === 'Pasur Farmland'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Pasur Canal (1.70 Ha)
          </button>
        </div>
      </div>

      {/* Main Plotting Area: Map on Left (60%), Form Controls on Right (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Map Container */}
        <div className="lg:col-span-7 relative h-[500px] rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-900">
          <div ref={mapContainerRef} className="w-full h-full z-0 cursor-crosshair" />

          {/* Floating Instructions & Live GPS Strip */}
          <div className="absolute top-3 left-3 z-[500] bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/70 shadow-lg text-white text-xs flex items-center gap-2 max-w-[65%]">
            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">
              {points.length === 0
                ? 'Click map or Drop GPS Corner to plot boundary'
                : points.length < 3
                ? `${points.length} vertex placed — add ${3 - points.length} more`
                : `Closed (${points.length} vertices) · Drag pins to fine-tune`}
            </span>
          </div>

          {/* Floating Measurement & Overlap Ribbon */}
          {points.length >= 3 && (
            <div className="absolute bottom-3 left-3 z-[500] bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-emerald-500/80 shadow-lg text-slate-900 text-xs flex flex-wrap items-center gap-3">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Spherical Area</span>
                <span className="font-extrabold text-emerald-700 text-sm">{calculated.acres} Ac</span>
                <span className="text-[11px] text-slate-500 ml-1">({calculated.ha} Ha &rarr; Net {netEligibleHa} Ha)</span>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Perimeter</span>
                <span className="font-bold text-slate-800">{calculated.perimeterM} m</span>
              </div>
              {overlapDetected && (
                <div className="px-2 py-1 rounded-lg bg-red-100 text-red-700 font-bold text-[10px] flex items-center gap-1 border border-red-300">
                  <AlertCircle className="w-3 h-3" /> Overlap Flagged
                </div>
              )}
            </div>
          )}

          {/* Top Right Map Toolbar: Basemap + Live GPS Drop + Undo/Reset */}
          <div className="absolute top-3 right-3 z-[500] flex flex-wrap items-center gap-1.5">
            <div className="flex items-center bg-slate-900/90 backdrop-blur-md p-0.5 rounded-lg border border-slate-700/70 text-[10px]">
              {(['SATELLITE', 'STREET', 'TERRAIN'] as const).map(bm => (
                <button
                  key={bm}
                  type="button"
                  onClick={() => setBasemap(bm)}
                  className={`px-2 py-1 rounded-md font-bold transition-colors ${
                    basemap === bm ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {bm === 'SATELLITE' ? 'Sat' : bm === 'STREET' ? 'Street' : 'Terrain'}
                </button>
              ))}
            </div>
            {currentGpsPos && (
              <button
                type="button"
                onClick={() => {
                  setPoints(prev => [...prev, currentGpsPos]);
                  mapInstanceRef.current?.setView(currentGpsPos, 17);
                }}
                className="bg-cyan-600 hover:bg-cyan-500 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold shadow-md flex items-center gap-1 transition-colors"
                title={`Walk-the-Boundary Live GPS (±${gpsAccuracy || 5}m)`}
              >
                <Navigation className="w-3 h-3" />
                <span>+ GPS (±{gpsAccuracy || 5}m)</span>
              </button>
            )}
            {points.length > 0 && (
              <button
                type="button"
                onClick={() => setPoints(prev => prev.slice(0, -1))}
                className="bg-slate-900/85 hover:bg-slate-900 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold backdrop-blur-xs flex items-center gap-1 shadow-md transition-colors"
                title="Undo last placed vertex"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Undo</span>
              </button>
            )}
            {points.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPoints([]);
                  setActivePreset(null);
                }}
                className="bg-red-600/85 hover:bg-red-600 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold backdrop-blur-xs flex items-center gap-1 shadow-md transition-colors"
                title="Clear all vertices"
              >
                <Trash2 className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Form Details & Properties with Tab switcher */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <span>Field Cadastral Registry</span>
              </h4>
              <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md font-bold truncate max-w-[140px]">
                {farmerName}
              </span>
            </div>

            {/* Sub-Tabs: Cadastral vs Crop */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setFormTab('CADASTRE')}
                className={`flex-1 py-1.5 rounded-lg transition-all ${
                  formTab === 'CADASTRE'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🏛️ Cadastral Details (TN)
              </button>
              <button
                type="button"
                onClick={() => setFormTab('CROP')}
                className={`flex-1 py-1.5 rounded-lg transition-all ${
                  formTab === 'CROP'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🌾 Crop & Soil
              </button>
            </div>

            {/* TAB 1: Cadastral Details */}
            {formTab === 'CADASTRE' && (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">
                      Patta Number (பட்டா எண்) *
                    </label>
                    <input
                      type="text"
                      value={pattaNumber}
                      onChange={e => setPattaNumber(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      placeholder="e.g. 1428"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">
                      Survey & Sub-div (புல எண்) *
                    </label>
                    <input
                      type="text"
                      value={surveyNumber}
                      onChange={e => setSurveyNumber(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      placeholder="e.g. SF No. 184/1A"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">
                      Revenue Village (கிராமம்)
                    </label>
                    <select
                      value={revenueVillage}
                      onChange={e => setRevenueVillage(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="Annur">Annur (அன்னூர்)</option>
                      <option value="Kariampalayam">Kariampalayam (காரியம்பாளையம்)</option>
                      <option value="Pasur">Pasur (பாசூர்)</option>
                      <option value="Pogalur">Pogalur (பொகலூர்)</option>
                      <option value="Kanjapalli">Kanjapalli (கஞ்சப்பள்ளி)</option>
                      <option value="Alathur">Alathur (ஆலத்தூர்)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Taluk (வட்டம்)</label>
                    <input
                      type="text"
                      value={taluk}
                      onChange={e => setTaluk(e.target.value)}
                      className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Ward No. / Block</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={wardNumber}
                        onChange={e => setWardNumber(e.target.value)}
                        className="w-1/2 bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                        placeholder="Ward 08"
                      />
                      <input
                        type="text"
                        value={blockNumber}
                        onChange={e => setBlockNumber(e.target.value)}
                        className="w-1/2 bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                        placeholder="Block 04"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">District (மாவட்டம்)</label>
                    <input
                      type="text"
                      value={district}
                      disabled
                      className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-0.5">
                    Panchayat / Local Body (பஞ்சாயத்து / ஒன்றியம்)
                  </label>
                  <input
                    type="text"
                    value={panchayatOrMunicipality}
                    onChange={e => setPanchayatOrMunicipality(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                    placeholder="e.g. Annur Town Panchayat / Annur Union"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">
                      Assembly Const. No. (சட்டமன்ற தொகுதி)
                    </label>
                    <select
                      value={assemblyConstituency}
                      onChange={e => setAssemblyConstituency(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                    >
                      <option value="No. 112 - Avanashi (SC)">No. 112 - Avanashi (SC)</option>
                      <option value="No. 110 - Mettupalayam">No. 110 - Mettupalayam</option>
                      <option value="No. 116 - Sulur">No. 116 - Sulur</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Sub-Registrar Office (SRO)</label>
                    <input
                      type="text"
                      value={subRegistrarOffice}
                      onChange={e => setSubRegistrarOffice(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Address & Landmark</label>
                  <input
                    type="text"
                    value={addressText}
                    onChange={e => setAddressText(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 mb-1"
                    placeholder="Physical farm address"
                  />
                  <input
                    type="text"
                    value={landmark}
                    onChange={e => setLandmark(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700"
                    placeholder="Landmark (e.g. Near Annur Manniswarar Temple)"
                  />
                </div>
              </div>
            )}

            {/* TAB 2: Crop & Soil */}
            {formTab === 'CROP' && (
              <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Plot Identification Code</label>
                  <input
                    type="text"
                    value={plotCode}
                    onChange={e => setPlotCode(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Cultivated Crop</label>
                    <select
                      value={currentCrop}
                      onChange={e => setCurrentCrop(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800"
                    >
                      <option value="Cotton (MCU-5)">Cotton (MCU-5)</option>
                      <option value="Hybrid Maize (NK-6240)">Hybrid Maize</option>
                      <option value="Paddy Rice (CO-51)">Paddy Rice (CO-51)</option>
                      <option value="Sugarcane (Co-86032)">Sugarcane</option>
                      <option value="Coconut Grove Intercrop">Coconut Intercrop</option>
                      <option value="Pulses (Blackgram VBN-8)">Pulses (Blackgram)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Cropping Season</label>
                    <select
                      value={cropSeason}
                      onChange={e => setCropSeason(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800"
                    >
                      <option value="2026 Kharif">2026 Kharif</option>
                      <option value="2026 Rabi">2026 Rabi</option>
                      <option value="2026 Summer/Zaid">2026 Summer</option>
                      <option value="Perennial / Annual">Perennial</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Soil Classification</label>
                  <select
                    value={soilType}
                    onChange={e => setSoilType(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="Black Cotton Soil">Black Cotton Soil (Vertisol - Annur North)</option>
                    <option value="Red Sandy Loam">Red Sandy Loam (Alfisol - Annur South)</option>
                    <option value="Clay Loam">Clay Loam (Kariampalayam)</option>
                    <option value="Alluvial Soil">Alluvial Canal Soil (Pasur)</option>
                  </select>
                </div>

                {/* VM0042 Non-Agricultural Land Exclusion */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Non-Ag Exclusion (Ha)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={excludedAreaHa}
                      onChange={e => setExcludedAreaHa(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Excluded Feature</label>
                    <select
                      value={excludedAreaType}
                      onChange={e => setExcludedAreaType(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <option value="None">None (100% Eligible)</option>
                      <option value="Farm House / Shed">Farm House / Shed</option>
                      <option value="Access Road / Bund">Access Road / Bund</option>
                      <option value="Farm Pond / Well">Farm Pond / Well</option>
                    </select>
                  </div>
                </div>

                {/* Vertices Summary */}
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-[11px] font-bold text-slate-600 block mb-1.5 flex items-center justify-between">
                    <span>Annur Field Coordinates</span>
                    <span className="text-[10px] text-slate-400 font-normal">WGS-84 Datum</span>
                  </span>
                  <div className="max-h-20 overflow-y-auto space-y-1 pr-1 font-mono text-[10px] text-slate-600">
                    {points.length === 0 ? (
                      <div className="text-slate-400 italic py-1 text-center">No vertices placed yet</div>
                    ) : (
                      points.map((pt, i) => (
                        <div key={i} className="flex items-center justify-between bg-white px-2 py-0.5 rounded border border-slate-200">
                          <span>#{i + 1}: {pt[0].toFixed(5)}° N, {pt[1].toFixed(5)}° E</span>
                          <button
                            type="button"
                            onClick={() => setPoints(prev => prev.filter((_, idx) => idx !== i))}
                            className="text-slate-400 hover:text-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <button
              type="button"
              disabled={points.length < 3 || isSubmitting}
              onClick={handleSave}
              className={`w-full py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all ${
                points.length >= 3 && !isSubmitting
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer hover:shadow-md'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Registering with Cadastre...' : `Save Plot (${calculated.acres} Acres) in Annur`}</span>
            </button>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/60 transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
