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
import { MapSearchResult } from '../../services/mapLocationSearch.js';
import { MapLocationSearchBar } from './MapLocationSearchBar.js';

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
  const searchLayerRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<Record<string, L.TileLayer>>({});
  const [hasSearchPin, setHasSearchPin] = useState(false);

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
        zoom: 16,
        maxZoom: 22,
        zoomSnap: 0.5,
        zoomControl: true,
        attributionControl: false
      });

      const satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxNativeZoom: 19, maxZoom: 22 }
      );
      const streetLayer = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { maxNativeZoom: 19, maxZoom: 22 }
      );
      const terrainLayer = L.tileLayer(
        'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        { maxNativeZoom: 17, maxZoom: 22 }
      );

      baseLayersRef.current = {
        SATELLITE: satelliteLayer,
        STREET: streetLayer,
        TERRAIN: terrainLayer
      };

      satelliteLayer.addTo(map);
      const group = L.layerGroup().addTo(map);
      const searchGroup = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      layerGroupRef.current = group;
      searchLayerRef.current = searchGroup;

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
        searchLayerRef.current = null;
      }
    };
  }, []);

  const handleSelectSearchLocation = (loc: MapSearchResult) => {
    const map = mapInstanceRef.current;
    const sLayer = searchLayerRef.current;
    if (!map || !sLayer) return;

    sLayer.clearLayers();
    const targetPin = L.circleMarker([loc.lat, loc.lng], {
      radius: 7,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#0284c7',
      fillOpacity: 0.95
    }).addTo(sLayer);
    targetPin
      .bindTooltip(`<b>${loc.label}</b><br/>${loc.sublabel}`, { permanent: true, direction: 'top', offset: [0, -8] })
      .openTooltip();

    setHasSearchPin(true);
    map.flyTo([loc.lat, loc.lng], Math.max(16, loc.zoom || 17), { duration: 0.9 });
  };

  const handleClearSearchPin = () => {
    searchLayerRef.current?.clearLayers();
    setHasSearchPin(false);
  };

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

          const popupHtml = idxReading
            ? (() => {
                const taMeta = REMOTE_SENSING_INDEX_TA[idxReading.code];
                const statusText = isTa
                  ? REMOTE_SENSING_STATUS_TA[idxReading.status] || idxReading.status
                  : idxReading.status;
                const titleText =
                  isTa && taMeta
                    ? `${idxReading.code} (${taMeta.nameTa})`
                    : `${idxReading.code} — ${idxReading.name}`;
                return `<div style="font-size:12px;line-height:1.5;max-width:250px;">
                   <div><span style="color:${strokeColor}">●</span> <b>${idxReading.code}: ${idxReading.value}</b> (${statusText})</div>
                   <div style="color:#475569;font-size:11px;margin-top:2px;">${titleText}</div>
                   <div style="margin-top:4px;font-size:11px;">NDVI: <b>${zone.ndvi}</b> &bull; NDMI: <b>${zone.ndmi}</b> &bull; ${zone.estimatedYieldTha} t/ha</div>
                 </div>`;
              })()
            : `<div style="font-size:12px;line-height:1.5;">
                 <div><span style="color:${strokeColor}">●</span> <b>${zone.label}</b></div>
                 <div style="margin-top:3px;font-size:11px;">NDVI: <b>${zone.ndvi}</b> &bull; EVI: <b>${zone.indices.evi.value}</b> &bull; NDRE: <b>${zone.indices.ndre.value}</b></div>
                 <div style="font-size:11px;">${isTa ? 'மகசூல்' : 'Est. Yield'}: <b>${zone.estimatedYieldTha} t/ha</b></div>
               </div>`;

          cellPoly.bindPopup(popupHtml);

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
    <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white">
      {/* 1. CLEAN LIGHT TOP BAR (No dark/black labels, no colored pill clutter) */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="font-bold text-slate-900">
            {activePlot ? activePlot.plotCode : 'Sentinel-2 Field View'}
          </span>

          {activeZonesSummary && (
            <>
              <span className="text-slate-300">|</span>
              <span className="text-xs font-mono font-semibold text-slate-600">
                {activeIdxSummary
                  ? `${activeIdxSummary.code}: ${activeIdxSummary.meanValue}`
                  : `NDVI ${activeZonesSummary.meanNdvi} • ${activeZonesSummary.estimatedYieldTha} t/ha`}
              </span>
            </>
          )}
        </div>

        <MapLocationSearchBar
          existingPlots={plots}
          onSelectLocation={handleSelectSearchLocation}
          onClearPin={handleClearSearchPin}
          hasActivePin={hasSearchPin}
          isTa={isTa}
          compact
        />

        {/* Clean Basemap Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
          {(['SATELLITE', 'STREET', 'TERRAIN'] as const).map(bm => (
            <button
              key={bm}
              type="button"
              onClick={() => setBasemap(bm)}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                basemap === bm
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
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

      {/* 2. CLEAN SIDE-BY-SIDE GRID */}
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* LEFT: SPACIOUS INTERACTIVE MAP + LIGHT LEGEND BAR */}
        <div className="md:col-span-8 flex flex-col min-w-0 bg-slate-100">
          <div ref={mapContainerRef} className="w-full h-[430px] md:h-[480px] z-0" />

          {/* Clean Light Legend Footer */}
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-slate-700 text-xs flex flex-wrap items-center justify-between gap-3">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">
              {activeIdxSummary
                ? `${activeIdxSummary.code}${isTa ? ' நில நிலை' : ' Land Zones'}`
                : viewMode === 'OUTLINE'
                ? isTa ? 'நில எல்லை' : 'Parcel Outline'
                : isTa ? 'மகசூல் நிற வேறுபாடு' : 'Yield Zones'}
            </span>

            <div className="flex flex-wrap items-center gap-5 font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-800">
                <span className="w-3 h-3 rounded-sm bg-green-500" />
                {activeIdxSummary
                  ? isTa ? 'சிறந்தது' : 'Optimal'
                  : isTa ? 'அதிக மகசூல்' : 'Higher Yield'}
                {legendHighPct !== undefined ? ` (${legendHighPct}%)` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-800">
                <span className="w-3 h-3 rounded-sm bg-orange-500" />
                {activeIdxSummary
                  ? isTa ? 'மிதமானது' : 'Moderate'
                  : isTa ? 'குறைந்த மகசூல்' : 'Lower Yield'}
                {legendLowPct !== undefined ? ` (${legendLowPct}%)` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-800">
                <span className="w-3 h-3 rounded-sm bg-red-500" />
                {activeIdxSummary
                  ? isTa ? 'கவனம் தேவை' : 'Stressed'
                  : isTa ? 'மிகக் குறைவு' : 'Very Poor'}
                {legendPoorPct !== undefined ? ` (${legendPoorPct}%)` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE PANEL: CALM WHITE LAYER INSPECTOR */}
        <aside className="md:col-span-4 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col h-[430px] md:h-[526px] min-w-0">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2 shrink-0">
            <Layers className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="text-xs font-bold text-slate-900">
              {isTa ? 'வரைபட அடுக்குகள்' : 'Map Layers'}
            </span>
          </div>

          <div className="p-3 border-b border-slate-200 grid grid-cols-2 gap-2 shrink-0 bg-slate-50/70">
            <button
              type="button"
              onClick={() => handleSetViewMode('YIELD_ZONES')}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                viewMode === 'YIELD_ZONES'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isTa ? 'மகசூல் நிறம்' : 'Yield Zones'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode('OUTLINE')}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center border transition-colors cursor-pointer ${
                viewMode === 'OUTLINE'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{isTa ? 'எல்லை மட்டும்' : 'Outlines Only'}</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {LAYER_LABELS.map(item => {
              const isSelected = viewMode === item.key;
              const subtitle = isTa ? item.shortTa : item.shortEn;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSetViewMode(item.key)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.num}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-tight">{item.code}</div>
                    <div
                      className={`text-[11px] truncate mt-0.5 ${
                        isSelected ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
