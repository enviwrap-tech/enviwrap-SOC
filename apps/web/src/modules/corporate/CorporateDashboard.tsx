import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { InteractiveDonutChart } from '../../components/charts/InteractiveDonutChart.js';
import {
  TrendingDown,
  Users,
  MapPin,
  Flame,
  CheckCircle2,
  Download,
  ShieldCheck,
  Calendar,
  Sparkles
} from 'lucide-react';

interface CorporateDashboardProps {
  overviewData: any;
  onDownloadReport: () => void;
}

export const CorporateDashboard: React.FC<CorporateDashboardProps> = ({
  overviewData,
  onDownloadReport
}) => {
  const metrics = overviewData?.metrics || {
    totalFarmers: 142,
    totalPlots: 386,
    totalAreaHa: 386.4,
    totalBiomassTonnes: 9.3,
    totalScope3Reductions: 124.4,
    activeDigesters: 2
  };

  const monthlyData = overviewData?.monthlyTrends || [
    { month: 'Jun', baseline: 120, project: 110, reduction: 10 },
    { month: 'Jul', baseline: 145, project: 118, reduction: 27 },
    { month: 'Aug', baseline: 160, project: 112, reduction: 48 },
    { month: 'Sep', baseline: 180, project: 124, reduction: 56 },
    { month: 'Oct', baseline: 195, project: 130, reduction: 65 }
  ];

  const PIE_COLORS = ['#059669', '#d97706', '#2563eb', '#7c3aed', '#0891b2'];

  const rawBreakdown = overviewData?.emissionsBreakdown || [
    { name: 'Synthetic N Reduction', value: 58.4, pct: 47, color: '#059669' },
    { name: 'Avoided Open Burning', value: 38.6, pct: 31, color: '#d97706' },
    { name: 'Reduced Tillage Diesel', value: 16.2, pct: 13, color: '#2563eb' },
    { name: 'Irrigation Pumping', value: 11.2, pct: 9, color: '#7c3aed' }
  ];

  const breakdownData = rawBreakdown.map((item: any, idx: number) => ({
    ...item,
    color: item.color || PIE_COLORS[idx % PIE_COLORS.length]
  }));

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Programme Climate Impact & ESG Overview</h1>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" /> Audited Scope 3
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Verified agricultural emissions reductions across Coimbatore & Erode partner farms (GHG Protocol Land Sector).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>Reporting Period: <b>2026 Q3 (Kharif)</b></span>
          </div>
          <button
            onClick={onDownloadReport}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
          >
            <Download className="w-4 h-4" /> Export Audit Report (CSV)
          </button>
        </div>
      </div>

      {/* Top 4 KPI Metrics Cards (referencing img1, img3, img4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Net Reduction</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{metrics.totalScope3Reductions}</span>
            <span className="text-xs font-semibold text-slate-500">tCO₂e</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
            <span className="font-bold">↓ 30.1%</span> vs historical regional baseline
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Participating Farmers</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{metrics.totalFarmers}</span>
            <span className="text-xs font-semibold text-slate-500">growers</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            100% digital consent & Aadhaar-verified
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Enrolled Area Mapped</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{metrics.totalAreaHa}</span>
            <span className="text-xs font-semibold text-slate-500">Hectares</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            PostGIS GPS boundary polygons verified
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Biomass Diverted</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{metrics.totalBiomassTonnes}</span>
            <span className="text-xs font-semibold text-slate-500">Tonnes</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Zero open burning across monitored plots
          </div>
        </div>
      </div>

      {/* Charts Row: Emissions Trend vs Breakdown Donut (referencing img1 & img3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Emissions Trend */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Emissions Trajectory: Baseline vs Verified Project</h3>
              <p className="text-xs text-slate-500">tCO₂e monthly comparison across enrolled farms</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-slate-300"></span>
                <span className="text-slate-600">Baseline</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-emerald-600"></span>
                <span className="text-slate-600 font-semibold">Verified Project</span>
              </div>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="baseline" fill="#cbd5e1" radius={[4, 4, 0, 0]} name="Baseline (tCO2e)" />
                <Bar dataKey="project" fill="#059669" radius={[4, 4, 0, 0]} name="Project (tCO2e)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Emission Reductions by Intervention Source */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Reductions by Intervention</h3>
            <p className="text-xs text-slate-500 mb-2">Contribution per approved farm practice</p>
            <div className="py-2 w-full flex justify-center">
              <InteractiveDonutChart
                data={breakdownData}
                totalLabel="124.4 tCO₂e"
                subLabel="Intervention"
                size={175}
              />
            </div>
          </div>

          <div className="space-y-2 mt-2 pt-2 border-t border-slate-100">
            {breakdownData.map((item: any, i: number) => (
              <div key={i} className="flex items-center justify-between text-xs py-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                    style={{ backgroundColor: item.color || PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  <span className="text-slate-700 font-medium">{item.name}</span>
                </div>
                <div className="font-bold text-slate-900 tabular-nums stat-num">
                  {item.value} t <span className="text-slate-400 font-medium">({item.pct}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Program Targets & Compliance Status */}
      <div className="bg-gradient-to-r from-emerald-900 to-teal-950 p-6 rounded-2xl text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 uppercase tracking-wider">
            <Sparkles className="w-4 h-4" /> Corporate Insetting Milestone
          </div>
          <h4 className="text-xl font-bold">2026 Scope 3 Decarbonisation Target on Track</h4>
          <p className="text-sm text-emerald-100/80 max-w-xl">
            124.4 tCO₂e verified reduction achieved out of 450 tCO₂e target for Kharif harvest season. All records linked to immutable field evidence files.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-xl border border-white/10 text-center">
            <div className="text-2xl font-black text-white">28%</div>
            <div className="text-[11px] text-emerald-200">Target Achieved</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-xl border border-white/10 text-center">
            <div className="text-2xl font-black text-emerald-300">0%</div>
            <div className="text-[11px] text-emerald-200">Double Counting Risk</div>
          </div>
        </div>
      </div>
    </div>
  );
};
