import { jsPDF } from 'jspdf';
import {
  AiAgronomicAdvisory,
  LandTestReport,
  Plot,
  PlotVegetationSummary,
  REMOTE_SENSING_MAP_KEYS,
  RemoteSensingMapLayerKey,
  calculateAllRemoteSensingIndices,
  computePlotVegetationZones
} from '@enviwrap/shared-types';
import type { PlotMapLayer } from '../components/gis/PlotMap.js';
import {
  REMOTE_SENSING_INDEX_TA,
  REMOTE_SENSING_STATUS_TA
} from './farmerI18n.js';

export interface FarmerPdfCloudSyncResult {
  id: string;
  syncStatus: 'SYNCED' | 'PENDING_CONFIG' | 'FAILED';
  driveViewUrl?: string | null;
  localPdfUrl?: string;
  spreadsheetUrl?: string;
  errorMessage?: string;
}

export interface FarmerSatelliteReportInput {
  farmerName: string;
  farmerEmail?: string;
  plot: Plot;
  landReport?: LandTestReport;
  advisory?: AiAgronomicAdvisory;
  activeLayer?: PlotMapLayer;
  carbonAccrualTco2e?: number;
  language?: 'en' | 'ta';
  skipCloudSync?: boolean;
  onCloudSyncResult?: (res: FarmerPdfCloudSyncResult) => void;
}

interface IndexDetailEntry {
  categoryLabel: string;
  categoryTa: string;
  formula: string;
  optimalRange: string;
  purpose: string;
  purposeTa: string;
  optimalAdvice: string;
  optimalAdviceTa: string;
  careAdvice: string;
  careAdviceTa: string;
}

