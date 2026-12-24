import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { registerAdminTokenGetter, setAdminAuthenticatedFlag } from '../utils/adminAuthBridge';

export interface AdminUser {
  email: string;
  username: string;
  role: string;
  displayName: string;
}

interface AdminAuthContextType {
  isAdminAuthenticated: boolean;
  isAuthLoading: boolean;
  isSetupCompleted: boolean;
  requiresEmailVerification: boolean;
  pendingEmail: string | null;
  pendingUsername: string | null;
  adminUser: AdminUser | null;
  authError: string | null;
  checkSetupStatus: () => Promise<void>;
  setupAdminAccount: (payload: {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<{ success: boolean; requiresVerification?: boolean; verificationCode?: string; error?: string }>;
  verifySetupEmail: (payload: {
    email: string;
    verificationCode?: string;
    verificationToken?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ success: boolean; verificationCode?: string; error?: string }>;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; resetCode?: string; resetToken?: string; message?: string; error?: string }>;
  confirmPasswordReset: (
    email: string,
    resetCode: string,
    newPassword: string,
    confirmNewPassword?: string
  ) => Promise<{ success: boolean; message?: string; error?: string }>;
  clearAuthError: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

const LEGACY_TOKEN_KEY = 'roshis_admin_session_token';

async function safeParseJson(res: Response): Promise<Record<string, any> | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as Record<string, any>;
  } catch {
    return null;
  }
}

function describeNonJsonAuthError(res: Response, serviceLabel = 'admin authentication'): string {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (res.status === 404) {
    return `The ${serviceLabel} endpoint was not found on this server (HTTP 404). Please redeploy the latest version and try again.`;
  }
  if (res.status === 403) {
    return `The ${serviceLabel} request was blocked by the server security policy (HTTP 403). Please open the site directly on its official HTTPS link and retry.`;
  }
  if (res.status === 504) {
    return `The ${serviceLabel} server timed out (HTTP 504). Please try again in a moment.`;
  }
  if (res.status >= 500) {
    return `The ${serviceLabel} server returned an error (HTTP ${res.status}). Please redeploy the latest update or check server logs.`;
  }
  if (contentType.includes('text/html') && res.status >= 200 && res.status < 300) {
    return `The ${serviceLabel} API route is not active on this host (received the webpage instead of API JSON). Please redeploy with the backend API enabled.`;
  }
  return `Unexpected response from the ${serviceLabel} service (HTTP ${res.status}). Please try again.`;
}

function clearLegacyBrowserTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
}

