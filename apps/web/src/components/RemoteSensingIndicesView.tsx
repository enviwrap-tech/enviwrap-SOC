import React, { useState } from 'react';
import {
  Satellite,
  Leaf,
  Droplets,
  Thermometer,
  Sparkles,
  Sliders,
  RefreshCw,
  Info,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Activity,
  Layers,
  BarChart3,
  Download
} from 'lucide-react';
import {
  MultispectralBands,
  AllRemoteSensingIndices,
  calculateAllRemoteSensingIndices
} from '@enviwrap/shared-types';
import {
  FarmerLang,
  speakFarmerText,
  useAppLanguage,
  REMOTE_SENSING_INDEX_TA,
  REMOTE_SENSING_STATUS_TA,
  REMOTE_SENSING_CATEGORY_TA
} from '../services/farmerI18n.js';

interface RemoteSensingIndicesViewProps {
  plotCode?: string;
  farmerName?: string;
  initialBands?: MultispectralBands;
  onOpenGroundComparison?: () => void;
  onDownloadPdf?: () => void;
  language?: FarmerLang;
  simpleMode?: boolean;
}

export const RemoteSensingIndicesView: React.FC<RemoteSensingIndicesViewProps> = ({
  plotCode = 'PLT-CBE-ANR-01',
  farmerName = 'Ramasamy Gounder',
  initialBands,
  onOpenGroundComparison,
  onDownloadPdf,
  language: externalLang,
  simpleMode = false
}) => {
  const { lang: globalLang, setLang: setGlobalLang } = useAppLanguage();
  const lang = externalLang || globalLang;
  const isTa = lang === 'ta';
  const [showTechnicalGrid, setShowTechnicalGrid] = useState<boolean>(!simpleMode);
  const [bands, setBands] = useState<MultispectralBands>(
    initialBands || {
      blue: 0.042,
      green: 0.078,
      red: 0.065,
      redEdge1: 0.125,
      redEdge2: 0.245,
      redEdge3: 0.320,
      nir: 0.410,
      redEdge4: 0.425,
      swir1: 0.185,
      swir2: 0.095,
      canopyTempC: 30.2,
      tempWetC: 24.5,
      tempDryC: 37.0,
      vci: 0.74,
      tci: 0.68
    }
  );

  const [activeCategory, setActiveCategory] = useState<'ALL' | 'VEGETATION' | 'CHLOROPHYLL' | 'MOISTURE_WATER' | 'DROUGHT_HEALTH'>('ALL');
  const [showBandControls, setShowBandControls] = useState<boolean>(false);

  // Compute all 14 indices in real time using the formulas from the reference chart
  const indices: AllRemoteSensingIndices = calculateAllRemoteSensingIndices(bands);

  const indexList = [
    { num: 1, ...indices.ndvi },
    { num: 2, ...indices.evi },
    { num: 3, ...indices.savi },
    { num: 4, ...indices.msavi },
    { num: 5, ...indices.gndvi },
    { num: 6, ...indices.ndre },
    { num: 7, ...indices.ciGreen },
    { num: 8, ...indices.ciRedEdge },
    { num: 9, ...indices.mtci },
    { num: 10, ...indices.mcari },
    { num: 11, ...indices.ndmi },
    { num: 12, ...indices.msi },
    { num: 13, ...indices.cwsi },
    { num: 14, ...indices.vhi }
  ];

  const filtered = activeCategory === 'ALL'
    ? indexList
    : indexList.filter(item => item.category === activeCategory);

  const updateBand = (key: keyof MultispectralBands, val: number) => {
    setBands(prev => ({ ...prev, [key]: val }));
  };

  const resetBands = () => {
    setBands({
      blue: 0.042,
      green: 0.078,
      red: 0.065,
      redEdge1: 0.125,
      redEdge2: 0.245,
      redEdge3: 0.320,
      nir: 0.410,
      redEdge4: 0.425,
      swir1: 0.185,
      swir2: 0.095,
      canopyTempC: 30.2,
      tempWetC: 24.5,
      tempDryC: 37.0,
      vci: 0.74,
      tci: 0.68
    });
  };

  // Presets for testing different field situations
  const applyPreset = (type: 'HEALTHY' | 'WATER_STRESSED' | 'NITROGEN_DEFICIENT') => {
    if (type === 'HEALTHY') {
      setBands({
        blue: 0.035,
        green: 0.085,
        red: 0.045,
        redEdge1: 0.155,
        redEdge2: 0.295,
        redEdge3: 0.380,
        nir: 0.490,
        redEdge4: 0.505,
        swir1: 0.145,
        swir2: 0.075,
        canopyTempC: 27.5,
        tempWetC: 24.0,
        tempDryC: 37.0,
        vci: 0.88,
        tci: 0.82
      });
    } else if (type === 'WATER_STRESSED') {
      setBands({
        blue: 0.055,
        green: 0.070,
        red: 0.095,
        redEdge1: 0.110,
        redEdge2: 0.190,
        redEdge3: 0.260,
        nir: 0.310,
        redEdge4: 0.320,
        swir1: 0.260, // elevated SWIR
        swir2: 0.160,
        canopyTempC: 34.8, // high canopy temp
        tempWetC: 24.0,
        tempDryC: 36.0,
        vci: 0.42,
        tci: 0.35
      });
    } else if (type === 'NITROGEN_DEFICIENT') {
      setBands({
        blue: 0.050,
        green: 0.092, // pale yellow-green reflectance
        red: 0.085,
        redEdge1: 0.098, // depressed red-edge
        redEdge2: 0.180,
        redEdge3: 0.250,
        nir: 0.340,
        redEdge4: 0.350,
        swir1: 0.190,
        swir2: 0.100,
        canopyTempC: 30.5,
        tempWetC: 24.0,
        tempDryC: 36.5,
        vci: 0.55,
        tci: 0.60
      });
    }
  };

  // Compute simple traffic-light health percentages for easy non-technical reading
  const greenScore = Math.min(100, Math.max(10, Math.round(indices.ndvi.value * 115)));
  const waterOk = indices.ndmi.value >= 0.2 && indices.cwsi.value <= 0.35;
  const leafFoodOk = indices.ndre.value >= 0.36;

  const cropHealthStatus =
    greenScore >= 65
      ? {
          badge: isTa ? 'நல்லது (பச்சை)' : 'GOOD (GREEN)',
          bg: 'bg-emerald-50 border-emerald-300',
          dot: 'bg-green-500',
          text: isTa ? 'உங்கள் பயிர் நன்றாகவும் அடர்த்தியாகவும் வளர்கிறது.' : 'Your crop is healthy, thick, and growing strongly.'
        }
      : greenScore >= 45
      ? {
          badge: isTa ? 'குறைவு (ஆரஞ்சு)' : 'MODERATE (ORANGE)',
          bg: 'bg-orange-50 border-orange-300',
          dot: 'bg-orange-500',
          text: isTa ? 'சில இடங்களில் வளர்ச்சி குறைவு — தண்ணீர் & உரம் கவனிக்கவும்.' : 'Growth is slightly uneven in some areas — check water and manure.'
        }
      : {
          badge: isTa ? 'மிகக் குறைவு (சிவப்பு)' : 'POOR (RED)',
          bg: 'bg-red-50 border-red-300',
          dot: 'bg-red-500',
          text: isTa ? 'அவசர கவனம் தேவை! வயலை நேரடியாக பார்க்கவும்.' : 'Needs urgent attention! Check stress patches in your field.'
        };

  const voiceText = isTa
    ? `${plotCode} நிலத்தின் பயிர் நிலை: ${cropHealthStatus.badge}. ${cropHealthStatus.text} தண்ணீர் நிலை: ${
        waterOk ? 'போதுமான ஈரப்பதம் உள்ளது.' : 'இன்று தண்ணீர் பாய்ச்சவும்.'
      } உரம் நிலை: ${leafFoodOk ? 'இலை சத்து நன்றாக உள்ளது.' : 'இயற்கை உரம் அல்லது யூரியா தேவை.'}`
    : `Farm ${plotCode} health is ${cropHealthStatus.badge}. ${cropHealthStatus.text} Water check: ${
        waterOk ? 'Soil has enough water.' : 'Please irrigate your field today.'
      } Fertilizer check: ${leafFoodOk ? 'Leaves have enough nutrition.' : 'Apply nitrogen fertilizer or compost.'}`;

  return (
    <div className="space-y-5">
      {/* FARMER-FRIENDLY HEADER WITH TAMIL & VOICE CONTROLS */}
      <div className="bg-gradient-to-r from-emerald-50 via-white to-sky-50 text-slate-900 rounded-3xl p-5 sm:p-7 shadow-xs border border-emerald-200/80 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200">
                <Satellite className="w-5 h-5 text-emerald-700" />
              </span>
              <span className="text-xs font-extrabold tracking-wide text-emerald-800 uppercase">
                {isTa ? 'பயிர் & மண் எளிய ஆரோக்கிய அறிக்கை' : 'Easy Crop & Field Health Guide'} &bull; {plotCode}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              {isTa ? 'உங்கள் வயலின் இன்றைய பயிர் நிலை' : 'Today’s Simple Crop Health Check'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              {isTa
                ? `${farmerName} அவர்களின் ${plotCode} நிலத்திற்கு செயற்கைக்கோள் காட்டும் எளிய நிலை (பச்சை = நல்ல மகசூல், ஆரஞ்சு = கவனம், சிவப்பு = குறைவு).`
                : `Easy traffic-light check for ${farmerName}'s parcel (${plotCode}): Green = Good yield, Orange = Low yield, Red = Needs urgent care.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 text-xs font-bold shadow-2xs">
              <button
                type="button"
                onClick={() => setGlobalLang('en')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${!isTa ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setGlobalLang('ta')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${isTa ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}
              >
                தமிழ்
              </button>
            </div>

            <button
              type="button"
              onClick={() => speakFarmerText(voiceText, lang)}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <span>🔊 {isTa ? 'குரலில் கேட்க' : 'Listen Voice'}</span>
            </button>

            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>{isTa ? 'அறிக்கை PDF' : 'Download PDF Report'}</span>
              </button>
            )}

            {onOpenGroundComparison && (
              <button
                onClick={onOpenGroundComparison}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <span>{isTa ? 'மண் & செயற்கைக்கோள் ஒப்பீடு' : 'Check Ground Match'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 3 BIG PICTURE-FIRST TRAFFIC LIGHT CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Card 1: Crop Greenness */}
          <div className={`p-5 rounded-2xl border-2 ${cropHealthStatus.bg} space-y-2.5 shadow-2xs`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-slate-900">
                🌱 {isTa ? '1. பயிர் வளர்ச்சி' : '1. Crop Growth'}
              </span>
              <span className={`w-4 h-4 rounded-full ${cropHealthStatus.dot} ring-4 ring-white shadow-xs`} />
            </div>
            <div className="text-2xl font-black text-slate-900">{cropHealthStatus.badge}</div>
            <div className="w-full h-3 bg-white/80 rounded-full overflow-hidden border border-slate-200">
              <div className={`h-full ${cropHealthStatus.dot}`} style={{ width: `${greenScore}%` }} />
            </div>
            <p className="text-xs font-semibold text-slate-700 leading-snug">{cropHealthStatus.text}</p>
          </div>

          {/* Card 2: Water / Irrigation Need */}
          <div className={`p-5 rounded-2xl border-2 space-y-2.5 shadow-2xs ${waterOk ? 'bg-sky-50 border-sky-300' : 'bg-orange-50 border-orange-300'}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-slate-900">
                💧 {isTa ? '2. தண்ணீர் தேவையா?' : '2. Need Water?'}
              </span>
              <span className={`w-4 h-4 rounded-full ${waterOk ? 'bg-sky-500' : 'bg-orange-500'} ring-4 ring-white shadow-xs`} />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {waterOk
                ? isTa ? 'ஈரப்பதம் போதும்' : 'WATER IS ENOUGH'
                : isTa ? 'தண்ணீர் பாய்ச்சவும்' : 'GIVE WATER TODAY'}
            </div>
            <div className="text-xs font-bold text-slate-600">
              {isTa ? `இலை வெப்பம்: ${bands.canopyTempC || 30.2}°C` : `Leaf Temp: ${bands.canopyTempC || 30.2}°C`}
            </div>
            <p className="text-xs font-semibold text-slate-700 leading-snug">
              {waterOk
                ? isTa ? 'இன்று பாசனம் தேவையில்லை. செடிகள் குளிர்ச்சியாக உள்ளன.' : 'No watering needed today. Plants are cool and hydrated.'
                : isTa ? 'வயலில் வறட்சி தெரிகிறது — காலை அல்லது மாலையில் நீர் பாய்ச்சவும்.' : 'Soil drying detected — irrigate gently this morning or evening.'}
            </p>
          </div>

          {/* Card 3: Nutrition / Urea */}
          <div className={`p-5 rounded-2xl border-2 space-y-2.5 shadow-2xs ${leafFoodOk ? 'bg-emerald-50 border-emerald-300' : 'bg-amber-50 border-amber-300'}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-slate-900">
                🌿 {isTa ? '3. உரம் / சத்து தேவையா?' : '3. Need Fertilizer?'}
              </span>
              <span className={`w-4 h-4 rounded-full ${leafFoodOk ? 'bg-green-500' : 'bg-amber-500'} ring-4 ring-white shadow-xs`} />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {leafFoodOk
                ? isTa ? 'சத்து நன்றாக உள்ளது' : 'LEAVES HEALTHY'
                : isTa ? 'உரம் / தொழுவுரம் தேவை' : 'ADD MANURE / UREA'}
            </div>
            <div className="text-xs font-bold text-slate-600">
              {isTa ? 'இலை பச்சையம் (குளோரோபில்)' : 'Leaf Green Nutrition Status'}
            </div>
            <p className="text-xs font-semibold text-slate-700 leading-snug">
              {leafFoodOk
                ? isTa ? 'இலைகள் நல்ல பச்சை நிறத்தில் உள்ளன. கூடுதல் உரம் தேவையில்லை.' : 'Leaves are deep green. No extra chemical urea needed now.'
                : isTa ? 'இலை வெளிறி தெரிகிறது — நீம் கோட்டட் யூரியா அல்லது ஜீவாமிர்தம் இடவும்.' : 'Leaves appear pale — apply Neem-coated Urea or Bio-fertilizer.'}
            </p>
          </div>
        </div>

        {/* Field Condition Scenario Quick Checks */}
        <div className="pt-4 border-t border-emerald-100 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 text-[11px] font-semibold">
              {isTa ? 'பயிர் நிலை மாதிரிகள்:' : 'Test Field Scenarios:'}
            </span>
            <button
              onClick={() => applyPreset('HEALTHY')}
              className="px-3 py-1 rounded-lg bg-emerald-100/80 hover:bg-emerald-200/80 text-emerald-900 border border-emerald-200 text-[11px] font-bold cursor-pointer"
            >
              🟢 {isTa ? 'நல்ல வளர்ச்சி' : 'Healthy Crop'}
            </button>
            <button
              onClick={() => applyPreset('WATER_STRESSED')}
              className="px-3 py-1 rounded-lg bg-orange-100/80 hover:bg-orange-200/80 text-orange-900 border border-orange-200 text-[11px] font-bold cursor-pointer"
            >
              🟠 {isTa ? 'தண்ணீர் குறைவு' : 'Dry / Needs Water'}
            </button>
            <button
              onClick={() => applyPreset('NITROGEN_DEFICIENT')}
              className="px-3 py-1 rounded-lg bg-red-100/80 hover:bg-red-200/80 text-red-900 border border-red-200 text-[11px] font-bold cursor-pointer"
            >
              🔴 {isTa ? 'உரம் / சத்து குறைவு' : 'Weak / Poor Leaves'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTechnicalGrid(v => !v)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {showTechnicalGrid
                ? isTa ? 'விஞ்ஞான எண்களை மறைக்க' : 'Hide 14 Scientific Numbers'
                : isTa ? '14 செயற்கைக்கோள் எண்களைப் பார்க்க (அதிகாரிகளுக்கு)' : 'Show 14 Scientific Indices (For Officers)'}
            </span>
          </button>
        </div>
      </div>

      {/* ADVANCED SCIENTIFIC VIEW (Hidden by default for Farmers, 1-click expandable) */}
      {showTechnicalGrid && (
      <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setShowBandControls(v => !v)}
          className="px-3 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
        >
          <Sliders className="w-3 h-3" />
          <span>
            {showBandControls
              ? isTa ? 'அலைவரிசை கட்டுப்பாடுகளை மறைக்க' : 'Hide Band Controls'
              : isTa ? 'செயற்கைக்கோள் அலைவரிசை மாற்றி' : 'Adjust Satellite Bands'}
          </span>
        </button>
        <button
          onClick={resetBands}
          className="px-3 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>{isTa ? 'நிகழ்நேர அளவை மீட்டமைக்க' : 'Reset Active Telemetry'}</span>
        </button>
      </div>

      {/* Multispectral Band Reflectance Controls (Expandable) */}
      {showBandControls && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" />
                <span>
                  {isTa
                    ? 'Sentinel-2 Level-2A செயற்கைக்கோள் ஒளி பிரதிபலிப்பு அலைவரிசைகள்'
                    : 'Sentinel-2 Level-2A Bottom-of-Atmosphere (BOA) Reflectance Bands'}
                </span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {isTa
                  ? 'ஒளி பிரதிபலிப்பு மதிப்புகளை (0.0 - 1.0) மாற்றி 14 குறியீடுகளின் மாற்றத்தை உடனே காணலாம்.'
                  : 'Adjust surface reflectance values (0.0 to 1.0) and thermal parameters to test calculation responsiveness.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-blue-700 block mb-1">
                {isTa ? 'அலை 2 (நீலம் 490nm)' : 'Band 2 (Blue 490nm)'}
              </span>
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-800">
                <span>{bands.blue.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.25"
                step="0.005"
                value={bands.blue}
                onChange={e => updateBand('blue', parseFloat(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-emerald-700 block mb-1">
                {isTa ? 'அலை 3 (பச்சை 560nm)' : 'Band 3 (Green 560nm)'}
              </span>
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-800">
                <span>{bands.green.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.25"
                step="0.005"
                value={bands.green}
                onChange={e => updateBand('green', parseFloat(e.target.value))}
                className="w-full accent-emerald-600 mt-2"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-red-700 block mb-1">
                {isTa ? 'அலை 4 (சிவப்பு 665nm)' : 'Band 4 (Red 665nm)'}
              </span>
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-800">
                <span>{bands.red.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.30"
                step="0.005"
                value={bands.red}
                onChange={e => updateBand('red', parseFloat(e.target.value))}
                className="w-full accent-red-600 mt-2"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-purple-700 block mb-1">
                {isTa ? 'அலை 5 (சிவப்பு-விளிம்பு 705nm)' : 'Band 5 (RedEdge1 705nm)'}
              </span>
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-800">
                <span>{bands.redEdge1.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.40"
                step="0.005"
                value={bands.redEdge1}
                onChange={e => updateBand('redEdge1', parseFloat(e.target.value))}
                className="w-full accent-purple-600 mt-2"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-emerald-800 block mb-1">
                {isTa ? 'அலை 8 (NIR 842nm)' : 'Band 8 (NIR 842nm)'}
              </span>
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-800">
                <span>{bands.nir.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.75"
                step="0.005"
                value={bands.nir}
                onChange={e => updateBand('nir', parseFloat(e.target.value))}
                className="w-full accent-emerald-700 mt-2"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-amber-700 block mb-1">
                {isTa ? 'அலை 11 (SWIR1 1610nm)' : 'Band 11 (SWIR1 1610nm)'}
              </span>
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-800">
                <span>{bands.swir1.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.45"
                step="0.005"
                value={bands.swir1}
                onChange={e => updateBand('swir1', parseFloat(e.target.value))}
                className="w-full accent-amber-600 mt-2"
              />
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveCategory('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
            activeCategory === 'ALL'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {isTa ? 'அனைத்து 14 குறியீடுகள்' : 'All 14 Indices'}
        </button>
        <button
          onClick={() => setActiveCategory('VEGETATION')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
            activeCategory === 'VEGETATION'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {isTa ? 'தாவர அடர்த்தி (NDVI, EVI, SAVI, MSAVI)' : 'Vegetation Density (NDVI, EVI, SAVI, MSAVI)'}
        </button>
        <button
          onClick={() => setActiveCategory('CHLOROPHYLL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
            activeCategory === 'CHLOROPHYLL'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {isTa ? 'பச்சையம் & தழைச்சத்து (GNDVI, NDRE, CI, MTCI, MCARI)' : 'Chlorophyll & Nitrogen (GNDVI, NDRE, CI, MTCI, MCARI)'}
        </button>
        <button
          onClick={() => setActiveCategory('MOISTURE_WATER')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
            activeCategory === 'MOISTURE_WATER'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {isTa ? 'ஈரப்பதம் & நீர் அழுத்தம் (NDMI, MSI, CWSI)' : 'Moisture & Water Stress (NDMI, MSI, CWSI)'}
        </button>
        <button
          onClick={() => setActiveCategory('DROUGHT_HEALTH')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
            activeCategory === 'DROUGHT_HEALTH'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {isTa ? 'வறட்சி & ஆரோக்கியம் (VHI)' : 'Drought & Health (VHI)'}
        </button>
      </div>

      {/* 14-Index Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(item => {
          const isOptimal = item.status === 'OPTIMAL';
          const isModerate = item.status === 'MODERATE';
          const taInfo = REMOTE_SENSING_INDEX_TA[item.code];
          const displayName = isTa && taInfo ? taInfo.nameTa : item.name;
          const displayStatus = isTa ? (REMOTE_SENSING_STATUS_TA[item.status] || item.status) : item.status;
          const displayCategory = isTa
            ? (REMOTE_SENSING_CATEGORY_TA[item.category] || item.category.replace('_', ' '))
            : item.category.replace('_', ' ');
          const displayApplication = isTa && taInfo ? taInfo.applicationTa : item.application;
          const displayInterpretation = isTa && taInfo ? taInfo.interpretationTa : item.interpretation;

          return (
            <div
              key={item.code}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-emerald-500 transition-all duration-200 p-4 flex flex-col justify-between space-y-3"
            >
              {/* Top Row: Code, Number, Status Badge */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-xs font-bold flex items-center justify-center border border-emerald-200">
                    {item.num}
                  </span>
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-base leading-tight">
                      {item.code}
                    </h4>
                    <span className="text-[10px] text-slate-500 font-medium block leading-tight mt-0.5">
                      {displayName}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                    isOptimal
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : isModerate
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {displayStatus}
                </span>
              </div>

              {/* Value & Field Reading Box */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {isTa ? 'செயற்கைக்கோள் அளவு' : 'Satellite Reading'}
                  </span>
                  <span className="font-mono text-xl font-bold text-slate-900">
                    {item.value}
                  </span>
                </div>

                <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[11px] gap-2">
                  <span className="text-slate-500 font-medium">{isTa ? 'வகை:' : 'Category:'}</span>
                  <span className="text-slate-700 font-semibold bg-white px-2 py-0.5 rounded border border-slate-200 text-right">
                    {displayCategory}
                  </span>
                </div>
              </div>

              {/* Application & Interpretation */}
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-[11px] leading-snug">{displayApplication}</span>
                </div>

                <p className="text-[10px] text-slate-500 italic bg-slate-50 px-2 py-1 rounded border border-slate-100">
                  {displayInterpretation}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      </div>
      )}
    </div>
  );
};
