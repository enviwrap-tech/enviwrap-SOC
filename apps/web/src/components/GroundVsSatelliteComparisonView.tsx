import React, { useState } from 'react';
import {
  Sparkles,
  Scale,
  Satellite,
  TestTube,
  CheckCircle2,
  AlertTriangle,
  Droplets,
  Sprout,
  TrendingUp,
  FileText,
  ShieldCheck,
  BrainCircuit,
  ArrowRight,
  Info,
  Calendar,
  Layers
} from 'lucide-react';
import {
  GroundVsSatelliteComparison,
  AiAgronomicAdvisory,
  LandTestReport,
  AllRemoteSensingIndices
} from '@enviwrap/shared-types';

interface GroundVsSatelliteComparisonViewProps {
  comparison: GroundVsSatelliteComparison;
  advisory: AiAgronomicAdvisory;
  landReport?: LandTestReport;
  indices?: AllRemoteSensingIndices;
  onOpenNewTestModal?: () => void;
}

export const GroundVsSatelliteComparisonView: React.FC<GroundVsSatelliteComparisonViewProps> = ({
  comparison,
  advisory,
  landReport,
  indices,
  onOpenNewTestModal
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'AGREEMENT' | 'DISCREPANCIES'>('ALL');

  const isHealthy = comparison.healthStatus === 'OPTIMAL';
  const isDroughtRisk = comparison.healthStatus === 'DROUGHT_RISK';
  const isChlorosis = comparison.healthStatus === 'CHLOROSIS_STRESS';

  return (
    <div className="space-y-6">
      {/* Top Banner: Ground-Sat Dual Fusion Metric Header */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                <Scale className="w-4 h-4" />
              </span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700">
                Ground-Truth vs. Spaceborne Sentinel-2 Fusion Engine
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Land Verification & Comparison Analysis
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Evaluating physical on-farm laboratory tests (soil NPK/SOC, root moisture, irrigation pumping) against 10m multispectral satellite reflectance bands to verify agronomic health and carbon credit additionality.
            </p>
          </div>

          {/* Overall Agreement Score Meter */}
          <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 shrink-0">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-slate-200 flex items-center justify-center border-t-emerald-600 border-r-emerald-500">
                <span className="font-extrabold text-lg text-slate-900">
                  {comparison.overallAgreementPct}%
                </span>
              </div>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Ground-Sat Alignment Score
              </span>
              <span className="text-xs font-extrabold text-emerald-700 block mt-0.5">
                High Sensor Correlation
              </span>
              <span className="text-[10px] text-slate-500 block">
                Plot {comparison.plotCode} • {comparison.farmerName}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Summary Pill Bar */}
        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-semibold border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Assessed: {comparison.evaluationDate}</span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold border ${
              isHealthy
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : isDroughtRisk
                ? 'bg-red-50 text-red-800 border-red-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Health Status: {comparison.healthStatus.replace('_', ' ')}</span>
          </div>

          {comparison.discrepancies.length > 0 ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>{comparison.discrepancies.length} Discrepancy Alert Flagged</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Zero Anomalies Flagged</span>
            </div>
          )}

          {onOpenNewTestModal && (
            <button
              onClick={onOpenNewTestModal}
              className="ml-auto px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              + Record Ground Test
            </button>
          )}
        </div>
      </div>

      {/* Discrepancy Callout if present */}
      {comparison.discrepancies.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-xs text-amber-900 uppercase tracking-wider">
              Verification Discrepancy Detected
            </h4>
            <ul className="list-disc list-inside text-xs text-amber-800 space-y-0.5">
              {comparison.discrepancies.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Side-by-Side Parameter Comparison Matrix */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            <span>Parameter-by-Parameter Ground vs Space Matrix</span>
          </h3>
          <span className="text-[11px] text-slate-500 font-semibold">
            5 Critical Agronomic Dimensions
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/60 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-6 py-3.5">Agronomic Dimension</th>
                <th className="px-6 py-3.5 text-emerald-900 bg-emerald-50/40">
                  Ground-Truth Field Test
                </th>
                <th className="px-6 py-3.5 text-blue-900 bg-blue-50/40">
                  Copernicus Satellite Multi-Index
                </th>
                <th className="px-6 py-3.5 text-center">Agreement</th>
                <th className="px-6 py-3.5">Analytical Variance & Sensor Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {comparison.parameters.map((param, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900 text-xs">
                    {param.parameter}
                  </td>
                  <td className="px-6 py-4 bg-emerald-50/20 font-medium text-slate-800">
                    <div>{param.groundValue}</div>
                    <span
                      className={`inline-block mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        param.groundStatus === 'GOOD'
                          ? 'bg-emerald-100 text-emerald-800'
                          : param.groundStatus === 'MODERATE'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {param.groundStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 bg-blue-50/20 font-medium text-slate-800">
                    <div className="font-mono text-xs">{param.satelliteIndicator}</div>
                    <span
                      className={`inline-block mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        param.satelliteStatus === 'GOOD'
                          ? 'bg-blue-100 text-blue-800'
                          : param.satelliteStatus === 'MODERATE'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {param.satelliteValue}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="font-mono font-bold text-xs bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                      {param.agreementScorePct}%
                    </span>
                  </td>
                  <td className="px-6 py-4 text-[11px] text-slate-600 leading-relaxed max-w-xs">
                    {param.varianceNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI AGRONOMIC ADVISORY MODEL SECTION (The User Request) */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 text-slate-900 space-y-6 border border-slate-200">
        {/* AI Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-emerald-700" />
              <span className="text-xs font-mono tracking-wider text-emerald-700 uppercase font-bold">
                {advisory.aiModelName}
              </span>
            </div>
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900">
              AI Agronomic Advisory & Field Suggestions
            </h3>
            <p className="text-xs text-slate-500">
              Combining ground laboratory chemistry with spaceborne 14-index spectral signatures.
            </p>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-500 block font-bold uppercase">Confidence</span>
              <span className="font-mono text-base font-extrabold text-emerald-700">
                {advisory.modelConfidencePct}%
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-500 block font-bold uppercase">Stress Index</span>
              <span className="font-mono text-sm font-bold text-slate-800 block mt-0.5">
                {advisory.stressLevel}
              </span>
            </div>
          </div>
        </div>

        {/* Primary Diagnosis Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
          <div>
            <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider block">
              Field Agronomy Assessment
            </span>
            <span className="text-sm font-bold text-slate-900">
              {advisory.primaryDiagnosis}
            </span>
          </div>
        </div>

        {/* 4 Clean White Actionable Farm Management Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sky-700 pb-2 border-b border-slate-200">
              <Droplets className="w-4 h-4" />
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                1. Irrigation & Water Management
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-slate-700">
              {advisory.irrigationSuggestions.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Card 2 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 pb-2 border-b border-slate-200">
              <Sprout className="w-4 h-4" />
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                2. Fertilizer & Nutrient Management
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-slate-700">
              {advisory.fertilizerPrescriptions.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Card 3 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-700 pb-2 border-b border-slate-200">
              <TestTube className="w-4 h-4" />
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                3. Soil Organic Carbon & Soil Health
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-slate-700">
              {advisory.soilHealthRecommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Card 4 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-emerald-700 pb-2 border-b border-slate-200">
                <TrendingUp className="w-4 h-4" />
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                  4. Yield Projection & Carbon Value
                </h4>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 block font-semibold">Predicted Yield</span>
                  <span className="font-mono text-base font-bold text-slate-900">
                    {advisory.yieldProjection.predictedYieldQtlAcre} Qtl/Ac
                  </span>
                  <span className="text-[10px] text-emerald-700 block mt-0.5">
                    ({advisory.yieldProjection.varianceVsHistoricalPct > 0 ? '+' : ''}
                    {advisory.yieldProjection.varianceVsHistoricalPct}% vs Hist)
                  </span>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 block font-semibold">Carbon Potential</span>
                  <span className="font-mono text-base font-bold text-emerald-700">
                    +{advisory.carbonCreditImpact.potentialAdditionalityTco2e} tCO₂e/ha
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Verified Insetting
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
              <span className="font-bold text-slate-900">Eligible Practices: </span>
              <span>{advisory.carbonCreditImpact.suggestedPractices.join(', ')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
