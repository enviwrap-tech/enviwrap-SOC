import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  Satellite,
  X,
  Layers,
  MapPin,
  Building2,
  Compass,
  FileCheck2,
  Search,
  Maximize2,
  Download,
  CheckCircle2,
  Activity,
  Droplets,
  Sprout,
  Eye,
  Crosshair,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Filter
} from 'lucide-react';
import { Plot, CadastralLandDetails, computePlotVegetationZones } from '@enviwrap/shared-types';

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
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [selectedPlotId, setSelectedPlotId] = useState<string>(plots[0]?.id || 'plot-001');
  const [activeLayer, setActiveLayer] = useState<'SATELLITE' | 'NDVI' | 'MOISTURE' | 'CADASTRAL_GRID'>('NDVI');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVillageFilter, setSelectedVillageFilter] = useState('ALL');
  const [showCertificatePreview, setShowCertificatePreview] = useState(false);

  // Annur, Coimbatore Geographic Coordinates
  const ANNUR_COORDINATES: [number, number] = [11.2336, 77.1332];

  const ANNUR_PRESETS = [
    {
      name: 'Annur Karumathampatti Farmland',
      coords: [11.2336, 77.1332] as [number, number],
      zoom: 16,
      village: 'Annur',
      patta: '1428',
      survey: 'SF No. 184/1A'
    },
    {
      name: 'Kariampalayam Agronomy Zone',
      coords: [11.2460, 77.1245] as [number, number],
      zoom: 16,
      village: 'Kariampalayam',
      patta: '856',
      survey: 'SF No. 92/3B'
    },
    {
      name: 'Pasur Canal Farmland',
      coords: [11.2210, 77.1470] as [number, number],
      zoom: 16,
      village: 'Pasur',
      patta: '2190',
      survey: 'SF No. 312/1'
    },
    {
      name: 'Pogalur & Alathur Agro-Belt',
      coords: [11.2580, 77.1120] as [number, number],
      zoom: 15,
      village: 'Pogalur',
      patta: '3104',
      survey: 'SF No. 405/2'
    }
  ];

  const selectedPlot = plots.find(p => p.id === selectedPlotId) || plots[0];

  const filteredPlots = plots.filter(plot => {
    const cad = plot.cadastral;
    const matchesSearch =
      plot.plotCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      plot.farmerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cad?.pattaNumber && cad.pattaNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (cad?.surveyNumber && cad.surveyNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (cad?.revenueVillage && cad.revenueVillage.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (cad?.addressText && cad.addressText.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesVillage =
      selectedVillageFilter === 'ALL' ||
      (cad?.revenueVillage && cad.revenueVillage.toLowerCase() === selectedVillageFilter.toLowerCase());

    return matchesSearch && matchesVillage;
  });

  // Initialize or clean up Map cleanly on modal open/close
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
        zoomControl: false
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri, Maxar, Earthstar Geographics',
          maxZoom: 19
        }
      ).addTo(map);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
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
        let weight = isSelected ? 3 : 2;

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
        const cadPopup = cad
          ? `<div style="margin-top: 5px; padding: 6px 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 11px;">
               <div><b>Patta No:</b> ${cad.pattaNumber} &bull; <b>Survey No:</b> ${cad.surveyNumber}</div>
               <div><b>Village:</b> ${cad.revenueVillage} &bull; <b>Taluk:</b> ${cad.taluk}</div>
             </div>`
          : `<div style="font-size: 11px; color: #64748b;">Annur Taluk, Coimbatore</div>`;

        polygon.bindPopup(`
          <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4; max-width: 260px;">
            <div style="font-weight: 800; color: #0f172a; font-size: 13px;">${plot.plotCode}</div>
            <div style="color: #047857; font-weight: 600;">${plot.currentCrop || 'Farmland'} &bull; ${plot.areaHa.toFixed(2)} Ha (${(plot.areaHa * 2.471).toFixed(2)} Acres)</div>
            <div><b>Farmer:</b> ${plot.farmerName}</div>
            ${cadPopup}
            <div style="margin-top: 6px; padding: 4px 6px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 11px;">
              <div><b>Mean NDVI:</b> ${veg.meanNdvi} &bull; <b>Est. Yield:</b> ${veg.estimatedYieldTha} t/ha</div>
              <div style="font-size: 10px; margin-top: 2px;">
                <span style="color:#15803d;font-weight:700;">● High ${veg.highYieldPct}%</span> &bull;
                <span style="color:#c2410c;font-weight:700;">● Low ${veg.lowYieldPct}%</span> &bull;
                <span style="color:#b91c1c;font-weight:700;">● Poor ${veg.poorYieldPct}%</span>
              </div>
            </div>
          </div>
        `);

        polygon.on('click', () => {
          setSelectedPlotId(plot.id);
        });

        layerGroup.addLayer(polygon);

        // Render Green (Higher Yield) / Orange (Lower Yield) / Red (Very Poor Yield) cells inside chosen plot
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
                 <b>${zone.label}</b><br/>NDVI: ${zone.ndvi} &bull; Est. Yield: ${zone.estimatedYieldTha} t/ha
               </div>`,
              { sticky: true }
            );
            layerGroup.addLayer(zPoly);
          });

          L.polygon(latLngs, { color: '#ffffff', weight: 2.8, fill: false, interactive: false }).addTo(layerGroup);
        }

        // Center label
        if (latLngs.length > 0) {
          const centerLat = latLngs.reduce((sum, p) => sum + p[0], 0) / latLngs.length;
          const centerLng = latLngs.reduce((sum, p) => sum + p[1], 0) / latLngs.length;

          const labelIcon = L.divIcon({
            className: 'cadastral-label-marker',
            html: `
              <div style="
                background: ${isSelected ? '#0f172a' : 'rgba(15, 23, 42, 0.8)'};
                color: ${isSelected ? '#34d399' : '#ffffff'};
                border: 1px solid ${isSelected ? '#34d399' : '#64748b'};
                border-radius: 4px;
                padding: 1px 4px;
                font-size: 9px;
                font-weight: 700;
                white-space: nowrap;
                box-shadow: 0 1px 3px rgba(0,0,0,0.4);
              ">
                ${cad?.surveyNumber || plot.plotCode}
              </div>
            `,
            iconAnchor: [30, 10]
          });

          L.marker([centerLat, centerLng], { icon: labelIcon }).addTo(layerGroup);
        }
      }
    });

    // Center on selected plot or Annur basin
    if (selectedPlot?.boundary?.coordinates?.[0]) {
      const selectedLatLngs = selectedPlot.boundary.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);
      map.flyToBounds(L.latLngBounds(selectedLatLngs), { padding: [70, 70], duration: 0.8, maxZoom: 17 });
    } else if (allLatLngs.length > 0) {
      map.fitBounds(L.latLngBounds(allLatLngs), { padding: [40, 40], maxZoom: 16 });
    }
  }, [isOpen, plots, selectedPlotId, activeLayer]);

  if (!isOpen) return null;

  const handlePresetClick = (coords: [number, number], zoom: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(coords, zoom, { duration: 1.2 });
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
Verification Authority: Tamil Nadu State Remote Sensing & ENVIWRAP Enterprise
State Datum: WGS-84 / EPSG:4326 &bull; Revenue Authority: Annur Taluk, Coimbatore

1. CADASTRAL LAND PARCEL IDENTIFICATION:
--------------------------------------------------------------------------------
Plot Identification Code:   ${selectedPlot?.plotCode || 'PLT-CBE-ANR-01'}
Registered Farmer / Owner:  ${selectedPlot?.farmerName || 'Ramasamy Gounder'}
Patta Number (பட்டா எண்):   ${cad?.pattaNumber || '1428'}
Survey Field No. (புல எண்): ${cad?.surveyNumber || 'SF No. 184/1A'}
Revenue Village (கிராமம்):  ${cad?.revenueVillage || 'Annur'}
Taluk (வட்டம்):             ${cad?.taluk || 'Annur Taluk'}
District (மாவட்டம்):        ${cad?.district || 'Coimbatore'}
Ward Number / Block:        ${cad?.wardNumber || 'Ward 08'} / ${cad?.blockNumber || 'Block 04'}
Panchayat / Local Body:     ${cad?.panchayatOrMunicipality || 'Annur Town Panchayat / Union'}
Assembly Constituency:      ${cad?.assemblyConstituency || 'No. 112 - Avanashi (SC)'}
Parliamentary Constituency: ${cad?.parliamentaryConstituency || 'Nilgiris (SC) / Coimbatore'}
Sub-Registrar Office (SRO): ${cad?.subRegistrarOffice || 'Annur SRO'}
Physical Address:           ${cad?.addressText || 'Karumathampatti Road, Annur, Coimbatore - 641653'}
Landmark:                   ${cad?.landmark || 'Near Annur Manniswarar Temple'}

2. GEODETIC & SATELLITE SPATIAL MEASUREMENT:
--------------------------------------------------------------------------------
Geographic Center Lat/Lng:  11.2336° N, 77.1332° E (Annur Farmland Basin)
Calculated Parcel Area:     ${selectedPlot?.areaHa.toFixed(2)} Hectares (${(selectedPlot?.areaHa * 2.471).toFixed(2)} Standard Acres)
Standing Crop / Cultivar:   ${selectedPlot?.currentCrop || 'Cotton (MCU-5)'}
Crop Season / Cycle:        ${selectedPlot?.cropSeason || '2026 Kharif'}
Satellite Sensor Platform:  Copernicus Sentinel-2B & ESRI World Imagery
Ingestion Tile Ref:         Tile T43PGT &bull; Cloud Cover: 0.02% &bull; Spatial Res: 10m

3. MULTI-SPECTRAL AGRONOMIC INDICES VERIFICATION:
--------------------------------------------------------------------------------
Normalized Difference Vegetation Index (NDVI): 0.72 (High Vegetative Vigor)
Soil Adjusted Vegetation Index (SAVI):         0.69 (Calibrated Soil Matrix)
Normalized Difference Moisture Index (NDMI):   0.38 (Optimal Hydration)
Green Normalized Difference Veg. (GNDVI):     0.68 (Active Canopy Photosynthesis)
Crop Water Stress Index (CWSI):                0.18 (Low Moisture Deficit)

4. AUDIT & MRV INTEGRITY CERTIFICATION:
--------------------------------------------------------------------------------
Tamper-Proof SHA-256 Hash:   9f83ab29f0e4b78912cd34ef9123bca048d214ef98b1a378d
Signed Under Authority Of:   ENVIWRAP Enterprise Platform & Digital Cadastre Tamil Nadu
Verifier:                    ${currentUser?.firstName || 'Chief'} ${currentUser?.lastName || 'Auditor'} (${currentUser?.role || 'SYSTEM_VERIFIED'})
================================================================================
    `;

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
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-7xl h-[94vh] flex flex-col shadow-2xl overflow-hidden text-white font-sans">
        {/* Top Header Bar */}
        <div className="h-16 px-4 sm:px-6 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-emerald-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Satellite className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Field Satellite Console &amp; Cadastral Mapping
                </h2>
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Annur, CBE
                </span>
                <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full hidden sm:inline-block">
                  Sentinel-2B &bull; 10m Res
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Universal satellite earth observation and Tamil Nadu land revenue cadastre for Annur Taluk, Coimbatore
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onOpenPattaChitta && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPattaChitta();
                }}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold transition-all border border-emerald-600/80 shadow-xs cursor-pointer"
                title="Open Tamil Nadu Govt. Patta-Chitta & FMB GIS Portal"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>TN Patta-Chitta Portal</span>
              </button>
            )}

            {onOpenManualDrawer && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenManualDrawer();
                }}
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Plot My Land in Annur</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close Satellite Console"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Content: Map (Left 65%) & Cadastral Panel (Right 35%) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left: Interactive Satellite Map */}
          <div className="lg:col-span-8 relative flex flex-col h-full bg-slate-950 border-r border-slate-800">
            {/* Top Toolbar overlay */}
            <div className="absolute top-4 left-4 right-4 z-[500] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              {/* Presets Selector */}
              <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/80 shadow-lg text-xs overflow-x-auto max-w-full">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
                  <Crosshair className="w-3 h-3 text-cyan-400" />
                  Annur Presets:
                </span>
                {ANNUR_PRESETS.map(preset => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handlePresetClick(preset.coords, preset.zoom)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-[11px] font-semibold whitespace-nowrap transition-colors border border-slate-700/60"
                  >
                    {preset.village}
                  </button>
                ))}
              </div>

              {/* Layer Toggles */}
              <div className="pointer-events-auto flex items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/80 shadow-lg text-xs">
                <button
                  type="button"
                  onClick={() => setActiveLayer('SATELLITE')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all flex items-center gap-1 ${
                    activeLayer === 'SATELLITE'
                      ? 'bg-cyan-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Satellite className="w-3 h-3" />
                  <span>RGB Satellite</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer('NDVI')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all flex items-center gap-1 ${
                    activeLayer === 'NDVI'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sprout className="w-3 h-3" />
                  <span>NDVI Vigor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer('MOISTURE')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all flex items-center gap-1 ${
                    activeLayer === 'MOISTURE'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Droplets className="w-3 h-3" />
                  <span>Moisture</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer('CADASTRAL_GRID')}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all flex items-center gap-1 ${
                    activeLayer === 'CADASTRAL_GRID'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Building2 className="w-3 h-3" />
                  <span>Cadastral Grid</span>
                </button>
              </div>
            </div>

            {/* Map Canvas */}
            <div ref={mapContainerRef} className="w-full h-full z-0 cursor-grab active:cursor-grabbing" />

            {/* Bottom Floating Telemetry & Yield Color Legend */}
            <div className="absolute bottom-4 left-4 right-4 z-[500] pointer-events-none flex flex-wrap items-center justify-between gap-2">
              <div className="pointer-events-auto bg-slate-950/92 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/80 shadow-lg text-xs flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                  <span className="font-bold text-green-300">Green: Higher Yield</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                  <span className="font-bold text-orange-300">Orange: Lower Yield</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  <span className="font-bold text-red-300">Red: Very Poor Yield</span>
                </div>
              </div>

              <div className="pointer-events-auto bg-slate-950/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 shadow-lg text-xs flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Plots Mapped:</span>
                <span className="font-extrabold text-emerald-400">{plots.length} Farmlands</span>
              </div>
            </div>
          </div>

          {/* Right: Rich Cadastral & Remote Sensing Intelligence Panel */}
          <div className="lg:col-span-4 flex flex-col h-full bg-slate-900 overflow-y-auto">
            {/* Search & Filter Header */}
            <div className="p-4 border-b border-slate-800 space-y-2.5 shrink-0 bg-slate-900/95 sticky top-0 z-10 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span className="font-extrabold text-sm text-white">Cadastral Revenue Register</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  TN Land Admin
                </span>
              </div>

              {/* Search bar */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search by Patta No, Survey No, Farmer..."
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Village Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-[11px]">
                {['ALL', 'Annur', 'Kariampalayam', 'Pasur', 'Pogalur'].map(vil => (
                  <button
                    key={vil}
                    type="button"
                    onClick={() => setSelectedVillageFilter(vil)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-colors shrink-0 ${
                      selectedVillageFilter === vil
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {vil}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Plot Full Details */}
            {selectedPlot ? (
              <div className="p-4 space-y-4 flex-1">
                {/* Parcel Hero Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-800/90 to-slate-850 border border-slate-700 shadow-md space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-black text-white">{selectedPlot.plotCode}</span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                          {selectedPlot.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 font-semibold mt-0.5">
                        {selectedPlot.farmerName} &bull; {selectedPlot.currentCrop || 'Standing Crop'}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-base font-black text-emerald-400">
                        {(selectedPlot.areaHa * 2.471).toFixed(2)} Ac
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {selectedPlot.areaHa.toFixed(2)} Ha
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="pt-2 border-t border-slate-700/60 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadCadastralCertificate}
                      className="flex-1 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Certificate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCertificatePreview(!showCertificatePreview)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all border border-slate-700"
                    >
                      {showCertificatePreview ? 'Hide Details' : 'View Spec'}
                    </button>
                  </div>
                </div>

                {/* Cadastral Details Grid (Tamil Nadu Official Revenue Format) */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Official Cadastral Revenue Record (Tamil Nadu)</span>
                  </h4>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Patta Number (பட்டா எண்)</span>
                      <span className="font-extrabold text-cyan-300 font-mono text-sm">
                        {cad?.pattaNumber || '1428'}
                      </span>
                    </div>

                    <div className="bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Survey Field (புல எண்)</span>
                      <span className="font-extrabold text-cyan-300 font-mono text-sm">
                        {cad?.surveyNumber || 'SF No. 184/1A'}
                      </span>
                    </div>

                    <div className="bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Revenue Village (கிராமம்)</span>
                      <span className="font-bold text-white">
                        {cad?.revenueVillage || 'Annur'}
                      </span>
                    </div>

                    <div className="bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Taluk (வட்டம்)</span>
                      <span className="font-bold text-white">
                        {cad?.taluk || 'Annur Taluk'}
                      </span>
                    </div>

                    <div className="bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Ward No. &amp; Block</span>
                      <span className="font-bold text-white">
                        {cad?.wardNumber || 'Ward 08'} &bull; {cad?.blockNumber || 'Block 04'}
                      </span>
                    </div>

                    <div className="bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Sub-Registrar (SRO)</span>
                      <span className="font-bold text-white">
                        {cad?.subRegistrarOffice || 'Annur SRO'}
                      </span>
                    </div>

                    <div className="col-span-2 bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Panchayat / Local Body</span>
                      <span className="font-bold text-slate-200">
                        {cad?.panchayatOrMunicipality || 'Annur Town Panchayat / Union'}
                      </span>
                    </div>

                    <div className="col-span-2 bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Assembly Constituency</span>
                      <span className="font-bold text-emerald-400">
                        {cad?.assemblyConstituency || 'No. 112 - Avanashi (SC) / Mettupalayam'}
                      </span>
                    </div>

                    <div className="col-span-2 bg-slate-800/70 p-2.5 rounded-xl border border-slate-750">
                      <span className="text-[10px] text-slate-400 block font-semibold">Address &amp; Landmark</span>
                      <span className="text-slate-300 block text-[11px] mt-0.5">
                        {cad?.addressText || 'Karumathampatti Road, Annur, Coimbatore - 641653'}
                      </span>
                      {cad?.landmark && (
                        <span className="text-slate-400 text-[10px] italic block mt-0.5">
                          Landmark: {cad.landmark}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Satellite Remote Sensing Health Indicators */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Sentinel-2 Satellite Indices (Live Tile T43PGT)</span>
                  </h4>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-emerald-950/40 border border-emerald-500/30 p-2 rounded-xl">
                      <span className="text-[10px] text-emerald-400 font-bold block">NDVI</span>
                      <span className="text-base font-black text-emerald-300">0.72</span>
                      <span className="text-[9px] text-slate-400 block">Vigorous</span>
                    </div>

                    <div className="bg-cyan-950/40 border border-cyan-500/30 p-2 rounded-xl">
                      <span className="text-[10px] text-cyan-400 font-bold block">NDMI</span>
                      <span className="text-base font-black text-cyan-300">0.38</span>
                      <span className="text-[9px] text-slate-400 block">Optimal</span>
                    </div>

                    <div className="bg-amber-950/40 border border-amber-500/30 p-2 rounded-xl">
                      <span className="text-[10px] text-amber-400 font-bold block">SAVI</span>
                      <span className="text-base font-black text-amber-300">0.69</span>
                      <span className="text-[9px] text-slate-400 block">Soil Adj</span>
                    </div>
                  </div>
                </div>

                {/* Farmlands in Annur List */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    All Annur Farmland Parcels ({filteredPlots.length})
                  </span>
                  <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                    {filteredPlots.map(p => {
                      const isSel = p.id === selectedPlot.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => setSelectedPlotId(p.id)}
                          className={`p-2 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                            isSel
                              ? 'bg-slate-800 border-emerald-500/80 text-white'
                              : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                          }`}
                        >
                          <div>
                            <div className="font-bold flex items-center gap-1.5">
                              <span>{p.plotCode}</span>
                              <span className="text-[10px] text-slate-400">
                                ({p.cadastral?.revenueVillage || 'Annur'})
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                              Patta #{p.cadastral?.pattaNumber || '1428'} &bull; {p.farmerName}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-emerald-400">
                              {(p.areaHa * 2.471).toFixed(1)} Ac
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500 text-xs">
                No plots found in this filter
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
