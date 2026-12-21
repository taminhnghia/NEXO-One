import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatDate, formatMoney, genId } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import type { LeadStage } from '../../types';

export const WorkspaceDashboardPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const openTickets = db.tickets.filter((t) => t.ticketStatus !== 'Closed' && t.ticketStatus !== 'Resolved').length;
  const activeLeads = db.leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost').length;
  const pendingContents = db.contents.filter((c) => c.approvalStatus === 'Revision' || c.approvalStatus === 'Draft').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Employee Workspace</h1>
        <p className="text-xs text-[#667085] mt-1">Không gian làm việc nội bộ: CRM Pipeline, dự án, ticket SLA và sản xuất nội dung Marketing.</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5"><p className="text-xs text-[#667085]">Leads đang xử lý</p><p className="text-2xl font-bold font-mono mt-1">{activeLeads}</p></div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5"><p className="text-xs text-[#667085]">Dự án đang chạy</p><p className="text-2xl font-bold font-mono mt-1">{db.projects.length}</p></div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5"><p className="text-xs text-[#667085]">Ticket cần phản hồi</p><p className="text-2xl font-bold font-mono mt-1 text-[#D97706]">{openTickets}</p></div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5"><p className="text-xs text-[#667085]">Nội dung cần sửa/nháp</p><p className="text-2xl font-bold font-mono mt-1 text-[#155EEF]">{pendingContents}</p></div>
      </div>
    </div>
  );
};

