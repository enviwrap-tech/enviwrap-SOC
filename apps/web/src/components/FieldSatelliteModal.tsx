import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  Satellite,
  X,
  Building2,
  Compass,
  Search,
  Download,
  Droplets,
  Sprout,
  Crosshair
} from 'lucide-react';
import { Plot, computePlotVegetationZones } from '@enviwrap/shared-types';
import { useAppLanguage } from '../services/farmerI18n.js';
import { generateFarmerFieldSatellitePdf } from '../services/farmerSatellitePdfGenerator.js';

interface FieldSatelliteModalProps {
  isOpen: boolean;
  onClose: () => void;
  plots: Plot[];
  currentUser?: {
    firstName: string;
    lastName: string;
    role: string;
    email: string;
  };
  onOpenManualDrawer?: () => void;
  onOpenPattaChitta?: () => void;
}

export const FieldSatelliteModal: React.FC<FieldSatelliteModalProps> = ({
  isOpen,
  onClose,
  plots,
  currentUser,
  onOpenManualDrawer,
  onOpenPattaChitta
}) => {
  const { isTa, lang } = useAppLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [selectedPlotId, setSelectedPlotId] = useState<string>(plots[0]?.id || 'plot-001');
  const [activeLayer, setActiveLayer] = useState<'SATELLITE' | 'NDVI' | 'MOISTURE' | 'CADASTRAL_GRID'>('NDVI');
  const [rightTab, setRightTab] = useState<'CADASTRAL' | 'SATELLITE' | 'PARCELS'>('CADASTRAL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVillageFilter, setSelectedVillageFilter] = useState('ALL');

  const ANNUR_COORDINATES: [number, number] = [11.2336, 77.1332];

  const ANNUR_PRESETS = [
    { name: 'Annur Farmland', coords: [11.2336, 77.1332] as [number, number], zoom: 16, village: 'Annur' },
    { name: 'Kariampalayam Zone', coords: [11.2460, 77.1245] as [number, number], zoom: 16, village: 'Kariampalayam' },
    { name: 'Pasur Canal Belt', coords: [11.2210, 77.1470] as [number, number], zoom: 16, village: 'Pasur' },
    { name: 'Pogalur Basin', coords: [11.2580, 77.1120] as [number, number], zoom: 15, village: 'Pogalur' }
  ];

  const selectedPlot = plots.find(p => p.id === selectedPlotId) || plots[0];
  const selectedVeg = selectedPlot ? computePlotVegetationZones(selectedPlot, 5) : null;

  const filteredPlots = plots.filter(plot => {
    const cad = plot.cadastral;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      plot.plotCode.toLowerCase().includes(q) ||
      plot.farmerName.toLowerCase().includes(q) ||
      (cad?.pattaNumber && cad.pattaNumber.toLowerCase().includes(q)) ||
      (cad?.surveyNumber && cad.surveyNumber.toLowerCase().includes(q)) ||
      (cad?.revenueVillage && cad.revenueVillage.toLowerCase().includes(q));

    const matchesVillage =
      selectedVillageFilter === 'ALL' ||
      (cad?.revenueVillage && cad.revenueVillage.toLowerCase() === selectedVillageFilter.toLowerCase());

    return matchesSearch && matchesVillage;
  });

  useEffect(() => {
    if (!isOpen) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
      return;
    }
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: ANNUR_COORDINATES,
        zoom: 16,
        maxZoom: 22,
        zoomSnap: 0.5,
        zoomControl: false
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri, Maxar, Earthstar Geographics',
          maxNativeZoom: 19,
          maxZoom: 22
        }
      ).addTo(map);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxNativeZoom: 19, maxZoom: 22 }
      ).addTo(map);

      mapInstanceRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);
      setTimeout(() => map.invalidateSize(), 180);
    }

    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const allLatLngs: L.LatLngExpression[] = [];

    plots.forEach(plot => {
      const isSelected = plot.id === (selectedPlot?.id || selectedPlotId);
      const veg = computePlotVegetationZones(plot, 5);
      const baseColor =
        veg.dominantTier === 'HIGH' ? '#22c55e' : veg.dominantTier === 'LOW' ? '#f97316' : '#ef4444';

      if (plot.boundary?.coordinates?.[0]) {
        const latLngs = plot.boundary.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);
        latLngs.forEach(ll => allLatLngs.push(ll));

        let fillColor = baseColor;
        let fillOpacity = isSelected ? 0.14 : 0.32;
        let strokeColor = isSelected ? '#ffffff' : baseColor;
        const weight = isSelected ? 3 : 2;

        if (activeLayer === 'MOISTURE') {
          fillColor = '#0284c7';
          fillOpacity = isSelected ? 0.65 : 0.45;
        } else if (activeLayer === 'CADASTRAL_GRID') {
          fillColor = '#f59e0b';
          fillOpacity = isSelected ? 0.45 : 0.25;
          strokeColor = '#eab308';
        } else if (activeLayer === 'SATELLITE') {
          fillOpacity = isSelected ? 0.18 : 0.28;
        }

        const polygon = L.polygon(latLngs, {
          color: strokeColor,
          weight,
          fillColor,
          fillOpacity
        });

        const cad = plot.cadastral;
        polygon.bindPopup(`
          <div style="font-family: sans-serif; font-size: 12px; line-height: 1.45; max-width: 260px;">
            <div style="font-weight: 800; color: #0f172a; font-size: 13px;">${plot.plotCode}</div>
            <div style="color: #047857; font-weight: 600;">${plot.currentCrop || 'Farmland'} &bull; ${plot.areaHa.toFixed(2)} Ha (${(plot.areaHa * 2.471).toFixed(2)} Ac)</div>
            <div><b>Farmer:</b> ${plot.farmerName}</div>
            <div style="margin-top: 4px; font-size: 11px; color: #475569;">
              Patta: ${cad?.pattaNumber || '1428'} &bull; ${cad?.surveyNumber || 'SF 184/1A'}
            </div>
            <div style="margin-top: 5px; font-size: 11px;">
              <b>NDVI:</b> ${veg.meanNdvi} &bull; <b>High:</b> ${veg.highYieldPct}% &bull; <b>Low:</b> ${veg.lowYieldPct}% &bull; <b>Poor:</b> ${veg.poorYieldPct}%
            </div>
          </div>
        `);

        polygon.on('click', () => setSelectedPlotId(plot.id));
        layerGroup.addLayer(polygon);

        if (isSelected && activeLayer === 'NDVI') {
          veg.zones.forEach(zone => {
            const zPoly = L.polygon(zone.coords, {
              color: zone.strokeColor,
              weight: 1,
              opacity: 0.75,
              fillColor: zone.fillColor,
              fillOpacity: 0.65
            });
            zPoly.bindTooltip(
              `<div style="font-size:11px;font-weight:600;">
                 <b>${zone.label}</b><br/>NDVI: ${zone.ndvi} &bull; Yield: ${zone.estimatedYieldTha} t/ha
               </div>`,
              { sticky: true }
            );
            layerGroup.addLayer(zPoly);
          });

          L.polygon(latLngs, { color: '#ffffff', weight: 2.8, fill: false, interactive: false }).addTo(layerGroup);
        }

        if (latLngs.length > 0) {
          const centerLat = latLngs.reduce((sum, p) => sum + p[0], 0) / latLngs.length;
          const centerLng = latLngs.reduce((sum, p) => sum + p[1], 0) / latLngs.length;

          const labelIcon = L.divIcon({
            className: 'cadastral-label-marker',
            html: `
              <div style="
                background: ${isSelected ? '#065f46' : '#ffffff'};
                color: ${isSelected ? '#ffffff' : '#0f172a'};
                border: 1px solid ${isSelected ? '#10b981' : '#cbd5e1'};
                border-radius: 6px;
                padding: 2px 6px;
                font-size: 10px;
                font-weight: 700;
                white-space: nowrap;
                box-shadow: 0 1px 4px rgba(15,23,42,0.2);
              ">
                ${cad?.surveyNumber || plot.plotCode}
              </div>
            `,
            iconAnchor: [34, 10]
          });

          L.marker([centerLat, centerLng], { icon: labelIcon }).addTo(layerGroup);
        }
      }
    });

    if (selectedPlot?.boundary?.coordinates?.[0]) {
      const selectedLatLngs = selectedPlot.boundary.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);
      map.flyToBounds(L.latLngBounds(selectedLatLngs), { padding: [60, 60], duration: 0.8, maxZoom: 17 });
    } else if (allLatLngs.length > 0) {
      map.fitBounds(L.latLngBounds(allLatLngs), { padding: [40, 40], maxZoom: 16 });
    }
  }, [isOpen, plots, selectedPlotId, activeLayer]);

  if (!isOpen) return null;

  const handlePresetClick = (coords: [number, number], zoom: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(coords, zoom, { duration: 1.0 });
    }
  };

  const handleDownloadCadastralCertificate = () => {
    const cad = selectedPlot?.cadastral;
    const certText = `
================================================================================
          ENVIWRAP ENVIRONMENTAL INTELLIGENCE & SATELLITE MRV
         OFFICIAL CADASTRAL LAND REVENUE & REMOTE SENSING CERTIFICATE
================================================================================
Generated Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}
Plot Code: ${selectedPlot?.plotCode || 'PLT-CBE-ANR-01'}
Farmer: ${selectedPlot?.farmerName || 'Ramasamy Gounder'}
Patta / Survey No: ${cad?.pattaNumber || '1428'} / ${cad?.surveyNumber || 'SF No. 184/1A'}
Village / Taluk: ${cad?.revenueVillage || 'Annur'}, ${cad?.taluk || 'Annur Taluk'}
Area: ${selectedPlot?.areaHa.toFixed(2)} Ha (${((selectedPlot?.areaHa || 1.45) * 2.471).toFixed(2)} Acres)
Mean NDVI: ${selectedVeg?.meanNdvi || 0.62} | Est. Yield: ${selectedVeg?.estimatedYieldTha || 3.1} t/ha
================================================================================`;

    const blob = new Blob([certText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CADASTRAL_CERT_${selectedPlot?.plotCode || 'ANNUR'}_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const cad = selectedPlot?.cadastral;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-7xl h-[92vh] flex flex-col shadow-xl overflow-hidden text-slate-900 font-sans">
        {/* Clean Light Header */}
        <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Satellite className="w-5 h-5 text-emerald-700" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                {isTa ? 'செயற்கைக்கோள் & பட்டா-சிட்டா நில வரைபடம்' : 'Satellite Console & Cadastral Mapping'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {isTa
                  ? 'அன்னூர் வட்டம், கோயம்புத்தூர் • Sentinel-2 10m நேரடி கண்காணிப்பு'
                  : 'Annur Taluk, Coimbatore • Sentinel-2 10m Observation & Revenue Registry'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenPattaChitta && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPattaChitta();
                }}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer whitespace-nowrap"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>{isTa ? 'பட்டா-சிட்டா' : 'TN Patta-Chitta'}</span>
              </button>
            )}

            {onOpenManualDrawer && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenManualDrawer();
                }}
                className="hidden md:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{isTa ? 'நில எல்லை வரைக' : 'Plot Boundary'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean Toolbar Bar ABOVE Map (Zero Cluttered Overlays on Map) */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 font-semibold flex items-center gap-1 mr-1">
              <Crosshair className="w-3.5 h-3.5 text-emerald-700" />
              {isTa ? 'பகுதிகள்:' : 'Basins:'}
            </span>
            {ANNUR_PRESETS.map(preset => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  handlePresetClick(preset.coords, preset.zoom);
                  setSelectedVillageFilter(preset.village);
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedVillageFilter === preset.village
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.village}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'NDVI', label: isTa ? 'NDVI மகசூல்' : 'NDVI Vigor', icon: Sprout },
                { id: 'SATELLITE', label: isTa ? 'செயற்கைக்கோள்' : 'Satellite', icon: Satellite },
                { id: 'MOISTURE', label: isTa ? 'ஈரப்பதம்' : 'Moisture', icon: Droplets },
                { id: 'CADASTRAL_GRID', label: isTa ? 'நில எல்லை' : 'Cadastral Grid', icon: Building2 }
              ] as const
            ).map(tab => {
              const Icon = tab.icon;
              const active = activeLayer === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveLayer(tab.id)}
                  className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Workspace Split: Map (Left 7/12) + Light Cadastral Panel (Right 5/12) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Unobstructed Map Canvas */}
          <div className="lg:col-span-7 relative flex flex-col h-full bg-slate-100 border-r border-slate-200 min-h-[320px]">
            <div ref={mapContainerRef} className="w-full h-full z-0 cursor-grab active:cursor-grabbing" />

            {/* Compact Bottom Light Legend Strip */}
            <div className="px-4 py-2 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 shrink-0">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                  {isTa ? 'பச்சை: அதிக மகசூல்' : 'Green: Higher Yield'}
                </span>
                <span className="flex items-center gap-1.5 font-semibold text-orange-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                  {isTa ? 'ஆரஞ்சு: குறைந்த மகசூல்' : 'Orange: Lower Yield'}
                </span>
                <span className="flex items-center gap-1.5 font-semibold text-rose-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  {isTa ? 'சிவப்பு: மிகக் குறைவு' : 'Red: Very Poor'}
                </span>
              </div>
              <span className="text-slate-500 font-medium">
                {plots.length} {isTa ? 'நிலங்கள் வரைபடத்தில்' : 'Plots Mapped'}
              </span>
            </div>
          </div>

          {/* Right: Clean Light Cadastral & Satellite Intelligence Drawer */}
          <div className="lg:col-span-5 flex flex-col h-full bg-white overflow-y-auto">
            {/* Search & Section Tabs */}
            <div className="p-4 border-b border-slate-200 space-y-3 bg-white sticky top-0 z-10 shrink-0">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={isTa ? 'பட்டா எண், சர்வே எண், விவசாயி...' : 'Search Patta No, Survey No, Farmer...'}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                {selectedVillageFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedVillageFilter('ALL')}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    {isTa ? 'அனைத்தும்' : 'Reset'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setRightTab('CADASTRAL')}
                  className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    rightTab === 'CADASTRAL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {isTa ? 'பட்டா விவரம்' : 'Cadastral Record'}
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('SATELLITE')}
                  className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    rightTab === 'SATELLITE' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {isTa ? 'செயற்கைக்கோள்' : 'Satellite Stats'}
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('PARCELS')}
                  className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    rightTab === 'PARCELS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {isTa ? `நிலங்கள் (${filteredPlots.length})` : `Parcels (${filteredPlots.length})`}
                </button>
              </div>
            </div>

            {selectedPlot ? (
              <div className="p-5 space-y-5 flex-1">
                {/* Clean Light Selected Parcel Header Card */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-base text-slate-900">{selectedPlot.plotCode}</div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {selectedPlot.farmerName} &bull; {selectedPlot.currentCrop || 'Cotton (MCU-5)'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-extrabold text-emerald-700">
                        {(selectedPlot.areaHa * 2.471).toFixed(2)} Ac
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {selectedPlot.areaHa.toFixed(2)} Ha
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={handleDownloadCadastralCertificate}
                      className="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{isTa ? 'சான்றிதழ்' : 'Cadastral Spec'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        generateFarmerFieldSatellitePdf({
                          farmerName: selectedPlot.farmerName,
                          farmerEmail: currentUser?.email,
                          plot: selectedPlot,
                          language: lang
                        })
                      }
                      className="py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isTa ? '15-பக்க PDF' : '15-Page Map PDF'}</span>
                    </button>
                  </div>
                </div>

                {/* Tab 1: Clean 2-Col Light Cadastral Table */}
                {rightTab === 'CADASTRAL' && (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 text-xs">
                    {[
                      { label: 'Patta Number (பட்டா எண்)', val: cad?.pattaNumber || '1428', mono: true },
                      { label: 'Survey Field (புல எண்)', val: cad?.surveyNumber || 'SF No. 184/1A', mono: true },
                      { label: 'Revenue Village (கிராமம்)', val: cad?.revenueVillage || 'Annur' },
                      { label: 'Taluk & District (வட்டம்)', val: `${cad?.taluk || 'Annur Taluk'}, ${cad?.district || 'Coimbatore'}` },
                      { label: 'Ward / Block & SRO', val: `${cad?.wardNumber || 'Ward 08'} / ${cad?.blockNumber || 'Block 04'} • ${cad?.subRegistrarOffice || 'Annur SRO'}` },
                      { label: 'Local Body', val: cad?.panchayatOrMunicipality || 'Annur Town Panchayat' },
                      { label: 'Assembly Constituency', val: cad?.assemblyConstituency || 'No. 112 - Avanashi (SC)' },
                      { label: 'Address & Landmark', val: cad?.addressText || 'SF No 184/1A, Karumathampatti Road, Annur - 641653' }
                    ].map(row => (
                      <div key={row.label} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-white">
                        <span className="text-slate-500 font-medium">{row.label}</span>
                        <span className={`font-semibold text-slate-900 sm:text-right ${row.mono ? 'font-mono text-emerald-800' : ''}`}>
                          {row.val}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tab 2: Live Satellite Metrics */}
                {rightTab === 'SATELLITE' && selectedVeg && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500 font-medium">Mean NDVI</div>
                        <div className="text-lg font-extrabold text-emerald-700 mt-0.5">{selectedVeg.meanNdvi}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500 font-medium">Mean NDMI</div>
                        <div className="text-lg font-extrabold text-slate-900 mt-0.5">{selectedVeg.meanNdmi}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500 font-medium">Est. Yield</div>
                        <div className="text-lg font-extrabold text-slate-900 mt-0.5">{selectedVeg.estimatedYieldTha} t/ha</div>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100">
                      <div className="px-4 py-3 flex items-center justify-between">
                        <span className="font-semibold text-emerald-700">{isTa ? 'அதிக மகசூல் பகுதி (பச்சை)' : 'Higher Yield Area (Green)'}</span>
                        <span className="font-bold text-slate-900">{selectedVeg.highYieldPct}%</span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between">
                        <span className="font-semibold text-orange-700">{isTa ? 'குறைந்த மகசூல் பகுதி (ஆரஞ்சு)' : 'Lower Yield Area (Orange)'}</span>
                        <span className="font-bold text-slate-900">{selectedVeg.lowYieldPct}%</span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between">
                        <span className="font-semibold text-rose-700">{isTa ? 'மிகக் குறைவு பகுதி (சிவப்பு)' : 'Very Poor Yield Area (Red)'}</span>
                        <span className="font-bold text-slate-900">{selectedVeg.poorYieldPct}%</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 3: All Parcels List */}
                {rightTab === 'PARCELS' && (
                  <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100">
                    {filteredPlots.map(p => {
                      const isSel = p.id === selectedPlot.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlotId(p.id);
                            setRightTab('CADASTRAL');
                          }}
                          className={`w-full px-4 py-3 text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isSel ? 'bg-emerald-50/70' : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-slate-900">{p.plotCode}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {p.farmerName} &bull; Patta #{p.cadastral?.pattaNumber || '1428'}
                            </div>
                          </div>
                          <div className="font-bold text-emerald-700 whitespace-nowrap">
                            {(p.areaHa * 2.471).toFixed(2)} Ac
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                No plots match your search filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
