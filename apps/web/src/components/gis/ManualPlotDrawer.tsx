import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Trash2,
  RotateCcw,
  Save,
  Compass,
  AlertCircle,
  Navigation,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Move,
  Plus,
  Eye,
  Ruler,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import {
  Plot,
  CadastralLandDetails,
  calculateSphericalArea,
  doPolygonsOverlap
} from '@enviwrap/shared-types';
import { useAppLanguage } from '../../services/farmerI18n.js';
import { MapSearchResult } from '../../services/mapLocationSearch.js';
import { MapLocationSearchBar } from './MapLocationSearchBar.js';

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

function haversineMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const dLat = lat2 - lat1;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export const ManualPlotDrawer: React.FC<ManualPlotDrawerProps> = ({
  onSavePlot,
  farmerName = 'Muthusamy K.',
  existingPlots = [],
  onCancel
}) => {
  const { isTa } = useAppLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const drawingLayerRef = useRef<L.LayerGroup | null>(null);
  const searchLayerRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<Record<string, L.TileLayer>>({});
  const [hasSearchPin, setHasSearchPin] = useState<boolean>(false);

  // Live rubber-band shape refs for smooth 60fps corner/edge dragging
  const livePolyRef = useRef<L.Polygon | null>(null);
  const liveHaloRef = useRef<L.Polygon | null>(null);
  const liveOpenLineRef = useRef<L.Polyline | null>(null);

  // Vertices in [lat, lng]
  const [points, setPoints] = useState<[number, number][]>([]);
  const [editMode, setEditMode] = useState<'ADD' | 'ADJUST'>('ADD');
  const editModeRef = useRef<'ADD' | 'ADJUST'>('ADD');
  useEffect(() => {
    editModeRef.current = editMode;
  }, [editMode]);

  const [selectedVertexIdx, setSelectedVertexIdx] = useState<number | null>(null);
  const [basemap, setBasemap] = useState<'HD_HYBRID' | 'SATELLITE' | 'STREET' | 'TERRAIN'>('SATELLITE');
  const [showFillTint, setShowFillTint] = useState<boolean>(false); // Default clear outline for maximum bund visibility
  const [showEdgeLengths, setShowEdgeLengths] = useState<boolean>(true);
  const [currentZoom, setCurrentZoom] = useState<number>(17.5);
  const [nudgeStepM, setNudgeStepM] = useState<number>(1);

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
  const [district] = useState<string>('Coimbatore');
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

  // Live Browser GPS Watcher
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

  // Initialize Map with high zoom (up to 22) & smooth controls
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [11.2385, 77.1415],
      zoom: 17.5,
      maxZoom: 22,
      minZoom: 5,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 60,
      zoomControl: false
    });

    const hdHybridLayer = L.tileLayer(
      'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      { attribution: 'Google Satellite Hybrid', maxNativeZoom: 21, maxZoom: 22 }
    );
    const satelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Esri, Maxar, Earthstar Geographics', maxNativeZoom: 19, maxZoom: 22 }
    );
    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxNativeZoom: 19,
      maxZoom: 22
    });
    const terrainLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenTopoMap',
      maxNativeZoom: 17,
      maxZoom: 22
    });

    baseLayersRef.current = {
      HD_HYBRID: hdHybridLayer,
      SATELLITE: satelliteLayer,
      STREET: streetLayer,
      TERRAIN: terrainLayer
    };
    satelliteLayer.addTo(map);

    const drawingLayer = L.layerGroup().addTo(map);
    const searchLayer = L.layerGroup().addTo(map);
    drawingLayerRef.current = drawingLayer;
    searchLayerRef.current = searchLayer;
    mapInstanceRef.current = map;

    map.on('zoomend', () => {
      setCurrentZoom(Number(map.getZoom().toFixed(1)));
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (editModeRef.current !== 'ADD') return;
      const { lat, lng } = e.latlng;
      setPoints(prev => {
        const next = [...prev, [Number(lat.toFixed(6)), Number(lng.toFixed(6))] as [number, number]];
        setSelectedVertexIdx(next.length - 1);
        return next;
      });
    });

    setTimeout(() => map.invalidateSize(), 180);
    const resizeObs = new ResizeObserver(() => map.invalidateSize());
    resizeObs.observe(mapContainerRef.current);

    return () => {
      resizeObs.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      drawingLayerRef.current = null;
      searchLayerRef.current = null;
    };
  }, []);

  const handleSelectSearchLocation = (loc: MapSearchResult) => {
    const map = mapInstanceRef.current;
    const sLayer = searchLayerRef.current;
    if (!map || !sLayer) return;

    sLayer.clearLayers();
    const targetPin = L.circleMarker([loc.lat, loc.lng], {
      radius: 8,
      color: '#ffffff',
      weight: 3,
      fillColor: '#0284c7',
      fillOpacity: 0.95
    }).addTo(sLayer);

    targetPin
      .bindTooltip(`<b>${loc.label}</b><br/>${loc.sublabel}`, { permanent: true, direction: 'top', offset: [0, -10] })
      .openTooltip();

    setHasSearchPin(true);
    map.flyTo([loc.lat, loc.lng], Math.max(16.5, loc.zoom || 17), { duration: 1.0 });
  };

  const handleClearSearchPin = () => {
    searchLayerRef.current?.clearLayers();
    setHasSearchPin(false);
  };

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

  // Helper to update polygon geometry during live dragging
  const updateLiveShape = (draftPts: [number, number][]) => {
    if (draftPts.length >= 3) {
      liveHaloRef.current?.setLatLngs(draftPts);
      livePolyRef.current?.setLatLngs(draftPts);
    } else if (draftPts.length === 2) {
      liveOpenLineRef.current?.setLatLngs(draftPts);
    }
  };

  // Re-render boundary lines, live midpoint (+) handles, lengths & draggable vertices
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = drawingLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    liveHaloRef.current = null;
    livePolyRef.current = null;
    liveOpenLineRef.current = null;

    // Subtle neighbor outlines
    existingPlots.forEach(ep => {
      if (ep.boundary?.coordinates?.[0]) {
        const lls = ep.boundary.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);
        L.polygon(lls, {
          color: '#cbd5e1',
          weight: 1.5,
          dashArray: '5, 5',
          fill: false
        }).bindTooltip(`Neighbor: ${ep.plotCode} (${ep.areaHa} Ha)`, { sticky: true }).addTo(layer);
      }
    });

    if (currentGpsPos) {
      L.circleMarker(currentGpsPos, {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0284c7',
        fillOpacity: 1
      })
        .bindTooltip(`Your Live GPS (±${gpsAccuracy || 5}m)`)
        .addTo(layer);
    }

    // 1. High-visibility polygon / polyline with crisp white halo + optional light tint
    if (points.length >= 3) {
      const halo = L.polygon(points, {
        color: '#ffffff',
        weight: 5.5,
        opacity: 0.85,
        fill: false,
        interactive: false
      }).addTo(layer);
      liveHaloRef.current = halo;

      const poly = L.polygon(points, {
        color: overlapDetected ? '#ef4444' : '#10b981',
        weight: 2.8,
        fillColor: overlapDetected ? '#f87171' : '#34d399',
        fillOpacity: showFillTint ? 0.22 : 0.04
      }).addTo(layer);
      livePolyRef.current = poly;
    } else if (points.length === 2) {
      const line = L.polyline(points, {
        color: '#facc15',
        weight: 3,
        dashArray: '6, 5'
      }).addTo(layer);
      liveOpenLineRef.current = line;
    }

    // 2. Edge length labels + Draggable Midpoint (+) handles on every line segment!
    const segCount = points.length >= 3 ? points.length : points.length === 2 ? 1 : 0;
    for (let i = 0; i < segCount; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const mid: [number, number] = [
        Number(((a[0] + b[0]) / 2).toFixed(6)),
        Number(((a[1] + b[1]) / 2).toFixed(6))
      ];
      const distM = haversineMeters(a, b);

      if (showEdgeLengths && distM >= 1) {
        const lenIcon = L.divIcon({
          className: 'edge-length-label',
          html: `
            <div style="
              background: rgba(255,255,255,0.92);
              color: #0f172a;
              border: 1px solid #cbd5e1;
              border-radius: 4px;
              padding: 1px 5px;
              font-size: 10px;
              font-weight: 700;
              font-family: monospace;
              white-space: nowrap;
              pointer-events: none;
              box-shadow: 0 1px 3px rgba(0,0,0,0.25);
            ">${distM.toFixed(1)}m</div>
          `,
          iconAnchor: [20, 22]
        });
        L.marker(mid, { icon: lenIcon, interactive: false }).addTo(layer);
      }

      // Draggable / Clickable Midpoint (+) Handle to bend or manually adjust any boundary line
      const midIcon = L.divIcon({
        className: 'edge-midpoint-handle',
        html: `
          <div style="
            background: #ffffff;
            color: #047857;
            width: 18px;
            height: 18px;
            border-radius: 4px;
            border: 2px solid #047857;
            box-shadow: 0 1px 5px rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 900;
            font-size: 13px;
            line-height: 1;
            cursor: grab;
          ">+</div>
        `,
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      });

      const midMarker = L.marker(mid, { icon: midIcon, draggable: true }).addTo(layer);
      midMarker.bindTooltip(
        isTa
          ? `கோடு #${i + 1} நடுப்புள்ளி — இழுத்து கோட்டை மாற்றவும்`
          : `Line #${i + 1} handle — drag or click to adjust edge`,
        { offset: [0, -10] }
      );

      midMarker.on('drag', () => {
        const ll = midMarker.getLatLng();
        const draft = [...points];
        draft.splice(i + 1, 0, [ll.lat, ll.lng]);
        updateLiveShape(draft);
      });

      midMarker.on('dragend', () => {
        const ll = midMarker.getLatLng();
        setPoints(prev => {
          const next = [...prev];
          next.splice(i + 1, 0, [Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6))]);
          return next;
        });
        setSelectedVertexIdx(i + 1);
      });

      midMarker.on('click', ev => {
        L.DomEvent.stopPropagation(ev.originalEvent);
        setPoints(prev => {
          const next = [...prev];
          next.splice(i + 1, 0, mid);
          return next;
        });
        setSelectedVertexIdx(i + 1);
      });
    }

    // 3. Draggable Corner Vertices with live rubber-band + select + right-click delete
    points.forEach((pt, index) => {
      const isSelected = selectedVertexIdx === index;
      const isFirst = index === 0;
      const markerHtml = `
        <div style="
          background: ${isSelected ? '#0284c7' : isFirst ? '#f59e0b' : '#059669'};
          color: #ffffff;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          border: 2.5px solid #ffffff;
          box-shadow: 0 2px 6px rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 10px;
          cursor: grab;
        ">
          ${index + 1}
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'custom-div-icon',
        html: markerHtml,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });

      const marker = L.marker(pt, { icon: customIcon, draggable: true }).addTo(layer);
      marker.bindTooltip(
        `#${index + 1}: Drag to adjust • Right-click to remove`,
        { offset: [0, -12] }
      );

      marker.on('click', ev => {
        L.DomEvent.stopPropagation(ev.originalEvent);
        setSelectedVertexIdx(index);
      });

      marker.on('contextmenu', ev => {
        L.DomEvent.stopPropagation(ev.originalEvent);
        L.DomEvent.preventDefault(ev.originalEvent);
        setPoints(prev => prev.filter((_, idx) => idx !== index));
        setSelectedVertexIdx(null);
      });

      marker.on('drag', () => {
        const ll = marker.getLatLng();
        const draft = [...points];
        draft[index] = [ll.lat, ll.lng];
        updateLiveShape(draft);
      });

      marker.on('dragend', () => {
        const ll = marker.getLatLng();
        setPoints(prev => {
          const updated = [...prev];
          updated[index] = [Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6))];
          return updated;
        });
        setSelectedVertexIdx(index);
      });
    });
  }, [
    points,
    selectedVertexIdx,
    existingPlots,
    overlapDetected,
    showFillTint,
    showEdgeLengths,
    currentGpsPos,
    gpsAccuracy,
    isTa
  ]);

  const nudgeSelectedCorner = (dNorthM: number, dEastM: number) => {
    if (selectedVertexIdx === null || !points[selectedVertexIdx]) return;
    const target = points[selectedVertexIdx];
    const cosLat = Math.cos((target[0] * Math.PI) / 180) || 0.98;
    const dLat = dNorthM / 111320;
    const dLng = dEastM / (111320 * cosLat);
    setPoints(prev => {
      const next = [...prev];
      next[selectedVertexIdx] = [
        Number((target[0] + dLat).toFixed(6)),
        Number((target[1] + dLng).toFixed(6))
      ];
      return next;
    });
  };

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
    setEditMode('ADJUST'); // Switch immediately to line/corner adjust mode so clicks never add stray points
    setSelectedVertexIdx(0);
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
      mapInstanceRef.current.fitBounds(L.latLngBounds(coords), { padding: [50, 50], maxZoom: 19 });
    }
  };

  const handleSave = async () => {
    if (points.length < 3) {
      alert('Please plot at least 3 vertices on the map to define a closed field boundary.');
      return;
    }

    setIsSubmitting(true);
    try {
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
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col space-y-5 p-5 sm:p-6">
      {/* Clean Light Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Compass className="w-4 h-4 text-emerald-700" />
            <span>
              {isTa
                ? 'கைமுறை நில எல்லை வரைபடம் & கோடு திருத்தும் கருவி'
                : 'Manual Farm Boundary Plotting & Line Adjustment'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {isTa
              ? 'பூதக்கண்ணாடி மூலம் 22x வரை ஜூம் செய்து, மூலை எண்களை அல்லது கோடுகளில் உள்ள (+) புள்ளிகளை இழுத்து துல்லியமாக மாற்றலாம்.'
              : 'Zoom up to 22x on satellite imagery, drag numbered corner pins or edge (+) handles to bend and align every boundary line accurately.'}
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">{isTa ? 'மாதிரி நிலம்:' : 'Basin Presets:'}</span>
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
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              activePreset === 'Annur Karumathampatti'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
            }`}
          >
            Annur (1.45 Ha)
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
                  panchayat: 'Kariampalayam Village Panchayat',
                  assembly: 'No. 112 - Avanashi (SC)',
                  parliamentary: 'Nilgiris (SC) / Coimbatore',
                  sro: 'Annur SRO',
                  address: 'Kariampalayam Pirivu, Annur - 641653',
                  landmark: 'Opposite Milk Cooperative'
                }
              )
            }
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              activePreset === 'Kariampalayam Farms'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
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
                  panchayat: 'Pasur Village Panchayat',
                  assembly: 'No. 110 - Mettupalayam',
                  parliamentary: 'Nilgiris (SC) / Coimbatore',
                  sro: 'Annur SRO',
                  address: 'Pasur Canal Road, Annur - 641653',
                  landmark: 'Near Pasur Primary School'
                }
              )
            }
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              activePreset === 'Pasur Farmland'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
            }`}
          >
            Pasur Canal (1.70 Ha)
          </button>
        </div>
      </div>

      {/* Main Layout: Expanded High-Visibility Map (8/12) + Form & Fine-Tune Controls (4/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col space-y-3">
          {/* Location Search Bar — Auto-Zooms Directly to Searched Area */}
          <MapLocationSearchBar
            existingPlots={existingPlots}
            onSelectLocation={handleSelectSearchLocation}
            onClearPin={handleClearSearchPin}
            hasActivePin={hasSearchPin}
            isTa={isTa}
          />

          {/* Clean Light Toolbar Above Map (Zero Floating Dark Clutter) */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setEditMode('ADD')}
                className={`px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1 cursor-pointer ${
                  editMode === 'ADD' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isTa ? 'புள்ளி சேர்' : 'Plot Corners'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditMode('ADJUST')}
                className={`px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1 cursor-pointer ${
                  editMode === 'ADJUST' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Move className="w-3.5 h-3.5" />
                <span>{isTa ? 'கோடு திருத்து' : 'Adjust Lines'}</span>
              </button>
            </div>

            {/* Visibility & Basemap Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowFillTint(prev => !prev)}
                className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                  !showFillTint
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
                title="Toggle clear outline vs tinted polygon fill"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showFillTint ? 'Light Fill' : 'Clear Outline'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowEdgeLengths(prev => !prev)}
                className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                  showEdgeLengths
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
                title="Show side lengths in meters"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Lengths (m)</span>
              </button>

              {/* High-Res Satellite Switcher */}
              <select
                value={basemap}
                onChange={e => setBasemap(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer focus:outline-none"
              >
                <option value="SATELLITE">Esri Satellite (Zoom 22x)</option>
                <option value="HD_HYBRID">HD Satellite + Labels (22x)</option>
                <option value="STREET">Street Map</option>
                <option value="TERRAIN">Terrain</option>
              </select>
            </div>

            {/* Explicit Zoom Controls + Actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => mapInstanceRef.current?.zoomOut(1)}
                  className="p-1.5 hover:bg-slate-100 text-slate-700 cursor-pointer border-r border-slate-200"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-mono font-semibold text-slate-700">
                  {currentZoom}x
                </span>
                <button
                  type="button"
                  onClick={() => mapInstanceRef.current?.zoomIn(1)}
                  className="p-1.5 hover:bg-slate-100 text-slate-700 cursor-pointer border-l border-slate-200"
                  title="Zoom In Deeper (up to 22x)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {points.length >= 2 && (
                <button
                  type="button"
                  onClick={() => mapInstanceRef.current?.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 20 })}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Zoom to fit boundary"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}

              {currentGpsPos && (
                <button
                  type="button"
                  onClick={() => {
                    setPoints(prev => [...prev, currentGpsPos]);
                    mapInstanceRef.current?.setView(currentGpsPos, 19);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Navigation className="w-3 h-3" />
                  <span>+ GPS (±{gpsAccuracy || 5}m)</span>
                </button>
              )}

              {points.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPoints(prev => prev.slice(0, -1))}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPoints([]);
                      setSelectedVertexIdx(null);
                      setActivePreset(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Unobstructed High-Visibility Map Canvas */}
          <div className="relative h-[540px] lg:h-[600px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            <div
              ref={mapContainerRef}
              className={`w-full h-full z-0 ${editMode === 'ADD' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
            />
          </div>

          {/* Clean Light Metrics & Corner Nudge Bar Below Map */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="text-slate-500 font-medium">Area: </span>
                <span className="font-extrabold text-emerald-700 text-sm">{calculated.acres} Ac</span>
                <span className="text-slate-500 ml-1">({calculated.ha} Ha &bull; Net {netEligibleHa} Ha)</span>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Perimeter: </span>
                <span className="font-bold text-slate-900">{calculated.perimeterM} m</span>
              </div>
              {overlapDetected && (
                <span className="text-rose-700 font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Overlap Flagged
                </span>
              )}
            </div>

            {/* Precision Nudge Controls for Selected Corner */}
            {selectedVertexIdx !== null && points[selectedVertexIdx] ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-slate-700">
                  Corner #{selectedVertexIdx + 1}:
                </span>
                <select
                  value={nudgeStepM}
                  onChange={e => setNudgeStepM(Number(e.target.value))}
                  className="px-1.5 py-1 rounded border border-slate-200 bg-white text-[11px] font-mono font-semibold"
                >
                  <option value={0.5}>0.5m</option>
                  <option value={1}>1m</option>
                  <option value={2}>2m</option>
                  <option value={5}>5m</option>
                </select>
                <button
                  type="button"
                  onClick={() => nudgeSelectedCorner(0, -nudgeStepM)}
                  className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                  title="Move West"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => nudgeSelectedCorner(nudgeStepM, 0)}
                  className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                  title="Move North"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => nudgeSelectedCorner(-nudgeStepM, 0)}
                  className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                  title="Move South"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => nudgeSelectedCorner(0, nudgeStepM)}
                  className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                  title="Move East"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                {points.length === 0
                  ? 'Click map to start plotting corners'
                  : 'Drag corners or line (+) handles to adjust boundary'}
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Clean Registry Form (4/12) */}
        <div className="lg:col-span-4 flex flex-col justify-between space-y-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h4 className="font-bold text-sm text-slate-900">Field Cadastral Registry</h4>
              <span className="text-xs font-semibold text-emerald-800 truncate max-w-[140px]">
                {farmerName}
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setFormTab('CADASTRE')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                  formTab === 'CADASTRE' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Cadastral Details
              </button>
              <button
                type="button"
                onClick={() => setFormTab('CROP')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                  formTab === 'CROP' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Crop, Soil &amp; Corners
              </button>
            </div>

            {formTab === 'CADASTRE' && (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                      Patta No (பட்டா) *
                    </label>
                    <input
                      type="text"
                      value={pattaNumber}
                      onChange={e => setPattaNumber(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                      Survey No (புல எண்) *
                    </label>
                    <input
                      type="text"
                      value={surveyNumber}
                      onChange={e => setSurveyNumber(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                      Village (கிராமம்)
                    </label>
                    <select
                      value={revenueVillage}
                      onChange={e => setRevenueVillage(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                    >
                      <option value="Annur">Annur (அன்னூர்)</option>
                      <option value="Kariampalayam">Kariampalayam</option>
                      <option value="Pasur">Pasur (பாசூர்)</option>
                      <option value="Pogalur">Pogalur</option>
                      <option value="Kanjapalli">Kanjapalli</option>
                      <option value="Alathur">Alathur</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Taluk (வட்டம்)</label>
                    <input
                      type="text"
                      value={taluk}
                      onChange={e => setTaluk(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Ward / Block</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={wardNumber}
                        onChange={e => setWardNumber(e.target.value)}
                        className="w-1/2 bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                      />
                      <input
                        type="text"
                        value={blockNumber}
                        onChange={e => setBlockNumber(e.target.value)}
                        className="w-1/2 bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">SRO Office</label>
                    <input
                      type="text"
                      value={subRegistrarOffice}
                      onChange={e => setSubRegistrarOffice(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Panchayat / Local Body</label>
                  <input
                    type="text"
                    value={panchayatOrMunicipality}
                    onChange={e => setPanchayatOrMunicipality(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Assembly Constituency</label>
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
                  <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Address &amp; Landmark</label>
                  <input
                    type="text"
                    value={addressText}
                    onChange={e => setAddressText(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 mb-1.5"
                  />
                  <input
                    type="text"
                    value={landmark}
                    onChange={e => setLandmark(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700"
                  />
                </div>
              </div>
            )}

            {formTab === 'CROP' && (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 text-xs">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Plot Code</label>
                  <input
                    type="text"
                    value={plotCode}
                    onChange={e => setPlotCode(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-800 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Crop</label>
                    <select
                      value={currentCrop}
                      onChange={e => setCurrentCrop(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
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
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Season</label>
                    <select
                      value={cropSeason}
                      onChange={e => setCropSeason(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                    >
                      <option value="2026 Kharif">2026 Kharif</option>
                      <option value="2026 Rabi">2026 Rabi</option>
                      <option value="2026 Summer/Zaid">2026 Summer</option>
                      <option value="Perennial / Annual">Perennial</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Soil Type</label>
                  <select
                    value={soilType}
                    onChange={e => setSoilType(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                  >
                    <option value="Black Cotton Soil">Black Cotton Soil</option>
                    <option value="Red Sandy Loam">Red Sandy Loam</option>
                    <option value="Clay Loam">Clay Loam</option>
                    <option value="Alluvial Soil">Alluvial Canal Soil</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Non-Ag Excl. (Ha)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={excludedAreaHa}
                      onChange={e => setExcludedAreaHa(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Feature</label>
                    <select
                      value={excludedAreaType}
                      onChange={e => setExcludedAreaType(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-800"
                    >
                      <option value="None">None (100%)</option>
                      <option value="Farm House / Shed">Farm Shed</option>
                      <option value="Access Road / Bund">Road / Bund</option>
                      <option value="Farm Pond / Well">Pond / Well</option>
                    </select>
                  </div>
                </div>

                {/* Clickable Corner Coordinates List */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                    <span>Corners ({points.length})</span>
                    <span className="text-slate-400">Click to select &bull; × removes</span>
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1 font-mono text-[11px]">
                    {points.length === 0 ? (
                      <div className="text-slate-400 py-2 text-center">No corners placed yet</div>
                    ) : (
                      points.map((pt, i) => (
                        <div
                          key={i}
                          onClick={() => setSelectedVertexIdx(i)}
                          className={`flex items-center justify-between px-2.5 py-1 rounded border cursor-pointer ${
                            selectedVertexIdx === i
                              ? 'bg-sky-50 border-sky-300 text-sky-900 font-bold'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>#{i + 1}: {pt[0].toFixed(6)}, {pt[1].toFixed(6)}</span>
                          <button
                            type="button"
                            onClick={ev => {
                              ev.stopPropagation();
                              setPoints(prev => prev.filter((_, idx) => idx !== i));
                              setSelectedVertexIdx(null);
                            }}
                            className="text-slate-400 hover:text-rose-600 px-1 cursor-pointer"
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

          <div className="pt-3 border-t border-slate-200 space-y-2">
            <button
              type="button"
              disabled={points.length < 3 || isSubmitting}
              onClick={handleSave}
              className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                points.length >= 3 && !isSubmitting
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Saving...' : `Save Plot (${calculated.acres} Acres)`}</span>
            </button>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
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
