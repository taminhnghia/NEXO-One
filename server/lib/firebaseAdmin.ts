import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import fs from 'node:fs';
import path from 'node:path';
import { serverLogger } from './logger.js';

interface AppletConfigFile {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function readAppletConfig(): AppletConfigFile {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as AppletConfigFile;
      return parsed;
    }
  } catch {
    // ignore missing/unreadable config in bundled serverless edge
  }
  return {};
}

function isPlaceholder(val: string | undefined): boolean {
  const s = (val || '').trim();
  if (!s) return true;
  const u = s.toUpperCase();
  return (
    u.startsWith('MY_') ||
    u === 'REPLACE_ME' ||
    u === 'CHANGEME' ||
    u === 'YOUR_KEY_HERE' ||
    u.includes('PLACEHOLDER')
  );
}

export interface FirebaseAdminConfigStatus {
  projectId: string | null;
  databaseId: string;
  expectedDatabaseId: string;
  hasServiceAccountCredentials: boolean;
  credentialSource: 'service_account_json' | 'split_env_vars' | 'none';
  canVerifyIdTokens: boolean;
  canAccessFirestoreServerSide: boolean;
  projectMismatchWarning: string | null;
  databaseMismatchWarning: string | null;
  invalidJsonWarning: string | null;
  invalidPrivateKeyWarning: string | null;
}

const EXPECTED_NAMED_DATABASE_ID = 'ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3';

function isValidPemPrivateKey(key: string): boolean {
  const normalized = key.replace(/\\n/g, '\n').trim();
  return normalized.includes('BEGIN PRIVATE KEY') && normalized.includes('END PRIVATE KEY');
}

function parseServiceAccountFromEnv(): {
  account: ServiceAccount | null;
  source: 'service_account_json' | 'split_env_vars' | 'none';
  projectIdFromEnv: string | null;
  invalidJsonWarning: string | null;
  invalidPrivateKeyWarning: string | null;
} {
  let invalidJsonWarning: string | null = null;
  let invalidPrivateKeyWarning: string | null = null;
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && !isPlaceholder(rawJson)) {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      if (
        typeof parsed.project_id === 'string' &&
        typeof parsed.client_email === 'string' &&
        typeof parsed.private_key === 'string'
      ) {
        if (!isValidPemPrivateKey(parsed.private_key)) {
          invalidPrivateKeyWarning = 'FIREBASE_SERVICE_ACCOUNT_JSON chứa private_key không đúng định dạng PEM.';
        } else {
          return {
            account: {
              projectId: parsed.project_id,
              clientEmail: parsed.client_email,
              privateKey: parsed.private_key.replace(/\\n/g, '\n'),
            },
            source: 'service_account_json',
            projectIdFromEnv: parsed.project_id,
            invalidJsonWarning: null,
            invalidPrivateKeyWarning: null,
          };
        }
      } else {
        invalidJsonWarning = 'FIREBASE_SERVICE_ACCOUNT_JSON thiếu trường project_id, client_email hoặc private_key.';
      }
    } catch {
      invalidJsonWarning = 'FIREBASE_SERVICE_ACCOUNT_JSON không phải JSON hợp lệ.';
      serverLogger.warn('firebase_admin_invalid_json_env');
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!isPlaceholder(projectId) && !isPlaceholder(clientEmail) && !isPlaceholder(privateKey)) {
    if (!isValidPemPrivateKey(privateKey!)) {
      invalidPrivateKeyWarning = 'FIREBASE_PRIVATE_KEY không đúng định dạng PEM (thiếu BEGIN/END PRIVATE KEY).';
    } else {
      return {
        account: {
          projectId: projectId!.trim(),
          clientEmail: clientEmail!.trim(),
          privateKey: privateKey!.replace(/\\n/g, '\n'),
        },
        source: 'split_env_vars',
        projectIdFromEnv: projectId!.trim(),
        invalidJsonWarning,
        invalidPrivateKeyWarning: null,
      };
    }
  }

  return {
    account: null,
    source: 'none',
    projectIdFromEnv: !isPlaceholder(projectId) ? projectId!.trim() : null,
    invalidJsonWarning,
    invalidPrivateKeyWarning,
  };
}

