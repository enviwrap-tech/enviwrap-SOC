import React, { useState } from 'react';
import { Flame, X, Gauge, Sparkles, CheckCircle2 } from 'lucide-react';
import { BiogasDigester } from '@enviwrap/shared-types';

interface BiogasReadingModalProps {
  isOpen: boolean;
  digesters: BiogasDigester[];
  selectedDigesterId?: string;
  onClose: () => void;
  onSubmit: (digesterId: string, reading: {
    volumeM3: number;
    methanePct: number;
    source: 'IOT_FLOW_METER' | 'MANUAL_LOG';
    readingDate: string;
    avoidedMethaneTco2e: number;
  }) => void;
}

export const BiogasReadingModal: React.FC<BiogasReadingModalProps> = ({
  isOpen,
  digesters,
  selectedDigesterId,
  onClose,
  onSubmit
}) => {
  const [digesterId, setDigesterId] = useState(
    selectedDigesterId || digesters[0]?.id || 'dig-001'
  );
  const [volumeM3, setVolumeM3] = useState(21.5);
  const [methanePct, setMethanePct] = useState(62.0);
  const [source, setSource] = useState<'IOT_FLOW_METER' | 'MANUAL_LOG'>('IOT_FLOW_METER');
  const [readingDate, setReadingDate] = useState(new Date().toISOString().split('T')[0]);

  if (!isOpen) return null;

  // Real-time avoided methane calculation:
  // Density of CH4 = 0.67 kg/m3; GWP of CH4 = 28 (IPCC AR5);
  // avoided tCO2e = (volume * (methanePct/100) * 0.67 * 28) / 1000
  const avoidedTco2e = Number(
    ((volumeM3 * (methanePct / 100) * 0.67 * 28) / 1000).toFixed(3)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(digesterId, {
      volumeM3: Number(volumeM3),
      methanePct: Number(methanePct),
      source,
      readingDate,
      avoidedMethaneTco2e: avoidedTco2e
    });
    onClose();
  };

  const selectedDigester = digesters.find(d => d.id === digesterId) || digesters[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Log Biogas Production & Flow</h3>
              <p className="text-[11px] text-slate-500">Anaerobic Digester Methane Avoidance Model</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Target Biogas Facility</label>
            <select
              value={digesterId}
              onChange={e => setDigesterId(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
            >
              {digesters.map(d => (
                <option key={d.id} value={d.id}>
                  {d.facilityName} ({d.modelType}, Capacity: {d.capacityM3} m³)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reading Date</label>
              <input
                type="date"
                value={readingDate}
                onChange={e => setReadingDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Telemetry Sensor Type</label>
              <select
                value={source}
                onChange={e => setSource(e.target.value as any)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
              >
                <option value="IOT_FLOW_METER">IoT Thermal Mass Flow Meter</option>
                <option value="MANUAL_LOG">Diaphragm Gas Meter (Manual Entry)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Daily Gas Volume (m³)</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  value={volumeM3}
                  onChange={e => setVolumeM3(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none font-bold text-slate-900"
                  required
                />
                <span className="absolute right-3 top-2.5 text-slate-400 font-semibold">m³</span>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Methane Purity (% CH₄)</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  value={methanePct}
                  onChange={e => setMethanePct(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none font-bold text-orange-600"
                  required
                />
                <span className="absolute right-3 top-2.5 text-slate-400 font-semibold">%</span>
              </div>
            </div>
          </div>

          {/* Real-time calculation preview card */}
          <div className="p-4 bg-slate-50 text-slate-900 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5 text-xs">
                <Flame className="w-4 h-4 text-amber-600" /> Methane Abatement Output
              </span>
              <span className="text-[11px] font-mono text-slate-500">GWP CH₄ = 28</span>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-slate-600 text-xs">Daily Carbon Abatement:</span>
              <span className="text-xl font-bold text-emerald-700">+{avoidedTco2e} tCO₂e</span>
            </div>
            <div className="text-[11px] text-slate-500">
              Based on {volumeM3} m³ gas volume with {methanePct}% CH₄ concentration.
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-semibold transition-colors cursor-pointer"
            >
              Commit Meter Reading
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
