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
  skipCloudSync?: boolean;
  onCloudSyncResult?: (res: FarmerPdfCloudSyncResult) => void;
}

const INDEX_DETAILS: Record<
  RemoteSensingMapLayerKey,
  {
    categoryLabel: string;
    formula: string;
    optimalRange: string;
    purpose: string;
    optimalAdvice: string;
    careAdvice: string;
  }
> = {
  ndvi: {
    categoryLabel: 'Vegetation & Canopy Vigor',
    formula: '(NIR - Red) / (NIR + Red)',
    optimalRange: '> 0.55',
    purpose: 'Measures overall photosynthetic biomass density and crop canopy vigor across the field.',
    optimalAdvice:
      'Canopy growth is vigorous. Maintain current drip schedule and mulch crop residue between rows.',
    careAdvice:
      'Sparse canopy patches detected in Orange/Red zones. Check topsoil moisture and apply composted manure.'
  },
  evi: {
    categoryLabel: 'Dense Biomass Structure',
    formula: '2.5 * (NIR - Red) / (NIR + 6*Red - 7.5*Blue + 1)',
    optimalRange: '> 0.45',
    purpose: 'Enhances high-biomass sensitivity while correcting atmospheric aerosol and soil brightness effects.',
    optimalAdvice:
      'High biomass accumulation sustained without saturation. Keep pest scouting active in dense stands.',
    careAdvice:
      'Lower canopy density in stressed zones. Inspect root aeration and supplement with vermicompost wash.'
  },
  savi: {
    categoryLabel: 'Soil-Adjusted Vegetation Cover',
    formula: '((NIR - Red) / (NIR + Red + L)) * (1 + L), L = 0.5',
    optimalRange: '> 0.45',
    purpose: 'Minimizes bare red/black soil reflectance interference during early and medium crop stages.',
    optimalAdvice:
      'Strong ground cover above exposed soil. Weed competition is suppressed; continue mulching.',
    careAdvice:
      'High bare-soil exposure detected in weak cells. Cover inter-rows with paddy straw or crop residue mulch.'
  },
  msavi: {
    categoryLabel: 'Early Emergence Uniformity',
    formula: '(2*NIR + 1 - sqrt((2*NIR + 1)^2 - 8*(NIR - Red))) / 2',
    optimalRange: '> 0.50',
    purpose: 'Auto-adjusts the soil correction factor to monitor seed germination and seedling stand uniformity.',
    optimalAdvice:
      'Uniform crop establishment across the parcel. Maintain light irrigation to protect tender feeder roots.',
    careAdvice:
      'Uneven germination or bare pockets observed. Perform gap-filling and check soil crusting in Red cells.'
  },
  gndvi: {
    categoryLabel: 'Green-Band Chlorophyll Vigor',
    formula: '(NIR - Green) / (NIR + Green)',
    optimalRange: '> 0.52',
    purpose: 'Sensitive to total leaf chlorophyll concentration using green reflectance instead of red band saturation.',
    optimalAdvice:
      'Healthy green-band photosynthetic activity. Avoid excessive nitrogen top-dressing to prevent lodging.',
    careAdvice:
      'Paling green leaf tone noticed in stressed patches. Apply foliar seaweed/humic extract or basal organic N.'
  },
  ndre: {
    categoryLabel: 'Red-Edge Nitrogen Reserve',
    formula: '(NIR - RedEdge1) / (NIR + RedEdge1)',
    optimalRange: '> 0.38',
    purpose: 'Penetrates upper leaves to measure mid- and late-season crop nitrogen reserves via Red-Edge Band 5.',
    optimalAdvice:
      'Nitrogen reserve is adequate for grain/boll filling. Continue split neem-coated urea reduction plan.',
    careAdvice:
      'Nitrogen deficit indicated in Orange/Red cells. Target spot-application of enriched FYM or 1% urea spray.'
  },
  ciGreen: {
    categoryLabel: 'Leaf Chlorophyll Concentration',
    formula: '(NIR / Green) - 1',
    optimalRange: '> 2.50',
    purpose: 'Directly scales linearly with total chlorophyll content per unit leaf area in green canopies.',
    optimalAdvice:
      'Rich chlorophyll density supporting high carbon fixation. Keep rhizosphere moist for nutrient uptake.',
    careAdvice:
      'Chlorophyll depletion detected. Inspect feeder roots and apply micronutrient chelate (Fe/Zn/Mg) foliar feed.'
  },
  ciRedEdge: {
    categoryLabel: 'Early Chlorosis Detector',
    formula: '(NIR / RedEdge1) - 1',
    optimalRange: '> 2.20',
    purpose: 'Detects subtle red-edge inflection shifts caused by hidden nutrient hunger before visible yellowing.',
    optimalAdvice:
      'Nutrient uptake efficiency is high across the plot. Maintain current organic fertility schedule.',
    careAdvice:
      'Early nutrient stress flagged in weak pockets. Prioritize balanced NPK + bio-fertilizer drenching there.'
  },
  mtci: {
    categoryLabel: 'Canopy Chlorophyll Nutrition',
    formula: '(RedEdge2 - RedEdge1) / (RedEdge1 - Red)',
    optimalRange: '> 2.40',
    purpose: 'Tracks steep red-edge chlorophyll gradient across multi-layered crops cleanly.',
    optimalAdvice:
      'Strong chlorophyll gradient in upper and mid leaves. Crop is well buffered against vegetative decline.',
    careAdvice:
      'Flattening red-edge slope in stressed sub-zones. Review potassium and nitrogen availability in root zone.'
  },
  mcari: {
    categoryLabel: 'Pigment Light Absorption',
    formula: '[(RedEdge1 - Red) - 0.2*(RedEdge1 - Green)] * (RedEdge1 / Red)',
    optimalRange: '> 0.40',
    purpose: 'Isolates chlorophyll light-absorption depth independent of background leaf area index variations.',
    optimalAdvice:
      'Active photosynthetic pigment absorption. No leaf necrosis or micronutrient bleaching detected.',
    careAdvice:
      'Reduced pigment absorption in Red zones. Check for sucking pests, fungal spots, or iron chlorosis.'
  },
  ndmi: {
    categoryLabel: 'Leaf & Root-Zone Hydration',
    formula: '(NIR - SWIR1) / (NIR + SWIR1)',
    optimalRange: '> 0.20',
    purpose: 'Detects internal leaf water content using Short-Wave Infrared (SWIR1) water-absorption response.',
    optimalAdvice:
      'Plant tissues are turgid and well hydrated. Continue precision drip or AWD irrigation scheduling.',
    careAdvice:
      'Leaf water deficit emerging in Orange/Red cells. Irrigate in cool morning/evening hours and apply mulch.'
  },
  msi: {
    categoryLabel: 'Canopy Water Stress (Lower = Better)',
    formula: 'SWIR1 / NIR',
    optimalRange: '< 0.90 (Low Stress)',
    purpose: 'Inverse moisture stress metric: values rise sharply when leaves lose cellular water.',
    optimalAdvice:
      'Low moisture stress (< 0.90). Stomata remain open for active CO2 assimilation and growth.',
    careAdvice:
      'Elevated water stress (> 0.90) in stressed sectors. Check clogged drip emitters or compacted bund edges.'
  },
  cwsi: {
    categoryLabel: 'Thermal Drought Stress (Lower = Better)',
    formula: '(CanopyTemp - Twet) / (Tdry - Twet)',
    optimalRange: '< 0.35 (Cool Canopy)',
    purpose: 'Measures evaporative leaf cooling efficiency relative to wet and dry thermal baselines.',
    optimalAdvice:
      'Canopy transpiration cooling is healthy. Plants are not suffering midday thermal wilt.',
    careAdvice:
      'High leaf temperature stress detected. Schedule supplemental irrigation and maintain residue soil cover.'
  },
  vhi: {
    categoryLabel: 'Combined Drought & Health Index',
    formula: '0.5 * VCI + 0.5 * TCI',
    optimalRange: '> 0.60',
    purpose: 'Combines long-term vegetation condition (VCI) and thermal comfort (TCI) to score drought resilience.',
    optimalAdvice:
      'Favorable agro-climatic balance supporting reliable yield and sustained soil carbon buildup.',
    careAdvice:
      'Drought vulnerability detected in Red sectors. Retain soil moisture with zero-till mulching and biochar.'
  }
};

