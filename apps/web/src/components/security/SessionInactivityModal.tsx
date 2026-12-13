import React, { useState, useEffect, useRef } from 'react';
import { ShieldAlert, LogOut, CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react';

interface SessionInactivityModalProps {
  onLogout: () => void;
  // Timeout in seconds: enterprise default 900s (15 min), demo 45s
  timeoutSeconds?: number;
  // Warning countdown window in seconds before auto-logout
  warningCountdownSeconds?: number;
  userName?: string;
  roleName?: string;
}

export const SessionInactivityModal: React.FC<SessionInactivityModalProps> = ({
  onLogout,
  timeoutSeconds = 900,
  warningCountdownSeconds = 60,
  userName = 'Authorized User',
  roleName = 'Enterprise MRV'
}) => {
  const activeTimeout = timeoutSeconds;
  const activeWarning = warningCountdownSeconds;

  const [isWarningVisible, setIsWarningVisible] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(activeWarning);
  const [lastActivityTime, setLastActivityTime] = useState<number>(Date.now());

  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Reset activity timestamp on user interaction
  const recordUserActivity = () => {
    if (!isWarningVisible) {
      setLastActivityTime(Date.now());
    }
  };

  // Keep session active button handler
  const handleStayLoggedIn = () => {
    setIsWarningVisible(false);
    setLastActivityTime(Date.now());
    setSecondsRemaining(activeWarning);
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  // Track global user interactions
  useEffect(() => {
    const activityEvents = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    const handleEvent = () => recordUserActivity();

    activityEvents.forEach(evt => window.addEventListener(evt, handleEvent, { passive: true }));

    return () => {
      activityEvents.forEach(evt => window.removeEventListener(evt, handleEvent));
    };
  }, [isWarningVisible]);

  // Main idle checking loop
  useEffect(() => {
    idleTimerRef.current = setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - lastActivityTime) / 1000);
      const timeUntilWarning = activeTimeout - activeWarning;

      if (elapsedSeconds >= timeUntilWarning && !isWarningVisible) {
        setIsWarningVisible(true);
        const remaining = Math.max(0, activeTimeout - elapsedSeconds);
        setSecondsRemaining(remaining);
      }
    }, 1000);

    return () => {
      if (idleTimerRef.current) clearInterval(idleTimerRef.current);
    };
  }, [lastActivityTime, activeTimeout, activeWarning, isWarningVisible]);

  // Countdown timer when warning modal is open
  useEffect(() => {
    if (isWarningVisible) {
      countdownIntervalRef.current = setInterval(() => {
        setSecondsRemaining(prev => {
          if (prev <= 1) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            setIsWarningVisible(false);
            onLogout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    }

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [isWarningVisible, onLogout]);

  // Progress percentage for visual countdown bar
  const progressPct = Math.max(0, Math.min(100, (secondsRemaining / activeWarning) * 100));

  if (!isWarningVisible) return null;

  return (
    <>

      {/* Warning Modal Dialog */}
      {isWarningVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-amber-300 text-slate-900 space-y-6 relative overflow-hidden">
            {/* Top Amber Accent Stripe */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 animate-pulse" />

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
                <ShieldAlert className="w-6 h-6 animate-bounce" />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-mono font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 uppercase tracking-wider">
                  Confidential Session Guard
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  Inactivity Timeout Warning
                </h3>
                <p className="text-xs text-slate-500">
                  User: <span className="font-semibold text-slate-800">{userName}</span> ({roleName})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Under ISO/IEC 27001 data governance and India Digital Personal Data Protection (DPDP) Act compliance, active sessions are securely terminated to prevent unauthorized access to farmer cadastral records, GPS parcel boundaries, and soil laboratory data.
            </p>

            {/* Live Countdown Clock & Progress Meter */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-center space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Session Auto-Locks In
              </span>
              <div className="text-4xl font-mono font-black text-amber-600">
                00:{secondsRemaining.toString().padStart(2, '0')}
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-amber-500 to-rose-500 h-full transition-all duration-1000 ease-linear rounded-full"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 font-medium block">
                Press any key or click "Keep Session Active" to resume working
              </span>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={onLogout}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-slate-500" />
                <span>Lock / Sign Out</span>
              </button>

              <button
                onClick={handleStayLoggedIn}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-700/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Keep Active</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