const INDEX_DETAILS: Record<RemoteSensingMapLayerKey, IndexDetailEntry> = {
  ndvi: {
    categoryLabel: 'Vegetation & Canopy Vigor',
    categoryTa: 'தாவர வளர்ச்சி & பசுமை அடர்த்தி',
    formula: '(NIR - Red) / (NIR + Red)',
    optimalRange: '> 0.55',
    purpose: 'Measures overall photosynthetic biomass density and crop canopy vigor across the field.',
    purposeTa: 'வயல் முழுவதும் உள்ள பயிரின் ஒளிச்சேர்க்கை திறன் மற்றும் பசுமை வளர்ச்சியை அளவிடுகிறது.',
    optimalAdvice: 'Canopy growth is vigorous. Maintain current drip schedule and mulch crop residue between rows.',
    optimalAdviceTa: 'பயிர் வளர்ச்சி மிகச் சிறப்பாக உள்ளது. தற்போதைய சொட்டுநீர் பாசனம் மற்றும் மூடாக்கைத் தொடரவும்.',
    careAdvice: 'Sparse canopy patches detected in Orange/Red zones. Check topsoil moisture and apply composted manure.',
    careAdviceTa: 'ஆரஞ்சு/சிவப்பு பகுதிகளில் வளர்ச்சி குறைவு. மேல் மண் ஈரப்பதத்தை சரிபார்த்து மக்கிய தொழுவுரம் இடவும்.'
  },
  evi: {
    categoryLabel: 'Dense Biomass Structure',
    categoryTa: 'அடர்த்தியான உயிரி நிறை',
    formula: '2.5 * (NIR - Red) / (NIR + 6*Red - 7.5*Blue + 1)',
    optimalRange: '> 0.45',
    purpose: 'Enhances high-biomass sensitivity while correcting atmospheric aerosol and soil brightness effects.',
    purposeTa: 'வளிமண்டல தூசி மற்றும் மண் பிரதிபலிப்பை நீக்கி அடர்த்தியான பயிர் வளர்ச்சியைத் துல்லியமாகக் காட்டுகிறது.',
    optimalAdvice: 'High biomass accumulation sustained without saturation. Keep pest scouting active in dense stands.',
    optimalAdviceTa: 'அதிக பயிர் அடர்த்தி சீராக உள்ளது. அடர்த்தியான பகுதிகளில் பூச்சி கண்காணிப்பைத் தொடரவும்.',
    careAdvice: 'Lower canopy density in stressed zones. Inspect root aeration and supplement with vermicompost wash.',
    careAdviceTa: 'குறைந்த அடர்த்தி உள்ள இடங்களில் வேர் காற்றோட்டத்தைச் சரிபார்த்து மண்புழு உரக் கரைசல் இடவும்.'
  },
  savi: {
    categoryLabel: 'Soil-Adjusted Vegetation Cover',
    categoryTa: 'மண் சரிசெய்யப்பட்ட பயிர் மூட்டம்',
    formula: '((NIR - Red) / (NIR + Red + L)) * (1 + L), L = 0.5',
    optimalRange: '> 0.45',
    purpose: 'Minimizes bare red/black soil reflectance interference during early and medium crop stages.',
    purposeTa: 'இளம் பயிர் நிலையில் வெற்று மண்ணின் பிரதிபலிப்பைச் சரிசெய்து பயிர் வளர்ச்சியைக் காட்டுகிறது.',
    optimalAdvice: 'Strong ground cover above exposed soil. Weed competition is suppressed; continue mulching.',
    optimalAdviceTa: 'நிலத்தில் நல்ல பசுமை மூட்டம் உள்ளது. களை வளர்ச்சி கட்டுக்குள் உள்ளது; மூடாக்கு தொடரவும்.',
    careAdvice: 'High bare-soil exposure detected in weak cells. Cover inter-rows with paddy straw or crop residue mulch.',
    careAdviceTa: 'சில பகுதிகளில் வெற்று மண் அதிகம் தெரிகிறது. வரிசைகளுக்கு இடையில் வைக்கோல்/பயிர் கழிவு மூடாக்கு போடவும்.'
  },
  msavi: {
    categoryLabel: 'Early Emergence Uniformity',
    categoryTa: 'ஆரம்பகால பயிர் சீரான வளர்ச்சி',
    formula: '(2*NIR + 1 - sqrt((2*NIR + 1)^2 - 8*(NIR - Red))) / 2',
    optimalRange: '> 0.50',
    purpose: 'Auto-adjusts the soil correction factor to monitor seed germination and seedling stand uniformity.',
    purposeTa: 'விதை முளைப்புத் திறன் மற்றும் ஆரம்பகால நாற்றுகளின் சீரான பரவலைத் துல்லியமாக அளவிடுகிறது.',
    optimalAdvice: 'Uniform crop establishment across the parcel. Maintain light irrigation to protect tender feeder roots.',
    optimalAdviceTa: 'வயல் முழுவதும் பயிர் சீராக முளைத்துள்ளது. இளம் வேர்கள் பாதிக்காதவாறு லேசான பாசனம் கொடுக்கவும்.',
    careAdvice: 'Uneven germination or bare pockets observed. Perform gap-filling and check soil crusting in Red cells.',
    careAdviceTa: 'சில இடங்களில் இடைவெளி உள்ளது. சிவப்புப் பகுதிகளில் மண் இறுக்கத்தை உடைத்து பயிர் இடைவெளி நிரப்பவும்.'
  },
  gndvi: {
    categoryLabel: 'Green-Band Chlorophyll Vigor',
    categoryTa: 'பசுமை இலை பச்சைய வலிமை',
    formula: '(NIR - Green) / (NIR + Green)',
    optimalRange: '> 0.52',
    purpose: 'Sensitive to total leaf chlorophyll concentration using green reflectance instead of red band saturation.',
    purposeTa: 'பச்சை ஒளி அலைவரிசை மூலம் இலைகளில் உள்ள மொத்த பச்சைய (குளோரோபில்) அளவைக் கணக்கிடுகிறது.',
    optimalAdvice: 'Healthy green-band photosynthetic activity. Avoid excessive nitrogen top-dressing to prevent lodging.',
    optimalAdviceTa: 'இலைப் பச்சையம் சிறப்பாக உள்ளது. தேவைக்கு அதிகமாக யூரியா போடுவதைத் தவிர்க்கவும்.',
    careAdvice: 'Paling green leaf tone noticed in stressed patches. Apply foliar seaweed/humic extract or basal organic N.',
    careAdviceTa: 'இலைகள் வெளிர் நிறமாகத் தெரிகின்றன. கடற்பாசி/ஹ்யூமிக் திரவ உரம் அல்லது இயற்கை தழைச்சத்து தெளிக்கவும்.'
  },
  ndre: {
    categoryLabel: 'Red-Edge Nitrogen Reserve',
    categoryTa: 'தழைச்சத்து (நைட்ரஜன்) இருப்பு',
    formula: '(NIR - RedEdge1) / (NIR + RedEdge1)',
    optimalRange: '> 0.38',
    purpose: 'Penetrates upper leaves to measure mid- and late-season crop nitrogen reserves via Red-Edge Band 5.',
    purposeTa: 'நடுத்தர மற்றும் முதிர்ந்த பயிர்களில் உள்ள தழைச்சத்து (நைட்ரஜன்) இருப்பை சிவப்பு-விளிம்பு மூலம் அறிகிறது.',
    optimalAdvice: 'Nitrogen reserve is adequate for grain/boll filling. Continue split neem-coated urea reduction plan.',
    optimalAdviceTa: 'காய்/மணி பிடிப்புக்குத் தேவையான தழைச்சத்து போதுமானதாக உள்ளது. வேம்பு பூசிய யூரியா குறைப்பைத் தொடரவும்.',
    careAdvice: 'Nitrogen deficit indicated in Orange/Red cells. Target spot-application of enriched FYM or 1% urea spray.',
    careAdviceTa: 'ஆரஞ்சு/சிவப்பு பகுதிகளில் தழைச்சத்து குறைவு. செறிவூட்டப்பட்ட தொழுவுரம் அல்லது 1% யூரியா தெளிக்கவும்.'
  },
  ciGreen: {
    categoryLabel: 'Leaf Chlorophyll Concentration',
    categoryTa: 'மொத்த இலைப் பச்சைய செறிவு',
    formula: '(NIR / Green) - 1',
    optimalRange: '> 2.50',
    purpose: 'Directly scales linearly with total chlorophyll content per unit leaf area in green canopies.',
    purposeTa: 'இலைப் பரப்பளவில் உள்ள மொத்த பச்சையச் சத்தின் செறிவை நேரடியாகக் கணக்கிடுகிறது.',
    optimalAdvice: 'Rich chlorophyll density supporting high carbon fixation. Keep rhizosphere moist for nutrient uptake.',
    optimalAdviceTa: 'அதிக பச்சைய செறிவு மண் கார்பன் நிலைநிறுத்தலுக்கு உதவுகிறது. வேர்ப்பகுதி ஈரப்பதத்தைத் தக்கவைக்கவும்.',
    careAdvice: 'Chlorophyll depletion detected. Inspect feeder roots and apply micronutrient chelate (Fe/Zn/Mg) foliar feed.',
    careAdviceTa: 'பச்சைய அளவு குறைந்துள்ளது. இரும்பு/துத்தநாகம்/மெக்னீசியம் நுண்ணூட்டக் கரைசல் இலைவழித் தெளிக்கவும்.'
  },
  ciRedEdge: {
    categoryLabel: 'Early Chlorosis Detector',
    categoryTa: 'ஆரம்ப மஞ்சள் நோய் / சத்துக்குறைவு',
    formula: '(NIR / RedEdge1) - 1',
    optimalRange: '> 2.20',
    purpose: 'Detects subtle red-edge inflection shifts caused by hidden nutrient hunger before visible yellowing.',
    purposeTa: 'இலை மஞ்சளாக மாறுவதற்கு முன்பே மறைந்திருக்கும் ஊட்டச்சத்துக் குறைபாட்டை முன்கூட்டியே கண்டறிகிறது.',
    optimalAdvice: 'Nutrient uptake efficiency is high across the plot. Maintain current organic fertility schedule.',
    optimalAdviceTa: 'பயிரின் சத்து எடுக்கும் திறன் சிறப்பாக உள்ளது. தற்போதைய இயற்கை உர மேலாண்மையைத் தொடரவும்.',
    careAdvice: 'Early nutrient stress flagged in weak pockets. Prioritize balanced NPK + bio-fertilizer drenching there.',
    careAdviceTa: 'ஆரம்பகால சத்துக்குறைவு தெரிகிறது. பாதிக்கப்பட்ட பகுதிகளில் சமச்சீர் NPK மற்றும் உயிர் உரங்கள் இடவும்.'
  },
  mtci: {
    categoryLabel: 'Canopy Chlorophyll Nutrition',
    categoryTa: 'மேல் விதான பச்சைய ஊட்டச்சத்து',
    formula: '(RedEdge2 - RedEdge1) / (RedEdge1 - Red)',
    optimalRange: '> 2.40',
    purpose: 'Tracks steep red-edge chlorophyll gradient across multi-layered crops cleanly.',
    purposeTa: 'நெருக்கமான பயிர் இலைகளின் மேல் மற்றும் நடு அடுக்குகளில் உள்ள பச்சைய சத்தை அளவிடுகிறது.',
    optimalAdvice: 'Strong chlorophyll gradient in upper and mid leaves. Crop is well buffered against vegetative decline.',
    optimalAdviceTa: 'மேல் இலைகளில் வலுவான ஊட்டச்சத்து உள்ளது. பயிர் வாடல் அபாயம் இல்லாமல் உள்ளது.',
    careAdvice: 'Flattening red-edge slope in stressed sub-zones. Review potassium and nitrogen availability in root zone.',
    careAdviceTa: 'சில பகுதிகளில் சத்து குறைகிறது. வேர்ப்பகுதியில் பொட்டாஷ் மற்றும் நைட்ரஜன் அளவைச் சரிபார்க்கவும்.'
  },
  mcari: {
    categoryLabel: 'Pigment Light Absorption',
    categoryTa: 'இலை நிறமி ஒளி உறிஞ்சுதல்',
    formula: '[(RedEdge1 - Red) - 0.2*(RedEdge1 - Green)] * (RedEdge1 / Red)',
    optimalRange: '> 0.40',
    purpose: 'Isolates chlorophyll light-absorption depth independent of background leaf area index variations.',
    purposeTa: 'இலைகளின் சூரிய ஒளி உறிஞ்சும் ஆழத்தையும் இலை ஆரோக்கியத்தையும் தனித்து அளவிடுகிறது.',
    optimalAdvice: 'Active photosynthetic pigment absorption. No leaf necrosis or micronutrient bleaching detected.',
    optimalAdviceTa: 'இலைகளின் ஒளி உறிஞ்சுதல் சுறுசுறுப்பாக உள்ளது; இலைக் கருகல் அல்லது வெளிறல் இல்லை.',
    careAdvice: 'Reduced pigment absorption in Red zones. Check for sucking pests, fungal spots, or iron chlorosis.',
    careAdviceTa: 'சிவப்புப் பகுதிகளில் சாறு உறிஞ்சும் பூச்சி, இலைப்புள்ளி நோய் அல்லது இரும்புச்சத்து குறைவு உள்ளதா எனப் பார்க்கவும்.'
  },
  ndmi: {
    categoryLabel: 'Leaf & Root-Zone Hydration',
    categoryTa: 'செடி மற்றும் வேர் ஈரப்பதம்',
    formula: '(NIR - SWIR1) / (NIR + SWIR1)',
    optimalRange: '> 0.20',
    purpose: 'Detects internal leaf water content using Short-Wave Infrared (SWIR1) water-absorption response.',
    purposeTa: 'இலைகளின் உட்புற நீர்ச்சத்து மற்றும் வேர்ப்பகுதி ஈரப்பதத்தை SWIR1 அலைவரிசை மூலம் கண்டறிகிறது.',
    optimalAdvice: 'Plant tissues are turgid and well hydrated. Continue precision drip or AWD irrigation scheduling.',
    optimalAdviceTa: 'செடிகளில் ஈரப்பதம் நிறைந்து வாடல் இன்றி உள்ளது. வழக்கமான சொட்டுநீர்/AWD பாசனத்தைத் தொடரவும்.',
    careAdvice: 'Leaf water deficit emerging in Orange/Red cells. Irrigate in cool morning/evening hours and apply mulch.',
    careAdviceTa: 'ஈரப்பதம் குறைவு தெரிகிறது. காலை அல்லது மாலை வேளையில் நீர் பாய்ச்சி மூடாக்கு போடவும்.'
  },
  msi: {
    categoryLabel: 'Canopy Water Stress (Lower = Better)',
    categoryTa: 'நீர் பற்றாக்குறை அழுத்தம் (குறைவு நல்லது)',
    formula: 'SWIR1 / NIR',
    optimalRange: '< 0.90 (Low Stress)',
    purpose: 'Inverse moisture stress metric: values rise sharply when leaves lose cellular water.',
    purposeTa: 'நீர் அழுத்தத்தைக் காட்டும் எதிர் குறியீடு: அளவு 0.90-க்கு குறைவாக இருந்தால் பயிர் ஆரோக்கியமானது.',
    optimalAdvice: 'Low moisture stress (< 0.90). Stomata remain open for active CO2 assimilation and growth.',
    optimalAdviceTa: 'நீர் அழுத்தம் மிகக் குறைவு (< 0.90). இலைத்துளைகள் திறந்து பயிர் வளர்ச்சி நன்றாக உள்ளது.',
    careAdvice: 'Elevated water stress (> 0.90) in stressed sectors. Check clogged drip emitters or compacted bund edges.',
    careAdviceTa: 'நீர் அழுத்தம் அதிகம் (> 0.90). சொட்டுநீர் குழாய் அடைப்பு மற்றும் வரப்பு ஓரங்களைச் சரிபார்க்கவும்.'
  },
  cwsi: {
    categoryLabel: 'Thermal Drought Stress (Lower = Better)',
    categoryTa: 'வெப்ப & வறட்சி அழுத்தம் (குறைவு நல்லது)',
    formula: '(CanopyTemp - Twet) / (Tdry - Twet)',
    optimalRange: '< 0.35 (Cool Canopy)',
    purpose: 'Measures evaporative leaf cooling efficiency relative to wet and dry thermal baselines.',
    purposeTa: 'இலைகளின் வெப்பநிலையைக் கணக்கிட்டு பயிருக்கு அவசர பாசனம் தேவையா என்பதைக் காட்டுகிறது.',
    optimalAdvice: 'Canopy transpiration cooling is healthy. Plants are not suffering midday thermal wilt.',
    optimalAdviceTa: 'பயிர் இலைகள் குளிர்ச்சியாக உள்ளன; மதிய வெயில் வாடல் அபாயம் இல்லை.',
    careAdvice: 'High leaf temperature stress detected. Schedule supplemental irrigation and maintain residue soil cover.',
    careAdviceTa: 'இலை வெப்பம் அதிகமாக உள்ளது. உடனடியாகப் பாசனம் செய்து நிலத்தில் பயிர் கழிவு மூடாக்கு இடவும்.'
  },
  vhi: {
    categoryLabel: 'Combined Drought & Health Index',
    categoryTa: 'ஒட்டுமொத்த வறட்சி & பயிர் ஆரோக்கியம்',
    formula: '0.5 * VCI + 0.5 * TCI',
    optimalRange: '> 0.60',
    purpose: 'Combines long-term vegetation condition (VCI) and thermal comfort (TCI) to score drought resilience.',
    purposeTa: 'பயிர் வளர்ச்சி (VCI) மற்றும் வெப்பநிலை (TCI) ஆகிய இரண்டையும் இணைத்து ஒட்டுமொத்த ஆரோக்கியத்தைக் கணக்கிடுகிறது.',
    optimalAdvice: 'Favorable agro-climatic balance supporting reliable yield and sustained soil carbon buildup.',
    optimalAdviceTa: 'சிறந்த வானிலை சமநிலை: அதிக மகசூல் மற்றும் நிலையான மண் கார்பன் சேமிப்புக்கு உகந்தது.',
    careAdvice: 'Drought vulnerability detected in Red sectors. Retain soil moisture with zero-till mulching and biochar.',
    careAdviceTa: 'வறட்சி பாதிப்பு அபாயம் உள்ளது. உழவில்லா மூடாக்கு மற்றும் பயோசார் (Biochar) மூலம் மண் ஈரம் காக்கவும்.'
  }
};

