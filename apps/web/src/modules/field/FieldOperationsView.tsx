import React, { useState } from 'react';
import { Farmer, Plot, ActivityRecord, SocSample, LandTestReport, computePlotVegetationZones } from '@enviwrap/shared-types';
import { RolePermissions } from '../../services/permissions.js';
import { FieldOfficerFarmerDetailView } from '../../components/FieldOfficerFarmerDetailView.js';
import { PlotMap } from '../../components/gis/PlotMap.js';
import { useAppLanguage } from '../../services/farmerI18n.js';
import {
  Users,
  MapPin,
  Leaf,
  Plus,
  CheckCircle2,
  Wifi,
  WifiOff,
  RefreshCw,
  Lock,
  Phone,
  FileCheck,
  Calendar,
  Layers,
  ChevronRight,
  ExternalLink,
  Building2,
  UserCheck
} from 'lucide-react';

interface FieldOperationsViewProps {
  farmers: Farmer[];
  plots: Plot[];
  activities: ActivityRecord[];
  socSamples?: SocSample[];
  landReports?: LandTestReport[];
  selectedFarmerIdProp?: string | null;
  permissions: RolePermissions;
  onOpenFarmerModal: () => void;
  onOpenFarmerSignupPage?: () => void;
  onOpenPlotModal: () => void;
  onOpenPracticeModal: () => void;
  onSelectPlot?: (plot: Plot) => void;
  onOpenPattaChitta?: (plot?: Plot) => void;
  onClearSelectedFarmer?: () => void;
}

