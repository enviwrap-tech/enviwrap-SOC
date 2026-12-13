import React from 'react';
import { BiogasDigester } from '@enviwrap/shared-types';
import { RolePermissions } from '../../services/permissions.js';
import { Activity, Gauge, Flame, CheckCircle2, Plus, AlertCircle, Lock } from 'lucide-react';

interface DairyViewProps {
  digesters: BiogasDigester[];
  permissions: RolePermissions;
  onLogReading: (digesterId: string) => void;
}

export const DairyView: React.FC<DairyViewProps> = ({ digesters, permissions, onLogReading }) => {
  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Dairy Manure & Anaerobic Biogas Operations</h2>
            <span className="text-xs font-bold text-emerald-700">
              &bull; IPCC Manure Methane Method
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Track smallholder cattle manure collection, digester uptime, continuous gas flow rates, and avoided baseline methane.
          </p>
        </div>
      </div>

      {/* Digesters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {digesters.map(d => {
          const annualAvoidedMethane = (
            (d.dailyGasProductionAvgM3 * (d.currentMethanePct / 100) * 0.67 * 28 * 365) / 1000
          ).toFixed(1);

          return (
          <div key={d.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 hover:border-emerald-500/50 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">{d.facilityName}</h3>
                <div className="text-xs text-slate-500">Model: {d.modelType.replace('_', ' ')} • Capacity: {d.capacityM3} m³</div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {d.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-emerald-600" /> Avg Daily Production
                </div>
                <div className="text-xl font-black text-slate-900 mt-1">{d.dailyGasProductionAvgM3} m³/day</div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500" /> Methane Quality
                </div>
                <div className="text-xl font-black text-slate-900 mt-1">{d.currentMethanePct}% CH₄</div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Avoided Methane: <span className="font-bold text-emerald-700">~{annualAvoidedMethane} tCO₂e/yr</span>
              </div>
              <button
                onClick={permissions.canLogBiogas ? () => onLogReading(d.id) : undefined}
                disabled={!permissions.canLogBiogas}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition-all ${
                  permissions.canLogBiogas
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
                title={permissions.canLogBiogas ? 'Log reading' : 'Requires Dairy Operator or Admin role'}
              >
                {permissions.canLogBiogas ? <Plus className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Log Daily Reading</span>
              </button>
            </div>
          </div>
        );
        })}
      </div>
    </div>
  );
};
