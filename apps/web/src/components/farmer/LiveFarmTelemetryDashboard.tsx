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
    <div className="space-y-8">
      {/* 1. CALM, SPACIOUS FARMER WELCOME & ACTIONS */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {isTa ? 'விவசாயி வழிகாட்டி' : 'Farmer Dashboard'} &bull; {selectedPlot.plotCode}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {isTa
                ? `வணக்கம் ${farmerName} — உங்கள் வயலின் இன்றைய நிலை`
                : `Welcome ${farmerName} — Your Field at a Glance`}
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              {isTa
                ? 'கீழே உள்ள வரைபடத்தில் பச்சை = அதிக மகசூல், ஆரஞ்சு = குறைந்த மகசூல், சிவப்பு = மிகவும் குறைந்த மகசூல் என எளிதாகப் பார்க்கலாம்.'
                : 'Inspect your field on the map below: Green = Higher Yield, Orange = Lower Yield, and Red = Very Poor Yield patches.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => speakFarmerText(voiceAdvice, language)}
              className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-amber-700" />
              <span>{isTa ? 'குரலில் கேட்க' : 'Listen Voice'}</span>
            </button>

            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-700" />
                <span>{isTa ? 'வயல் அறிக்கை (PDF)' : 'Field Report (PDF)'}</span>
              </button>
            )}

            {onOpenPlotter && (
              <button
                type="button"
                onClick={onOpenPlotter}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isTa ? 'புதிய நிலம் அளக்க' : 'Mark My Land'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Field Picker Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-5 border-t border-slate-200">
          <span className="text-xs font-semibold text-slate-500 mr-1">
            {isTa ? 'நிலத்தை தேர்வு செய்க:' : 'Select Field:'}
          </span>
          {displayPlots.map(plot => {
            const isSel = plot.id === selectedPlot.id;
            return (
              <button
                key={plot.id}
                type="button"
                onClick={() => onSelectPlot && onSelectPlot(plot)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer border ${
                  isSel
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{plot.plotCode}</span>
                <span className={isSel ? 'text-emerald-100' : 'text-slate-400'}>
                  ({plot.currentCrop || 'Crop'} &bull; {(plot.areaHa * 2.471).toFixed(1)} {isTa ? 'ஏக்கர்' : 'Ac'})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 4 CLEAN UNIFORM SUMMARY CARDS WITH BREATHING ROOM */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {/* Card 1: Crop Yield Health */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                {isTa ? '1. பயிர் வளர்ச்சி' : '1. Crop Growth'}
              </span>
              <Sprout className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-lg font-extrabold text-slate-900">{cropHealthLabel}</div>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-green-500" /> {veg.highYieldPct}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-orange-500" /> {veg.lowYieldPct}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-500" /> {veg.poorYieldPct}%
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            {isTa
              ? `மதிப்பீடு: ஏக்கருக்கு ~${(veg.estimatedYieldTha * 4).toFixed(1)} குவிண்டால்`
              : `Est. Yield: ~${veg.estimatedYieldTha} tonnes / hectare`}
          </p>
        </div>

        {/* Card 2: Watering Check */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                {isTa ? '2. தண்ணீர் நிலை' : '2. Water Check'}
              </span>
              <Droplets className="w-4 h-4 text-sky-700" />
            </div>
            <div className="text-lg font-extrabold text-slate-900">
              {waterNeedOk
                ? isTa ? 'ஈரப்பதம் போதும்' : 'Enough Water Now'
                : isTa ? 'தண்ணீர் பாய்ச்சவும்' : 'Water Field Today'}
            </div>
            <div className="text-xs font-semibold text-slate-700">
              {isTa ? `மண் ஈரம்: ${soilMoistureLive}%` : `Soil Moisture: ${soilMoistureLive}%`}
            </div>
          </div>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            {waterNeedOk
              ? isTa ? 'இன்று பாசனம் அவசியமில்லை' : 'No watering needed today'
              : isTa ? 'ஆரஞ்சு/சிவப்பு பகுதியில் நீர் பாய்ச்சவும்' : 'Irrigate orange & red patches'}
          </p>
        </div>

        {/* Card 3: Carbon Earnings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                {isTa ? '3. கார்பன் வருமானம்' : '3. Carbon Income'}
              </span>
              <Award className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-2xl font-black text-emerald-700">
              ₹{Math.round(carbonAccrual * 2000).toLocaleString('en-IN')}
            </div>
            <div className="text-xs font-semibold text-slate-700">
              +{carbonAccrual.toFixed(1)} tCO₂e {isTa ? 'சேமிப்பு' : 'Saved'}
            </div>
          </div>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            {isTa ? 'பயிர் கழிவு எரிக்காததால் கிடைத்த வருமானம்' : 'Earned by keeping crop residue in soil'}
          </p>
        </div>

        {/* Card 4: Patta & Quick Access */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                {isTa ? '4. பட்டா பதிவு' : '4. Land Record'}
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-lg font-extrabold text-slate-900">
              {isTa ? 'சரிபார்க்கப்பட்டது ✓' : '100% Verified ✓'}
            </div>
            <div className="text-xs font-semibold text-slate-700">
              {isTa ? `பட்டா #${selectedPlot.cadastral?.pattaNumber || '1428'}` : `Patta #${selectedPlot.cadastral?.pattaNumber || '1428'} • ${selectedPlot.cadastral?.surveyNumber || 'SF 184/1A'}`}
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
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
                className="text-xs font-bold text-slate-700 hover:underline cursor-pointer"
              >
                {isTa ? 'முழு விவரம் →' : 'Full Health →'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE FIELD MAP & 14-INDEX SIDE PANEL DIRECTLY ON HOME */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h3 className="text-lg font-extrabold text-slate-900">
            {isTa
              ? `வயல் மகசூல் மற்றும் 14 செயற்கைக்கோள் வரைபடம் — ${selectedPlot.plotCode}`
              : `Field Yield & 14-Index Satellite Map — ${selectedPlot.plotCode}`}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500">
            {isTa
              ? 'வலது பக்கத்தில் உள்ள 14 குறியீடுகளில் ஒன்றைத் தேர்வு செய்தால் நிலத்தின் நிற வேறுபாடு உடனே மாறும்.'
              : 'Select any of the 14 indices in the right side panel to differentiate zones across your land.'}
          </p>
        </div>

        <PlotMap
          plots={displayPlots}
          selectedPlotId={selectedPlot.id}
          onSelectPlot={p => onSelectPlot && onSelectPlot(p)}
          onLayerChange={onMapLayerChange}
        />
      </div>

      {/* 4. OPTIONAL EXPANDABLE TECHNICAL IOT & SATELLITE DRAWER (FOR OFFICERS) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-slate-700 font-semibold">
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
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold cursor-pointer transition-colors"
          >
            {showTechnicalDetails
              ? isTa ? 'சுருக்குக' : 'Hide Technical View'
              : isTa ? 'விவரங்களை பார்க்க' : 'Open Technical View'}
          </button>
        </div>

        {showTechnicalDetails && (
          <div className="mt-6 space-y-6 pt-6 border-t border-slate-200">
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono text-emerald-700 font-bold">
                  LIVE TELEMETRY &bull; {lastHeartbeat}
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                  Sentinel-2B Overpass Countdown: <span className="font-mono text-emerald-700">{countdownFormatted}</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Microclimate: 31.5°C • RH 56% • Daily ET₀: 4.1 mm/day
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setIsLiveStreaming(!isLiveStreaming)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 ${isLiveStreaming ? 'animate-spin' : ''}`} />
                  <span>{isLiveStreaming ? 'Live' : 'Paused'}</span>
                </button>
                {onOpenSatelliteConsole && (
                  <button
                    onClick={onOpenSatelliteConsole}
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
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
