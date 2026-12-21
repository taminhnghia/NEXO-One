import type { Request, Response } from 'express';
import { opsHandler } from '../server/handlers/opsApi.js';

export default async function handler(req: Request, res: Response) {
  return opsHandler(req, res);
}
