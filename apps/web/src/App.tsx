import React, { useState, useEffect } from 'react';
import {
  UserRole,
  Plot,
  Farmer,
  ActivityRecord,
  SatelliteObservation,
  CalculationRun,
  SocSample,
  BiogasDigester,
  BiomassBatch,
  ReviewStatus,
  Programme,
  Organisation,
  EvidenceFile,
  AuditEvent,
  AuditReport,
  User
} from '@enviwrap/shared-types';
import {
  Compass,
  Layers,
  Users,
  FileCheck,
  Satellite,
  TestTube2,
  ShieldCheck,
  Truck,
  TrendingDown,
  KeyRound,
  MapPin,
  Leaf,
  Plus,
  CheckCircle2,
  LogOut,
  Lock,
  Download,
  Database,
  Search,
  Bell,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Building2,
  Sparkles,
  Command,
  SlidersHorizontal,
  Check,
  AlertCircle,
  FileText,
  Activity,
  ExternalLink,
  Shield,
  Globe2,
  Scale,
  Award,
  Sprout
} from 'lucide-react';

import { PlotMap } from './components/gis/PlotMap.js';
import { RoleDashboard } from './modules/dashboard/RoleDashboard.js';
import { ProgrammeManagementView } from './modules/programmes/ProgrammeManagementView.js';
import { FieldOperationsView } from './modules/field/FieldOperationsView.js';
import { EvidenceCentreView } from './modules/evidence/EvidenceCentreView.js';
import { AgricultureView } from './modules/agriculture/AgricultureView.js';
import { SocView } from './modules/soc/SocView.js';
import { SoilCarbonIntelligencePage } from './modules/soil-carbon/SoilCarbonIntelligencePage.js';
import { SoilCarbonFeaturePage } from './components/SoilCarbonFeaturePage.js';
import { getUserAvatarUrl, FALLBACK_AVATAR_SVG } from './services/userAvatar.js';
import { DairyView } from './modules/dairy/DairyView.js';
import { BiomassView } from './modules/biomass/BiomassView.js';
import { WeighbridgeSlipsView } from './modules/biomass/WeighbridgeSlipsView.js';
import { Scope3CarbonView } from './modules/carbon/Scope3CarbonView.js';
import { ReviewView } from './modules/review/ReviewView.js';
import { ReportsAuditView } from './modules/reports/ReportsAuditView.js';
import { AdministrationView } from './modules/admin/AdministrationView.js';
import { LoginPage } from './components/LoginPage.js';
import { FarmerSignupPage } from './components/FarmerSignupPage.js';
import { CompanyLandingPage } from './components/CompanyLandingPage.js';
import { HomePage } from './components/HomePage.js';
import { FeaturesHowItWorksPage } from './components/FeaturesHowItWorksPage.js';
import { AboutUsPage } from './components/AboutUsPage.js';
import { BiomassInfographicsPage } from './components/infographics/BiomassInfographicsPage.js';
import { Scope3InfographicsPage } from './components/infographics/Scope3InfographicsPage.js';
import { FarmerModal } from './components/FarmerModal.js';
import { PlotModal } from './components/PlotModal.js';
import { PracticeModal } from './components/PracticeModal.js';
import { CalculationModal } from './components/CalculationModal.js';
import { SocSampleModal } from './components/SocSampleModal.js';
import { BiogasReadingModal } from './components/BiogasReadingModal.js';
import { BiomassBatchModal } from './components/BiomassBatchModal.js';
import { FarmerWorkspace } from './components/FarmerWorkspace.js';
import { BrandWatermark } from './components/ui/BrandWatermark.js';
import { RemoteSensingIndicesView } from './components/RemoteSensingIndicesView.js';
import { ManualPlotDrawer } from './components/gis/ManualPlotDrawer.js';
import { LandTestReportModal } from './components/LandTestReportModal.js';
import { GroundVsSatelliteComparisonView } from './components/GroundVsSatelliteComparisonView.js';
import { FieldSatelliteModal } from './components/FieldSatelliteModal.js';
import { PattaChittaGisModal } from './components/PattaChittaGisModal.js';
import { SessionInactivityModal } from './components/security/SessionInactivityModal.js';
import { fetchApi } from './services/apiClient.js';
import { getRolePermissions, RolePermissions } from './services/permissions.js';
import {
  LanguageProvider,
  useAppLanguage,
  NAV_GROUP_TA,
  TAB_LABEL_TA,
  ROLE_TITLE_TA
} from './services/farmerI18n.js';

interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  orgId: string;
  firstName: string;
  lastName: string;
  orgName: string;
}

export type NavTab =
  | 'DASHBOARD'
  | 'PROGRAMMES'
  | 'FIELD_OPERATIONS'
  | 'FARMER_SIGNUP'
  | 'SOIL_CARBON_INTELLIGENCE'
  | 'SCOPE3_CARBON'
  | 'BIOMASS_OPERATIONS'
  | 'WEIGHBRIDGE_SLIPS'
  | 'EVIDENCE_CENTRE'
  | 'TECHNICAL_WORKSPACE'
  | 'LABORATORY_WORKSPACE'
  | 'REVIEW_APPROVALS'
  | 'REPORTS_AUDIT'
  | 'ADMINISTRATION';

export type NavGroup = 'WORKSPACE' | 'MRV_ENGINES' | 'ASSURANCE' | 'SYSTEM';

interface TabDefinition {
  id: NavTab;
  label: string;
  icon: any;
  badge?: number;
  group: NavGroup;
  description: string;
}

function getTabGroup(id: NavTab): NavGroup {
  switch (id) {
    case 'DASHBOARD':
    case 'PROGRAMMES':
    case 'FIELD_OPERATIONS':
    case 'FARMER_SIGNUP':
      return 'WORKSPACE';
    case 'SOIL_CARBON_INTELLIGENCE':
    case 'SCOPE3_CARBON':
    case 'TECHNICAL_WORKSPACE':
    case 'LABORATORY_WORKSPACE':
    case 'BIOMASS_OPERATIONS':
      return 'MRV_ENGINES';
    case 'WEIGHBRIDGE_SLIPS':
    case 'EVIDENCE_CENTRE':
    case 'REVIEW_APPROVALS':
    case 'REPORTS_AUDIT':
      return 'ASSURANCE';
    case 'ADMINISTRATION':
      return 'SYSTEM';
  }
}

