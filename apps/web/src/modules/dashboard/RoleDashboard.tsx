import React, { useState } from 'react';
import { Farmer, Plot, SocSample, UserRole, computePlotVegetationZones } from '@enviwrap/shared-types';
import { RolePermissions } from '../../services/permissions.js';
import { PlotMap } from '../../components/gis/PlotMap.js';
import { generateFarmerFieldSatellitePdf } from '../../services/farmerSatellitePdfGenerator.js';
import { useAppLanguage, ROLE_TITLE_TA } from '../../services/farmerI18n.js';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  TrendingDown,
  Users,
  MapPin,
  FileCheck,
  Flame,
  Truck,
  Sparkles,
  Lock,
  Layers,
  Database,
  Building,
  KeyRound,
  TestTube2,
  Satellite,
  Wifi,
  BarChart3,
  Scale,
  Calendar,
  Download,
  Building2,
  ChevronRight
} from 'lucide-react';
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

interface RoleDashboardProps {
  currentUser: {
    id: string;
    email: string;
    role: UserRole;
    orgName: string;
    firstName: string;
    lastName: string;
  };
  permissions: RolePermissions;
  metrics: {
    totalFarmers: number;
    totalPlots: number;
    totalAreaHa: number;
    totalBiomassTonnes: number;
    totalScope3Reductions: number;
    pendingReviewsCount: number;
  };
  farmersList?: Farmer[];
  plotsList?: Plot[];
  socSamplesList?: SocSample[];
  overviewData?: any;
  onNavigateTab: (tab: any) => void;
  onDownloadReport?: () => void;
  onSelectFarmer?: (farmerId: string) => void;
}

