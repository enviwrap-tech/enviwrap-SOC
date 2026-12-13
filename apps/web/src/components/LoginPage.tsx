import React, { useState } from 'react';
import { UserRole } from '@enviwrap/shared-types';
import { BrandWatermark } from './ui/BrandWatermark.js';
import { useAppLanguage } from '../services/farmerI18n.js';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Download,
  Users
} from 'lucide-react';

interface LoginPageProps {
  onLogin: (user: {
    id: string;
    email: string;
    role: UserRole;
    orgId: string;
    firstName: string;
    lastName: string;
    orgName: string;
  }) => void;
  onBackToHome?: () => void;
  onNavigateToFarmerSignup?: () => void;
}

// Enterprise Registry of Authorized Accounts & Official Aliases
const AUTHORIZED_ACCOUNTS = [
  {
    email: 'admin@enviwrap.com',
    role: 'SUPER_ADMIN' as UserRole,
    firstName: 'Platform',
    lastName: 'Administrator',
    orgId: 'org-enviwrap-global',
    orgName: 'ENVIWRAP Global Inc'
  },
  {
    email: 'manager@enviwrap.com',
    role: 'PROGRAMME_MGR' as UserRole,
    firstName: 'Karthik',
    lastName: 'Subramanian',
    orgId: 'org-heritage-foods',
    orgName: 'Auro Agricultural Exports'
  },
  {
    email: 'programme.mgr@enviwrap.com',
    role: 'PROGRAMME_MGR' as UserRole,
    firstName: 'Ananya',
    lastName: 'Sharma',
    orgId: 'org-heritage-foods',
    orgName: 'Auro Agricultural Exports'
  },
  {
    email: 'corporate@buyer.com',
    role: 'CORPORATE_CUSTOMER' as UserRole,
    firstName: 'Meera',
    lastName: 'Venkatesh',
    orgId: 'org-heritage-foods',
    orgName: 'Heritage Foods ESG Sourcing'
  },
  {
    email: 'vikram@itclimited.com',
    role: 'CORPORATE_CUSTOMER' as UserRole,
    firstName: 'Vikramaditya',
    lastName: 'Mehta',
    orgId: 'org-heritage-foods',
    orgName: 'ITC Agri-Business Division'
  },
  {
    email: 'field@enviwrap.com',
    role: 'FIELD_OFFICER' as UserRole,
    firstName: 'Saravanan',
    lastName: 'Palanisamy',
    orgId: 'org-kovai-fpo',
    orgName: 'Kovai Agro Producers FPO'
  },
  {
    email: 'saravanan.field@enviwrap.com',
    role: 'FIELD_OFFICER' as UserRole,
    firstName: 'Saravanan',
    lastName: 'Palanisamy',
    orgId: 'org-kovai-fpo',
    orgName: 'Kovai Agro Producers FPO'
  },
  {
    email: 'partner@kovai-fpo.com',
    role: 'PARTNER_MGR' as UserRole,
    firstName: 'Vignesh',
    lastName: 'Shanmugam',
    orgId: 'org-kovai-fpo',
    orgName: 'Kovai Agro Producers FPO'
  },
  {
    email: 'karthik@kovaiagro.org',
    role: 'PARTNER_MGR' as UserRole,
    firstName: 'Karthik',
    lastName: 'Selvam',
    orgId: 'org-kovai-fpo',
    orgName: 'Kovai Agro Producers FPO'
  },
  {
    email: 'analyst@enviwrap.com',
    role: 'TECHNICAL_ANALYST' as UserRole,
    firstName: 'Divya',
    lastName: 'Natarajan',
    orgId: 'org-heritage-foods',
    orgName: 'Auro Agricultural Exports'
  },
  {
    email: 'priya.mrv@enviwrap.com',
    role: 'TECHNICAL_ANALYST' as UserRole,
    firstName: 'Priya',
    lastName: 'Chandran',
    orgId: 'org-heritage-foods',
    orgName: 'Auro Agricultural Exports'
  },
  {
    email: 'lab@tnau.ac.in',
    role: 'LABORATORY_USER' as UserRole,
    firstName: 'Dr. Anand',
    lastName: 'Kumar',
    orgId: 'org-icar-tnau',
    orgName: 'ICAR-TNAU Central Soil Laboratory'
  },
  {
    email: 'senthil.lab@tnau.ac.in',
    role: 'LABORATORY_USER' as UserRole,
    firstName: 'Dr. M. Senthil',
    lastName: 'Kumar',
    orgId: 'org-icar-tnau',
    orgName: 'ICAR-TNAU Central Soil Laboratory'
  },
  {
    email: 'auditor@bureau-veritas.com',
    role: 'AUDITOR' as UserRole,
    firstName: 'Siddharth',
    lastName: 'Iyer',
    orgId: 'org-heritage-foods',
    orgName: 'Bureau Veritas Independent Audit'
  },
  {
    email: 'ravichandran@bureauveritas.com',
    role: 'AUDITOR' as UserRole,
    firstName: 'Dr. K.',
    lastName: 'Ravichandran',
    orgId: 'org-heritage-foods',
    orgName: 'Bureau Veritas Independent Audit'
  },
  {
    email: 'biomass@enviwrap.com',
    role: 'BIOMASS_OPERATOR' as UserRole,
    firstName: 'Rajesh',
    lastName: 'V',
    orgId: 'org-kongu-bio',
    orgName: 'Kongu Green Biofuels Hub #2'
  },
  {
    email: 'rajesh@kongubiofuels.com',
    role: 'BIOMASS_OPERATOR' as UserRole,
    firstName: 'Rajesh',
    lastName: 'V',
    orgId: 'org-kongu-bio',
    orgName: 'Kongu Green Biofuels Hub #2'
  },
  {
    email: 'farmer@kovai-fpo.com',
    role: 'FARMER' as UserRole,
    firstName: 'Ramasamy',
    lastName: 'Gounder',
    orgId: 'org-kovai-fpo',
    orgName: 'Kinathukadavu Farmer Cluster'
  },
  {
    email: 'farmer.annur@enviwrap.com',
    role: 'FARMER' as UserRole,
    firstName: 'Ramasamy',
    lastName: 'Gounder',
    orgId: 'org-kovai-fpo',
    orgName: 'Annur Basin Farmer Cluster'
  },
  {
    email: 'farmer.sulur@enviwrap.com',
    role: 'FARMER' as UserRole,
    firstName: 'Muthusamy',
    lastName: 'K.',
    orgId: 'org-kovai-fpo',
    orgName: 'Sulur Organic Cluster'
  },
  {
    email: 'muthusamy@enviwrap.com',
    role: 'FARMER' as UserRole,
    firstName: 'Muthusamy',
    lastName: 'K.',
    orgId: 'org-kovai-fpo',
    orgName: 'Sulur Organic Cluster'
  },
  {
    email: 'farmer.pollachi@enviwrap.com',
    role: 'FARMER' as UserRole,
    firstName: 'Vellingiri',
    lastName: 'S.',
    orgId: 'org-kovai-fpo',
    orgName: 'Pollachi Agroforestry Cluster'
  },
  {
    email: 'selvan@enviwrap.com',
    role: 'FARMER' as UserRole,
    firstName: 'Selvan',
    lastName: 'R.',
    orgId: 'org-kovai-fpo',
    orgName: 'Pollachi Agroforestry Cluster'
  }
];

