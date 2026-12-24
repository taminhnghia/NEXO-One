import type { Request, Response } from 'express';
import { getPublicRuntimeConfig } from '../envConfig.js';
import { applyApiSecurityHeaders } from '../httpUtils.js';
import { getAdminDb, getFirebaseAdminStatus } from '../lib/firebaseAdmin.js';

export type DatabaseRuntimeState =
  | 'NOT_CONFIGURED'
  | 'CONFIGURED_NOT_VERIFIED'
  | 'READ_VERIFIED'
  | 'WRITE_VERIFIED'
  | 'PERMISSION_DENIED'
  | 'DATABASE_MISMATCH'
  | 'CONNECTION_FAILED'
  | 'TIMEOUT'
  | 'UNAVAILABLE';

export function classifyDbProbeError(err: unknown): Extract<
  DatabaseRuntimeState,
  'PERMISSION_DENIED' | 'TIMEOUT' | 'CONNECTION_FAILED' | 'UNAVAILABLE'
> {
  const msg = (err instanceof Error ? err.message : String(err)).toUpperCase();
  if (msg.includes('PERMISSION_DENIED') || msg.includes('UNAUTHENTICATED') || msg.includes('7 ')) {
    return 'PERMISSION_DENIED';
  }
  if (msg.includes('DEADLINE_EXCEEDED') || msg.includes('TIMEOUT') || msg.includes('ETIMEDOUT')) {
    return 'TIMEOUT';
  }
  if (msg.includes('UNAVAILABLE') || msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND')) {
    return 'UNAVAILABLE';
  }
  return 'CONNECTION_FAILED';
}

const DB_PROBE_TIMEOUT_MS = 2500;

export async function healthHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const cfg = getPublicRuntimeConfig();
  const fbStatus = getFirebaseAdminStatus();

  let databaseState: DatabaseRuntimeState = fbStatus.databaseMismatchWarning
    ? 'DATABASE_MISMATCH'
    : fbStatus.canAccessFirestoreServerSide
      ? 'CONFIGURED_NOT_VERIFIED'
      : 'NOT_CONFIGURED';

  // Optional non-mutating live read probe when explicitly requested via ?probe=db
  // Note: read probe NEVER sets WRITE_VERIFIED and never writes commercial collections.
  const shouldProbeDb = req.query?.probe === 'db';
  if (shouldProbeDb && fbStatus.canAccessFirestoreServerSide && !fbStatus.databaseMismatchWarning) {
    const db = getAdminDb();
    if (!db) {
      databaseState = 'UNAVAILABLE';
    } else {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          db.collection('_health_probe').limit(1).get(),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('TIMEOUT')), DB_PROBE_TIMEOUT_MS);
          }),
        ]);
        databaseState = 'READ_VERIFIED';
      } catch (err) {
        databaseState = classifyDbProbeError(err);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  }

  const readVerified = databaseState === 'READ_VERIFIED';
  const writeVerified = false;
  const readiness: 'ready' | 'degraded' =
    shouldProbeDb
      ? readVerified
        ? 'ready'
        : 'degraded'
      : fbStatus.canAccessFirestoreServerSide
        ? 'ready'
        : 'degraded';

  res.status(200).json({
    ok: true,
    status: 'healthy',
    liveness: 'healthy',
    readiness,
    service: 'NEXO ONE API',
    version: cfg.version,
    appEnv: cfg.appEnv,
    businessMode: cfg.businessMode,
    runtime: cfg.runtime,
    databaseState,
    databaseMeta: {
      projectId: fbStatus.projectId,
      databaseId: fbStatus.databaseId,
      expectedDatabaseId: fbStatus.expectedDatabaseId,
      credentialSource: fbStatus.credentialSource,
      canVerifyIdTokens: fbStatus.canVerifyIdTokens,
      canAccessFirestoreServerSide: fbStatus.canAccessFirestoreServerSide,
      readVerified,
      writeVerified,
      projectMismatchWarning: fbStatus.projectMismatchWarning,
      databaseMismatchWarning: fbStatus.databaseMismatchWarning,
      invalidJsonWarning: fbStatus.invalidJsonWarning,
      invalidPrivateKeyWarning: fbStatus.invalidPrivateKeyWarning,
    },
    checks: {
      api: 'ok',
      domainLookup: 'live',
      firebaseClientConfig: cfg.integrations.firebaseClient,
      firebaseAdminServer: cfg.integrations.firebaseAdminServer,
      databaseState,
      facebookOauth: cfg.integrations.facebookOauth,
      geminiAi: cfg.integrations.geminiAi,
      sessionSigning: cfg.integrations.sessionSigning,
      emailProvider: cfg.integrations.emailProvider,
      paymentVnpay: cfg.integrations.vnpay,
      paymentPayos: cfg.integrations.payos,
      domainRegistrar: cfg.integrations.domainRegistrar,
      eInvoice: cfg.integrations.eInvoice,
      errorMonitoring: cfg.integrations.errorMonitoring,
      distributedRateLimit: cfg.integrations.distributedRateLimit,
    },
    timestamp: cfg.checkedAt,
  });
}
