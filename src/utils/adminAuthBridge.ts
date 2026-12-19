/**
 * In-memory bridge sharing the current Admin session auth header provider and
 * authentication status between AdminAuthContext and API helpers without
 * storing any session token in localStorage or sessionStorage.
 */

type TokenGetter = () => string | null;

let tokenGetter: TokenGetter = () => null;
let adminAuthenticatedFlag = false;

export function registerAdminTokenGetter(getter: TokenGetter): void {
  tokenGetter = getter;
}

export function setAdminAuthenticatedFlag(authenticated: boolean): void {
  adminAuthenticatedFlag = authenticated;
}

export function isAdminSessionActive(): boolean {
  return adminAuthenticatedFlag;
}

export function getAdminRequestHeaders(includeJsonContentType = true): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }
  const token = tokenGetter();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function notifyStorefrontSync(scope: 'products' | 'store-state' | 'all' = 'all'): void {
  if (typeof window === 'undefined') return;
  const payload = { scope, at: Date.now() };
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('roshis_store_sync');
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore unsupported environments
  }
  try {
    window.dispatchEvent(new CustomEvent('roshis:store-sync', { detail: payload }));
  } catch {
    // Ignore dispatch errors
  }
  try {
    localStorage.setItem('roshis_sync_tick', JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}
