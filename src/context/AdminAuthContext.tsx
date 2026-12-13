import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';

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

const TOKEN_KEY = 'roshis_admin_session_token';

export const AdminAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isSetupCompleted, setIsSetupCompleted] = useState<boolean>(true); // default true while checking
  const [requiresEmailVerification, setRequiresEmailVerification] = useState<boolean>(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [pendingUsername, setPendingUsername] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Retrieve token from storage
  const getStoredToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  };

  // Clear stored tokens
  const clearStoredToken = () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  };

  // Check setup status
  const checkSetupStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/setup-status');
      if (res.ok) {
        const data = await res.json();
        setIsSetupCompleted(Boolean(data.setupCompleted));
        setRequiresEmailVerification(Boolean(data.requiresVerification));
        if (data.pendingEmail) setPendingEmail(data.pendingEmail);
        if (data.pendingUsername) setPendingUsername(data.pendingUsername);
      }
    } catch (err) {
      console.warn('Setup status check error:', err);
    }
  }, []);

  // Verify existing session on application boot
  const verifySession = useCallback(async () => {
    try {
      // 1. Check if setup is completed first
      const statusRes = await fetch('/api/admin/setup-status');
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setIsSetupCompleted(Boolean(statusData.setupCompleted));
        setRequiresEmailVerification(Boolean(statusData.requiresVerification));
        if (statusData.pendingEmail) setPendingEmail(statusData.pendingEmail);
        if (statusData.pendingUsername) setPendingUsername(statusData.pendingUsername);

        if (!statusData.setupCompleted) {
          setIsAdminAuthenticated(false);
          setAdminUser(null);
          setIsAuthLoading(false);
          return;
        }
      }

      // 2. Check token if setup is completed
      const token = getStoredToken();
      if (!token) {
        setIsAdminAuthenticated(false);
        setAdminUser(null);
        setIsAuthLoading(false);
        return;
      }

      const response = await fetch('/api/admin/session', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.authenticated && data.user) {
          setIsAdminAuthenticated(true);
          setAdminUser(data.user);
          setIsAuthLoading(false);
          return;
        }
      }

      // If invalid or expired
      clearStoredToken();
      setIsAdminAuthenticated(false);
      setAdminUser(null);
    } catch (err) {
      console.warn('Admin session validation network notice:', err);
      setIsAdminAuthenticated(false);
      setAdminUser(null);
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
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
      const errorMsg = err.message || 'Network error during administrator setup.';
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const errorMsg = data.error || 'Email verification failed.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      // Store initial session token
      if (data.token) {
        localStorage.setItem(TOKEN_KEY, data.token);
        sessionStorage.setItem(TOKEN_KEY, data.token);
      }

      setIsSetupCompleted(true);
      setRequiresEmailVerification(false);
      setPendingEmail(null);
      setPendingUsername(null);
      setIsAdminAuthenticated(true);
      setAdminUser(data.user);
      setAuthError(null);

      return { success: true };
    } catch (err: any) {
      const errorMsg = err.message || 'Network error during email verification.';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // Resend Verification Email
  const resendVerificationEmail = async (): Promise<{ success: boolean; verificationCode?: string; error?: string }> => {
    try {
      const res = await fetch('/api/admin/resend-verification-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to resend verification email.' };
      }
      return { success: true, verificationCode: data.verificationCode };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error resending email.' };
    }
  };

  // Sign In
  const login = async (
    identifier: string,
    password: string,
    rememberMe = false
  ): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const errorMsg = data.error || 'Invalid username/email or password.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const token = data.token;
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.setItem(TOKEN_KEY, token);

      setIsAdminAuthenticated(true);
      setAdminUser(data.user);
      setAuthError(null);
      return { success: true };
    } catch (err: any) {
      const errorMsg = err.message || 'Network error while attempting to sign in.';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // Sign Out
  const logout = async (): Promise<void> => {
    const token = getStoredToken();
    clearStoredToken();
    setIsAdminAuthenticated(false);
    setAdminUser(null);
    setAuthError(null);

    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      } catch (e) {
        console.warn('Logout server notification notice:', e);
      }
    }
  };

  // Request Password Reset Code
  const requestPasswordReset = async (
    email: string
  ): Promise<{ success: boolean; resetCode?: string; resetToken?: string; message?: string; error?: string }> => {
    try {
      const res = await fetch('/api/admin/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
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
      return { success: false, error: err.message || 'Network error during reset request.' };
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, resetCode, newPassword, confirmNewPassword }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to update administrative password.' };
      }

      // Invalidate existing credentials & storage on reset
      clearStoredToken();
      setIsAdminAuthenticated(false);
      setAdminUser(null);

      return {
        success: true,
        message: data.message || 'Password updated successfully.',
      };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error updating password.' };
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