function renderPlotMapGraphicDataUrl(
  plot: Plot,
  veg: PlotVegetationSummary,
  activeLayer: PlotMapLayer,
  indexPosition?: number
): string | null {
  if (typeof document === 'undefined') return null;

  const width = 1040;
  const height = 540;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Satellite-style dark earth & field terrain background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0f1c18');
  bgGrad.addColorStop(0.55, '#172821');
  bgGrad.addColorStop(1, '#121d24');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle surrounding agricultural field grid lines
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

  // Extract boundary polygon & bounding box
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

  // Preserve metric aspect ratio at ~11N latitude
  const cosLat = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const worldW = lngSpan * cosLat;
  const worldH = latSpan;
  const scale = Math.min(drawW / worldW, drawH / worldH);
  const renderW = worldW * scale;
  const renderH = worldH * scale;
  const offsetX = padLeft + (drawW - renderW) / 2;
  const offsetY = padTop + (drawH - renderH) / 2;

  const project = (lat: number, lng: number): [number, number] => {
    const x = offsetX + ((lng - minLng) * cosLat) * scale;
    const y = offsetY + (maxLat - lat) * scale;
    return [x, y];
  };

  const isIdx = REMOTE_SENSING_MAP_KEYS.includes(activeLayer as RemoteSensingMapLayerKey);
  const activeKey = isIdx ? (activeLayer as RemoteSensingMapLayerKey) : null;
  const idxSummary = activeKey ? veg.indexSummaries[activeKey] : null;

  // 2. Render differentiated intra-field sub-cells (or outline-only fill)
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

      // Label sub-cell with value at cell centroid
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

  // 3. Crisp outer parcel boundary + vertex pins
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

  // 4. Coordinate Annotations on Frame Corners
  ctx.font = '11px monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'left';
  ctx.fillText(`NW ${maxLat.toFixed(5)}N, ${minLng.toFixed(5)}E`, 18, height - 62);
  ctx.textAlign = 'right';
  ctx.fillText(`SE ${minLat.toFixed(5)}N, ${maxLng.toFixed(5)}E`, width - 18, height - 62);

  // 5. Top HUD Pill
  ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
  ctx.fillRect(16, 14, width - 32, 42);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(16, 14, width - 32, 42);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const indexPrefix = typeof indexPosition === 'number' ? `[${indexPosition}/14] ` : '';
  const layerLabel = idxSummary
    ? `${indexPrefix}LAYER: ${idxSummary.code} (${idxSummary.name}) | MEAN: ${idxSummary.meanValue}`
    : `ACTIVE LAYER: YIELD & VEGETATION DIFFERENTIATION | MEAN NDVI: ${veg.meanNdvi}`;
  ctx.fillText(`${plot.plotCode} (${plot.areaHa.toFixed(2)} Ha)   •   ${layerLabel}`, 30, 35);

  // North Arrow Badge (Top Right inside canvas below HUD)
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

  // 6. Bottom Legend Bar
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
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 12, height - 31);
  };

  drawLegendItem(34, '#22c55e', `GREEN = Higher Yield / Optimal (${highPct}%)`);
  drawLegendItem(365, '#f97316', `ORANGE = Lower Yield / Moderate (${lowPct}%)`);
  drawLegendItem(700, '#ef4444', `RED = Very Poor / Stressed (${poorPct}%)`);

  return canvas.toDataURL('image/png');
}

