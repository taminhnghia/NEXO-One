import type { Request, Response } from 'express';
import {
  facebookCallbackHandler,
  facebookLogoutHandler,
  facebookStatusHandler,
  facebookUrlHandler,
} from '../../server/handlers/facebookAuth.js';

/**
 * Unified Facebook OAuth Vercel Serverless Function (reduces /api/ function count
 * to stay strictly under Vercel Hobby's 12-function limit).
 * Routes: ?action=status|url|logout|callback
 */
export default function facebookAuthRouter(req: Request, res: Response): void | Promise<void> {
  const action = String(req.query?.action || '').trim().toLowerCase();
  if (action === 'url') return facebookUrlHandler(req, res);
  if (action === 'logout') return facebookLogoutHandler(req, res);
  if (action === 'callback') return facebookCallbackHandler(req, res);
  return facebookStatusHandler(req, res);
}