function renderPlotMapGraphicCanvas(
  plot: Plot,
  veg: PlotVegetationSummary,
  activeLayer: PlotMapLayer,
  indexPosition?: number,
  lang: 'en' | 'ta' = 'en'
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const width = 1040;
  const height = 540;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isTa = lang === 'ta';
  const fontUi = isTa
    ? '"Nirmala UI", "Latha", "Noto Sans Tamil", sans-serif'
    : 'sans-serif';

  // 1. Satellite-style dark earth & field terrain background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0f1c18');
  bgGrad.addColorStop(0.55, '#172821');
  bgGrad.addColorStop(1, '#121d24');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 40; x < width; x += 65) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 40; y < height; y += 65) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const ringLngLat = plot.boundary?.coordinates?.[0] || [
    [77.141, 11.238],
    [77.1422, 11.238],
    [77.1422, 11.239],
    [77.141, 11.239],
    [77.141, 11.238]
  ];
  const poly = ringLngLat.map(([lng, lat]) => [lat, lng] as [number, number]);

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of poly) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const latSpan = Math.max(0.0002, maxLat - minLat);
  const lngSpan = Math.max(0.0002, maxLng - minLng);

  const padLeft = 120;
  const padRight = 120;
  const padTop = 76;
  const padBottom = 88;
  const drawW = width - padLeft - padRight;
  const drawH = height - padTop - padBottom;

  const cosLat = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const worldW = lngSpan * cosLat;
  const worldH = latSpan;
  const scale = Math.min(drawW / worldW, drawH / worldH);
  const renderW = worldW * scale;
  const renderH = worldH * scale;
  const offsetX = padLeft + (drawW - renderW) / 2;
  const offsetY = padTop + (drawH - renderH) / 2;

  const project = (lat: number, lng: number): [number, number] => {
    const x = offsetX + (lng - minLng) * cosLat * scale;
    const y = offsetY + (maxLat - lat) * scale;
    return [x, y];
  };

  const isIdx = REMOTE_SENSING_MAP_KEYS.includes(activeLayer as RemoteSensingMapLayerKey);
  const activeKey = isIdx ? (activeLayer as RemoteSensingMapLayerKey) : null;
  const idxSummary = activeKey ? veg.indexSummaries[activeKey] : null;

  if (activeLayer !== 'OUTLINE' && veg.zones.length > 0) {
    for (const zone of veg.zones) {
      if (zone.coords.length < 3) continue;
      const reading = activeKey ? zone.indices[activeKey] : null;
      const fillHex = reading ? reading.fillColor : zone.fillColor;
      const strokeHex = reading ? reading.strokeColor : zone.strokeColor;

      ctx.beginPath();
      zone.coords.forEach(([lat, lng], i) => {
        const [px, py] = project(lat, lng);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();

      ctx.fillStyle = fillHex;
      ctx.globalAlpha = 0.78;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = strokeHex;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      let cx = 0;
      let cy = 0;
      for (const [lat, lng] of zone.coords) {
        const [px, py] = project(lat, lng);
        cx += px;
        cy += py;
      }
      cx /= zone.coords.length;
      cy /= zone.coords.length;

      const labelVal = reading ? String(reading.value) : String(zone.ndvi);
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(cx - 21, cy - 9, 42, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(labelVal, cx, cy);
    }
  } else {
    ctx.beginPath();
    poly.forEach(([lat, lng], i) => {
      const [px, py] = project(lat, lng);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
    ctx.fill();
  }

  ctx.beginPath();
  poly.forEach(([lat, lng], i) => {
    const [px, py] = project(lat, lng);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  poly.slice(0, -1).forEach(([lat, lng]) => {
    const [px, py] = project(lat, lng);
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  ctx.font = '11px monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'left';
  ctx.fillText(`NW ${maxLat.toFixed(5)}N, ${minLng.toFixed(5)}E`, 18, height - 62);
  ctx.textAlign = 'right';
  ctx.fillText(`SE ${minLat.toFixed(5)}N, ${maxLng.toFixed(5)}E`, width - 18, height - 62);

  // Top HUD Bar inside Map
  ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
  ctx.fillRect(16, 14, width - 32, 42);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(16, 14, width - 32, 42);

  ctx.fillStyle = '#34d399';
  ctx.font = `bold 13.5px ${fontUi}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const indexPrefix = typeof indexPosition === 'number' ? `[${indexPosition}/14] ` : '';
  const taName = idxSummary ? REMOTE_SENSING_INDEX_TA[idxSummary.code]?.nameTa : '';
  const layerLabel = idxSummary
    ? isTa
      ? `${indexPrefix}${idxSummary.code} (${taName || idxSummary.name}) | சராசரி: ${idxSummary.meanValue}`
      : `${indexPrefix}LAYER: ${idxSummary.code} (${idxSummary.name}) | MEAN: ${idxSummary.meanValue}`
    : isTa
    ? `மகசூல் நிற வரைபடம் | சராசரி NDVI: ${veg.meanNdvi}`
    : `ACTIVE LAYER: YIELD & VEGETATION DIFFERENTIATION | MEAN NDVI: ${veg.meanNdvi}`;
  ctx.fillText(`${plot.plotCode} (${plot.areaHa.toFixed(2)} Ha)   •   ${layerLabel}`, 30, 35);

  const nx = width - 48;
  const ny = 94;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.arc(nx, ny, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', nx, ny - 6);
  ctx.fillStyle = '#34d399';
  ctx.fillText('▲', nx, ny + 9);

  // Bottom Legend Bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(16, height - 48, width - 32, 34);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.strokeRect(16, height - 48, width - 32, 34);

  const highPct = idxSummary ? idxSummary.optimalPct : veg.highYieldPct;
  const lowPct = idxSummary ? idxSummary.moderatePct : veg.lowYieldPct;
  const poorPct = idxSummary ? idxSummary.stressedPct : veg.poorYieldPct;

  const drawLegendItem = (x: number, color: string, text: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, height - 31, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold 12px ${fontUi}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 12, height - 31);
  };

  if (isTa) {
    drawLegendItem(32, '#22c55e', `பச்சை = அதிக மகசூல் / சிறந்தது (${highPct}%)`);
    drawLegendItem(370, '#f97316', `ஆரஞ்சு = குறைந்த மகசூல் / மிதமானது (${lowPct}%)`);
    drawLegendItem(715, '#ef4444', `சிவப்பு = மிகக் குறைவு / கவனம் (${poorPct}%)`);
  } else {
    drawLegendItem(34, '#22c55e', `GREEN = Higher Yield / Optimal (${highPct}%)`);
    drawLegendItem(365, '#f97316', `ORANGE = Lower Yield / Moderate (${lowPct}%)`);
    drawLegendItem(700, '#ef4444', `RED = Very Poor / Stressed (${poorPct}%)`);
  }

  return canvas;
}

function drawCanvasWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function drawTamilPageShell(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pageNum: number,
  totalPages: number,
  title: string,
  subtitle: string,
  plotCode: string
) {
  const fontTa = '"Nirmala UI", "Latha", "Noto Sans Tamil", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Outer borders
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  // Emerald header bar
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(54, 54, W - 108, 114);

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${fontTa}`;
  ctx.fillText(title, 80, 74);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = `600 18px ${fontTa}`;
  ctx.fillText(subtitle, 80, 120);

  // Footer
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(76, H - 104);
  ctx.lineTo(W - 76, H - 104);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = `500 16px ${fontTa}`;
  ctx.textAlign = 'left';
  ctx.fillText(`ENVIWRAP தமிழ் துல்லிய வேளாண்மை & கார்பன் MRV அறிக்கை (${plotCode})`, 80, H - 90);

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 17px ${fontTa}`;
  ctx.textAlign = 'right';
  ctx.fillText(`பக்கம் ${pageNum} / ${totalPages}`, W - 80, H - 90);
}

function renderTamilIndexPageDataUrl(params: {
  pageNum: number;
  totalPages: number;
  key: RemoteSensingMapLayerKey;
  plot: Plot;
  farmerName: string;
  acres: string;
  today: string;
  veg: PlotVegetationSummary;
  detail: IndexDetailEntry;
  soil: LandTestReport['soil'] | undefined;
  water: LandTestReport['waterIrrigation'] | undefined;
  carbonAccrualTco2e: number;
  estIncomeInr: string;
  advisory?: AiAgronomicAdvisory;
}): string | null {
  if (typeof document === 'undefined') return null;
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontTa = '"Nirmala UI", "Latha", "Noto Sans Tamil", system-ui, sans-serif';
  const {
    pageNum,
    totalPages,
    key,
    plot,
    farmerName,
    acres,
    today,
    veg,
    detail,
    soil,
    water,
    carbonAccrualTco2e,
    estIncomeInr,
    advisory
  } = params;

  const summary = veg.indexSummaries[key];
  const taIdx = REMOTE_SENSING_INDEX_TA[summary.code];
  const cad = plot.cadastral;

  let statusKey: 'OPTIMAL' | 'MODERATE' | 'STRESSED' = 'OPTIMAL';
  let statusBg = '#ecfdf5';
  let statusBorder = '#10b981';
  let statusText = '#065f46';
  if (summary.stressedPct > summary.optimalPct) {
    statusKey = 'STRESSED';
    statusBg = '#fef2f2';
    statusBorder = '#ef4444';
    statusText = '#b91c1c';
  } else if (summary.moderatePct > summary.optimalPct) {
    statusKey = 'MODERATE';
    statusBg = '#fff7ed';
    statusBorder = '#f97316';
    statusText = '#c2410c';
  }
  const statusTa = REMOTE_SENSING_STATUS_TA[statusKey] || statusKey;

  const zoneVals = veg.zones.map(z => z.indices[key]?.value ?? summary.meanValue);
  const minZoneVal = zoneVals.length > 0 ? Math.min(...zoneVals) : summary.meanValue;
  const maxZoneVal = zoneVals.length > 0 ? Math.max(...zoneVals) : summary.meanValue;

  drawTamilPageShell(
    ctx,
    W,
    H,
    pageNum,
    totalPages,
    `ENVIWRAP செயற்கைக்கோள் அறிக்கை — குறியீடு ${pageNum}/14: ${summary.code}`,
    `விவசாயி: ${farmerName}  |  நிலம்: ${plot.plotCode} (${plot.areaHa.toFixed(2)} ஹெக்டேர் / ${acres} ஏக்கர்)  |  தேதி: ${today}`,
    plot.plotCode
  );

  // Section 1: Index Specification & Mean KPI Box
  let y = 192;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(76, y, W - 152, 178);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.strokeRect(76, y, W - 152, 178);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 24px ${fontTa}`;
  ctx.fillText(`${pageNum}. ${summary.code} — ${taIdx?.nameTa || summary.name}`, 98, y + 18);

  ctx.fillStyle = '#334155';
  ctx.font = `500 18px ${fontTa}`;
  ctx.fillText(`வகை: ${detail.categoryTa}   |   சிறந்த அளவு இலக்கு: ${detail.optimalRange}`, 98, y + 58);
  ctx.fillText(`சூத்திரம் (Formula): ${detail.formula}`, 98, y + 92);
  ctx.fillText(
    `பயிர்: ${plot.currentCrop || 'பருத்தி (MCU-5)'}   |   நிலப் பரவல்: ${minZoneVal} – ${maxZoneVal}   |   பட்டா/சர்வே: ${cad?.pattaNumber || '1428'} / ${cad?.surveyNumber || '184/1A'}`,
    98,
    y + 126
  );

  // Right KPI Box
  ctx.fillStyle = statusBg;
  ctx.fillRect(W - 315, y + 18, 220, 142);
  ctx.strokeStyle = statusBorder;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(W - 315, y + 18, 220, 142);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = `bold 15px ${fontTa}`;
  ctx.fillText('வயல் சராசரி அளவு', W - 205, y + 34);

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 40px ${fontTa}`;
  ctx.fillText(String(summary.meanValue), W - 205, y + 66);

  ctx.fillStyle = statusText;
  ctx.font = `bold 20px ${fontTa}`;
  ctx.fillText(statusTa, W - 205, y + 122);

  // Section 2: Spatial Map View Heading + Map Image
  y += 200;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 21px ${fontTa}`;
  ctx.fillText(
    `நில வரைபட வேறுபாடு — ${summary.code} (${cad?.taluk || 'அன்னூர்'}, ${cad?.district || 'கோயம்புத்தூர்'})`,
    76,
    y
  );
  y += 36;

  const mapCanvas = renderPlotMapGraphicCanvas(plot, veg, key, pageNum, 'ta');
  if (mapCanvas) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(76, y, W - 152, 560);
    ctx.drawImage(mapCanvas, 78, y + 2, W - 156, 556);
    y += 582;
  } else {
    y += 60;
  }

  // Section 3: 3 Traffic Light Split Cards in Tamil
  const gap = 22;
  const cardW = (W - 152 - gap * 2) / 3;
  const splitCards = [
    {
      title: 'அதிக மகசூல் / சிறந்தது (பச்சை)',
      pct: `${summary.optimalPct}%`,
      sub: 'வளமான பயிர் பகுதி',
      bg: '#ecfdf5',
      border: '#10b981',
      text: '#065f46'
    },
    {
      title: 'குறைந்த மகசூல் / கவனம் (ஆரஞ்சு)',
      pct: `${summary.moderatePct}%`,
      sub: 'உரம் / நீர் கண்காணிக்கவும்',
      bg: '#fff7ed',
      border: '#f97316',
      text: '#9a3412'
    },
    {
      title: 'மிகக் குறைவு / அவசரம் (சிவப்பு)',
      pct: `${summary.stressedPct}%`,
      sub: 'உடனடி நேரடி கவனம் தேவை',
      bg: '#fef2f2',
      border: '#ef4444',
      text: '#991b1b'
    }
  ];

  splitCards.forEach((c, idx) => {
    const cx = 76 + idx * (cardW + gap);
    ctx.fillStyle = c.bg;
    ctx.fillRect(cx, y, cardW, 108);
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, y, cardW, 108);

    ctx.textAlign = 'left';
    ctx.fillStyle = c.text;
    ctx.font = `bold 15.5px ${fontTa}`;
    ctx.fillText(c.title, cx + 18, y + 16);

    ctx.font = `bold 34px ${fontTa}`;
    ctx.fillText(c.pct, cx + 18, y + 48);

    ctx.font = `500 15px ${fontTa}`;
    ctx.fillText(c.sub, cx + 128, y + 60);
  });

  y += 130;

  // Section 4: Diagnosis & Action Plan Box in Tamil
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(76, y, W - 152, 310);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(76, y, W - 152, 310);

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 21px ${fontTa}`;
  ctx.fillText(`${summary.code} — தொழில்நுட்ப விளக்கம் & விவசாயி செயல் திட்டம்`, 98, y + 20);

  const actionAdvice = statusKey === 'OPTIMAL' ? detail.optimalAdviceTa : detail.careAdviceTa;
  const rowsTa = [
    {
      label: 'பயன்பாடு:',
      text: `${detail.purposeTa} (${taIdx?.applicationTa || ''})`
    },
    {
      label: 'வயல் நிலை:',
      text: `${taIdx?.interpretationTa || ''}. மொத்த நிலத்தில் ${summary.optimalPct}% சிறந்தது (பச்சை), ${summary.moderatePct}% மிதமானது (ஆரஞ்சு), மற்றும் ${summary.stressedPct}% கவனம் தேவை (சிவப்பு).`
    },
    {
      label: 'பரிந்துரை:',
      text:
        pageNum === 1 && advisory?.primaryDiagnosis
          ? `${actionAdvice} (முதன்மை குறிப்பு: ${veg.highYieldPct}% நிலம் செழிப்பாக உள்ளது; சிவப்பு/ஆரஞ்சு பகுதிகளில் கவனம் செலுத்தவும்)`
          : actionAdvice
    }
  ];

  let ty = y + 64;
  rowsTa.forEach(r => {
    ctx.fillStyle = '#065f46';
    ctx.font = `bold 18px ${fontTa}`;
    ctx.fillText(`• ${r.label}`, 98, ty);

    ctx.fillStyle = '#334155';
    ctx.font = `500 18px ${fontTa}`;
    const nextY = drawCanvasWrappedText(ctx, r.text, 245, ty, W - 345, 27);
    ty = Math.max(ty + 36, nextY + 12);
  });

  // Section 5: Bottom Soil & Carbon Verification Strip in Tamil
  const soilY = y + 328;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(76, soilY, W - 152, 108);
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(76, soilY, W - 152, 108);

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 17px ${fontTa}`;
  ctx.fillText('ஆய்வக மண் பரிசோதனை, பாசனம் & கார்பன் வருமான விவரம்', 98, soilY + 14);

  ctx.fillStyle = '#334155';
  ctx.font = `500 16.5px ${fontTa}`;
  ctx.fillText(
    `மண் கார்பன் (SOC): ${soil?.organicCarbonPct || 0.52}%   |   அடர்த்தி: ${soil?.bulkDensityGcm3 || 1.28} g/cm3   |   NPK: ${soil?.nitrogenKgHa || 220} / ${soil?.phosphorusKgHa || 28} / ${soil?.potassiumKgHa || 175} kg/ha   |   pH: ${soil?.ph || 7.4}`,
    98,
    soilY + 46
  );
  ctx.fillText(
    `மண் ஈரப்பதம்: ${soil?.soilMoisturePct || 24.5}%   |   பாசனம்: ${water?.method || 'DRIP'} (${water?.source || 'BOREWELL'})   |   கார்பன் கிரெடிட்: ${carbonAccrualTco2e.toFixed(2)} tCO2e (ரூ. ${estIncomeInr})`,
    98,
    soilY + 76
  );

  return canvas.toDataURL('image/jpeg', 0.90);
}

function renderTamilSuggestionsPageDataUrl(params: {
  totalPages: number;
  plot: Plot;
  farmerName: string;
  acres: string;
  today: string;
  veg: PlotVegetationSummary;
  soil: LandTestReport['soil'] | undefined;
  water: LandTestReport['waterIrrigation'] | undefined;
  carbonAccrualTco2e: number;
  estIncomeInr: string;
  advisory?: AiAgronomicAdvisory;
}): string | null {
  if (typeof document === 'undefined') return null;
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontTa = '"Nirmala UI", "Latha", "Noto Sans Tamil", system-ui, sans-serif';
  const { plot, farmerName, acres, today, veg, soil, water, carbonAccrualTco2e, estIncomeInr, advisory, totalPages } = params;

  drawTamilPageShell(
    ctx,
    W,
    H,
    totalPages,
    totalPages,
    'ENVIWRAP பரிந்துரைகள் & விவசாயிகள் செய்ய வேண்டிய அடுத்தகட்ட நடவடிக்கைகள்',
    `விவசாயி: ${farmerName}  |  நிலம்: ${plot.plotCode} (${plot.areaHa.toFixed(2)} ஹெக்டேர் / ${acres} ஏக்கர்)  |  தேதி: ${today}`,
    plot.plotCode
  );

  const waterOk = veg.meanNdmi >= 0.22;
  const nitroOk = (veg.indexSummaries.ndre?.meanValue || 0.38) >= 0.36;
  const addCarbon = advisory?.carbonCreditImpact?.potentialAdditionalityTco2e || 18.4;

  // Box 1: Immediate 7-Day Action Checklist
  let y = 192;
  ctx.fillStyle = '#ecfdf5';
  ctx.fillRect(76, y, W - 152, 355);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.strokeRect(76, y, W - 152, 355);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#065f46';
  ctx.font = `bold 23px ${fontTa}`;
  ctx.fillText('1. உடனடியாக செய்ய வேண்டியவை — 7 நாள் வயல் செயல் திட்டம்', 98, y + 20);

  const immediateItems = [
    {
      heading: 'பாசன மேலாண்மை (NDMI / CWSI):',
      body: waterOk
        ? `வேர்ப்பகுதி ஈரப்பதம் நன்றாக உள்ளது (NDMI ${veg.meanNdmi}). காலை வேளையில் 3.5 மணி நேர சொட்டுநீர் சுழற்சியைத் தொடரவும்; சிவப்பு பகுதிகளில் சொட்டுநீர் குழாய் அடைப்பைப் பரிசோதிக்கவும்.`
        : `வறட்சி & ஈரப்பதக் குறைவு கண்டறியப்பட்டது (NDMI ${veg.meanNdmi}). உடனடியாகக் காலை/மாலை பாசனம் கொடுத்து மண்ணில் வைக்கோல் மூடாக்கு இடவும்.`
    },
    {
      heading: 'உரம் & இலைச்சத்து (NDRE / GNDVI):',
      body: nitroOk
        ? `தழைச்சத்து சமநிலையில் உள்ளது (NDRE ${veg.indexSummaries.ndre?.meanValue}). பச்சைப் பகுதிகளில் அதிக யூரியா போடுவதைத் தவிர்த்து, சிவப்பு & ஆரஞ்சு பகுதிகளில் மட்டும் மண்புழு உரம் இடவும்.`
        : `சில பகுதிகளில் தழைச்சத்து பற்றாக்குறை உள்ளது. பாதிக்கப்பட்ட இடங்களில் மட்டும் 1% யூரியா அல்லது கடற்பாசி/பஞ்சகவ்யா கரைசல் இலைவழித் தெளிக்கவும்.`
    },
    {
      heading: 'மண் பாதுகாப்பு & களை கட்டுப்பாடு (SAVI / MSAVI):',
      body: `வயலில் ${veg.poorYieldPct}% சிவப்பு மற்றும் ${veg.lowYieldPct}% ஆரஞ்சு பகுதிகளில் பயிர் கழிவு மூடாக்கு (1.2 டன்/ஹெக்டேர்) போட்டு மண் ஈரப்பதத்தையும் மண்புழு இயக்கத்தையும் பாதுகாக்கவும்.`
    }
  ];

  let iy = y + 66;
  immediateItems.forEach(item => {
    ctx.fillStyle = '#064e3b';
    ctx.font = `bold 18.5px ${fontTa}`;
    ctx.fillText(`✓ ${item.heading}`, 98, iy);
    iy += 28;
    ctx.fillStyle = '#1e293b';
    ctx.font = `500 17.5px ${fontTa}`;
    iy = drawCanvasWrappedText(ctx, item.body, 122, iy, W - 220, 26) + 12;
  });

  // Box 2: Two-column DO's & DON'Ts ("நாம் செய்யக்கூடியவை vs தவிர்க்க வேண்டியவை")
  y += 378;
  const colW = (W - 176) / 2;

  // Left: DO's
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(76, y, colW, 430);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.strokeRect(76, y, colW, 430);

  ctx.fillStyle = '#065f46';
  ctx.font = `bold 21px ${fontTa}`;
  ctx.fillText('2A. நாம் செய்யக்கூடியவை (Do’s ✓)', 98, y + 20);

  const dosList = [
    'பயிர் கழிவுகளை எரிக்காமல் மண்ணில் மடக்கி உழவு செய்யவும் (In-situ Mulching).',
    'மாற்று நனைப்பு மற்றும் உலர் பாசனம் (AWD) / சொட்டுநீர் மூலம் நீரைச் சேமிக்கவும்.',
    '0–30 செ.மீ ஆழத்தில் மண் கார்பன் (SOC) ஆய்வகப் பரிசோதனை மேற்கொள்ளவும்.',
    'பயோசார் (Biochar), பசுந்தாள் உரம் (தக்கைப்பூண்டு/சணப்பை) மற்றும் இயற்கை உரம் இடவும்.',
    'கள அலுவலர் மூலம் வயலின் புகைப்படம் மற்றும் எடைமேடை ரசீதுகளைப் பதிவேற்றவும்.'
  ];
  let dy = y + 64;
  ctx.fillStyle = '#334155';
  ctx.font = `500 17.5px ${fontTa}`;
  dosList.forEach(line => {
    ctx.fillStyle = '#059669';
    ctx.font = `bold 18px ${fontTa}`;
    ctx.fillText('✓', 98, dy);
    ctx.fillStyle = '#334155';
    ctx.font = `500 17.5px ${fontTa}`;
    dy = drawCanvasWrappedText(ctx, line, 124, dy, colW - 60, 26) + 12;
  });

  // Right: DON'Ts
  const rx = 76 + colW + 24;
  ctx.fillStyle = '#fffbfb';
  ctx.fillRect(rx, y, colW, 430);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx, y, colW, 430);

  ctx.fillStyle = '#991b1b';
  ctx.font = `bold 21px ${fontTa}`;
  ctx.fillText('2B. தவிர்க்க வேண்டியவை (Don’ts ✗)', rx + 22, y + 20);

  const dontsList = [
    'அறுவடைக்குப் பின் வைக்கோல்/பயிர் தட்டைகளைத் திறந்தவெளியில் எரிக்க வேண்டாம் (கார்பன் கிரெடிட் ரத்தாகும்).',
    'பச்சை நிறச் செழிப்பான பகுதிகளில் கூடுதல் ரசாயன யூரியா இட வேண்டாம்.',
    'உச்சி வெயில் (மதியம் 12–3 மணி) நேரத்தில் அதிக வெள்ளப் பாசனம் விட வேண்டாம்.',
    'ஆழமான மற்றும் அடிக்கடி டிராக்டர் உழவு செய்து மண் கார்பனை வெளியேற்ற வேண்டாம்.',
    'நில எல்லை அல்லது பட்டா விவரங்களில் தவறான தகவல்களைப் பதிவு செய்ய வேண்டாம்.'
  ];
  let ny = y + 64;
  dontsList.forEach(line => {
    ctx.fillStyle = '#dc2626';
    ctx.font = `bold 18px ${fontTa}`;
    ctx.fillText('✗', rx + 22, ny);
    ctx.fillStyle = '#334155';
    ctx.font = `500 17.5px ${fontTa}`;
    ny = drawCanvasWrappedText(ctx, line, rx + 48, ny, colW - 60, 26) + 12;
  });

  // Box 3: Carbon Credit Earning Roadmap & Step-by-Step Guide
  y += 452;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(76, y, W - 152, 290);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(76, y, W - 152, 290);

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 21px ${fontTa}`;
  ctx.fillText('3. கார்பன் கிரெடிட் & கூடுதல் வருமானத் திட்டம் (Carbon Credit Action Plan)', 98, y + 20);

  ctx.fillStyle = '#065f46';
  ctx.font = `bold 19px ${fontTa}`;
  ctx.fillText(
    `மதிப்பிடப்பட்ட கார்பன் சேமிப்பு: ${carbonAccrualTco2e.toFixed(2)} tCO2e (+${addCarbon} tCO2e வாய்ப்பு)   |   வருமான மதிப்பு: ரூ. ${estIncomeInr}`,
    98,
    y + 60
  );

  const stepsTa = [
    'படி 1 — செயற்கைக்கோள் ஆய்வு: மாதம் இருமுறை இந்த 14 குறியீடுகள் மூலம் வயலின் பசுமை & ஈரப்பதம் சரிபார்க்கப்படும்.',
    'படி 2 — பயிர் கழிவு சேகரிப்பு: எரிக்காமல் சேகரிக்கும் பயோமாஸ் FPO எடைமேடையில் பதிவு செய்யப்படும்.',
    'படி 3 — மண் கார்பன் (SOC) உறுதி: 0–30 செ.மீ மண் மாதிரி ஆய்வகத்தில் பரிசோதிக்கப்பட்டு SOC உயர்வு கணக்கிடப்படும்.',
    'படி 4 — ISO 14064-2 சான்றிதழ் & பணம்: தணிக்கையாளர் ஒப்புதலுக்குப் பின் விவசாயி வங்கிக் கணக்கில் கார்பன் ஊக்கத்தொகை சேர்க்கப்படும்.'
  ];
  let sy = y + 104;
  ctx.fillStyle = '#334155';
  ctx.font = `500 17.5px ${fontTa}`;
  stepsTa.forEach(s => {
    sy = drawCanvasWrappedText(ctx, `→ ${s}`, 98, sy, W - 196, 26) + 8;
  });

  // Box 4: Support & Soil Summary Strip
  y += 310;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(76, y, W - 152, 130);
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(76, y, W - 152, 130);

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 18px ${fontTa}`;
  ctx.fillText('4. FPO & கள அலுவலர் தொடர்பு மற்றும் மண் ஆய்வகச் சுருக்கம்', 98, y + 16);

  ctx.fillStyle = '#334155';
  ctx.font = `500 16.5px ${fontTa}`;
  ctx.fillText(
    `தற்போதைய SOC: ${soil?.organicCarbonPct || 0.52}%   |   N: ${soil?.nitrogenKgHa || 220} kg/ha   |   P: ${soil?.phosphorusKgHa || 28} kg/ha   |   K: ${soil?.potassiumKgHa || 175} kg/ha   |   மண் pH: ${soil?.ph || 7.4}`,
    98,
    y + 52
  );
  ctx.fillText(
    `பாசனம்: ${water?.method || 'DRIP'} (${water?.source || 'BOREWELL'})   |   பட்டா/சர்வே: ${plot.cadastral?.pattaNumber || '1428'} / ${plot.cadastral?.surveyNumber || '184/1A'}   |   உதவி: உங்கள் FPO கள அலுவலரை அணுகவும்.`,
    98,
    y + 84
  );

  return canvas.toDataURL('image/jpeg', 0.90);
}

export function generateFarmerFieldSatellitePdf(input: FarmerSatelliteReportInput): jsPDF {
  const {
    plot,
    farmerName,
    landReport,
    advisory,
    carbonAccrualTco2e = 18.42,
    language
  } = input;

  const detectedLang: 'en' | 'ta' =
    language ||
    (typeof window !== 'undefined' && localStorage.getItem('enviwrap_lang') === 'ta' ? 'ta' : 'en');
  const isTa = detectedLang === 'ta';

  const veg = computePlotVegetationZones(plot, 5);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const today = new Date().toISOString().split('T')[0];
  const indexCount = REMOTE_SENSING_MAP_KEYS.length; // 14 indices
  const totalPages = indexCount + 1; // 14 index pages + 1 dedicated Suggestions & What We Can Do page = 15 pages
  const cad = plot.cadastral;
  const acres = (plot.areaHa * 2.47105).toFixed(2);
  const estIncomeInr = Math.round(carbonAccrualTco2e * 1200).toLocaleString('en-IN');
  const soil = landReport?.soil;
  const water = landReport?.waterIrrigation;

  if (isTa) {
    // ==================== TAMIL (தமிழ்) 15-PAGE HIGH-DPI REPORT ====================
    REMOTE_SENSING_MAP_KEYS.forEach((key, idx) => {
      const pageNum = idx + 1;
      if (idx > 0) doc.addPage();
      const pageImg = renderTamilIndexPageDataUrl({
        pageNum,
        totalPages,
        key,
        plot,
        farmerName,
        acres,
        today,
        veg,
        detail: INDEX_DETAILS[key],
        soil,
        water,
        carbonAccrualTco2e,
        estIncomeInr,
        advisory
      });
      if (pageImg) {
        doc.addImage(pageImg, 'JPEG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
      }
    });

    // Additional Page 15: Tamil Suggestions & What We Can Do Next
    doc.addPage();
    const sugImg = renderTamilSuggestionsPageDataUrl({
      totalPages,
      plot,
      farmerName,
      acres,
      today,
      veg,
      soil,
      water,
      carbonAccrualTco2e,
      estIncomeInr,
      advisory
    });
    if (sugImg) {
      doc.addImage(sugImg, 'JPEG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
    }
  } else {
    // ==================== ENGLISH 15-PAGE VECTOR + MAP REPORT ====================
    const drawPageFrame = (pageNum: number, titleLine: string) => {
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(1.0);
      doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

      doc.setFillColor(6, 78, 59);
      doc.rect(10, 10, pageWidth - 20, 20, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(titleLine, 15, 18.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(167, 243, 208);
      doc.text(
        `FARMER: ${farmerName}   |   PARCEL: ${plot.plotCode} (${plot.areaHa.toFixed(2)} Ha / ${acres} Ac)   |   DATE: ${today}`,
        15,
        25
      );

      const fy = pageHeight - 14.5;
      doc.setDrawColor(203, 213, 225);
      doc.line(14, fy - 4, pageWidth - 14, fy - 4);
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`ENVIWRAP 14-Index Precision Agronomy & Digital MRV System (${plot.plotCode})`, 15, fy);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - 33, fy);
    };

    const baselineMeta = calculateAllRemoteSensingIndices({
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
      canopyTempC: 29.8,
      tempWetC: 24.0,
      tempDryC: 36.0,
      vci: 0.74,
      tci: 0.68
    });

    // Pages 1..14: Each Index + Dedicated Map View
    REMOTE_SENSING_MAP_KEYS.forEach((key, idx) => {
      const pageNum = idx + 1;
      if (idx > 0) doc.addPage();

      const summary = veg.indexSummaries[key];
      const meta = baselineMeta[key];
      const detail = INDEX_DETAILS[key];
      const mapCanvas = renderPlotMapGraphicCanvas(plot, veg, key, pageNum, 'en');
      const indexMapImage = mapCanvas ? mapCanvas.toDataURL('image/png') : null;

      drawPageFrame(
        pageNum,
        `ENVIWRAP SATELLITE REPORT — INDEX ${pageNum}/14: ${summary.code} (${summary.name})`
      );

      let statusLabel = 'OPTIMAL';
      let statusBg: [number, number, number] = [236, 253, 245];
      let statusBorder: [number, number, number] = [16, 185, 129];
      let statusText: [number, number, number] = [6, 95, 70];
      if (summary.stressedPct > summary.optimalPct) {
        statusLabel = 'STRESSED';
        statusBg = [254, 242, 242];
        statusBorder = [239, 68, 68];
        statusText = [185, 28, 28];
      } else if (summary.moderatePct > summary.optimalPct) {
        statusLabel = 'MODERATE';
        statusBg = [255, 247, 237];
        statusBorder = [249, 115, 22];
        statusText = [194, 65, 12];
      }

      const zoneVals = veg.zones.map(z => z.indices[key]?.value ?? summary.meanValue);
      const minZoneVal = zoneVals.length > 0 ? Math.min(...zoneVals) : summary.meanValue;
      const maxZoneVal = zoneVals.length > 0 ? Math.max(...zoneVals) : summary.meanValue;

      let y = 34;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.rect(14, y, pageWidth - 28, 30, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${pageNum}. ${summary.code} — ${summary.name}`, 18, y + 6.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(51, 65, 85);
      doc.text(`Category: ${detail.categoryLabel}   |   Optimal Target: ${detail.optimalRange}`, 18, y + 12.5);
      doc.text(`Formula: ${detail.formula}`, 18, y + 18.2);
      doc.text(
        `Crop: ${plot.currentCrop || 'Cotton (MCU-5)'}   |   Sub-Zone Spread: ${minZoneVal} to ${maxZoneVal}   |   Patta/SF: ${cad?.pattaNumber || 'Patta 1428'} / ${cad?.surveyNumber || 'SF 184/1A'}`,
        18,
        y + 24.2
      );

      doc.setFillColor(...statusBg);
      doc.setDrawColor(...statusBorder);
      doc.rect(152, y + 3, 40, 24, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      doc.text('PARCEL MEAN', 172, y + 8, { align: 'center' });
      doc.setFontSize(15);
      doc.setTextColor(15, 23, 42);
      doc.text(String(summary.meanValue), 172, y + 16, { align: 'center' });
      doc.setFontSize(8);
      doc.setTextColor(...statusText);
      doc.text(statusLabel, 172, y + 23, { align: 'center' });

      y += 34;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `SPATIAL MAP VIEW — ${summary.code} PARCEL DIFFERENTIATION (${cad?.taluk || 'Annur'}, ${cad?.district || 'Coimbatore'})`,
        14,
        y + 4
      );
      y += 7;

      if (indexMapImage) {
        doc.setDrawColor(148, 163, 184);
        doc.rect(14, y, pageWidth - 28, 94.5, 'S');
        doc.addImage(indexMapImage, 'PNG', 14.5, y + 0.5, pageWidth - 29, 93.5);
        y += 98.5;
      } else {
        y += 12;
      }

      const boxW = (pageWidth - 36) / 3;
      const splitCards = [
        {
          title: 'OPTIMAL / HIGHER YIELD (GREEN)',
          pct: `${summary.optimalPct}%`,
          sub: 'Healthy zone performance',
          bg: [236, 253, 245] as [number, number, number],
          border: [16, 185, 129] as [number, number, number],
          text: [6, 95, 70] as [number, number, number]
        },
        {
          title: 'MODERATE / CARE (ORANGE)',
          pct: `${summary.moderatePct}%`,
          sub: 'Monitor inputs closely',
          bg: [255, 247, 237] as [number, number, number],
          border: [249, 115, 22] as [number, number, number],
          text: [154, 52, 18] as [number, number, number]
        },
        {
          title: 'STRESSED / POOR (RED)',
          pct: `${summary.stressedPct}%`,
          sub: 'Immediate field attention',
          bg: [254, 242, 242] as [number, number, number],
          border: [239, 68, 68] as [number, number, number],
          text: [153, 27, 27] as [number, number, number]
        }
      ];

      splitCards.forEach((c, cIdx) => {
        const cx = 14 + cIdx * (boxW + 4);
        doc.setFillColor(...c.bg);
        doc.setDrawColor(...c.border);
        doc.rect(cx, y, boxW, 18, 'FD');
        doc.setTextColor(...c.text);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.4);
        doc.text(c.title, cx + 3, y + 5.2);
        doc.setFontSize(12.5);
        doc.text(c.pct, cx + 3, y + 12.8);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.text(c.sub, cx + 21, y + 12.8);
      });

      y += 22;

      const diagBoxH = 54;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.rect(14, y, pageWidth - 28, diagBoxH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${summary.code} TECHNICAL DIAGNOSIS & RECOMMENDED FARM ACTION`, 18, y + 6.5);

      const bullets: { label: string; text: string }[] = [
        {
          label: 'Spectral Purpose:',
          text: detail.purpose
        },
        {
          label: 'Parcel Observation:',
          text: `${meta.interpretation}. Spatial split shows ${summary.optimalPct}% optimal, ${summary.moderatePct}% moderate, and ${summary.stressedPct}% stressed zones across ${veg.zones.length || 25} mapped sub-cells (Mean ${summary.meanValue}, Est. Yield ${veg.estimatedYieldTha} t/ha).`
        },
        {
          label: 'Field Prescription:',
          text:
            idx === 0 && advisory?.primaryDiagnosis
              ? `${statusLabel === 'OPTIMAL' ? detail.optimalAdvice : detail.careAdvice} Advisory Note: ${advisory.primaryDiagnosis}`
              : statusLabel === 'OPTIMAL'
              ? detail.optimalAdvice
              : detail.careAdvice
        }
      ];

      let by = y + 13.5;
      bullets.forEach(b => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.3);
        doc.setTextColor(6, 95, 70);
        doc.text(`- ${b.label}`, 18, by);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        const wrapped = doc.splitTextToSize(b.text, pageWidth - 68);
        doc.text(wrapped, 53, by);
        by += Math.max(7.2, wrapped.length * 4.2 + 3.2);
      });

      y += diagBoxH + 4;

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.rect(14, y, pageWidth - 28, 19.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text('GROUND SOIL LAB, WATER & CARBON VERIFICATION', 18, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `Lab SOC: ${soil?.organicCarbonPct || 0.52}%   |   Bulk Density: ${soil?.bulkDensityGcm3 || 1.28} g/cm3   |   NPK: ${soil?.nitrogenKgHa || 220} / ${soil?.phosphorusKgHa || 28} / ${soil?.potassiumKgHa || 175} kg/ha   |   pH: ${soil?.ph || 7.4}`,
        18,
        y + 11.2
      );
      doc.text(
        `Soil Moisture: ${soil?.soilMoisturePct || 24.5}%   |   Irrigation: ${water?.method || 'DRIP'} (${water?.source || 'BOREWELL'})   |   Carbon Credit: ${carbonAccrualTco2e.toFixed(2)} tCO2e (INR ${estIncomeInr})`,
        18,
        y + 16.5
      );
    });

    // Page 15: Additional Suggestions & What We Can Do Action Plan
    doc.addPage();
    drawPageFrame(
      totalPages,
      `ACTIONABLE SUGGESTIONS & WHAT WE CAN DO NEXT — ${plot.plotCode}`
    );

    const waterOk = veg.meanNdmi >= 0.22;
    const nitroOk = (veg.indexSummaries.ndre?.meanValue || 0.38) >= 0.36;
    const addCarbon = advisory?.carbonCreditImpact?.potentialAdditionalityTco2e || 18.4;

    let sy = 34;

    // Section 1: Immediate 7-Day Field Action Plan
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
    doc.rect(14, sy, pageWidth - 28, 56, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 95, 70);
    doc.text('1. IMMEDIATE 7-DAY FIELD ACTION CHECKLIST', 18, sy + 6.5);

    const immediateActions = [
      {
        heading: 'Water & Irrigation (NDMI / CWSI):',
        text:
          advisory?.irrigationSuggestions?.[0] ||
          (waterOk
            ? `Root moisture is stable (Mean NDMI ${veg.meanNdmi}). Maintain 3.5h morning drip irrigation and inspect emitters in Orange/Red sectors.`
            : `Moisture deficit detected (Mean NDMI ${veg.meanNdmi}). Schedule morning/evening irrigation immediately and mulch topsoil.`)
      },
      {
        heading: 'Nutrition & Fertilizer (NDRE / GNDVI):',
        text:
          advisory?.fertilizerPrescriptions?.[0] ||
          (nitroOk
            ? 'Leaf nitrogen is balanced. Avoid excess Urea in Green sectors; spot-apply compost or bio-fertilizer only in stressed cells.'
            : 'Red-edge nitrogen deficit detected. Apply vermicompost wash or 1% urea foliar spray selectively in Orange and Red zones.')
      },
      {
        heading: 'Soil Cover & Mulching (SAVI / MSAVI):',
        text: `Cover exposed soil patches in the ${veg.poorYieldPct}% Red and ${veg.lowYieldPct}% Orange zones with 1.2 MT/ha crop residue mulch instead of open burning.`
      }
    ];

    let ay = sy + 13;
    immediateActions.forEach(item => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.3);
      doc.setTextColor(6, 78, 59);
      doc.text(`* ${item.heading}`, 18, ay);
      ay += 4.3;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      const wrapped = doc.splitTextToSize(item.text, pageWidth - 40);
      doc.text(wrapped, 22, ay);
      ay += wrapped.length * 3.8 + 2.5;
    });

    sy += 61;

    // Section 2: Two-Column Do's & Don'ts
    const halfW = (pageWidth - 32) / 2;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(16, 185, 129);
    doc.rect(14, sy, halfW, 74, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(6, 95, 70);
    doc.text("2A. WHAT WE CAN DO (PRACTICE DO'S)", 18, sy + 6.5);

    const dos = [
      'Incorporate straw and cotton residue back into soil (Zero-Burn Mulching).',
      'Adopt Alternate Wetting & Drying (AWD) or scheduled drip fertigation.',
      'Collect 0-30 cm Soil Organic Carbon (SOC) lab cores every season.',
      'Apply Biochar (250 kg/acre) & green manure cover crops between cycles.',
      'Upload geo-tagged photos & weighbridge biomass slips via ENVIWRAP.'
    ];
    let dy = sy + 13.5;
    dos.forEach(line => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(5, 150, 105);
      doc.text('+', 18, dy);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      const w = doc.splitTextToSize(line, halfW - 14);
      doc.text(w, 23, dy);
      dy += w.length * 4 + 3;
    });

    const rightX = 14 + halfW + 4;
    doc.setFillColor(255, 250, 250);
    doc.setDrawColor(239, 68, 68);
    doc.rect(rightX, sy, halfW, 74, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(153, 27, 27);
    doc.text("2B. AVOIDABLE MISTAKES (DON'TS)", rightX + 4, sy + 6.5);

    const donts = [
      'Do NOT burn paddy stubble or cotton stalks (disqualifies carbon payout).',
      'Avoid excessive Urea application in Green (optimal) canopy sub-zones.',
      'Avoid midday flood irrigation (12 PM - 3 PM) during high thermal stress.',
      'Minimize deep rotary tillage that oxidizes stable soil organic carbon.',
      'Never leave boundary or Patta/Survey records unverified on registry.'
    ];
    let nty = sy + 13.5;
    donts.forEach(line => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(220, 38, 38);
      doc.text('x', rightX + 4, nty);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      const w = doc.splitTextToSize(line, halfW - 14);
      doc.text(w, rightX + 9, nty);
      nty += w.length * 4 + 3;
    });

    sy += 79;

    // Section 3: Carbon Credit Earning Roadmap
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(14, sy, pageWidth - 28, 56, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('3. CARBON CREDIT & INCOME IMPROVEMENT ROADMAP', 18, sy + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(6, 95, 70);
    doc.text(
      `Projected Mitigation: ${carbonAccrualTco2e.toFixed(2)} tCO2e (+${addCarbon} tCO2e Additionality)   |   Est. Value: INR ${estIncomeInr}`,
      18,
      sy + 13
    );

    const roadmapSteps = [
      'Step 1 - Bi-Weekly Satellite Scan: Track all 14 indices across Green/Orange/Red zones via Sentinel-2.',
      'Step 2 - Biomass & Zero-Burn Ledger: Log diverted crop residue at partner FPO weighbridge slips.',
      'Step 3 - Ground Soil Lab Audit: Verify Bulk Density and SOC% increase across 0-30 cm soil cores.',
      'Step 4 - ISO 14064-2 Issuance: Independent verifier approval unlocks farmer carbon incentive settlement.'
    ];
    let ry = sy + 20.5;
    roadmapSteps.forEach(st => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      const w = doc.splitTextToSize(`-> ${st}`, pageWidth - 36);
      doc.text(w, 18, ry);
      ry += w.length * 4 + 2.5;
    });

    sy += 61;

    // Section 4: Soil Lab Recap & FPO Support
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(14, sy, pageWidth - 28, 30, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('4. GROUND LAB SUMMARY & FIELD OFFICER FOLLOW-UP', 18, sy + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Soil Lab SOC: ${soil?.organicCarbonPct || 0.52}%   |   NPK: ${soil?.nitrogenKgHa || 220}/${soil?.phosphorusKgHa || 28}/${soil?.potassiumKgHa || 175} kg/ha   |   pH: ${soil?.ph || 7.4}   |   Moisture: ${soil?.soilMoisturePct || 24.5}%`,
      18,
      sy + 13.5
    );
    doc.text(
      `Irrigation: ${water?.method || 'DRIP'} (${water?.source || 'BOREWELL'})   |   Lab Officer: ${landReport?.labOrOfficerName || 'ICAR-TNAU & FPO Field Desk'}   |   Parcel: ${plot.plotCode}`,
      18,
      sy + 20.5
    );
  }

  const langSuffix = isTa ? 'Tamil' : 'English';
  const fileName = `ENVIWRAP_15Page_${langSuffix}_Report_${plot.plotCode}_${today}.pdf`;
  doc.save(fileName);

  // Sync PDF binary to backend -> Google Drive folder + Google Sheet row (non-blocking)
  if (typeof window !== 'undefined' && !input.skipCloudSync) {
    try {
      const pdfDataUri = doc.output('datauristring');
      const payload = {
        farmerName,
        farmerEmail: input.farmerEmail || 'farmer@enviwrap.com',
        plotCode: plot.plotCode,
        areaHa: plot.areaHa,
        crop: plot.currentCrop || 'Cotton (MCU-5)',
        pattaSurvey: `${cad?.pattaNumber || 'Patta 1428'} / ${cad?.surveyNumber || 'SF 184/1A'}`,
        location: `${cad?.taluk || 'Annur'}, ${cad?.district || 'Coimbatore'}`,
        meanNdvi: veg.meanNdvi,
        meanNdmi: veg.meanNdmi,
        estYieldTha: veg.estimatedYieldTha,
        carbonAccrualTco2e,
        zoneSplit: `${veg.highYieldPct}% / ${veg.lowYieldPct}% / ${veg.poorYieldPct}%`,
        fileName,
        pdfBase64: pdfDataUri
      };

      fetch('/api/reports/farmer-pdf-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((syncRes: FarmerPdfCloudSyncResult) => {
          window.dispatchEvent(new CustomEvent('enviwrap:farmer-pdf-synced', { detail: syncRes }));
          if (input.onCloudSyncResult) input.onCloudSyncResult(syncRes);
        })
        .catch(err => {
          console.warn('[GoogleSync] Background archive sync failed:', err);
        });
    } catch (syncErr) {
      console.warn('[GoogleSync] Failed preparing PDF upload payload:', syncErr);
    }
  }

  return doc;
}