export function generateFarmerFieldSatellitePdf(input: FarmerSatelliteReportInput): jsPDF {
  const { plot, farmerName, landReport, advisory, carbonAccrualTco2e = 18.42 } = input;
  const veg = computePlotVegetationZones(plot, 5);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const today = new Date().toISOString().split('T')[0];
  const totalPages = REMOTE_SENSING_MAP_KEYS.length; // Exactly 14 pages for 14 indices
  const cad = plot.cadastral;
  const acres = (plot.areaHa * 2.47105).toFixed(2);
  const estIncomeInr = Math.round(carbonAccrualTco2e * 1200).toLocaleString('en-IN');
  const soil = landReport?.soil;
  const water = landReport?.waterIrrigation;

  const drawPageFrame = (pageNum: number, indexCode: string, indexTitle: string) => {
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1.0);
    doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

    // Emerald Header Bar
    doc.setFillColor(6, 78, 59);
    doc.rect(10, 10, pageWidth - 20, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(
      `ENVIWRAP SATELLITE REPORT — INDEX ${pageNum} OF ${totalPages}: ${indexCode} (${indexTitle})`,
      15,
      18.2
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(167, 243, 208);
    doc.text(
      `FARMER: ${farmerName}   |   PARCEL: ${plot.plotCode} (${plot.areaHa.toFixed(2)} Ha / ${acres} Ac)   |   DATE: ${today}`,
      15,
      25
    );

    // Footer Bar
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

  // Compute reference baseline interpretations for each index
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

  // Render 14 dedicated pages — 1 satellite index + its rendered map view per page
  REMOTE_SENSING_MAP_KEYS.forEach((key, idx) => {
    const pageNum = idx + 1;
    if (idx > 0) doc.addPage();

    const summary = veg.indexSummaries[key];
    const meta = baselineMeta[key];
    const detail = INDEX_DETAILS[key];
    const indexMapImage = renderPlotMapGraphicDataUrl(plot, veg, key, pageNum);

    drawPageFrame(pageNum, summary.code, summary.name);

    // Determine dominant status & colors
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

    // Compute min & max across spatial zones for this index
    const zoneVals = veg.zones.map(z => z.indices[key]?.value ?? summary.meanValue);
    const minZoneVal = zoneVals.length > 0 ? Math.min(...zoneVals) : summary.meanValue;
    const maxZoneVal = zoneVals.length > 0 ? Math.max(...zoneVals) : summary.meanValue;

    // 1. Index Specification & Parcel Summary Card (y: 34..64)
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

    // Right-hand KPI Pill Box for this index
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

    // 2. Embedded Spatial Map View Specifically for THIS Index (y: 68..170)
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

    // 3. 3-Card Traffic-Light Spatial Split for THIS Index (y: ~173.5..192.5)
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

    // 4. Diagnostic Interpretation & Actionable Recommendations (y: ~195.5..251)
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

    // 5. Ground Soil Lab, Irrigation & Carbon Verification Strip (y: ~253.5..274)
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

  const fileName = `ENVIWRAP_14_Indices_Map_Report_${plot.plotCode}_${today}.pdf`;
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
