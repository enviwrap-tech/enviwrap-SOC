import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Plot, computePlotVegetationZones } from '@enviwrap/shared-types';
import { useAppLanguage } from '../../services/farmerI18n.js';

interface PlotMapProps {
  plots: Plot[];
  selectedPlotId?: string | null;
  onSelectPlot?: (plot: Plot) => void;
}

export const PlotMap: React.FC<PlotMapProps> = ({ plots, selectedPlotId, onSelectPlot }) => {
  const { isTa } = useAppLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<Record<string, L.TileLayer>>({});

  const [viewMode, setViewMode] = useState<'YIELD_ZONES' | 'OUTLINE' | 'MOISTURE'>('YIELD_ZONES');
  const [basemap, setBasemap] = useState<'SATELLITE' | 'STREET' | 'TERRAIN'>('SATELLITE');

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
        center: [11.2336, 77.1332],
        zoom: 15,
        zoomControl: false
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      const satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics',
          maxZoom: 19
        }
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

      mapInstanceRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);

      setTimeout(() => map.invalidateSize(), 180);
    }

    const resizeObserver = new ResizeObserver(() => {
      mapInstanceRef.current?.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Switch basemap cleanly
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

  // Render plots + intra-field vegetation/yield color differentiation
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!layerGroup || !map) return;

    layerGroup.clearLayers();

    const allLatLngs: L.LatLngExpression[] = [];
    let focusBounds: L.LatLngBounds | null = null;

    plots.forEach(plot => {
      const ring = plot.boundary?.coordinates?.[0];
      if (!ring || ring.length < 3) return;

      const latLngs = ring.map(([lng, lat]) => [lat, lng] as [number, number]);
      latLngs.forEach(ll => allLatLngs.push(ll));

      const isSelected = activePlot ? plot.id === activePlot.id : false;
      const vegSummary = computePlotVegetationZones(plot, 5);

      const overallColor =
        vegSummary.dominantTier === 'HIGH'
          ? '#16a34a'
          : vegSummary.dominantTier === 'LOW'
          ? '#ea580c'
          : '#dc2626';

      const overallFill =
        vegSummary.dominantTier === 'HIGH'
          ? '#22c55e'
          : vegSummary.dominantTier === 'LOW'
          ? '#f97316'
          : '#ef4444';

      const cad = plot.cadastral;
      const cadDetails = cad
        ? `<div style="margin-top: 6px; padding: 6px 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 11px;">
             <div><b>Patta No:</b> ${cad.pattaNumber} &bull; <b>Survey No:</b> ${cad.surveyNumber}</div>
             <div><b>Village:</b> ${cad.revenueVillage} &bull; <b>Taluk:</b> ${cad.taluk}</div>
             <div><b>Panchayat:</b> ${cad.panchayatOrMunicipality}</div>
           </div>`
        : `<div style="font-size: 11px; color: #64748b; margin-top: 4px;">Taluk: Annur Taluk, Coimbatore</div>`;

      // Base perimeter polygon (transparent fill on selected field in YIELD_ZONES so cells pop crisply)
      const basePolygon = L.polygon(latLngs, {
        color: isSelected ? '#ffffff' : overallColor,
        weight: isSelected ? 3 : 2,
        fillColor: viewMode === 'MOISTURE' ? '#0284c7' : overallFill,
        fillOpacity:
          viewMode === 'YIELD_ZONES' && isSelected
            ? 0.08
            : viewMode === 'MOISTURE'
            ? isSelected
              ? 0.55
              : 0.3
            : isSelected
            ? 0.48
            : 0.28
      });

      basePolygon.bindPopup(`
        <div style="font-family: sans-serif; font-size: 13px; line-height: 1.4; max-width: 270px;">
          <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">${plot.plotCode} — ${plot.currentCrop || 'Plot'}</div>
          <div><b>Farmer:</b> ${plot.farmerName}</div>
          <div><b>Area:</b> ${plot.areaHa.toFixed(2)} Ha (${(plot.areaHa * 2.47105).toFixed(2)} Acres)</div>
          ${cadDetails}
          <div style="margin-top: 6px; padding: 5px 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 11px;">
            <div style="font-weight: 700; color: #0f172a;">Mean NDVI: ${vegSummary.meanNdvi} &bull; Est. Yield: ${vegSummary.estimatedYieldTha} t/ha</div>
            <div style="margin-top: 3px; display: flex; gap: 6px; font-size: 10px;">
              <span style="color: #15803d; font-weight: 700;">● High: ${vegSummary.highYieldPct}%</span>
              <span style="color: #c2410c; font-weight: 700;">● Low: ${vegSummary.lowYieldPct}%</span>
              <span style="color: #b91c1c; font-weight: 700;">● Poor: ${vegSummary.poorYieldPct}%</span>
            </div>
          </div>
        </div>
      `);

      basePolygon.on('click', () => {
        if (onSelectPlot) onSelectPlot(plot);
      });

      layerGroup.addLayer(basePolygon);

      // Render clipped intra-field Green / Orange / Red yield-vegetation cells for the chosen field
      if (isSelected && viewMode === 'YIELD_ZONES') {
        vegSummary.zones.forEach(zone => {
          const cellPoly = L.polygon(zone.coords, {
            color: zone.strokeColor,
            weight: 1,
            opacity: 0.75,
            fillColor: zone.fillColor,
            fillOpacity: 0.62
          });

          cellPoly.bindTooltip(
            `<div style="font-size:11px;font-weight:600;">
               <span style="color:${zone.strokeColor}">●</span> ${zone.label}<br/>
               NDVI: <b>${zone.ndvi}</b> &bull; Est. Yield: <b>${zone.estimatedYieldTha} t/ha</b>
             </div>`,
            { sticky: true }
          );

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
  }, [plots, activePlot, viewMode, onSelectPlot]);

  return (
    <div className="relative w-full h-[500px] rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm bg-slate-900">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top Toolbar: Sentinel Status + Basemap & Yield Layer Switchers */}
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
              NDVI {activeZonesSummary.meanNdvi} &bull; {activeZonesSummary.estimatedYieldTha} t/ha
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/70 shadow-lg text-[11px]">
            {(
              [
                { id: 'YIELD_ZONES', label: isTa ? 'மகசூல் வேறுபாடு' : 'Yield Differentiation' },
                { id: 'MOISTURE', label: isTa ? 'ஈரப்பதம் (NDMI)' : 'Moisture (NDMI)' },
                { id: 'OUTLINE', label: isTa ? 'நில எல்லைகள்' : 'Plot Outlines' }
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  viewMode === tab.id ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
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

      {/* Bottom Yield Differentiation Legend (Green = High, Orange = Low, Red = Very Poor) */}
      <div className="absolute bottom-3 left-3 z-[500] bg-slate-900/92 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700/70 shadow-lg text-white text-xs flex flex-wrap items-center gap-3.5">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          {isTa ? 'மகசூல் / பசுமை' : 'Yield / Vegetation'}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-green-500 border border-white/50" />
          <span className="font-semibold text-green-300">
            {isTa ? 'அதிக மகசூல்' : 'Higher Yield'}
            {activeZonesSummary ? ` (${activeZonesSummary.highYieldPct}%)` : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-orange-500 border border-white/50" />
          <span className="font-semibold text-orange-300">
            {isTa ? 'குறைந்த மகசூல்' : 'Lower Yield'}
            {activeZonesSummary ? ` (${activeZonesSummary.lowYieldPct}%)` : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500 border border-white/50" />
          <span className="font-semibold text-red-300">
            {isTa ? 'மிகக் குறைந்த மகசூல்' : 'Very Poor Yield'}
            {activeZonesSummary ? ` (${activeZonesSummary.poorYieldPct}%)` : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
