import React, { useState } from 'react';
import { BrandWatermark } from './ui/BrandWatermark.js';
import {
  SDG_CATALOG,
  SdgCodeKey,
  SdgOfficialTile
} from './ui/SdgIcons.js';
import { PillarKey, PillarLogoBadge } from './ui/PillarEmblems.js';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Mail,
  Phone,
  Linkedin,
  Instagram,
  Compass,
  Menu,
  X,
  Send,
  Calendar,
  Leaf,
  Sparkles,
  Users,
  TrendingUp,
  Globe2
} from 'lucide-react';

interface CompanyLandingPageProps {
  onEnterMrvPlatform: () => void;
  onNavigateToLogin: () => void;
  onNavigateToFarmerSignup?: () => void;
}

export const CompanyLandingPage: React.FC<CompanyLandingPageProps> = ({
  onEnterMrvPlatform,
  onNavigateToLogin,
  onNavigateToFarmerSignup
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [partnerOrg, setPartnerOrg] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerRole, setPartnerRole] = useState('Corporate Scope 3 Buyer');
  const [inquirySent, setInquirySent] = useState(false);

  // Active Impact stage selector
  const [activeImpactIndex, setActiveImpactIndex] = useState<number>(0);

  // Simple category filter for Chronological Achievements Timeline
  const [achievementFilter, setAchievementFilter] = useState<'ALL' | 'AWARDS' | 'GRANTS' | 'IP'>('ALL');

  const pillars: Array<{
    num: string;
    pillarKey: PillarKey;
    title: string;
    bar: string;
    description: string;
  }> = [
    {
      num: '01',
      pillarKey: 'soil',
      title: 'Nature-Based Soil Solutions',
      bar: 'from-emerald-500 to-teal-500',
      description:
        'Developing carbon-rich liquid formulations and soil regeneration granules from agricultural resources to support soil health and regenerative agriculture.'
    },
    {
      num: '02',
      pillarKey: 'valorisation',
      title: 'Agricultural Resource Valorisation',
      bar: 'from-amber-500 to-orange-400',
      description:
        'Converting agricultural residues and plant-derived resources into value-added products, reducing resource wastage and promoting circular utilisation.'
    },
    {
      num: '03',
      pillarKey: 'mrv',
      title: 'Digital MRV & Climate Intelligence',
      bar: 'from-sky-500 to-cyan-500',
      description:
        'Developing digital Monitoring, Reporting and Verification (MRV) solutions to track agricultural practices, monitor field-level changes and support transparent environmental impact assessment.'
    },
    {
      num: '04',
      pillarKey: 'scope3',
      title: 'Agricultural Scope 3 Decarbonisation',
      bar: 'from-teal-500 to-emerald-500',
      description:
        'Working towards connecting agricultural supply chains, regenerative practices and corporate climate goals through nature-based interventions and measurable outcomes.'
    }
  ];

  const impactSteps: Array<{
    num: string;
    title: string;
    subtitle: string;
    description: string;
    sdgs: SdgCodeKey[];
    icon: React.ComponentType<{ className?: string }>;
    highlights: Array<{ value: string; label: string }>;
  }> = [
    {
      num: '01',
      title: 'Resource Sourcing',
      subtitle: 'Circular Residue Capture',
      description: 'Collecting agricultural residues and plant-derived resources directly from smallholder farming clusters.',
      sdgs: ['SDG12', 'SDG15'],
      icon: Leaf,
      highlights: [
        { value: '500M+ t', label: 'annual India crop residue (MNRE / MoA)' },
        { value: '140M t', label: 'surplus agricultural biomass annually' },
        { value: '92M+ t', label: 'residue burned targeted for recovery' }
      ]
    },
    {
      num: '02',
      title: 'Resource Transformation',
      subtitle: 'Carbon-Rich Formulation Engineering',
      description: 'Processing and converting these agricultural resources into value-added carbon-rich liquid and granular soil solutions.',
      sdgs: ['SDG9', 'SDG12'],
      icon: Sparkles,
      highlights: [
        { value: '4,200 kcal/kg', label: 'biofuel briquette GCV benchmark' },
        { value: '<12%', label: 'moisture quality intake threshold' },
        { value: '1.48 tCO₂e', label: 'avoided open-burn CO₂e per tonne' }
      ]
    },
    {
      num: '03',
      title: 'Farmer Integration',
      subtitle: 'Regenerative Field Adoption',
      description: 'Connecting farmers with nature-based soil solutions and regenerative agricultural practices to boost yield and soil organic matter.',
      sdgs: ['SDG2', 'SDG15'],
      icon: Users,
      highlights: [
        { value: '86.2%', label: 'India small & marginal farms (<2 ha)' },
        { value: '38 Districts', label: 'Tamil Nadu Patta-Chitta GIS scope' },
        { value: '₹2,000 / t', label: 'direct farmer insetting incentive' }
      ]
    },
    {
      num: '04',
      title: 'Digital Monitoring',
      subtitle: 'Satellite, Soil Chemistry & MRV',
      description: 'Tracking farm-level activities and relevant environmental indicators through ENVIWRAP Digital MRV monitoring systems.',
      sdgs: ['SDG9', 'SDG13'],
      icon: TrendingUp,
      highlights: [
        { value: '10m • 5-Day', label: 'Sentinel-2 optical & SWIR revisit' },
        { value: '14 Indices', label: 'NDVI, EVI, NDRE, NDMI & SAVI scans' },
        { value: '0–30 cm', label: 'NABL lab soil organic carbon cores' }
      ]
    },
    {
      num: '05',
      title: 'Climate Impact',
      subtitle: 'Verifiable Scope 3 Outcomes',
      description: 'Building pathways for soil regeneration, agricultural emission reduction and corporate Scope 3 decarbonisation.',
      sdgs: ['SDG13', 'SDG15', 'SDG2'],
      icon: Globe2,
      highlights: [
        { value: '+124.4 tCO₂e', label: 'Kharif Scope 3 abatement in registry' },
        { value: '42.2 MT', label: 'residue diverted from field burning' },
        { value: 'ISO 14064-2', label: 'Verra VM0042 & Bureau Veritas aligned' }
      ]
    }
  ];

  // Chronological Achievement Timeline
  const achievements = [
    {
      date: '2024 – 25',
      yearGroup: '2024–25',
      group: 'IP' as const,
      category: 'Entrepreneurship',
      highlight: 'Chapter Finalist',
      title: 'Global Student Entrepreneur Awards (GSEA) 2024–25',
      detail: 'Representing Enviwrap at the EO Coimbatore Chapter Finale.',
      org: 'Entrepreneurs’ Organization (EO) Coimbatore',
      tone: 'amber'
    },
    {
      date: 'Feb 2025',
      yearGroup: '2025',
      group: 'AWARDS' as const,
      category: 'State Science Honor',
      highlight: 'Best Innovator',
      title: 'Best Innovator – National Science Day 2025',
      detail: 'Recognized by the Tamil Nadu State Council for Science and Technology (TNSCST).',
      org: 'TNSCST • Government of Tamil Nadu',
      tone: 'teal'
    },
    {
      date: '2025',
      yearGroup: '2025',
      group: 'AWARDS' as const,
      category: 'National Award',
      highlight: 'First Prize • ₹1.5 Lakh',
      title: 'First Prize – Ideas4LiFE (MoEFCC, Govt. of India)',
      detail: 'Ministry of Environment, Forest and Climate Change — Awarded ₹1.5 lakh under the “Say No to Single Use Plastics” theme.',
      org: 'MoEFCC • Government of India',
      tone: 'emerald'
    },
    {
      date: '2025',
      yearGroup: '2025',
      group: 'IP' as const,
      category: 'Intellectual Property',
      highlight: 'Patent Published',
      title: 'Patent Publication – Half Midrib Eco-Friendly Straws',
      detail: 'Inventor of “A Method of Making Eco-Friendly Straws for Drinking Purpose Using Half Midrib,” published by the Indian Patent Office.',
      org: 'Indian Patent Office',
      tone: 'sky'
    },
    {
      date: '2025',
      yearGroup: '2025',
      group: 'AWARDS' as const,
      category: 'Innovation Sprint',
      highlight: 'Runner-Up • ₹20,000',
      title: 'Runner-Up – HackArthithon (Kerala)',
      detail: 'Secured Runner-Up in a 24-hour state-level hackathon in Kerala, receiving a ₹20,000 cash award.',
      org: 'Kerala State Level Hackathon',
      tone: 'sky'
    },
    {
      date: 'Apr 2025',
      yearGroup: '2025',
      group: 'GRANTS' as const,
      category: 'Incubation Grant',
      highlight: '₹50,000 Grant',
      title: 'Grant Recipient – IIT Madras Ideas to Impact Challenge',
      detail: 'Receiving a ₹50,000 project development grant to advance prototype & validation.',
      org: 'IIT Madras • Ideas to Impact',
      tone: 'emerald'
    },
    {
      date: 'Oct 2025',
      yearGroup: '2025',
      group: 'AWARDS' as const,
      category: 'National Challenge',
      highlight: 'Top 10 • ₹1 Lakh',
      title: 'Top 10 Finalist – IIT Madras Ideas to Impact Challenge',
      detail: 'Selected among Top 10 Finalists in October 2025, receiving a ₹1 lakh cash award.',
      org: 'IIT Madras • Ideas to Impact',
      tone: 'emerald'
    },
    {
      date: 'Apr 2026',
      yearGroup: '2026',
      group: 'GRANTS' as const,
      category: 'Seed Funding',
      highlight: '₹2 Lakh Seed Funding',
      title: 'Seed Funding Recipient – IIT Madras NIRMAN Pre-Incubation',
      detail: 'Receiving ₹2 lakh in seed funding to accelerate Enviwrap’s growth and commercialization.',
      org: 'IIT Madras NIRMAN',
      tone: 'amber'
    }
  ];

  const filteredAchievements =
    achievementFilter === 'ALL'
      ? achievements
      : achievements.filter(item => item.group === achievementFilter);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerOrg.trim() || !partnerEmail.trim()) return;
    setInquirySent(true);
    setTimeout(() => {
      setPartnerOrg('');
      setPartnerEmail('');
    }, 300);
  };

  const activeImpactStep = impactSteps[activeImpactIndex] || impactSteps[0];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white antialiased relative overflow-x-clip">
      {/* Low-Visibility Brand Watermark Backdrop */}
      <BrandWatermark />

      {/* Soft Editorial Mesh Accent Orbs */}
      <div className="absolute -top-20 left-1/4 w-[680px] h-[420px] bg-gradient-to-tr from-emerald-100/75 via-teal-50/60 to-amber-50/45 blur-[130px] rounded-full pointer-events-none z-0" />
      <div className="absolute top-[42%] right-0 w-[560px] h-[420px] bg-gradient-to-bl from-emerald-100/45 to-amber-50/40 blur-[140px] rounded-full pointer-events-none z-0" />

      {/* Top Ribbon */}
      <div className="hidden md:block relative z-10 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-8 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-700">ENVIWRAP</span>
            <span className="text-slate-300">&bull;</span>
            <span>Nature-Based Carbon Solutions &bull; Coimbatore, Tamil Nadu</span>
          </div>
          <div className="flex items-center gap-4 whitespace-nowrap font-medium">
            <button
              type="button"
              onClick={onEnterMrvPlatform}
              className="text-emerald-700 hover:text-emerald-800 font-semibold transition-colors cursor-pointer"
            >
              Launch Digital MRV Platform &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Unified Floating SaaS Header */}
      <header className="sticky top-3 z-[60] px-3 sm:px-6 pt-3">
        <div className="relative z-[60] max-w-7xl mx-auto h-16 px-4 sm:px-5 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex items-center justify-between gap-4">
          <a
            href="#"
            onClick={e => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap group"
          >
            <img
              src="/images/enviwrap-logo.png"
              alt="ENVIWRAP"
              className="h-10 w-10 rounded-xl object-contain bg-white p-0.5 border border-slate-200/80 shadow-2xs group-hover:scale-105 transition-transform shrink-0"
            />
            <div className="flex items-center gap-2">
              <span className="font-black text-base sm:text-lg tracking-tight text-slate-900">
                ENVIWRAP
              </span>
              <span className="hidden xl:inline-block h-4 w-px bg-slate-200" />
              <span className="hidden xl:inline-block text-[11px] font-semibold text-slate-500">
                Nature-Based Carbon Solutions
              </span>
            </div>
          </a>

          <nav
            aria-label="Company navigation"
            className="hidden lg:flex items-center gap-0.5 bg-slate-100/80 border border-slate-200/70 rounded-full p-1 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0"
          >
            <a href="#about" className="whitespace-nowrap px-3.5 py-1.5 rounded-full hover:text-slate-950 hover:bg-white transition-all">
              About
            </a>
            <a href="#what-we-do" className="whitespace-nowrap px-3.5 py-1.5 rounded-full hover:text-slate-950 hover:bg-white transition-all">
              What We Do
            </a>
            <a href="#solutions" className="whitespace-nowrap px-3.5 py-1.5 rounded-full hover:text-slate-950 hover:bg-white transition-all">
              Solutions
            </a>
            <a href="#impact" className="whitespace-nowrap px-3.5 py-1.5 rounded-full hover:text-slate-950 hover:bg-white transition-all">
              SDG Impact
            </a>
            <a href="#achievements" className="whitespace-nowrap px-3.5 py-1.5 rounded-full hover:text-slate-950 hover:bg-white transition-all">
              Timeline
            </a>
            <a href="#connect" className="whitespace-nowrap px-3.5 py-1.5 rounded-full hover:text-slate-950 hover:bg-white transition-all">
              Connect
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
            <button
              type="button"
              onClick={onEnterMrvPlatform}
              className="whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition-all inline-flex items-center gap-1.5 cursor-pointer group"
            >
              <span>Digital MRV Site</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={onNavigateToLogin}
              className="hidden sm:inline-flex whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              aria-label="Toggle navigation"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden relative z-[70] max-w-7xl mx-auto mt-2 rounded-2xl bg-white border border-slate-200 px-4 py-4 space-y-2 shadow-xl">
            <a href="#about" onClick={() => setIsMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
              About Enviwrap
            </a>
            <a href="#what-we-do" onClick={() => setIsMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
              What We Do
            </a>
            <a href="#solutions" onClick={() => setIsMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
              Our Solutions
            </a>
            <a href="#impact" onClick={() => setIsMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
              Impact &amp; SDG Alignment
            </a>
            <a href="#achievements" onClick={() => setIsMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
              Achievements Timeline
            </a>
            <a href="#connect" onClick={() => setIsMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
              Let&apos;s Connect
            </a>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onEnterMrvPlatform();
                }}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 text-white flex items-center justify-center gap-1.5"
              >
                <span>Open Digital MRV Platform</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onNavigateToLogin();
                }}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200"
              >
                Sign In to Workspace
              </button>
            </div>
          </div>
        )}
      </header>

      {/* UNIQUE ASYMMETRIC MAGAZINE HERO SECTION — ZERO FLOATING LABELS */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-20 sm:pt-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 items-center">
          {/* Left Editorial Typography & Direct Actions (6 cols) */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-4">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                ENVIWRAP &bull; Nature-Based Carbon Solutions
              </p>

              <h1 className="text-4xl sm:text-5xl xl:text-[60px] font-black text-slate-900 tracking-tight leading-[1.06]">
                Putting Carbon Back{' '}
                <span className="relative inline-block text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700">
                  Where It Belongs.
                  <svg
                    viewBox="0 0 320 14"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3 text-emerald-500/45"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M3 10C90 3 210 2 317 9"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="text-base sm:text-xl text-slate-600 leading-relaxed max-w-xl font-normal pt-2">
                Transforming agricultural resources into carbon-rich solutions for soil regeneration and climate action.
              </p>
            </div>

            {/* Clean Uncluttered Action Row */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={onEnterMrvPlatform}
                className="px-7 py-4 rounded-2xl text-xs sm:text-sm font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/20 transition-all inline-flex items-center gap-2.5 cursor-pointer group hover:-translate-y-0.5"
              >
                <Compass className="w-4 h-4" />
                <span>Enter Digital MRV Site</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>

              <a
                href="#solutions"
                className="px-6 py-4 rounded-2xl text-xs sm:text-sm font-bold bg-white hover:bg-emerald-50 text-slate-800 hover:text-emerald-800 border border-slate-200/90 hover:border-emerald-200 shadow-2xs transition-all inline-flex items-center gap-2 hover:-translate-y-0.5"
              >
                <span>Explore Our Solutions</span>
              </a>

              <a
                href="#connect"
                className="px-3 py-3 text-xs sm:text-sm font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 group"
              >
                <span>Partner With Us</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>

            {/* Quiet Hairline Proof Line (No Box Clutter) */}
            <div className="pt-5 border-t border-slate-200/80 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500">
              <span>IIT Madras NIRMAN Seed</span>
              <span className="text-slate-300">&bull;</span>
              <span>MoEFCC Ideas4LiFE 1st Prize</span>
              <span className="text-slate-300">&bull;</span>
              <span>Indian Patent Published</span>
            </div>
          </div>

          {/* Right Unobstructed Dual-Frame Botanical Gallery (6 cols) */}
          <div className="lg:col-span-6 relative pb-6 sm:pl-4">
            <div className="relative">
              {/* Primary Unobstructed Feature Image */}
              <div className="rounded-[2.25rem] overflow-hidden border border-slate-200/90 bg-white shadow-[0_28px_70px_rgba(15,23,42,0.08)] aspect-[4/3] sm:aspect-[5/4]">
                <img
                  src="/images/enviwrap-hero-banner.jpg"
                  alt="ENVIWRAP Carbon-Rich Liquid Soil Formulations and Regenerative Farmland"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              {/* Clean Architectural Staggered Inset Window (No Text Overlay) */}
              <div className="hidden sm:block absolute -bottom-7 -left-6 w-56 aspect-[16/10] rounded-2xl overflow-hidden border-4 border-[#F8FAFC] shadow-[0_18px_40px_rgba(15,23,42,0.12)] bg-white">
                <img
                  src="/images/vision-ecosystem.jpg"
                  alt="Regenerative Low-Carbon Agricultural Landscape"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. OPEN EDITORIAL ABOUT SECTION + HORIZONTAL MISSION & VISION LEDGER */}
      <section id="about" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-16 space-y-12">
        {/* Upper Editorial Manifesto Split (No Outer Card Clutter) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Headline & Core Pillars (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-widest text-emerald-700">
              <span>About Enviwrap</span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold normal-case tracking-normal text-slate-500">Coimbatore, Tamil Nadu</span>
            </div>

            <h2 className="text-2xl sm:text-[2.15rem] font-black text-slate-900 tracking-tight leading-[1.15]">
              Transforming agricultural waste and plant-derived resources into measurable climate value.
            </h2>

            {/* Clean Hairline Focus Strip */}
            <div className="pt-4 border-t border-slate-200 grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-extrabold text-slate-900">Healthier Soils</div>
                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">Nature-based carbon inputs</div>
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">Circularity</div>
                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">Zero residue wastage</div>
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">Verifiable MRV</div>
                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">Corporate Scope 3 link</div>
              </div>
            </div>
          </div>

          {/* Right Pull-Quote & Two-Column Narrative (7 cols) */}
          <div className="lg:col-span-7 space-y-6 lg:pl-6 lg:border-l lg:border-slate-200/90">
            <blockquote className="pl-5 border-l-4 border-emerald-600 text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
              “By bringing together farmers, agricultural value chains and businesses, Enviwrap creates a circular ecosystem that supports healthier soils, resource efficiency and measurable environmental impact.”
            </blockquote>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-sm text-slate-600 leading-relaxed">
              <p>
                Enviwrap is an Agri-Climate Technology venture transforming agricultural waste and plant-derived resources into innovative, carbon-rich solutions for soil regeneration and climate action.
              </p>
              <p>
                We develop nature-based soil solutions and digital monitoring systems that connect agricultural resource utilisation, regenerative farming practices and corporate decarbonisation goals.
              </p>
            </div>
          </div>
        </div>

        {/* Lower Unified Two-Column Mission & Vision Architectural Band */}
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/90">
          {/* Mission */}
          <div className="p-8 sm:p-10 space-y-3 hover:bg-emerald-50/20 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">
                01 &mdash; Our Mission
              </span>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Scalable Circular Carbon Innovation
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              To transform underutilised natural and agricultural resources into innovative, scalable carbon solutions that drive resource efficiency, environmental restoration and climate action.
            </p>
          </div>

          {/* Vision */}
          <div className="p-8 sm:p-10 space-y-3 hover:bg-slate-50/80 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-800">
                02 &mdash; Our Vision
              </span>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Regenerative Low-Carbon Ecosystems
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              To create a regenerative, low-carbon future where resources are valued, ecosystems are restored and technology accelerates a sustainable planet.
            </p>
          </div>
        </div>
      </section>

      {/* 2. WHAT WE DO */}
      <section id="what-we-do" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
            What We Do
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Integrated Science, Circular Resources &amp; Digital Climate Intelligence
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pillars.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-7 border border-slate-200 space-y-5 relative overflow-hidden"
            >
              <div className={`h-1.5 w-full bg-gradient-to-r ${item.bar} rounded-full`} />
              <div className="flex items-start justify-between gap-4 pt-1">
                <PillarLogoBadge pillar={item.pillarKey} />
                <span className="font-mono text-xs font-bold text-slate-300">{item.num}</span>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg sm:text-xl font-black text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. OUR SOLUTIONS */}
      <section id="solutions" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
            Our Solutions
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Field Formulations Backed by Verifiable Digital Infrastructure
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Solution 1: Carbon-Rich Liquid Solutions */}
          <div className="bg-white/95 rounded-3xl p-8 border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <PillarLogoBadge pillar="soil" />
              </div>
              <h3 className="text-2xl font-black text-slate-900">Carbon-Rich Liquid Solutions</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Resource-derived liquid formulations developed for soil application and agricultural use. Designed to enrich organic matter, revitalize farmland vitality, and turn agricultural biomass streams into scalable regenerative inputs.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <a
                href="#connect"
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors inline-flex items-center gap-1.5"
              >
                <span>Request Product &amp; Pilot Info</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Solution 2: Digital MRV Platform */}
          <div className="bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/70 rounded-3xl p-8 border border-emerald-200 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <PillarLogoBadge pillar="mrv" />
              </div>
              <h3 className="text-2xl font-black text-slate-900">Digital MRV Platform</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                A digital framework for agricultural data collection, field monitoring and impact tracking — unifying Tamil Nadu Patta-Chitta GIS, Sentinel-2 satellite telemetry, soil organic carbon testing, and Scope 3 verification.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onEnterMrvPlatform}
                className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition-all inline-flex items-center gap-2 cursor-pointer group"
              >
                <span>Launch Digital MRV Platform</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              {onNavigateToFarmerSignup && (
                <button
                  type="button"
                  onClick={onNavigateToFarmerSignup}
                  className="px-4 py-3 rounded-xl text-xs font-bold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 transition-colors cursor-pointer"
                >
                  Enroll Farmer
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. HOW WE CREATE IMPACT — VERTICAL STAGE RAIL + FEATURED UN SDG STAGE PANEL */}
      <section id="impact" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-[1.12]">
            From Agricultural Residue to Climate Action
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Explore our five circular stages and the UN Sustainable Development Goals each stage drives.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Vertical Stage Selector Rail */}
          <div className="lg:col-span-4 relative space-y-2.5">
            {/* Vertical Connecting Line */}
            <div className="hidden sm:block absolute left-[27px] top-7 bottom-7 w-0.5 bg-slate-200/90 pointer-events-none" />

            {impactSteps.map((step, idx) => {
              const Icon = step.icon;
              const isSelected = idx === activeImpactIndex;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveImpactIndex(idx)}
                  className={`relative z-10 w-full text-left px-3.5 py-3 rounded-2xl border transition-all flex items-center gap-3.5 cursor-pointer ${
                    isSelected
                      ? 'bg-white border-emerald-200/90 shadow-[0_8px_24px_rgba(16,185,129,0.08)]'
                      : 'bg-transparent border-transparent hover:bg-white/75'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all border ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/25'
                        : 'bg-white text-slate-400 border-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-[10px] font-extrabold uppercase tracking-widest ${
                        isSelected ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      Stage {step.num}
                    </div>
                    <div
                      className={`text-sm font-bold truncate ${
                        isSelected ? 'text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      {step.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Featured Stage Detail Card */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-[0_14px_45px_rgba(15,23,42,0.05)] overflow-hidden">
            {/* Emerald Stage Header Band with Subtle Oversized Watermark Numeral */}
            <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white p-7 sm:p-9 relative overflow-hidden">
              <div className="pointer-events-none select-none absolute -right-2 -bottom-6 text-[120px] sm:text-[140px] font-black leading-none text-white/15 tracking-tighter">
                {activeImpactStep.num}
              </div>

              <div className="relative z-10 space-y-2.5 max-w-xl">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-100">
                  {activeImpactStep.subtitle}
                </p>
                <h3 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  {activeImpactStep.title}
                </h3>
                <p className="text-sm sm:text-base text-emerald-50 leading-relaxed">
                  {activeImpactStep.description}
                </p>
              </div>
            </div>

            {/* Middle 3-Column Stage Key Indicators */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 border-b border-slate-100">
              {activeImpactStep.highlights.map((h, i) => (
                <div key={i} className="px-6 py-5">
                  <div className="text-xl sm:text-2xl font-black text-emerald-700 tracking-tight">
                    {h.value}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{h.label}</div>
                </div>
              ))}
            </div>

            {/* Aligned UN Sustainable Development Goals Grid */}
            <div className="p-6 sm:px-8 sm:py-6 space-y-3.5">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                Aligned UN Sustainable Development Goals
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeImpactStep.sdgs.map(key => {
                  const sdg = SDG_CATALOG[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80"
                    >
                      <SdgOfficialTile sdgKey={key} size="md" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                          SDG {sdg.number}: {sdg.shortLabel}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {sdg.summary}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Stage Navigation Bar */}
            <div className="px-6 sm:px-8 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveImpactIndex(prev => Math.max(0, prev - 1))}
                disabled={activeImpactIndex === 0}
                className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200/90 hover:border-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                &larr; Previous
              </button>

              <span className="text-xs font-medium text-slate-500">
                Stage {activeImpactIndex + 1} of {impactSteps.length}
              </span>

              <button
                type="button"
                onClick={() =>
                  setActiveImpactIndex(prev => Math.min(impactSteps.length - 1, prev + 1))
                }
                disabled={activeImpactIndex === impactSteps.length - 1}
                className="px-5 py-2.5 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5"
              >
                <span>Next stage</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. MAJOR ACHIEVEMENTS — SLEEK UNIFIED CHRONOLOGICAL LEDGER */}
      <section id="achievements" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-14 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">
              <Calendar className="w-3.5 h-3.5" />
              Milestones &amp; Recognition &bull; 2024 – 2026
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Major Achievements
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-white/95 p-1 rounded-xl border border-slate-200/90 shadow-2xs shrink-0">
            {[
              { id: 'ALL' as const, label: 'All' },
              { id: 'AWARDS' as const, label: 'Awards' },
              { id: 'GRANTS' as const, label: 'Grants & Seed' },
              { id: 'IP' as const, label: 'Patent & GSEA' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAchievementFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  achievementFilter === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Single Clean Unified Card with Hairline Rows */}
        <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden divide-y divide-slate-100">
          {filteredAchievements.map((item, idx) => (
            <div
              key={`${item.title}-${idx}`}
              className="px-5 sm:px-7 py-4 sm:py-5 hover:bg-emerald-50/30 transition-colors flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
            >
              {/* Date + Timeline Dot */}
              <div className="sm:w-28 shrink-0 flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-mono text-xs font-bold text-slate-500">{item.date}</span>
              </div>

              {/* Title + Details */}
              <div className="flex-1 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  <span className="font-semibold text-emerald-700">{item.org}</span>
                  {' — '}
                  {item.detail}
                </p>
              </div>

              {/* Clean Right-Aligned Outcome */}
              <div className="sm:w-44 sm:text-right shrink-0 pl-5 sm:pl-0">
                <span className="text-xs font-extrabold text-emerald-700">
                  {item.highlight}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. OUR COMMITMENT */}
      <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-8 py-10">
        <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-3xl p-8 sm:p-12 shadow-xl text-center space-y-5">
          <p className="text-emerald-100 text-xs font-extrabold uppercase tracking-widest">
            Our Commitment
          </p>
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
            Nature&apos;s Resources. Climate&apos;s Solutions.
          </h2>
          <p className="text-sm sm:text-base text-emerald-50 max-w-2xl mx-auto leading-relaxed">
            We believe climate action begins with the resources around us. By connecting agriculture, technology and climate solutions, Enviwrap is working towards a future where agricultural resources create value, soils regain their vitality and sustainability becomes measurable.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onEnterMrvPlatform}
              className="px-7 py-3.5 rounded-2xl text-sm font-bold bg-white hover:bg-emerald-50 text-emerald-900 shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Open ENVIWRAP Digital MRV Site</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 7. LET'S CONNECT */}
      <section id="connect" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <div className="bg-white/95 rounded-3xl border border-slate-200/90 p-7 sm:p-10 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
              Let&apos;s Connect
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Be Part of the Change.
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Whether you are a farmer, corporate, institution, investor or sustainability partner, let&apos;s work together to create meaningful environmental impact.
            </p>

            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Location</span>
                  <span className="font-bold text-slate-900">Coimbatore, Tamil Nadu, India</span>
                </div>
              </div>
              <a
                href="mailto:enviwrap@gmail.com"
                className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/80 hover:border-emerald-200 transition-colors"
              >
                <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Email</span>
                  <span className="font-bold text-slate-900">enviwrap@gmail.com</span>
                </div>
              </a>
              <a
                href="tel:+916369067740"
                className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/80 hover:border-emerald-200 transition-colors"
              >
                <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Phone</span>
                  <span className="font-bold text-slate-900">+91 6369067740</span>
                </div>
              </a>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href="https://www.linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-slate-700 hover:text-emerald-800 font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Linkedin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>LinkedIn</span>
                </a>
                <a
                  href="https://www.instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-slate-700 hover:text-emerald-800 font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Instagram</span>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-50/80 rounded-2xl border border-slate-200/80 p-6 sm:p-7 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Partner With ENVIWRAP</h3>
            {inquirySent ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Partnership Inquiry Recorded</span>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Thank you for connecting with ENVIWRAP. You can also explore our live Digital MRV Platform right now.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onEnterMrvPlatform}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span>Explore Digital MRV Site</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setInquirySent(false)}
                    className="px-4 py-2 rounded-xl bg-white text-slate-700 border border-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Send Another Note
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Name / Organization
                  </label>
                  <input
                    type="text"
                    required
                    value={partnerOrg}
                    onChange={e => setPartnerOrg(e.target.value)}
                    placeholder="Farmer / FPO / Corporate / Institution"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={partnerEmail}
                    onChange={e => setPartnerEmail(e.target.value)}
                    placeholder="partner@organization.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Interest Area
                  </label>
                  <select
                    value={partnerRole}
                    onChange={e => setPartnerRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option>Corporate Scope 3 Buyer</option>
                    <option>Carbon-Rich Liquid Soil Solutions Pilot</option>
                    <option>Farmer / FPO Enrollment</option>
                    <option>Research / Investor / Institution</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Partnership Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200/80 bg-white/80 backdrop-blur-md py-10 px-4 sm:px-8 max-w-7xl mx-auto text-xs text-slate-500">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/enviwrap-logo.png"
              alt="ENVIWRAP"
              className="h-8 w-8 rounded-lg object-contain bg-white p-0.5 border border-slate-200/80"
            />
            <div>
              <span className="font-extrabold text-slate-900">ENVIWRAP</span>
              <span className="text-slate-400 ml-2">&bull; Nature-Based Carbon Solutions.</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
            <a href="#about" className="hover:text-emerald-700">About</a>
            <a href="#what-we-do" className="hover:text-emerald-700">What We Do</a>
            <a href="#solutions" className="hover:text-emerald-700">Solutions</a>
            <a href="#impact" className="hover:text-emerald-700">SDG Impact</a>
            <a href="#achievements" className="hover:text-emerald-700">Timeline</a>
            <button
              type="button"
              onClick={onEnterMrvPlatform}
              className="text-emerald-700 hover:text-emerald-800 font-bold cursor-pointer"
            >
              Digital MRV Platform &rarr;
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