export const AdminAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isSetupCompleted, setIsSetupCompleted] = useState<boolean>(true); // default true while checking
  const [requiresEmailVerification, setRequiresEmailVerification] = useState<boolean>(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [pendingUsername, setPendingUsername] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // In-memory bearer fallback for strict iframe contexts; primary persistence is HttpOnly cookie
  const inMemoryTokenRef = useRef<string | null>(null);

  useEffect(() => {
    registerAdminTokenGetter(() => inMemoryTokenRef.current);
  }, []);

  useEffect(() => {
    setAdminAuthenticatedFlag(isAdminAuthenticated);
  }, [isAdminAuthenticated]);

  const buildAuthHeaders = useCallback((includeJsonContentType = true): Record<string, string> => {
    const headers: Record<string, string> = {
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (includeJsonContentType) {
      headers['Content-Type'] = 'application/json';
    }
    if (inMemoryTokenRef.current) {
      headers.Authorization = `Bearer ${inMemoryTokenRef.current}`;
    }
    return headers;
  }, []);

  // Check setup status
  const checkSetupStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/setup-status', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: buildAuthHeaders(false),
      });
      const data = await safeParseJson(res);
      if (res.ok && data) {
        const shouldShowSetup = data.setupCompleted === false && !data.verificationUnavailable;
        setIsSetupCompleted(!shouldShowSetup);
        setRequiresEmailVerification(shouldShowSetup && Boolean(data.requiresVerification));
        if (data.verificationUnavailable && data.message) {
          setAuthError(String(data.message));
        }
        if (data.pendingEmail) setPendingEmail(data.pendingEmail);
        if (data.pendingUsername) setPendingUsername(data.pendingUsername);
      }
    } catch (err) {
      console.warn('Setup status check notice:', err);
    }
  }, []);

  // Verify existing session on application boot using HttpOnly cookie (or in-memory token)
  const verifySession = useCallback(async () => {
    clearLegacyBrowserTokens();
    try {
      // 1. Check if setup is completed first (non-blocking if check briefly fails)
      try {
        const statusRes = await fetch('/api/admin/setup-status', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          headers: buildAuthHeaders(false),
        });
        const statusData = await safeParseJson(statusRes);
        if (statusRes.ok && statusData) {
          const shouldShowSetup = statusData.setupCompleted === false && !statusData.verificationUnavailable;
          setIsSetupCompleted(!shouldShowSetup);
          setRequiresEmailVerification(shouldShowSetup && Boolean(statusData.requiresVerification));
          if (statusData.pendingEmail) setPendingEmail(statusData.pendingEmail);
          if (statusData.pendingUsername) setPendingUsername(statusData.pendingUsername);

          if (statusData.verificationUnavailable && statusData.message) {
            setAuthError(String(statusData.message));
          }

          if (shouldShowSetup) {
            inMemoryTokenRef.current = null;
            setIsAdminAuthenticated(false);
            setAdminUser(null);
            setIsAuthLoading(false);
            return;
          }
        }
      } catch (statusErr) {
        console.warn('Setup status check notice:', statusErr);
      }

      // 2. Verify active HttpOnly cookie or in-memory session with server
      const response = await fetch('/api/admin/session', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: buildAuthHeaders(false),
      });

      const data = await safeParseJson(response);
      if (response.ok && data && data.authenticated && data.user) {
        setIsAdminAuthenticated(true);
        setAdminUser(data.user as AdminUser);
        setIsAuthLoading(false);
        return;
      }

      if (response.status === 401 || response.status === 403) {
        inMemoryTokenRef.current = null;
        setIsAdminAuthenticated(false);
        setAdminUser(null);
      }
    } catch (err) {
      console.warn('Admin session validation notice:', err);
    } finally {
      setIsAuthLoading(false);
    }
  }, [buildAuthHeaders]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  // First-Time Setup
  const setupAdminAccount = async (payload: {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ success: boolean; requiresVerification?: boolean; verificationCode?: string; error?: string }> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      const data = await safeParseJson(res);
      if (!data) {
        const errorMsg = 'Authentication service is temporarily unavailable. Please try again in a moment.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (!res.ok || !data.success) {
        const errorMsg = data.error || 'Failed to initiate admin setup.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      setRequiresEmailVerification(true);
      setPendingEmail(payload.email);
      setPendingUsername(payload.username);

      return {
        success: true,
        requiresVerification: true,
        verificationCode: data.verificationCode,
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Network error during administrator setup.';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // Verify Email during Setup
  const verifySetupEmail = async (payload: {
    email: string;
    verificationCode?: string;
    verificationToken?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/verify-setup-email', {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      const data = await safeParseJson(res);
      if (!data) {
        const errorMsg = 'Authentication service is temporarily unavailable. Please try again.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (!res.ok || !data.success) {
        const errorMsg = data.error || 'Email verification failed.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (data.token) {
        inMemoryTokenRef.current = String(data.token);
      }

      setIsSetupCompleted(true);
      setRequiresEmailVerification(false);
      setPendingEmail(null);
      setPendingUsername(null);
      setIsAdminAuthenticated(true);
      setAdminUser(data.user as AdminUser);
      setAuthError(null);

      return { success: true };
    } catch (err: any) {
      const errorMsg = err?.message || 'Network error during email verification.';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // Resend Verification Email
  const resendVerificationEmail = async (): Promise<{ success: boolean; verificationCode?: string; error?: string }> => {
    try {
      const res = await fetch('/api/admin/resend-verification-email', {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(true),
      });
      const data = await safeParseJson(res);
      if (!data) {
        return { success: false, error: 'Authentication service is temporarily unavailable. Please try again.' };
      }
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to resend verification email.' };
      }
      return { success: true, verificationCode: data.verificationCode };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error resending email.' };
    }
  };

  // Sign In
  const login = async (
    identifier: string,
    password: string,
    rememberMe = false
  ): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    clearLegacyBrowserTokens();
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ identifier, password, rememberMe }),
        signal: controller.signal,
      });

      const data = await safeParseJson(res);
      if (!data) {
        const errorMsg = describeNonJsonAuthError(res, 'admin authentication');
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (!res.ok || !data.success) {
        const errorMsg = data.error || 'Invalid username/email or password.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (data.token) {
        inMemoryTokenRef.current = String(data.token);
      }

      setIsAdminAuthenticated(true);
      setAdminUser(data.user as AdminUser);
      setAuthError(null);
      return { success: true };
    } catch (err: any) {
      const errorMsg =
        err?.name === 'AbortError'
          ? 'Sign-in request timed out. Please check your internet connection and try again.'
          : 'Could not reach the admin authentication server. Please check your internet connection and try again.';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  // Sign Out
  const logout = async (): Promise<void> => {
    const activeHeaders = buildAuthHeaders(true);
    inMemoryTokenRef.current = null;
    clearLegacyBrowserTokens();
    setIsAdminAuthenticated(false);
    setAdminUser(null);
    setAuthError(null);

    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'include',
        headers: activeHeaders,
      });
    } catch (e) {
      console.warn('Logout server notification notice:', e);
    }
  };

  // Request Password Reset Code
  const requestPasswordReset = async (
    email: string
  ): Promise<{ success: boolean; resetCode?: string; resetToken?: string; message?: string; error?: string }> => {
    try {
      const res = await fetch('/api/admin/request-password-reset', {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ email }),
      });

      const data = await safeParseJson(res);
      if (!data) {
        return { success: false, error: describeNonJsonAuthError(res, 'password recovery') };
      }
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to request password recovery code.' };
      }

      return {
        success: true,
        resetCode: data.resetCode,
        resetToken: data.resetToken,
        message: data.message,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error during reset request.' };
    }
  };

  // Confirm Password Reset with Code
  const confirmPasswordReset = async (
    email: string,
    resetCode: string,
    newPassword: string,
    confirmNewPassword?: string
  ): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ email, resetCode, newPassword, confirmNewPassword }),
      });

      const data = await safeParseJson(res);
      if (!data) {
        return { success: false, error: describeNonJsonAuthError(res, 'password recovery') };
      }
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to update administrative password.' };
      }

      inMemoryTokenRef.current = null;
      clearLegacyBrowserTokens();
      setIsAdminAuthenticated(false);
      setAdminUser(null);

      return {
        success: true,
        message: data.message || 'Password updated successfully.',
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error updating password.' };
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        isAdminAuthenticated,
        isAuthLoading,
        isSetupCompleted,
        requiresEmailVerification,
        pendingEmail,
        pendingUsername,
        adminUser,
        authError,
        checkSetupStatus,
        setupAdminAccount,
        verifySetupEmail,
        resendVerificationEmail,
        login,
        logout,
        requestPasswordReset,
        confirmPasswordReset,
        clearAuthError,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = (): AdminAuthContextType => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};
