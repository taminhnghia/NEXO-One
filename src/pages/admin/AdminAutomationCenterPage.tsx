import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, RotateCcw, ShieldCheck, Workflow } from 'lucide-react';
import { CLIENT_ENV } from '../../config/env';

export interface AutomationRuleDef {
  id: string;
  name: string;
  trigger: 'lead.created' | 'quote.requested' | 'order.pending_review' | 'deal.registered' | 'ticket.opened';
  condition: string;
  action: 'assign_internal_queue' | 'log_audit_event' | 'create_follow_up_task' | 'webhook_n8n_disabled';
  enabled: boolean;
  externalWebhook: boolean;
  maxDepth: number;
  lastResult: 'idle' | 'simulated_ok' | 'blocked_external' | 'duplicate_skipped';
}

export interface AutomationExecutionLog {
  id: string;
  ruleId: string;
  idempotencyKey: string;
  triggerEvent: string;
  status: 'simulated_ok' | 'blocked_external' | 'duplicate_skipped' | 'loop_blocked';
  message: string;
  executedAt: string;
}

const INITIAL_RULES: AutomationRuleDef[] = [
  {
    id: 'AUTO-01',
    name: 'Phân loại Lead tư vấn mới vào hàng đợi Sales',
    trigger: 'lead.created',
    condition: 'budget >= 0 && channel != "spam"',
    action: 'assign_internal_queue',
    enabled: true,
    externalWebhook: false,
    maxDepth: 2,
    lastResult: 'idle',
  },
  {
    id: 'AUTO-02',
    name: 'Ghi Audit & nhắc việc duyệt báo giá doanh nghiệp',
    trigger: 'quote.requested',
    condition: 'items.length > 0',
    action: 'create_follow_up_task',
    enabled: true,
    externalWebhook: false,
    maxDepth: 2,
    lastResult: 'idle',
  },
  {
    id: 'AUTO-03',
    name: 'Cảnh báo duyệt đơn thủ công (Pre-Commercial)',
    trigger: 'order.pending_review',
    condition: 'paymentStatus == "unpaid"',
    action: 'log_audit_event',
    enabled: true,
    externalWebhook: false,
    maxDepth: 1,
    lastResult: 'idle',
  },
  {
    id: 'AUTO-04',
    name: 'Đồng bộ Deal Registration sang n8n / CRM ngoài',
    trigger: 'deal.registered',
    condition: 'deal.status == "approved"',
    action: 'webhook_n8n_disabled',
    enabled: false,
    externalWebhook: true,
    maxDepth: 1,
    lastResult: 'blocked_external',
  },
];

export function evaluateAutomationGuard(params: {
  rule: AutomationRuleDef;
  idempotencyKey: string;
  seenKeys: Set<string>;
  callDepth: number;
  allowExternalWebhooks: boolean;
}): { status: AutomationExecutionLog['status']; message: string } {
  if (params.callDepth > params.rule.maxDepth) {
    return {
      status: 'loop_blocked',
      message: `Đã chặn vòng lặp tự động hóa (depth ${params.callDepth} > maxDepth ${params.rule.maxDepth}).`,
    };
  }
  if (params.seenKeys.has(params.idempotencyKey)) {
    return {
      status: 'duplicate_skipped',
      message: `Bỏ qua sự kiện trùng lặp theo idempotencyKey=${params.idempotencyKey}.`,
    };
  }
  if (params.rule.externalWebhook && !params.allowExternalWebhooks) {
    return {
      status: 'blocked_external',
      message: 'Webhook ra ngoài (n8n/Email/SMS) bị khóa trong chế độ Pre-Commercial.',
    };
  }
  return {
    status: 'simulated_ok',
    message: `Kiểm thử rule nội bộ "${params.rule.name}" thành công (chưa gửi email/SMS thật).`,
  };
}