export const FieldOperationsView: React.FC<FieldOperationsViewProps> = ({
  farmers,
  plots,
  activities,
  socSamples = [],
  landReports = [],
  selectedFarmerIdProp = null,
  permissions,
  onOpenFarmerModal,
  onOpenFarmerSignupPage,
  onOpenPlotModal,
  onOpenPracticeModal,
  onSelectPlot,
  onOpenPattaChitta,
  onClearSelectedFarmer
}) => {
  const { isTa } = useAppLanguage();
  const [activeTab, setActiveTab] = useState<'FARMERS' | 'PLOTS' | 'PRACTICES'>('FARMERS');
  const [internalSelectedFarmerId, setInternalSelectedFarmerId] = useState<string | null>(null);
  const [mapSelectedPlotId, setMapSelectedPlotId] = useState<string | null>(plots[0]?.id || null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);

  const activeMapPlot = plots.find(p => p.id === mapSelectedPlotId) || plots[0] || null;
  const activeMapSummary = activeMapPlot ? computePlotVegetationZones(activeMapPlot, 5) : null;

  const activeFarmerId = selectedFarmerIdProp || internalSelectedFarmerId;
  const selectedFarmer = farmers.find(f => f.id === activeFarmerId);

  // If a farmer is selected by the field officer, display the comprehensive Farmer Dashboard
  if (selectedFarmer) {
    return (
      <FieldOfficerFarmerDetailView
        farmer={selectedFarmer}
        allPlots={plots}
        allSocSamples={socSamples}
        allActivities={activities}
        allLandReports={landReports}
        onBack={() => {
          setInternalSelectedFarmerId(null);
          if (onClearSelectedFarmer) onClearSelectedFarmer();
        }}
        onOpenPattaChitta={onOpenPattaChitta}
      />
    );
  }

  const handleSimulateOfflineCapture = () => {
    setIsOfflineMode(true);
    setOfflineQueueCount(prev => prev + 1);
  };

  const handleSyncOnline = () => {
    setIsOfflineMode(false);
    setOfflineQueueCount(0);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Farmer & Field Operations Hub</h2>
            <span className="text-xs font-bold text-emerald-700">
              &bull; Field Officer & FPO Desk
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Participant onboarding, biometric/digital consent records, plot boundary mapping, and offline observation capture.
          </p>
        </div>

        {/* Offline Sync Banner Control */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200 text-xs">
            {isOfflineMode ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold">
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                <span>Offline Mode ({offlineQueueCount} queued)</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold">
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                <span>Online & Synced</span>
              </span>
            )}

            {isOfflineMode ? (
              <button
                onClick={handleSyncOnline}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 animate-spin" /> Sync Now
              </button>
            ) : (
              <button
                onClick={handleSimulateOfflineCapture}
                className="px-2.5 py-1 text-slate-600 hover:text-slate-900 font-semibold"
                title="Simulate offline field capture"
              >
                Test Offline
              </button>
            )}
          </div>

          {onOpenFarmerSignupPage && (
            <button
              onClick={permissions.canOnboardFarmer ? onOpenFarmerSignupPage : undefined}
              disabled={!permissions.canOnboardFarmer}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 ${
                permissions.canOnboardFarmer
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
              title={permissions.canOnboardFarmer ? 'Open full farmer signup & cadastral enrollment page' : 'Role cannot onboard farmers'}
            >
              {permissions.canOnboardFarmer ? <Plus className="w-4 h-4 text-emerald-600" /> : <Lock className="w-3.5 h-3.5" />}
              <span>Full Farmer Onboarding</span>
            </button>
          )}

          <button
            onClick={permissions.canOnboardFarmer ? onOpenFarmerModal : undefined}
            disabled={!permissions.canOnboardFarmer}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 ${
              permissions.canOnboardFarmer
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
            title={permissions.canOnboardFarmer ? 'Quick onboard farmer' : 'Role cannot onboard farmers'}
          >
            {permissions.canOnboardFarmer ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
            <span>+ Farmer</span>
          </button>

          <button
            onClick={permissions.canCreatePlot ? onOpenPlotModal : undefined}
            disabled={!permissions.canCreatePlot}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 ${
              permissions.canCreatePlot
                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
            title={permissions.canCreatePlot ? 'Draw plot' : 'Role cannot create plots'}
          >
            {permissions.canCreatePlot ? <MapPin className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
            <span>+ Plot</span>
          </button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400">Enrolled Farmers</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{farmers.length} Participants</div>
          <div className="text-xs text-slate-500 mt-1">100% digital consent recorded</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400">Digitized Farm Plots</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {plots.reduce((acc, p) => acc + p.areaHa, 0).toFixed(1)} Hectares
          </div>
          <div className="text-xs text-slate-500 mt-1">{plots.length} PostGIS polygon boundaries</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400">Logged Practices</div>
          <div className="text-2xl font-black text-blue-700 mt-1">{activities.length} Interventions</div>
          <div className="text-xs text-slate-500 mt-1">Fertiliser, Tillage & Residue</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('FARMERS')}
          className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'FARMERS' ? 'bg-emerald-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Users className="w-3.5 h-3.5" /> Enrolled Farmers ({farmers.length})
        </button>
        <button
          onClick={() => setActiveTab('PLOTS')}
          className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'PLOTS' ? 'bg-emerald-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" /> Mapped Plots ({plots.length})
        </button>
        <button
          onClick={() => setActiveTab('PRACTICES')}
          className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'PRACTICES' ? 'bg-emerald-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Leaf className="w-3.5 h-3.5" /> Practice Records ({activities.length})
        </button>
      </div>

      {/* Farmers Register */}
      {activeTab === 'FARMERS' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
            <span>Enrolled Farmers</span>
            <span className="text-xs font-medium text-slate-500">{farmers.length} Total</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold tracking-wider text-[11px]">
                <tr>
                  <th className="px-6 py-3.5 whitespace-nowrap">Farmer</th>
                  <th className="px-6 py-3.5 whitespace-nowrap">Phone</th>
                  <th className="px-6 py-3.5 whitespace-nowrap">Location</th>
                  <th className="px-6 py-3.5 whitespace-nowrap">Holdings</th>
                  <th className="px-6 py-3.5 text-right whitespace-nowrap"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {farmers.map(f => {
                  const countPlots = plots.filter(p => p.farmerId === f.id).length;
                  return (
                    <tr
                      key={f.id}
                      onClick={() => setInternalSelectedFarmerId(f.id)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{f.fullName}</div>
                        <div className="font-mono text-[11px] text-slate-400 mt-0.5">{f.farmerCode}</div>
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-600 whitespace-nowrap">{f.phone}</td>
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">{f.village}, {f.district}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900">
                          {countPlots > 0 ? `${countPlots} Plots` : '1 Plot'}
                        </span>
                        <span className="text-slate-300 mx-1.5">&bull;</span>
                        <span className="font-semibold text-emerald-700">Verified</span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setInternalSelectedFarmerId(f.id);
                          }}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>Inspect</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Plots Register */}
      {activeTab === 'PLOTS' && (
        <div className="space-y-4">
          {plots.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-700" />
                  {isTa ? 'நில வரைபடம் & 14 செயற்கைக்கோள் அடுக்குகள்' : 'Plot Map & 14 Satellite Index Layers'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {isTa
                    ? 'பச்சை (அதிக மகசூல்), ஆரஞ்சு (குறைந்த மகசூல்), சிவப்பு (மிகக் குறைந்த மகசூல்) பகுதிகளை வரைபடத்தில் பார்க்கலாம்'
                    : 'Click any plot row below and switch between Yield Zones or any of the 14 spectral indices on the right side panel.'}
                </p>
              </div>
              <PlotMap
                plots={plots}
                selectedPlotId={activeMapPlot?.id || null}
                onSelectPlot={plot => setMapSelectedPlotId(plot.id)}
              />
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
              <span>Agricultural Plots</span>
              <span className="text-xs font-medium text-slate-500">{plots.length} Parcels</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold tracking-wider text-[11px]">
                  <tr>
                    <th className="px-6 py-3.5 whitespace-nowrap">Plot Code</th>
                    <th className="px-6 py-3.5 whitespace-nowrap">Farmer</th>
                    <th className="px-6 py-3.5 whitespace-nowrap">Crop &amp; Season</th>
                    <th className="px-6 py-3.5 whitespace-nowrap">Area</th>
                    <th className="px-6 py-3.5 whitespace-nowrap text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {plots.map(p => (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setMapSelectedPlotId(p.id);
                        if (onSelectPlot) onSelectPlot(p);
                      }}
                      className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                        activeMapPlot?.id === p.id ? 'bg-emerald-50/50' : ''
                      }`}
                    >
                      <td className="px-6 py-4 font-mono font-bold text-slate-900 whitespace-nowrap">{p.plotCode}</td>
                      <td className="px-6 py-4 font-medium whitespace-nowrap">{p.farmerName}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900">{p.currentCrop}</span>
                        {p.cropSeason && <span className="text-slate-400 ml-1.5">&bull; {p.cropSeason}</span>}
                      </td>
                      <td className="px-6 py-4 font-bold whitespace-nowrap">{p.areaHa.toFixed(2)} Ha</td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-700 whitespace-nowrap">
                        {p.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Practices Register */}
      {activeTab === 'PRACTICES' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
            <span>Captured Field Practices</span>
            <button
              onClick={permissions.canLogPractice ? onOpenPracticeModal : undefined}
              disabled={!permissions.canLogPractice}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Log Practice
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold tracking-wider text-[11px]">
                <tr>
                  <th className="px-6 py-3.5 whitespace-nowrap">Date</th>
                  <th className="px-6 py-3.5 whitespace-nowrap">Plot</th>
                  <th className="px-6 py-3.5 whitespace-nowrap">Practice</th>
                  <th className="px-6 py-3.5 whitespace-nowrap">Quantity</th>
                  <th className="px-6 py-3.5 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {activities.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-mono text-slate-500 whitespace-nowrap">{a.date}</td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-900 whitespace-nowrap">{a.plotId}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{a.activityType}</div>
                      <div className="text-[11px] text-slate-500">
                        {a.details?.fertiliserName || a.details?.tillageMethod || a.details?.residueAction || 'Standard method'}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-semibold whitespace-nowrap">{a.quantity} {a.unit}</td>
                    <td
                      className={`px-6 py-4 text-right font-bold whitespace-nowrap ${
                        a.reviewStatus === 'APPROVED'
                          ? 'text-emerald-700'
                          : a.reviewStatus === 'PENDING'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {a.reviewStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
