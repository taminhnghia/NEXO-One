import type { Request, Response } from 'express';
import { getPublicRuntimeConfig } from '../envConfig.js';
import { applyApiSecurityHeaders } from '../httpUtils.js';
import { getAdminDb, getFirebaseAdminStatus } from '../lib/firebaseAdmin.js';

export type DatabaseRuntimeState =
  | 'NOT_CONFIGURED'
  | 'CONFIGURED'
  | 'CONNECTED'
  | 'READ_VERIFIED'
  | 'WRITE_VERIFIED'
  | 'PERMISSION_DENIED';

export async function healthHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const cfg = getPublicRuntimeConfig();
  const fbStatus = getFirebaseAdminStatus();

  let databaseState: DatabaseRuntimeState = fbStatus.canAccessFirestoreServerSide
    ? 'CONFIGURED'
    : 'NOT_CONFIGURED';

  // Optional non-mutating live read probe when explicitly requested via ?probe=db
  const shouldProbeDb = req.query?.probe === 'db';
  if (shouldProbeDb && fbStatus.canAccessFirestoreServerSide) {
    const db = getAdminDb();
    if (db) {
      try {
        await db.collection('_health_probe').limit(1).get();
        databaseState = 'READ_VERIFIED';
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('PERMISSION_DENIED') || msg.includes('7 ')) {
          databaseState = 'PERMISSION_DENIED';
        } else {
          databaseState = 'CONNECTED';
        }
      }
    }
  }

  res.status(200).json({
    ok: true,
    status: 'healthy',
    service: 'NEXO ONE API',
    version: cfg.version,
    appEnv: cfg.appEnv,
    businessMode: cfg.businessMode,
    runtime: cfg.runtime,
    databaseState,
    databaseMeta: {
      projectId: fbStatus.projectId,
      databaseId: fbStatus.databaseId,
      credentialSource: fbStatus.credentialSource,
      canVerifyIdTokens: fbStatus.canVerifyIdTokens,
      canAccessFirestoreServerSide: fbStatus.canAccessFirestoreServerSide,
      projectMismatchWarning: fbStatus.projectMismatchWarning,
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
