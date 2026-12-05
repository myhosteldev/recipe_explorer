import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'recipe_explorer.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    default_servings INTEGER NOT NULL DEFAULT 4,
    preferred_voice_id TEXT NOT NULL DEFAULT 'studio:en-IN',
    default_phone TEXT NOT NULL DEFAULT '',
    default_address TEXT NOT NULL DEFAULT '',
    default_city TEXT NOT NULL DEFAULT 'Hyderabad',
    default_pincode TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS kitchen_state (
    user_id TEXT PRIMARY KEY,
    owned_pantry_json TEXT NOT NULL,
    meal_plan_json TEXT NOT NULL,
    cart_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS orders (
    order_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    transaction_ref TEXT NOT NULL,
    created_at TEXT NOT NULL,
    items_json TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    delivery_fee INTEGER NOT NULL,
    tax INTEGER NOT NULL,
    total INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    payment_summary TEXT NOT NULL,
    delivery_slot TEXT NOT NULL,
    customer_json TEXT NOT NULL,
    status TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);
`);

const USER_ID_REGEX = /^[a-zA-Z0-9_.-]{3,32}$/;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface DbUserProfile {
  userId: string;
  displayName: string;
  defaultServings: number;
  preferredVoiceId: string;
  defaultPhone: string;
  defaultAddress: string;
  defaultCity: string;
  defaultPincode: string;
}

export interface DbKitchenState {
  ownedPantryIds: string[];
  mealPlan: Record<string, unknown>;
  cart: unknown[];
}

export interface DbOrderRecord {
  orderId: string;
  transactionRef: string;
  createdAt: string;
  items: unknown[];
  subtotal: number;
  deliveryFee: number;
  tax: number;
  total: number;
  paymentMethod: string;
  paymentSummary: string;
  deliverySlot: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    city: string;
    pincode: string;
  };
  status: string;
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  const computed = crypto.scryptSync(password, saltHex, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function normalizeUserId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!USER_ID_REGEX.test(trimmed)) return null;
  return trimmed;
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function clampServings(val: unknown, fallback = 4): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(1, Math.min(24, Math.round(num)));
}

function createSession(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);

  const stmt = db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  );
  stmt.run(tokenHash, userId, now.toISOString(), expires.toISOString());
  return rawToken;
}

function mapUserRow(row: Record<string, unknown>): DbUserProfile {
  return {
    userId: String(row.user_id),
    displayName: String(row.display_name),
    defaultServings: Number(row.default_servings) || 4,
    preferredVoiceId: String(row.preferred_voice_id || 'studio:en-IN'),
    defaultPhone: String(row.default_phone || ''),
    defaultAddress: String(row.default_address || ''),
    defaultCity: String(row.default_city || 'Hyderabad'),
    defaultPincode: String(row.default_pincode || ''),
  };
}

export function registerUser(
  rawUserId: unknown,
  rawPassword: unknown,
  rawDisplayName: unknown
): { ok: true; token: string; profile: DbUserProfile } | { ok: false; error: string; status: number } {
  const userId = normalizeUserId(rawUserId);
  if (!userId) {
    return {
      ok: false,
      status: 400,
      error: 'User ID must be 3–32 characters using letters, numbers, dots, hyphens, or underscores.',
    };
  }
  if (typeof rawPassword !== 'string' || rawPassword.length < 4 || rawPassword.length > 100) {
    return {
      ok: false,
      status: 400,
      error: 'Password must be between 4 and 100 characters.',
    };
  }

  const displayName = clampString(rawDisplayName, 100) || userId;
  const existing = db.prepare('SELECT user_id FROM users WHERE user_id = ?').get(userId);
  if (existing) {
    return {
      ok: false,
      status: 409,
      error: 'That User ID is already registered. Please sign in or pick another ID.',
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(rawPassword, salt);
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (
      user_id, display_name, password_salt, password_hash,
      default_servings, preferred_voice_id, default_phone,
      default_address, default_city, default_pincode,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, 4, 'studio:en-IN', '', '', 'Hyderabad', '', ?, ?)`
  ).run(userId, displayName, salt, passwordHash, nowIso, nowIso);

  const token = createSession(userId);
  const row = db
    .prepare(
      `SELECT user_id, display_name, default_servings, preferred_voice_id,
              default_phone, default_address, default_city, default_pincode
       FROM users WHERE user_id = ?`
    )
    .get(userId) as Record<string, unknown>;

  return { ok: true, token, profile: mapUserRow(row) };
}

