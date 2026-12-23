import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, RotateCcw, ShieldCheck, Workflow } from 'lucide-react';
import { CLIENT_ENV } from '../../config/env';
import { getAuthBearerHeader } from '../../services/firestoreBusinessService';

export interface AutomationRuleDef {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  enabled: boolean;
  externalWebhook: boolean;
  maxDepth: number;
  lastResult: 'idle' | 'simulated_ok' | 'blocked_external' | 'duplicate_skipped';
  category?: string;
  requiresFinancialSettlement?: boolean;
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

interface ServerTemplate {
  code: string;
  name: string;
  trigger: string;
  category: string;
  actionSummary: string;
  requiresExternalChannel: boolean;
  requiresFinancialSettlement: boolean;
  defaultEnabled: boolean;
  maxRetries: number;
}

export const AdminAutomationCenterPage: React.FC = () => {
  const [rules, setRules] = useState<AutomationRuleDef[]>([]);
  const [backendStatus, setBackendStatus] = useState<'loading' | 'ready' | 'unconfigured' | 'error'>('loading');
  const [backendNote, setBackendNote] = useState('');
  const [schedulerStatus, setSchedulerStatus] = useState<string>('not_configured');
  const [seenKeys] = useState<Set<string>>(() => new Set<string>());
  const [logs, setLogs] = useState<AutomationExecutionLog[]>([]);
  const [testDepth, setTestDepth] = useState(1);
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [runningBatch, setRunningBatch] = useState(false);
  const [queueCounts, setQueueCounts] = useState({ events: 0, executions: 0, failures: 0 });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Always load canonical 20 templates (WF001-WF020)
        const tplRes = await fetch('/api/ops?action=automation_templates', { cache: 'no-store' });
        const tplJson = tplRes.ok
          ? ((await tplRes.json()) as { data?: { templates?: ServerTemplate[]; schedulerStatus?: string } })
          : null;
        const templates = tplJson?.data?.templates || [];
        if (tplJson?.data?.schedulerStatus) {
          setSchedulerStatus(tplJson.data.schedulerStatus);
        }

        // Attempt to hydrate persisted rules from authenticated Firestore API
        const headers = await getAuthBearerHeader();
        const stateRes = await fetch('/api/ops?action=automation', { cache: 'no-store', headers });
        if (cancelled) return;

        let persistedMap = new Map<string, boolean>();
        if (stateRes.status === 503) {
          setBackendStatus('unconfigured');
          setBackendNote('Cơ sở dữ liệu máy chủ (Firebase Admin SDK) chưa được cấu hình IAM. Thay đổi rule chưa thể lưu bền vững vào Firestore.');
        } else if (!stateRes.ok) {
          setBackendStatus('error');
          setBackendNote(`Không tải được trạng thái rule đã lưu từ máy chủ (HTTP ${stateRes.status}). Hiển thị 20 mẫu WF001–WF020 ở chế độ chỉ đọc/dry-run.`);
        } else {
          const stateJson = (await stateRes.json()) as {
            data?: {
              rules?: Array<{ code?: string; enabled?: boolean }>;
              events?: Array<unknown>;
              executions?: Array<unknown>;
              failures?: Array<unknown>;
            };
          };
          for (const r of stateJson.data?.rules || []) {
            if (r.code) persistedMap.set(r.code, Boolean(r.enabled));
          }
          setQueueCounts({
            events: stateJson.data?.events?.length || 0,
            executions: stateJson.data?.executions?.length || 0,
            failures: stateJson.data?.failures?.length || 0,
          });
          setBackendStatus('ready');
          setBackendNote('Đã kết nối Firestore thật cho Automation Rules, Events Outbox & Versions.');
        }

        setRules(
          templates.map((t) => ({
            id: t.code,
            name: t.name,
            trigger: t.trigger,
            condition: t.actionSummary,
            action: t.requiresFinancialSettlement
              ? 'financial_locked'
              : t.requiresExternalChannel
                ? 'external_channel_locked'
                : 'internal_workflow',
            enabled: persistedMap.has(t.code) ? Boolean(persistedMap.get(t.code)) : t.defaultEnabled,
            externalWebhook: t.requiresExternalChannel || t.requiresFinancialSettlement,
            requiresFinancialSettlement: t.requiresFinancialSettlement,
            category: t.category,
            maxDepth: 3,
            lastResult: t.requiresExternalChannel || t.requiresFinancialSettlement ? 'blocked_external' : 'idle',
          }))
        );
      } catch {
        if (!cancelled) {
          setBackendStatus('error');
          setBackendNote('Không thể kết nối /api/ops?action=automation_templates.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const runManualBatch = async () => {
    if (backendStatus !== 'ready') {
      setBackendNote('Chưa kết nối Firestore Admin SDK nên không thể chạy batch sự kiện thật.');
      return;
    }
    setRunningBatch(true);
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch('/api/ops?action=automation_run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ batchSize: 10 }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: { scanned?: number; completed?: number; skipped?: number; deadLetter?: number };
      };
      if (!res.ok) {
        setBackendNote(json.message || `Chạy batch thất bại (HTTP ${res.status}).`);
        return;
      }
      const d = json.data || {};
      setBackendNote(
        `Đã xử lý batch thủ công: quét ${d.scanned ?? 0} · hoàn tất ${d.completed ?? 0} · bỏ qua ${d.skipped ?? 0} · DLQ ${d.deadLetter ?? 0}.`
      );
    } finally {
      setRunningBatch(false);
    }
  };

  const toggleRule = async (rule: AutomationRuleDef) => {
    if (rule.externalWebhook && !CLIENT_ENV.isDemo) return;
    const nextEnabled = !rule.enabled;
    if (backendStatus !== 'ready') {
      setBackendNote('Không thể lưu bền vững khi DB chưa kết nối; giữ nguyên trạng thái gốc để tránh báo thành công giả.');
      return;
    }
    setSavingCode(rule.id);
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch('/api/ops?action=automation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ code: rule.id, enabled: nextEnabled }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { message?: string };
        setBackendNote(err.message || `Lưu thất bại (HTTP ${res.status}).`);
        return;
      }
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, enabled: nextEnabled } : r)));
    } finally {
      setSavingCode(null);
    }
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
      prev.map((r) =>
        r.id === rule.id ? { ...r, lastResult: outcome.status === 'loop_blocked' ? 'duplicate_skipped' : outcome.status } : r
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <Workflow className="w-4 h-4" /> Business Automation Center ({CLIENT_ENV.version})
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            20 Mẫu Tự động hóa Quy trình (WF001–WF020)
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Events: <strong className="font-mono">{queueCounts.events}</strong> · Executions: <strong className="font-mono">{queueCounts.executions}</strong> · DLQ: <strong className="font-mono">{queueCounts.failures}</strong> · Scheduler: <strong className="font-mono">{schedulerStatus}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => { void runManualBatch(); }}
            disabled={runningBatch || backendStatus !== 'ready'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#081B33] hover:bg-[#155EEF] rounded-md disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" /> {runningBatch ? 'Đang chạy...' : 'Chạy sự kiện đến hạn'}
          </button>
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
        <div className="space-y-1">
          <p>
            <strong>Chế độ Pre-Commercial:</strong> Mọi kênh gửi ngoài (Email, SMS, Zalo ZNS, n8n) và tự động quyết toán/chi trả (<code>REAL_PAYOUT_ENABLED=false</code>, <code>AUTO_SETTLEMENT_ENABLED=false</code>) đều bị khóa ở tầng thực thi.
          </p>
          {backendNote && <p><strong>Trạng thái lưu trữ:</strong> {backendNote}</p>}
        </div>
      </div>

      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[820px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-[#667085]">
            <tr>
              <th className="p-3.5">Rule / Mã ({rules.length})</th>
              <th className="p-3.5">Trigger</th>
              <th className="p-3.5">Hành động &amp; Guardrail</th>
              <th className="p-3.5">Trạng thái</th>
              <th className="p-3.5 text-right">Kiểm thử Dry-Run</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {rules.map((r) => (
              <tr key={r.id}>
                <td className="p-3.5">
                  <p className="font-bold text-[#081B33] dark:text-white">{r.name}</p>
                  <p className="font-mono text-[11px] text-[#667085]">{r.id} · {r.category || 'OPS'}</p>
                </td>
                <td className="p-3.5 font-mono text-[#155EEF]">{r.trigger}</td>
                <td className="p-3.5">
                  <p className="text-[11px] text-[#344054] dark:text-slate-300">{r.condition}</p>
                  <p className="text-[11px] text-[#667085]">maxDepth={r.maxDepth}</p>
                </td>
                <td className="p-3.5">
                  <button
                    onClick={() => { void toggleRule(r); }}
                    disabled={(r.externalWebhook && !CLIENT_ENV.isDemo) || savingCode === r.id}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border ${
                      r.enabled
                        ? 'text-[#166534] bg-green-50 border-green-200'
                        : 'text-[#667085] bg-[#F2F4F7] border-[#E4E7EC]'
                    } disabled:opacity-60`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {r.requiresFinancialSettlement
                      ? 'Locked (Finance)'
                      : r.externalWebhook
                        ? 'Locked (External)'
                        : savingCode === r.id
                          ? 'Saving...'
                          : r.enabled
                            ? 'Enabled'
                            : 'Disabled'}
                  </button>
                </td>
                <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                  <button
                    onClick={() => runDryTest(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
                  >
                    <Play className="w-3 h-3" /> Dry-Run
                  </button>
                  <button
                    onClick={() => runDryTest(r, `${r.id}-STATIC-IDEM`)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#344054] border border-[#E4E7EC] rounded-md hover:border-[#155EEF]"
                  >
                    <RotateCcw className="w-3 h-3" /> Test trùng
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
            Chưa có lượt chạy thử nào trong phiên này. Nhấn &ldquo;Dry-Run&rdquo; hoặc &ldquo;Test trùng&rdquo; để kiểm chứng idempotency và loop guard.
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