const HANDLE_MAP: Record<string, string> = {
  'admin': 'admin@enviwrap.com',
  'surya': 'admin@enviwrap.com',
  'manager': 'manager@enviwrap.com',
  'programme': 'programme.mgr@enviwrap.com',
  'corporate': 'corporate@buyer.com',
  'buyer': 'corporate@buyer.com',
  'field': 'field@enviwrap.com',
  'officer': 'field@enviwrap.com',
  'partner': 'partner@kovai-fpo.com',
  'fpo': 'partner@kovai-fpo.com',
  'analyst': 'analyst@enviwrap.com',
  'mrv': 'analyst@enviwrap.com',
  'lab': 'lab@tnau.ac.in',
  'soil': 'lab@tnau.ac.in',
  'auditor': 'auditor@bureau-veritas.com',
  'audit': 'auditor@bureau-veritas.com',
  'biomass': 'biomass@enviwrap.com',
  'scales': 'biomass@enviwrap.com',
  'weighbridge': 'biomass@enviwrap.com',
  'farmer': 'farmer@kovai-fpo.com',
  'ramasamy': 'farmer.annur@enviwrap.com',
  'muthusamy': 'farmer.sulur@enviwrap.com',
  'pollachi': 'farmer.pollachi@enviwrap.com'
};

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin, onBackToHome, onNavigateToFarmerSignup }) => {
  const { lang, setLang, isTa } = useAppLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setInfoMessage(null);

    const rawEmail = email.trim().toLowerCase();
    const trimmedEmail = HANDLE_MAP[rawEmail] || rawEmail;
    const cleanPassword = password.trim();

    // 1. Authenticate with backend API
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password: cleanPassword })
      });

      if (res.ok) {
        const authData = await res.json();
        if (authData.token) {
          localStorage.setItem('enviwrap_token', authData.token);
        }
        if (authData.user) {
          onLogin({
            id: authData.user.id,
            email: authData.user.email,
            role: authData.user.role,
            orgId: authData.user.orgId,
            firstName: authData.user.firstName,
            lastName: authData.user.lastName,
            orgName: authData.user.orgName || 'ENVIWRAP Platform Organization'
          });
          return;
        }
      } else {
        const errorData = await res.json().catch(() => ({}));
        if (errorData.error) {
          setError(errorData.error);
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Backend offline fallback check
    }

    // 2. Client-side authentication fallback with valid password verification
    if (cleanPassword !== 'password123' && cleanPassword !== 'admin123') {
      setError('Invalid credentials. Please verify your registered email/mobile number and password.');
      setIsLoading(false);
      return;
    }

    const matchedAccount = AUTHORIZED_ACCOUNTS.find(
      acc => acc.email.toLowerCase() === trimmedEmail.toLowerCase()
    );

    if (matchedAccount) {
      setTimeout(() => {
        onLogin({
          id: `usr-${matchedAccount.role.toLowerCase()}`,
          email: matchedAccount.email,
          role: matchedAccount.role,
          orgId: matchedAccount.orgId,
          firstName: matchedAccount.firstName,
          lastName: matchedAccount.lastName,
          orgName: matchedAccount.orgName
        });
      }, 350);
    } else {
      setError('No registered account found with this email or mobile number. Please verify your credentials or contact your FPO administrator.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between text-slate-900 antialiased selection:bg-emerald-500 selection:text-white relative overflow-x-clip">
      {/* Raised-Visibility ENVIWRAP Logo Watermark Backdrop */}
      <BrandWatermark opacityClass="opacity-[0.12]" />

      {/* Top Minimal Enterprise Bar */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/enviwrap-logo.png"
            alt="ENVIWRAP"
            className="h-10 w-10 rounded-xl object-contain bg-white p-0.5 border border-slate-200/80 shadow-2xs shrink-0"
          />
          <span className="text-lg font-black tracking-tight text-slate-900">ENVIWRAP</span>
          <span className="hidden sm:inline-block h-4 w-px bg-slate-200 mx-0.5" />
          <span className="hidden sm:inline-block text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Enterprise MRV
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 text-xs font-bold shadow-2xs">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all ${
                !isTa ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('ta')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all ${
                isTa ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              தமிழ்
            </button>
          </div>

          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-colors cursor-pointer group"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-emerald-600 transition-transform group-hover:-translate-x-0.5" />
              <span>{isTa ? 'முகப்புப் பக்கம்' : 'Back to Home'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Centered Clean Sign-In Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[440px] space-y-5">
          <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/90 shadow-[0_12px_40px_rgba(15,23,42,0.06)] p-7 sm:p-9 space-y-6">
            <div className="space-y-3 text-center">
              <img
                src="/images/enviwrap-logo.png"
                alt="ENVIWRAP Company Logo"
                className="h-20 w-auto mx-auto object-contain"
              />
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {isTa ? 'ENVIWRAP தளத்தில் உள்நுழைய' : 'Sign in to ENVIWRAP'}
                </h1>
                <p className="text-xs text-slate-500">
                  {isTa
                    ? 'உங்கள் கணக்கு விவரங்களை உள்ளிட்டு பணியிடத்தைத் திறக்கவும்.'
                    : 'Enter your organizational credentials to access your workspace.'}
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{error}</div>
              </div>
            )}

            {infoMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{infoMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {isTa ? 'மின்னஞ்சல் அல்லது கைபேசி எண்' : 'Email or Registered Mobile'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="w-4 h-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder={isTa ? 'பெயர்@நிறுவனம்.com அல்லது கைபேசி' : 'name@organization.com or mobile'}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isTa ? 'கடவுச்சொல் (Password)' : 'Password'}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setInfoMessage(
                        isTa
                          ? 'கடவுச்சொல்லை மீட்டமைக்க உங்கள் FPO அல்லது நிறுவன நிர்வாகியைத் தொடர்பு கொள்ளவும்.'
                          : 'Contact your organization administrator or FPO desk to reset your credentials.'
                      )
                    }
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                  >
                    {isTa ? 'கடவுச்சொல் மறந்ததா?' : 'Forgot password?'}
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="w-4 h-4 text-slate-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={isTa ? 'கடவுச்சொல்லை உள்ளிடவும்' : 'Enter password'}
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span className="font-medium text-slate-600">
                    {isTa ? 'உள்நுழைவில் வைத்திருக்கவும்' : 'Keep me signed in'}
                  </span>
                </label>
                <span className="text-[11px] text-slate-400">TLS 1.3</span>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed group"
              >
                <span>
                  {isLoading
                    ? isTa ? 'சரிபார்க்கிறது...' : 'Verifying...'
                    : isTa ? 'பணியிடத்தில் உள்நுழைய' : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>

            {onNavigateToFarmerSignup && (
              <>
                <div className="relative flex py-1 items-center">
                  <div className="grow border-t border-slate-200" />
                  <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {isTa ? 'புதிய விவசாயியா?' : 'New Producer?'}
                  </span>
                  <div className="grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={onNavigateToFarmerSignup}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>{isTa ? 'புதிய விவசாயி பதிவு & கணக்கு தொடங்க' : 'Enroll Farmer & Create Account'}</span>
                </button>
              </>
            )}
          </div>

          {/* Subtle Out-of-Card Security Footer */}
          <div className="px-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>ISO 14064-2 Multi-Tenant Security</span>
            </div>
            <a
              href="/ENVIWRAP_Enterprise_User_Logins_and_Credentials.pdf"
              download="ENVIWRAP_Enterprise_User_Logins_and_Credentials.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              <span>Credentials Directory (PDF)</span>
            </a>
          </div>
        </div>
      </main>
      <div className="h-4" />
    </div>
  );
};