export function loginUser(
  rawUserId: unknown,
  rawPassword: unknown
): { ok: true; token: string; profile: DbUserProfile } | { ok: false; error: string; status: number } {
  const userId = normalizeUserId(rawUserId);
  if (!userId || typeof rawPassword !== 'string' || rawPassword.length === 0 || rawPassword.length > 100) {
    return { ok: false, status: 401, error: 'Invalid User ID or password.' };
  }

  const row = db
    .prepare(
      `SELECT user_id, display_name, password_salt, password_hash,
              default_servings, preferred_voice_id, default_phone,
              default_address, default_city, default_pincode
       FROM users WHERE user_id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;

  if (!row) {
    return { ok: false, status: 401, error: 'Invalid User ID or password.' };
  }

  const valid = verifyPassword(
    rawPassword,
    String(row.password_salt),
    String(row.password_hash)
  );
  if (!valid) {
    return { ok: false, status: 401, error: 'Invalid User ID or password.' };
  }

  const token = createSession(userId);
  return { ok: true, token, profile: mapUserRow(row) };
}

export function verifySessionToken(rawToken: string): string | null {
  if (!rawToken || rawToken.length > 256) return null;
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { user_id: string; expires_at: string } | undefined;

  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return row.user_id;
}

export function revokeSessionToken(rawToken: string): void {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function getUserAccountState(userId: string): {
  profile: DbUserProfile;
  kitchen: DbKitchenState | null;
  orders: DbOrderRecord[];
} | null {
  const userRow = db
    .prepare(
      `SELECT user_id, display_name, default_servings, preferred_voice_id,
              default_phone, default_address, default_city, default_pincode
       FROM users WHERE user_id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;

  if (!userRow) return null;

  const kitchenRow = db
    .prepare(
      'SELECT owned_pantry_json, meal_plan_json, cart_json FROM kitchen_state WHERE user_id = ?'
    )
    .get(userId) as
    | { owned_pantry_json: string; meal_plan_json: string; cart_json: string }
    | undefined;

  let kitchen: DbKitchenState | null = null;
  if (kitchenRow) {
    try {
      kitchen = {
        ownedPantryIds: JSON.parse(kitchenRow.owned_pantry_json),
        mealPlan: JSON.parse(kitchenRow.meal_plan_json),
        cart: JSON.parse(kitchenRow.cart_json),
      };
    } catch {
      kitchen = null;
    }
  }

  const orderRows = db
    .prepare(
      `SELECT order_id, transaction_ref, created_at, items_json, subtotal, delivery_fee,
              tax, total, payment_method, payment_summary, delivery_slot, customer_json, status
       FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const orders: DbOrderRecord[] = orderRows.map((r) => ({
    orderId: String(r.order_id),
    transactionRef: String(r.transaction_ref),
    createdAt: String(r.created_at),
    items: JSON.parse(String(r.items_json || '[]')),
    subtotal: Number(r.subtotal) || 0,
    deliveryFee: Number(r.delivery_fee) || 0,
    tax: Number(r.tax) || 0,
    total: Number(r.total) || 0,
    paymentMethod: String(r.payment_method),
    paymentSummary: String(r.payment_summary),
    deliverySlot: String(r.delivery_slot),
    customer: JSON.parse(String(r.customer_json || '{}')),
    status: String(r.status),
  }));

  return {
    profile: mapUserRow(userRow),
    kitchen,
    orders,
  };
}

export function updateUserProfileInDb(
  userId: string,
  updates: Partial<Omit<DbUserProfile, 'userId'>>
): DbUserProfile | null {
  const existing = db
    .prepare(
      `SELECT user_id, display_name, default_servings, preferred_voice_id,
              default_phone, default_address, default_city, default_pincode
       FROM users WHERE user_id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;

  if (!existing) return null;
  const current = mapUserRow(existing);

  const next: DbUserProfile = {
    userId,
    displayName:
      updates.displayName !== undefined
        ? clampString(updates.displayName, 100) || current.displayName
        : current.displayName,
    defaultServings:
      updates.defaultServings !== undefined
        ? clampServings(updates.defaultServings, current.defaultServings)
        : current.defaultServings,
    preferredVoiceId:
      updates.preferredVoiceId !== undefined
        ? clampString(updates.preferredVoiceId, 160, current.preferredVoiceId)
        : current.preferredVoiceId,
    defaultPhone:
      updates.defaultPhone !== undefined
        ? clampString(updates.defaultPhone, 24)
        : current.defaultPhone,
    defaultAddress:
      updates.defaultAddress !== undefined
        ? clampString(updates.defaultAddress, 240)
        : current.defaultAddress,
    defaultCity:
      updates.defaultCity !== undefined
        ? clampString(updates.defaultCity, 80)
        : current.defaultCity,
    defaultPincode:
      updates.defaultPincode !== undefined
        ? clampString(updates.defaultPincode, 12)
        : current.defaultPincode,
  };

  db.prepare(
    `UPDATE users SET
      display_name = ?,
      default_servings = ?,
      preferred_voice_id = ?,
      default_phone = ?,
      default_address = ?,
      default_city = ?,
      default_pincode = ?,
      updated_at = ?
     WHERE user_id = ?`
  ).run(
    next.displayName,
    next.defaultServings,
    next.preferredVoiceId,
    next.defaultPhone,
    next.defaultAddress,
    next.defaultCity,
    next.defaultPincode,
    new Date().toISOString(),
    userId
  );

  return next;
}

export function saveKitchenStateInDb(userId: string, raw: DbKitchenState): void {
  const ownedPantryIds = Array.isArray(raw.ownedPantryIds)
    ? Array.from(
        new Set(
          raw.ownedPantryIds
            .filter((x): x is string => typeof x === 'string')
            .map((s) => s.trim().slice(0, 64))
            .filter(Boolean)
        )
      ).slice(0, 100)
    : [];

  const mealPlan =
    raw.mealPlan && typeof raw.mealPlan === 'object' && !Array.isArray(raw.mealPlan)
      ? raw.mealPlan
      : {};

  const cart = Array.isArray(raw.cart) ? raw.cart.slice(0, 50) : [];

  db.prepare(
    `INSERT INTO kitchen_state (user_id, owned_pantry_json, meal_plan_json, cart_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       owned_pantry_json = excluded.owned_pantry_json,
       meal_plan_json = excluded.meal_plan_json,
       cart_json = excluded.cart_json,
       updated_at = excluded.updated_at`
  ).run(
    userId,
    JSON.stringify(ownedPantryIds),
    JSON.stringify(mealPlan),
    JSON.stringify(cart),
    new Date().toISOString()
  );
}

const ALLOWED_PAYMENT_METHODS = new Set(['upi', 'card', 'netbanking', 'cod']);

export function saveOrderInDb(userId: string, raw: DbOrderRecord): void {
  const rawOrderId = clampString(raw.orderId, 64);
  const orderId = /^[a-zA-Z0-9_-]+$/.test(rawOrderId) ? rawOrderId : `RE-${Date.now()}`;
  const items = Array.isArray(raw.items) ? raw.items.slice(0, 50) : [];
  if (items.length === 0) return;

  const paymentMethod = ALLOWED_PAYMENT_METHODS.has(raw.paymentMethod)
    ? raw.paymentMethod
    : 'upi';

  const customer = {
    name: clampString(raw.customer?.name, 100, 'Customer'),
    phone: clampString(raw.customer?.phone, 24),
    address: clampString(raw.customer?.address, 240),
    city: clampString(raw.customer?.city, 80, 'Hyderabad'),
    pincode: clampString(raw.customer?.pincode, 12),
  };

  db.prepare(
    `INSERT OR IGNORE INTO orders (
      order_id, user_id, transaction_ref, created_at, items_json,
      subtotal, delivery_fee, tax, total, payment_method,
      payment_summary, delivery_slot, customer_json, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    orderId,
    userId,
    clampString(raw.transactionRef, 64, `TXN-${Date.now()}`),
    clampString(raw.createdAt, 40, new Date().toISOString()),
    JSON.stringify(items),
    Math.max(0, Math.min(500000, Math.round(Number(raw.subtotal) || 0))),
    Math.max(0, Math.min(5000, Math.round(Number(raw.deliveryFee) || 0))),
    Math.max(0, Math.min(100000, Math.round(Number(raw.tax) || 0))),
    Math.max(0, Math.min(600000, Math.round(Number(raw.total) || 0))),
    paymentMethod,
    clampString(raw.paymentSummary, 120, 'Confirmed'),
    clampString(raw.deliverySlot, 80, 'Express (60–90 mins)'),
    JSON.stringify(customer),
    clampString(raw.status, 80, 'Order Confirmed — Kitchen Preparing Items')
  );
}
