import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { getServerIntegrationBooleans } from '../envConfig.js';
import { applyApiSecurityHeaders, checkRateLimit, getClientIp, parseJsonBody } from '../httpUtils.js';

const recommendSchema = z.object({
  industry: z.string().trim().min(1).max(120),
  scale: z.enum(['startup', 'sme', 'enterprise']),
  employees: z.number().int().min(1).max(50000),
  budget: z.enum(['low', 'medium', 'high']),
  goals: z.array(z.string().trim().max(40)).max(10),
  freeText: z.string().trim().max(1000).optional().default(''),
});

const ALLOWED_PRODUCT_IDS = [
  'PRD-005',
  'PRD-021',
  'PRD-031',
  'PRD-032',
  'PRD-051',
  'PRD-061',
  'PRD-067',
  'PRD-071',
  'PRD-093',
  'PRD-101',
] as const;

export function runRuleBasedRecommendations(input: z.infer<typeof recommendSchema>): {
  recommendedIds: string[];
  summary: string;
} {
  const ids = new Set<string>(['PRD-005', 'PRD-021']);
  const text = (input.freeText || '').toLowerCase();

  if (input.goals.includes('website') || text.includes('web') || text.includes('cà phê')) {
    ids.add('PRD-031');
  }
  if (input.goals.includes('erp') || input.scale === 'enterprise' || input.employees >= 25 || text.includes('erp')) {
    ids.add('PRD-051');
  }
  if (input.goals.includes('marketing') || text.includes('marketing') || text.includes('ads')) {
    ids.add('PRD-071');
  }
  if (input.goals.includes('ai') || text.includes('ai') || text.includes('chatbot') || text.includes('n8n')) {
    ids.add('PRD-061');
    ids.add('PRD-067');
  }
  if (
    input.goals.includes('ecommerce') ||
    text.includes('sàn') ||
    text.includes('shopee') ||
    text.includes('bán hàng')
  ) {
    ids.add('PRD-032');
    ids.add('PRD-093');
  }
  if (input.budget === 'high' || input.scale === 'enterprise') {
    ids.add('PRD-101');
  }

  return {
    recommendedIds: Array.from(ids),
    summary: `Đề xuất theo quy tắc (Rule-based Engine) cho ngành ${input.industry} (${input.employees} nhân sự, quy mô ${input.scale}). Giá, thuế và chiết khấu luôn do Pricing Engine tính toán.`,
  };
}

export async function aiRecommendHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`ai:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.resetInSec));
    res.status(429).json({ ok: false, code: 'RATE_LIMITED', error: 'Quá nhiều yêu cầu tư vấn. Vui lòng thử lại sau.' });
    return;
  }

  const parsed = recommendSchema.safeParse(parseJsonBody(req));
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Dữ liệu phân tích chưa hợp lệ.',
    });
    return;
  }

  const input = parsed.data;
  const fallback = runRuleBasedRecommendations(input);
  const ints = getServerIntegrationBooleans();

  if (!ints.geminiConfigured) {
    res.status(200).json({
      ok: true,
      mode: 'rule_based',
      provider: 'local_rule_engine',
      ...fallback,
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!.trim(),
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const prompt = [
      'Bạn là chuyên gia tư vấn giải pháp công nghệ của NEXO ONE.',
      `Ngành nghề: ${input.industry}`,
      `Quy mô: ${input.scale} (${input.employees} nhân sự)`,
      `Ngân sách: ${input.budget}`,
      `Mục tiêu: ${input.goals.join(', ') || 'Chưa chọn'}`,
      `Ghi chú: ${input.freeText || 'Không có'}`,
      `Chỉ được chọn các mã sản phẩm nằm trong danh sách sau: ${ALLOWED_PRODUCT_IDS.join(', ')}.`,
      'Không bao giờ tự bịa giá tiền, thuế hay chiết khấu.',
      'Trả về JSON với các trường: recommendedIds (mảng mã sản phẩm), summary (1-2 câu tiếng Việt ngắn gọn).',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendedIds: {
              type: 'array',
              items: { type: 'string' },
            },
            summary: { type: 'string' },
          },
          required: ['recommendedIds', 'summary'],
        },
      },
    });

    const rawText = (interaction as { output_text?: string; outputs?: Array<{ text?: string }> }).output_text
      || (interaction as { outputs?: Array<{ text?: string }> }).outputs?.map((o) => o.text || '').join('')
      || '';

    const parsedJson = JSON.parse(rawText) as { recommendedIds?: string[]; summary?: string };
    const safeIds = Array.isArray(parsedJson.recommendedIds)
      ? parsedJson.recommendedIds.filter((id) =>
          (ALLOWED_PRODUCT_IDS as readonly string[]).includes(id)
        )
      : [];

    if (safeIds.length === 0) {
      res.status(200).json({
        ok: true,
        mode: 'rule_based_fallback',
        provider: 'local_rule_engine',
        ...fallback,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      mode: 'gemini_live',
      provider: 'gemini-helium',
      recommendedIds: Array.from(new Set(safeIds)),
      summary:
        typeof parsedJson.summary === 'string' && parsedJson.summary.trim()
          ? parsedJson.summary.trim().slice(0, 600)
          : fallback.summary,
    });
  } catch {
    res.status(200).json({
      ok: true,
      mode: 'rule_based_fallback',
      provider: 'local_rule_engine',
      ...fallback,
    });
  }
}