export const WorkspaceCrmPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const updateLeadStage = useNexoStore((s) => s.updateLeadStage);
  const convertLead = useNexoStore((s) => s.convertLeadToCustomer);
  const createQuotation = useNexoStore((s) => s.createQuotation);
  const [view, setView] = useState<'kanban' | 'table'>('kanban');

  const stages: LeadStage[] = ['New Lead', 'Contacted', 'Qualified', 'Consultation', 'Proposal', 'Negotiation', 'Won'];
  const quickRegs = db.v11.quickRegistrations || [];
  const pendingQuick = quickRegs.filter((r) => r.regStatus === 'pending_profile').length;
  const convertedQuick = quickRegs.filter((r) => r.regStatus === 'converted_customer').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">CRM Pipeline ({db.leads.length} Leads)</h1>
        <div className="inline-flex p-1 bg-white dark:bg-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md text-xs">
          <button onClick={() => setView('kanban')} className={`px-3 py-1 rounded ${view === 'kanban' ? 'bg-[#155EEF] text-white' : ''}`}>Kanban</button>
          <button onClick={() => setView('table')} className={`px-3 py-1 rounded ${view === 'table' ? 'bg-[#155EEF] text-white' : ''}`}>Bảng</button>
        </div>
      </div>

      {quickRegs.length > 0 && (
        <div className="p-3.5 bg-[#EFF5FF] border border-[#BFDBFE] rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs text-[#081B33]">
          <span>
            <strong>Phễu Đăng ký 1 chạm:</strong> {pendingQuick} hồ sơ chờ khai báo thông tin · {convertedQuick} đã trở thành khách hàng.
          </span>
          <Link to="/quick-register" className="font-semibold text-[#155EEF] hover:underline">
            Xem danh sách QREG →
          </Link>
        </div>
      )}

      {view === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {stages.map((st) => {
            const items = db.leads.filter((l) => l.stage === st);
            return (
              <div key={st} className="w-[240px] shrink-0 bg-[#F7F9FC] dark:bg-slate-900 border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-3 space-y-2.5">
                <div className="flex justify-between text-xs font-bold text-[#081B33] dark:text-white">
                  <span>{st}</span>
                  <span className="font-mono text-[#667085]">{items.length}</span>
                </div>
                <div className="space-y-2 max-h-[520px] overflow-y-auto">
                  {items.slice(0, 8).map((l) => (
                    <div key={l.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded p-2.5 text-xs space-y-1.5">
                      <p className="font-semibold text-[#101828] dark:text-white">{l.companyName}</p>
                      <p className="text-[#667085]">{l.interest}</p>
                      <p className="font-mono font-semibold text-[#155EEF]">{formatMoney(l.estimatedValue)}</p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {st !== 'Won' && (
                          <button onClick={() => updateLeadStage(l.id, stages[Math.min(stages.length - 1, stages.indexOf(st) + 1)])} className="px-2 py-0.5 bg-[#EFF5FF] text-[#155EEF] rounded text-[11px]">Tiếp →</button>
                        )}
                        <button
                          onClick={() => createQuotation({
                            title: `Báo giá ${l.interest} - ${l.companyName}`,
                            customerName: l.companyName,
                            customerEmail: l.email,
                            leadId: l.id,
                            items: [{ id: genId('QI'), name: l.interest, description: 'Từ CRM Lead', quantity: 1, unitPrice: l.estimatedValue, setupFee: 0, billingCycle: 'project', discount: 0 }],
                          })}
                          className="px-2 py-0.5 border border-[#E4E7EC] rounded text-[11px]"
                        >
                          Báo giá
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                <th className="p-3 font-semibold">Khách hàng / Công ty</th>
                <th className="p-3 font-semibold">Nhu cầu</th>
                <th className="p-3 font-semibold text-right">Giá trị dự kiến</th>
                <th className="p-3 font-semibold">Giai đoạn</th>
                <th className="p-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {db.leads.slice(0, 25).map((l) => (
                <tr key={l.id}>
                  <td className="p-3"><p className="font-semibold">{l.companyName}</p><p className="text-[#667085]">{l.name} · {l.email}</p></td>
                  <td className="p-3">{l.interest}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(l.estimatedValue)}</td>
                  <td className="p-3"><StatusText status={l.stage} /></td>
                  <td className="p-3 text-right">
                    {!l.convertedCustomerId && (
                      <button onClick={() => convertLead(l.id)} className="px-2.5 py-1 bg-[#155EEF] text-white rounded">Chuyển thành KH</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const WorkspaceTicketsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const replyTicket = useNexoStore((s) => s.replyTicket);
  const updateStatus = useNexoStore((s) => s.updateTicketStatus);
  const [selectedId, setSelectedId] = useState(db.tickets[0]?.id || '');
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const active = db.tickets.find((t) => t.id === selectedId) || db.tickets[0];
  if (!active) return null;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Support Desk (SLA &amp; Ghi chú nội bộ)</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-2 max-h-[560px] overflow-y-auto">
          {db.tickets.map((t) => (
            <button key={t.id} onClick={() => setSelectedId(t.id)} className={`w-full text-left p-3.5 rounded-lg border text-xs ${active.id === t.id ? 'border-[#155EEF] bg-[#EFF5FF]/60 dark:bg-slate-800' : 'border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]'}`}>
              <div className="flex justify-between"><span className="font-mono text-[#667085]">{t.code} · {t.priority}</span><StatusText status={t.ticketStatus} /></div>
              <p className="font-semibold text-[#101828] dark:text-white mt-1 line-clamp-2">{t.subject}</p>
              <p className="text-[#667085] mt-0.5">{t.customerName}</p>
            </button>
          ))}
        </div>
        <div className="lg:col-span-8 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
          <div className="flex flex-wrap justify-between gap-2 pb-3 border-b border-[#E4E7EC] dark:border-slate-800">
            <div><p className="font-mono text-[#667085]">{active.code} · SLA {active.slaHours}h</p><h2 className="text-base font-bold text-[#081B33] dark:text-white">{active.subject}</h2></div>
            <div className="flex gap-1.5">
              <button onClick={() => updateStatus(active.id, 'In Progress')} className="px-2.5 py-1 border border-[#E4E7EC] rounded">Đang xử lý</button>
              <button onClick={() => updateStatus(active.id, 'Resolved')} className="px-2.5 py-1 bg-[#16A34A] text-white rounded font-semibold">Đã giải quyết</button>
            </div>
          </div>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {active.messages.map((m) => (
              <div key={m.id} className={`p-3 rounded-md ${m.isInternalNote ? 'bg-[#FFFBEB] border border-amber-200 text-[#92400E]' : m.role === 'staff' ? 'bg-[#EFF5FF] dark:bg-slate-800' : 'bg-[#F7F9FC] dark:bg-slate-800/40'}`}>
                <p className="font-semibold">{m.author} {m.isInternalNote && '(Ghi chú nội bộ)'} · <span className="font-normal opacity-75">{formatDate(m.createdAt)}</span></p>
                <p className="mt-1">{m.body}</p>
              </div>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (!body.trim()) return; replyTicket(active.id, body, 'staff', isInternal); setBody(''); }} className="space-y-2">
            <label className="inline-flex items-center gap-2 text-[#92400E]"><input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} /> Gửi dưới dạng ghi chú nội bộ (khách hàng không thấy)</label>
            <div className="flex gap-2">
              <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Nhập phản hồi..." className="flex-1 px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
              <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Gửi</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export const WorkspaceTasksPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const moveTask = useNexoStore((s) => s.moveTaskColumn);
  const cols: { key: 'todo' | 'in_progress' | 'review' | 'done'; label: string }[] = [
    { key: 'todo', label: 'Cần làm' },
    { key: 'in_progress', label: 'Đang thực hiện' },
    { key: 'review', label: 'Kiểm duyệt' },
    { key: 'done', label: 'Hoàn thành' },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Task Kanban ({db.tasks.length})</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cols.map((col) => {
          const items = db.tasks.filter((t) => t.column === col.key);
          return (
            <div key={col.key} className="bg-[#F7F9FC] dark:bg-slate-900 border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-3 space-y-2.5">
              <div className="flex justify-between text-xs font-bold"><span>{col.label}</span><span className="font-mono text-[#667085]">{items.length}</span></div>
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {items.slice(0, 10).map((t) => (
                  <div key={t.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded p-3 text-xs space-y-1.5">
                    <p className="font-semibold text-[#101828] dark:text-white">{t.title}</p>
                    <p className="text-[#667085]">{t.assignee} · {t.priority}</p>
                    {col.key !== 'done' && (
                      <button
                        onClick={() => moveTask(t.id, cols[cols.findIndex((c) => c.key === col.key) + 1].key)}
                        className="text-[#155EEF] font-medium hover:underline"
                      >
                        Chuyển cột →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const WorkspaceMarketingPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const updateContent = useNexoStore((s) => s.updateContentStatus);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCaption, setDraftCaption] = useState('');

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Sản xuất Nội dung Marketing</h1>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg divide-y divide-[#E4E7EC] dark:divide-slate-800">
        {db.contents.slice(0, 15).map((c) => (
          <div key={c.id} className="p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[#667085]">{c.code} · {c.channel} · Phiên bản v{c.version}</p>
                <p className="font-bold text-sm text-[#101828] dark:text-white">{c.title}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusText status={c.approvalStatus} />
                <button onClick={() => { setEditingId(c.id); setDraftCaption(c.caption); }} className="px-2.5 py-1 border border-[#E4E7EC] rounded">Cập nhật bản mới</button>
                <button onClick={() => updateContent(c.id, 'Customer Review', 'Gửi lại khách hàng duyệt')} className="px-2.5 py-1 bg-[#155EEF] text-white rounded font-medium">Gửi khách duyệt</button>
              </div>
            </div>
            {editingId === c.id ? (
              <div className="flex gap-2 pt-1">
                <input value={draftCaption} onChange={(e) => setDraftCaption(e.target.value)} className="flex-1 px-3 py-1.5 border border-[#E4E7EC] rounded bg-transparent" />
                <button onClick={() => { updateContent(c.id, 'Customer Review', 'Nhân viên cập nhật nội dung mới', draftCaption); setEditingId(null); }} className="px-3 py-1.5 bg-[#16A34A] text-white rounded font-semibold">Lưu v{c.version + 1} & Gửi</button>
              </div>
            ) : (
              <p className="text-[#667085]">{c.caption}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
