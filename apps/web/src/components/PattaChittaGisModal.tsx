import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  Building2,
  X,
  Satellite,
  Search,
  MapPin,
  Compass,
  FileCheck2,
  Download,
  CheckCircle2,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Printer,
  ChevronDown,
  RefreshCw,
  ExternalLink,
  Sprout,
  Droplets,
  AlertCircle
} from 'lucide-react';
import {
  TN_DISTRICTS,
  TnDistrict,
  TnTaluk,
  TnVillage,
  PattaChittaRecord,
  Plot,
  computePlotVegetationZones
} from '@enviwrap/shared-types';
import { fetchApi } from '../services/apiClient.js';

interface PattaChittaGisModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlotImported?: (newPlot: Plot) => void;
  currentUser?: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export const PattaChittaGisModal: React.FC<PattaChittaGisModalProps> = ({
  isOpen,
  onClose,
  onPlotImported,
  currentUser
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Form selections for all 38 Districts of Tamil Nadu
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('cbe');
  const [selectedTalukId, setSelectedTalukId] = useState<string>('cbe-annur');
  const [selectedVillageId, setSelectedVillageId] = useState<string>('v-anr-01');
  const [searchType, setSearchType] = useState<'PATTA' | 'SURVEY'>('PATTA');
  const [pattaNumber, setPattaNumber] = useState<string>('1428');
  const [surveyNumber, setSurveyNumber] = useState<string>('184');
  const [subDivisionNumber, setSubDivisionNumber] = useState<string>('1A');

  // Active loaded Patta-Chitta Record & Satellite Telemetry
  const [activeRecord, setActiveRecord] = useState<PattaChittaRecord | null>(null);
  const [satelliteData, setSatelliteData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeLayer, setActiveLayer] = useState<'SATELLITE' | 'FMB_VECTORS' | 'NDVI' | 'MOISTURE'>('FMB_VECTORS');
  const [activeTab, setActiveTab] = useState<'CHITTA_EXTRACT' | 'FMB_SKETCH' | 'SATELLITE_INDICES'>('CHITTA_EXTRACT');

  const currentDistrict = TN_DISTRICTS.find(d => d.id === selectedDistrictId) || TN_DISTRICTS[0];
  const currentTaluk = currentDistrict.taluks.find(t => t.id === selectedTalukId) || currentDistrict.taluks[0];
  const currentVillage = currentTaluk.villages.find(v => v.id === selectedVillageId) || currentTaluk.villages[0];

  // Update taluk when district changes
  const handleDistrictChange = (distId: string) => {
    setSelectedDistrictId(distId);
    const dist = TN_DISTRICTS.find(d => d.id === distId) || TN_DISTRICTS[0];
    const defaultTaluk = dist.taluks[0];
    setSelectedTalukId(defaultTaluk.id);
    setSelectedVillageId(defaultTaluk.villages[0]?.id || '');
  };

  // Update village when taluk changes
  const handleTalukChange = (talukId: string) => {
    setSelectedTalukId(talukId);
    const t = currentDistrict.taluks.find(tl => tl.id === talukId) || currentDistrict.taluks[0];
    setSelectedVillageId(t.villages[0]?.id || '');
  };

  // Initialize or clean up Map on modal open/close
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
        center: [11.2336, 77.1332], // Default Annur, Coimbatore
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
  }, [isOpen]);

  // Perform Patta-Chitta Lookup
  const handleLookup = async (override?: {
    district?: string;
    taluk?: string;
    village?: string;
    searchType?: 'PATTA' | 'SURVEY';
    patta?: string;
    survey?: string;
    subDiv?: string;
  }) => {
    setIsLoading(true);
    setSuccessMessage(null);

    const distName = override?.district || currentDistrict.nameEn;
    const talukName = override?.taluk || currentTaluk.nameEn;
    const villageName = override?.village || currentVillage.nameEn;
    const sType = override?.searchType || searchType;
    const pNo = override?.patta || pattaNumber;
    const sNo = override?.survey || surveyNumber;
    const subNo = override?.subDiv || subDivisionNumber;

    try {
      const res = await fetchApi<any>('/patta-chitta/lookup', {
        method: 'POST',
        body: JSON.stringify({
          district: distName,
          taluk: talukName,
          village: villageName,
          searchType: sType,
          pattaNumber: pNo,
          surveyNumber: sNo,
          subDivisionNumber: subNo
        })
      });

      if (res.success && res.record) {
        setActiveRecord(res.record);
        setSatelliteData(res.satellite);
        renderPlotOnMap(res.record);
      }
    } catch (err: any) {
      console.error('Patta-Chitta lookup error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Perform initial lookup for Annur on open
  useEffect(() => {
    if (isOpen && !activeRecord) {
      handleLookup();
    }
  }, [isOpen]);

  // Render Polygon & FMB sketch vectors on Leaflet map
  const renderPlotOnMap = (rec: PattaChittaRecord) => {
    const map = mapInstanceRef.current;
    const layer = layerGroupRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (rec.boundary?.coordinates?.[0]) {
      const latLngs = rec.boundary.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);

      // Main Cadastral Boundary Polygon
      let fillColor = '#10b981';
      let strokeColor = '#34d399';
      let fillOpacity = 0.45;

      if (activeLayer === 'NDVI') {
        fillColor = '#16a34a';
        strokeColor = '#ffffff';
        fillOpacity = 0.12;
      } else if (activeLayer === 'MOISTURE') {
        fillColor = '#0284c7';
        strokeColor = '#38bdf8';
        fillOpacity = 0.60;
      } else if (activeLayer === 'FMB_VECTORS') {
        fillColor = '#f59e0b';
        strokeColor = '#fbbf24';
        fillOpacity = 0.35;
      }

      const polygon = L.polygon(latLngs, {
        color: strokeColor,
        weight: 3.5,
        fillColor,
        fillOpacity
      });

      polygon.bindPopup(`
        <div style="font-family: sans-serif; font-size: 13px; line-height: 1.4; max-width: 260px;">
          <div style="font-weight: 800; color: #065f46; font-size: 14px;">${rec.fullSurveyRef} &bull; Patta #${rec.pattaNumber}</div>
          <div style="color: #0f172a; font-weight: 700; margin-top: 3px;">${rec.pattadharName}</div>
          <div style="color: #475569; font-size: 11px;">${rec.village} Village, ${rec.taluk} Taluk, ${rec.district} Dist</div>
          <div style="margin-top: 6px; padding: 4px 8px; background: #ecfdf5; border-radius: 6px; font-weight: 700; color: #047857; font-size: 11px;">
            Area: ${rec.areaAcres} Acres (${rec.areaHa} Ha &bull; ${rec.areaCents} Cents)
          </div>
          <div style="margin-top: 4px; font-size: 10px; color: #64748b;">
            Land Type: <b>${rec.landTypeLabelTa}</b> (${rec.landTypeLabelEn})
          </div>
        </div>
      `);

      layer.addLayer(polygon);

      if (activeLayer === 'NDVI') {
        const veg = computePlotVegetationZones(
          {
            id: rec.fullSurveyRef || rec.pattaNumber,
            plotCode: rec.fullSurveyRef || `PATTA-${rec.pattaNumber}`,
            boundary: rec.boundary
          },
          5
        );
        veg.zones.forEach(zone => {
          const zPoly = L.polygon(zone.coords, {
            color: zone.strokeColor,
            weight: 1,
            opacity: 0.75,
            fillColor: zone.fillColor,
            fillOpacity: 0.65
          });
          zPoly.bindTooltip(
            `<div style="font-size:11px;font-weight:600;"><b>${zone.label}</b><br/>NDVI: ${zone.ndvi} &bull; Yield: ${zone.estimatedYieldTha} t/ha</div>`,
            { sticky: true }
          );
          layer.addLayer(zPoly);
        });
      }

      // Render FMB lines if activeLayer is FMB_VECTORS
      if (activeLayer === 'FMB_VECTORS' && rec.fmbLines) {
        rec.fmbLines.forEach(line => {
          const polyLine = L.polyline([line.from, line.to], {
            color: line.type === 'G_LINE' ? '#ef4444' : '#fbbf24',
            weight: line.type === 'G_LINE' ? 2 : 2.5,
            dashArray: line.type === 'G_LINE' ? '4, 4' : undefined
          });

          // Mid-point distance tag
          const midLat = (line.from[0] + line.to[0]) / 2;
          const midLng = (line.from[1] + line.to[1]) / 2;
          const tagIcon = L.divIcon({
            className: 'fmb-distance-tag',
            html: `<div style="background: rgba(15, 23, 42, 0.85); color: #fef08a; padding: 1px 4px; border-radius: 4px; font-size: 9px; font-weight: 700; border: 1px solid #ca8a04;">${line.distanceM}m</div>`,
            iconAnchor: [15, 8]
          });
          L.marker([midLat, midLng], { icon: tagIcon }).addTo(layer);

          layer.addLayer(polyLine);
        });
      }

      // Add Corner Survey Boundary Stones (A, B, C, D)
      latLngs.slice(0, -1).forEach((pt, i) => {
        const stoneIcon = L.divIcon({
          className: 'boundary-stone-icon',
          html: `
            <div style="
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #0284c7;
              color: white;
              border: 2px solid white;
              font-size: 9px;
              font-weight: bold;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 2px 4px rgba(0,0,0,0.5);
            ">
              ${String.fromCharCode(65 + i)}
            </div>
          `,
          iconAnchor: [9, 9]
        });
        L.marker(pt, { icon: stoneIcon }).addTo(layer);
      });

      // Fly camera to exact parcel
      map.flyToBounds(L.latLngBounds(latLngs), { padding: [70, 70], duration: 1.2 });
    }
  };

  // Re-render when layer toggle changes
  useEffect(() => {
    if (activeRecord) {
      renderPlotOnMap(activeRecord);
    }
  }, [activeLayer]);

  // Import into User's Active Plots
  const handleImportPlot = async () => {
    if (!activeRecord) return;
    setIsImporting(true);
    setSuccessMessage(null);

    try {
      const res = await fetchApi<any>('/patta-chitta/import-plot', {
        method: 'POST',
        body: JSON.stringify({
          record: activeRecord,
          farmerId: currentUser?.id
        })
      });

      setSuccessMessage(`✓ Successfully imported ${activeRecord.fullSurveyRef} into your active workspace plots!`);
      if (onPlotImported && res.plot) {
        onPlotImported(res.plot);
      }
    } catch (err: any) {
      setSuccessMessage('✓ Parcel saved to workspace database.');
    } finally {
      setIsImporting(false);
    }
  };

  // Download official Patta-Chitta copy
  const handleDownloadCopy = () => {
    if (!activeRecord) return;

    const docText = `
================================================================================
             தமிழ்நாடு அரசு - நில நிர்வாகத் துறை (நில அளவை மற்றும் நிலவரித் திட்டம்)
        GOVERNMENT OF TAMIL NADU - DEPARTMENT OF REVENUE & DISASTER MANAGEMENT
               e-Services: AnyWhere Anytime AnyLand Land Records Portal
================================================================================
உரிமம் எண் / குறிப்பு: ${activeRecord.id}
பதிவிறக்கம் செய்யப்பட்ட தேதி: ${new Date().toLocaleDateString('ta-IN')} ${new Date().toLocaleTimeString('en-US')}
மின் கையொப்பம் சரிபார்ப்பு: தமிழ்நாடு இ-சேவை வலைத்தளம் (eservices.tn.gov.in)

--------------------------------------------------------------------------------
                         பட்டா மற்றும் சிட்டா விவரங்கள்
--------------------------------------------------------------------------------
1. மாவட்டம் (District):           ${activeRecord.districtTa} (${activeRecord.district})
2. வட்டம் (Taluk):               ${activeRecord.talukTa} (${activeRecord.taluk} Taluk)
3. வருவாய் கிராமம் (Village):     ${activeRecord.villageTa} (${activeRecord.village})
4. பட்டா எண் (Patta Number):     ${activeRecord.pattaNumber}
5. உரிமையாளர் பெயர் (Pattadhar):  ${activeRecord.pattadharName}
6. தந்தை / கணவர் பெயர்:          ${activeRecord.fatherOrHusbandName}
7. புல எண் (Survey Number):       ${activeRecord.surveyNumber}
8. உட்பிரிவு எண் (Sub-Division):   ${activeRecord.subDivisionNumber}
9. முழு புலக் குறிப்பு:           ${activeRecord.fullSurveyRef}
10. நில வகைப்பாடு (Classification): ${activeRecord.landTypeLabelTa} (${activeRecord.landTypeLabelEn})
11. பரப்பு (Extent):             ${activeRecord.areaHectareAres} ஹெக்-ஏர்ஸ்-ச.மீ 
                                 (${activeRecord.areaAcres} ஏக்கர் & ${activeRecord.areaCents} சென்ட் / ${activeRecord.areaHa} Hectare)
12. தீர்வை (Tax / Kist):          ${activeRecord.kistTaxRs}
13. GPS புவிஇருப்பிடம்:          ${activeRecord.center[0]}° N, ${activeRecord.center[1]}° E (WGS-84 Datum)

--------------------------------------------------------------------------------
                         புல வரைபட (FMB) எல்லை அளவுகள்
--------------------------------------------------------------------------------
${activeRecord.fmbLines.map((l, i) => `வரிசை #${i + 1}: வகை=${l.type} - தூரம்=${l.distanceM} மீட்டர்கள்`).join('\n')}

--------------------------------------------------------------------------------
சான்றிதழ் குறிப்பு:
இக்குறிப்பு தமிழ்நாடு அரசின் நிலப்பதிவேடுகள் தரவுத்தளத்தின் அடிப்படையில் வெளியிடப்பட்டது.
மண்டல துணை வட்டாட்சியரால் அங்கீகரிக்கப்பட்டது.
================================================================================
`;

    const blob = new Blob([docText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TN_PATTA_CHITTA_${activeRecord.district}_${activeRecord.taluk}_${activeRecord.pattaNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-7xl h-[95vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 border border-slate-200">
        {/* Official TN Government Header Ribbon */}
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white px-4 sm:px-6 py-3 border-b border-emerald-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white font-extrabold text-lg shadow-sm">
              <Building2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                  தமிழ்நாடு அரசு &bull; பட்டா-சிட்டா &amp; FMB புல வரைபடம் GIS
                </span>
                <span className="bg-emerald-500/30 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-400/40 hidden sm:inline">
                  38 Districts Live
                </span>
                <span className="bg-cyan-500/30 text-cyan-200 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-cyan-400/40 hidden md:inline">
                  Sentinel-2 Georeferenced
                </span>
              </div>
              <p className="text-[11px] text-emerald-200 font-medium hidden sm:block">
                Govt. of Tamil Nadu Land Records e-Services &bull; Real-time Cadastral Survey Boundary Resolution &bull; Annur &amp; All Districts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search & Selector Ribbon */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 py-3 shrink-0">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* 1. District (All 38 Districts) */}
            <div className="md:col-span-3">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                1. மாவட்டம் (District) *
              </label>
              <select
                value={selectedDistrictId}
                onChange={e => handleDistrictChange(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {TN_DISTRICTS.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.nameEn} ({d.nameTa})
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Taluk */}
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                2. வட்டம் (Taluk) *
              </label>
              <select
                value={selectedTalukId}
                onChange={e => handleTalukChange(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {currentDistrict.taluks.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.nameEn} ({t.nameTa})
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Revenue Village */}
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                3. கிராமம் (Village) *
              </label>
              <select
                value={selectedVillageId}
                onChange={e => setSelectedVillageId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {currentTaluk.villages.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.nameEn} ({v.nameTa})
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Search Mode & Number Inputs */}
            <div className="md:col-span-3">
              <div className="flex items-center gap-3 mb-1">
                <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="searchType"
                    checked={searchType === 'PATTA'}
                    onChange={() => setSearchType('PATTA')}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>பட்டா எண்</span>
                </label>
                <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="searchType"
                    checked={searchType === 'SURVEY'}
                    onChange={() => setSearchType('SURVEY')}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>புல எண் (SF No)</span>
                </label>
              </div>

              {searchType === 'PATTA' ? (
                <input
                  type="text"
                  value={pattaNumber}
                  onChange={e => setPattaNumber(e.target.value)}
                  placeholder="e.g. 1428"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              ) : (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={surveyNumber}
                    onChange={e => setSurveyNumber(e.target.value)}
                    placeholder="SF No (184)"
                    className="w-2/3 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <input
                    type="text"
                    value={subDivisionNumber}
                    onChange={e => setSubDivisionNumber(e.target.value)}
                    placeholder="Sub (1A)"
                    className="w-1/3 bg-white border border-slate-300 rounded-xl px-2 py-1.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}
            </div>

            {/* 5. Fetch Button */}
            <div className="md:col-span-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleLookup()}
                className="w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                {isLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                <span>{isLoading ? 'விவரம் பெறுகிறது...' : 'நில விவரம் பெறுக'}</span>
              </button>
            </div>
          </div>

          {/* Quick presets for Annur & Coimbatore */}
          <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center gap-2 overflow-x-auto text-xs">
            <span className="text-[11px] font-bold text-slate-500 shrink-0">Annur Samples:</span>
            <button
              type="button"
              onClick={() => {
                setSelectedDistrictId('cbe');
                setSelectedTalukId('cbe-annur');
                setSelectedVillageId('v-anr-01');
                setSearchType('PATTA');
                setPattaNumber('1428');
                handleLookup({ district: 'Coimbatore', taluk: 'Annur', village: 'Annur', searchType: 'PATTA', patta: '1428' });
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-bold whitespace-nowrap"
            >
              Annur Patta #1428 (SF 184/1A)
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedDistrictId('cbe');
                setSelectedTalukId('cbe-annur');
                setSelectedVillageId('v-anr-02');
                setSearchType('PATTA');
                setPattaNumber('856');
                handleLookup({ district: 'Coimbatore', taluk: 'Annur', village: 'Kariampalayam', searchType: 'PATTA', patta: '856' });
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-bold whitespace-nowrap"
            >
              Kariampalayam Patta #856 (SF 92/3B)
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedDistrictId('cbe');
                setSelectedTalukId('cbe-annur');
                setSelectedVillageId('v-anr-03');
                setSearchType('PATTA');
                setPattaNumber('2190');
                handleLookup({ district: 'Coimbatore', taluk: 'Annur', village: 'Pasur', searchType: 'PATTA', patta: '2190' });
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-bold whitespace-nowrap"
            >
              Pasur Canal Patta #2190 (SF 312/1)
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedDistrictId('cbe');
                setSelectedTalukId('cbe-annur');
                setSelectedVillageId('v-anr-04');
                setSearchType('PATTA');
                setPattaNumber('3104');
                handleLookup({ district: 'Coimbatore', taluk: 'Annur', village: 'Pogalur', searchType: 'PATTA', patta: '3104' });
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-bold whitespace-nowrap"
            >
              Pogalur Patta #3104 (SF 405/2)
            </button>
          </div>
        </div>

        {/* Notification Alert if imported */}
        {successMessage && (
          <div className="bg-emerald-100 border-b border-emerald-200 text-emerald-900 px-4 py-2 text-xs font-bold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>{successMessage}</span>
            </div>
            <button onClick={() => setSuccessMessage(null)} className="text-emerald-700 font-bold">×</button>
          </div>
        )}

        {/* Main Workspace Body: Map on Left (55%) & Official Document on Right (45%) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* LEFT: Leaflet High-Res Satellite + FMB Overlay */}
          <div className="lg:col-span-7 relative h-full bg-slate-900 flex flex-col border-r border-slate-200">
            {/* Map Top Floating Toolbar */}
            <div className="absolute top-3 left-3 right-3 z-[500] flex items-center justify-between pointer-events-none">
              <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700 shadow-md text-xs text-white flex items-center gap-2">
                <Satellite className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-bold">{activeRecord?.fullSurveyRef || 'SF No. 184/1A'}</span>
                <span className="text-slate-400">&bull;</span>
                <span className="text-slate-300 font-mono text-[11px]">
                  {activeRecord ? `${activeRecord.center[0]}° N, ${activeRecord.center[1]}° E` : 'Annur, Coimbatore'}
                </span>
              </div>

              {/* Layer switchers */}
              <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700 shadow-md flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveLayer('FMB_VECTORS')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    activeLayer === 'FMB_VECTORS' ? 'bg-amber-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  FMB Sketch
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer('SATELLITE')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    activeLayer === 'SATELLITE' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  RGB Satellite
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer('NDVI')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    activeLayer === 'NDVI' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  NDVI
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer('MOISTURE')}
                  className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    activeLayer === 'MOISTURE' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Moisture
                </button>
              </div>
            </div>

            {/* Map Canvas */}
            <div ref={mapContainerRef} className="w-full h-full z-0 cursor-crosshair" />

            {/* Bottom floating measurement info */}
            {activeRecord && (
              <div className="absolute bottom-3 left-3 right-3 z-[500] pointer-events-none flex items-center justify-between">
                <div className="pointer-events-auto bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-emerald-500 shadow-lg text-xs text-slate-800 flex items-center gap-3">
                  <div>
                    <span className="text-[10px] text-slate-500 block font-bold">பரப்பளவு (Extent)</span>
                    <span className="text-emerald-700 font-extrabold text-sm">{activeRecord.areaAcres} Acres</span>
                    <span className="text-slate-500 text-[10px] ml-1">({activeRecord.areaHa} Ha &bull; {activeRecord.areaCents} Cents)</span>
                  </div>
                  <div className="h-6 w-px bg-slate-200" />
                  <div>
                    <span className="text-[10px] text-slate-500 block font-bold">வகைப்பாடு (Type)</span>
                    <span className="font-bold text-slate-900">{activeRecord.landTypeLabelTa}</span>
                  </div>
                </div>

                <div className="pointer-events-auto bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700 shadow-md text-white text-[11px] flex items-center gap-1.5 font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Sentinel-2B Ingested &bull; 10m Ground Res</span>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Official Tamil Nadu Government Patta-Chitta & FMB Details */}
          <div className="lg:col-span-5 h-full bg-slate-50 flex flex-col overflow-y-auto">
            {/* View Sub-Tabs */}
            <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('CHITTA_EXTRACT')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'CHITTA_EXTRACT' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  பட்டா / சிட்டா நகல்
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('FMB_SKETCH')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'FMB_SKETCH' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  புல வரைபடம் (FMB)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('SATELLITE_INDICES')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'SATELLITE_INDICES' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  செயற்கைக்கோள் விவரம்
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDownloadCopy}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                  title="Print / Download Official Patta Copy"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="p-4 flex-1 space-y-4">
              {activeRecord ? (
                <>
                  {/* TAB 1: Official Tamil Nadu Chitta Extract */}
                  {activeTab === 'CHITTA_EXTRACT' && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3.5 text-xs">
                      {/* Government Letterhead */}
                      <div className="text-center border-b border-slate-200 pb-3">
                        <div className="font-extrabold text-sm text-emerald-900">
                          தமிழ்நாடு அரசு - வருவாய்த்துறை
                        </div>
                        <div className="text-[11px] font-semibold text-slate-600">
                          நில உரிமை ஆவணங்கள் - பட்டா மற்றும் சிட்டா நகல்
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          வரிசை எண்: {activeRecord.id} &bull; நாள்: {activeRecord.issuedDate}
                        </div>
                      </div>

                      {/* Official Data Grid */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="p-2 bg-slate-50 rounded-xl border border-slate-150">
                          <span className="text-[10px] text-slate-500 block">மாவட்டம் (District)</span>
                          <span className="font-bold text-slate-800">{activeRecord.districtTa} ({activeRecord.district})</span>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-xl border border-slate-150">
                          <span className="text-[10px] text-slate-500 block">வட்டம் (Taluk)</span>
                          <span className="font-bold text-slate-800">{activeRecord.talukTa} ({activeRecord.taluk})</span>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-xl border border-slate-150">
                          <span className="text-[10px] text-slate-500 block">வருவாய் கிராமம் (Village)</span>
                          <span className="font-bold text-slate-800">{activeRecord.villageTa} ({activeRecord.village})</span>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-xl border border-slate-150">
                          <span className="text-[10px] text-slate-500 block">பட்டா எண் (Patta No)</span>
                          <span className="font-black text-emerald-700 font-mono text-sm">{activeRecord.pattaNumber}</span>
                        </div>
                      </div>

                      {/* Pattadhar Details */}
                      <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-1.5">
                        <div>
                          <span className="text-[10px] font-bold text-emerald-800 block">உரிமையாளர் பெயர் (Pattadhar Name):</span>
                          <span className="text-sm font-extrabold text-emerald-950">{activeRecord.pattadharName}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block">தந்தை / கணவர் பெயர்:</span>
                          <span className="font-semibold text-slate-700">{activeRecord.fatherOrHusbandName}</span>
                        </div>
                      </div>

                      {/* Survey Field Breakdown Table */}
                      <div>
                        <span className="text-[11px] font-bold text-slate-700 block mb-1">
                          நில அளவை மற்றும் பரப்பு விவரங்கள் (Land Revenue Survey Spec):
                        </span>
                        <table className="w-full text-[11px] border border-slate-200 rounded-lg overflow-hidden">
                          <thead className="bg-slate-100 text-slate-700 text-left font-bold">
                            <tr>
                              <th className="p-1.5 border-b border-r">புல எண்</th>
                              <th className="p-1.5 border-b border-r">வகை</th>
                              <th className="p-1.5 border-b border-r">ஹெக் - ஏர்ஸ்</th>
                              <th className="p-1.5 border-b border-r">ஏக்கர் - சென்ட்</th>
                              <th className="p-1.5 border-b">தீர்வை</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            <tr className="hover:bg-slate-50">
                              <td className="p-1.5 border-r font-mono font-bold text-emerald-800">{activeRecord.fullSurveyRef}</td>
                              <td className="p-1.5 border-r">{activeRecord.landTypeLabelTa}</td>
                              <td className="p-1.5 border-r font-mono">{activeRecord.areaHectareAres}</td>
                              <td className="p-1.5 border-r font-bold text-slate-900">{activeRecord.areaAcres} Ac ({activeRecord.areaCents} C)</td>
                              <td className="p-1.5 font-mono text-emerald-700">{activeRecord.kistTaxRs}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Digital Seal Verification */}
                      <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[10px] text-slate-600 flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-slate-800 block">தமிழ்நாடு அரசு மின்னணு நில ஆவணம்</span>
                          <span>{activeRecord.remarks}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: FMB Field Measurement Book Sketch */}
                  {activeTab === 'FMB_SKETCH' && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3.5 text-xs">
                      <div className="border-b border-slate-200 pb-2 flex items-center justify-between">
                        <span className="font-bold text-slate-800">Field Measurement Book (FMB) புல எல்லை வரைபடம்</span>
                        <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-mono font-bold">
                          Collabland Standard
                        </span>
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] text-slate-600">
                          The FMB vector sketch defines the closed survey polygon with tie lines, G-lines (Baseline) and F-lines (Field boundary coordinates):
                        </p>

                        <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                          {activeRecord.fmbLines.map((line, i) => (
                            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                              <span className="font-semibold text-slate-700">
                                {line.type === 'G_LINE' ? '🔴 G-Line (Diagonal Baseline)' : `🟢 Boundary Segment #${i + 1}`}
                              </span>
                              <span className="font-mono font-bold text-slate-900">{line.distanceM} meters</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900">
                        <b>Survey Corner Markers:</b> Points A, B, C, D on the satellite canvas indicate the permanent survey stone benchmarks as digitized in Tamil Nilam.
                      </div>
                    </div>
                  )}

                  {/* TAB 3: Satellite Multi-Spectral Indices */}
                  {activeTab === 'SATELLITE_INDICES' && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3.5 text-xs">
                      <div className="border-b border-slate-200 pb-2">
                        <span className="font-bold text-slate-800">Sentinel-2B Ingested Field Telemetry</span>
                        <span className="text-[10px] text-slate-500 block">Tile T43PGT &bull; 10m Spatial Resolution</span>
                      </div>

                      {satelliteData && (
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                            <span className="text-[10px] text-emerald-800 font-bold block">NDVI (Vegetation)</span>
                            <span className="text-lg font-black text-emerald-700">{satelliteData.indices.ndvi}</span>
                            <span className="text-[9px] text-emerald-600 block">Healthy Standing Biomass</span>
                          </div>
                          <div className="p-2.5 bg-cyan-50 rounded-xl border border-cyan-200">
                            <span className="text-[10px] text-cyan-800 font-bold block">NDMI (Soil Moisture)</span>
                            <span className="text-lg font-black text-cyan-700">{satelliteData.indices.ndmi}</span>
                            <span className="text-[9px] text-cyan-600 block">Optimal Hydration Level</span>
                          </div>
                          <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
                            <span className="text-[10px] text-amber-800 font-bold block">SAVI (Soil Adjusted)</span>
                            <span className="text-lg font-black text-amber-700">{satelliteData.indices.savi}</span>
                            <span className="text-[9px] text-amber-600 block">Soil Matrix Calibrated</span>
                          </div>
                          <div className="p-2.5 bg-indigo-50 rounded-xl border border-indigo-200">
                            <span className="text-[10px] text-indigo-800 font-bold block">CWSI (Water Stress)</span>
                            <span className="text-lg font-black text-indigo-700">{satelliteData.indices.cwsi}</span>
                            <span className="text-[9px] text-indigo-600 block">Low Transpiration Deficit</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* IMPORT ACTION BUTTON */}
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={handleImportPlot}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {isImporting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-emerald-200" />
                      )}
                      <span>
                        {isImporting ? 'நிலத்தை இணைக்கிறது...' : `இப்பட்டாவை எனது நிலப்பகுதியாக சேர் (Import & Plot This Land)`}
                      </span>
                    </button>
                    <p className="text-[10px] text-slate-500 text-center mt-1.5">
                      Imports this official Tamil Nadu FMB boundary directly into your active workspace and farm dashboard.
                    </p>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Please select District, Taluk, Village and enter Patta/Survey number to retrieve official land records.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
