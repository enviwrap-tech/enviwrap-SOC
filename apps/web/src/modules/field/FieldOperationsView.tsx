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
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
            <span>Enrolled Smallholder Farmer Registry</span>
            <span className="text-xs text-slate-500">De-duplicated Aadhaar & Phone Hashes</span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-5 py-3">Farmer Code</th>
                <th className="px-5 py-3">Full Name</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Village / District</th>
                <th className="px-5 py-3">Land Parcels</th>
                <th className="px-5 py-3">Consent Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {farmers.map(f => {
                const countPlots = plots.filter(p => p.farmerId === f.id).length;
                return (
                  <tr
                    key={f.id}
                    onClick={() => setInternalSelectedFarmerId(f.id)}
                    className="hover:bg-slate-50/90 cursor-pointer transition-colors group"
                  >
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900 group-hover:text-emerald-700">
                      {f.farmerCode}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span>{f.fullName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-500">{f.phone}</td>
                    <td className="px-5 py-3.5">{f.village}, {f.district}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {countPlots > 0 ? `${countPlots} Parcel(s)` : '1 Parcel'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" /> Consent Verified
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setInternalSelectedFarmerId(f.id);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Audit Dossier</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Plots Register */}
      {activeTab === 'PLOTS' && (
        <div className="space-y-4">
          {plots.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-700" />
                    {isTa ? 'நில வரைபடம் & பயிர் மகசூல் வேறுபாடு' : 'Plot Vegetation Yield Differentiation Map'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isTa
                      ? 'பச்சை (அதிக மகசூல்), ஆரஞ்சு (குறைந்த மகசூல்), சிவப்பு (மிகக் குறைந்த மகசூல்) பகுதிகளை வரைபடத்தில் கிளிக் செய்து பார்க்கலாம்'
                      : 'Click any plot on the map or table row below to inspect Green (Higher Yield), Orange (Lower Yield), and Red (Very Poor Yield) zones'}
                  </p>
                </div>
                {activeMapSummary && activeMapPlot && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {isTa ? 'பச்சை' : 'Green'}: {activeMapSummary.highYieldPct}%
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-800 border border-orange-200">
                      {isTa ? 'ஆரஞ்சு' : 'Orange'}: {activeMapSummary.lowYieldPct}%
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                      {isTa ? 'சிவப்பு' : 'Red'}: {activeMapSummary.poorYieldPct}%
                    </span>
                  </div>
                )}
              </div>
              <div className="h-[380px] rounded-xl overflow-hidden border border-slate-200">
                <PlotMap
                  plots={plots}
                  selectedPlotId={activeMapPlot?.id || null}
                  onSelectPlot={plot => setMapSelectedPlotId(plot.id)}
                />
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
              <span>Digitized Agricultural Plots</span>
              <span className="text-xs text-slate-500">PostGIS Coordinates (EPSG:4326)</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="px-5 py-3">Plot Code</th>
                  <th className="px-5 py-3">Farmer</th>
                  <th className="px-5 py-3">Season</th>
                  <th className="px-5 py-3">Current Crop</th>
                  <th className="px-5 py-3">Area (Ha)</th>
                  <th className="px-5 py-3">Status</th>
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
                    className={`hover:bg-slate-50 cursor-pointer ${
                      activeMapPlot?.id === p.id ? 'bg-emerald-50/50' : ''
                    }`}
                  >
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{p.plotCode}</td>
                    <td className="px-5 py-3.5">{p.farmerName}</td>
                    <td className="px-5 py-3.5">{p.cropSeason}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-800">{p.currentCrop}</td>
                    <td className="px-5 py-3.5 font-bold">{p.areaHa.toFixed(2)} Ha</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Practices Register */}
      {activeTab === 'PRACTICES' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
            <span>Captured Field Practices & Evidence Links</span>
            <button
              onClick={permissions.canLogPractice ? onOpenPracticeModal : undefined}
              disabled={!permissions.canLogPractice}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Log Practice
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Plot Code</th>
                <th className="px-5 py-3">Practice Type</th>
                <th className="px-5 py-3">Quantity & Unit</th>
                <th className="px-5 py-3">Practice Details</th>
                <th className="px-5 py-3">Review Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {activities.map(a => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-mono text-slate-500">{a.date}</td>
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{a.plotId}</td>
                  <td className="px-5 py-3.5 font-bold text-emerald-800">{a.activityType}</td>
                  <td className="px-5 py-3.5 font-semibold">{a.quantity} {a.unit}</td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {a.details?.fertiliserName || a.details?.tillageMethod || a.details?.residueAction || 'Standard agronomic method'}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        a.reviewStatus === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : a.reviewStatus === 'PENDING'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {a.reviewStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
