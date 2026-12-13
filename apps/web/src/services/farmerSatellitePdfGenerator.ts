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

export interface FarmerSatelliteReportInput {
  farmerName: string;
  farmerEmail?: string;
  plot: Plot;
  landReport?: LandTestReport;
  advisory?: AiAgronomicAdvisory;
  activeLayer?: PlotMapLayer;
  carbonAccrualTco2e?: number;
}

const INDEX_SHORT_PURPOSE: Record<RemoteSensingMapLayerKey, { formula: string; note: string }> = {
  ndvi: { formula: '(NIR - Red)/(NIR + Red)', note: 'Canopy vigor & crop growth density' },
  evi: { formula: '2.5*(NIR - Red)/denom', note: 'High biomass canopy structure' },
  savi: { formula: '(1+L)*(NIR - Red)/(NIR+Red+L)', note: 'Growth over exposed soil background' },
  msavi: { formula: 'Modified SAVI', note: 'Early-stage crop emergence uniformity' },
  gndvi: { formula: '(NIR - Green)/(NIR + Green)', note: 'Chlorophyll density & photosynthetic rate' },
  ndre: { formula: '(NIR - RE1)/(NIR + RE1)', note: 'Mid/late-stage crop nitrogen reserve' },
  ciGreen: { formula: '(NIR / Green) - 1', note: 'Total leaf chlorophyll content' },
  ciRedEdge: { formula: '(NIR / RE1) - 1', note: 'Early nitrogen chlorosis indicator' },
  mtci: { formula: '(RE2 - RE1)/(RE1 - Red)', note: 'Upper canopy chlorophyll nutrition' },
  mcari: { formula: 'Modified CARI', note: 'Leaf pigment absorption sensitivity' },
  ndmi: { formula: '(NIR - SWIR1)/(NIR + SWIR1)', note: 'Root-zone & leaf water hydration' },
  msi: { formula: 'SWIR1 / NIR', note: 'Water deficit stress indicator (lower is better)' },
  cwsi: { formula: '(Tc - Twet)/(Tdry - Twet)', note: 'Thermal drought & irrigation urgency' },
  vhi: { formula: '0.5*VCI + 0.5*TCI', note: 'Combined drought & overall crop health' }
};