let cachedApp: App | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;
let initialized = false;

export function getFirebaseAdminStatus(): FirebaseAdminConfigStatus {
  const appletCfg = readAppletConfig();
  const envCreds = parseServiceAccountFromEnv();
  const projectId = envCreds.projectIdFromEnv || appletCfg.projectId || null;
  const databaseId =
    (!isPlaceholder(process.env.FIREBASE_DATABASE_ID) ? process.env.FIREBASE_DATABASE_ID!.trim() : '') ||
    appletCfg.firestoreDatabaseId ||
    '(default)';

  const projectMismatchWarning =
    envCreds.projectIdFromEnv && appletCfg.projectId && envCreds.projectIdFromEnv !== appletCfg.projectId
      ? `FIREBASE_PROJECT_ID (${envCreds.projectIdFromEnv}) khác với firebase-applet-config.json (${appletCfg.projectId}).`
      : null;

  const expectedDatabaseId = appletCfg.firestoreDatabaseId || EXPECTED_NAMED_DATABASE_ID;
  const databaseMismatchWarning =
    !isPlaceholder(process.env.FIREBASE_DATABASE_ID) &&
    process.env.FIREBASE_DATABASE_ID!.trim() !== expectedDatabaseId
      ? `FIREBASE_DATABASE_ID (${process.env.FIREBASE_DATABASE_ID!.trim()}) khác với database chuẩn (${expectedDatabaseId}).`
      : null;

  return {
    projectId,
    databaseId,
    expectedDatabaseId,
    hasServiceAccountCredentials: Boolean(envCreds.account),
    credentialSource: envCreds.source,
    canVerifyIdTokens: Boolean(projectId),
    canAccessFirestoreServerSide: Boolean(envCreds.account && projectId),
    projectMismatchWarning,
    databaseMismatchWarning,
    invalidJsonWarning: envCreds.invalidJsonWarning,
    invalidPrivateKeyWarning: envCreds.invalidPrivateKeyWarning,
  };
}

function ensureApp(): { app: App | null; db: Firestore | null; auth: Auth | null } {
  if (initialized) {
    return { app: cachedApp, db: cachedDb, auth: cachedAuth };
  }
  initialized = true;

  const status = getFirebaseAdminStatus();
  const envCreds = parseServiceAccountFromEnv();

  if (!status.projectId) {
    return { app: null, db: null, auth: null };
  }

  try {
    const existing = getApps();
    if (existing.length > 0) {
      cachedApp = existing[0];
    } else if (envCreds.account) {
      cachedApp = initializeApp({
        credential: cert(envCreds.account),
        projectId: status.projectId,
      });
    } else {
      // Allows ID token verification via Google public JWKS without granting Firestore IAM.
      cachedApp = initializeApp({
        projectId: status.projectId,
      });
    }

    cachedAuth = getAuth(cachedApp);

    // Only expose Firestore handle when explicit service-account credentials are present.
    // Never silently pretend server Firestore works without credentials.
    if (envCreds.account) {
      cachedDb =
        status.databaseId && status.databaseId !== '(default)'
          ? getFirestore(cachedApp, status.databaseId)
          : getFirestore(cachedApp);
      serverLogger.info('firebase_admin_initialized', {
        databaseId: status.databaseId,
        credentialSource: envCreds.source,
      });
    } else {
      cachedDb = null;
    }
  } catch (err) {
    serverLogger.error('firebase_admin_init_failed', {
      message: err instanceof Error ? err.message : String(err),
    });
    cachedApp = null;
    cachedDb = null;
    cachedAuth = null;
  }

  return { app: cachedApp, db: cachedDb, auth: cachedAuth };
}

export function getAdminApp(): App | null {
  return ensureApp().app;
}

export function getAdminAuth(): Auth | null {
  return ensureApp().auth;
}

export function getAdminDb(): Firestore | null {
  return ensureApp().db;
}

export function isServerDbConfigured(): boolean {
  return getAdminDb() !== null;
}
