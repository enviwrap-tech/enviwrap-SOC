import React, { useState } from 'react';
import {
  TrendingDown,
  Award,
  Leaf,
  FileCheck,
  Download,
  Printer,
  ShieldCheck,
  Activity,
  Layers,
  Sparkles,
  CheckCircle2,
  Calendar,
  Building2,
  DollarSign
} from 'lucide-react';
import { CertificateGeneratorView } from '../../components/certification/CertificateGeneratorView.js';

interface Scope3CarbonViewProps {
  onExportCsv?: () => void;
  currentUserRole?: string;
  currentFarmerId?: string;
}

export const Scope3CarbonView: React.FC<Scope3CarbonViewProps> = ({
  onExportCsv,
  currentUserRole,
  currentFarmerId
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'CERTIFICATES' | 'IPCC_ACCOUNTING'>('CERTIFICATES');

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white/80 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Scope 3 Carbon Decarbonization & Insetting Desk
                </h1>
                <span className="text-[11px] font-bold text-emerald-700">
                  &bull; IPCC Tier 2 Engine
                </span>
                <span className="text-[11px] font-bold text-amber-700">
                  &bull; ISO 14064-2
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Quantify corporate Scope 3 agricultural supply chain emissions, baseline vs project deltas, and issue verified farmer carbon insetting certificates.
              </p>
            </div>
          </div>
        </div>

        {/* Sub-tab Navigation Buttons */}
        <div className="flex items-center gap-2 bg-slate-100/90 p-1 rounded-2xl border border-slate-200 self-start md:self-center">
          <button
            onClick={() => setActiveSubTab('CERTIFICATES')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'CERTIFICATES'
                ? 'bg-white text-emerald-950 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-amber-500" />
            <span>Official Certificate Generator</span>
          </button>
          <button
            onClick={() => setActiveSubTab('IPCC_ACCOUNTING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'IPCC_ACCOUNTING'
                ? 'bg-white text-emerald-950 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingDown className="w-4 h-4 text-emerald-600" />
            <span>Scope 3 Portfolio Accounting</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">Total Net Scope 3 Reduction</div>
          <div className="text-2xl font-black text-emerald-800 mt-1">+124.4 tCO₂e</div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Audited & verified against baseline</span>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">AWD Rice Methane Avoided</div>
          <div className="text-2xl font-black text-slate-900 mt-1">34.8 tCO₂e</div>
          <div className="text-xs text-slate-500 mt-1">
            -38% CH₄ via intermittent flooding
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">Soil Biochar Sequestration</div>
          <div className="text-2xl font-black text-slate-900 mt-1">56.2 tCO₂e</div>
          <div className="text-xs text-slate-500 mt-1">
            Permanent recalcitrant carbon sink
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">Farmer Insetting Disbursements</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">₹2,48,800</div>
          <div className="text-xs text-slate-500 mt-1">
            ₹2,000 / tCO₂e direct incentive
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeSubTab === 'CERTIFICATES' ? (
        <CertificateGeneratorView
          currentUserRole={currentUserRole}
          currentFarmerId={currentFarmerId}
          hideHeroBanner={true}
        />
      ) : (
        <div className="space-y-6">
          {/* Baseline vs Project Scenario Breakdown */}
          <div className="bg-white/80 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  IPCC Tier-2 Baseline vs. Project Mitigation Matrix
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Accounting for Kharif 2026 cotton, paddy and maize clusters in Annur, Coimbatore
                </p>
              </div>

              {onExportCsv && (
                <button
                  onClick={onExportCsv}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer self-start"
                >
                  <Download className="w-4 h-4 text-emerald-700" />
                  <span>Export Scope 3 Audit CSV</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="px-4 py-3">Decarbonization Intervention</th>
                    <th className="px-4 py-3">Target Crop & Region</th>
                    <th className="px-4 py-3">Baseline Scenario</th>
                    <th className="px-4 py-3">Project Intervention</th>
                    <th className="px-4 py-3">Net Reduction</th>
                    <th className="px-4 py-3">Methodology & Standard</th>
                    <th className="px-4 py-3">Audit Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 font-bold text-slate-900">Alternate Wetting & Drying (AWD)</td>
                    <td className="px-4 py-3.5">Paddy CO-51 • Annur</td>
                    <td className="px-4 py-3.5 text-slate-500">Continuous Flooding (4.8 tCO₂e/ha)</td>
                    <td className="px-4 py-3.5 font-semibold text-emerald-800">AWD Pipes (2.9 tCO₂e/ha)</td>
                    <td className="px-4 py-3.5 font-mono font-bold text-emerald-800">+34.80 tCO₂e</td>
                    <td className="px-4 py-3.5 text-slate-500">IPCC 2019 Refinement Ch. 5</td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        VERIFIED
                      </span>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 font-bold text-slate-900">Biochar & SOC Insetting</td>
                    <td className="px-4 py-3.5">Cotton MCU-5 • Coimbatore</td>
                    <td className="px-4 py-3.5 text-slate-500">Conventional Tillage (0.38% SOC)</td>
                    <td className="px-4 py-3.5 font-semibold text-emerald-800">Biochar 2.5 t/ha (0.52% SOC)</td>
                    <td className="px-4 py-3.5 font-mono font-bold text-emerald-800">+56.20 tCO₂e</td>
                    <td className="px-4 py-3.5 text-slate-500">Walkley-Black Wet Oxidation</td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        VERIFIED
                      </span>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 font-bold text-slate-900">Optimized Nitrogen Split Dosing</td>
                    <td className="px-4 py-3.5">Hybrid Maize NK-6240</td>
                    <td className="px-4 py-3.5 text-slate-500">Broadcast Urea 250 kg/ha</td>
                    <td className="px-4 py-3.5 font-semibold text-emerald-800">Neem-Coated Urea 180 kg/ha</td>
                    <td className="px-4 py-3.5 font-mono font-bold text-emerald-800">+33.40 tCO₂e</td>
                    <td className="px-4 py-3.5 text-slate-500">Tier 2 Direct N₂O EF1: 1.0%</td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        VERIFIED
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