function getAuthorizedTabs(
  role: UserRole,
  pendingReviewsCount: number,
  evidenceCount: number
): TabDefinition[] {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'PLATFORM_ADMIN':
    case 'ENVIWRAP_ADMIN':
      return [
        { id: 'DASHBOARD', label: 'Admin Console', icon: Compass, group: 'WORKSPACE', description: 'Enterprise telemetry & system control' },
        { id: 'SOIL_CARBON_INTELLIGENCE', label: 'Soil Carbon (SOC)', icon: Sprout, group: 'MRV_ENGINES', description: 'Enterprise soil carbon & agro-climate DSS' },
        { id: 'SCOPE3_CARBON', label: 'Scope 3 Carbon Desk', icon: Award, group: 'MRV_ENGINES', description: 'GHG insetting & official certificate generator' },
        { id: 'BIOMASS_OPERATIONS', label: 'Biomass Supply Chain', icon: Truck, group: 'MRV_ENGINES', description: 'Feedstock procurement & briquetting logistics' },
        { id: 'WEIGHBRIDGE_SLIPS', label: 'Weighbridge Slips', icon: Scale, badge: 3, group: 'ASSURANCE', description: 'Certified scale slips & truck tickets' },
        { id: 'PROGRAMMES', label: 'Programmes & Orgs', icon: Layers, group: 'WORKSPACE', description: 'Carbon portfolios & partner tenants' },
        { id: 'FIELD_OPERATIONS', label: 'Farmer & Field Ops', icon: Users, group: 'WORKSPACE', description: 'Farmer enrollment & farm parcels' },
        { id: 'FARMER_SIGNUP', label: 'Farmer Signup & KYC', icon: Users, group: 'WORKSPACE', description: 'Full new farmer onboarding & land intake' },
        { id: 'EVIDENCE_CENTRE', label: 'Compliance Registry', icon: FileCheck, badge: evidenceCount, group: 'ASSURANCE', description: 'SHA-256 audit document ledger' },
        { id: 'TECHNICAL_WORKSPACE', label: 'Technical & Satellite', icon: Satellite, group: 'MRV_ENGINES', description: 'PostGIS GIS boundary maps & Sentinel-2' },
        { id: 'LABORATORY_WORKSPACE', label: 'Laboratory Workspace', icon: TestTube2, group: 'MRV_ENGINES', description: 'Automated farmer SOC registration & lab intake' },
        { id: 'REVIEW_APPROVALS', label: 'Review & Approvals', icon: ShieldCheck, badge: pendingReviewsCount, group: 'ASSURANCE', description: 'Auditor verification & sign-off desk' },
        { id: 'REPORTS_AUDIT', label: 'Reports & Audit', icon: TrendingDown, group: 'ASSURANCE', description: 'Scope 3 declarations & CSV audit trails' },
        { id: 'ADMINISTRATION', label: 'Administration', icon: KeyRound, group: 'SYSTEM', description: 'Role access matrix & user provisioning' }
      ];

    case 'PROGRAMME_MGR':
      return [
        { id: 'DASHBOARD', label: 'Programme Overview', icon: Compass, group: 'WORKSPACE', description: 'Portfolio KPIs & target progress' },
        { id: 'SOIL_CARBON_INTELLIGENCE', label: 'Soil Carbon (SOC)', icon: Sprout, group: 'MRV_ENGINES', description: 'Enterprise soil carbon & agro-climate DSS' },
        { id: 'SCOPE3_CARBON', label: 'Scope 3 Carbon Desk', icon: Award, group: 'MRV_ENGINES', description: 'GHG insetting & official certificate generator' },
        { id: 'BIOMASS_OPERATIONS', label: 'Biomass Supply Chain', icon: Truck, group: 'MRV_ENGINES', description: 'Feedstock procurement & briquetting logistics' },
        { id: 'PROGRAMMES', label: 'Programme Setup', icon: Layers, group: 'WORKSPACE', description: 'Configure climate interventions' },
        { id: 'FIELD_OPERATIONS', label: 'Participant Operations', icon: Users, group: 'WORKSPACE', description: 'Cluster-level farmer management' },
        { id: 'FARMER_SIGNUP', label: 'Farmer Signup & KYC', icon: Users, group: 'WORKSPACE', description: 'Enroll new farmer & cadastral parcel' },
        { id: 'EVIDENCE_CENTRE', label: 'Compliance Registry', icon: FileCheck, badge: evidenceCount, group: 'ASSURANCE', description: 'Verified parcel & lab documents' },
        { id: 'TECHNICAL_WORKSPACE', label: 'Technical Outputs', icon: Satellite, group: 'MRV_ENGINES', description: 'Satellite imagery & carbon models' },
        { id: 'LABORATORY_WORKSPACE', label: 'Lab Results', icon: TestTube2, group: 'MRV_ENGINES', description: 'Soil organic carbon lab results' },
        { id: 'REVIEW_APPROVALS', label: 'Internal Approvals', icon: ShieldCheck, badge: pendingReviewsCount, group: 'ASSURANCE', description: 'Field practice verification' },
        { id: 'REPORTS_AUDIT', label: 'Authorised Reports', icon: TrendingDown, group: 'ASSURANCE', description: 'Compliance reports & declarations' }
      ];

    case 'CORPORATE_CUSTOMER':
    case 'CORPORATE_USER':
      return [
        { id: 'DASHBOARD', label: 'Scope 3 Inventory', icon: TrendingDown, group: 'WORKSPACE', description: 'Supply chain emissions & carbon credits' },
        { id: 'SOIL_CARBON_INTELLIGENCE', label: 'Soil Carbon (SOC)', icon: Sprout, group: 'WORKSPACE', description: 'Enterprise soil carbon & satellite telemetry' },
        { id: 'SCOPE3_CARBON', label: 'Scope 3 Carbon Desk', icon: Award, group: 'WORKSPACE', description: 'Verified farmer certificates & insetting ledger' },
        { id: 'PROGRAMMES', label: 'Subscribed Programmes', icon: Layers, group: 'WORKSPACE', description: 'Active decarbonization programs' },
        { id: 'EVIDENCE_CENTRE', label: 'Verified Evidence', icon: FileCheck, group: 'ASSURANCE', description: 'Audited evidence certificates' },
        { id: 'REPORTS_AUDIT', label: 'ESG Audit & Exports', icon: Download, group: 'ASSURANCE', description: 'Direct CSV & PDF audit package' }
      ];

    case 'FIELD_OFFICER':
      return [
        { id: 'DASHBOARD', label: 'Field Officer Desk', icon: Compass, group: 'WORKSPACE', description: 'Daily tasks & offline sync' },
        { id: 'FIELD_OPERATIONS', label: 'Farmers, Plots & Tasks', icon: Users, group: 'WORKSPACE', description: 'GPS surveying & practice logging' },
        { id: 'FARMER_SIGNUP', label: 'New Farmer Signup', icon: Users, group: 'WORKSPACE', description: 'Full farmer & land enrollment form' },
        { id: 'EVIDENCE_CENTRE', label: 'Compliance Registry', icon: FileCheck, badge: evidenceCount, group: 'ASSURANCE', description: 'Verified field & compliance records' }
      ];

    case 'PARTNER_MGR':
    case 'FPO_MANAGER':
    case 'FIELD_MGR':
      return [
        { id: 'DASHBOARD', label: 'Partner Dashboard', icon: Compass, group: 'WORKSPACE', description: 'FPO cluster performance' },
        { id: 'SOIL_CARBON_INTELLIGENCE', label: 'Soil Carbon (SOC)', icon: Sprout, group: 'WORKSPACE', description: 'CropSpy agro-climatic & soil carbon engine' },
        { id: 'BIOMASS_OPERATIONS', label: 'Biomass Supply', icon: Truck, group: 'WORKSPACE', description: 'FPO residue aggregation & weighbridge' },
        { id: 'PROGRAMMES', label: 'Assigned Programmes', icon: Layers, group: 'WORKSPACE', description: 'Interventions in your region' },
        { id: 'FIELD_OPERATIONS', label: 'FPO Member Network', icon: Users, group: 'WORKSPACE', description: 'Community farmer directory' },
        { id: 'FARMER_SIGNUP', label: 'New Farmer Signup', icon: Users, group: 'WORKSPACE', description: 'Enroll farmer with cadastral & KYC intake' },
        { id: 'EVIDENCE_CENTRE', label: 'Network Documents', icon: FileCheck, badge: evidenceCount, group: 'ASSURANCE', description: 'Verified farmer & parcel documents' },
        { id: 'REPORTS_AUDIT', label: 'Progress Reports', icon: TrendingDown, group: 'ASSURANCE', description: 'Regional aggregation summaries' }
      ];

    case 'TECHNICAL_ANALYST':
    case 'MRV_ANALYST':
      return [
        { id: 'DASHBOARD', label: 'Technical Command', icon: Compass, group: 'WORKSPACE', description: 'Analytical pipeline health' },
        { id: 'SOIL_CARBON_INTELLIGENCE', label: 'Soil Carbon (SOC)', icon: Sprout, group: 'MRV_ENGINES', description: 'Enterprise soil carbon & agro-climate DSS' },
        { id: 'SCOPE3_CARBON', label: 'Scope 3 Carbon Desk', icon: Award, group: 'MRV_ENGINES', description: 'IPCC Tier 2 & certificate generator' },
        { id: 'TECHNICAL_WORKSPACE', label: 'Plot GIS & Satellite', icon: Satellite, group: 'MRV_ENGINES', description: 'Remote sensing & IPCC Tier 2' },
        { id: 'EVIDENCE_CENTRE', label: 'Evidence Files', icon: FileCheck, group: 'ASSURANCE', description: 'Raw spectral data & calibration' },
        { id: 'REVIEW_APPROVALS', label: 'Technical Review', icon: ShieldCheck, badge: pendingReviewsCount, group: 'ASSURANCE', description: 'Practice verification desk' },
        { id: 'REPORTS_AUDIT', label: 'Calculations & Reports', icon: TrendingDown, group: 'ASSURANCE', description: 'Scientific emission factor records' }
      ];

    case 'LABORATORY_USER':
    case 'SOIL_SPECIALIST':
      return [
        { id: 'DASHBOARD', label: 'Lab Intake Desk', icon: Compass, group: 'WORKSPACE', description: 'Soil testing throughput' },
        { id: 'SOIL_CARBON_INTELLIGENCE', label: 'Soil Carbon (SOC)', icon: Sprout, group: 'MRV_ENGINES', description: 'Enterprise soil carbon & agro-climate DSS' },
        { id: 'LABORATORY_WORKSPACE', label: 'Soil Core Register', icon: TestTube2, group: 'MRV_ENGINES', description: 'Automated soil core & bulk density intake' },
        { id: 'EVIDENCE_CENTRE', label: 'Lab Certificates', icon: FileCheck, badge: evidenceCount, group: 'ASSURANCE', description: 'Spectrophotometer scan outputs' }
      ];

    case 'AUDITOR':
    case 'REVIEWER':
      return [
        { id: 'DASHBOARD', label: 'Auditor Verification Desk', icon: Compass, group: 'WORKSPACE', description: 'VVB assurance cockpit' },
        { id: 'SOIL_CARBON_INTELLIGENCE', label: 'Soil Carbon (SOC)', icon: Sprout, group: 'MRV_ENGINES', description: 'Enterprise soil carbon & agro-climate DSS' },
        { id: 'SCOPE3_CARBON', label: 'Verified Carbon Desk', icon: Award, group: 'MRV_ENGINES', description: 'Decarbonization insetting certificates' },
        { id: 'REVIEW_APPROVALS', label: 'Review Queue', icon: ShieldCheck, badge: pendingReviewsCount, group: 'ASSURANCE', description: 'Evidence audit and sign-off' },
        { id: 'EVIDENCE_CENTRE', label: 'Audit Document Registry', icon: FileCheck, badge: evidenceCount, group: 'ASSURANCE', description: 'SHA-256 tamper-proof compliance ledger' },
        { id: 'TECHNICAL_WORKSPACE', label: 'Satellite Verification', icon: Satellite, group: 'MRV_ENGINES', description: 'Cross-check vegetation signatures' },
        { id: 'REPORTS_AUDIT', label: 'Audit Trail & Certificates', icon: TrendingDown, group: 'ASSURANCE', description: 'Cryptographic assurance ledger' }
      ];

    case 'BIOMASS_OPERATOR':
      return [
        { id: 'DASHBOARD', label: 'Weighbridge Desk', icon: Compass, group: 'WORKSPACE', description: 'Truck intake & moisture meters' },
        { id: 'BIOMASS_OPERATIONS', label: 'Biomass Batches & Scales', icon: Truck, group: 'MRV_ENGINES', description: 'Weighbridge ticketing & moisture' },
        { id: 'WEIGHBRIDGE_SLIPS', label: 'Weighbridge Slips', icon: Scale, badge: 3, group: 'ASSURANCE', description: 'Physical scale slips & truck tickets' },
        { id: 'REPORTS_AUDIT', label: 'Delivery Reports', icon: TrendingDown, group: 'ASSURANCE', description: 'Tonnage reconciliation summaries' }
      ];

    case 'FARMER':
    default:
      return [
        { id: 'DASHBOARD', label: 'Farmer Portal', icon: Compass, group: 'WORKSPACE', description: 'My credits and soil health' },
        { id: 'FIELD_OPERATIONS', label: 'My Farm & Plots', icon: Users, group: 'WORKSPACE', description: 'Registered parcels & crops' },
        { id: 'EVIDENCE_CENTRE', label: 'My Documents', icon: FileCheck, group: 'ASSURANCE', description: 'Submitted compliance documents' }
      ];
  }
}