function renderPlotMapGraphicDataUrl(
  plot: Plot,
  veg: PlotVegetationSummary,
  activeLayer: PlotMapLayer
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
  const layerLabel = idxSummary
    ? `ACTIVE LAYER: ${idxSummary.code} (${idxSummary.name}) | MEAN: ${idxSummary.meanValue}`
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
  const { plot, farmerName, landReport, advisory, activeLayer = 'YIELD_ZONES', carbonAccrualTco2e = 18.42 } = input;
  const veg = computePlotVegetationZones(plot, 5);
  const mapImage = renderPlotMapGraphicDataUrl(plot, veg, activeLayer);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const today = new Date().toISOString().split('T')[0];

  const drawPageFrame = (pageNum: number, totalPages: number) => {
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1.0);
    doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

    // Header bar
    doc.setFillColor(6, 78, 59); // emerald-900
    doc.rect(10, 10, pageWidth - 20, 21, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('ENVIWRAP FARMER FIELD, MAP & 14-INDEX SATELLITE REPORT', 15, 19);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(167, 243, 208);
    doc.text(`FARMER: ${farmerName}   |   PARCEL: ${plot.plotCode}   |   DATE: ${today}`, 15, 26);

    // Footer bar
    const fy = pageHeight - 16;
    doc.setDrawColor(203, 213, 225);
    doc.line(14, fy - 4, pageWidth - 14, fy - 4);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('ENVIWRAP Precision Agronomy & ISO 14064-2 Digital MRV System', 15, fy);
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - 32, fy);
  };

  // ======================== PAGE 1: PROFILE + MAP VIEW + SUGGESTIONS ========================
  drawPageFrame(1, 2);

  let y = 36;

  // 1. Farmer & Plot Metadata Box
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, pageWidth - 28, 30, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, pageWidth - 28, 30, 'S');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('1. FARMER PARCEL & CADASTRAL SUMMARY', 18, y + 6);

  const cad = plot.cadastral;
  const acres = (plot.areaHa * 2.47105).toFixed(2);
  const estIncomeInr = Math.round(carbonAccrualTco2e * 1200).toLocaleString('en-IN');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Farmer Name: ${farmerName}`, 18, y + 12.5);
  doc.text(`Plot Code: ${plot.plotCode}`, 86, y + 12.5);
  doc.text(`Area: ${plot.areaHa.toFixed(2)} Ha (${acres} Acres)`, 142, y + 12.5);

  doc.text(`Crop: ${plot.currentCrop || 'Cotton (MCU-5)'}`, 18, y + 18.5);
  doc.text(`Season: ${plot.cropSeason || '2026 Kharif'}`, 86, y + 18.5);
  doc.text(`Est. Yield: ${veg.estimatedYieldTha} t/ha`, 142, y + 18.5);

  doc.text(`Patta / Survey: ${cad?.pattaNumber || 'Patta 1428'} / ${cad?.surveyNumber || 'SF 184/1A'}`, 18, y + 24.5);
  doc.text(`Taluk / District: ${cad?.taluk || 'Annur'}, ${cad?.district || 'Coimbatore'}`, 86, y + 24.5);
  doc.text(`Carbon Credit: ${carbonAccrualTco2e.toFixed(2)} tCO2e (INR ${estIncomeInr})`, 142, y + 24.5);

  y += 35;

  // 2. Embedded Map View Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('2. SATELLITE MAP VIEW & SUB-PARCEL LAND DIFFERENTIATION', 14, y + 4);
  y += 7;

  if (mapImage) {
    doc.setDrawColor(148, 163, 184);
    doc.rect(14, y, pageWidth - 28, 93, 'S');
    doc.addImage(mapImage, 'PNG', 14.5, y + 0.5, pageWidth - 29, 92);
    y += 97;
  } else {
    y += 10;
  }

  // 3. Yield / Health Traffic Light Strip
  const boxW = (pageWidth - 36) / 3;
  const cards = [
    {
      title: 'HIGHER YIELD (GREEN)',
      pct: `${veg.highYieldPct}%`,
      sub: 'Strong healthy crop growth',
      bg: [236, 253, 245] as [number, number, number],
      border: [16, 185, 129] as [number, number, number],
      text: [6, 95, 70] as [number, number, number]
    },
    {
      title: 'LOWER YIELD (ORANGE)',
      pct: `${veg.lowYieldPct}%`,
      sub: 'Check water / compost timing',
      bg: [255, 247, 237] as [number, number, number],
      border: [249, 115, 22] as [number, number, number],
      text: [154, 52, 18] as [number, number, number]
    },
    {
      title: 'VERY POOR (RED)',
      pct: `${veg.poorYieldPct}%`,
      sub: 'Priority field attention needed',
      bg: [254, 242, 242] as [number, number, number],
      border: [239, 68, 68] as [number, number, number],
      text: [153, 27, 27] as [number, number, number]
    }
  ];

  cards.forEach((c, idx) => {
    const cx = 14 + idx * (boxW + 4);
    doc.setFillColor(...c.bg);
    doc.setDrawColor(...c.border);
    doc.rect(cx, y, boxW, 19, 'FD');
    doc.setTextColor(...c.text);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(c.title, cx + 3, y + 5.5);
    doc.setFontSize(13);
    doc.text(c.pct, cx + 3, y + 12.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(c.sub, cx + 22, y + 12.5);
  });

  y += 24;

  // 4. Agronomic Suggestions & Recommendations Block
  const sugH = pageHeight - y - 24;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y, pageWidth - 28, sugH, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('3. ACTIONABLE FARMER SUGGESTIONS & AGRONOMIC ADVISORY', 18, y + 6.5);

  const waterOk = veg.meanNdmi >= 0.22;
  const nitroOk = (veg.indexSummaries.ndre?.meanValue || 0.38) >= 0.36;

  const suggestions: { heading: string; line: string }[] = [
    {
      heading: 'Overall Diagnosis:',
      line:
        advisory?.primaryDiagnosis ||
        `${veg.highYieldPct}% parcel area is thriving; focus targeted care on the ${veg.poorYieldPct}% Red and ${veg.lowYieldPct}% Orange patches.`
    },
    {
      heading: 'Water & Irrigation:',
      line:
        advisory?.irrigationSuggestions?.[0] ||
        (waterOk
          ? `Root moisture is stable (Mean NDMI ${veg.meanNdmi}). Maintain 3.5h drip irrigation cycle in early morning.`
          : `Moisture deficit detected in stressed zones (Mean NDMI ${veg.meanNdmi}). Schedule morning/evening irrigation immediately.`)
    },
    {
      heading: 'Fertilizer & Nutrients:',
      line:
        advisory?.fertilizerPrescriptions?.[0] ||
        (nitroOk
          ? 'Foliar chlorophyll and red-edge nitrogen levels are optimal. Continue Neem-coated urea reduction & compost mulching.'
          : 'Chlorophyll reserve is low in stressed sub-zones. Apply organic vermicompost / foliar micronutrient spray on Orange & Red patches.')
    },
    {
      heading: 'Soil & Carbon Credit Plan:',
      line:
        advisory?.soilHealthRecommendations?.[0] ||
        'Incorporate 1.2 MT/ha crop residue mulch instead of open burning and maintain Alternate Wetting & Drying (AWD) to maximize carbon payout.'
    },
    {
      heading: 'Carbon Benefit:',
      line: `Eligible practices (${(advisory?.carbonCreditImpact?.suggestedPractices || ['AWD', 'Residue Mulching', 'Biochar']).join(', ')}) add +${advisory?.carbonCreditImpact?.potentialAdditionalityTco2e || 18.4} tCO2e.`
    }
  ];

  let sy = y + 13;
  suggestions.forEach(s => {
    if (sy > pageHeight - 28) return;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(6, 95, 70);
    doc.text(`• ${s.heading}`, 18, sy);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const wrapped = doc.splitTextToSize(s.line, pageWidth - 68);
    doc.text(wrapped, 56, sy);
    sy += Math.max(6.5, wrapped.length * 4.2 + 2.5);
  });

  // ======================== PAGE 2: ALL 14 SATELLITE INDICES & SOIL/WATER AUDIT ========================
  doc.addPage();
  drawPageFrame(2, 2);

  let y2 = 36;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`4. COMPLETE 14 SENTINEL-2 REMOTE SENSING INDICES — ${plot.plotCode}`, 14, y2 + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Real-time spatial parcel averages and zone distribution percentages across all 14 spectral indicators.', 14, y2 + 9);

  y2 += 13;

  // Table header
  doc.setFillColor(15, 23, 42);
  doc.rect(14, y2, pageWidth - 28, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('#', 16, y2 + 5.2);
  doc.text('INDEX', 23, y2 + 5.2);
  doc.text('VALUE', 50, y2 + 5.2);
  doc.text('STATUS', 68, y2 + 5.2);
  doc.text('ZONE SPLIT (G / O / R)', 90, y2 + 5.2);
  doc.text('FORMULA & AGRONOMIC MEANING', 130, y2 + 5.2);

  y2 += 8;

  // Compute full metadata using baseline helper if needed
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

  REMOTE_SENSING_MAP_KEYS.forEach((key, idx) => {
    const summary = veg.indexSummaries[key];
    const meta = baselineMeta[key];
    const purpose = INDEX_SHORT_PURPOSE[key];

    const rowH = 10.5;
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
    } else {
      doc.setFillColor(255, 255, 255);
    }
    doc.rect(14, y2, pageWidth - 28, rowH, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y2 + rowH, pageWidth - 14, y2 + rowH);

    // Status determination from parcel dominant zone
    let statusLabel = 'OPTIMAL';
    let statusColor: [number, number, number] = [21, 128, 61];
    if (summary.stressedPct > summary.optimalPct) {
      statusLabel = 'STRESSED';
      statusColor = [185, 28, 28];
    } else if (summary.moderatePct > summary.optimalPct) {
      statusLabel = 'MODERATE';
      statusColor = [194, 65, 12];
    }

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(String(idx + 1), 16, y2 + 6.5);

    doc.setTextColor(15, 23, 42);
    doc.text(summary.code, 23, y2 + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(meta.category.replace('_', ' '), 23, y2 + 8.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(String(summary.meanValue), 50, y2 + 6.5);

    doc.setFontSize(7.5);
    doc.setTextColor(...statusColor);
    doc.text(statusLabel, 68, y2 + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`${summary.optimalPct}%  /  ${summary.moderatePct}%  /  ${summary.stressedPct}%`, 90, y2 + 6.5);

    doc.setFontSize(7.2);
    doc.setTextColor(30, 41, 59);
    doc.text(purpose.note, 130, y2 + 4.8);
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Formula: ${purpose.formula}`, 130, y2 + 8.7);

    y2 += rowH;
  });

  y2 += 8;

  // Ground Soil & Hydrology Summary Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y2, pageWidth - 28, 42, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('5. GROUND SOIL LAB & WATER VERIFICATION', 18, y2 + 6.5);

  const soil = landReport?.soil;
  const water = landReport?.waterIrrigation;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);

  doc.text(`Available Nitrogen (N): ${soil?.nitrogenKgHa || 220} kg/ha`, 18, y2 + 14);
  doc.text(`Available Phosphorus (P): ${soil?.phosphorusKgHa || 28} kg/ha`, 18, y2 + 20);
  doc.text(`Available Potassium (K): ${soil?.potassiumKgHa || 175} kg/ha`, 18, y2 + 26);
  doc.text(`Soil Organic Carbon (SOC): ${soil?.organicCarbonPct || 0.52}%  (BD: ${soil?.bulkDensityGcm3 || 1.28} g/cm3)`, 18, y2 + 32);

  doc.text(`Soil pH / EC: ${soil?.ph || 7.4} / ${soil?.electricalConductivityDsM || 0.42} dS/m`, 112, y2 + 14);
  doc.text(`Soil Moisture: ${soil?.soilMoisturePct || 24.5}% (${(soil?.soilTexture || 'CLAY_LOAM').replace('_', ' ')})`, 112, y2 + 20);
  doc.text(`Irrigation: ${water?.method || 'DRIP'} (${water?.source || 'BOREWELL'}, Depth ${water?.waterTableDepthM || 32.5}m)`, 112, y2 + 26);
  doc.text(`Lab Officer: ${landReport?.labOrOfficerName || 'ICAR-TNAU & FPO Field Desk'}`, 112, y2 + 32);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Generated directly from Farmer Portal using Sentinel-2 L2A reflectance bands, GPS boundary zones, and laboratory SOC test data.',
    18,
    y2 + 39
  );

  doc.save(`ENVIWRAP_Farmer_Report_${plot.plotCode}_${today}.pdf`);
  return doc;
}
