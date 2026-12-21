import React, { useState } from 'react';
import { Check, Printer, Send, Plus } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatDate, formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { A4DocumentModal, type A4DocumentData } from '../../components/common/A4DocumentModal';

export const CustomerQuotationsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const convert = useNexoStore((s) => s.convertQuotationToOrder);
  const updateStatus = useNexoStore((s) => s.updateQuotationStatus);
  const [doc, setDoc] = useState<A4DocumentData | null>(null);

  const activeRole = useNexoStore((s) => s.activeRole);
  const users = useNexoStore((s) => s.db.users);
  const list = activeOrgId
    ? db.quotations.filter(
        (q) =>
          q.organizationId === activeOrgId &&
          (activeRole === 'admin' ||
            activeRole === 'super_admin' ||
            activeRole === 'finance' ||
            activeRole === 'sales_executive' ||
            users.some((u) => u.role === activeRole && u.organizationIds.includes(activeOrgId)))
      )
    : [];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Báo giá ({list.length})</h1>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[740px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3 font-semibold">Mã BG</th>
              <th className="p-3 font-semibold">Tiêu đề</th>
              <th className="p-3 font-semibold text-right">Tổng tiền</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {list.map((q) => (
              <tr key={q.id}>
                <td className="p-3 font-mono font-semibold text-[#155EEF]">{q.code}</td>
                <td className="p-3 font-medium text-[#101828] dark:text-white">{q.title}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold">{formatMoney(q.totalAmount)}</td>
                <td className="p-3"><StatusText status={q.quoteStatus} /></td>
                <td className="p-3 text-right whitespace-nowrap space-x-2">
                  <button
                    onClick={() =>
                      setDoc({
                        docType: 'BÁO GIÁ DỊCH VỤ (DEMO)',
                        docNumber: q.code,
                        date: q.createdAt,
                        title: q.title,
                        customerName: q.customerName,
                        customerEmail: q.customerEmail,
                        items: q.items.map((it) => ({
                          name: it.name,
                          detail: it.description,
                          qty: it.quantity,
                          unitPrice: it.unitPrice,
                          setupFee: it.setupFee,
                          total: (it.unitPrice + it.setupFee) * it.quantity,
                        })),
                        subtotal: q.subtotal,
                        discount: q.discountTotal,
                        taxRate: q.taxRate,
                        taxAmount: q.taxAmount,
                        total: q.totalAmount,
                        notes: q.notes,
                        terms: q.terms,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E4E7EC] dark:border-slate-700 rounded"
                  >
                    <Printer className="w-3 h-3" /> PDF A4
                  </button>
                  {(q.quoteStatus === 'sent' || q.quoteStatus === 'draft') && (
                    <button onClick={() => updateStatus(q.id, 'approved')} className="px-2.5 py-1 bg-[#16A34A] text-white rounded font-medium">Duyệt</button>
                  )}
                  {(q.quoteStatus === 'approved' || q.quoteStatus === 'sent') && (
                    <button onClick={() => convert(q.id)} className="px-2.5 py-1 bg-[#155EEF] text-white rounded font-medium">Tạo đơn hàng</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <A4DocumentModal doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
};

export const CustomerProjectsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const approve = useNexoStore((s) => s.approveProjectItem);
  const comment = useNexoStore((s) => s.addProjectComment);

  const list = db.projects.filter((p) => p.organizationId === activeOrgId);
  const [selectedId, setSelectedId] = useState(list[0]?.id || '');
  const [note, setNote] = useState('');
  const active = list.find((p) => p.id === selectedId) || list[0];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Dự án triển khai ({list.length})</h1>
      {!active ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-10 text-center text-sm text-[#667085]">Chưa có dự án cho doanh nghiệp này.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-2">
            {list.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`w-full text-left p-4 rounded-lg border ${active.id === p.id ? 'border-[#155EEF] bg-[#EFF5FF]/60 dark:bg-slate-800' : 'border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]'}`}
              >
                <p className="text-[11px] font-mono text-[#667085]">{p.code} · {p.stage}</p>
                <p className="text-sm font-bold text-[#081B33] dark:text-white mt-1">{p.name}</p>
                <div className="mt-2 h-1.5 bg-[#E4E7EC] dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-[#155EEF]" style={{ width: `${p.progress}%` }} />
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6 space-y-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E7EC] dark:border-slate-800">
              <div>
                <p className="text-xs font-mono text-[#155EEF]">{active.code} · PM: {active.projectManager}</p>
                <h2 className="text-lg font-bold text-[#081B33] dark:text-white mt-0.5">{active.name}</h2>
              </div>
              <span className="text-sm font-bold font-mono">{active.progress}%</span>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#667085] mb-2">Milestones</h3>
              <div className="space-y-2 text-xs">
                {active.milestones.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-2.5 bg-[#F7F9FC] dark:bg-slate-800/60 rounded">
                    <span className="flex items-center gap-2"><Check className={`w-3.5 h-3.5 ${m.done ? 'text-[#16A34A]' : 'text-slate-300'}`} /> {m.title}</span>
                    <span className="font-mono text-[#667085]">{formatDate(m.dueDate)}</span>
                  </div>
                ))}
              </div>
            </div>

            {active.approvals.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-[#667085] mb-2">Phê duyệt & Nghiệm thu</h3>
                {active.approvals.map((ap) => (
                  <div key={ap.id} className="p-3.5 border border-[#E4E7EC] dark:border-slate-700 rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#101828] dark:text-white">{ap.title} ({ap.version})</p>
                      <StatusText status={ap.status} />
                    </div>
                    {ap.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => approve(active.id, ap.id, 'approved', 'Khách hàng xác nhận duyệt (Demo)')} className="px-3 py-1.5 bg-[#16A34A] text-white rounded font-semibold">Duyệt</button>
                        <button onClick={() => approve(active.id, ap.id, 'revision_requested', 'Cần điều chỉnh thêm (Demo)')} className="px-3 py-1.5 border border-[#F59E0B] text-[#D97706] rounded font-semibold">Yêu cầu sửa</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-[#667085] mb-2">Trao đổi dự án</h3>
              <div className="space-y-2 mb-3">
                {active.comments.map((c) => (
                  <div key={c.id} className="p-3 bg-[#F7F9FC] dark:bg-slate-800/60 rounded text-xs">
                    <p className="font-semibold text-[#101828] dark:text-white">{c.author} · <span className="font-normal text-[#667085]">{formatDate(c.createdAt)}</span></p>
                    <p className="mt-1">{c.text}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; comment(active.id, note); setNote(''); }}
                className="flex gap-2"
              >
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Gửi bình luận cho đội dự án..." className="flex-1 px-3 py-2 text-xs border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
                <button type="submit" className="px-3 py-2 bg-[#155EEF] text-white rounded-md"><Send className="w-3.5 h-3.5" /></button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomerMarketingPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const updateContentStatus = useNexoStore((s) => s.updateContentStatus);

  const campaigns = db.campaigns.filter((c) => c.organizationId === activeOrgId);
  const contents = db.contents.filter((c) => c.organizationId === activeOrgId);

  const totalSpend = campaigns.reduce((s, c) => s + c.mediaSpend, 0);
  const totalFee = campaigns.reduce((s, c) => s + c.serviceFee, 0);
  const totalLeads = campaigns.reduce((s, c) => s + c.leads, 0);
  const totalRev = campaigns.reduce((s, c) => s + c.revenue, 0);
  const roas = totalSpend > 0 ? totalRev / totalSpend : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Marketing Dashboard &amp; Duyệt nội dung</h1>
        <p className="text-xs text-[#667085] mt-1">Dữ liệu mô phỏng (Demo) — Tách rõ ngân sách Media Spend khỏi phí dịch vụ quản lý.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4"><p className="text-xs text-[#667085]">Media Spend (Ads)</p><p className="text-lg font-bold font-mono tabular-nums mt-1">{formatMoney(totalSpend)}</p></div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4"><p className="text-xs text-[#667085]">Phí dịch vụ Marketing</p><p className="text-lg font-bold font-mono tabular-nums mt-1">{formatMoney(totalFee)}</p></div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4"><p className="text-xs text-[#667085]">Tổng Leads (Demo)</p><p className="text-lg font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{totalLeads}</p></div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4"><p className="text-xs text-[#667085]">ROAS ước tính</p><p className="text-lg font-bold font-mono tabular-nums mt-1 text-[#16A34A]">{roas.toFixed(2)}x</p></div>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg divide-y divide-[#E4E7EC] dark:divide-slate-800">
        <div className="p-4 font-bold text-sm text-[#081B33] dark:text-white">Nội dung cần phê duyệt ({contents.length})</div>
        {contents.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#667085]">Chưa có nội dung cho doanh nghiệp này.</p>
        ) : (
          contents.map((c) => (
            <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="text-[#667085]">{c.code} · {c.channel} · {c.contentType} · v{c.version}</p>
                <p className="font-semibold text-sm text-[#101828] dark:text-white mt-0.5">{c.title}</p>
                <p className="text-[#667085] mt-0.5 line-clamp-2">{c.caption}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <StatusText status={c.approvalStatus} />
                {c.approvalStatus !== 'Approved' && (
                  <>
                    <button onClick={() => updateContentStatus(c.id, 'Approved', 'Khách hàng đã phê duyệt (Demo)')} className="px-3 py-1.5 bg-[#16A34A] text-white rounded font-semibold">Phê duyệt</button>
                    <button onClick={() => updateContentStatus(c.id, 'Revision', 'Khách hàng yêu cầu chỉnh sửa câu chữ')} className="px-3 py-1.5 border border-[#F59E0B] text-[#D97706] rounded font-semibold">Yêu cầu sửa</button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const CustomerTicketsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const createTicket = useNexoStore((s) => s.createTicket);
  const replyTicket = useNexoStore((s) => s.replyTicket);
  const rateTicket = useNexoStore((s) => s.rateTicket);

  const list = db.tickets.filter((t) => t.organizationId === activeOrgId);
  const [selectedId, setSelectedId] = useState(list[0]?.id || '');
  const [showNew, setShowNew] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [form, setForm] = useState({ subject: '', department: 'Technical' as const, category: 'Hosting', priority: 'Normal' as const, description: '' });

  const active = list.find((t) => t.id === selectedId) || list[0];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Support Tickets ({list.length})</h1>
        <button onClick={() => setShowNew((o) => !o)} className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
          <Plus className="w-3.5 h-3.5" /> Tạo Ticket mới
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.subject.trim() || !form.description.trim()) return;
            const created = createTicket(form);
            setSelectedId(created.id);
            setForm({ subject: '', department: 'Technical', category: 'Hosting', priority: 'Normal', description: '' });
            setShowNew(false);
          }}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg p-5 space-y-3 text-xs"
        >
          <input required placeholder="Tiêu đề vấn đề..." value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value as 'Technical' })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800">
              <option value="Technical">Kỹ thuật</option>
              <option value="Billing">Thanh toán</option>
              <option value="Sales">Kinh doanh</option>
              <option value="Marketing">Marketing</option>
              <option value="Project">Dự án</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as 'Normal' })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800">
              <option value="Low">Low</option>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <textarea required rows={3} placeholder="Mô tả chi tiết..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Gửi Ticket</button>
        </form>
      )}

      {active && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-2">
            {list.map((t) => (
              <button key={t.id} onClick={() => setSelectedId(t.id)} className={`w-full text-left p-3.5 rounded-lg border text-xs ${active.id === t.id ? 'border-[#155EEF] bg-[#EFF5FF]/60 dark:bg-slate-800' : 'border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]'}`}>
                <div className="flex justify-between">
                  <span className="font-mono text-[#667085]">{t.code}</span>
                  <StatusText status={t.ticketStatus} />
                </div>
                <p className="font-semibold text-[#081B33] dark:text-white mt-1 line-clamp-2">{t.subject}</p>
              </button>
            ))}
          </div>
          <div className="lg:col-span-8 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="pb-3 border-b border-[#E4E7EC] dark:border-slate-800 flex flex-wrap justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#667085]">{active.code} · SLA {active.slaHours}h · Phụ trách: {active.assignedAgent}</p>
                <h2 className="text-base font-bold text-[#081B33] dark:text-white">{active.subject}</h2>
              </div>
              <StatusText status={active.ticketStatus} />
            </div>

            <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
              {active.messages.filter((m) => !m.isInternalNote).map((m) => (
                <div key={m.id} className={`p-3 rounded-md text-xs ${m.role === 'customer' ? 'bg-[#EFF5FF] dark:bg-slate-800' : 'bg-[#F7F9FC] dark:bg-slate-800/50 border border-[#E4E7EC] dark:border-slate-700'}`}>
                  <p className="font-semibold text-[#101828] dark:text-white">{m.author} · <span className="font-normal text-[#667085]">{formatDate(m.createdAt)}</span></p>
                  <p className="mt-1">{m.body}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); if (!replyText.trim()) return; replyTicket(active.id, replyText, 'customer', false); setReplyText(''); }}
              className="flex gap-2"
            >
              <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Phản hồi hỗ trợ..." className="flex-1 px-3 py-2 text-xs border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
              <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white text-xs font-semibold rounded-md">Gửi</button>
            </form>

            {active.ticketStatus === 'Resolved' && !active.rating && (
              <div className="pt-3 border-t border-[#E4E7EC] dark:border-slate-800 flex items-center gap-2 text-xs">
                <span>Đánh giá hỗ trợ:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} onClick={() => rateTicket(active.id, star, 'Đánh giá nhanh')} className="px-2 py-1 border border-[#E4E7EC] rounded hover:bg-[#EFF5FF]">{star}★</button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