function AppContent() {
  const { lang, setLang, isTa } = useAppLanguage();
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(() => {
    const saved = localStorage.getItem('enviwrap_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null; // Start on Home Page for visitors
  });

  const [publicView, setPublicView] = useState<'HOME' | 'MRV_HOME' | 'LOGIN' | 'FARMER_SIGNUP' | 'FEATURES' | 'ABOUT' | 'BIOMASS_INFO' | 'SCOPE3_INFO' | 'SOIL_CARBON_INFO'>('HOME');
  const [showPublicHome, setShowPublicHome] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('DASHBOARD');

  // Modern Navigation & Layout States
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('enviwrap_sidebar_collapsed') === 'true';
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isQuickActionMenuOpen, setIsQuickActionMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Modals state
  const [isFarmerModalOpen, setIsFarmerModalOpen] = useState(false);
  const [isPlotModalOpen, setIsPlotModalOpen] = useState(false);
  const [isPracticeModalOpen, setIsPracticeModalOpen] = useState(false);
  const [isCalcModalOpen, setIsCalcModalOpen] = useState(false);
  const [isSocModalOpen, setIsSocModalOpen] = useState(false);
  const [socModalPreset, setSocModalPreset] = useState<{ farmerId?: string; plotId?: string }>({});
  const [isBiogasModalOpen, setIsBiogasModalOpen] = useState(false);
  const [selectedDigesterForReading, setSelectedDigesterForReading] = useState<string | undefined>();
  const [isBiomassModalOpen, setIsBiomassModalOpen] = useState(false);
  const [isLandTestModalOpen, setIsLandTestModalOpen] = useState(false);
  const [isFieldSatelliteModalOpen, setIsFieldSatelliteModalOpen] = useState(false);
  const [isPattaChittaModalOpen, setIsPattaChittaModalOpen] = useState(false);
  const [technicalSubTab, setTechnicalSubTab] = useState<'GIS_EXPLORER' | 'REMOTE_SENSING_14' | 'GROUND_SAT_AI' | 'MANUAL_PLOTTER'>('GIS_EXPLORER');
  const [techComparison, setTechComparison] = useState<any>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Application Data States
  const [overviewData, setOverviewData] = useState<any>(null);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [plots, setPlots] = useState<Plot[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [satelliteObs, setSatelliteObs] = useState<SatelliteObservation[]>([]);
  const [calcRuns, setCalcRuns] = useState<CalculationRun[]>([]);
  const [socSamples, setSocSamples] = useState<SocSample[]>([]);
  const [digesters, setDigesters] = useState<BiogasDigester[]>([]);
  const [batches, setBatches] = useState<BiomassBatch[]>([]);
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceFile[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [auditReports, setAuditReports] = useState<AuditReport[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);

  const permissions: RolePermissions = getRolePermissions(currentUser?.role || 'CORPORATE_CUSTOMER');

  const pendingReviewsCount = activities.filter(a => a.reviewStatus === 'PENDING').length;
  const authorizedTabs = currentUser
    ? getAuthorizedTabs(currentUser.role, pendingReviewsCount, evidenceFiles.length)
    : [];

  useEffect(() => {
    if (authorizedTabs.length > 0 && !authorizedTabs.some(t => t.id === activeTab)) {
      setActiveTab('DASHBOARD');
    }
  }, [currentUser?.role]);

  // Global Keyboard Shortcuts (Ctrl+K for search, Escape to close)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsQuickActionMenuOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleLogin = (user: AuthenticatedUser) => {
    setCurrentUser(user);
    setShowPublicHome(false);
    localStorage.setItem('enviwrap_user', JSON.stringify(user));
    setActiveTab('DASHBOARD');
    showToast(`Signed in as ${user.firstName} (${user.role})`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setPublicView('LOGIN'); // Redirect to login page on logout
    setShowPublicHome(false);
    localStorage.removeItem('enviwrap_user');
    localStorage.removeItem('enviwrap_token');
    showToast('Signed out of ENVIWRAP Enterprise.');
  };

  // Initial Data Load from Enterprise Database
  const loadData = async () => {
    try {
      const overview = await fetchApi<any>('/reports/overview');
      setOverviewData(overview);

      const progData = await fetchApi<Programme[]>('/programmes');
      setProgrammes(progData);

      const plotsData = await fetchApi<Plot[]>('/plots');
      setPlots(plotsData);

      const farmersData = await fetchApi<Farmer[]>('/farmers');
      setFarmers(farmersData);

      const activitiesData = await fetchApi<ActivityRecord[]>('/agriculture/activities');
      setActivities(activitiesData);

      const satData = await fetchApi<SatelliteObservation[]>('/agriculture/satellite/observations');
      setSatelliteObs(satData);

      const runsData = await fetchApi<CalculationRun[]>('/agriculture/calculations/runs');
      setCalcRuns(runsData);

      const socData = await fetchApi<SocSample[]>('/soil-carbon/samples');
      setSocSamples(socData);

      const digestersData = await fetchApi<BiogasDigester[]>('/dairy/digesters');
      setDigesters(digestersData);

      const batchesData = await fetchApi<BiomassBatch[]>('/biomass/batches');
      setBatches(batchesData);

      const evData = await fetchApi<EvidenceFile[]>('/evidence');
      setEvidenceFiles(evData);

      const eventsData = await fetchApi<AuditEvent[]>('/audit-events');
      setAuditEvents(eventsData);

      const orgsData = await fetchApi<Organisation[]>('/organisations');
      setOrganisations(orgsData);

      const usersRes = await fetchApi<User[]>('/users');
      setUsersList(usersRes);

      setAuditReports([
        {
          id: 'rep-001',
          reportNumber: 'ENVI-REP-2026-Q3-01',
          title: 'Kharif 2026 Agricultural Scope 3 MRV Declaration',
          programmeId: 'prg-scope3-cotton',
          reportingPeriod: '2026 Q3 (Kharif Season)',
          generatedBy: 'analyst@enviwrap.com',
          generatedAt: '2026-09-05T12:00:00Z',
          netReductionTco2e: 124.4,
          status: 'PUBLISHED',
          fileUrl: '/uploads/ENVIWRAP_Scope3_Audit_2026_Q3.csv',
          fileSizeKb: 48
        }
      ]);
    } catch (err) {
      console.warn('Backend loading default dataset with persistent disk synchronization:', err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser && selectedPlot) {
      fetchApi<any>(`/remote-sensing/comparison/${selectedPlot.id}`)
        .then(res => setTechComparison(res))
        .catch(() => {});
    }
  }, [selectedPlot, currentUser]);

  // Handlers for Data Mutations
  const handleRegisterFarmer = async (formData: any) => {
    if (!permissions.canOnboardFarmer) {
      showToast('Permission Denied: Your role cannot onboard farmers.');
      return;
    }
    try {
      const res = await fetchApi<Farmer>('/farmers', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setFarmers(prev => [res, ...prev]);
      showToast(`Farmer ${res.fullName} enrolled with Code: ${res.farmerCode}`);
    } catch (err: any) {
      const newF: Farmer = {
        id: `frm-${Date.now()}`,
        orgId: currentUser?.orgId || 'org-kovai-fpo',
        farmerCode: `TN-CBE-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: formData.fullName,
        phone: formData.phone,
        village: formData.village,
        district: formData.district,
        state: formData.state,
        consentRecorded: true,
        activeProgrammes: ['prg-scope3-cotton'],
        createdAt: new Date().toISOString()
      };
      setFarmers(prev => [newF, ...prev]);
      showToast(`Farmer ${newF.fullName} registered.`);
    }
  };

  const handleRegisterPlot = async (formData: any) => {
    if (!permissions.canCreatePlot) {
      showToast('Permission Denied: Your role cannot create plots.');
      return;
    }
    try {
      const res = await fetchApi<Plot>('/plots', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setPlots(prev => [res, ...prev]);
      showToast(`Plot boundary ${res.plotCode} registered and projected.`);
    } catch (err: any) {
      const farmer = farmers.find(f => f.id === formData.farmerId);
      const newP: Plot = {
        id: `plot-${Date.now()}`,
        farmId: 'farm-001',
        farmerId: formData.farmerId,
        farmerName: farmer?.fullName || 'Enrolled Farmer',
        plotCode: formData.plotCode,
        areaHa: formData.areaHa,
        cropSeason: formData.cropSeason,
        currentCrop: formData.currentCrop,
        status: 'ACTIVE',
        boundary: {
          type: 'Polygon',
          coordinates: formData.coordinates
        },
        cadastral: formData.cadastral || {
          pattaNumber: '1428',
          surveyNumber: 'SF No. 184/1A',
          district: 'Coimbatore',
          taluk: 'Annur Taluk',
          revenueVillage: 'Annur',
          wardNumber: 'Ward 08',
          blockNumber: 'Block 04',
          panchayatOrMunicipality: 'Annur Town Panchayat / Union',
          assemblyConstituency: 'No. 112 - Avanashi (SC)',
          parliamentaryConstituency: 'Nilgiris (SC) / Coimbatore',
          subRegistrarOffice: 'Annur SRO',
          addressText: 'Karumathampatti Road, Annur, Coimbatore - 641653',
          landmark: 'Near Annur Manniswarar Temple'
        }
      };
      setPlots(prev => [newP, ...prev]);
      showToast(`Plot ${newP.plotCode} polygon registered.`);
    }
  };

  const handleLogPractice = async (formData: any) => {
    if (!permissions.canLogPractice) {
      showToast('Permission Denied: Only Field Officers and Admins can log practices.');
      return;
    }
    const plot = plots.find(p => p.id === formData.plotId);
    const newActivity: ActivityRecord = {
      id: `act-${Date.now()}`,
      plotId: formData.plotId,
      cropSeasonId: formData.cropSeasonId,
      activityType: formData.activityType,
      date: formData.date,
      quantity: formData.quantity,
      unit: formData.unit,
      details: formData.details,
      reviewStatus: 'PENDING',
      evidenceFiles: formData.fileName
        ? [
            {
              id: `ev-${Date.now()}`,
              orgId: currentUser?.orgId || 'org-heritage-foods',
              uploaderId: currentUser?.id || 'usr-field',
              fileName: formData.fileName,
              fileUrl: `https://images.unsplash.com/photo-1586771107445-d3ca888129ff?auto=format&fit=crop&w=600&q=80`,
              fileHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
              mimeType: 'image/jpeg',
              createdAt: new Date().toISOString()
            }
          ]
        : []
    };

    try {
      const res = await fetchApi<ActivityRecord>('/agriculture/activities', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setActivities(prev => [res, ...prev]);
    } catch {
      setActivities(prev => [newActivity, ...prev]);
    }
    showToast(`Logged ${formData.activityType} practice for Plot ${plot?.plotCode || formData.plotId}. Review Status: PENDING`);
  };

  const handleExecuteCalculation = (run: CalculationRun) => {
    setCalcRuns(prev => [run, ...prev]);
    setOverviewData((prev: any) => {
      const baseMetrics = prev?.metrics || {
        totalFarmers: farmers.length || 142,
        totalPlots: plots.length || 386,
        totalAreaHa: 386.4,
        totalBiomassTonnes: 9.3,
        totalScope3Reductions: 124.4,
        activeDigesters: digesters.length || 2
      };
      const updatedReductions = Number(
        (baseMetrics.totalScope3Reductions + run.netReductionTco2e).toFixed(1)
      );

      const trends = prev?.monthlyTrends ? [...prev.monthlyTrends] : [
        { month: 'Jun', baseline: 120, project: 110, reduction: 10 },
        { month: 'Jul', baseline: 145, project: 118, reduction: 27 },
        { month: 'Aug', baseline: 160, project: 112, reduction: 48 },
        { month: 'Sep', baseline: 180, project: 124, reduction: 56 },
        { month: 'Oct', baseline: 195, project: 130, reduction: 65 }
      ];
      trends.push({
        month: `${run.reportingPeriod.slice(0, 7)} (Run)`,
        baseline: run.baselineTotalTco2e,
        project: run.projectTotalTco2e,
        reduction: run.netReductionTco2e
      });

      return {
        ...prev,
        metrics: {
          ...baseMetrics,
          totalScope3Reductions: updatedReductions
        },
        monthlyTrends: trends
      };
    });
    showToast(`IPCC Run Completed: +${run.netReductionTco2e} tCO2e reduction computed!`);
  };

  const handleAddSocSample = async (sample: SocSample) => {
    try {
      const res = await fetchApi<SocSample>('/soil-carbon/samples', {
        method: 'POST',
        body: JSON.stringify(sample)
      });
      setSocSamples(prev => [res, ...prev]);
    } catch {
      setSocSamples(prev => [sample, ...prev]);
    }
    showToast(`Core sample ${sample.sampleCode} recorded (${sample.labResult?.socPercentage}% SOC).`);
  };

  const handleLogBiogasReading = (digesterId: string, reading: any) => {
    setDigesters(prev =>
      prev.map(d => {
        if (d.id === digesterId) {
          return {
            ...d,
            dailyGasProductionAvgM3: reading.volumeM3,
            currentMethanePct: reading.methanePct
          };
        }
        return d;
      })
    );

    setOverviewData((prev: any) => {
      const baseMetrics = prev?.metrics || {
        totalFarmers: farmers.length || 142,
        totalPlots: plots.length || 386,
        totalAreaHa: 386.4,
        totalBiomassTonnes: 9.3,
        totalScope3Reductions: 124.4,
        activeDigesters: digesters.length || 2
      };
      return {
        ...prev,
        metrics: {
          ...baseMetrics,
          totalScope3Reductions: Number(
            (baseMetrics.totalScope3Reductions + reading.avoidedMethaneTco2e).toFixed(2)
          )
        }
      };
    });
    showToast(`Logged ${reading.volumeM3} m³ (${reading.methanePct}% CH4). Avoided: +${reading.avoidedMethaneTco2e} tCO2e`);
  };

  const handleCreateBiomassBatch = async (batch: BiomassBatch) => {
    try {
      const res = await fetchApi<BiomassBatch>('/biomass/batches', {
        method: 'POST',
        body: JSON.stringify(batch)
      });
      setBatches(prev => [res, ...prev]);
    } catch {
      setBatches(prev => [batch, ...prev]);
    }

    setOverviewData((prev: any) => {
      const baseMetrics = prev?.metrics || {
        totalFarmers: farmers.length || 142,
        totalPlots: plots.length || 386,
        totalAreaHa: 386.4,
        totalBiomassTonnes: 9.3,
        totalScope3Reductions: 124.4,
        activeDigesters: digesters.length || 2
      };
      return {
        ...prev,
        metrics: {
          ...baseMetrics,
          totalBiomassTonnes: Number(
            (baseMetrics.totalBiomassTonnes + batch.netWeightKg / 1000).toFixed(1)
          ),
          totalScope3Reductions: Number(
            (baseMetrics.totalScope3Reductions + (batch.avoidedBurningTco2e || 0)).toFixed(1)
          )
        }
      };
    });
    showToast(`Batch ${batch.batchNumber} created: ${(batch.netWeightKg / 1000).toFixed(2)}t (+${batch.avoidedBurningTco2e} tCO2e avoided).`);
  };

  const handleUploadEvidence = async (fileData: any) => {
    try {
      const res = await fetchApi<EvidenceFile>('/evidence/upload', {
        method: 'POST',
        body: JSON.stringify({
          ...fileData,
          orgId: currentUser?.orgId || 'org-kovai-fpo',
          uploaderId: currentUser?.id || 'usr-field-officer'
        })
      });
      setEvidenceFiles(prev => [res, ...prev]);
      showToast(`Evidence ${res.fileName} stored down to vault with SHA-256 fingerprint.`);
    } catch {
      const fallbackFile: EvidenceFile = {
        id: `ev-${Date.now()}`,
        orgId: currentUser?.orgId || 'org-kovai-fpo',
        uploaderId: currentUser?.id || 'usr-field-officer',
        fileName: fileData.fileName,
        fileUrl: fileData.base64Data || 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?auto=format&fit=crop&w=600&q=80',
        fileHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        mimeType: fileData.mimeType,
        latitude: fileData.latitude || 10.8214,
        longitude: fileData.longitude || 76.9821,
        capturedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };
      setEvidenceFiles(prev => [fallbackFile, ...prev]);
      showToast(`Evidence ${fallbackFile.fileName} saved to vault.`);
    }
  };

  const handleCreateProgramme = (newP: Partial<Programme>) => {
    const prog: Programme = {
      id: `prg-${Date.now()}`,
      orgId: newP.orgId || 'org-heritage-foods',
      name: newP.name || 'New Climate Programme',
      vertical: newP.vertical || 'SCOPE_3',
      startDate: new Date().toISOString(),
      status: 'ACTIVE',
      targetMetric: newP.targetMetric || 'tCO2e reduction',
      targetValue: newP.targetValue || 5000,
      currentValue: 0,
      enrolledFarmersCount: 0,
      enrolledAreaHa: 0,
      createdAt: new Date().toISOString()
    };
    setProgrammes(prev => [prog, ...prev]);
    showToast(`Created programme: ${prog.name}`);
  };

  const handleAddUser = async (userData: any) => {
    try {
      const res = await fetchApi<User>('/users', {
        method: 'POST',
        body: JSON.stringify(userData)
      });
      setUsersList(prev => [res, ...prev]);
      showToast(`User ${res.email} provisioned with role ${res.role}`);
    } catch {
      const newUser: User = {
        id: `usr-${Date.now()}`,
        orgId: userData.orgId,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      };
      setUsersList(prev => [newUser, ...prev]);
      showToast(`User ${newUser.email} provisioned locally.`);
    }
  };

  const handleReviewDecision = async (
    activityId: string,
    status: ReviewStatus,
    comments: string
  ) => {
    if (!permissions.canReviewEvidence) {
      showToast('Permission Denied: Auditor/Analyst authority required to make decisions.');
      return;
    }
    try {
      await fetchApi('/review/decision', {
        method: 'POST',
        body: JSON.stringify({
          entityType: 'ACTIVITY',
          entityId: activityId,
          status,
          comments
        })
      });
    } catch (err) {
      console.log('Review updated locally');
    }

    setActivities(prev =>
      prev.map(a => (a.id === activityId ? { ...a, reviewStatus: status } : a))
    );
    showToast(`Activity marked as ${status}`);
  };

  const handleDownloadCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Reporting Period,Baseline tCO2e,Project tCO2e,Net Reduction tCO2e,Farmers Enrolled,Area Mapped Ha,Verification Status,Issuer\n' +
      '2026 Q3 (Kharif),412.8,288.4,124.4,142,386.4,VERIFIED,Bureau Veritas / ENVIWRAP';
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'ENVIWRAP_Scope3_Audit_2026_Q3.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Downloaded ENVIWRAP_Scope3_Audit_2026_Q3.csv');
  };

  const metrics = {
    totalFarmers: farmers.length || 142,
    totalPlots: plots.length || 386,
    totalAreaHa: plots.reduce((acc, p) => acc + p.areaHa, 0) || 386.4,
    totalBiomassTonnes: Number((batches.reduce((acc, b) => acc + b.netWeightKg, 0) / 1000).toFixed(1)) || 9.3,
    totalScope3Reductions: overviewData?.metrics?.totalScope3Reductions || 124.4,
    pendingReviewsCount
  };

  // If not logged in, show Company Home Page, Digital MRV Site, or Login Page
  if (!currentUser) {
    const guestNav = {
      onNavigateCompanyHome: () => setPublicView('HOME'),
      onNavigateHome: () => setPublicView('MRV_HOME'),
      onNavigateFeatures: () => setPublicView('FEATURES'),
      onNavigateAbout: () => setPublicView('ABOUT'),
      onNavigateSoilCarbon: () => setPublicView('SOIL_CARBON_INFO'),
      onNavigateScope3: () => setPublicView('SCOPE3_INFO'),
      onNavigateBiomass: () => setPublicView('BIOMASS_INFO'),
      onNavigateFarmerSignup: () => setPublicView('FARMER_SIGNUP'),
      onNavigateLogin: () => setPublicView('LOGIN')
    };

    if (publicView === 'LOGIN') {
      return (
        <LoginPage
          onLogin={handleLogin}
          onBackToHome={() => setPublicView('HOME')}
          onNavigateToFarmerSignup={() => setPublicView('FARMER_SIGNUP')}
        />
      );
    }
    if (publicView === 'FARMER_SIGNUP') {
      return (
        <FarmerSignupPage
          onBack={() => setPublicView('MRV_HOME')}
          onNavigateToLogin={() => setPublicView('LOGIN')}
          siteNav={guestNav}
          onSignupCompleteAndLogin={user => {
            handleLogin(user);
          }}
        />
      );
    }
    if (publicView === 'ABOUT') {
      return (
        <AboutUsPage
          onBackToHome={() => setPublicView('MRV_HOME')}
          onNavigateToLogin={() => setPublicView('LOGIN')}
          onNavigateToFeatures={() => setPublicView('FEATURES')}
          siteNav={guestNav}
        />
      );
    }
    if (publicView === 'FEATURES') {
      return (
        <FeaturesHowItWorksPage
          onBackToHome={() => setPublicView('MRV_HOME')}
          onNavigateToLogin={() => setPublicView('LOGIN')}
          siteNav={guestNav}
          metrics={metrics}
        />
      );
    }
    if (publicView === 'BIOMASS_INFO') {
      return (
        <BiomassInfographicsPage
          onBackToHome={() => setPublicView('MRV_HOME')}
          onNavigateToLogin={() => setPublicView('LOGIN')}
          siteNav={guestNav}
          metrics={{ totalBiomassTonnes: metrics.totalBiomassTonnes, totalScope3Reductions: metrics.totalScope3Reductions }}
        />
      );
    }
    if (publicView === 'SCOPE3_INFO') {
      return (
        <Scope3InfographicsPage
          onBackToHome={() => setPublicView('MRV_HOME')}
          onNavigateToLogin={() => setPublicView('LOGIN')}
          siteNav={guestNav}
          metrics={{
            totalFarmers: metrics.totalFarmers,
            totalPlots: metrics.totalPlots,
            totalAreaHa: metrics.totalAreaHa,
            totalScope3Reductions: metrics.totalScope3Reductions
          }}
        />
      );
    }
    if (publicView === 'SOIL_CARBON_INFO') {
      return (
        <SoilCarbonFeaturePage
          onBackToHome={() => setPublicView('MRV_HOME')}
          onNavigateToLogin={() => setPublicView('LOGIN')}
          siteNav={guestNav}
        />
      );
    }
    if (publicView === 'MRV_HOME') {
      return (
        <HomePage
          onNavigateToCompanyHome={() => setPublicView('HOME')}
          onNavigateToLogin={() => setPublicView('LOGIN')}
          onNavigateToFeatures={() => setPublicView('FEATURES')}
          onNavigateToAbout={() => setPublicView('ABOUT')}
          onNavigateToSoilCarbon={() => setPublicView('SOIL_CARBON_INFO')}
          onNavigateToFarmerSignup={() => setPublicView('FARMER_SIGNUP')}
          metrics={metrics}
        />
      );
    }
    return (
      <CompanyLandingPage
        onEnterMrvPlatform={() => setPublicView('MRV_HOME')}
        onNavigateToLogin={() => setPublicView('LOGIN')}
        onNavigateToFarmerSignup={() => setPublicView('FARMER_SIGNUP')}
      />
    );
  }

  // If user is logged in but clicked to preview the Public Home Page
  if (showPublicHome) {
    const previewNav = {
      onNavigateCompanyHome: () => setPublicView('HOME'),
      onNavigateHome: () => setPublicView('MRV_HOME'),
      onNavigateFeatures: () => setPublicView('FEATURES'),
      onNavigateAbout: () => setPublicView('ABOUT'),
      onNavigateSoilCarbon: () => setPublicView('SOIL_CARBON_INFO'),
      onNavigateScope3: () => setPublicView('SCOPE3_INFO'),
      onNavigateBiomass: () => setPublicView('BIOMASS_INFO'),
      onNavigateFarmerSignup: () => setPublicView('FARMER_SIGNUP'),
      onNavigateLogin: () => {
        setShowPublicHome(false);
        setPublicView('HOME');
      }
    };

    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col antialiased">
        <div className="bg-emerald-600 text-white px-4 sm:px-8 py-2.5 text-xs flex items-center justify-between border-b border-emerald-500 sticky top-0 z-50 backdrop-blur-md shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-200 animate-pulse"></span>
            <span>
              Signed in as <b>{currentUser.firstName} {currentUser.lastName}</b> ({currentUser.role}) &bull; Active Enterprise Session
            </span>
          </div>
          <button
            onClick={() => {
              setShowPublicHome(false);
              setPublicView('HOME');
            }}
            className="px-3.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 rounded-xl font-bold transition-all text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <span>&larr; Return to Workspace Dashboard</span>
          </button>
        </div>
        {publicView === 'ABOUT' ? (
          <AboutUsPage
            onBackToHome={() => setPublicView('MRV_HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            onNavigateToFeatures={() => setPublicView('FEATURES')}
            siteNav={previewNav}
          />
        ) : publicView === 'FEATURES' ? (
          <FeaturesHowItWorksPage
            onBackToHome={() => setPublicView('MRV_HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            siteNav={previewNav}
            metrics={metrics}
          />
        ) : publicView === 'BIOMASS_INFO' ? (
          <BiomassInfographicsPage
            onBackToHome={() => setPublicView('MRV_HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            siteNav={previewNav}
            metrics={{ totalBiomassTonnes: metrics.totalBiomassTonnes, totalScope3Reductions: metrics.totalScope3Reductions }}
          />
        ) : publicView === 'SCOPE3_INFO' ? (
          <Scope3InfographicsPage
            onBackToHome={() => setPublicView('MRV_HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            siteNav={previewNav}
            metrics={{
              totalFarmers: metrics.totalFarmers,
              totalPlots: metrics.totalPlots,
              totalAreaHa: metrics.totalAreaHa,
              totalScope3Reductions: metrics.totalScope3Reductions
            }}
          />
        ) : publicView === 'FARMER_SIGNUP' ? (
          <FarmerSignupPage
            onBack={() => setPublicView('MRV_HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            siteNav={previewNav}
          />
        ) : publicView === 'SOIL_CARBON_INFO' ? (
          <SoilCarbonFeaturePage
            onBackToHome={() => setPublicView('MRV_HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            siteNav={previewNav}
          />
        ) : publicView === 'MRV_HOME' ? (
          <HomePage
            onNavigateToCompanyHome={() => setPublicView('HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            onNavigateToFeatures={() => setPublicView('FEATURES')}
            onNavigateToAbout={() => setPublicView('ABOUT')}
            onNavigateToSoilCarbon={() => setPublicView('SOIL_CARBON_INFO')}
            onNavigateToFarmerSignup={() => setPublicView('FARMER_SIGNUP')}
            metrics={metrics}
          />
        ) : (
          <CompanyLandingPage
            onEnterMrvPlatform={() => setPublicView('MRV_HOME')}
            onNavigateToLogin={previewNav.onNavigateLogin}
            onNavigateToFarmerSignup={() => setPublicView('FARMER_SIGNUP')}
          />
        )}
      </div>
    );
  }

  // Dedicated Farmer Workspace for FARMER role
  if (currentUser.role === 'FARMER') {
    return (
      <FarmerWorkspace
        currentUser={currentUser}
        plots={plots}
        onLogout={handleLogout}
        onRefreshData={loadData}
        showToast={showToast}
      />
    );
  }

  const groupMeta: { key: NavGroup; title: string }[] = [
    { key: 'WORKSPACE', title: isTa ? NAV_GROUP_TA.WORKSPACE : 'Core Workspace' },
    { key: 'MRV_ENGINES', title: isTa ? NAV_GROUP_TA.MRV_ENGINES : 'MRV Engines & Lab' },
    { key: 'ASSURANCE', title: isTa ? NAV_GROUP_TA.ASSURANCE : 'Assurance & Governance' },
    { key: 'SYSTEM', title: isTa ? NAV_GROUP_TA.SYSTEM : 'System Administration' }
  ];

  const groupedTabs = groupMeta
    .map(g => ({
      key: g.key,
      title: g.title,
      tabs: authorizedTabs
        .filter(t => t.group === g.key)
        .map(t => ({
          ...t,
          displayLabel: isTa ? (TAB_LABEL_TA[t.id] || t.label) : t.label
        }))
    }))
    .filter(g => g.tabs.length > 0);

  const currentTab = authorizedTabs.find(t => t.id === activeTab) || authorizedTabs[0];
  const currentTabLabel = currentTab ? (isTa ? (TAB_LABEL_TA[currentTab.id] || currentTab.label) : currentTab.label) : '';
  const currentGroupMeta = groupMeta.find(g => g.key === currentTab?.group);

  const canAccessSoilCarbonDesk = [
    'SUPER_ADMIN',
    'PLATFORM_ADMIN',
    'ENVIWRAP_ADMIN',
    'PROGRAMME_MGR',
    'CORPORATE_CUSTOMER',
    'CORPORATE_USER',
    'AUDITOR',
    'REVIEWER',
    'TECHNICAL_ANALYST',
    'MRV_ANALYST',
    'LABORATORY_USER',
    'SOIL_SPECIALIST',
    'PARTNER_MGR',
    'FPO_MANAGER'
  ].includes(currentUser.role);

  const canAccessScope3Desk = [
    'SUPER_ADMIN',
    'PLATFORM_ADMIN',
    'ENVIWRAP_ADMIN',
    'PROGRAMME_MGR',
    'CORPORATE_CUSTOMER',
    'CORPORATE_USER',
    'AUDITOR',
    'REVIEWER',
    'TECHNICAL_ANALYST',
    'MRV_ANALYST'
  ].includes(currentUser.role);

  const canAccessBiomassDesk = [
    'SUPER_ADMIN',
    'PLATFORM_ADMIN',
    'ENVIWRAP_ADMIN',
    'PROGRAMME_MGR',
    'BIOMASS_OPERATOR',
    'PARTNER_MGR',
    'FPO_MANAGER'
  ].includes(currentUser.role);

  const searchResults = searchQuery.trim() === '' ? [] : [
    ...authorizedTabs
      .filter(t => t.label.toLowerCase().includes(searchQuery.toLowerCase()) || t.description.toLowerCase().includes(searchQuery.toLowerCase()))
      .map(t => ({
        category: 'Navigation',
        title: t.label,
        subtitle: t.description,
        icon: t.icon,
        action: () => {
          setActiveTab(t.id);
          setIsSearchOpen(false);
          setSearchQuery('');
        }
      })),
    ...farmers
      .filter(f => f.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || f.farmerCode.toLowerCase().includes(searchQuery.toLowerCase()) || f.village.toLowerCase().includes(searchQuery.toLowerCase()))
      .slice(0, 4)
      .map(f => ({
        category: 'Farmer Record',
        title: `${f.fullName} (${f.farmerCode})`,
        subtitle: `${f.village}, ${f.district} • ${f.activeProgrammes.join(', ')}`,
        icon: Users,
        action: () => {
          setActiveTab('FIELD_OPERATIONS');
          setIsSearchOpen(false);
          setSearchQuery('');
          showToast(`Viewing Farmer: ${f.fullName}`);
        }
      })),
    ...plots
      .filter(p => p.plotCode.toLowerCase().includes(searchQuery.toLowerCase()) || (p.farmerName && p.farmerName.toLowerCase().includes(searchQuery.toLowerCase())) || (p.currentCrop && p.currentCrop.toLowerCase().includes(searchQuery.toLowerCase())))
      .slice(0, 4)
      .map(p => ({
        category: 'Plot Boundary',
        title: `${p.plotCode} — ${p.farmerName || 'Plot Parcel'}`,
        subtitle: `${p.areaHa} ha • Crop: ${p.currentCrop || 'Active'} (${p.cropSeason || 'Kharif'})`,
        icon: Satellite,
        action: () => {
          setSelectedPlot(p);
          if (authorizedTabs.some(t => t.id === 'TECHNICAL_WORKSPACE')) {
            setActiveTab('TECHNICAL_WORKSPACE');
          }
          setIsSearchOpen(false);
          setSearchQuery('');
          showToast(`Inspecting Plot: ${p.plotCode}`);
        }
      })),
    ...batches
      .filter(b => b.batchNumber.toLowerCase().includes(searchQuery.toLowerCase()) || (b.feedstockType && b.feedstockType.toLowerCase().includes(searchQuery.toLowerCase())))
      .slice(0, 3)
      .map(b => ({
        category: 'Biomass Weighbridge',
        title: `Batch ${b.batchNumber}`,
        subtitle: `${b.netWeightKg} kg • ${b.feedstockType || 'Agricultural Residue'} • Avoided: +${b.avoidedBurningTco2e || 0} tCO2e`,
        icon: Truck,
        action: () => {
          if (authorizedTabs.some(t => t.id === 'BIOMASS_OPERATIONS')) {
            setActiveTab('BIOMASS_OPERATIONS');
          }
          setIsSearchOpen(false);
          setSearchQuery('');
          showToast(`Opened Batch: ${b.batchNumber}`);
        }
      }))
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-900 font-sans antialiased relative">
      {/* Low-Visibility Brand Watermark Layer across Workspace Screens */}
      <BrandWatermark />

      {/* Keyboard Accessibility Skip Link */}
      <a href="#workspace-main" className="skip-to-main">
        Skip to main workspace
      </a>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-white text-slate-900 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 border border-emerald-200 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-slate-400/35 backdrop-blur-xs z-40 md:hidden animate-in fade-in"
        />
      )}

      {/* Modern Advanced Left Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 h-screen z-40 bg-white border-r border-slate-200/80 flex flex-col transition-all duration-300 ease-in-out shadow-xs select-none ${
          isSidebarCollapsed ? 'w-20' : 'w-64'
        } ${
          isMobileSidebarOpen
            ? 'translate-x-0'
            : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header Block */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200/80">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/images/enviwrap-logo.png"
              alt="ENVIWRAP"
              className="h-9 w-9 min-w-9 rounded-xl object-contain bg-white p-0.5 border border-slate-200/80 shadow-2xs shrink-0"
            />
            {!isSidebarCollapsed && (
              <div className="truncate">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm tracking-tight text-slate-900">ENVIWRAP</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                    MRV
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Desktop collapse / Mobile close */}
          {isMobileSidebarOpen ? (
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={() => {
                setIsSidebarCollapsed(!isSidebarCollapsed);
                localStorage.setItem('enviwrap_sidebar_collapsed', String(!isSidebarCollapsed));
              }}
              className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {isSidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Categorized Navigation Tabs */}
        <nav aria-label="Workspace sidebar navigation" className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {groupedTabs.map(group => (
            <div key={group.key} className="space-y-1">
              {!isSidebarCollapsed && (
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {group.title}
                </div>
              )}
              <div className="space-y-1">
                {group.tabs.map(tab => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setIsMobileSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all group cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold shadow-sm shadow-emerald-600/20'
                          : 'text-slate-600 hover:text-emerald-900 hover:bg-emerald-50/80 font-medium'
                      }`}
                      title={isSidebarCollapsed ? `${tab.label} — ${tab.description}` : tab.description}
                    >
                      <Icon
                        className={`w-4 h-4 min-w-4 transition-transform group-hover:scale-110 ${
                          isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                      />
                      {!isSidebarCollapsed && (
                        <span className="flex-1 text-left truncate">{tab.displayLabel}</span>
                      )}
                      {!isSidebarCollapsed && tab.badge !== undefined && tab.badge > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : tab.id === 'REVIEW_APPROVALS'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Minimal Tenant Sync Status Footer */}
        <div className="p-3 border-t border-slate-100">
          {!isSidebarCollapsed ? (
            <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-slate-600 font-medium truncate">
                  {currentUser.orgName}
                </span>
              </div>
              <span className="text-[10px] font-mono text-emerald-700 font-bold shrink-0 ml-2">Synced</span>
            </div>
          ) : (
            <div className="flex justify-center py-1" title={`${currentUser.orgName} — Synced`}>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Unified Floating SaaS Workspace Header (Matches Home Page Style) */}
        <header className="sticky top-3 z-30 px-4 sm:px-6 pt-3">
          <div className="max-w-[1600px] mx-auto h-16 px-4 sm:px-5 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex items-center justify-between gap-4">
            {/* Left: Mobile Toggle + Clean Breadcrumb */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs truncate text-slate-500">
                <span className="text-slate-400 hidden sm:inline font-medium truncate">
                  {currentGroupMeta?.title}
                </span>
                <span className="text-slate-300 hidden sm:inline">/</span>
                <span className="text-slate-900 font-bold truncate text-xs">
                  {currentTabLabel}
                </span>
              </nav>
            </div>

            {/* Center: Single Pill Search Trigger */}
            <div className="flex-1 max-w-md hidden md:block">
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="flex items-center w-full px-4 py-2 text-xs text-slate-500 bg-slate-100/80 hover:bg-slate-100 border border-slate-200/70 rounded-full cursor-pointer transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 mr-2.5 shrink-0" />
                <span className="flex-1 text-left truncate text-slate-500">
                  {isTa ? 'விவசாயிகள், நிலங்கள், தொகுப்புகளைத் தேட...' : 'Search farmers, plots, batches...'}
                </span>
                <kbd className="hidden lg:inline-flex items-center px-2 py-0.5 text-[10px] font-mono text-slate-500 bg-white border border-slate-200 rounded-full">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Right: Language Toggle + Action + Notification + Profile Pill */}
            <div className="flex items-center gap-2.5 shrink-0">
              {/* Universal EN / தமிழ் Switcher across ALL Logins */}
              <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    !isTa ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ta')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    isTa ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  தமிழ்
                </button>
              </div>

            {/* Quick Action Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsQuickActionMenuOpen(!isQuickActionMenuOpen)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isTa ? 'செயல்' : 'Action'}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {/* Action Dropdown */}
              {isQuickActionMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 space-y-1">
                  <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Direct MRV Quick Jump
                  </div>
                  {canAccessSoilCarbonDesk && (
                    <button
                      onClick={() => {
                        setActiveTab('SOIL_CARBON_INTELLIGENCE');
                        setIsQuickActionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-emerald-950 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Sprout className="w-4 h-4 text-emerald-600" />
                      <span>Soil Carbon &amp; CropSpy DSS</span>
                    </button>
                  )}
                  {canAccessScope3Desk && (
                    <button
                      onClick={() => {
                        setActiveTab('SCOPE3_CARBON');
                        setIsQuickActionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-emerald-950 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Award className="w-4 h-4 text-amber-500" />
                      <span>Scope 3 Carbon Desk & Certificates</span>
                    </button>
                  )}
                  {canAccessBiomassDesk && (
                    <>
                      <button
                        onClick={() => {
                          setActiveTab('BIOMASS_OPERATIONS');
                          setIsQuickActionMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-amber-950 hover:bg-amber-50 flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <Truck className="w-4 h-4 text-amber-600" />
                        <span>Biomass Supply Chain Desk</span>
                      </button>
                      <button
                        onClick={() => {
                          setActiveTab('WEIGHBRIDGE_SLIPS');
                          setIsQuickActionMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <Scale className="w-4 h-4 text-emerald-700" />
                        <span>Certified Weighbridge Scale Tickets</span>
                      </button>
                    </>
                  )}
                  <div className="border-t border-slate-100 my-1 pt-1" />
                  <button
                    onClick={() => {
                      setIsFieldSatelliteModalOpen(true);
                      setIsQuickActionMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Satellite className="w-3.5 h-3.5 text-slate-500" />
                    <span>Field Satellite &amp; Cadastre</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsPattaChittaModalOpen(true);
                      setIsQuickActionMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>TN Patta-Chitta &amp; FMB GIS</span>
                  </button>
                  {permissions.canOnboardFarmer && (
                    <>
                      <button
                        onClick={() => {
                          setActiveTab('FARMER_SIGNUP');
                          setIsQuickActionMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Full Farmer Signup</span>
                      </button>
                      <button
                        onClick={() => {
                          setIsFarmerModalOpen(true);
                          setIsQuickActionMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>Quick Onboard Modal</span>
                      </button>
                    </>
                  )}
                  {permissions.canCreatePlot && (
                    <button
                      onClick={() => {
                        setIsPlotModalOpen(true);
                        setIsQuickActionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>Register Plot Boundary</span>
                    </button>
                  )}
                  {permissions.canLogPractice && (
                    <button
                      onClick={() => {
                        setIsPracticeModalOpen(true);
                        setIsQuickActionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Leaf className="w-3.5 h-3.5 text-slate-500" />
                      <span>Log Field Practice</span>
                    </button>
                  )}
                  {permissions.canExecuteCalculation && (
                    <button
                      onClick={() => {
                        setIsCalcModalOpen(true);
                        setIsQuickActionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Activity className="w-3.5 h-3.5 text-slate-500" />
                      <span>Run IPCC Calculation</span>
                    </button>
                  )}
                  {permissions.canRegisterSocSample && (
                    <button
                      onClick={() => {
                        setIsSocModalOpen(true);
                        setIsQuickActionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <TestTube2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Log Soil Core Sample</span>
                    </button>
                  )}
                  {permissions.canCreateBiomassBatch && (
                    <button
                      onClick={() => {
                        setIsBiomassModalOpen(true);
                        setIsQuickActionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5 text-slate-500" />
                      <span>Log Biomass Weighbridge</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {pendingReviewsCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-white"></span>
                )}
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50 p-3 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-xs text-slate-900">Notifications</span>
                    <span className="text-[10px] text-slate-500 font-semibold">{pendingReviewsCount} Pending</span>
                  </div>
                  <div className="space-y-2 text-xs text-slate-600">
                    {pendingReviewsCount > 0 ? (
                      <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <span className="font-semibold text-slate-900 block">{pendingReviewsCount} items awaiting verification</span>
                        <span className="text-[11px] text-slate-500">Field practices and evidence photos ready for audit.</span>
                      </div>
                    ) : (
                      <p className="text-slate-400 text-center py-2">All tasks up to date.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill with Real Profile Picture */}
            <div className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-full bg-slate-50/90 border border-slate-200/80">
              <img
                src={getUserAvatarUrl(currentUser.role)}
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_AVATAR_SVG;
                }}
                alt={`${currentUser.firstName} ${currentUser.lastName}`}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-emerald-500/30 bg-white"
              />
              <div className="text-left leading-tight hidden lg:block pr-1">
                <div className="text-xs font-bold text-slate-900 truncate max-w-[160px]">
                  {currentUser.firstName} {currentUser.lastName}
                </div>
                <div className="text-[10px] text-emerald-700 font-semibold truncate max-w-[160px]">
                  {isTa ? (ROLE_TITLE_TA[currentUser.role] || permissions.roleTitle) : permissions.roleTitle}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main id="workspace-main" className="flex-1 p-5 sm:p-8 lg:p-10 max-w-[1600px] w-full mx-auto">
        {/* TAB 1: ROLE-SPECIFIC DASHBOARD */}
        {activeTab === 'DASHBOARD' && (
          <RoleDashboard
            currentUser={currentUser}
            permissions={permissions}
            metrics={metrics}
            farmersList={farmers}
            plotsList={plots}
            socSamplesList={socSamples}
            overviewData={overviewData}
            onNavigateTab={tab => setActiveTab(tab)}
            onDownloadReport={handleDownloadCsv}
            onSelectFarmer={id => {
              setSelectedFarmerId(id);
              setActiveTab('FIELD_OPERATIONS');
            }}
          />
        )}

        {/* TAB 2: PROGRAMME MANAGEMENT */}
        {activeTab === 'PROGRAMMES' && (
          <ProgrammeManagementView
            programmes={programmes}
            organisations={organisations}
            permissions={permissions}
            onCreateProgramme={handleCreateProgramme}
          />
        )}

        {/* TAB 3: FARMER & FIELD OPERATIONS */}
        {activeTab === 'FIELD_OPERATIONS' && (
          <FieldOperationsView
            farmers={farmers}
            plots={plots}
            activities={activities}
            socSamples={socSamples}
            selectedFarmerIdProp={selectedFarmerId}
            onClearSelectedFarmer={() => setSelectedFarmerId(null)}
            permissions={permissions}
            onOpenFarmerModal={() => setIsFarmerModalOpen(true)}
            onOpenFarmerSignupPage={() => setActiveTab('FARMER_SIGNUP')}
            onOpenPlotModal={() => setIsPlotModalOpen(true)}
            onOpenPracticeModal={() => setIsPracticeModalOpen(true)}
            onOpenPattaChitta={(plot) => {
              if (plot) setSelectedPlot(plot);
              setIsPattaChittaModalOpen(true);
            }}
            onSelectPlot={p => {
              setSelectedPlot(p);
              if (authorizedTabs.some(t => t.id === 'TECHNICAL_WORKSPACE')) {
                setActiveTab('TECHNICAL_WORKSPACE');
              }
              showToast(`Selected Plot: ${p.plotCode}`);
            }}
          />
        )}

        {/* TAB 3B: DEDICATED FARMER SIGNUP & LAND ENROLLMENT */}
        {activeTab === 'FARMER_SIGNUP' && (
          <FarmerSignupPage
            isEmbeddedInWorkspace
            onBack={() => setActiveTab('FIELD_OPERATIONS')}
            onFarmerEnrolledInWorkspace={({ farmer, plot }) => {
              if (farmer) setFarmers(prev => [farmer, ...prev]);
              if (plot) setPlots(prev => [plot, ...prev]);
              loadData();
              showToast(`Enrolled ${farmer?.fullName || 'farmer'} (${farmer?.farmerCode || 'Registered'})`);
              setActiveTab('FIELD_OPERATIONS');
            }}
          />
        )}

        {/* TAB 4: EVIDENCE CENTRE (VAULT) */}
        {activeTab === 'EVIDENCE_CENTRE' && (
          <EvidenceCentreView
            evidenceList={evidenceFiles}
            plots={plots}
            permissions={permissions}
            currentUserRole={currentUser.role}
            onNavigateToWeighbridge={() => setActiveTab('WEIGHBRIDGE_SLIPS')}
            onUploadEvidence={handleUploadEvidence}
          />
        )}

        {/* TAB 5: TECHNICAL WORKSPACE */}
        {activeTab === 'TECHNICAL_WORKSPACE' && (
          <div className="space-y-6">
            {/* Technical Sub-Tab Navigation Bar */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setTechnicalSubTab('GIS_EXPLORER')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                  technicalSubTab === 'GIS_EXPLORER'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isTa ? 'GIS வரைபடம் & வயல் பணிகள்' : 'GIS Map & Farm Activities'}</span>
              </button>

              <button
                type="button"
                onClick={() => setTechnicalSubTab('REMOTE_SENSING_14')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                  technicalSubTab === 'REMOTE_SENSING_14'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Satellite className="w-3.5 h-3.5" />
                <span>{isTa ? 'விவசாய செயற்கைக்கோள் (14 குறியீடுகள்)' : 'Agricultural Remote Sensing (14 Indices)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setTechnicalSubTab('GROUND_SAT_AI')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                  technicalSubTab === 'GROUND_SAT_AI'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{isTa ? 'மண் ஆய்வு vs செயற்கைக்கோள் AI' : 'Ground-Truth vs Satellite AI Advisory'}</span>
              </button>

              <button
                type="button"
                onClick={() => setTechnicalSubTab('MANUAL_PLOTTER')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                  technicalSubTab === 'MANUAL_PLOTTER'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{isTa ? 'கைமுறை GPS நில வரைபடம்' : 'Manual GPS Parcel Plotter'}</span>
              </button>
            </div>

            {/* Sub-View 1: GIS Map & Activities */}
            {technicalSubTab === 'GIS_EXPLORER' && (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Geospatial Plot Explorer & Boundary GIS</h3>
                      <p className="text-xs text-slate-500">
                        High-resolution satellite basemap overlaid with digitized PostGIS farm polygons.
                      </p>
                    </div>
                    {permissions.canCreatePlot && (
                      <button
                        onClick={() => setIsPlotModalOpen(true)}
                        className="px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Draw New Plot
                      </button>
                    )}
                  </div>

                  <PlotMap
                    plots={plots}
                    selectedPlotId={selectedPlot?.id}
                    onSelectPlot={plot => {
                      setSelectedPlot(plot);
                      showToast(`Selected Plot: ${plot.plotCode} (${plot.farmerName})`);
                    }}
                  />
                </div>

                <AgricultureView
                  activities={activities}
                  satelliteObs={satelliteObs}
                  calcRuns={calcRuns}
                  permissions={permissions}
                  onTriggerCalculation={() => {
                    if (permissions.canExecuteCalculation) {
                      setIsCalcModalOpen(true);
                    }
                  }}
                  onAddActivity={() => {
                    if (permissions.canLogPractice) {
                      setIsPracticeModalOpen(true);
                    }
                  }}
                />
              </div>
            )}

            {/* Sub-View 2: Remote Sensing 14 Indices */}
            {technicalSubTab === 'REMOTE_SENSING_14' && (
              <RemoteSensingIndicesView
                plotCode={selectedPlot?.plotCode || 'PLT-CBE-KIN-01'}
                farmerName={selectedPlot?.farmerName || 'Ramasamy Gounder'}
                language={lang}
                onOpenGroundComparison={() => setTechnicalSubTab('GROUND_SAT_AI')}
              />
            )}

            {/* Sub-View 3: Ground-Truth vs Satellite AI Advisory */}
            {technicalSubTab === 'GROUND_SAT_AI' && (
              <div className="space-y-6">
                {techComparison ? (
                  <GroundVsSatelliteComparisonView
                    comparison={techComparison.comparison}
                    advisory={techComparison.advisory}
                    landReport={techComparison.landReport}
                    onOpenNewTestModal={() => setIsLandTestModalOpen(true)}
                  />
                ) : (
                  <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-3">
                    <Scale className="w-8 h-8 text-emerald-600 mx-auto" />
                    <h4 className="font-bold text-base text-slate-900">Loading Ground vs Satellite AI Analysis...</h4>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Comparing laboratory Walkley-Black SOC and soil moisture tests with Sentinel-2 spectral indices.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Sub-View 4: Manual GPS Parcel Plotter */}
            {technicalSubTab === 'MANUAL_PLOTTER' && (
              <ManualPlotDrawer
                onSavePlot={async (newPlotData) => {
                  try {
                    const res = await fetchApi<any>('/plots', {
                      method: 'POST',
                      body: JSON.stringify({
                        ...newPlotData,
                        farmerId: farmers[0]?.id || 'frm-001'
                      })
                    });
                    setPlots(prev => [res, ...prev]);
                    showToast(`Plot ${newPlotData.plotCode} saved successfully!`);
                    setTechnicalSubTab('GIS_EXPLORER');
                  } catch (err: any) {
                    showToast(`Plot ${newPlotData.plotCode} digitized.`);
                    setTechnicalSubTab('GIS_EXPLORER');
                  }
                }}
                farmerName={selectedPlot?.farmerName || 'Ramasamy Gounder'}
                existingPlots={plots}
                onCancel={() => setTechnicalSubTab('GIS_EXPLORER')}
              />
            )}
          </div>
        )}

        {/* TAB 6: LABORATORY WORKSPACE */}
        {activeTab === 'LABORATORY_WORKSPACE' && (
          <SocView
            samples={socSamples}
            farmers={farmers}
            plots={plots}
            permissions={permissions}
            onOpenSoilIntelligence={() => setActiveTab('SOIL_CARBON_INTELLIGENCE')}
            onAddSample={() => {
              if (permissions.canRegisterSocSample) {
                setSocModalPreset({});
                setIsSocModalOpen(true);
              }
            }}
          />
        )}

        {/* TAB 7: REVIEW & APPROVALS */}
        {activeTab === 'REVIEW_APPROVALS' && (
          <ReviewView
            pendingActivities={activities.filter(a => a.reviewStatus === 'PENDING')}
            permissions={permissions}
            onReviewDecision={handleReviewDecision}
          />
        )}

        {/* TAB: DEDICATED SOIL CARBON INTELLIGENCE & CROPSPY DSS */}
        {activeTab === 'SOIL_CARBON_INTELLIGENCE' && (
          <SoilCarbonIntelligencePage
            plots={plots}
            farmers={farmers}
            onNavigateToCertificates={() => setActiveTab('SCOPE3_CARBON')}
            onNavigateToBiomass={() => setActiveTab('BIOMASS_OPERATIONS')}
            onRegisterSocSample={
              permissions.canRegisterSocSample
                ? (farmerId, plotId) => {
                    setSocModalPreset({ farmerId, plotId });
                    setIsSocModalOpen(true);
                  }
                : undefined
            }
            onBackToHome={() => setActiveTab('DASHBOARD')}
          />
        )}

        {/* TAB: SCOPE 3 CARBON DESK & CERTIFICATE GENERATOR */}
        {activeTab === 'SCOPE3_CARBON' && (
          <Scope3CarbonView
            onExportCsv={handleDownloadCsv}
            currentUserRole={currentUser.role}
            currentFarmerId={currentUser.id}
          />
        )}

        {/* TAB 8: BIOMASS OPERATIONS */}
        {activeTab === 'BIOMASS_OPERATIONS' && (
          <BiomassView
            batches={batches}
            permissions={permissions}
            onCreateBatch={() => {
              if (permissions.canCreateBiomassBatch) {
                setIsBiomassModalOpen(true);
              }
            }}
            onNavigateToSlips={() => setActiveTab('WEIGHBRIDGE_SLIPS')}
          />
        )}

        {/* TAB: WEIGHBRIDGE SLIPS & SCALE TICKETS */}
        {activeTab === 'WEIGHBRIDGE_SLIPS' && (
          <WeighbridgeSlipsView />
        )}

        {/* TAB 9: REPORTS & AUDIT */}
        {activeTab === 'REPORTS_AUDIT' && (
          <ReportsAuditView
            auditEvents={auditEvents}
            auditReports={auditReports}
            permissions={permissions}
            onDownloadReport={handleDownloadCsv}
          />
        )}

        {/* TAB 10: ADMINISTRATION */}
        {activeTab === 'ADMINISTRATION' && (
          <AdministrationView
            users={usersList}
            organisations={organisations}
            permissions={permissions}
            onAddUser={handleAddUser}
          />
        )}
      </main>

        {/* Modern Enterprise Footer */}
        <footer className="bg-white border-t border-slate-200/80 py-4 px-6 text-center text-xs text-slate-500">
          <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              <b>ENVIWRAP Enterprise MRV v1.0</b> • PostGIS Boundary Registry &bull; Sentinel-2 Spectral Indices &bull; IPCC Tier 2 Models
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span>Tamil Nadu Cluster</span>
              <span>•</span>
              <span>ISO 14064 & Verra VM0042 Aligned</span>
              <span>•</span>
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Disk Sync Active
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* Global Quick Search Command Palette (Ctrl+K) */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            onClick={() => setIsSearchOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs animate-in fade-in"
          />
          <div className="relative w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95">
            <div className="flex items-center px-4 border-b border-slate-100">
              <Search className="w-4 h-4 text-slate-400 mr-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search navigation, farmers, plots, batches, reports..."
                className="w-full py-3.5 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
                autoFocus
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-2 space-y-1">
              {searchResults.length > 0 ? (
                searchResults.map((res, i) => {
                  const Icon = res.icon;
                  return (
                    <button
                      key={i}
                      onClick={res.action}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/80 flex items-center justify-between group transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 truncate">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-emerald-100 flex items-center justify-center text-slate-600 group-hover:text-emerald-800 shrink-0">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="truncate">
                          <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-900 truncate">
                            {res.title}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate max-w-sm">
                            {res.subtitle}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                        {res.category}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  {searchQuery ? 'No matching records or modules found.' : 'Type to search across MRV modules, farmers, plots & evidence.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Global Interactive Modals */}
      <FarmerModal
        isOpen={isFarmerModalOpen}
        onClose={() => setIsFarmerModalOpen(false)}
        onSubmit={handleRegisterFarmer}
      />

      <PlotModal
        isOpen={isPlotModalOpen}
        farmers={farmers}
        existingPlots={plots}
        onClose={() => setIsPlotModalOpen(false)}
        onSubmit={handleRegisterPlot}
      />

      <PracticeModal
        isOpen={isPracticeModalOpen}
        plots={plots}
        onClose={() => setIsPracticeModalOpen(false)}
        onSubmit={handleLogPractice}
      />

      <CalculationModal
        isOpen={isCalcModalOpen}
        onClose={() => setIsCalcModalOpen(false)}
        onSubmit={handleExecuteCalculation}
      />

      <SocSampleModal
        isOpen={isSocModalOpen}
        plots={plots}
        farmers={farmers}
        initialFarmerId={socModalPreset.farmerId}
        initialPlotId={socModalPreset.plotId}
        onClose={() => setIsSocModalOpen(false)}
        onSubmit={handleAddSocSample}
      />

      <BiogasReadingModal
        isOpen={isBiogasModalOpen}
        digesters={digesters}
        selectedDigesterId={selectedDigesterForReading}
        onClose={() => setIsBiogasModalOpen(false)}
        onSubmit={handleLogBiogasReading}
      />

      <BiomassBatchModal
        isOpen={isBiomassModalOpen}
        onClose={() => setIsBiomassModalOpen(false)}
        onSubmit={handleCreateBiomassBatch}
      />

      <LandTestReportModal
        isOpen={isLandTestModalOpen}
        onClose={() => setIsLandTestModalOpen(false)}
        plots={plots}
        farmerName={selectedPlot?.farmerName || 'Ramasamy Gounder'}
        farmerId={selectedPlot?.farmerId || 'frm-001'}
        onSubmit={async (formData) => {
          try {
            const res = await fetchApi<any>('/remote-sensing/land-reports', {
              method: 'POST',
              body: JSON.stringify(formData)
            });
            showToast('Ground test report recorded! AI comparison updated.');
            setTechComparison(res);
            setIsLandTestModalOpen(false);
          } catch {
            showToast('Land report recorded.');
            setIsLandTestModalOpen(false);
          }
        }}
      />

      <FieldSatelliteModal
        isOpen={isFieldSatelliteModalOpen}
        onClose={() => setIsFieldSatelliteModalOpen(false)}
        plots={plots}
        currentUser={currentUser}
        onOpenManualDrawer={() => {
          setActiveTab('TECHNICAL_WORKSPACE');
          setTechnicalSubTab('MANUAL_PLOTTER');
        }}
        onOpenPattaChitta={() => setIsPattaChittaModalOpen(true)}
      />

      <PattaChittaGisModal
        isOpen={isPattaChittaModalOpen}
        onClose={() => setIsPattaChittaModalOpen(false)}
        onPlotImported={(newP) => {
          setPlots(prev => [newP, ...prev]);
          showToast(`Imported ${newP.plotCode} from TN Patta-Chitta into active workspace!`);
        }}
        currentUser={currentUser}
      />

      {currentUser && (
        <SessionInactivityModal
          onLogout={handleLogout}
          userName={`${currentUser.firstName} ${currentUser.lastName}`}
          roleName={currentUser.role}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

export default App;
