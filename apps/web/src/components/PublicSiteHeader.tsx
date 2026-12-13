import React, { useState } from 'react';
import {
  Layers,
  ChevronDown,
  Sprout,
  Award,
  Truck,
  Users,
  ArrowRight,
  Menu,
  X
} from 'lucide-react';

export type PublicPageId =
  | 'HOME'
  | 'FEATURES'
  | 'ABOUT'
  | 'SOIL_CARBON'
  | 'SCOPE3'
  | 'BIOMASS'
  | 'FARMER_SIGNUP';

export interface PublicNavHandlers {
  onNavigateCompanyHome?: () => void;
  onNavigateHome: () => void;
  onNavigateFeatures?: () => void;
  onNavigateAbout?: () => void;
  onNavigateSoilCarbon?: () => void;
  onNavigateScope3?: () => void;
  onNavigateBiomass?: () => void;
  onNavigateFarmerSignup?: () => void;
  onNavigateLogin: () => void;
}

interface PublicSiteHeaderProps {
  activePage: PublicPageId;
  nav: PublicNavHandlers;
}

export const PublicSiteHeader: React.FC<PublicSiteHeaderProps> = ({ activePage, nav }) => {
  const [isSolutionsOpen, setIsSolutionsOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isSolutionActive =
    activePage === 'SOIL_CARBON' || activePage === 'SCOPE3' || activePage === 'BIOMASS';

  return (
    <>
      {/* Top Institutional Utility Ribbon */}
      <div className="hidden md:block border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-8 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-700">ENVIWRAP Digital MRV</span>
            <span className="text-slate-300">&bull;</span>
            <span>ISO 14064-2 &amp; Verra VM0042 Scope 3 Infrastructure</span>
          </div>
          <div className="flex items-center gap-4 whitespace-nowrap font-medium">
            {nav.onNavigateCompanyHome && (
              <button
                type="button"
                onClick={nav.onNavigateCompanyHome}
                className="text-slate-700 hover:text-emerald-700 font-semibold transition-colors cursor-pointer"
              >
                &larr; Company Home
              </button>
            )}
            {nav.onNavigateSoilCarbon && (
              <button
                type="button"
                onClick={nav.onNavigateSoilCarbon}
                className={`transition-colors cursor-pointer ${
                  activePage === 'SOIL_CARBON'
                    ? 'text-emerald-700 font-bold'
                    : 'hover:text-emerald-700'
                }`}
              >
                SOC Intelligence
              </button>
            )}
            {nav.onNavigateScope3 && (
              <button
                type="button"
                onClick={nav.onNavigateScope3}
                className={`transition-colors cursor-pointer ${
                  activePage === 'SCOPE3'
                    ? 'text-emerald-700 font-bold'
                    : 'hover:text-emerald-700'
                }`}
              >
                Scope 3 Ledger
              </button>
            )}
            {nav.onNavigateBiomass && (
              <button
                type="button"
                onClick={nav.onNavigateBiomass}
                className={`transition-colors cursor-pointer ${
                  activePage === 'BIOMASS'
                    ? 'text-emerald-700 font-bold'
                    : 'hover:text-emerald-700'
                }`}
              >
                Biomass Supply
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unified Floating Architectural Header */}
      <header className="sticky top-3 z-[60] px-3 sm:px-6 pt-3">
        <div className="relative z-[60] max-w-7xl mx-auto h-16 px-4 sm:px-5 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex items-center justify-between gap-4">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => {
              nav.onNavigateHome();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap group cursor-pointer"
          >
            <img
              src="/images/enviwrap-logo.png"
              alt="ENVIWRAP"
              className="h-10 w-10 rounded-xl object-contain bg-white p-0.5 border border-slate-200 shrink-0"
            />
            <div className="flex items-center gap-2.5">
              <span className="font-black text-base sm:text-lg tracking-tight text-slate-900">
                ENVIWRAP
              </span>
              <span className="hidden xl:inline-block h-4 w-px bg-slate-200" />
              <span className="hidden xl:inline-block text-[11px] font-semibold text-slate-500">
                Enterprise MRV
              </span>
            </div>
          </button>

          {/* Center Segmented Navigation Pill */}
          <nav
            aria-label="Primary site navigation"
            className="hidden lg:flex items-center gap-0.5 bg-slate-100/80 border border-slate-200/70 rounded-full p-1 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0"
          >
            {nav.onNavigateCompanyHome && (
              <button
                type="button"
                onClick={nav.onNavigateCompanyHome}
                className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-slate-600 hover:text-slate-950 hover:bg-white transition-all cursor-pointer"
              >
                Company
              </button>
            )}
            <button
              type="button"
              onClick={nav.onNavigateHome}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                activePage === 'HOME'
                  ? 'bg-white text-emerald-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white'
              }`}
            >
              MRV Platform
            </button>

            {activePage === 'HOME' ? (
              <a
                href="#features"
                className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-slate-600 hover:text-slate-950 hover:bg-white transition-all"
              >
                Capabilities
              </a>
            ) : (
              nav.onNavigateFeatures && (
                <button
                  type="button"
                  onClick={nav.onNavigateFeatures}
                  className={`whitespace-nowrap px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                    activePage === 'FEATURES'
                      ? 'bg-white text-emerald-700 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-white'
                  }`}
                >
                  Capabilities
                </button>
              )
            )}

            {/* Solutions Mega-Menu */}
            <div
              className="relative"
              onMouseEnter={() => setIsSolutionsOpen(true)}
              onMouseLeave={() => setIsSolutionsOpen(false)}
            >
              <button
                type="button"
                aria-expanded={isSolutionsOpen}
                onClick={() => setIsSolutionsOpen(!isSolutionsOpen)}
                className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  isSolutionsOpen || isSolutionActive
                    ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Solutions</span>
                <ChevronDown
                  className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${
                    isSolutionsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isSolutionsOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 w-[430px] z-[70] whitespace-normal">
                  <div className="bg-white border border-slate-200 rounded-3xl p-3.5 shadow-[0_24px_60px_rgba(15,23,42,0.16)] ring-1 ring-slate-900/5 space-y-1">
                    <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 border-b border-slate-100 flex items-center justify-between">
                      <span>Specialized MRV Portals</span>
                      <span className="text-emerald-700 font-bold">3 Modules</span>
                    </div>

                    {nav.onNavigateSoilCarbon && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSolutionsOpen(false);
                          nav.onNavigateSoilCarbon?.();
                        }}
                        className={`w-full text-left p-2.5 rounded-2xl transition-all flex items-start gap-3 group cursor-pointer ${
                          activePage === 'SOIL_CARBON' ? 'bg-emerald-50/90' : 'hover:bg-emerald-50/80'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                          <Sprout className="w-5 h-5 text-emerald-700" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 group-hover:text-emerald-900">
                              Soil Carbon (SOC) Intelligence
                            </span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Enterprise DSS
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-normal leading-snug">
                            Automated grower cadastre telemetry, satellite SWIR &amp; accredited infrared diagnostics.
                          </p>
                        </div>
                      </button>
                    )}

                    {nav.onNavigateScope3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSolutionsOpen(false);
                          nav.onNavigateScope3?.();
                        }}
                        className={`w-full text-left p-2.5 rounded-2xl transition-all flex items-start gap-3 group cursor-pointer ${
                          activePage === 'SCOPE3' ? 'bg-teal-50/90' : 'hover:bg-teal-50/80'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
                          <Award className="w-5 h-5 text-teal-700" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 group-hover:text-teal-900">
                              Scope 3 Carbon Desk &amp; Registry
                            </span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-teal-100 text-teal-800">
                              Verra VM0042
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-normal leading-snug">
                            Farmer-specific verified GHG insetting ledger and PDF certificates.
                          </p>
                        </div>
                      </button>
                    )}

                    {nav.onNavigateBiomass && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSolutionsOpen(false);
                          nav.onNavigateBiomass?.();
                        }}
                        className={`w-full text-left p-2.5 rounded-2xl transition-all flex items-start gap-3 group cursor-pointer ${
                          activePage === 'BIOMASS' ? 'bg-amber-50/90' : 'hover:bg-amber-50/80'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                          <Truck className="w-5 h-5 text-amber-700" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 group-hover:text-amber-900">
                              Biomass Supply &amp; Biofuels Desk
                            </span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              Weighbridge Slips
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-normal leading-snug">
                            Physical agricultural stubble aggregation, moisture testing &amp; scale receipts.
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {activePage === 'HOME' && (
              <>
                <a
                  href="#workflow"
                  className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-slate-600 hover:text-slate-950 hover:bg-white transition-all"
                >
                  Workflow
                </a>
                <a
                  href="#metrics"
                  className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-slate-600 hover:text-slate-950 hover:bg-white transition-all"
                >
                  Impact
                </a>
              </>
            )}

            {nav.onNavigateAbout && (
              <button
                type="button"
                onClick={nav.onNavigateAbout}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                  activePage === 'ABOUT'
                    ? 'bg-white text-emerald-700 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-white'
                }`}
              >
                About Us
              </button>
            )}
          </nav>

          {/* Right Single-Line Action Pills */}
          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
            {nav.onNavigateFarmerSignup && (
              <button
                type="button"
                onClick={nav.onNavigateFarmerSignup}
                className={`hidden sm:inline-flex whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors items-center gap-1.5 cursor-pointer ${
                  activePage === 'FARMER_SIGNUP'
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Enroll Farmer</span>
              </button>
            )}
            <button
              type="button"
              onClick={nav.onNavigateLogin}
              className="whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition-all inline-flex items-center gap-1.5 cursor-pointer group"
            >
              <span>Sign In</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              aria-label="Toggle site menu"
              aria-expanded={isMobileOpen}
            >
              {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {isMobileOpen && (
          <div className="lg:hidden relative z-[70] max-w-7xl mx-auto mt-2 rounded-2xl bg-white border border-slate-200 px-4 py-4 space-y-2 shadow-xl">
            {nav.onNavigateCompanyHome && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileOpen(false);
                  nav.onNavigateCompanyHome?.();
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-emerald-800 bg-emerald-50/70 hover:bg-emerald-50"
              >
                &larr; ENVIWRAP Company Home
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsMobileOpen(false);
                nav.onNavigateHome();
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Overview (Home)
            </button>
            {nav.onNavigateFeatures && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileOpen(false);
                  nav.onNavigateFeatures?.();
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Capabilities
              </button>
            )}
            {nav.onNavigateSoilCarbon && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileOpen(false);
                  nav.onNavigateSoilCarbon?.();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold text-emerald-900 bg-emerald-50/70 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Sprout className="w-4 h-4 text-emerald-600" />
                  Soil Carbon (SOC) Intelligence
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Enterprise</span>
              </button>
            )}
            {nav.onNavigateScope3 && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileOpen(false);
                  nav.onNavigateScope3?.();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold text-teal-900 bg-teal-50/70 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-teal-600" />
                  Scope 3 Carbon Desk
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800">Verra VM0042</span>
              </button>
            )}
            {nav.onNavigateBiomass && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileOpen(false);
                  nav.onNavigateBiomass?.();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold text-amber-900 bg-amber-50/70 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-amber-600" />
                  Biomass Supply Desk
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">Weighbridge</span>
              </button>
            )}
            {nav.onNavigateAbout && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileOpen(false);
                  nav.onNavigateAbout?.();
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                About Us
              </button>
            )}
            {nav.onNavigateFarmerSignup && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileOpen(false);
                  nav.onNavigateFarmerSignup?.();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Farmer Signup &amp; Land Enrollment
                </span>
                <ArrowRight className="w-4 h-4 text-emerald-700" />
              </button>
            )}
          </div>
        )}
      </header>
    </>
  );
};