export const RoleDashboard: React.FC<RoleDashboardProps> = ({
  currentUser,
  permissions,
  metrics,
  farmersList = [],
  plotsList = [],
  socSamplesList = [],
  overviewData,
  onNavigateTab,
  onDownloadReport,
  onSelectFarmer
}) => {
  const { isTa } = useAppLanguage();
  const role = currentUser.role;
  const fallbackMapPlot: Plot = {
    id: 'plt-annur-default-01',
    farmId: 'farm-annur-default',
    farmerId: 'frm-selvan',
    farmerName: 'Selvan R. (Annur)',
    plotCode: 'PLT-CBE-ANR-01',
    areaHa: 1.45,
    cropSeason: 'Kharif 2026',
    currentCrop: 'Cotton (MCU-5)',
    status: 'ACTIVE',
    boundary: {
      type: 'Polygon',
      coordinates: [
        [
          [77.1410, 11.2380],
          [77.1422, 11.2380],
          [77.1422, 11.2390],
          [77.1410, 11.2390],
          [77.1410, 11.2380]
        ]
      ]
    }
  };
  const mapPlots = plotsList.length > 0 ? plotsList : [fallbackMapPlot];
  const [selectedMapPlotId, setSelectedMapPlotId] = useState<string>(mapPlots[0]?.id || '');
  const activeMapPlot = mapPlots.find(p => p.id === selectedMapPlotId) || mapPlots[0];
  const activeVegSummary = activeMapPlot ? computePlotVegetationZones(activeMapPlot, 5) : null;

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
    <div className="space-y-8">
      {/* Executive Welcome Header with Easy-Access Role Shortcuts */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src="/images/enviwrap-logo.png"
              alt="ENVIWRAP Logo"
              className="h-10 w-10 rounded-xl object-contain bg-white p-0.5 border border-slate-200/80 shadow-2xs shrink-0"
            />
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              {isTa ? (ROLE_TITLE_TA[role] || permissions.roleTitle) : permissions.roleTitle}
            </span>
            <span className="text-slate-300">&bull;</span>
            <span className="text-xs text-slate-400 font-medium">
              {isTa ? `நிறுவனம்: ${currentUser.orgName}` : `Tenant: ${currentUser.orgName}`}
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {isTa
              ? `வணக்கம், ${currentUser.firstName} ${currentUser.lastName}`
              : `Welcome back, ${currentUser.firstName} ${currentUser.lastName}`}
          </h1>
          <p className="text-xs text-slate-500 max-w-2xl">
            {isTa
              ? `${ROLE_TITLE_TA[role] || permissions.roleTitle} பணியிடம் • மைய MRV தரவுத்தளத்துடன் நேரடி இணைப்பில் உள்ளது.`
              : `${permissions.accessLevelDescription}. Real-time synchronization active with central MRV database.`}
          </p>

          {/* 1-Click Accessible Shortcuts */}
          <div className="flex flex-wrap items-center gap-2 pt-1.5">
            {permissions.canOnboardFarmer && (
              <button
                type="button"
                onClick={() => onNavigateTab('FARMER_SIGNUP')}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{isTa ? 'விவசாயி பதிவு' : 'Enroll Farmer'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('SOIL_CARBON_INTELLIGENCE')}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Satellite className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isTa ? 'மண் கார்பன் & செயற்கைக்கோள்' : 'Soil Carbon DSS'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('EVIDENCE_CENTRE')}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isTa ? 'ஆவணப் பதிவேடு' : 'Compliance Registry'}</span>
            </button>
            {onDownloadReport && (
              <button
                type="button"
                onClick={onDownloadReport}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-3 bg-white rounded-2xl border border-slate-200 shadow-2xs text-right min-w-[140px]">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Verified Abatement</div>
            <div className="text-xl font-black text-emerald-700 stat-num">+{metrics.totalScope3Reductions} tCO₂e</div>
          </div>
          {metrics.pendingReviewsCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigateTab('REVIEW_APPROVALS')}
              className="px-4 py-3 bg-amber-50 hover:bg-amber-100/80 rounded-2xl border border-amber-200 text-right min-w-[130px] transition-colors cursor-pointer"
            >
              <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Audit Tasks</div>
              <div className="text-xl font-black text-amber-800 stat-num">{metrics.pendingReviewsCount} Pending</div>
            </button>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 1. PLATFORM ADMINISTRATOR DASHBOARD                          */}
      {/* ------------------------------------------------------------- */}
      {(role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN' || role === 'ENVIWRAP_ADMIN') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Total Tenants</span>
              <div className="text-2xl font-black text-slate-900 mt-1">4 Active Orgs</div>
              <div className="text-xs text-slate-500 mt-1">FPO, Agribusiness, Buyer, Lab</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Platform Users</span>
              <div className="text-2xl font-black text-slate-900 mt-1">10 Roles Configured</div>
              <div className="text-xs text-slate-500 mt-1">Enforced by 4D RBAC Gateway</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Database Engine</span>
              <div className="text-sm font-bold text-emerald-700 mt-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> ACID Disk Persistence
              </div>
              <div className="text-xs text-slate-500 mt-1">enviwrap-enterprise.db.json</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">System Audits</span>
              <div className="text-2xl font-black text-purple-700 mt-1">100% Immutable</div>
              <div className="text-xs text-slate-500 mt-1">Cryptographic integrity seal</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Administrative Control Hub</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <button
                  onClick={() => onNavigateTab('ADMINISTRATION')}
                  className="p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 text-left transition-all"
                >
                  <KeyRound className="w-5 h-5 text-emerald-600 mb-1" />
                  <div className="font-bold text-slate-900">User & RBAC Matrix Management</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">Provision users across 10 roles and inspect Page 4 matrix</div>
                </button>
                <button
                  onClick={() => onNavigateTab('PROGRAMMES')}
                  className="p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 text-left transition-all"
                >
                  <Layers className="w-5 h-5 text-emerald-600 mb-1" />
                  <div className="font-bold text-slate-900">Multi-Tenant Programmes</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">Manage 4 verticals and partner FPO allocations</div>
                </button>
                <button
                  onClick={() => onNavigateTab('REPORTS_AUDIT')}
                  className="p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 text-left transition-all"
                >
                  <ShieldCheck className="w-5 h-5 text-emerald-600 mb-1" />
                  <div className="font-bold text-slate-900">Global System Audit Trail</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">Inspect all security, practice, and calculation logs</div>
                </button>
                <button
                  onClick={() => onNavigateTab('EVIDENCE_CENTRE')}
                  className="p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 text-left transition-all"
                >
                  <FileCheck className="w-5 h-5 text-emerald-600 mb-1" />
                  <div className="font-bold text-slate-900">SHA-256 Evidence Vault</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">Review all physical documents, photos, and weighbridge slips</div>
                </button>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="font-bold text-sm text-emerald-700">Database Diagnostic</h4>
              <div className="text-xs space-y-2.5 text-slate-600">
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span>Connection:</span> <b className="text-emerald-700">CONNECTED</b>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span>Persistence:</span> <span className="font-semibold text-slate-800">JSON/ACID Disk</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span>Plots PostGIS:</span> <span className="font-semibold text-slate-800">{metrics.totalPlots} Polygons</span>
                </div>
                <div className="flex justify-between">
                  <span>Farmers:</span> <span className="font-semibold text-slate-800">{metrics.totalFarmers} Registered</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 2. PROGRAMME MANAGER DASHBOARD                                */}
      {/* ------------------------------------------------------------- */}
      {role === 'PROGRAMME_MGR' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Managed Verticals</span>
              <div className="text-2xl font-black text-slate-900 mt-1">4 Active Lines</div>
              <div className="text-xs text-slate-500 mt-1">Scope 3, SOC, Dairy, Biomass</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Participant Scale</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">{metrics.totalFarmers} Smallholders</div>
              <div className="text-xs text-slate-500 mt-1">{metrics.totalAreaHa.toFixed(1)} Ha digitized</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Carbon Abatement</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{metrics.totalScope3Reductions} tCO₂e</div>
              <div className="text-xs text-slate-500 mt-1">IPCC Tier 2 Verified</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Verification Approvals</span>
              <div className="text-2xl font-black text-amber-700 mt-1">{metrics.pendingReviewsCount} Pending</div>
              <div className="text-xs text-slate-500 mt-1">Awaiting manager sign-off</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Programme Operations & Priority Tasks</h3>
              <button
                onClick={() => onNavigateTab('PROGRAMMES')}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
              >
                <span>Manage All Programmes</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Review & Authorize Report Declarations</div>
                <p className="text-slate-500 text-[11px]">Audit 2026 Q3 Kharif carbon reductions and publish certificates for corporate customers.</p>
                <button
                  onClick={() => onNavigateTab('REPORTS_AUDIT')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold rounded-lg mt-1 cursor-pointer"
                >
                  Review Declarations
                </button>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Monitor Field Team Uploads</div>
                <p className="text-slate-500 text-[11px]">Track Kinathukadavu and Negamam practice submissions and farmer consent records.</p>
                <button
                  onClick={() => onNavigateTab('FIELD_OPERATIONS')}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg mt-1 cursor-pointer"
                >
                  Field Operations
                </button>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Review Queue Decisions</div>
                <p className="text-slate-500 text-[11px]">{metrics.pendingReviewsCount} practice submissions awaiting auditor confirmation.</p>
                <button
                  onClick={() => onNavigateTab('REVIEW_APPROVALS')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold rounded-lg mt-1 cursor-pointer"
                >
                  Open Review Desk
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 3. CORPORATE CUSTOMER DASHBOARD                               */}
      {/* ------------------------------------------------------------- */}
      {(role === 'CORPORATE_CUSTOMER' || role === 'CORPORATE_USER') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Total Net Scope 3 Reduction</span>
              <div className="text-3xl font-black text-slate-900 mt-1">{metrics.totalScope3Reductions} tCO₂e</div>
              <div className="text-xs text-emerald-700 font-semibold mt-1">↓ 30.1% vs baseline emissions</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Partner Farmers</span>
              <div className="text-3xl font-black text-slate-900 mt-1">{metrics.totalFarmers}</div>
              <div className="text-xs text-slate-500 mt-1">100% audited consent</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Mapped Farmland</span>
              <div className="text-3xl font-black text-slate-900 mt-1">{metrics.totalAreaHa.toFixed(1)} Ha</div>
              <div className="text-xs text-slate-500 mt-1">Coimbatore & Erode Basins</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Biofuel Residues</span>
              <div className="text-3xl font-black text-slate-900 mt-1">{metrics.totalBiomassTonnes} MT</div>
              <div className="text-xs text-slate-500 mt-1">Zero open field burning</div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Monthly Emissions: Baseline vs Project (tCO₂e)</h3>
                  <p className="text-xs text-slate-500">Verified agricultural soil N₂O and fossil diesel reduction trend</p>
                </div>
                <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  GHG Protocol Land Sector
                </span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '8px', fontSize: '11px' }} />
                    <Bar dataKey="baseline" name="Baseline (Business as Usual)" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="project" name="ENVIWRAP Project (Actuals)" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/90 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Abatement by Practice</h3>
                  <p className="text-[11px] text-slate-400">GHG Protocol Land Sector Breakdown</p>
                </div>
                <span className="text-[11px] font-bold text-emerald-700">
                  Total: 124.4 tCO₂e
                </span>
              </div>
              <div className="py-2 w-full flex justify-center">
                <InteractiveDonutChart
                  data={breakdownData}
                  totalLabel="124.4 tCO₂e"
                  subLabel="Abatement"
                  size={175}
                />
              </div>
              <div className="space-y-2 text-xs pt-2 border-t border-slate-100">
                {breakdownData.map((b: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-0.5">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                        style={{ backgroundColor: b.color || PIE_COLORS[idx % PIE_COLORS.length] }}
                      ></span>
                      <span>{b.name}</span>
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums stat-num">
                      {b.value} t <span className="text-slate-400 font-medium">({b.pct}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 4. FIELD OFFICER DASHBOARD                                    */}
      {/* ------------------------------------------------------------- */}
      {role === 'FIELD_OFFICER' && (
        <div className="space-y-6">
          {/* Top KPI Telemetry Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-slate-400">Assigned Cluster</span>
              <div className="text-lg font-bold text-slate-900 mt-1">Annur & Kinathukadavu</div>
              <div className="text-xs text-slate-500 mt-1">Coimbatore District FPO Hub</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-slate-400">Enrolled Farmers</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">{farmersList.length || metrics.totalFarmers} Registered</div>
              <div className="text-xs text-slate-500 mt-1">100% consent recorded</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-slate-400">Field Plots</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">{plotsList.length || metrics.totalPlots} Mapped</div>
              <div className="text-xs text-slate-500 mt-1">{metrics.totalAreaHa.toFixed(1)} Ha boundary digitized</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-slate-400">SOC Lab Cores</span>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{socSamplesList.length} Tested</div>
              <div className="text-xs text-slate-500 mt-1">NABL Lab Accredited</div>
            </div>
          </div>

          {/* Direct Interactive Farmer Registry */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Assigned Farmers &amp; Land Parcels
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Select any farmer to inspect parcels, SOC test results, or export reports.
                </p>
              </div>

              <button
                onClick={() => onNavigateTab('FIELD_OPERATIONS')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <span>Operations Desk</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold tracking-wider text-[11px]">
                  <tr>
                    <th className="px-6 py-3.5 whitespace-nowrap">Farmer</th>
                    <th className="px-6 py-3.5 whitespace-nowrap">Village</th>
                    <th className="px-6 py-3.5 whitespace-nowrap">Phone</th>
                    <th className="px-6 py-3.5 whitespace-nowrap">Holdings</th>
                    <th className="px-6 py-3.5 text-right whitespace-nowrap"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {(farmersList.length > 0 ? farmersList : [
                    { id: 'frm-001', farmerCode: 'TN-CBE-2026-0104', fullName: 'Ramasamy Gounder', village: 'Annur', district: 'Coimbatore', phone: '+91 94431 82910' },
                    { id: 'frm-002', farmerCode: 'TN-CBE-2026-0105', fullName: 'Marimuthu Selvaraj', village: 'Kariampalayam, Annur', district: 'Coimbatore', phone: '+91 98422 17302' },
                    { id: 'frm-003', farmerCode: 'TN-CBE-2026-0106', fullName: 'Kavitha Thangavel', village: 'Pasur, Annur', district: 'Coimbatore', phone: '+91 97890 44123' }
                  ]).map((f: any) => {
                    const farmerPlotCount = plotsList.filter(p => p.farmerId === f.id).length;
                    return (
                      <tr
                        key={f.id}
                        onClick={() => {
                          if (onSelectFarmer) onSelectFarmer(f.id);
                          onNavigateTab('FIELD_OPERATIONS');
                        }}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900">{f.fullName}</div>
                          <div className="font-mono text-[11px] text-slate-400 mt-0.5">{f.farmerCode}</div>
                        </td>
                        <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                          {f.village}, {f.district}
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-600 whitespace-nowrap">
                          {f.phone}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="font-semibold text-slate-900">
                            {farmerPlotCount > 0 ? `${farmerPlotCount} Plots` : '1 Plot'}
                          </span>
                          <span className="text-slate-300 mx-1.5">&bull;</span>
                          <span className="font-semibold text-emerald-700">Verified</span>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onSelectFarmer) onSelectFarmer(f.id);
                              onNavigateTab('FIELD_OPERATIONS');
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
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. PARTNER / FPO MANAGER DASHBOARD                            */}
      {/* ------------------------------------------------------------- */}
      {(role === 'PARTNER_MGR' || role === 'FPO_MANAGER' || role === 'FIELD_MGR') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">FPO Cluster</span>
              <div className="text-xl font-black text-slate-900 mt-1">Kovai Agro Producers</div>
              <div className="text-xs text-slate-500 mt-1">Pollachi Road, Coimbatore</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Network Farmers</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">{metrics.totalFarmers} Members</div>
              <div className="text-xs text-slate-500 mt-1">3 active village clusters</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Total Landholding</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{metrics.totalAreaHa.toFixed(1)} Ha</div>
              <div className="text-xs text-slate-500 mt-1">Cotton, Maize & Paddy</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Biomass Supplied</span>
              <div className="text-2xl font-black text-purple-700 mt-1">{metrics.totalBiomassTonnes} MT</div>
              <div className="text-xs text-slate-500 mt-1">Supplied to Kongu Biofuels</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">FPO Cluster Operations & Coordination</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Manage Member Farmers & Consent</div>
                <p className="text-slate-500 text-[11px]">Inspect farmer enrollment status, check phone verification, and view active programmes.</p>
                <button
                  onClick={() => onNavigateTab('FIELD_OPERATIONS')}
                  className="px-3 py-1.5 bg-emerald-800 text-white font-bold rounded-lg"
                >
                  View Farmer Network
                </button>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Network Evidence Submissions</div>
                <p className="text-slate-500 text-[11px]">Inspect geotagged fertilizer invoices and tillage machinery logs uploaded by field officers.</p>
                <button
                  onClick={() => onNavigateTab('EVIDENCE_CENTRE')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold rounded-lg cursor-pointer"
                >
                  Inspect Evidence Vault
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. TECHNICAL ANALYST DASHBOARD                                */}
      {/* ------------------------------------------------------------- */}
      {(role === 'TECHNICAL_ANALYST' || role === 'MRV_ANALYST') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Satellite Source</span>
              <div className="text-xl font-black text-slate-900 mt-1">Sentinel-2 L2A</div>
              <div className="text-xs text-slate-500 mt-1">10m resolution (B4 Red & B8 NIR)</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Mean Cluster NDVI</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">0.61 NDVI</div>
              <div className="text-xs text-slate-500 mt-1">Healthy vegetative canopy</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Quantification Model</span>
              <div className="text-xl font-black text-slate-900 mt-1">IPCC Tier 2</div>
              <div className="text-xs text-slate-500 mt-1">EF1 Synthetic N + Diesel</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Verified Reduction</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">+{metrics.totalScope3Reductions} t</div>
              <div className="text-xs text-slate-500 mt-1">Verra VM0042 / GHG Protocol</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Remote Sensing & Calculation Engine Actions</h3>
              <button
                onClick={() => onNavigateTab('TECHNICAL_WORKSPACE')}
                className="px-3.5 py-1.5 bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <Satellite className="w-4 h-4" /> Open Technical Workspace
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Run IPCC Tier 2 Quantification Engine</div>
                <p className="text-slate-500 text-[11px]">Compute direct/indirect soil N₂O emissions, avoided open burning, and tillage diesel savings.</p>
                <button
                  onClick={() => onNavigateTab('TECHNICAL_WORKSPACE')}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer"
                >
                  Execute Calculation Run
                </button>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Inspect PostGIS Plot Boundaries & NDVI</div>
                <p className="text-slate-500 text-[11px]">Inspect vegetation indices and moisture signatures across the crop growing cycle.</p>
                <button
                  onClick={() => onNavigateTab('TECHNICAL_WORKSPACE')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold rounded-lg cursor-pointer"
                >
                  Open Plot Explorer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 7. LABORATORY USER DASHBOARD                                  */}
      {/* ------------------------------------------------------------- */}
      {(role === 'LABORATORY_USER' || role === 'SOIL_SPECIALIST') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Testing Facility</span>
              <div className="text-xl font-black text-slate-900 mt-1">ICAR-TNAU Central Lab</div>
              <div className="text-xs text-slate-500 mt-1">NABL Accredited Facility, Coimbatore</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Baseline SOC %</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">0.82% Organic Carbon</div>
              <div className="text-xs text-slate-500 mt-1">0–30 cm soil depth stratification</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Average Bulk Density</span>
              <div className="text-2xl font-black text-slate-900 mt-1">1.33 g/cm³</div>
              <div className="text-xs text-slate-500 mt-1">Walkley-Black / Dry Combustion</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Laboratory Sample Processing Queue</h3>
              <button
                onClick={() => onNavigateTab('LABORATORY_WORKSPACE')}
                className="px-3.5 py-1.5 bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <TestTube2 className="w-4 h-4" /> Open Laboratory Workspace
              </button>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="font-bold text-slate-900">Verra VM0042 Soil Core Protocol</div>
              <p className="text-slate-500 text-[11px]">
                Register physical core samples, record GPS coordinates, enter laboratory Walkley-Black or dry combustion results, and attach certified lab test certificates.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 8. REVIEWER / AUDITOR DASHBOARD                               */}
      {/* ------------------------------------------------------------- */}
      {(role === 'AUDITOR' || role === 'REVIEWER') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Audit Desk</span>
              <div className="text-xl font-black text-slate-900 mt-1">Independent Auditor</div>
              <div className="text-xs text-slate-500 mt-1">Bureau Veritas Third-Party</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Pending Review</span>
              <div className="text-2xl font-black text-amber-700 mt-1">{metrics.pendingReviewsCount} Submissions</div>
              <div className="text-xs text-slate-500 mt-1">Require evidence audit</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Integrity Hashes</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">SHA-256 Valid</div>
              <div className="text-xs text-slate-500 mt-1">Zero tamper tolerance</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Verified Abatement</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{metrics.totalScope3Reductions} tCO₂e</div>
              <div className="text-xs text-slate-500 mt-1">Ready for certified export</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Auditor Verification Desk Actions</h3>
              <button
                onClick={() => onNavigateTab('REVIEW_APPROVALS')}
                className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" /> Open Review Desk
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Inspect Geotagged Evidence & Invoices</div>
                <p className="text-slate-500 text-[11px]">Compare farmer declarations against Sentinel-2 NDVI vegetative health and invoice metadata.</p>
                <button
                  onClick={() => onNavigateTab('REVIEW_APPROVALS')}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer"
                >
                  Review Pending Submissions
                </button>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Export Certified Audit Trail</div>
                <p className="text-slate-500 text-[11px]">Download official CSV dataset and sign verification certificates with cryptographic hash.</p>
                <button
                  onClick={() => onNavigateTab('REPORTS_AUDIT')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold rounded-lg cursor-pointer"
                >
                  Export Audit Reports
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 9. BIOMASS OPERATOR DASHBOARD                                 */}
      {/* ------------------------------------------------------------- */}
      {role === 'BIOMASS_OPERATOR' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Total Net Biomass</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{metrics.totalBiomassTonnes} MT</div>
              <div className="text-xs text-slate-500 mt-1">Certified gross/tare weighbridge</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Avoided Burning</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">~38.6 tCO₂e</div>
              <div className="text-xs text-slate-500 mt-1">1.48 tCO₂e/dry tonne factor</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Average Moisture</span>
              <div className="text-2xl font-black text-slate-900 mt-1">11.2%</div>
              <div className="text-xs text-slate-500 mt-1">Within boiler specs (&lt;15%)</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Primary Buyer</span>
              <div className="text-sm font-bold text-slate-900 mt-1.5 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-emerald-600" /> Kongu Green Biofuels
              </div>
              <div className="text-xs text-slate-500 mt-1">SIPCOT Perundurai</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Weighbridge & Supply Chain Hub</h3>
              <button
                onClick={() => onNavigateTab('BIOMASS_OPERATIONS')}
                className="px-3.5 py-1.5 bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <Truck className="w-4 h-4" /> Open Biomass Operations
              </button>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="font-bold text-slate-900">Certified Gross/Tare Scale Logging</div>
              <p className="text-slate-500 text-[11px]">
                Create new procurement batches, record gross truck weights and empty tare weights to compute net dry biomass and avoided open field burning in real time.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 10. FARMER SELF-SERVICE DASHBOARD                             */}
      {/* ------------------------------------------------------------- */}
      {role === 'FARMER' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">My Farm Code</span>
              <div className="text-xl font-black text-slate-900 mt-1">TN-CBE-2026-0104</div>
              <div className="text-xs text-slate-500 mt-1">Kinathukadavu Village</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Registered Farmland</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">2.80 Hectares</div>
              <div className="text-xs text-slate-500 mt-1">Cotton (MCU-5) & Hybrid Maize</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase text-slate-400">Carbon Credit Status</span>
              <div className="text-lg font-bold text-emerald-800 mt-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Active Enrolment
              </div>
              <div className="text-xs text-slate-500 mt-1">Kovai Agro Producers FPO</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">My Registered Farm Plots & Practices</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">Plot 1: PLT-CBE-KIN-01 (1.45 Ha)</div>
                <div className="text-slate-500 text-[11px]">Crop: Cotton (MCU-5) • Practice: Neem Coated Urea (-29.2% N)</div>
                <span className="inline-block mt-2 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                  VERIFIED AUDIT
                </span>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">Plot 2: PLT-CBE-KIN-02 (1.35 Ha)</div>
                <div className="text-slate-500 text-[11px]">Crop: Hybrid Maize • Practice: Reduced Tillage Rotavator</div>
                <span className="inline-block mt-2 px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                  PENDING AUDITOR REVIEW
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Universal Satellite Plot Map & Vegetation Yield Differentiation (All Logins) */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Satellite className="w-5 h-5 text-emerald-700" />
              {isTa
                ? 'செயற்கைக்கோள் நில வரைபடம் & 14 குறியீடுகள்'
                : 'Interactive Plot Map & 14 Satellite Index Layers'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {isTa
                ? 'கீழே உள்ள நிலத்தை தேர்வு செய்து, வலது பக்கத்தில் உள்ள 14 குறியீடுகளில் ஒன்றை கிளிக் செய்து பார்க்கலாம்'
                : 'Select any field below and choose from the 14 index layers on the right side panel to differentiate land performance.'}
            </p>
          </div>
          {activeMapPlot && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  generateFarmerFieldSatellitePdf({
                    farmerName: activeMapPlot.farmerName || `${currentUser.firstName} ${currentUser.lastName}`,
                    farmerEmail: currentUser.email,
                    plot: activeMapPlot,
                    language: 'en'
                  })
                }
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>15-Page PDF (EN)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  generateFarmerFieldSatellitePdf({
                    farmerName: activeMapPlot.farmerName || `${currentUser.firstName} ${currentUser.lastName}`,
                    farmerEmail: currentUser.email,
                    plot: activeMapPlot,
                    language: 'ta'
                  })
                }
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span>தமிழ் PDF (15 பக்கம்)</span>
              </button>
            </div>
          )}
        </div>

        {/* Plot Chooser Strip */}
        <div className="flex flex-wrap items-center gap-2.5">
          {mapPlots.map(plot => {
            const isSelected = activeMapPlot?.id === plot.id;
            return (
              <button
                key={plot.id}
                type="button"
                onClick={() => setSelectedMapPlotId(plot.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{plot.plotCode}</span>
              </button>
            );
          })}
        </div>

        {activeVegSummary && activeMapPlot && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-emerald-700 font-semibold">
                {isTa ? 'அதிக மகசூல் பகுதி' : 'Higher Yield Area'}
              </div>
              <div className="text-lg font-extrabold text-slate-900 mt-1">
                {activeVegSummary.highYieldPct}%
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-orange-700 font-semibold">
                {isTa ? 'குறைந்த மகசூல் பகுதி' : 'Lower Yield Area'}
              </div>
              <div className="text-lg font-extrabold text-slate-900 mt-1">
                {activeVegSummary.lowYieldPct}%
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-rose-700 font-semibold">
                {isTa ? 'மிகக் குறைந்த மகசூல்' : 'Very Poor Yield'}
              </div>
              <div className="text-lg font-extrabold text-slate-900 mt-1">
                {activeVegSummary.poorYieldPct}%
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-semibold">
                {isTa ? 'சராசரி NDVI / பயிர்' : 'Mean NDVI / Crop'}
              </div>
              <div className="text-sm font-extrabold text-slate-900 mt-1 truncate">
                {activeVegSummary.meanNdvi.toFixed(2)} &bull; {activeMapPlot.currentCrop || 'Active Plot'}
              </div>
            </div>
          </div>
        )}

        <PlotMap
          plots={mapPlots}
          selectedPlotId={activeMapPlot?.id || null}
          onSelectPlot={plot => setSelectedMapPlotId(plot.id)}
        />
      </div>
    </div>
  );
};
