import type { Request, Response } from 'express';
import { applyApiSecurityHeaders, parseJsonBody } from '../httpUtils.js';
import { requireAuth, resolveActor } from '../lib/auth.js';
import { AppError, getRequestId, sendError, sendSuccess } from '../lib/errors.js';
import {
  AUTOMATION_WORKFLOW_TEMPLATES_20,
  getServerExecutiveKpis,
  listAutomationState,
  saveAutomationRule,
  verifyReferralCodeFromServer,
} from '../services/opsService.js';

export async function opsHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  const action = typeof req.query?.action === 'string' ? req.query.action.trim().toLowerCase() : '';

  try {
    if (action === 'kpis') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      const orgId = typeof req.query?.organizationId === 'string' ? req.query.organizationId : null;
      const summary = await getServerExecutiveKpis(actor, orgId);
      sendSuccess(res, 200, summary, requestId);
      return;
    }

    if (action === 'verify_referral') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const rawCode = typeof req.query?.code === 'string' ? req.query.code : '';
      const actor = await resolveActor(req);
      const result = await verifyReferralCodeFromServer(rawCode, actor.uid);
      sendSuccess(res, 200, result, requestId);
      return;
    }

    if (action === 'automation_templates') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      sendSuccess(
        res,
        200,
        {
          templates: AUTOMATION_WORKFLOW_TEMPLATES_20,
          schedulerStatus: 'not_configured',
          count: AUTOMATION_WORKFLOW_TEMPLATES_20.length,
        },
        requestId
      );
      return;
    }

    if (action === 'automation') {
      const actor = await requireAuth(req);
      if (req.method === 'GET') {
        const state = await listAutomationState(actor);
        sendSuccess(res, 200, state, requestId);
        return;
      }
      if (req.method === 'POST' || req.method === 'PATCH') {
        const body = parseJsonBody(req);
        const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
        const enabled = Boolean(body.enabled);
        const note = typeof body.note === 'string' ? body.note : undefined;
        const saved = await saveAutomationRule(actor, { code, enabled, note });
        sendSuccess(res, 200, saved, requestId);
        return;
      }
      throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    }

    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Thiếu hoặc sai tham số action (hỗ trợ: kpis, verify_referral, automation, automation_templates).'
    );
  } catch (err) {
    sendError(res, err, requestId);
  }
}
