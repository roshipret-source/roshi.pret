import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from '../common/BrandLogo';

interface AdminLoginViewProps {
  onLoginSuccess?: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onLoginSuccess }) => {
  const { login, requestPasswordReset, confirmPasswordReset, authError, clearAuthError } = useAdminAuth();
  const { navigate, showToast } = useStore();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Password Reset Modal State
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isResetSubmitting, setIsResetSubmitting] = useState(false);
  const [resetStatus, setResetStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [generatedCodeHint, setGeneratedCodeHint] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    if (!identifier.trim()) {
      setLocalError('Please enter your administrator username or email address.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your administrator password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login(identifier.trim(), password, rememberMe);
      if (res.success) {
        showToast('Administrative access granted. Welcome to Store Control Center.', 'success');
        if (onLoginSuccess) {
          onLoginSuccess();
        }
      } else {
        setLocalError(res.error || 'Access denied. Please check your credentials.');
      }
    } catch (err: any) {
      setLocalError(err.message || 'An unexpected connection error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenResetModal = () => {
    setIsResetOpen(true);
    setResetStep(1);
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setResetStatus(null);
    setGeneratedCodeHint(null);
  };

  const handleCloseResetModal = () => {
    setIsResetOpen(false);
    setResetStatus(null);
  };

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetStatus({ type: 'error', message: 'Please enter your registered administrative email.' });
      return;
    }

    setIsResetSubmitting(true);
    setResetStatus(null);

    const res = await requestPasswordReset(resetEmail.trim());
    setIsResetSubmitting(false);

    if (res.success) {
      setResetStep(2);
      if (res.resetCode) {
        setGeneratedCodeHint(res.resetCode);
        setResetCode(res.resetCode); // Auto-fill for convenience
      }
      setResetStatus({
        type: 'success',
        message: 'Security verification code generated and dispatched.',
      });
    } else {
      setResetStatus({
        type: 'error',
        message: res.error || 'Could not verify the administrative email address.',
      });
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatus(null);

    if (!resetCode.trim()) {
      setResetStatus({ type: 'error', message: 'Please enter the 6-digit verification code.' });
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setResetStatus({ type: 'error', message: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setResetStatus({ type: 'error', message: 'Passwords do not match. Please re-enter.' });
      return;
    }

    setIsResetSubmitting(true);
    const res = await confirmPasswordReset(resetEmail.trim(), resetCode.trim(), newPassword, confirmNewPassword);
    setIsResetSubmitting(false);

    if (res.success) {
      setResetStatus({
        type: 'success',
        message: 'Password successfully updated! You can now log in with your new password.',
      });
      // Pre-fill login identifier
      setIdentifier(resetEmail.trim());
      setPassword(newPassword);
      setLocalError(null);
      clearAuthError();
      setTimeout(() => {
        handleCloseResetModal();
        showToast('Password updated. Please click Sign In to continue.', 'success');
      }, 2000);
    } else {
      setResetStatus({
        type: 'error',
        message: res.error || 'Failed to update administrative password.',
      });
    }
  };

  const errorMessage = localError || authError;

  return (
    <div className="min-h-screen bg-[#141011] text-stone-100 flex flex-col justify-between selection:bg-[#B91C1C] selection:text-white relative overflow-hidden">
      {/* Subtle Background Luxe Ambience */}
      <div className="absolute inset-0 pointer-events-none opacity-30">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#B91C1C]/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-96 h-96 bg-[#C9AA72]/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-red-950/30 rounded-full blur-3xl" />
      </div>

      {/* Top Bar with Return to Storefront */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between border-b border-white/5">
        <button
          onClick={() => navigate('home')}
          className="flex items-center gap-2 text-xs uppercase tracking-wider text-stone-400 hover:text-white transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 text-[#B91C1C] group-hover:-translate-x-0.5 transition-transform" />
          <span>Return to Storefront</span>
        </button>

        <div className="flex items-center gap-2 text-stone-400 text-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline font-mono text-[11px] text-stone-300">
            Firebase 256-Bit TLS Encryption
          </span>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-md bg-[#1B1617]/95 border border-[#3A2D2B] rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          {/* Atelier Brand Emblem */}
          <div className="text-center mb-7">
            <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-[#2A1F20] to-[#171213] border border-[#C9AA72]/30 shadow-inner mb-4">
              <ShieldCheck className="w-8 h-8 text-[#C9AA72]" />
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-wide text-white">
              ROSHI'S ATELIER
            </h1>
            <p className="text-xs uppercase tracking-[0.25em] text-[#C9AA72] font-semibold mt-1">
              Store Control Center Gateway
            </p>
            <p className="text-xs text-stone-400 mt-2">
              Authentication is required to access the Administrative Panel.
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-5 p-3.5 bg-red-950/80 border border-red-700/60 rounded-xl flex items-start gap-3 text-red-200 text-xs animate-shake">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <p className="font-semibold text-red-100">Access Denied</p>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username / Email */}
            <div>
              <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1.5">
                Admin Username or Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (localError) setLocalError(null);
                    if (authError) clearAuthError();
                  }}
                  placeholder="Enter admin username or email"
                  className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] focus:ring-1 focus:ring-[#C9AA72] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-stone-500 transition-all outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider">
                  Admin Password
                </label>
                <button
                  type="button"
                  onClick={handleOpenResetModal}
                  className="text-xs text-[#C9AA72] hover:text-[#e4c995] transition-colors cursor-pointer flex items-center gap-1"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Forgot Password?</span>
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (localError) setLocalError(null);
                    if (authError) clearAuthError();
                  }}
                  placeholder="Enter administrator password"
                  className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] focus:ring-1 focus:ring-[#C9AA72] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-stone-500 transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-200 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-stone-400 hover:text-stone-300 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-700 bg-stone-900 text-[#B91C1C] focus:ring-[#B91C1C] cursor-pointer"
                />
                <span>Keep terminal authenticated (7 days)</span>
              </label>
            </div>

            {/* Sign In Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-gradient-to-r from-[#B91C1C] to-[#881313] hover:from-[#d32222] hover:to-[#991515] text-white font-semibold text-xs sm:text-sm uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-950/40 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Admin Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="relative z-10 max-w-7xl w-full mx-auto px-4 py-4 text-center text-xs text-stone-500 border-t border-white/5">
        <p>© {new Date().getFullYear()} ROSHI'S ATELIER. Confidential & Proprietary Administrative Gateway.</p>
      </footer>

      {/* =========================================================================
          PASSWORD RESET MODAL
      ========================================================================= */}
      {isResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[#1B1617] border border-[#4A3A38] rounded-2xl p-6 sm:p-7 shadow-2xl relative text-left">
            <button
              onClick={handleCloseResetModal}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 rounded-xl bg-[#2A1F20] border border-[#C9AA72]/30 text-[#C9AA72]">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-white">Reset Admin Password</h3>
                <p className="text-xs text-stone-400">Secure Recovery for Registered Administrators</p>
              </div>
            </div>

            {/* Status Alert */}
            {resetStatus && (
              <div
                className={`mb-4 p-3 rounded-xl flex items-start gap-2.5 text-xs ${
                  resetStatus.type === 'success'
                    ? 'bg-emerald-950/80 border border-emerald-700/60 text-emerald-200'
                    : 'bg-red-950/80 border border-red-700/60 text-red-200'
                }`}
              >
                {resetStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 leading-relaxed">{resetStatus.message}</div>
              </div>
            )}

            {/* Step 1: Enter Administrative Email */}
            {resetStep === 1 && (
              <form onSubmit={handleRequestCode} className="space-y-4">
                <p className="text-xs text-stone-300 leading-relaxed">
                  Enter your registered administrative email. A secure 6-digit verification code will be generated to authenticate your identity.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1.5">
                    Registered Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="Enter your registered recovery email"
                      className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] focus:ring-1 focus:ring-[#C9AA72] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-stone-500 outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCloseResetModal}
                    className="flex-1 py-2.5 px-4 bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isResetSubmitting}
                    className="flex-1 py-2.5 px-4 bg-[#B91C1C] hover:bg-[#881313] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isResetSubmitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Request Code</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Step 2: Verification Code & New Password */}
            {resetStep === 2 && (
              <form onSubmit={handleConfirmReset} className="space-y-3.5">
                {generatedCodeHint && (
                  <div className="p-3 bg-[#241A14] border border-[#C9AA72]/40 rounded-xl text-xs text-[#E3D1AE] flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-white">Generated Reset Code:</p>
                      <p className="font-mono text-base font-bold text-[#C9AA72] tracking-widest">{generatedCodeHint}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResetCode(generatedCodeHint)}
                      className="px-2.5 py-1 bg-[#C9AA72] text-black font-semibold text-[11px] rounded-lg hover:bg-white transition-colors cursor-pointer"
                    >
                      Apply Code
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1">
                    6-Digit Security Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] rounded-xl px-4 py-2 font-mono text-center tracking-widest text-lg text-white placeholder-stone-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1">
                    New Administrator Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] rounded-xl px-4 py-2 text-sm text-white placeholder-stone-600 outline-none pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-200 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full bg-[#110D0E] border border-stone-700 focus:border-[#C9AA72] rounded-xl px-4 py-2 text-sm text-white placeholder-stone-600 outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setResetStep(1)}
                    className="py-2.5 px-3 bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isResetSubmitting}
                    className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#B91C1C] to-[#881313] hover:from-[#d32222] hover:to-[#991515] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isResetSubmitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Update Password & Save</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
