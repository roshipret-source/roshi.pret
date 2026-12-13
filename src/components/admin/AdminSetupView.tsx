import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  MailCheck,
  Sparkles,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useStore } from '../../context/StoreContext';

export const AdminSetupView: React.FC = () => {
  const {
    setupAdminAccount,
    verifySetupEmail,
    resendVerificationEmail,
    requiresEmailVerification,
    pendingEmail,
  } = useAdminAuth();

  const { navigate, showToast } = useStore();

  // Setup Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Verification Step State
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verificationSuccess, setVerificationSuccess] = useState<string | null>(null);
  const [codeHint, setCodeHint] = useState<string | null>(null);

  const calculatePasswordStrength = (pass: string): { label: string; color: string; width: string } => {
    if (!pass) return { label: 'Empty', color: 'bg-stone-700', width: 'w-0' };
    if (pass.length < 6) return { label: 'Too short', color: 'bg-red-500', width: 'w-1/4' };
    const hasLetters = /[a-zA-Z]/.test(pass);
    const hasNumbers = /[0-9]/.test(pass);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pass);

    if (pass.length >= 8 && hasLetters && hasNumbers && hasSpecial) {
      return { label: 'Strong Security', color: 'bg-emerald-500', width: 'w-full' };
    }
    if (pass.length >= 6 && hasLetters && (hasNumbers || hasSpecial)) {
      return { label: 'Good', color: 'bg-[#C9AA72]', width: 'w-2/3' };
    }
    return { label: 'Fair (Min 6 chars)', color: 'bg-amber-500', width: 'w-1/3' };
  };

  const strength = calculatePasswordStrength(password);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    if (!cleanUsername) {
      setErrorMessage('Please enter your chosen administrator username.');
      return;
    }
    if (cleanUsername.length < 3) {
      setErrorMessage('Username must be at least 3 characters.');
      return;
    }
    if (!cleanEmail) {
      setErrorMessage('Please enter your administrator recovery email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please choose your administrator password.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter them.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await setupAdminAccount({
        username: cleanUsername,
        email: cleanEmail,
        password,
        confirmPassword,
      });

      if (res.success) {
        if (res.verificationCode) {
          setCodeHint(res.verificationCode);
          setVerificationCode(res.verificationCode);
        }
        showToast('Verification code dispatched to your email.', 'info');
      } else {
        setErrorMessage(res.error || 'Failed to initialize administrator setup.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected setup error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationError(null);
    setVerificationSuccess(null);

    if (!verificationCode.trim()) {
      setVerificationError('Please enter the 6-digit verification code.');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await verifySetupEmail({
        email: pendingEmail || email.trim(),
        verificationCode: verificationCode.trim(),
      });

      if (res.success) {
        setVerificationSuccess('Email successfully verified! Administrative account activated.');
        showToast('Administrator account activated. Welcome to Store Control Center!', 'success');
      } else {
        setVerificationError(res.error || 'Invalid verification code.');
      }
    } catch (err: any) {
      setVerificationError(err.message || 'Verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    setVerificationError(null);
    const res = await resendVerificationEmail();
    if (res.success) {
      if (res.verificationCode) {
        setCodeHint(res.verificationCode);
        setVerificationCode(res.verificationCode);
      }
      showToast('A fresh verification code has been dispatched.', 'info');
    } else {
      setVerificationError(res.error || 'Could not resend verification email.');
    }
  };

  return (
    <div className="min-h-screen bg-[#141011] text-stone-100 flex flex-col justify-between selection:bg-[#B91C1C] selection:text-white relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none opacity-30">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#C9AA72]/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-96 h-96 bg-[#B91C1C]/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-red-950/30 rounded-full blur-3xl" />
      </div>

      {/* Top Header */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between border-b border-white/5">
        <button
          onClick={() => navigate('home')}
          className="flex items-center gap-2 text-xs uppercase tracking-wider text-stone-400 hover:text-white transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 text-[#B91C1C] group-hover:-translate-x-0.5 transition-transform" />
          <span>Return to Storefront</span>
        </button>

        <div className="flex items-center gap-2 text-stone-400 text-xs">
          <ShieldAlert className="w-4 h-4 text-[#C9AA72]" />
          <span className="font-mono text-[11px] text-[#C9AA72] uppercase font-semibold">
            One-Time Initial Setup Protocol
          </span>
        </div>
      </header>

      {/* Main Content Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-lg bg-[#1B1617]/95 border border-[#3A2D2B] rounded-2xl p-6 sm:p-9 shadow-2xl backdrop-blur-xl text-left">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-[#2A1F20] to-[#171213] border border-[#C9AA72]/40 shadow-inner mb-3">
              <ShieldCheck className="w-8 h-8 text-[#C9AA72]" />
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-wide text-white">
              ROSHI'S ATELIER
            </h1>
            <p className="text-xs uppercase tracking-[0.25em] text-[#C9AA72] font-semibold mt-1">
              First-Time Administrator Setup
            </p>
            <p className="text-xs text-stone-400 mt-2 leading-relaxed">
              Create your own personal administrator username, recovery email, and password. No default credentials exist.
            </p>
          </div>

          {/* Setup Notice Banner */}
          <div className="mb-6 p-3.5 bg-[#251B1C] border border-[#C9AA72]/30 rounded-xl text-xs text-[#E5D2AF] flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#C9AA72] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-white">Strict Single-Administrator Lockdown:</strong> Once this account is verified, registration will be permanently closed. Future access will only be permitted via the Login screen.
            </p>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-5 p-3.5 bg-red-950/80 border border-red-700/60 rounded-xl flex items-start gap-3 text-red-200 text-xs">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {/* STEP 1: ACCOUNT DETAILS CREATION */}
          {!requiresEmailVerification ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              {/* Chosen Username */}
              <div>
                <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1.5">
                  Create Admin Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. RoshiOwner, AdminRoshi"
                    className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] focus:ring-1 focus:ring-[#C9AA72] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-stone-500 outline-none"
                  />
                </div>
                <p className="text-[11px] text-stone-500 mt-1">Min 3 characters. You will use this to sign in.</p>
              </div>

              {/* Chosen Email Address */}
              <div>
                <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1.5">
                  Admin Recovery Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. herbal.essence01@gmail.com"
                    className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] focus:ring-1 focus:ring-[#C9AA72] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-stone-500 outline-none"
                  />
                </div>
                <p className="text-[11px] text-stone-500 mt-1">
                  A verification code will be sent to confirm you own this address.
                </p>
              </div>

              {/* Chosen Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider">
                    Create Admin Password
                  </label>
                  <span className="text-[11px] text-stone-400">{strength.label}</span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] focus:ring-1 focus:ring-[#C9AA72] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-stone-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {/* Strength meter bar */}
                <div className="w-full h-1 bg-stone-800 rounded-full mt-1.5 overflow-hidden">
                  <div className={`h-full ${strength.color} ${strength.width} transition-all duration-300`} />
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1.5">
                  Confirm Admin Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your chosen password"
                    className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] focus:ring-1 focus:ring-[#C9AA72] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-stone-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-200 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="text-[11px] text-red-400 mt-1">Passwords do not match.</p>
                )}
                {confirmPassword && password === confirmPassword && (
                  <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Passwords match perfectly.
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-[#B91C1C] via-[#991515] to-[#7f1d1d] hover:from-[#d32222] hover:to-[#991515] text-white font-semibold text-xs sm:text-sm uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-950/40 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-5"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Creating Administrator Account...</span>
                  </>
                ) : (
                  <>
                    <span>Save and Create Admin Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* STEP 2: EMAIL OWNERSHIP VERIFICATION */
            <div className="space-y-4">
              <div className="p-4 bg-[#231A18] border border-[#C9AA72]/40 rounded-xl text-left">
                <div className="flex items-center gap-2 text-sm font-semibold text-white mb-1">
                  <MailCheck className="w-4 h-4 text-emerald-400" />
                  <span>Verify Email Ownership</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  A verification email has been dispatched to:
                  <br />
                  <span className="font-mono text-[#C9AA72] font-bold text-xs">{pendingEmail || email}</span>
                </p>
              </div>

              {/* Auto-fill Helper for Testing */}
              {codeHint && (
                <div className="p-3 bg-[#1F1718] border border-[#C9AA72]/30 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-stone-400">Verification Code: </span>
                    <span className="font-mono text-[#C9AA72] font-bold text-sm tracking-widest">{codeHint}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVerificationCode(codeHint)}
                    className="px-2.5 py-1 bg-[#C9AA72] text-black font-semibold text-[11px] rounded-lg hover:bg-white transition-colors cursor-pointer"
                  >
                    Apply Code
                  </button>
                </div>
              )}

              {/* Status Alert */}
              {verificationError && (
                <div className="p-3 bg-red-950/80 border border-red-700/60 rounded-xl text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{verificationError}</span>
                </div>
              )}

              {verificationSuccess && (
                <div className="p-3 bg-emerald-950/80 border border-emerald-700/60 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{verificationSuccess}</span>
                </div>
              )}

              <form onSubmit={handleVerifySubmit} className="space-y-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1.5">
                    Enter 6-Digit Verification Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="e.g. 123456"
                    className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] rounded-xl px-4 py-3 font-mono text-center tracking-widest text-xl text-white placeholder-stone-600 outline-none"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span>Didn't receive the code?</span>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="text-[#C9AA72] hover:text-white font-medium cursor-pointer"
                  >
                    Resend Code
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-700 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold text-xs sm:text-sm uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isVerifying ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying & Finalizing...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify Email & Complete Setup</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 max-w-7xl w-full mx-auto px-4 py-4 text-center text-xs text-stone-500 border-t border-white/5">
        <p>© {new Date().getFullYear()} ROSHI'S ATELIER. Confidential & Secure Administrative Gateway.</p>
      </footer>
    </div>
  );
};
