import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore/lite';
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from '../firebase';
import type {
  CartItem,
  DayOfWeek,
  MealSlot,
  OrderRecord,
  PaymentMethodType,
  UserProfileData,
  WeeklyMealPlan,
} from '../types';

const inFlightProfileLoads = new Map<string, Promise<UserProfileData>>();

async function withOfflineRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isFirestoreOfflineError(error) || attempt === maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 600 : 1500));
    }
  }
  throw lastError;
}

const SYNTHETIC_EMAIL_DOMAIN = 'kitchen.recipeexplorer.app';
const USER_ID_PATTERN = /^[a-z0-9._-]{3,32}$/;

const ALLOWED_DAYS: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const ALLOWED_SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
const ALLOWED_PAYMENT_METHODS: PaymentMethodType[] = ['upi', 'card', 'netbanking', 'cod'];

export function normalizeUserId(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUserIdFormat(raw: string): boolean {
  return USER_ID_PATTERN.test(normalizeUserId(raw));
}

export function userIdToAuthEmail(userId: string): string {
  const normalized = normalizeUserId(userId);
  if (normalized.includes('@')) {
    return normalized;
  }
  return `${normalized}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

export function extractUsernameFromEmail(email: string | null | undefined): string | undefined {
  if (!email) return undefined;
  const lower = email.trim().toLowerCase();
  const suffix = `@${SYNTHETIC_EMAIL_DOMAIN}`;
  if (lower.endsWith(suffix)) {
    const candidate = lower.slice(0, -suffix.length);
    return USER_ID_PATTERN.test(candidate) ? candidate : undefined;
  }
  return undefined;
}

function sanitizeId(raw: string, maxLen: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen);
  return cleaned || `id_${Date.now()}`;
}

function clampString(val: string | null | undefined, maxLen: number, fallback = ''): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeCartItems(cart: CartItem[]): Record<string, unknown>[] {
  return cart.slice(0, 50).map((item) => {
    const clean: Record<string, unknown> = {
      key: clampString(item.key, 120, 'item'),
      kind: item.kind === 'meal-kit' ? 'meal-kit' : 'ingredient',
      id: clampString(item.id, 80, 'item'),
      name: clampString(item.name, 120, 'Item'),
      subtitle: clampString(item.subtitle, 160, ''),
      unitPrice: Math.max(0, Number(item.unitPrice) || 0),
      quantity: Math.max(1, Math.min(99, Math.round(Number(item.quantity) || 1))),
    };
    if (typeof item.servings === 'number') {
      clean.servings = Math.max(1, Math.min(24, Math.round(item.servings)));
    }
    if (item.region) clean.region = item.region;
    if (item.category) clean.category = item.category;
    if (item.aisle) clean.aisle = item.aisle;
    return clean;
  });
}

function sanitizeMealPlan(mealPlan: WeeklyMealPlan): WeeklyMealPlan {
  const out: WeeklyMealPlan = {
    Monday: {},
    Tuesday: {},
    Wednesday: {},
    Thursday: {},
    Friday: {},
    Saturday: {},
    Sunday: {},
  };
  for (const day of ALLOWED_DAYS) {
    const dayObj = mealPlan?.[day];
    if (!dayObj || typeof dayObj !== 'object') continue;
    for (const slot of ALLOWED_SLOTS) {
      const entry = dayObj[slot];
      if (entry && typeof entry.recipeId === 'string' && entry.recipeId.trim()) {
        out[day][slot] = {
          recipeId: clampString(entry.recipeId, 80),
          servings: Math.max(1, Math.min(24, Math.round(Number(entry.servings) || 4))),
        };
      }
    }
  }
  return out;
}

function sanitizePantryIds(ids: string[]): string[] {
  const unique = Array.from(
    new Set(ids.filter((id) => typeof id === 'string' && id.trim().length > 0))
  );
  return unique.slice(0, 100).map((id) => id.trim().slice(0, 64));
}

export async function signInWithUserId(userId: string, password: string): Promise<User> {
  const normalized = normalizeUserId(userId);
  const authEmail = userIdToAuthEmail(normalized);
  const result = await signInWithEmailAndPassword(auth, authEmail, password);
  return result.user;
}

export async function registerWithUserId(
  userId: string,
  password: string,
  displayName?: string
): Promise<User> {
  const normalized = normalizeUserId(userId);
  if (!USER_ID_PATTERN.test(normalized)) {
    const err = new Error('Invalid User ID format.') as Error & { code?: string };
    err.code = 'app/invalid-user-id';
    throw err;
  }

  const authEmail = userIdToAuthEmail(normalized);
  const cleanName = clampString(displayName, 100, normalized);

  const result = await createUserWithEmailAndPassword(auth, authEmail, password);
  try {
    await updateProfile(result.user, { displayName: cleanName });
  } catch {
    // Non-fatal: Firestore profile stores displayName authoritatively
  }

  // Kick off deduplicated profile creation so onAuthStateChanged shares the same promise
  try {
    await ensureAndLoadUserProfile(result.user, normalized, cleanName);
  } catch (err) {
    // If Cloud Firestore is temporarily unreachable right after registration,
    // allow Auth sign-up to finish; App.tsx handles offline fallback & automatic retry.
    if (!isFirestoreOfflineError(err)) {
      throw err;
    }
  }
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function buildFallbackUserProfile(
  user: User,
  preferredUsername?: string,
  preferredDisplayName?: string
): UserProfileData {
  const username =
    (preferredUsername && USER_ID_PATTERN.test(normalizeUserId(preferredUsername))
      ? normalizeUserId(preferredUsername)
      : undefined) || extractUsernameFromEmail(user.email);
  return {
    userId: user.uid,
    username,
    displayName: clampString(
      preferredDisplayName || user.displayName || username || user.email?.split('@')[0],
      100,
      'Telugu Chef'
    ),
    email: clampString(user.email, 200, `${user.uid}@${SYNTHETIC_EMAIL_DOMAIN}`),
    photoURL: user.photoURL || undefined,
    defaultServings: 4,
    defaultPhone: '',
    defaultAddress: '',
    defaultCity: 'Hyderabad',
    defaultPincode: '',
  };
}

export async function ensureAndLoadUserProfile(
  user: User,
  preferredUsername?: string,
  preferredDisplayName?: string
): Promise<UserProfileData> {
  const existingPromise = inFlightProfileLoads.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const loadTask = (async () => {
    const path = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);
    const derivedUsername =
      (preferredUsername && USER_ID_PATTERN.test(normalizeUserId(preferredUsername))
        ? normalizeUserId(preferredUsername)
        : undefined) || extractUsernameFromEmail(user.email);

    try {
      const snap = await withOfflineRetry(() => getDoc(ref));
      if (snap.exists()) {
        const data = snap.data();
        const username =
          typeof data.username === 'string' && USER_ID_PATTERN.test(data.username)
            ? data.username
            : derivedUsername;
        return {
          userId: user.uid,
          username,
          displayName:
            typeof data.displayName === 'string'
              ? data.displayName
              : preferredDisplayName || user.displayName || username || 'Telugu Chef',
          email: typeof data.email === 'string' ? data.email : user.email || '',
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : user.photoURL || undefined,
          defaultServings:
            typeof data.defaultServings === 'number'
              ? Math.max(1, Math.min(24, Math.round(data.defaultServings)))
              : 4,
          preferredVoiceId:
            typeof data.preferredVoiceId === 'string' ? data.preferredVoiceId : undefined,
          defaultPhone: typeof data.defaultPhone === 'string' ? data.defaultPhone : '',
          defaultAddress: typeof data.defaultAddress === 'string' ? data.defaultAddress : '',
          defaultCity: typeof data.defaultCity === 'string' ? data.defaultCity : 'Hyderabad',
          defaultPincode: typeof data.defaultPincode === 'string' ? data.defaultPincode : '',
        };
      }

      const displayName = clampString(
        preferredDisplayName || user.displayName || derivedUsername || user.email?.split('@')[0],
        100,
        'Telugu Chef'
      );
      const email = clampString(user.email, 200, `${user.uid}@${SYNTHETIC_EMAIL_DOMAIN}`);
      const newProfileDoc: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        defaultServings: 4,
        defaultCity: 'Hyderabad',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (derivedUsername) {
        newProfileDoc.username = derivedUsername;
      }
      if (user.photoURL && user.photoURL.length <= 500) {
        newProfileDoc.photoURL = user.photoURL;
      }

      await withOfflineRetry(() => setDoc(ref, newProfileDoc));

      return {
        userId: user.uid,
        username: derivedUsername,
        displayName,
        email,
        photoURL: user.photoURL || undefined,
        defaultServings: 4,
        defaultPhone: '',
        defaultAddress: '',
        defaultCity: 'Hyderabad',
        defaultPincode: '',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  })();

  inFlightProfileLoads.set(user.uid, loadTask);
  try {
    return await loadTask;
  } finally {
    inFlightProfileLoads.delete(user.uid);
  }
}

export async function updateUserProfileInFirestore(
  uid: string,
  updates: Partial<Omit<UserProfileData, 'userId' | 'username'>>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
    payload.displayName = clampString(updates.displayName, 100, 'Telugu Chef');
  }
  if (typeof updates.defaultServings === 'number') {
    payload.defaultServings = Math.max(1, Math.min(24, Math.round(updates.defaultServings)));
  }
  if (typeof updates.preferredVoiceId === 'string') {
    payload.preferredVoiceId = clampString(updates.preferredVoiceId, 160);
  }
  if (typeof updates.defaultPhone === 'string') {
    payload.defaultPhone = clampString(updates.defaultPhone, 24);
  }
  if (typeof updates.defaultAddress === 'string') {
    payload.defaultAddress = clampString(updates.defaultAddress, 240);
  }
  if (typeof updates.defaultCity === 'string') {
    payload.defaultCity = clampString(updates.defaultCity, 80);
  }
  if (typeof updates.defaultPincode === 'string') {
    payload.defaultPincode = clampString(updates.defaultPincode, 12);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CloudKitchenState {
  ownedPantryIds: string[];
  mealPlan: WeeklyMealPlan;
  cart: CartItem[];
}

export async function loadKitchenStateFromFirestore(
  uid: string
): Promise<CloudKitchenState | null> {
  const path = `users/${uid}/kitchen/state`;
  const ref = doc(db, 'users', uid, 'kitchen', 'state');
  try {
    const snap = await withOfflineRetry(() => getDoc(ref));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ownedPantryIds: Array.isArray(data.ownedPantryIds)
        ? sanitizePantryIds(data.ownedPantryIds as string[])
        : [],
      mealPlan: sanitizeMealPlan((data.mealPlan as WeeklyMealPlan) || ({} as WeeklyMealPlan)),
      cart: Array.isArray(data.cart) ? (data.cart as CartItem[]).slice(0, 50) : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveKitchenStateToFirestore(
  uid: string,
  state: CloudKitchenState,
  existsAlready: boolean
): Promise<void> {
  const path = `users/${uid}/kitchen/state`;
  const ref = doc(db, 'users', uid, 'kitchen', 'state');
  const cleanPantry = sanitizePantryIds(state.ownedPantryIds);
  const cleanMealPlan = sanitizeMealPlan(state.mealPlan);
  const cleanCart = sanitizeCartItems(state.cart);

  try {
    if (existsAlready) {
      await withOfflineRetry(() =>
        updateDoc(ref, {
          ownedPantryIds: cleanPantry,
          mealPlan: cleanMealPlan,
          cart: cleanCart,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await withOfflineRetry(() =>
        setDoc(ref, {
          ownerId: uid,
          ownedPantryIds: cleanPantry,
          mealPlan: cleanMealPlan,
          cart: cleanCart,
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function loadOrdersFromFirestore(uid: string): Promise<OrderRecord[]> {
  const path = `users/${uid}/orders`;
  try {
    const q = query(
      collection(db, 'users', uid, 'orders'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const loaded: OrderRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        orderId: typeof data.orderId === 'string' ? data.orderId : d.id,
        transactionRef: typeof data.transactionRef === 'string' ? data.transactionRef : '',
        createdAt:
          typeof data.createdAtIso === 'string' ? data.createdAtIso : new Date().toISOString(),
        items: Array.isArray(data.items) ? (data.items as CartItem[]) : [],
        subtotal: Number(data.subtotal) || 0,
        deliveryFee: Number(data.deliveryFee) || 0,
        tax: Number(data.tax) || 0,
        total: Number(data.total) || 0,
        paymentMethod: ALLOWED_PAYMENT_METHODS.includes(data.paymentMethod)
          ? (data.paymentMethod as PaymentMethodType)
          : 'upi',
        paymentSummary: typeof data.paymentSummary === 'string' ? data.paymentSummary : '',
        deliverySlot:
          typeof data.deliverySlot === 'string'
            ? (data.deliverySlot as OrderRecord['deliverySlot'])
            : 'Express (Under 20 mins)',
        customer: {
          name: String(data.customer?.name ?? ''),
          phone: String(data.customer?.phone ?? ''),
          address: String(data.customer?.address ?? ''),
          city: String(data.customer?.city ?? ''),
          pincode: String(data.customer?.pincode ?? ''),
        },
        status: typeof data.status === 'string' ? data.status : 'Confirmed',
      };
    });

    loaded.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return loaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveOrderToFirestore(uid: string, order: OrderRecord): Promise<void> {
  const safeOrderId = sanitizeId(order.orderId, 64);
  const path = `users/${uid}/orders/${safeOrderId}`;
  const ref = doc(db, 'users', uid, 'orders', safeOrderId);

  const safeItems = sanitizeCartItems(order.items);
  if (safeItems.length === 0) return;

  const paymentMethod: PaymentMethodType = ALLOWED_PAYMENT_METHODS.includes(order.paymentMethod)
    ? order.paymentMethod
    : 'upi';

  const payload = {
    orderId: safeOrderId,
    ownerId: uid,
    transactionRef: clampString(order.transactionRef, 64, `TXN-${Date.now()}`),
    createdAtIso: clampString(order.createdAt, 40, new Date().toISOString()),
    createdAt: serverTimestamp(),
    items: safeItems,
    subtotal: Math.max(0, Math.min(500000, Number(order.subtotal) || 0)),
    deliveryFee: Math.max(0, Math.min(5000, Number(order.deliveryFee) || 0)),
    tax: Math.max(0, Math.min(100000, Number(order.tax) || 0)),
    total: Math.max(0, Math.min(600000, Number(order.total) || 0)),
    paymentMethod,
    paymentSummary: clampString(order.paymentSummary, 120, 'Paid online'),
    deliverySlot: clampString(order.deliverySlot, 80, 'Express (Under 20 mins)'),
    customer: {
      name: clampString(order.customer.name, 100, 'Customer'),
      phone: clampString(order.customer.phone, 24, '9999999999').padEnd(7, '0'),
      address: clampString(order.customer.address, 240, 'Hyderabad Address'),
      city: clampString(order.customer.city, 80, 'Hyderabad'),
      pincode: clampString(order.customer.pincode, 12, '500001').padEnd(4, '0'),
    },
    status: 'Confirmed',
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
