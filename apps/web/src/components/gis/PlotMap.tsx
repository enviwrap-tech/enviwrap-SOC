import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, Map as MapIcon } from 'lucide-react';
import {
  Plot,
  computePlotVegetationZones,
  REMOTE_SENSING_MAP_KEYS,
  RemoteSensingMapLayerKey
} from '@enviwrap/shared-types';
import {
  useAppLanguage,
  REMOTE_SENSING_INDEX_TA,
  REMOTE_SENSING_STATUS_TA
} from '../../services/farmerI18n.js';

export type PlotMapLayer = 'YIELD_ZONES' | 'OUTLINE' | RemoteSensingMapLayerKey;

const LAYER_LABELS: {
  key: RemoteSensingMapLayerKey;
  num: number;
  code: string;
  shortEn: string;
  shortTa: string;
}[] = [
  { key: 'ndvi', num: 1, code: 'NDVI', shortEn: 'Crop Growth', shortTa: 'பயிர் வளர்ச்சி' },
  { key: 'evi', num: 2, code: 'EVI', shortEn: 'Dense Biomass', shortTa: 'பயிர் அடர்த்தி' },
  { key: 'savi', num: 3, code: 'SAVI', shortEn: 'Soil Adjusted', shortTa: 'மண் சரிசெய்யப்பட்டது' },
  { key: 'msavi', num: 4, code: 'MSAVI', shortEn: 'Early Cover', shortTa: 'ஆரம்ப வளர்ச்சி' },
  { key: 'gndvi', num: 5, code: 'GNDVI', shortEn: 'Green Leaf Vigor', shortTa: 'பசுமை வலிமை' },
  { key: 'ndre', num: 6, code: 'NDRE', shortEn: 'Nitrogen Level', shortTa: 'தழைச்சத்து (நைட்ரஜன்)' },
  { key: 'ciGreen', num: 7, code: 'CIgreen', shortEn: 'Chlorophyll (Green)', shortTa: 'பச்சைய அளவு' },
  { key: 'ciRedEdge', num: 8, code: 'CIred-edge', shortEn: 'Nutrient Status', shortTa: 'ஊட்டச்சத்து நிலை' },
  { key: 'mtci', num: 9, code: 'MTCI', shortEn: 'Canopy Chlorophyll', shortTa: 'இலை சத்து அளவு' },
  { key: 'mcari', num: 10, code: 'MCARI', shortEn: 'Pigment Absorption', shortTa: 'இலை ஆரோக்கியம்' },
  { key: 'ndmi', num: 11, code: 'NDMI', shortEn: 'Plant Moisture', shortTa: 'செடி ஈரப்பதம்' },
  { key: 'msi', num: 12, code: 'MSI', shortEn: 'Water Stress', shortTa: 'நீர் பற்றாக்குறை' },
  { key: 'cwsi', num: 13, code: 'CWSI', shortEn: 'Heat & Drought Stress', shortTa: 'வெப்ப வறட்சி' },
  { key: 'vhi', num: 14, code: 'VHI', shortEn: 'Overall Health', shortTa: 'மொத்த ஆரோக்கியம்' }
];

interface PlotMapProps {
  plots: Plot[];
  selectedPlotId?: string | null;
  onSelectPlot?: (plot: Plot) => void;
  defaultLayer?: PlotMapLayer;
  onLayerChange?: (layer: PlotMapLayer) => void;
}

