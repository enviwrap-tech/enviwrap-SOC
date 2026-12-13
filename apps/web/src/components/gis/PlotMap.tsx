import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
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

const LAYER_LABELS: { key: RemoteSensingMapLayerKey; code: string }[] = [
  { key: 'ndvi', code: '1. NDVI' },
  { key: 'evi', code: '2. EVI' },
  { key: 'savi', code: '3. SAVI' },
  { key: 'msavi', code: '4. MSAVI' },
  { key: 'gndvi', code: '5. GNDVI' },
  { key: 'ndre', code: '6. NDRE' },
  { key: 'ciGreen', code: '7. CIgreen' },
  { key: 'ciRedEdge', code: '8. CIred-edge' },
  { key: 'mtci', code: '9. MTCI' },
  { key: 'mcari', code: '10. MCARI' },
  { key: 'ndmi', code: '11. NDMI' },
  { key: 'msi', code: '12. MSI' },
  { key: 'cwsi', code: '13. CWSI' },
  { key: 'vhi', code: '14. VHI' }
];

interface PlotMapProps {
  plots: Plot[];
  selectedPlotId?: string | null;
  onSelectPlot?: (plot: Plot) => void;
  defaultLayer?: PlotMapLayer;
}

export const PlotMap: React.FC<PlotMapProps> = ({
  plots,
  selectedPlotId,
  onSelectPlot,
  defaultLayer = 'YIELD_ZONES'
}) => {
  const { isTa } = useAppLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<Record<string, L.TileLayer>>({});

  const [viewMode, setViewMode] = useState<PlotMapLayer>(defaultLayer);
  const [basemap, setBasemap] = useState<'SATELLITE' | 'STREET' | 'TERRAIN'>('SATELLITE');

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
        if (activeIdxSummary.optimalPct >= activeIdxSummary.moderatePct && activeIdxSummary.optimalPct >= activeIdxSummary.stressedPct) {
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

      // Base perimeter polygon (transparent fill when intra-field cells are drawn)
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
                const titleText = isTa && taMeta ? `${idxReading.code} (${taMeta.nameTa})` : `${idxReading.code} — ${idxReading.name}`;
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

        // Re-stroke clean crisp outer border over the sub-cells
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
      map.flyToBounds(focusBounds, { padding: [55, 55], duration: 0.7, maxZoom: 17 });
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
    <div className="relative w-full h-[520px] rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm bg-slate-900">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top Toolbar: Sentinel HUD + Basemap + All 14 Satellite Index Differentiator Strip */}
      <div className="absolute top-3 left-3 right-3 z-[500] flex flex-col gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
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

          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/70 shadow-lg text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('YIELD_ZONES')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  viewMode === 'YIELD_ZONES' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {isTa ? 'மகசூல் வேறுபாடு' : 'Yield Zones'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('OUTLINE')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  viewMode === 'OUTLINE' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {isTa ? 'நில எல்லைகள்' : 'Plot Outlines'}
              </button>
            </div>

            <div className="flex items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/70 shadow-lg text-[11px]">
              {(['SATELLITE', 'STREET', 'TERRAIN'] as const).map(bm => (
                <button
                  key={bm}
                  type="button"
                  onClick={() => setBasemap(bm)}
                  className={`px-2 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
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
          </div>
        </div>

        {/* All 14 Spectral Indices Overlay Bar for Intra-Field Land Differentiation */}
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/70 shadow-lg flex items-center gap-1 overflow-x-auto scrollbar-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 px-2 shrink-0">
            {isTa ? '14 செயற்கைக்கோள் அடுக்கு:' : '14 Index Map Layers:'}
          </span>
          {LAYER_LABELS.map(item => {
            const isActive = viewMode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setViewMode(item.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {item.code}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Spatial Differentiation Legend (Green = Optimal/High, Orange = Moderate/Low, Red = Poor/Stressed) */}
      <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-[500] bg-slate-900/92 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700/70 shadow-lg text-white text-xs flex flex-wrap items-center gap-3.5">
        <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
          {activeIdxSummary
            ? `${activeIdxSummary.code}${isTa ? ' நில வேறுபாடு' : ' Land Zone'}`
            : isTa ? 'மகசூல் / பசுமை' : 'Yield / Vegetation'}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-green-500 border border-white/50" />
          <span className="font-semibold text-green-300">
            {activeIdxSummary
              ? isTa ? 'சிறந்தது (Green)' : 'Optimal'
              : isTa ? 'அதிக மகசூல்' : 'Higher Yield'}
            {legendHighPct !== undefined ? ` (${legendHighPct}%)` : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-orange-500 border border-white/50" />
          <span className="font-semibold text-orange-300">
            {activeIdxSummary
              ? isTa ? 'மிதமானது (Orange)' : 'Moderate'
              : isTa ? 'குறைந்த மகசூல்' : 'Lower Yield'}
            {legendLowPct !== undefined ? ` (${legendLowPct}%)` : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500 border border-white/50" />
          <span className="font-semibold text-red-300">
            {activeIdxSummary
              ? isTa ? 'கவனம் தேவை (Red)' : 'Stressed'
              : isTa ? 'மிகக் குறைந்த மகசூல்' : 'Very Poor Yield'}
            {legendPoorPct !== undefined ? ` (${legendPoorPct}%)` : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
