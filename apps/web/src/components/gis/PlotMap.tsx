import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, PanelRightClose, PanelRightOpen, Map as MapIcon } from 'lucide-react';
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
}[] = [
  { key: 'ndvi', num: 1, code: 'NDVI', shortEn: 'Vegetation Density' },
  { key: 'evi', num: 2, code: 'EVI', shortEn: 'Enhanced Biomass' },
  { key: 'savi', num: 3, code: 'SAVI', shortEn: 'Soil Adjusted Crop' },
  { key: 'msavi', num: 4, code: 'MSAVI', shortEn: 'Early Stage Cover' },
  { key: 'gndvi', num: 5, code: 'GNDVI', shortEn: 'Green Chlorophyll' },
  { key: 'ndre', num: 6, code: 'NDRE', shortEn: 'Red-Edge Nitrogen' },
  { key: 'ciGreen', num: 7, code: 'CIgreen', shortEn: 'Leaf Chlorophyll' },
  { key: 'ciRedEdge', num: 8, code: 'CIred-edge', shortEn: 'Nutrient Vigour' },
  { key: 'mtci', num: 9, code: 'MTCI', shortEn: 'Canopy Chlorophyll' },
  { key: 'mcari', num: 10, code: 'MCARI', shortEn: 'Chlorophyll Absorption' },
  { key: 'ndmi', num: 11, code: 'NDMI', shortEn: 'Plant Moisture' },
  { key: 'msi', num: 12, code: 'MSI', shortEn: 'Moisture Stress' },
  { key: 'cwsi', num: 13, code: 'CWSI', shortEn: 'Crop Water Stress' },
  { key: 'vhi', num: 14, code: 'VHI', shortEn: 'Overall Health & Drought' }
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
  const [isSidePanelOpen, setIsSidePanelOpen] = useState<boolean>(true);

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

  // Initialize Leaflet Map once cleanly with ResizeObserver & unmount cleanup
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

  // Re-measure map viewport whenever side panel toggles
  useEffect(() => {
    const t = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 180);
    return () => clearTimeout(t);
  }, [isSidePanelOpen]);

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

      // Base perimeter polygon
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

      // Render clipped intra-field Green / Orange / Red micro-cells for Yield OR selected spectral index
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
      map.flyToBounds(focusBounds, { padding: [50, 50], duration: 0.7, maxZoom: 17 });
    } else if (allLatLngs.length > 0) {
      map.fitBounds(L.latLngBounds(allLatLngs), { padding: [40, 40], maxZoom: 16 });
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
    <div className="flex flex-col lg:flex-row w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm bg-white">
      {/* MAIN SATELLITE MAP CANVAS (No horizontal scrollbars covering imagery) */}
      <div className="relative flex-1 min-h-[460px] h-[520px] bg-slate-900">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Clean Top Overlay: Parcel HUD + Basemap + Panel Toggle */}
        <div className="absolute top-3 left-3 right-3 z-[500] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/70 shadow-lg text-white text-xs flex items-center gap-2.5">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-semibold text-slate-100">
              {activePlot ? `${activePlot.plotCode} (${activePlot.areaHa.toFixed(2)} Ha)` : 'Sentinel-2 Active'}
            </span>
            {activeZonesSummary && (
              <span className="hidden sm:inline border-l border-slate-700 pl-2.5 text-emerald-400 font-mono font-medium">
                {activeIdxSummary
                  ? `${activeIdxSummary.code}: ${activeIdxSummary.meanValue}`
                  : `NDVI ${activeZonesSummary.meanNdvi} • ${activeZonesSummary.estimatedYieldTha} t/ha`}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <div className="flex items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/70 shadow-lg text-[11px]">
              {(['SATELLITE', 'STREET', 'TERRAIN'] as const).map(bm => (
                <button
                  key={bm}
                  type="button"
                  onClick={() => setBasemap(bm)}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    basemap === bm ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {bm === 'SATELLITE'
                    ? isTa ? 'செயற்கைக்கோள்' : 'Sat'
                    : bm === 'STREET'
                    ? isTa ? 'சாலை' : 'Street'
                    : isTa ? 'நிலப்பரப்பு' : 'Terrain'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsSidePanelOpen(prev => !prev)}
              className="px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-slate-900 border border-slate-200 shadow-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all"
              title={isSidePanelOpen ? 'Hide Layer Panel' : 'Open Layer Panel'}
            >
              {isSidePanelOpen ? (
                <PanelRightClose className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span>{isTa ? 'அடுக்குகள்' : 'Layers (14)'}</span>
            </button>
          </div>
        </div>

        {/* Bottom Legend */}
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-[500] bg-slate-900/92 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700/70 shadow-lg text-white text-xs flex flex-wrap items-center gap-3.5">
          <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
            {activeIdxSummary
              ? `${activeIdxSummary.code}${isTa ? ' நில வேறுபாடு' : ' Land Zone'}`
              : viewMode === 'OUTLINE'
              ? isTa ? 'நில எல்லை' : 'Parcel Boundary'
              : isTa ? 'மகசூல் / பசுமை' : 'Yield / Vegetation'}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-green-500 border border-white/50" />
            <span className="font-semibold text-green-300">
              {activeIdxSummary
                ? isTa ? 'சிறந்தது' : 'Optimal'
                : isTa ? 'அதிக மகசூல்' : 'Higher Yield'}
              {legendHighPct !== undefined ? ` (${legendHighPct}%)` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-orange-500 border border-white/50" />
            <span className="font-semibold text-orange-300">
              {activeIdxSummary
                ? isTa ? 'மிதமானது' : 'Moderate'
                : isTa ? 'குறைந்த மகசூல்' : 'Lower Yield'}
              {legendLowPct !== undefined ? ` (${legendLowPct}%)` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500 border border-white/50" />
            <span className="font-semibold text-red-300">
              {activeIdxSummary
                ? isTa ? 'கவனம் தேவை' : 'Stressed'
                : isTa ? 'மிகக் குறைந்த மகசூல்' : 'Very Poor Yield'}
              {legendPoorPct !== undefined ? ` (${legendPoorPct}%)` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* CLEAN PROFESSIONAL SIDE PANEL: BASE MODES + ALL 14 SATELLITE INDICES */}
      {isSidePanelOpen && (
        <aside className="w-full lg:w-76 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col lg:h-[520px] shrink-0">
          {/* Panel Header */}
          <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
                <Layers className="w-3.5 h-3.5" />
              </span>
              <div>
                <h4 className="text-xs font-extrabold text-slate-900">
                  {isTa ? 'நில வரைபட அடுக்குகள்' : 'Map Layer Inspector'}
                </h4>
                <p className="text-[10px] text-slate-500 font-medium">
                  {isTa ? 'மகசூல் & 14 செயற்கைக்கோள் குறியீடுகள்' : 'Yield Zones & 14 Spectral Indices'}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              14+2
            </span>
          </div>

          {/* Primary Land Mode Switch */}
          <div className="p-3 bg-white border-b border-slate-200 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleSetViewMode('YIELD_ZONES')}
              className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                viewMode === 'YIELD_ZONES'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{isTa ? 'மகசூல் வேறுபாடு' : 'Yield Zones'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode('OUTLINE')}
              className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                viewMode === 'OUTLINE'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>{isTa ? 'நில எல்லை மட்டும்' : 'Plot Outlines'}</span>
            </button>
          </div>

          {/* Vertical Clean List of All 14 Remote Sensing Layers */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            <div className="px-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {isTa ? '14 செயற்கைக்கோள் குறியீடுகள் (தேர்வு செய்ய)' : 'Spectral Indices (Select to Differentiate Land)'}
            </div>

            {LAYER_LABELS.map(item => {
              const isSelected = viewMode === item.key;
              const summary = activeZonesSummary?.indexSummaries[item.key];
              const taMeta = REMOTE_SENSING_INDEX_TA[item.code];
              const subtitle = isTa && taMeta ? taMeta.nameTa : item.shortEn;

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
                      : 'bg-white text-slate-700 border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/60'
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
                        className={`text-[10px] truncate mt-0.5 ${
                          isSelected ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        {subtitle}
                      </div>
                    </div>
                  </div>

                  {summary && (
                    <span
                      className={`font-mono text-xs font-bold shrink-0 px-1.5 py-0.5 rounded-md ${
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
      )}
    </div>
  );
};
