import type { Request, Response } from 'express';
import { getPublicRuntimeConfig } from '../envConfig.js';
import { applyApiSecurityHeaders } from '../httpUtils.js';

export function healthHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  const cfg = getPublicRuntimeConfig();
  res.status(200).json({
    ok: true,
    status: 'healthy',
    service: 'NEXO ONE API',
    version: cfg.version,
    appEnv: cfg.appEnv,
    businessMode: cfg.businessMode,
    runtime: cfg.runtime,
    checks: {
      api: 'ok',
      domainLookup: 'live',
      firebaseClientConfig: cfg.integrations.firebaseClient,
      firebaseAdminServer: cfg.integrations.firebaseAdminServer,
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
