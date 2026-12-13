import React, { useState } from 'react';
import {
  ActivityRecord,
  SatelliteObservation,
  CalculationRun
} from '@enviwrap/shared-types';
import { RolePermissions } from '../../services/permissions.js';
import {
  Leaf,
  Layers,
  Calculator,
  CheckCircle2,
  Clock,
  FileText,
  AlertTriangle,
  Sparkles,
  Satellite,
  Lock
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface AgricultureViewProps {
  activities: ActivityRecord[];
  satelliteObs: SatelliteObservation[];
  calcRuns: CalculationRun[];
  permissions: RolePermissions;
  onTriggerCalculation: () => void;
  onAddActivity: () => void;
}

export const AgricultureView: React.FC<AgricultureViewProps> = ({
  activities,
  satelliteObs,
  calcRuns,
  permissions,
  onTriggerCalculation,
  onAddActivity
}) => {
  const [activeTab, setActiveTab] = useState<'PRACTICES' | 'SATELLITE' | 'CALCULATIONS'>('PRACTICES');

  const ndviChartData = satelliteObs.map(s => ({
    date: s.acquisitionDate,
    ndvi: s.meanNdvi,
    ndmi: s.meanNdmi,
    clouds: s.cloudCoveragePct
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Agricultural Scope 3 Practice Management</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Measure practice adoption, inspect Sentinel-2 vegetation health, and run auditable IPCC Tier 2 GHG reductions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={permissions.canLogPractice ? onAddActivity : undefined}
            disabled={!permissions.canLogPractice}
            className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2 ${
              permissions.canLogPractice
                ? 'bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
            title={permissions.canLogPractice ? 'Log new practice' : 'Requires Field Officer or Admin role'}
          >
            {permissions.canLogPractice ? <Leaf className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
            <span>Log Farm Practice</span>
          </button>

          <button
            onClick={permissions.canExecuteCalculation ? onTriggerCalculation : undefined}
            disabled={!permissions.canExecuteCalculation}
            className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2 ${
              permissions.canExecuteCalculation
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
            title={permissions.canExecuteCalculation ? 'Run IPCC calculation' : 'Requires MRV Analyst or Admin role'}
          >
            {permissions.canExecuteCalculation ? (
              <Calculator className="w-4 h-4 text-white" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>Execute Calculation Run</span>
          </button>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 gap-6 text-sm font-semibold text-slate-500">
        <button
          onClick={() => setActiveTab('PRACTICES')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'PRACTICES'
              ? 'border-emerald-700 text-emerald-800 font-bold'
              : 'border-transparent hover:text-slate-700'
          }`}
        >
          <Layers className="w-4 h-4" /> Practice Records ({activities.length})
        </button>

        <button
          onClick={() => setActiveTab('SATELLITE')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'SATELLITE'
              ? 'border-emerald-700 text-emerald-800 font-bold'
              : 'border-transparent hover:text-slate-700'
          }`}
        >
          <Satellite className="w-4 h-4" /> Sentinel-2 Observations ({satelliteObs.length})
        </button>

        <button
          onClick={() => setActiveTab('CALCULATIONS')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'CALCULATIONS'
              ? 'border-emerald-700 text-emerald-800 font-bold'
              : 'border-transparent hover:text-slate-700'
          }`}
        >
          <Calculator className="w-4 h-4" /> Calculation Runs ({calcRuns.length})
        </button>
      </div>

      {/* Tab 1: Practice Records Table */}
      {activeTab === 'PRACTICES' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Activity Type</th>
                  <th className="px-5 py-3.5">Plot ID</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Quantity / Intervention</th>
                  <th className="px-5 py-3.5">Evidence Status</th>
                  <th className="px-5 py-3.5">MRV Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {activities.map(act => (
                  <tr key={act.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4 font-semibold text-slate-900 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      {act.activityType}
                    </td>
                    <td className="px-5 py-4 font-mono text-slate-600">{act.plotId}</td>
                    <td className="px-5 py-4">{act.date}</td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-900">
                        {act.quantity} {act.unit}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {act.details?.fertiliserName || act.details?.tillageMethod || act.details?.residueAction || 'Standard'}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {act.evidenceFiles?.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <FileText className="w-3 h-3" /> {act.evidenceFiles.length} File(s)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          No Files
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {act.reviewStatus === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                          <Clock className="w-3.5 h-3.5" /> Pending Review
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Sentinel-2 Satellite Vegetation Timeline */}
      {activeTab === 'SATELLITE' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Sentinel-2 10m NDVI Vegetation Curve</h3>
                <p className="text-xs text-slate-500">
                  Reflectance time series (NIR - RED) / (NIR + RED) over monitored plot polygons
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span className="w-3 h-0.5 bg-emerald-600"></span> NDVI (Vegetation)
                </span>
                <span className="flex items-center gap-1.5 text-blue-700 font-semibold">
                  <span className="w-3 h-0.5 bg-blue-600"></span> NDMI (Moisture)
                </span>
              </div>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ndviChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} domain={[0, 1]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                  />
                  <Line type="monotone" dataKey="ndvi" stroke="#059669" strokeWidth={3} dot={{ r: 4 }} name="NDVI Index" />
                  <Line type="monotone" dataKey="ndmi" stroke="#2563eb" strokeWidth={2} strokeDasharray="3 3" dot={{ r: 3 }} name="NDMI Moisture" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Observations Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm">
              Ingested Optical Tile Passes
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="px-5 py-3">Acquisition Date</th>
                  <th className="px-5 py-3">Sensor / Mission</th>
                  <th className="px-5 py-3">Cloud Masking</th>
                  <th className="px-5 py-3">Valid Pixel Ratio</th>
                  <th className="px-5 py-3">Mean NDVI</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {satelliteObs.map(obs => (
                  <tr key={obs.id}>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{obs.acquisitionDate}</td>
                    <td className="px-5 py-3.5">{obs.provider} L2A</td>
                    <td className="px-5 py-3.5 font-mono">{obs.cloudCoveragePct}%</td>
                    <td className="px-5 py-3.5 font-mono">{(obs.validPixelRatio * 100).toFixed(0)}%</td>
                    <td className="px-5 py-3.5 font-bold text-emerald-700">{obs.meanNdvi}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs font-bold text-emerald-700">
                        Processed
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Calculation Runs Table */}
      {activeTab === 'CALCULATIONS' && (
        <div className="space-y-4">
          {calcRuns.map(run => (
            <div key={run.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">{run.reportingPeriod}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                    {run.id}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {run.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="text-slate-400 font-medium">Regional Baseline</div>
                  <div className="text-lg font-bold text-slate-800 mt-0.5">{run.baselineTotalTco2e} tCO₂e</div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="text-slate-400 font-medium">Verified Project Emissions</div>
                  <div className="text-lg font-bold text-slate-800 mt-0.5">{run.projectTotalTco2e} tCO₂e</div>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                  <div className="text-emerald-700 font-semibold">Net Scope 3 Reduction</div>
                  <div className="text-lg font-black text-emerald-800 mt-0.5">
                    {run.netReductionTco2e} tCO₂e
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div><b>Methodology:</b> {run.methodologyVersion}</div>
                <div>Executed by <span className="font-medium text-slate-700">{run.executedBy}</span> at {new Date(run.executedAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
