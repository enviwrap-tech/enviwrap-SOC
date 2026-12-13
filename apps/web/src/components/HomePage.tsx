import React, { useState } from 'react';
import { FeatureDetailView } from './FeatureDetailView.js';
import { BiomassInfographicsPage } from './infographics/BiomassInfographicsPage.js';
import { Scope3InfographicsPage } from './infographics/Scope3InfographicsPage.js';
import { PublicSiteHeader, PublicNavHandlers } from './PublicSiteHeader.js';
import { BrandWatermark } from './ui/BrandWatermark.js';
import {
  Leaf,
  ShieldCheck,
  ArrowRight,
  TrendingDown,
  Truck,
  Satellite,
  Building2,
  TestTube,
  Scale,
  Users,
  CheckCircle2,
  Sparkles,
  MapPin,
  Lock,
  FileCheck,
  ChevronRight,
  Activity,
  Flame,
  Globe2,
  Cpu,
  BarChart3,
  Award,
  Check,
  ExternalLink,
  Sprout
} from 'lucide-react';

interface HomePageProps {
  onNavigateToCompanyHome?: () => void;
  onNavigateToLogin: () => void;
  onNavigateToFeatures?: () => void;
  onNavigateToAbout?: () => void;
  onNavigateToSoilCarbon?: () => void;
  onNavigateToFarmerSignup?: () => void;
  metrics?: {
    totalFarmers: number;
    totalPlots: number;
    totalAreaHa: number;
    totalBiomassTonnes: number;
    totalScope3Reductions: number;
  };
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigateToCompanyHome,
  onNavigateToLogin,
  onNavigateToFeatures,
  onNavigateToAbout,
  onNavigateToSoilCarbon,
  onNavigateToFarmerSignup,
  metrics = {
    totalFarmers: 142,
    totalPlots: 386,
    totalAreaHa: 386.4,
    totalBiomassTonnes: 9.3,
    totalScope3Reductions: 124.4
  }
}) => {
  // State for opening full detail page of any of the 4 features
  const [selectedFeatureDetail, setSelectedFeatureDetail] = useState<string | null>(null);
  
  // State for opening dedicated deep-dive Infographics pages
  const [selectedInfographicView, setSelectedInfographicView] = useState<'BIOMASS' | 'SCOPE3' | null>(null);

  const siteNav: PublicNavHandlers = {
    onNavigateCompanyHome: onNavigateToCompanyHome,
    onNavigateHome: () => {
      setSelectedInfographicView(null);
      setSelectedFeatureDetail(null);
    },
    onNavigateFeatures: onNavigateToFeatures,
    onNavigateAbout: onNavigateToAbout,
    onNavigateSoilCarbon: onNavigateToSoilCarbon,
    onNavigateScope3: () => setSelectedInfographicView('SCOPE3'),
    onNavigateBiomass: () => setSelectedInfographicView('BIOMASS'),
    onNavigateFarmerSignup: onNavigateToFarmerSignup,
    onNavigateLogin: onNavigateToLogin
  };

  // If a dedicated infographic view is selected, show it
  if (selectedInfographicView === 'BIOMASS') {
    return (
      <BiomassInfographicsPage
        onBackToHome={() => setSelectedInfographicView(null)}
        onNavigateToLogin={onNavigateToLogin}
        siteNav={siteNav}
        metrics={{ totalBiomassTonnes: metrics.totalBiomassTonnes, totalScope3Reductions: metrics.totalScope3Reductions }}
      />
    );
  }

  if (selectedInfographicView === 'SCOPE3') {
    return (
      <Scope3InfographicsPage
        onBackToHome={() => setSelectedInfographicView(null)}
        onNavigateToLogin={onNavigateToLogin}
        siteNav={siteNav}
        metrics={{
          totalFarmers: metrics.totalFarmers,
          totalPlots: metrics.totalPlots,
          totalAreaHa: metrics.totalAreaHa,
          totalScope3Reductions: metrics.totalScope3Reductions
        }}
      />
    );
  }

  // If a feature is clicked, show its full detail page
  if (selectedFeatureDetail) {
    return (
      <FeatureDetailView
        featureId={selectedFeatureDetail}
        onBack={() => setSelectedFeatureDetail(null)}
        onNavigateToLogin={onNavigateToLogin}
        onSelectFeature={id => setSelectedFeatureDetail(id)}
      />
    );
  }

  // The 4 Main Features
  const mainFeatures = [
    {
      id: 'patta-chitta-gis',
      name: 'Tamil Nadu Patta-Chitta & Cadastral GIS Integration',
      tagline: 'Land Records & FMB Collabland Mapping',
      badge: 'TN Land e-Services',
      image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1200&q=80',
      icon: Building2,
      accentGlow: 'from-emerald-500/10 to-teal-500/10',
      borderColor: 'hover:border-emerald-500/50',
      shortExplanation:
        'Direct digital integration with Tamil Nadu Land Records across all 38 districts to instantly resolve Patta numbers, survey numbers, and sub-divisions into verified PostGIS parcel boundaries with zero land overlap.'
    },
    {
      id: 'satellite-remote-sensing',
      name: 'Satellite Remote Sensing 14-Indices Engine',
      tagline: 'Sentinel-2 10m Multi-Spectral Radiometry',
      badge: 'ESA Copernicus 10m',
      image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
      icon: Satellite,
      accentGlow: 'from-cyan-500/10 to-blue-500/10',
      borderColor: 'hover:border-cyan-500/50',
      shortExplanation:
        'Spaceborne 10-meter European Space Agency (ESA) Sentinel-2 optical imagery computing 14 agricultural vegetation, chlorophyll, and water stress indices (NDVI, EVI, NDRE, NDMI, SAVI, CWSI) on a continuous 5-day revisit cycle.'
    },
    {
      id: 'soil-land-testing',
      name: 'Ground-Truth Physical Land & Soil Testing',
      tagline: 'NABL Accredited Soil Chemistry & IoT Probes',
      badge: 'NABL Certified Chemistry',
      image: 'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?auto=format&fit=crop&w=1200&q=80',
      icon: TestTube,
      accentGlow: 'from-amber-500/10 to-orange-500/10',
      borderColor: 'hover:border-amber-500/50',
      shortExplanation:
        'Accredited soil organic carbon (SOC) laboratory verification, NPK fertility profiling, and root-zone capacitive moisture sensor telemetry certified by ICAR-TNAU laboratories.'
    },
    {
      id: 'ai-agronomy-carbon',
      name: 'AI Dual Ground-Sat Agronomic Advisory & Carbon Insetting',
      tagline: 'Verra VM0042 & IPCC Tier-2 Decarbonization',
      badge: 'Dual-Stream AI Fusion',
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      icon: Scale,
      accentGlow: 'from-indigo-500/10 to-purple-500/10',
      borderColor: 'hover:border-indigo-500/50',
      shortExplanation:
        'Neural fusion engine combining ground laboratory chemistry with spaceborne radiometry to provide farmer crop advisories while certifying corporate Scope 3 GHG insetting credits.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white antialiased relative overflow-x-clip">
      {/* Low-Visibility ENVIWRAP Logo Background Watermark Layer */}
      <BrandWatermark />

      {/* Ambient Glassmorphic Background Glow Orbs */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[350px] bg-gradient-to-tr from-emerald-200/40 via-teal-100/30 to-cyan-100/20 blur-[130px] rounded-full pointer-events-none z-0 animate-pulse" />
      <div className="absolute top-1/3 right-10 w-[500px] h-[400px] bg-gradient-to-bl from-teal-200/30 to-emerald-100/20 blur-[140px] rounded-full pointer-events-none z-0" />

      {/* 1. UNIFIED FLOATING ARCHITECTURAL SAAS HEADER */}
      <PublicSiteHeader activePage="HOME" nav={siteNav} />

      {/* 2. HERO GLASSMORPHIC SECTION */}
      <section className="relative z-10 pt-12 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-8 max-w-7xl mx-auto text-center space-y-8">
        <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
          ISO 14064-2 &amp; Verra VM0042 Aligned Digital MRV Engine
        </p>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight max-w-4xl mx-auto leading-[1.15]">
          Verifiable Scope 3 <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-700">Carbon Reductions</span> & Agricultural <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-emerald-600">Biomass Supply</span>
        </h1>

        <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
          Connecting smallholder agricultural clusters in Tamil Nadu with global enterprise supply chains — combining Tamil Nadu Patta-Chitta GIS, Sentinel-2 remote sensing, and physical soil testing to issue auditable carbon mitigation certificates.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={onNavigateToLogin}
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer hover:-translate-y-0.5"
          >
            <span>Launch Platform</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSelectedInfographicView('SCOPE3')}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-md shadow-emerald-700/20 transition-all flex items-center justify-center gap-2 cursor-pointer hover:-translate-y-0.5"
          >
            <span>Explore Scope 3 Carbon Desk</span>
            <TrendingDown className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSelectedInfographicView('BIOMASS')}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer hover:-translate-y-0.5"
          >
            <span>Explore Biomass Desk</span>
            <Truck className="w-4 h-4" />
          </button>
        </div>

        {/* Live Operational Metrics Ribbon */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-8 max-w-5xl mx-auto text-left">
          <div className="p-4 rounded-3xl bg-white/70 backdrop-blur-xl border border-white/80 shadow-xs hover:border-emerald-500/40 transition-all">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Smallholder Farmers</span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">{metrics.totalFarmers}</span>
            <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">Enrolled Members</span>
          </div>

          <div className="p-4 rounded-3xl bg-white/70 backdrop-blur-xl border border-white/80 shadow-xs hover:border-emerald-500/40 transition-all">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Digitized Area</span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">{metrics.totalAreaHa} Ha</span>
            <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">386 Field Parcels</span>
          </div>

          <div className="p-4 rounded-3xl bg-white/70 backdrop-blur-xl border border-white/80 shadow-xs hover:border-emerald-500/40 transition-all">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Scope 3 Abatement</span>
            <span className="text-xl sm:text-2xl font-black text-emerald-700 tabular-nums">+{metrics.totalScope3Reductions} t</span>
            <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">Audited CO2e</span>
          </div>

          <div className="p-4 rounded-3xl bg-white/70 backdrop-blur-xl border border-white/80 shadow-xs hover:border-emerald-500/40 transition-all">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Biomass Sourced</span>
            <span className="text-xl sm:text-2xl font-black text-amber-700 tabular-nums">{metrics.totalBiomassTonnes} T</span>
            <span className="text-[10px] text-amber-700 font-semibold block mt-0.5">Zero Burned Smoke</span>
          </div>

          <div className="col-span-2 md:col-span-1 p-4 rounded-3xl bg-white/70 backdrop-blur-xl border border-white/80 shadow-xs hover:border-emerald-500/40 transition-all">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Audit Body</span>
            <span className="text-sm font-black text-slate-900 block mt-1">Bureau Veritas</span>
            <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">ISO 14064-2</span>
          </div>
        </div>
      </section>

      {/* 3. FOUR CORE FEATURES SECTION */}
      <section id="features" className="relative z-10 py-16 px-4 sm:px-8 max-w-7xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest">
            Architectural Pillars
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            The Four Core Features of ENVIWRAP MRV
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto">
            Each feature delivers cryptographic ground truth for corporate Scope 3 decarbonization and rural agro-forestry.
          </p>
        </div>

        {/* 4 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {mainFeatures.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.id}
                className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-5 relative overflow-hidden flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Card Top Index & Icon */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                      <span className="text-emerald-700 font-black mr-1.5">{idx + 1}.</span>
                      {feature.badge}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-emerald-700">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Feature Image */}
                  <div className="w-full h-44 sm:h-48 rounded-xl overflow-hidden relative border border-slate-200">
                    <img
                      src={feature.image}
                      alt={feature.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3 text-white text-xs font-bold">
                      {feature.tagline}
                    </div>
                  </div>

                  {/* Title & Short Explanation */}
                  <div className="space-y-2">
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                      {feature.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {feature.shortExplanation}
                    </p>
                  </div>
                </div>

                {/* READ MORE ACTION BUTTON */}
                <div className="pt-2">
                  <button
                    onClick={() => setSelectedFeatureDetail(feature.id)}
                    className="w-full py-3 px-4 rounded-xl text-xs font-bold bg-slate-50 hover:bg-emerald-700 text-slate-800 hover:text-white border border-slate-200 hover:border-emerald-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Explore Enterprise Capabilities</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. OPERATIONAL BIOMASS & CARBON METRICS DEEP-DIVE CARDS */}
      <section id="metrics" className="relative z-10 py-16 px-4 sm:px-8 max-w-7xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest">
            Real-Time Industrial Telemetry
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Operational Biomass &amp; Carbon Credit Metrics
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
            Dynamic data streams synchronized across enrolled Tamil Nadu smallholder farm parcels and Kongu Green Biofuels certified weighbridge stations.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* METRIC CARD 1: BIOMASS SUPPLY CHAIN */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-6 relative overflow-hidden flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center border border-amber-500/20 shadow-xs">
                    <Truck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Biomass Supply Chain &amp; Biofuel</h3>
                    <p className="text-xs text-slate-500">Agricultural residue sourcing &amp; zero-burning mitigation</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-700">
                  Supply Active
                </span>
              </div>

              {/* Big Biomass Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
                  <span className="text-[11px] text-slate-500 block font-semibold">Total Biomass Sourced</span>
                  <div className="text-2xl sm:text-3xl font-black text-amber-700 mt-1 tabular-nums">
                    {metrics.totalBiomassTonnes} Tonnes
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
                    ({(metrics.totalBiomassTonnes * 1000).toLocaleString()} kg agricultural residue)
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                  <span className="text-[11px] text-slate-500 block font-semibold">Avoided Stubble Burning</span>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1 tabular-nums">
                    +{(metrics.totalBiomassTonnes * 2.0).toFixed(1)} tCO2e
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-medium">Direct open-air smoke prevention</div>
                </div>
              </div>

              <div className="space-y-3 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Clean Biofuel Calorific Density:</span>
                  <span className="font-bold text-slate-900 tabular-nums">4,200 kcal/kg (Coal Replacement)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Average Feedstock Moisture:</span>
                  <span className="font-bold text-emerald-700 tabular-nums">9.8% (Below 12% ISO threshold)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Certified Weighbridge Gate:</span>
                  <span className="font-bold text-slate-800">Kongu Green Biofuels Hub #2</span>
                </div>
              </div>
            </div>

            {/* ACTION BUTTON TO DEDICATED BIOMASS INFOGRAPHICS PAGE */}
            <div className="pt-2">
              <button
                onClick={() => setSelectedInfographicView('BIOMASS')}
                className="w-full py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer group"
              >
                <span>Explore Biomass Supply Chain &amp; Sourcing Infographics</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          {/* METRIC CARD 2: CARBON CREDITS & MITIGATION */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-6 relative overflow-hidden flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-700 flex items-center justify-center border border-emerald-500/20 shadow-xs">
                    <TrendingDown className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Carbon Credit &amp; Scope 3 Insetting</h3>
                    <p className="text-xs text-slate-500">Verra VM0042 &amp; IPCC Tier 2 verified emission reductions</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-700">
                  Audited Scope 3
                </span>
              </div>

              {/* Big Carbon Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                  <span className="text-[11px] text-slate-500 block font-semibold">Net Emissions Mitigated</span>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1 tabular-nums">
                    +{metrics.totalScope3Reductions} tCO2e
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-medium">Audited Scope 3 GHG Insetting</div>
                </div>

                <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-100">
                  <span className="text-[11px] text-slate-500 block font-semibold">Digitized Land Area</span>
                  <div className="text-2xl sm:text-3xl font-black text-teal-800 mt-1 tabular-nums">
                    {metrics.totalAreaHa} Ha
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-medium">{metrics.totalPlots} Field Parcels Mapped</div>
                </div>
              </div>

              <div className="space-y-3 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Enrolled Smallholder Farmers:</span>
                  <span className="font-bold text-slate-900">{metrics.totalFarmers} Farmers (Kovai Agro FPO)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">AI Geofence Pass Rate:</span>
                  <span className="font-bold text-emerald-700 tabular-nums">100.0% (Ray-Casting PIP)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Third-Party Verification Body:</span>
                  <span className="text-emerald-700 font-bold">Bureau Veritas Independent Audit</span>
                </div>
              </div>
            </div>

            {/* ACTION BUTTON TO DEDICATED SCOPE 3 INFOGRAPHICS PAGE */}
            <div className="pt-2">
              <button
                onClick={() => setSelectedInfographicView('SCOPE3')}
                className="w-full py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer group"
              >
                <span>Explore Scope 3 Carbon &amp; Insetting Infographics</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          {/* SPOTLIGHT CARD 3: SOIL CARBON FEATURE SHOWCASE */}
          {onNavigateToSoilCarbon && (
            <div className="lg:col-span-2 bg-gradient-to-br from-emerald-50 via-white to-teal-50/90 rounded-3xl p-6 sm:p-8 text-slate-900 shadow-sm relative overflow-hidden group border border-emerald-200/80">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-200/30 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                      Enterprise Agro-Climate &amp; Soil Carbon Intelligence
                    </span>
                    <span className="text-slate-300">&bull;</span>
                    <span className="text-[11px] font-semibold text-teal-700">
                      Feature &amp; Value Overview
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Soil Organic Carbon (SOC) Intelligence &amp; Precision Micro-Climate
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-sans">
                    Explore how satellite bare-soil monitoring, accredited laboratory carbon chemistry, and daily CropSpy agro-climatic alerts safeguard yields and accelerate Scope 3 decarbonization. Live farmer records &amp; SOC registration operate securely inside your logged-in workspace.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold text-emerald-800">
                    <span className="px-2.5 py-1 rounded-xl bg-white border border-emerald-200 shadow-2xs">Precision Spray Window</span>
                    <span className="px-2.5 py-1 rounded-xl bg-white border border-emerald-200 shadow-2xs">VPD &amp; Canopy Watch</span>
                    <span className="px-2.5 py-1 rounded-xl bg-white border border-emerald-200 shadow-2xs">Satellite SWIR Scan</span>
                    <span className="px-2.5 py-1 rounded-xl bg-white border border-emerald-200 shadow-2xs">NABL Lab Sync</span>
                  </div>
                </div>
                <button
                  onClick={onNavigateToSoilCarbon}
                  className="px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap group-hover:scale-105"
                >
                  <Sprout className="w-4 h-4 text-white" />
                  <span>Explore Soil Carbon Features</span>
                  <ArrowRight className="w-4 h-4 text-white transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. ENTERPRISE ASSURANCE & GOVERNANCE LIFECYCLE */}
      <section id="workflow" className="relative z-10 py-16 px-4 sm:px-8 max-w-7xl mx-auto space-y-12 bg-white/70 backdrop-blur-xl rounded-3xl border border-white/80 p-8 sm:p-12 shadow-[0_8px_32px_0_rgba(15,23,42,0.06)]">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest">
            End-to-End Governance
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Enterprise Assurance &amp; Registry Lifecycle
          </h2>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Seamless multi-layer governance from verified parcel tenure to corporate Scope 3 certification.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 space-y-2 text-center hover:bg-emerald-50/50 hover:border-emerald-300 transition-all">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto border border-emerald-200">
              <MapPin className="w-4 h-4" />
            </div>
            <h4 className="font-bold text-xs text-slate-900">Cadastre Verification</h4>
            <p className="text-[11px] text-slate-500 leading-snug">Sub-meter parcel boundary &amp; Patta-Chitta spatial lock.</p>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 space-y-2 text-center hover:bg-emerald-50/50 hover:border-emerald-300 transition-all">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto border border-emerald-200">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h4 className="font-bold text-xs text-slate-900">Field Practice Proof</h4>
            <p className="text-[11px] text-slate-500 leading-snug">Tamper-proof geotagged capture with geofence integrity.</p>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 space-y-2 text-center hover:bg-emerald-50/50 hover:border-emerald-300 transition-all">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto border border-emerald-200">
              <Satellite className="w-4 h-4" />
            </div>
            <h4 className="font-bold text-xs text-slate-900">Satellite Telemetry</h4>
            <p className="text-[11px] text-slate-500 leading-snug">Continuous 10m multi-spectral canopy &amp; hydration monitoring.</p>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 space-y-2 text-center hover:bg-emerald-50/50 hover:border-emerald-300 transition-all">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto border border-emerald-200">
              <TestTube className="w-4 h-4" />
            </div>
            <h4 className="font-bold text-xs text-slate-900">NABL Lab &amp; Scales</h4>
            <p className="text-[11px] text-slate-500 leading-snug">Accredited soil carbon assays &amp; certified biomass weighbridge tickets.</p>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 space-y-2 text-center hover:bg-emerald-50/50 hover:border-emerald-300 transition-all">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto border border-emerald-200">
              <Award className="w-4 h-4" />
            </div>
            <h4 className="font-bold text-xs text-slate-900">Audited Certificate</h4>
            <p className="text-[11px] text-slate-500 leading-snug">ISO 14064-2 verified Scope 3 decarbonization registry.</p>
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION ENTERPRISE ACCESS */}
      <section className="relative z-10 py-20 px-4 sm:px-8 max-w-5xl mx-auto text-center">
        <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-3xl p-10 sm:p-14 shadow-2xl border border-emerald-400/30 space-y-6 backdrop-blur-xl">
          <p className="text-emerald-100 text-xs font-extrabold uppercase tracking-wider">
            Ready To Decarbonize Your Agricultural Supply Chain?
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Access The ENVIWRAP Enterprise MRV Platform
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mx-auto leading-relaxed">
            Sign in with your organizational role credentials to view your live dashboards, register parcels, verify evidence, and download audited carbon certificates.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onNavigateToLogin}
              className="px-8 py-3.5 rounded-2xl text-sm font-bold bg-white hover:bg-slate-100 text-slate-900 shadow-xl transition-all inline-flex items-center gap-2 cursor-pointer font-sans"
            >
              <span>Launch Enterprise Platform</span>
              <ArrowRight className="w-4 h-4 text-emerald-700" />
            </button>
            {onNavigateToFarmerSignup && (
              <button
                onClick={onNavigateToFarmerSignup}
                className="px-7 py-3.5 rounded-2xl text-sm font-bold bg-emerald-500/30 hover:bg-emerald-500/40 text-white border border-white/40 shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer font-sans"
              >
                <Users className="w-4 h-4" />
                <span>Enroll New Farmer</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 7. ENTERPRISE FOOTER */}
      <footer className="relative z-10 border-t border-slate-200/80 bg-white/60 backdrop-blur-md py-12 px-4 sm:px-8 max-w-7xl mx-auto text-xs text-slate-500 space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/enviwrap-logo.png"
              alt="ENVIWRAP"
              className="h-8 w-8 rounded-lg object-contain bg-white p-0.5 border border-slate-200/80 shadow-2xs"
            />
            <span className="font-extrabold text-slate-900">ENVIWRAP Environmental Intelligence</span>
            <span className="text-[10px] text-slate-400">&bull; Scope 3 Agricultural MRV</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <a href="#features" className="hover:text-emerald-700 transition-colors">Four Features</a>
            <button onClick={() => setSelectedInfographicView('SCOPE3')} className="hover:text-emerald-700 transition-colors cursor-pointer text-emerald-800 font-bold">
              Scope 3 Desk
            </button>
            <button onClick={() => setSelectedInfographicView('BIOMASS')} className="hover:text-amber-700 transition-colors cursor-pointer text-amber-800 font-bold">
              Biomass Desk
            </button>
            <a href="#metrics" className="hover:text-emerald-700 transition-colors">Impact Metrics</a>
            <a href="#workflow" className="hover:text-emerald-700 transition-colors">MRV Workflow</a>
            {onNavigateToAbout && (
              <button onClick={onNavigateToAbout} className="hover:text-emerald-700 transition-colors cursor-pointer font-bold text-slate-800">
                About Us
              </button>
            )}
            <button onClick={onNavigateToLogin} className="text-emerald-700 font-bold hover:underline cursor-pointer">
              Sign In
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-6 border-t border-slate-100 text-[11px] text-slate-400">
          <div>
            &copy; {new Date().getFullYear()} ENVIWRAP Global Inc. All rights reserved. Tamil Nadu Smallholder Decarbonization Cluster.
          </div>
          <div className="flex items-center gap-3">
            <span>Verra VM0042 Aligned</span>
            <span>&bull;</span>
            <span>ISO 14064-2 Compliant</span>
            <span>&bull;</span>
            <span className="text-emerald-700 flex items-center gap-1 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              PostgreSQL 18 & PostGIS Active
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
