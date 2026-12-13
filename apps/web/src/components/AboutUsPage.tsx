import React from 'react';
import { PublicSiteHeader, PublicNavHandlers } from './PublicSiteHeader.js';
import { BrandWatermark } from './ui/BrandWatermark.js';
import {
  ShieldCheck,
  Award,
  ArrowRight,
  MapPin,
  CheckCircle2,
  TrendingDown,
  Truck,
  Satellite,
  TestTube
} from 'lucide-react';

interface AboutUsPageProps {
  onBackToHome: () => void;
  onNavigateToLogin: () => void;
  onNavigateToFeatures?: () => void;
  siteNav?: PublicNavHandlers;
}

export const AboutUsPage: React.FC<AboutUsPageProps> = ({
  onBackToHome,
  onNavigateToLogin,
  onNavigateToFeatures,
  siteNav
}) => {
  const navHandlers: PublicNavHandlers = siteNav || {
    onNavigateHome: onBackToHome,
    onNavigateFeatures: onNavigateToFeatures,
    onNavigateLogin: onNavigateToLogin
  };
  const pillars = [
    {
      title: 'Tamil Nadu Cadastral GIS & Patta-Chitta',
      subtitle: '100% Boundary Geofencing',
      description: 'Directly maps Tamil Nadu Land Records Department Patta-Chitta and FMB survey numbers. Ray-casting point-in-polygon verification ensures zero spatial overlap and legally validated land tenure.',
      icon: MapPin,
      badge: 'Cadastral GIS'
    },
    {
      title: 'Multispectral Sentinel-2 Remote Sensing',
      subtitle: '14 Vegetative & Moisture Indices',
      description: 'Continuous 5-day revisit optical satellite monitoring (NDVI, NDRE, NDMI, CWSI). Verifies canopy vigor, detects crop phenology, and validates zero open-field stubble burning.',
      icon: Satellite,
      badge: 'Optical Remote Sensing'
    },
    {
      title: 'NABL Accredited Soil Testing (TNAU)',
      subtitle: 'Walkley-Black Wet Oxidation',
      description: 'Laboratory soil core calibration (0-15cm & 15-30cm depths). Measures true soil organic carbon % and bulk density to eliminate model drift and ground-truth carbon insetting.',
      icon: TestTube,
      badge: 'Laboratory MRV'
    },
    {
      title: 'ISO 14064-2 & Bureau Veritas Assurance',
      subtitle: 'Tamper-Proof Cryptographic Ledger',
      description: 'End-to-end audit provenance sealed with SHA-256 hashes and published to the public registry. Guarantees zero duplicate credit issuance and direct corporate Scope 3 ESG compliance.',
      icon: ShieldCheck,
      badge: 'Audit & Integrity'
    }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white antialiased relative overflow-x-clip">
      <BrandWatermark />
      {/* Ambient Glassmorphic Background Orbs */}
      <div className="absolute top-10 left-1/4 w-[600px] h-[350px] bg-gradient-to-tr from-emerald-200/40 via-teal-100/30 to-cyan-100/20 blur-[140px] rounded-full pointer-events-none z-0" />
      <div className="absolute top-[50%] right-10 w-[550px] h-[450px] bg-gradient-to-bl from-teal-200/30 to-emerald-100/20 blur-[150px] rounded-full pointer-events-none z-0" />

      {/* 1. Unified Floating Header Bar */}
      <PublicSiteHeader activePage="ABOUT" nav={navHandlers} />

      {/* 2. Hero Section */}
      <section className="relative z-10 pt-12 pb-14 sm:pt-16 sm:pb-20 px-4 sm:px-8 max-w-7xl mx-auto text-center space-y-6">
        <div className="flex justify-center">
          <img
            src="/images/enviwrap-logo.png"
            alt="ENVIWRAP Logo"
            className="h-20 w-auto object-contain bg-white/90 px-4 py-2 rounded-2xl border border-slate-200/80 shadow-xs"
          />
        </div>
        <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest">
          Headquartered in Coimbatore, Tamil Nadu &bull; Sourcing Hub: Annur &amp; Perundurai
        </p>

        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
          Pioneering Audited <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-700">Ground-Truth & Satellite</span> Environmental Intelligence
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-3xl mx-auto leading-relaxed">
          Over 85% of Indian farmers are smallholders lacking digital cadastral proof, leaving agricultural decarbonization vulnerable to unverified claims and open stubble burning. ENVIWRAP builds the bridge: verified land records, high-resolution remote sensing, physical soil laboratory tests, and fair carbon benefit transfers.
        </p>

        {/* Quick Numbers Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto pt-4 text-left">
          <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div className="text-[10px] font-bold uppercase text-slate-400">Revenue Districts</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 tabular-nums">38</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Tamil Nadu State Cadastre</div>
          </div>

          <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div className="text-[10px] font-bold uppercase text-slate-400">Verified Abatement</div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-800 mt-1 tabular-nums">+124.4 t</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Scope 3 Mitigated (Kharif)</div>
          </div>

          <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div className="text-[10px] font-bold uppercase text-slate-400">Avoided Burning</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 tabular-nums">42.2 MT</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Residue to Biofuels</div>
          </div>

          <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div className="text-[10px] font-bold uppercase text-slate-400">Farmer Insetting</div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1 tabular-nums">₹2.48L+</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Direct Smallholder Benefit</div>
          </div>
        </div>
      </section>

      {/* 3. Mission & Vision */}
      <section className="relative z-10 py-12 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-3xl p-8 sm:p-10 border border-emerald-400/30 shadow-xl space-y-4">
            <p className="text-emerald-100 text-xs font-extrabold uppercase tracking-widest">
              Our Mission
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Democratizing Carbon Capital for Smallholder Farmers
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed font-normal">
              To transform agricultural decarbonization from opaque corporate pledges into an unassailable scientific science. We empower smallholder farmers across Tamil Nadu with verified cadastral boundaries, regenerative practice incentives (₹2,000/tCO₂e), and market linkages for crop residue so no stubble is ever burned in open fields.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 sm:p-10 border border-slate-200/80 shadow-sm space-y-4">
            <p className="text-amber-800 text-xs font-extrabold uppercase tracking-widest">
              Our Vision
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              India's Benchmark Environmental Intelligence Registry
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              To be the most trusted, multi-sensor environmental MRV platform across the Global South. By combining satellite remote sensing, laboratory soil chemistry, and cryptographic data assurance, we ensure every corporate Scope 3 reduction claim is permanently traceable to a real field, a real farmer, and a certified laboratory test.
            </p>
          </div>
        </div>
      </section>

      {/* 4. The 4 Scientific MRV Pillars */}
      <section className="relative z-10 py-12 px-4 sm:px-8 max-w-7xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700">
            Methodological Rigor
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Our 4-Pillar Digital MRV Stack
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Built from the ground up to comply with ISO 14064-2:2019, GHG Protocol Scope 3 Guidance, and Verra VM0042.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className="bg-white p-7 rounded-2xl border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-200/60 shadow-xs">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 font-mono">
                    {p.badge}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900">{p.title}</h3>
                <div className="text-xs font-bold text-emerald-800">{p.subtitle}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Institutional Ecosystem Partners */}
      <section className="relative z-10 py-12 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 sm:p-10 border border-slate-200/80 shadow-sm space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <h3 className="text-lg font-black text-slate-900">Institutional & Ecosystem Partners</h3>
            <p className="text-xs text-slate-500">
              Collaborating across government laboratories, certification bodies, and agricultural producer networks.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-extrabold text-sm text-slate-900">Tamil Nadu Agricultural University</div>
              <div className="text-[11px] text-emerald-800 font-semibold">TNAU Soil Lab Testing</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-extrabold text-sm text-slate-900">Bureau Veritas South Asia</div>
              <div className="text-[11px] text-emerald-800 font-semibold">ISO 14064-2 Third-Party Audit</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-extrabold text-sm text-slate-900">Kongu Green Biofuels Ltd</div>
              <div className="text-[11px] text-emerald-800 font-semibold">SIPCOT Briquetting Facility</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-extrabold text-sm text-slate-900">Kovai Agro Producers FPO</div>
              <div className="text-[11px] text-emerald-800 font-semibold">142+ Enrolled Farmers</div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Call to Action Banner */}
      <section className="relative z-10 py-12 pb-20 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 rounded-3xl p-8 sm:p-12 text-white text-center relative overflow-hidden shadow-2xl border border-emerald-400/30 space-y-6">
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight max-w-2xl mx-auto">
            Ready to Verify Your Agricultural Scope 3 Supply Chain?
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/80 max-w-xl mx-auto leading-relaxed font-normal">
            Sign in to access your designated role portal — whether you are a registered farmer, field officer, lab scientist, or corporate ESG buyer.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={onNavigateToLogin}
              className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-black bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>Access ENVIWRAP Platform</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onBackToHome}
              className="px-5 py-3 rounded-2xl text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all cursor-pointer"
            >
              Explore Public Home
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200 bg-white/60 backdrop-blur-xl py-6 px-4 text-center text-xs text-slate-500">
        <p>© 2026 ENVIWRAP Environmental Intelligence Ltd. Registered in Tamil Nadu, India. All rights reserved.</p>
      </footer>
    </div>
  );
};
