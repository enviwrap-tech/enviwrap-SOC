import React from 'react';
import { PublicSiteHeader, PublicNavHandlers } from './PublicSiteHeader.js';
import { BrandWatermark } from './ui/BrandWatermark.js';
import {
  Sprout,
  Satellite,
  Thermometer,
  Droplets,
  ShieldCheck,
  TestTube2,
  Building2,
  Wind,
  Lock,
  Sun,
  CheckCircle2,
  Award,
  ArrowRight
} from 'lucide-react';

interface SoilCarbonFeaturePageProps {
  onBackToHome: () => void;
  onNavigateToLogin: () => void;
  siteNav?: PublicNavHandlers;
}

/**
 * Public-facing Soil Carbon & Precision Agro-Climate Feature Overview.
 * Presents platform capabilities and enterprise value without exposing private farmer data,
 * internal equations, or operational SOC registration workflows (which require authenticated role login).
 */
export const SoilCarbonFeaturePage: React.FC<SoilCarbonFeaturePageProps> = ({
  onBackToHome,
  onNavigateToLogin,
  siteNav
}) => {
  const navHandlers: PublicNavHandlers = siteNav || {
    onNavigateHome: onBackToHome,
    onNavigateLogin: onNavigateToLogin
  };
  const coreCapabilities = [
    {
      title: 'Precision Micro-Climate & Spraying Intelligence',
      badge: 'CropSpy-Aligned DSS',
      icon: Thermometer,
      accentBg: 'bg-amber-50 border-amber-200/80 text-amber-700',
      description:
        'Protects crop yield and input efficiency with live foliar spray suitability alerts, atmospheric vapor pressure balance, canopy leaf wetness pathogen watch, and thermal growth tracking.'
    },
    {
      title: 'Spaceborne Multi-Spectral Bare-Soil Verification',
      badge: '10m Satellite SWIR',
      icon: Satellite,
      accentBg: 'bg-sky-50 border-sky-200/80 text-sky-700',
      description:
        'Monitors enrolled farmland continuously with 10-meter European Space Agency satellite bands to track canopy hydration, chlorophyll vigor, and surface soil carbon response.'
    },
    {
      title: 'Accredited Laboratory Soil Carbon Fingerprinting',
      badge: 'NABL Certified Chemistry',
      icon: TestTube2,
      accentBg: 'bg-emerald-50 border-emerald-200/80 text-emerald-700',
      description:
        'Anchors digital satellite observations to accredited ICAR-TNAU soil testing protocols, verifying both active organic carbon and long-term humic stabilization across root horizons.'
    },
    {
      title: 'Automated Farmer & Cadastre Synchronization',
      badge: 'Role-Secured Workflow',
      icon: Building2,
      accentBg: 'bg-teal-50 border-teal-200/80 text-teal-700',
      description:
        'Authorized specialists simply select an enrolled grower inside the portal to auto-fetch verified Patta-Chitta boundaries, GPS centroids, and baseline lab records for instant SOC registration.'
    }
  ];

  const usefulnessBeneficiaries = [
    {
      audience: 'For Corporate Scope 3 Buyers & ESG Teams',
      badge: 'Audit-Ready Insetting',
      points: [
        'Eliminates manual spreadsheets with ISO 14064-2 & Verra VM0042 aligned carbon asset ledgers.',
        'Provides verifiable third-party Bureau Veritas assurance and tamper-proof cryptographic receipts.',
        'Links supply-chain emission reductions directly to verified agricultural clusters.'
      ]
    },
    {
      audience: 'For FPOs, Agronomists & Lab Specialists',
      badge: 'Zero-Friction Operations',
      points: [
        'One-click automated farmer lookup auto-fills parcel GPS, soil texture, and core stratification profiles.',
        'Real-time disease and irrigation advisories safeguard smallholder harvest productivity.',
        'Streamlines field-to-laboratory chain-of-custody without duplicate manual data entry.'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white antialiased pb-24 relative overflow-x-clip">
      <BrandWatermark />
      {/* Soft Light Ambient Glow */}
      <div className="absolute top-0 left-1/4 w-[650px] h-[360px] bg-gradient-to-tr from-emerald-100/70 via-teal-100/50 to-sky-100/40 blur-[120px] rounded-full pointer-events-none z-0" />

      {/* Unified Floating SaaS Header */}
      <PublicSiteHeader activePage="SOIL_CARBON" nav={navHandlers} />

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-10 space-y-12">
        {/* Hero Feature Showcase Card (Two-Column Split with Isometric Soil & Crop Visual) */}
        <section className="bg-white rounded-3xl p-7 sm:p-10 lg:p-12 border border-slate-200/90 shadow-[0_14px_45px_rgba(15,23,42,0.05)] relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-100/50 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
                Enterprise Soil Carbon &amp; Agro-Climate Intelligence
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.14]">
                Precision Soil Carbon Verification Meets{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600">
                  Real-Time Crop Intelligence
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                ENVIWRAP unifies satellite soil surface monitoring, accredited laboratory carbon chemistry, and daily agronomic micro-climate alerts into one secure, enterprise platform — helping agricultural organizations protect yields while minting audit-ready Scope 3 carbon assets.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={onNavigateToLogin}
                  className="px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Sign In to View Live Farmer Telemetry &amp; SOC Tools</span>
                </button>
                <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5 px-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  Live farmer data &amp; calculations are RBAC-protected
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/70 border border-emerald-200/80 shadow-sm p-2">
                <img
                  src="/images/soil-carbon-hero.jpg"
                  alt="Isometric Precision Agriculture & Soil Carbon Horizon Telemetry"
                  className="w-full h-auto rounded-2xl object-cover aspect-[16/10]"
                />
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white rounded-xl py-2 px-2 border border-slate-200/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Imagery</div>
                    <div className="text-xs font-extrabold text-emerald-700">10m SWIR</div>
                  </div>
                  <div className="bg-white rounded-xl py-2 px-2 border border-slate-200/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Soil Core</div>
                    <div className="text-xs font-extrabold text-slate-800">0–30 cm Lab</div>
                  </div>
                  <div className="bg-white rounded-xl py-2 px-2 border border-slate-200/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Assurance</div>
                    <div className="text-xs font-extrabold text-teal-700">VM0042 Ready</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Core Capabilities Grid */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-extrabold text-emerald-700 uppercase tracking-widest">
              Platform Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              What The Soil Carbon &amp; Agro-Climate Module Delivers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {coreCapabilities.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-7 border border-slate-200 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${item.accentBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-500">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Micro-Climate Highlights Strip (Non-sensitive overview) */}
        <section className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <h3 className="text-lg font-black text-slate-900">Key Field Decision Indicators</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Actionable insights delivered inside authorized FPO, Agronomist &amp; Lab Specialist logins
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 self-start">
              Automated Daily Alerts
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <Thermometer className="w-4 h-4" /> Delta-T Spray Window
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Identifies optimal atmospheric windows to prevent droplet evaporation and chemical drift.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-800">
                <Wind className="w-4 h-4" /> Vapor Pressure Deficit
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Monitors canopy transpiration comfort so irrigation schedules adapt to heat stress early.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-100 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-teal-800">
                <Droplets className="w-4 h-4" /> Leaf Wetness &amp; Disease Watch
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Forecasts fungal &amp; bacterial risk early with preventive crop protection recommendations.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <Sun className="w-4 h-4" /> Growth Stage Tracking
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Follows crop thermal maturity timelines to align soil carbon sampling and harvest readiness.
              </p>
            </div>
          </div>
        </section>

        {/* How It Is Useful Section */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {usefulnessBeneficiaries.map((group, idx) => (
            <div
              key={idx}
              className="bg-gradient-to-br from-white via-white to-emerald-50/50 rounded-3xl p-8 border border-emerald-100 shadow-xs space-y-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-slate-900">{group.audience}</h3>
                <span className="text-[11px] font-bold text-emerald-700">
                  {group.badge}
                </span>
              </div>
              <ul className="space-y-3">
                {group.points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Bright Enterprise Login CTA */}
        <section className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 rounded-3xl p-8 sm:p-12 text-white text-center shadow-xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 text-emerald-50 text-xs font-bold border border-white/25">
            <Award className="w-4 h-4" />
            <span>Authenticated Enterprise Access</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Ready to Run Live Parcel Telemetry &amp; Automated SOC Registration?
          </h2>
          <p className="text-xs sm:text-sm text-emerald-50/90 max-w-2xl mx-auto leading-relaxed">
            Sign in with your authorized Soil Specialist, MRV Analyst, FPO Manager, or Administrator credentials to access live farmer auto-fetch, carbon calculations, and official certificate generation.
          </p>
          <div className="pt-1">
            <button
              onClick={onNavigateToLogin}
              className="px-7 py-3.5 rounded-2xl text-sm font-bold bg-white hover:bg-emerald-50 text-emerald-900 shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Sign In to Desired Workspace</span>
              <ArrowRight className="w-4 h-4 text-emerald-700" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
