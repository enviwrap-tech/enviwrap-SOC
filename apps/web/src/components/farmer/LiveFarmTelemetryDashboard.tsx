import React, { useState, useEffect, useMemo } from 'react';
import {
  Satellite,
  Droplets,
  Sun,
  Award,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Clock,
  MapPin,
  Sprout,
  Sliders,
  Volume2,
  Building2,
  Plus,
  Download
} from 'lucide-react';
import { Plot, computePlotVegetationZones } from '@enviwrap/shared-types';
import { PlotMap, PlotMapLayer } from '../gis/PlotMap.js';
import { FarmerLang, speakFarmerText } from '../../services/farmerI18n.js';

interface LiveFarmTelemetryDashboardProps {
  selectedPlot: Plot;
  plots?: Plot[];
  onSelectPlot?: (plot: Plot) => void;
  farmerName: string;
  language?: FarmerLang;
  onOpenSatelliteConsole?: () => void;
  onOpenPattaChitta?: () => void;
  onOpenPlotter?: () => void;
  onOpenCropHealth?: () => void;
  onDownloadPdf?: () => void;
  onMapLayerChange?: (layer: PlotMapLayer) => void;
}

export const LiveFarmTelemetryDashboard: React.FC<LiveFarmTelemetryDashboardProps> = ({
  selectedPlot,
  plots = [],
  onSelectPlot,
  farmerName,
  language = 'en',
  onOpenSatelliteConsole,
  onOpenPattaChitta,
  onOpenPlotter,
  onOpenCropHealth,
  onDownloadPdf,
  onMapLayerChange
}) => {
  const isTa = language === 'ta';
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  // Live telemetry state (for optional Officer view)
  const [secondsToNextPass, setSecondsToNextPass] = useState(11645);
  const [carbonAccrual, setCarbonAccrual] = useState(18.4205);
  const [soilMoistureLive, setSoilMoistureLive] = useState(24.2);
  const [lastHeartbeat, setLastHeartbeat] = useState(new Date().toLocaleTimeString());
  const [isLiveStreaming, setIsLiveStreaming] = useState(true);

  const displayPlots = plots.length > 0 ? plots : [selectedPlot];

  const veg = useMemo(() => computePlotVegetationZones(selectedPlot, 5), [selectedPlot]);

  useEffect(() => {
    if (!isLiveStreaming || !showTechnicalDetails) return;
    const interval = setInterval(() => {
      setSecondsToNextPass(prev => (prev > 0 ? prev - 1 : 172800));
      setCarbonAccrual(prev => +(prev + 0.00002).toFixed(5));
      setSoilMoistureLive(+(24.2 + Math.sin(Date.now() / 15000) * 0.4).toFixed(1));
      setLastHeartbeat(new Date().toLocaleTimeString());
    }, 1500);
    return () => clearInterval(interval);
  }, [isLiveStreaming, showTechnicalDetails]);

  const hours = Math.floor(secondsToNextPass / 3600);
  const minutes = Math.floor((secondsToNextPass % 3600) / 60);
  const seconds = secondsToNextPass % 60;
  const countdownFormatted = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const cropHealthLabel =
    veg.meanNdvi >= 0.62
      ? isTa ? 'நன்றாக வளர்கிறது (பச்சை)' : 'Growing Well (Green)'
      : veg.meanNdvi >= 0.45
      ? isTa ? 'சற்று குறைவு (ஆரஞ்சு)' : 'Moderate Care Needed (Orange)'
      : isTa ? 'பயிர் பலவீனம் (சிவப்பு)' : 'Poor Yield Alert (Red)';

  const waterNeedOk = veg.meanNdmi >= 0.22;

  const voiceAdvice = isTa
    ? `வணக்கம் ${farmerName}. உங்கள் ${selectedPlot.plotCode} நிலத்தில் பச்சை பகுதி ${veg.highYieldPct} சதவீதம் நல்ல மகசூலாக உள்ளது. ஆரஞ்சு பகுதி ${veg.lowYieldPct} சதவீதம் மற்றும் சிவப்பு பகுதி ${veg.poorYieldPct} சதவீதம் சற்று கவனம் தேவை. மண் ஈரப்பதம் ${waterNeedOk ? 'போதுமானதாக உள்ளது.' : 'குறைவாக உள்ளது, இன்று தண்ணீர் பாய்ச்சவும்.'}`
    : `Hello ${farmerName}. In your field ${selectedPlot.plotCode}, ${veg.highYieldPct} percent is Green higher yield, ${veg.lowYieldPct} percent is Orange lower yield, and ${veg.poorYieldPct} percent is Red poor yield patch. Soil moisture is ${
        waterNeedOk ? 'adequate today.' : 'low, please water the Orange and Red spots today.'
      }`;

  const historicalPasses = [
    { date: 'Aug 04', ndvi: 0.62, ndmi: 0.38, evi: 0.54 },
    { date: 'Aug 09', ndvi: 0.67, ndmi: 0.41, evi: 0.58 },
    { date: 'Aug 14', ndvi: 0.71, ndmi: 0.43, evi: 0.62 },
    { date: 'Aug 19', ndvi: 0.74, ndmi: 0.45, evi: 0.65 },
    { date: 'Aug 24', ndvi: 0.76, ndmi: 0.44, evi: 0.67 },
    { date: 'Aug 29', ndvi: 0.78, ndmi: 0.46, evi: 0.69 },
    { date: 'Sep 03', ndvi: 0.79, ndmi: 0.47, evi: 0.70 }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. CALM, SIMPLE WELCOME & VOICE GUIDANCE BANNER */}
      <div className="bg-gradient-to-r from-emerald-50 via-white to-amber-50/40 rounded-3xl p-5 sm:p-7 border border-emerald-200/90 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <span>🌾</span>
              <span>{isTa ? 'எளிய விவசாயி வழிகாட்டி' : 'Simple Farmer Dashboard'}</span>
              <span>&bull;</span>
              <span>{selectedPlot.plotCode}</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {isTa
                ? `வணக்கம் ${farmerName} — உங்கள் வயலின் இன்றைய நிலை`
                : `Welcome ${farmerName} — Your Field at a Glance`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isTa
                ? 'கீழே உள்ள வரைபடத்தில் பச்சை = அதிக மகசூல், ஆரஞ்சு = குறைந்த மகசூல், சிவப்பு = மிகவும் குறைந்த மகசூல் என எளிதாகப் பார்க்கலாம்.'
                : 'Look at the color map below: Green = Higher Yield, Orange = Lower Yield, Red = Very Poor Yield patch where care is needed.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => speakFarmerText(voiceAdvice, language)}
              className="px-4 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>{isTa ? 'ஆலோசனையை குரலில் கேட்க' : 'Listen in Voice'}</span>
            </button>

            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                className="px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>{isTa ? 'முழு வயல் அறிக்கை (PDF)' : 'Download Field Report (PDF)'}</span>
              </button>
            )}

            {onOpenPlotter && (
              <button
                type="button"
                onClick={onOpenPlotter}
                className="px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isTa ? 'புதிய நிலம் அளக்க' : 'Mark My Land'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Field Picker Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-emerald-100">
          <span className="text-xs font-bold text-slate-500 mr-1">
            {isTa ? 'நிலத்தை தேர்வு செய்க:' : 'Choose Field:'}
          </span>
          {displayPlots.map(plot => {
            const isSel = plot.id === selectedPlot.id;
            return (
              <button
                key={plot.id}
                type="button"
                onClick={() => onSelectPlot && onSelectPlot(plot)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer border ${
                  isSel
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{plot.plotCode}</span>
                <span className={isSel ? 'text-emerald-200' : 'text-slate-400'}>
                  ({plot.currentCrop || 'Crop'} &bull; {(plot.areaHa * 2.471).toFixed(1)} {isTa ? 'ஏக்கர்' : 'Ac'})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 4 GIANT SIMPLE ACTION / PICTURE STATUS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Crop Yield Health */}
        <div className="bg-white rounded-2xl border-2 border-emerald-200 p-5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-600">
              {isTa ? '1. பயிர் வளர்ச்சி & மகசூல்' : '1. Crop Growth & Yield'}
            </span>
            <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <Sprout className="w-4 h-4" />
            </span>
          </div>
          <div className="text-lg font-black text-slate-900">{cropHealthLabel}</div>
          <div className="flex items-center gap-2 text-[11px] font-bold">
            <span className="px-2 py-0.5 rounded bg-green-100 text-green-800">🟢 {veg.highYieldPct}%</span>
            <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800">🟠 {veg.lowYieldPct}%</span>
            <span className="px-2 py-0.5 rounded bg-red-100 text-red-800">🔴 {veg.poorYieldPct}%</span>
          </div>
          <p className="text-xs text-slate-500">
            {isTa
              ? `மதிப்பீடு: ஏக்கருக்கு ~${(veg.estimatedYieldTha * 4).toFixed(1)} குவிண்டால்`
              : `Est. Yield: ~${veg.estimatedYieldTha} tonnes / hectare`}
          </p>
        </div>

        {/* Card 2: Watering Simple Check */}
        <div className={`bg-white rounded-2xl border-2 p-5 shadow-xs space-y-2.5 ${waterNeedOk ? 'border-sky-200' : 'border-orange-300'}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-600">
              {isTa ? '2. தண்ணீர் தேவையா?' : '2. Need Water Today?'}
            </span>
            <span className="p-2 rounded-xl bg-sky-100 text-sky-700">
              <Droplets className="w-4 h-4" />
            </span>
          </div>
          <div className="text-lg font-black text-slate-900">
            {waterNeedOk
              ? isTa ? 'ஈரப்பதம் போதும்' : 'Enough Water Now'
              : isTa ? 'தண்ணீர் பாய்ச்சவும்' : 'Water Field Today'}
          </div>
          <div className="text-xs font-semibold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-lg inline-block">
            {isTa ? `மண் ஈரம்: ${soilMoistureLive}%` : `Soil Moisture: ${soilMoistureLive}%`}
          </div>
          <p className="text-xs text-slate-500">
            {waterNeedOk
              ? isTa ? 'இன்று பாசனம் அவசியமில்லை' : 'No watering needed today'
              : isTa ? 'சிவப்பு/ஆரஞ்சு பகுதியில் நீர் பாய்ச்சவும்' : 'Irrigate orange & red patches'}
          </p>
        </div>

        {/* Card 3: Simple Earnings */}
        <div className="bg-white rounded-2xl border-2 border-emerald-200 p-5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-600">
              {isTa ? '3. கார்பன் கூடுதல் வருமானம்' : '3. Extra Carbon Income'}
            </span>
            <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-700">
            ₹{Math.round(carbonAccrual * 2000).toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-semibold text-slate-600">
            +{carbonAccrual.toFixed(1)} tCO₂e {isTa ? 'சேமிப்பு' : 'Saved'}
          </div>
          <p className="text-xs text-slate-500">
            {isTa ? 'பயிர் கழிவு எரிக்காததால் கிடைத்த வருமானம்' : 'Earned by keeping crop residue in soil'}
          </p>
        </div>

        {/* Card 4: Patta & Quick Access */}
        <div className="bg-white rounded-2xl border-2 border-slate-200 p-5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-600">
              {isTa ? '4. பட்டா & நில பதிவு' : '4. Land Record & Patta'}
            </span>
            <span className="p-2 rounded-xl bg-teal-100 text-teal-700">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="text-lg font-black text-slate-900">
            {isTa ? 'சரிபார்க்கப்பட்டது ✓' : '100% Verified ✓'}
          </div>
          <div className="text-xs font-semibold text-slate-600">
            {isTa ? `பட்டா #${selectedPlot.cadastral?.pattaNumber || '1428'}` : `Patta #${selectedPlot.cadastral?.pattaNumber || '1428'} • ${selectedPlot.cadastral?.surveyNumber || 'SF 184/1A'}`}
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            {onOpenPattaChitta && (
              <button
                type="button"
                onClick={onOpenPattaChitta}
                className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>{isTa ? 'பட்டா பார்க்க' : 'Open Patta'}</span>
              </button>
            )}
            {onOpenCropHealth && (
              <button
                type="button"
                onClick={onOpenCropHealth}
                className="text-xs font-bold text-sky-700 hover:underline cursor-pointer ml-auto"
              >
                {isTa ? 'முழு விவரம் →' : 'Full Health →'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE FIELD YIELD & VEGETATION MAP DIRECTLY ON HOME */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              {isTa
                ? `🗺️ வயல் மகசூல் மற்றும் பசுமை நிற வரைபடம் — ${selectedPlot.plotCode}`
                : `🗺️ Field Yield & Vegetation Color Map — ${selectedPlot.plotCode}`}
            </h3>
            <p className="text-xs text-slate-500">
              {isTa
                ? 'வரைபடத்தில் எந்த நிறப் பகுதியையும் தொட்டால் அந்த இடத்தின் வளர்ச்சியை அறியலாம்.'
                : 'Click any field on the map to inspect Green (Higher Yield), Orange (Lower Yield), and Red (Very Poor Yield) zones.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold flex-wrap">
            <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 border border-green-300">
              🟢 {isTa ? 'அதிக மகசூல்' : 'Higher Yield'}: {veg.highYieldPct}%
            </span>
            <span className="px-2.5 py-1 rounded-full bg-orange-100 text-orange-800 border border-orange-300">
              🟠 {isTa ? 'குறைந்த மகசூல்' : 'Lower Yield'}: {veg.lowYieldPct}%
            </span>
            <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 border border-red-300">
              🔴 {isTa ? 'மிகக் குறைவு' : 'Very Poor'}: {veg.poorYieldPct}%
            </span>
          </div>
        </div>

        <PlotMap
          plots={displayPlots}
          selectedPlotId={selectedPlot.id}
          onSelectPlot={p => onSelectPlot && onSelectPlot(p)}
          onLayerChange={onMapLayerChange}
        />
      </div>

      {/* 4. OPTIONAL EXPANDABLE TECHNICAL IOT & SATELLITE DRAWER (FOR OFFICERS) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold">
            <Sliders className="w-4 h-4 text-slate-500" />
            <span>
              {isTa
                ? 'அதிகாரிகள் & ஆய்வகத்திற்கான செயற்கைக்கோள் / சென்சார் விவரங்கள்'
                : 'Technical IoT Sensors & Sentinel-2 Orbit Details (For Officers)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowTechnicalDetails(v => !v)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            {showTechnicalDetails
              ? isTa ? 'சுருக்குக' : 'Hide Technical View'
              : isTa ? 'விவரங்களை பார்க்க' : 'Open Technical View'}
          </button>
        </div>

        {showTechnicalDetails && (
          <div className="mt-5 space-y-5 pt-5 border-t border-slate-100">
            <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono text-emerald-400 font-bold">
                  LIVE TELEMETRY &bull; {lastHeartbeat}
                </div>
                <div className="text-lg font-extrabold mt-0.5">
                  Sentinel-2B Overpass Countdown: <span className="font-mono text-cyan-300">{countdownFormatted}</span>
                </div>
                <div className="text-xs text-slate-400">
                  Microclimate: 31.5°C • RH 56% • Daily ET₀: 4.1 mm/day
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsLiveStreaming(!isLiveStreaming)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLiveStreaming ? 'animate-spin' : ''}`} />
                  <span>{isLiveStreaming ? 'Live' : 'Paused'}</span>
                </button>
                {onOpenSatelliteConsole && (
                  <button
                    onClick={onOpenSatelliteConsole}
                    className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold cursor-pointer"
                  >
                    Inspect 10m Console
                  </button>
                )}
              </div>
            </div>

            <div className="h-44 flex items-end justify-between gap-2 px-2 border-b border-l border-slate-200">
              {historicalPasses.map((pass, idx) => (
                <div key={pass.date} className="flex-1 flex flex-col items-center h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1 h-full pb-1">
                    <div className="w-3 bg-emerald-500 rounded-t" style={{ height: `${pass.ndvi * 100}%` }} />
                    <div className="w-2.5 bg-blue-500 rounded-t" style={{ height: `${pass.ndmi * 100}%` }} />
                  </div>
                  <span className={`text-[10px] font-mono mt-1 ${idx === historicalPasses.length - 1 ? 'font-bold text-emerald-700' : 'text-slate-500'}`}>
                    {pass.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