export const AdminAutomationCenterPage: React.FC = () => {
  const [rules, setRules] = useState<AutomationRuleDef[]>(INITIAL_RULES);
  const [seenKeys] = useState<Set<string>>(() => new Set<string>());
  const [logs, setLogs] = useState<AutomationExecutionLog[]>([]);
  const [testDepth, setTestDepth] = useState(1);

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (r.externalWebhook && !CLIENT_ENV.isDemo) return r; // keep external webhooks locked
        return { ...r, enabled: !r.enabled };
      })
    );
  };

  const runDryTest = (rule: AutomationRuleDef, customKey?: string) => {
    const idempotencyKey = customKey || `${rule.id}-${new Date().toISOString().slice(0, 16)}`;
    const outcome = evaluateAutomationGuard({
      rule,
      idempotencyKey,
      seenKeys,
      callDepth: testDepth,
      allowExternalWebhooks: false,
    });
    if (outcome.status === 'simulated_ok') {
      seenKeys.add(idempotencyKey);
    }
    setLogs((prev) => [
      {
        id: `LOG-${Date.now()}`,
        ruleId: rule.id,
        idempotencyKey,
        triggerEvent: rule.trigger,
        status: outcome.status,
        message: outcome.message,
        executedAt: new Date().toLocaleTimeString('vi-VN'),
      },
      ...prev.slice(0, 29),
    ]);
    setRules((prev) =>
      prev.map((r) => (r.id === rule.id ? { ...r, lastResult: outcome.status === 'loop_blocked' ? 'duplicate_skipped' : outcome.status } : r))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <Workflow className="w-4 h-4" /> Business Automation Center V2.0
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Tự động hóa Quy trình &amp; Deal Guardrails
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Quản lý trigger nội bộ, kiểm tra idempotency, chặn vòng lặp đệ quy và trạng thái adapter n8n/Webhook.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="auto-depth" className="text-[#667085]">Độ sâu test loop:</label>
          <input
            id="auto-depth"
            type="number"
            min={1}
            max={5}
            value={testDepth}
            onChange={(e) => setTestDepth(Math.max(1, Math.min(5, Number(e.target.value) || 1)))}
            className="w-16 px-2 py-1 border border-[#E4E7EC] rounded-md font-mono text-center bg-white"
          />
        </div>
      </div>

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#92400E] flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          <strong>Chế độ Pre-Commercial:</strong> Mọi kết nối Webhook ra ngoài (n8n, Email SMTP, SMS, Zalo ZNS, thanh toán/chi trả tự động) đều bị khóa ở tầng thực thi (`REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`). Chỉ chạy dry-run kiểm chứng rule nội bộ.
        </p>
      </div>

      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[820px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-[#667085]">
            <tr>
              <th className="p-3.5">Rule / Mã</th>
              <th className="p-3.5">Trigger</th>
              <th className="p-3.5">Điều kiện &amp; Max Depth</th>
              <th className="p-3.5">Trạng thái</th>
              <th className="p-3.5 text-right">Kiểm thử Dry-Run</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {rules.map((r) => (
              <tr key={r.id}>
                <td className="p-3.5">
                  <p className="font-bold text-[#081B33] dark:text-white">{r.name}</p>
                  <p className="font-mono text-[11px] text-[#667085]">{r.id} · {r.action}</p>
                </td>
                <td className="p-3.5 font-mono text-[#155EEF]">{r.trigger}</td>
                <td className="p-3.5">
                  <p className="font-mono text-[11px] text-[#344054] dark:text-slate-300">{r.condition}</p>
                  <p className="text-[11px] text-[#667085]">maxDepth={r.maxDepth}</p>
                </td>
                <td className="p-3.5">
                  <button
                    onClick={() => toggleRule(r.id)}
                    disabled={r.externalWebhook && !CLIENT_ENV.isDemo}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border ${
                      r.enabled
                        ? 'text-[#166534] bg-green-50 border-green-200'
                        : 'text-[#667085] bg-[#F2F4F7] border-[#E4E7EC]'
                    } disabled:opacity-60`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {r.externalWebhook ? 'Locked (External)' : r.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                  <button
                    onClick={() => runDryTest(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
                  >
                    <Play className="w-3 h-3" /> Chạy thử
                  </button>
                  <button
                    onClick={() => runDryTest(r, `${r.id}-STATIC-IDEM`)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#344054] border border-[#E4E7EC] rounded-md hover:border-[#155EEF]"
                  >
                    <RotateCcw className="w-3 h-3" /> Test trùng lặp
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Lịch sử chạy thử ({logs.length})</h2>
          {logs.length > 0 && (
            <button onClick={() => setLogs([])} className="text-xs text-[#667085] hover:text-[#DC2626]">
              Xóa nhật ký phiên
            </button>
          )}
        </div>
        {logs.length === 0 ? (
          <p className="p-6 text-xs text-[#667085] text-center">
            Chưa có lượt chạy thử nào trong phiên này. Nhấn &ldquo;Chạy thử&rdquo; hoặc &ldquo;Test trùng lặp&rdquo; để kiểm chứng idempotency và loop guard.
          </p>
        ) : (
          <ul className="divide-y divide-[#E4E7EC] dark:divide-slate-800 text-xs">
            {logs.map((l) => (
              <li key={l.id} className="p-3.5 flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#081B33] dark:text-white inline-flex items-center gap-1.5">
                    {l.status === 'simulated_ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                    )}
                    <span className="font-mono">{l.ruleId}</span> · {l.triggerEvent} · <span className="font-mono text-[#667085]">{l.status}</span>
                  </p>
                  <p className="text-[#344054] dark:text-slate-300">{l.message}</p>
                </div>
                <span className="text-[11px] font-mono text-[#667085]">{l.executedAt}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
