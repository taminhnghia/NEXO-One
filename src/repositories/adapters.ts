/**
 * Production Provider Interfaces & Adapter Contracts.
 * Demo Mode uses local implementations; swap these adapters when connecting real backends.
 */

export type PaymentOutcome = 'success' | 'failed' | 'pending' | 'cancelled';

export interface PaymentProviderAdapter {
  mode: 'demo' | 'production';
  processPayment(params: {
    orderCode: string;
    amountVnd: number;
    method: string;
    simulatedOutcome?: PaymentOutcome;
  }): Promise<{ status: PaymentOutcome; reference: string; message: string }>;
}

export const demoPaymentAdapter: PaymentProviderAdapter = {
  mode: 'demo',
  async processPayment({ orderCode, simulatedOutcome = 'success' }) {
    const ref = `DEMO-PAY-${orderCode}-${Date.now().toString(36).toUpperCase()}`;
    const messages: Record<PaymentOutcome, string> = {
      success: 'Thanh toán mô phỏng (Demo) thành công. Không phát sinh giao dịch thật.',
      failed: 'Thanh toán mô phỏng (Demo) thất bại.',
      pending: 'Đơn hàng đang ở trạng thái chờ thanh toán (Demo).',
      cancelled: 'Giao dịch mô phỏng (Demo) đã bị hủy.',
    };
    return { status: simulatedOutcome, reference: ref, message: messages[simulatedOutcome] };
  },
};

export interface AiRecommendationInput {
  businessType: string;
  industry: string;
  scale: string;
  employeeCount: number;
  branchCount: number;
  currentTech: string;
  goals: string[];
  budgetRange: string;
  timeline: string;
  freeText: string;
}

export interface AiProviderAdapter {
  mode: 'rule_based_demo' | 'gemini_production';
  label: string;
}

export const ruleBasedAiAdapter: AiProviderAdapter = {
  mode: 'rule_based_demo',
  label: 'Rule-based Recommendation Engine (Demo Mode — chưa kết nối API AI thật)',
};
