import React, { useState } from 'react';
import { FeatureDetailView } from './FeatureDetailView.js';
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
  Layers,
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
  ArrowLeft,
  FileText,
  Clock,
  Zap,
  Eye,
  RefreshCw
} from 'lucide-react';

interface FeaturesHowItWorksPageProps {
  onBackToHome: () => void;
  onNavigateToLogin: () => void;
  siteNav?: PublicNavHandlers;
  metrics?: {
    totalFarmers: number;
    totalPlots: number;
    totalAreaHa: number;
    totalBiomassTonnes: number;
    totalScope3Reductions: number;
  };
}

export const FeaturesHowItWorksPage: React.FC<FeaturesHowItWorksPageProps> = ({
  onBackToHome,
  onNavigateToLogin,
  siteNav,
  metrics = {
    totalFarmers: 142,
    totalPlots: 386,
    totalAreaHa: 386.4,
    totalBiomassTonnes: 9.3,
    totalScope3Reductions: 124.4
  }
}) => {
  const navHandlers: PublicNavHandlers = siteNav || {
    onNavigateHome: onBackToHome,
    onNavigateLogin: onNavigateToLogin
  };
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);

  // If user clicked "Read More" on any feature, show the Full Detail Page
  if (selectedFeatureId) {
    return (
      <FeatureDetailView
        featureId={selectedFeatureId}
        onBack={() => setSelectedFeatureId(null)}
        onNavigateToLogin={onNavigateToLogin}
        onSelectFeature={id => setSelectedFeatureId(id)}
      />
    );
  }

  // The 4 Main Features
  const mainFeatures = [
    {
      id: 'patta-chitta-gis',
      name: 'Tamil Nadu Patta-Chitta & Cadastral GIS Integration',
      tagline: 'Land Cadastre & FMB Collabland Mapping',
      badge: 'TN Land e-Services',
      image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1200&q=80',
      icon: Building2,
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
      shortExplanation:
        'Spaceborne 10-meter European Space Agency (ESA) Sentinel-2 optical imagery computing 14 agricultural vegetation, chlorophyll, and water stress indices (NDVI, EVI, NDRE, NDMI, SAVI, CWSI) on a continuous 5-day revisit cycle.'
    },
    {
      id: 'soil-land-testing',
      name: 'Ground-Truth Physical Land & Soil Testing',
      tagline: 'Laboratory Walkley-Black SOC & IoT Probes',
      badge: 'NABL Certified Chemistry',
      image: 'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?auto=format&fit=crop&w=1200&q=80',
      icon: TestTube,
      shortExplanation:
        'In-field physical measurements for Walkley-Black Soil Organic Carbon (SOC) chromic acid digestion, NPK available soil fertility, capacitive root-zone moisture at 15cm & 30cm depths, and groundwater table hydrology.'
    },
    {
      id: 'ai-agronomy-carbon',
      name: 'AI Dual Ground-Sat Agronomic Advisory & Carbon Insetting',
      tagline: 'Dual-Stream AI & Verra VM0042 MRV',
      badge: 'Verra VM0042 Aligned',
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      icon: Scale,
      shortExplanation:
        'Proprietary neural AI engine correlating physical laboratory soil tests with 10m satellite reflectance to diagnose crop water stress, prescribe fertilizer guidance, and verify Scope 3 carbon credits and agricultural biomass diversion.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white antialiased relative overflow-x-clip pb-20">
      <BrandWatermark />
      {/* Ambient Glassmorphic Glow Orbs */}
      <div className="absolute top-10 left-1/4 w-[650px] h-[350px] bg-gradient-to-tr from-emerald-200/40 via-teal-100/30 to-cyan-100/20 blur-[130px] rounded-full pointer-events-none z-0 animate-pulse" />
      <div className="absolute top-1/2 right-10 w-[550px] h-[450px] bg-gradient-to-bl from-teal-200/30 to-emerald-100/20 blur-[140px] rounded-full pointer-events-none z-0" />

      {/* 1. UNIFIED FLOATING SAAS HEADER */}
      <PublicSiteHeader activePage="FEATURES" nav={navHandlers} />

      {/* 2. HERO GLASSMORPHIC BANNER */}
      <section className="relative z-10 pt-10 sm:pt-16 pb-12 px-4 sm:px-8 max-w-7xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur-xl border border-white/80 text-emerald-800 text-xs font-bold shadow-xs">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span>Four Foundational Technologies</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight max-w-3xl mx-auto leading-tight">
          Core Features of the <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-700">ENVIWRAP MRV Platform</span>
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Explore the four core technological pillars powering automated land parcel resolution, spaceborne radiometry, ground laboratory testing, and AI-driven carbon insetting.
        </p>
      </section>

      {/* 3. THE FOUR MAIN FEATURES GRID (GLASSMORPHIC CARDS) */}
      <section className="relative z-10 px-4 sm:px-8 max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {mainFeatures.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-56 sm:h-64 bg-slate-100 relative overflow-hidden">
                    <img
                      src={feat.image}
                      alt={feat.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />

                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <span className="text-[10px] font-mono text-emerald-300 font-bold uppercase tracking-wider block">
                        Feature 0{idx + 1} &bull; {feat.tagline}
                      </span>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-white mt-1 tracking-tight leading-snug">
                        {feat.name}
                      </h3>
                    </div>
                  </div>

                  {/* Card Description */}
                  <div className="p-6 sm:p-8 space-y-4">
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                      {feat.shortExplanation}
                    </p>
                  </div>
                </div>

                {/* Read More Action Button */}
                <div className="px-6 pb-6 sm:px-8 sm:pb-8 border-t border-slate-100 mt-2 pt-4">
                  <button
                    onClick={() => setSelectedFeatureId(feat.id)}
                    className="w-full py-3.5 px-4 rounded-xl bg-slate-50 hover:bg-emerald-700 text-slate-800 hover:text-white border border-slate-200 hover:border-emerald-700 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Read More & View Full Detail</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. CALL TO ACTION BANNER */}
      <section className="relative z-10 pt-16 px-4 sm:px-8 max-w-5xl mx-auto text-center">
        <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-3xl p-8 sm:p-14 shadow-2xl border border-emerald-400/30 space-y-6 backdrop-blur-xl">
          <span className="px-3.5 py-1 rounded-full bg-white/20 text-emerald-50 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
            Ready to experience these capabilities?
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Launch The Enterprise MRV Platform
          </h2>
          <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl mx-auto leading-relaxed">
            Access Tamil Nadu Patta-Chitta GIS, live 14-indicator Sentinel-2 satellite telemetry, and accredited soil organic carbon registries.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={onNavigateToLogin}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl text-xs sm:text-sm font-bold bg-white hover:bg-emerald-50 text-emerald-900 shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer font-sans"
            >
              <span>Access Application Login</span>
              <ArrowRight className="w-4 h-4 text-emerald-700" />
            </button>
            <button
              onClick={onBackToHome}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Back to Home Overview</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
