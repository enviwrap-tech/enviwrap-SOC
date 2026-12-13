import React, { useState } from 'react';
import { Programme, Organisation, ProgrammeVertical } from '@enviwrap/shared-types';
import { RolePermissions } from '../../services/permissions.js';
import {
  Layers,
  Plus,
  CheckCircle2,
  Calendar,
  Users,
  MapPin,
  TrendingUp,
  Building,
  Lock,
  X
} from 'lucide-react';

interface ProgrammeManagementViewProps {
  programmes: Programme[];
  organisations: Organisation[];
  permissions: RolePermissions;
  onCreateProgramme?: (prog: Partial<Programme>) => void;
}

export const ProgrammeManagementView: React.FC<ProgrammeManagementViewProps> = ({
  programmes,
  organisations,
  permissions,
  onCreateProgramme
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [vertical, setVertical] = useState<ProgrammeVertical>('SCOPE_3');
  const [targetMetric, setTargetMetric] = useState('tCO2e reduction');
  const [targetValue, setTargetValue] = useState(5000);
  const [orgId, setOrgId] = useState(organisations[0]?.id || 'org-heritage-foods');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    if (onCreateProgramme) {
      onCreateProgramme({
        name,
        vertical,
        orgId,
        targetMetric,
        targetValue: Number(targetValue),
        currentValue: 0,
        enrolledFarmersCount: 0,
        enrolledAreaHa: 0,
        status: 'ACTIVE',
        startDate: new Date().toISOString()
      });
    }

    setIsModalOpen(false);
    setName('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Programme Management & Multi-Tenant Setup</h2>
            <span className="text-xs font-bold text-emerald-700">
              &bull; 4 Core Verticals
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Configure climate interventions, partner FPOs, corporate sponsors, and territorial targets across Tamil Nadu.
          </p>
        </div>

        <button
          onClick={permissions.programmesAndOrgs.canCreate ? () => setIsModalOpen(true) : undefined}
          disabled={!permissions.programmesAndOrgs.canCreate}
          className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2 ${
            permissions.programmesAndOrgs.canCreate
              ? 'bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer'
              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
          }`}
          title={permissions.programmesAndOrgs.canCreate ? 'Configure programme' : 'Requires Programme Manager or Admin role'}
        >
          {permissions.programmesAndOrgs.canCreate ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
          <span>Configure Programme</span>
        </button>
      </div>

      {/* Programme Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {programmes.map(p => {
          const progressPct = Math.min(100, Math.round((p.currentValue / (p.targetValue || 1)) * 100));
          const org = organisations.find(o => o.id === p.orgId);

          return (
            <div
              key={p.id}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 hover:border-emerald-500/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                    {p.vertical.replace('_', ' ')}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-1.5">{p.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>Lead Organisation: <b>{org?.name || 'Auro Agricultural Exports'}</b></span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {p.status}
                </span>
              </div>

              {/* Target vs Progress */}
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-600">Progress against Target:</span>
                  <span className="font-mono text-emerald-800">
                    {p.currentValue.toLocaleString()} / {p.targetValue.toLocaleString()} {p.targetMetric} ({progressPct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-emerald-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  ></div>
                </div>
              </div>

              {/* Enrolled Details */}
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-500" /> Enrolled Farmers
                  </span>
                  <span className="text-lg font-black text-slate-900 mt-0.5 block">
                    {p.enrolledFarmersCount} Smallholders
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" /> Mapped Area
                  </span>
                  <span className="text-lg font-black text-slate-900 mt-0.5 block">
                    {p.enrolledAreaHa.toFixed(1)} Hectares
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Participating Organisations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <span className="font-bold text-slate-900 text-sm">Participating Organisations & Partner FPOs</span>
          <span className="text-xs text-slate-500 whitespace-nowrap">Multi-Tenant Scoping Active</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
              <tr>
                <th className="px-6 py-3 whitespace-nowrap">Organisation Name</th>
                <th className="px-6 py-3 whitespace-nowrap">Type</th>
                <th className="px-6 py-3 whitespace-nowrap">Operational Region</th>
                <th className="px-6 py-3 text-right whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {organisations.map(o => (
                <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-3.5 whitespace-nowrap font-bold text-slate-900">{o.name}</td>
                  <td className="px-6 py-3.5 whitespace-nowrap font-semibold text-slate-700">{o.type}</td>
                  <td className="px-6 py-3.5 whitespace-nowrap text-slate-500">{o.address || 'Tamil Nadu'}</td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap font-semibold text-emerald-700">
                    {o.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configure Programme Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-base">Configure New Climate Programme</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Programme Title</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  placeholder="e.g. Coimbatore Regenerative Cotton MRV"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vertical Domain</label>
                  <select
                    value={vertical}
                    onChange={e => setVertical(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  >
                    <option value="SCOPE_3">Scope 3 Agriculture</option>
                    <option value="SOC">Soil Organic Carbon (SOC)</option>
                    <option value="DAIRY">Dairy & Biogas</option>
                    <option value="BIOMASS">Biomass Supply Chain</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lead Organisation</label>
                  <select
                    value={orgId}
                    onChange={e => setOrgId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  >
                    {organisations.map(o => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Value</label>
                  <input
                    type="number"
                    value={targetValue}
                    onChange={e => setTargetValue(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Unit Metric</label>
                  <input
                    type="text"
                    value={targetMetric}
                    onChange={e => setTargetMetric(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-semibold shadow-sm transition-all"
                >
                  Save Programme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
