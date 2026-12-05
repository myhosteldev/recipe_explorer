import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  initializeFirestore,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore/lite';
import appletConfig from '../firebase-applet-config.json';

const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const firebaseConfig = {
  apiKey: viteEnv.VITE_FIREBASE_API_KEY?.trim() || appletConfig.apiKey,
  authDomain: viteEnv.VITE_FIREBASE_AUTH_DOMAIN?.trim() || appletConfig.authDomain,
  projectId: viteEnv.VITE_FIREBASE_PROJECT_ID?.trim() || appletConfig.projectId,
  storageBucket: viteEnv.VITE_FIREBASE_STORAGE_BUCKET?.trim() || appletConfig.storageBucket,
  messagingSenderId:
    viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || appletConfig.messagingSenderId,
  appId: viteEnv.VITE_FIREBASE_APP_ID?.trim() || appletConfig.appId,
};

const envProjectId = viteEnv.VITE_FIREBASE_PROJECT_ID?.trim();
const isSameProject = !envProjectId || envProjectId === appletConfig.projectId;
const envDbId = viteEnv.VITE_FIREBASE_DATABASE_ID?.trim();
const isPlaceholderDbId = !envDbId || envDbId === 'default' || envDbId === '(default)';

const firestoreDatabaseId =
  isSameProject && isPlaceholderDbId
    ? appletConfig.firestoreDatabaseId
    : envDbId || appletConfig.firestoreDatabaseId;

const app = initializeApp(firebaseConfig);

// Suppress verbose RestConnection warnings on expected security-rule checks
setLogLevel('error');

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        ignoreUndefinedProperties: true,
      },
      firestoreDatabaseId || undefined
    );
  } catch {
    return firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'unavailable' || code === 'failed-precondition') return true;
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('network-request-failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('unavailable')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  if (isFirestoreOfflineError(error)) {
    throw error instanceof Error ? error : new Error(String(error));
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
    console.error('Please check your Firebase configuration.');
    return;
  }
  try {
    await getDoc(doc(db, 'test', 'connection'));
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'not-found' || code === 'invalid-argument') {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
