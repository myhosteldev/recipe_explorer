import type { CartItem, OrderRecord, UserProfileData, WeeklyMealPlan } from '../types';

// Session Bearer token is kept strictly in JS memory (never localStorage/sessionStorage).
let sessionToken: string | null = null;

export function clearSessionToken(): void {
  sessionToken = null;
}

export function hasSessionToken(): boolean {
  return sessionToken !== null;
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }
  return headers;
}

export interface KitchenPayload {
  ownedPantryIds: string[];
  mealPlan: WeeklyMealPlan;
  cart: CartItem[];
}

export interface AccountStateResponse {
  profile: UserProfileData;
  kitchen: KitchenPayload | null;
  orders: OrderRecord[];
}

export async function registerAccount(params: {
  userId: string;
  password: string;
  displayName: string;
}): Promise<UserProfileData> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Could not create account.');
  }
  sessionToken = String(data.token || '');
  return data.profile as UserProfileData;
}

export async function loginAccount(params: {
  userId: string;
  password: string;
}): Promise<UserProfileData> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Invalid User ID or password.');
  }
  sessionToken = String(data.token || '');
  return data.profile as UserProfileData;
}

export async function logoutAccount(): Promise<void> {
  if (sessionToken) {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: authHeaders(),
      });
    } catch {
      // ignore network error on logout
    }
  }
  sessionToken = null;
}

export async function fetchAccountState(): Promise<AccountStateResponse> {
  const res = await fetch('/api/account/state', {
    method: 'GET',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Failed to load account data.');
  }
  return data as AccountStateResponse;
}

export async function updateAccountProfile(
  updates: Partial<Omit<UserProfileData, 'userId'>>
): Promise<UserProfileData> {
  const res = await fetch('/api/account/profile', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(updates),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Failed to save profile.');
  }
  return data.profile as UserProfileData;
}

export async function syncKitchenState(payload: KitchenPayload): Promise<void> {
  if (!sessionToken) return;
  const res = await fetch('/api/account/kitchen', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Failed to sync kitchen data.');
  }
}

export async function saveAccountOrder(order: OrderRecord): Promise<void> {
  if (!sessionToken) return;
  const res = await fetch('/api/account/orders', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(order),
  });
  if (!res.ok) {
    throw new Error('Failed to save order.');
  }
}