export const PlotMap: React.FC<PlotMapProps> = ({
  plots,
  selectedPlotId,
  onSelectPlot,
  defaultLayer = 'YIELD_ZONES',
  onLayerChange
}) => {
  const { isTa } = useAppLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<Record<string, L.TileLayer>>({});

  const [viewMode, setViewMode] = useState<PlotMapLayer>(defaultLayer);
  const [basemap, setBasemap] = useState<'SATELLITE' | 'STREET' | 'TERRAIN'>('SATELLITE');

  const handleSetViewMode = (nextMode: PlotMapLayer) => {
    setViewMode(nextMode);
    if (onLayerChange) onLayerChange(nextMode);
  };

  const isIndexLayer = (mode: PlotMapLayer): mode is RemoteSensingMapLayerKey =>
    REMOTE_SENSING_MAP_KEYS.includes(mode as RemoteSensingMapLayerKey);

  const activePlot = useMemo(
    () => plots.find(p => p.id === selectedPlotId) || plots[0] || null,
    [plots, selectedPlotId]
  );

  const activeZonesSummary = useMemo(
    () => (activePlot ? computePlotVegetationZones(activePlot, 5) : null),
    [activePlot]
  );

  // Initialize Leaflet Map cleanly once with ResizeObserver
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [11.238, 77.141],
        zoom: 15,
        zoomControl: true,
        attributionControl: false
      });

      const satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
      );
      const streetLayer = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { maxZoom: 19 }
      );
      const terrainLayer = L.tileLayer(
        'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        { maxZoom: 17 }
      );

      baseLayersRef.current = {
        SATELLITE: satelliteLayer,
        STREET: streetLayer,
        TERRAIN: terrainLayer
      };

      satelliteLayer.addTo(map);
      const group = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      layerGroupRef.current = group;

      setTimeout(() => map.invalidateSize(), 150);
    }

    const observer = new ResizeObserver(() => {
      mapInstanceRef.current?.invalidateSize();
    });
    observer.observe(mapContainerRef.current);

    return () => {
      observer.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Sync Basemap changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    Object.values(baseLayersRef.current).forEach(layer => {
      if (map.hasLayer(layer)) map.removeLayer(layer);
    });

    const nextLayer = baseLayersRef.current[basemap];
    if (nextLayer) {
      nextLayer.addTo(map);
      nextLayer.bringToBack();
    }
  }, [basemap]);

  // Render plots + intra-field differentiation across Yield OR any of the 14 Satellite Indices
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!layerGroup || !map) return;

    layerGroup.clearLayers();

    const allLatLngs: L.LatLngExpression[] = [];
    let focusBounds: L.LatLngBounds | null = null;
    const selectedIndexKey = isIndexLayer(viewMode) ? viewMode : null;

    plots.forEach(plot => {
      const ring = plot.boundary?.coordinates?.[0];
      if (!ring || ring.length < 3) return;

      const latLngs = ring.map(([lng, lat]) => [lat, lng] as [number, number]);
      latLngs.forEach(ll => allLatLngs.push(ll));

      const isSelected = activePlot ? plot.id === activePlot.id : false;
      const vegSummary = computePlotVegetationZones(plot, 5);
      const activeIdxSummary = selectedIndexKey ? vegSummary.indexSummaries[selectedIndexKey] : null;

      let overallColor =
        vegSummary.dominantTier === 'HIGH'
          ? '#16a34a'
          : vegSummary.dominantTier === 'LOW'
          ? '#ea580c'
          : '#dc2626';

      let overallFill =
        vegSummary.dominantTier === 'HIGH'
          ? '#22c55e'
          : vegSummary.dominantTier === 'LOW'
          ? '#f97316'
          : '#ef4444';

      if (activeIdxSummary) {
        if (
          activeIdxSummary.optimalPct >= activeIdxSummary.moderatePct &&
          activeIdxSummary.optimalPct >= activeIdxSummary.stressedPct
        ) {
          overallColor = '#16a34a';
          overallFill = '#22c55e';
        } else if (activeIdxSummary.stressedPct > activeIdxSummary.optimalPct) {
          overallColor = '#dc2626';
          overallFill = '#ef4444';
        } else {
          overallColor = '#ea580c';
          overallFill = '#f97316';
        }
      }

      const cad = plot.cadastral;
      const cadDetails = cad
        ? `<div style="margin-top: 6px; padding: 6px 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 11px;">
             <div><b>Patta No:</b> ${cad.pattaNumber} &bull; <b>Survey No:</b> ${cad.surveyNumber}</div>
             <div><b>Village:</b> ${cad.revenueVillage} &bull; <b>Taluk:</b> ${cad.taluk}</div>
             <div><b>Panchayat:</b> ${cad.panchayatOrMunicipality}</div>
           </div>`
        : `<div style="font-size: 11px; color: #64748b; margin-top: 4px;">Taluk: Annur Taluk, Coimbatore</div>`;

      const showSpatialCells = isSelected && viewMode !== 'OUTLINE';

      const basePolygon = L.polygon(latLngs, {
        color: isSelected ? '#ffffff' : overallColor,
        weight: isSelected ? 3 : 2,
        fillColor: overallFill,
        fillOpacity: showSpatialCells ? 0.08 : isSelected ? 0.45 : 0.28
      });

      const activeOptPct = activeIdxSummary ? activeIdxSummary.optimalPct : vegSummary.highYieldPct;
      const activeModPct = activeIdxSummary ? activeIdxSummary.moderatePct : vegSummary.lowYieldPct;
      const activeStrPct = activeIdxSummary ? activeIdxSummary.stressedPct : vegSummary.poorYieldPct;
      const metricLine = activeIdxSummary
        ? `${activeIdxSummary.code} Mean: ${activeIdxSummary.meanValue} &bull; Yield: ${vegSummary.estimatedYieldTha} t/ha`
        : `Mean NDVI: ${vegSummary.meanNdvi} &bull; Est. Yield: ${vegSummary.estimatedYieldTha} t/ha`;

      basePolygon.bindPopup(`
        <div style="font-family: sans-serif; font-size: 13px; line-height: 1.4; max-width: 280px;">
          <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">${plot.plotCode} — ${plot.currentCrop || 'Plot'}</div>
          <div><b>${isTa ? 'விவசாயி' : 'Farmer'}:</b> ${plot.farmerName}</div>
          <div><b>${isTa ? 'பரப்பளவு' : 'Area'}:</b> ${plot.areaHa.toFixed(2)} Ha (${(plot.areaHa * 2.47105).toFixed(2)} Acres)</div>
          ${cadDetails}
          <div style="margin-top: 6px; padding: 5px 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 11px;">
            <div style="font-weight: 700; color: #0f172a;">${metricLine}</div>
            <div style="margin-top: 3px; display: flex; gap: 6px; font-size: 10px;">
              <span style="color: #15803d; font-weight: 700;">● ${isTa ? 'சிறப்பு' : 'High'}: ${activeOptPct}%</span>
              <span style="color: #c2410c; font-weight: 700;">● ${isTa ? 'மிதம்' : 'Low'}: ${activeModPct}%</span>
              <span style="color: #b91c1c; font-weight: 700;">● ${isTa ? 'குறைவு' : 'Poor'}: ${activeStrPct}%</span>
            </div>
          </div>
        </div>
      `);

      basePolygon.on('click', () => {
        if (onSelectPlot) onSelectPlot(plot);
      });

      layerGroup.addLayer(basePolygon);

      if (showSpatialCells) {
        vegSummary.zones.forEach(zone => {
          const idxReading = selectedIndexKey ? zone.indices[selectedIndexKey] : null;
          const fillColor = idxReading ? idxReading.fillColor : zone.fillColor;
          const strokeColor = idxReading ? idxReading.strokeColor : zone.strokeColor;

          const cellPoly = L.polygon(zone.coords, {
            color: strokeColor,
            weight: 1,
            opacity: 0.78,
            fillColor,
            fillOpacity: 0.64
          });

          const tooltipHtml = idxReading
            ? (() => {
                const taMeta = REMOTE_SENSING_INDEX_TA[idxReading.code];
                const statusText = isTa
                  ? REMOTE_SENSING_STATUS_TA[idxReading.status] || idxReading.status
                  : idxReading.status;
                const titleText =
                  isTa && taMeta
                    ? `${idxReading.code} (${taMeta.nameTa})`
                    : `${idxReading.code} — ${idxReading.name}`;
                return `<div style="font-size:11px;font-weight:600;max-width:240px;">
                   <span style="color:${strokeColor}">●</span> <b>${idxReading.code}: ${idxReading.value}</b> (${statusText})<br/>
                   <span style="color:#475569;font-size:10px;">${titleText}</span><br/>
                   NDVI: <b>${zone.ndvi}</b> &bull; NDMI: <b>${zone.ndmi}</b> &bull; ${zone.estimatedYieldTha} t/ha
                 </div>`;
              })()
            : `<div style="font-size:11px;font-weight:600;">
                 <span style="color:${strokeColor}">●</span> ${zone.label}<br/>
                 NDVI: <b>${zone.ndvi}</b> &bull; EVI: <b>${zone.indices.evi.value}</b> &bull; NDRE: <b>${zone.indices.ndre.value}</b><br/>
                 ${isTa ? 'மகசூல்' : 'Est. Yield'}: <b>${zone.estimatedYieldTha} t/ha</b>
               </div>`;

          cellPoly.bindTooltip(tooltipHtml, { sticky: true });

          cellPoly.on('click', () => {
            if (onSelectPlot) onSelectPlot(plot);
          });

          layerGroup.addLayer(cellPoly);
        });

        L.polygon(latLngs, {
          color: '#ffffff',
          weight: 2.8,
          fill: false,
          interactive: false
        }).addTo(layerGroup);

        focusBounds = L.latLngBounds(latLngs);
      }
    });

    if (focusBounds) {
      map.flyToBounds(focusBounds, { padding: [45, 45], duration: 0.7, maxZoom: 17 });
    } else if (allLatLngs.length > 0) {
      map.fitBounds(L.latLngBounds(allLatLngs), { padding: [35, 35], maxZoom: 16 });
    }
  }, [plots, activePlot, viewMode, isTa, onSelectPlot]);

  const activeIndexKey = isIndexLayer(viewMode) ? viewMode : null;
  const activeIdxSummary =
    activeIndexKey && activeZonesSummary ? activeZonesSummary.indexSummaries[activeIndexKey] : null;
  const legendHighPct = activeIdxSummary
    ? activeIdxSummary.optimalPct
    : activeZonesSummary?.highYieldPct;
  const legendLowPct = activeIdxSummary
    ? activeIdxSummary.moderatePct
    : activeZonesSummary?.lowYieldPct;
  const legendPoorPct = activeIdxSummary
    ? activeIdxSummary.stressedPct
    : activeZonesSummary?.poorYieldPct;

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm bg-white">
      {/* 1. CLEAN DEDICATED TOP TOOLBAR (Zero floating overlays blocking map or side list) */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 text-white font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {activePlot ? `${activePlot.plotCode} (${activePlot.areaHa.toFixed(2)} Ha)` : 'Sentinel-2 Live'}
            </span>
          </span>

          {activeZonesSummary && (
            <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 font-mono font-bold">
              {activeIdxSummary
                ? `${activeIdxSummary.code}: ${activeIdxSummary.meanValue}`
                : `NDVI: ${activeZonesSummary.meanNdvi} • ${activeZonesSummary.estimatedYieldTha} t/ha`}
            </span>
          )}
        </div>

        {/* Basemap Switcher */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold">
          {(['SATELLITE', 'STREET', 'TERRAIN'] as const).map(bm => (
            <button
              key={bm}
              type="button"
              onClick={() => setBasemap(bm)}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                basemap === bm
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {bm === 'SATELLITE'
                ? isTa ? 'செயற்கைக்கோள்' : 'Satellite'
                : bm === 'STREET'
                ? isTa ? 'சாலை' : 'Street'
                : isTa ? 'நிலப்பரப்பு' : 'Terrain'}
            </button>
          ))}
        </div>
      </div>

      {/* 2. CLEAN SIDE-BY-SIDE GRID (Map always 67% Left, 14-Index Side Panel always 33% Right on Tablet/Desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* LEFT: PURE INTERACTIVE MAP + CLEAN LEGEND FOOTER BELOW */}
        <div className="md:col-span-8 flex flex-col min-w-0 bg-slate-900">
          <div ref={mapContainerRef} className="w-full h-[420px] md:h-[470px] z-0" />

          {/* Clean Color Legend Bar right underneath the map (never overlaps the map or side panel) */}
          <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 text-white text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              {activeIdxSummary
                ? `${activeIdxSummary.code}${isTa ? ' நிலை:' : ' Zones:'}`
                : viewMode === 'OUTLINE'
                ? isTa ? 'நில எல்லை:' : 'Parcel Outline:'
                : isTa ? 'மகசூல் வேறுபாடு:' : 'Yield Zones:'}
            </span>

            <div className="flex flex-wrap items-center gap-4 font-semibold">
              <span className="inline-flex items-center gap-1.5 text-green-300">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                {activeIdxSummary
                  ? isTa ? 'சிறந்தது' : 'Optimal'
                  : isTa ? 'அதிக மகசூல்' : 'Higher Yield'}
                {legendHighPct !== undefined ? ` (${legendHighPct}%)` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 text-orange-300">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                {activeIdxSummary
                  ? isTa ? 'மிதமானது' : 'Moderate'
                  : isTa ? 'குறைந்த மகசூல்' : 'Lower Yield'}
                {legendLowPct !== undefined ? ` (${legendLowPct}%)` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 text-red-300">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                {activeIdxSummary
                  ? isTa ? 'கவனம் தேவை' : 'Stressed'
                  : isTa ? 'மிகக் குறைவு' : 'Very Poor'}
                {legendPoorPct !== undefined ? ` (${legendPoorPct}%)` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE PANEL: ALWAYS VISIBLE SIDE-BY-SIDE WITH CLEAN 14-INDEX LIST */}
        <aside className="md:col-span-4 bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col h-[420px] md:h-[514px] min-w-0">
          {/* Panel Header */}
          <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="text-xs font-extrabold text-slate-900 truncate">
                {isTa ? 'வரைபட அடுக்குகள் (14 குறியீடுகள்)' : 'Map Layers (14 Indices)'}
              </span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
              {isTa ? 'தேர்வு செய்க' : 'Click to View'}
            </span>
          </div>

          {/* Primary Map View Toggle */}
          <div className="p-2.5 bg-white border-b border-slate-200 grid grid-cols-2 gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSetViewMode('YIELD_ZONES')}
              className={`px-2 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                viewMode === 'YIELD_ZONES'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isTa ? 'மகசூல் நிறம்' : 'Yield Zones'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode('OUTLINE')}
              className={`px-2 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center border transition-all cursor-pointer ${
                viewMode === 'OUTLINE'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="truncate">{isTa ? 'எல்லை மட்டும்' : 'Outlines Only'}</span>
            </button>
          </div>

          {/* Scrollable List of 14 Remote Sensing Indices */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {LAYER_LABELS.map(item => {
              const isSelected = viewMode === item.key;
              const summary = activeZonesSummary?.indexSummaries[item.key];
              const subtitle = isTa ? item.shortTa : item.shortEn;

              const dotColor = !summary
                ? 'bg-slate-300'
                : summary.optimalPct >= summary.moderatePct && summary.optimalPct >= summary.stressedPct
                ? 'bg-emerald-500'
                : summary.stressedPct > summary.optimalPct
                ? 'bg-rose-500'
                : 'bg-orange-500';

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSetViewMode(item.key)}
                  className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md font-mono text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {item.num}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold leading-tight flex items-center gap-1.5">
                        <span>{item.code}</span>
                        <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : dotColor}`} />
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          isSelected ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        {subtitle}
                      </div>
                    </div>
                  </div>

                  {summary && (
                    <span
                      className={`font-mono text-xs font-bold shrink-0 px-2 py-0.5 rounded-md ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {summary.meanValue}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
