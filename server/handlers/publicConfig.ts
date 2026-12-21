import type { Request, Response } from 'express';
import { getPublicRuntimeConfig } from '../envConfig.js';
import { applyApiSecurityHeaders } from '../httpUtils.js';

export function publicConfigHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  res.status(200).json({
    ok: true,
    ...getPublicRuntimeConfig(),
  });
}
