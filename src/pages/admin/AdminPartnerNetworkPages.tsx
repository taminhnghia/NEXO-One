import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { calculateProjectProfitability } from '../../services/paymentService';
import { matchPartnersForJob } from '../../services/partnerMatchingService';
import { formatDate, formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import type { CommissionRule } from '../../types/v11';

export const AdminPartnerDashboardPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const profiles = db.v11.partnerProfiles;
  const totalCommissionPending = profiles.reduce((s, p) => s + p.pendingBalance, 0);
  const totalPayable = profiles.reduce((s, p) => s + p.availableBalance + p.reservedBalance, 0);
  const byTypeMap: Record<string, number> = {};
  profiles.forEach((p) => {
    const key = p.partnerTypes[0];
    byTypeMap[key] = (byTypeMap[key] || 0) + 1;
  });
  const chartData = Object.entries(byTypeMap).map(([name, count]) => ({ name, count }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Partner Network — Executive Dashboard</h1>
        <p className="text-xs text-[#667085] mt-1">Số liệu tổng hợp trực tiếp từ hồ sơ đối tác, Lead, Work Order và sổ cái Demo V1.1.</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Tổng đối tác (Profiles)', profiles.length],
          ['Hồ sơ chờ duyệt', db.v11.partnerApplications.filter((a) => a.applicationStatus === 'Submitted' || a.applicationStatus === 'Under Review').length],
          ['Hoa hồng chờ duyệt', formatMoney(totalCommissionPending)],
          ['Công nợ đối tác khả dụng', formatMoney(totalPayable)],
          ['Partner Leads đã đăng ký', db.v11.partnerLeadRegistrations.length],
          ['Tranh chấp Lead đang mở', db.v11.leadDisputes.filter((d) => d.disputeStatus === 'open').length],
          ['Service Jobs đang mở', db.v11.serviceJobs.filter((j) => j.jobStatus === 'open').length],
          ['Work Orders đang chạy', db.v11.workOrders.length],
        ].map(([lbl, val]) => (
          <div key={String(lbl)} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
            <p className="text-xs text-[#667085]">{lbl}</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1">{val}</p>
          </div>
        ))}
      </div>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
        <h2 className="text-sm font-bold mb-4">Phân bố đối tác theo nhóm vai trò chính (PT01–PT15)</h2>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#667085' }} />
              <YAxis tick={{ fontSize: 11, fill: '#667085' }} />
              <Tooltip />
              <Bar dataKey="count" fill="#155EEF" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export const AdminPartnerApplicationsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Thẩm định Hồ sơ Đối tác ({db.v11.partnerApplications.length})</h1>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[780px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
            <tr><th className="p-3">Mã HS</th><th className="p-3">Ứng viên</th><th className="p-3">Vai trò yêu cầu</th><th className="p-3">Trạng thái</th><th className="p-3 text-right">Thẩm định</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.v11.partnerApplications.map((a) => (
              <tr key={a.id}>
                <td className="p-3 font-mono font-semibold text-[#155EEF]">{a.code}</td>
                <td className="p-3"><p className="font-semibold">{a.applicantName}</p><p className="text-[#667085]">{a.email} · {a.province}</p></td>
                <td className="p-3 font-mono">{a.requestedTypes.join(', ')}</td>
                <td className="p-3"><StatusText status={a.applicationStatus} /></td>
                <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                  {a.applicationStatus !== 'Approved' && (
                    <button onClick={() => v11Actions.reviewPartnerApplication(a.id, 'Approved', { level: 'Registered', commissionRate: 12 })} className="px-2.5 py-1 bg-[#16A34A] text-white rounded font-medium">Duyệt &amp; Kích hoạt</button>
                  )}
                  {a.applicationStatus === 'Submitted' && (
                    <button onClick={() => v11Actions.reviewPartnerApplication(a.id, 'Under Review')} className="px-2.5 py-1 border border-[#E4E7EC] rounded">Đang thẩm định</button>
                  )}
                  {a.applicationStatus !== 'Rejected' && a.applicationStatus !== 'Approved' && (
                    <button onClick={() => v11Actions.reviewPartnerApplication(a.id, 'Rejected')} className="px-2.5 py-1 text-[#DC2626] border border-[#DC2626] rounded">Từ chối</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminCommissionRulesPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const [simAmt, setSimAmt] = useState(20000000);
  const [simRuleId, setSimRuleId] = useState(db.v11.commissionRules[0]?.id || '');
  const rule = db.v11.commissionRules.find((r) => r.id === simRuleId) || db.v11.commissionRules[0];

  const updateRate = (r: CommissionRule, newRate: number) => {
    v11Actions.saveCommissionRule({ ...r, newRate });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Chính sách Hoa hồng &amp; Commission Simulator</h1>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs items-end">
        <div>
          <label className="font-semibold">Chọn nhóm dịch vụ</label>
          <select value={simRuleId} onChange={(e) => setSimRuleId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md bg-white dark:bg-slate-900">
            {db.v11.commissionRules.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div>
          <label className="font-semibold">Doanh thu thuần chưa VAT (VND)</label>
          <input type="number" value={simAmt} onChange={(e) => setSimAmt(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md bg-transparent" />
        </div>
        <div className="p-3 bg-[#EFF5FF] rounded-md">
          <p className="text-[#1E3A8A]">Hoa hồng mô phỏng (mới / gia hạn)</p>
          <p className="font-mono font-bold text-sm text-[#155EEF] mt-0.5">
            {formatMoney(Math.round((simAmt * (rule?.newRate || 0)) / 100))} / {formatMoney(Math.round((simAmt * (rule?.renewalRate || 0)) / 100))}
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[680px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
            <tr><th className="p-3">Nhóm dịch vụ</th><th className="p-3">Cơ sở tính</th><th className="p-3 text-right">Mới (%)</th><th className="p-3 text-right">Gia hạn (%)</th><th className="p-3 text-right">Biên tối thiểu</th><th className="p-3">Điều chỉnh</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.v11.commissionRules.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-semibold">{r.name}</td>
                <td className="p-3 font-mono">{r.baseType}</td>
                <td className="p-3 text-right font-mono font-semibold text-[#155EEF]">{r.newRate}%</td>
                <td className="p-3 text-right font-mono text-[#00B8A9]">{r.renewalRate}%</td>
                <td className="p-3 text-right font-mono">{r.minGrossMarginPercent}%</td>
                <td className="p-3 space-x-1">
                  <button onClick={() => updateRate(r, Math.max(0, r.newRate - 1))} className="px-2 py-0.5 border border-[#E4E7EC] rounded">-1%</button>
                  <button onClick={() => updateRate(r, Math.min(40, r.newRate + 1))} className="px-2 py-0.5 border border-[#E4E7EC] rounded">+1%</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminServiceNetworkPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const [selectedJobId, setSelectedJobId] = useState(db.v11.serviceJobs[0]?.id || '');
  const selectedJob = db.v11.serviceJobs.find((j) => j.id === selectedJobId) || db.v11.serviceJobs[0];
  const matches = useMemo(
    () => (selectedJob ? matchPartnersForJob(selectedJob, db.v11.partnerProfiles, db.v11.matchingWeights).slice(0, 6) : []),
    [selectedJob, db.v11.partnerProfiles, db.v11.matchingWeights]
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Service Network — Matching Engine, Proposals &amp; Dual Acceptance</h1>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold">Gợi ý đối tác theo trọng số (Skill 30% · Exp 15% · Rating 15% · Avail 15% · Budget 10% · On-time 10% · Loc 5%)</h2>
          <select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="px-3 py-1.5 text-xs border border-[#E4E7EC] rounded-md bg-white dark:bg-slate-900">
            {db.v11.serviceJobs.map((j) => <option key={j.id} value={j.id}>{j.code} — {j.title}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {matches.map((m) => (
            <div key={m.partner.id} className="p-4 border border-[#E4E7EC] dark:border-slate-800 rounded-md space-y-1.5">
              <div className="flex justify-between">
                <span className="font-mono text-[#155EEF]">{m.partner.code}</span>
                <span className="font-mono font-bold text-[#16A34A]">Match {m.score}/100</span>
              </div>
              <p className="font-bold text-[#081B33] dark:text-white">{m.partner.displayName}</p>
              <p className="text-[#667085]">{m.reasons.join(' · ')}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Proposals */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] font-bold text-sm">Đề xuất nhận việc (Proposals — {db.v11.jobProposals.length})</div>
        <table className="w-full text-xs text-left min-w-[700px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]"><tr><th className="p-3">Mã</th><th className="p-3">Công việc</th><th className="p-3">Đối tác</th><th className="p-3 text-right">Báo giá</th><th className="p-3">Trạng thái</th><th className="p-3 text-right">Thao tác</th></tr></thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.v11.jobProposals.slice(0, 12).map((pr) => (
              <tr key={pr.id}>
                <td className="p-3 font-mono">{pr.code}</td>
                <td className="p-3">{pr.jobTitle}</td>
                <td className="p-3">{pr.partnerName}</td>
                <td className="p-3 text-right font-mono font-semibold">{formatMoney(pr.proposedPrice)}</td>
                <td className="p-3"><StatusText status={pr.proposalStatus} /></td>
                <td className="p-3 text-right">
                  {pr.proposalStatus !== 'accepted' && (
                    <button onClick={() => v11Actions.acceptProposalAndCreateWorkOrder(pr.id)} className="px-2.5 py-1 bg-[#155EEF] text-white rounded font-medium">Chọn &amp; Tạo Work Order</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Work Orders dual acceptance */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] font-bold text-sm">Work Orders &amp; Ghi nhận công nợ đối tác ({db.v11.workOrders.length})</div>
        <table className="w-full text-xs text-left min-w-[760px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]"><tr><th className="p-3">Mã WO</th><th className="p-3">Hạng mục</th><th className="p-3">Đối tác</th><th className="p-3 text-right">Chi phí thỏa thuận</th><th className="p-3">Trạng thái</th><th className="p-3 text-right">Quy trình</th></tr></thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.v11.workOrders.map((wo) => (
              <tr key={wo.id}>
                <td className="p-3 font-mono font-semibold text-[#155EEF]">{wo.code}</td>
                <td className="p-3">{wo.title}</td>
                <td className="p-3">{wo.partnerName}</td>
                <td className="p-3 text-right font-mono font-semibold">{formatMoney(wo.agreedCost)}</td>
                <td className="p-3"><StatusText status={wo.workOrderStatus} /></td>
                <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                  {wo.workOrderStatus !== 'Payment Eligible' && wo.workOrderStatus !== 'Settled' && (
                    <button onClick={() => v11Actions.updateWorkOrderStatus(wo.id, 'Payment Eligible')} className="px-2.5 py-1 bg-[#16A34A] text-white rounded font-medium">
                      Duyệt &amp; Chuyển Đủ điều kiện TT
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminSuppliersProfitabilityPage: React.FC<{ tab?: 'suppliers' | 'profitability' }> = ({ tab = 'suppliers' }) => {
  const db = useNexoStore((s) => s.db);
  const firstProjId = db.projects[0]?.id || 'PRJ-01';
  const costs = db.v11.projectCosts.filter((c) => c.projectId === firstProjId);
  const summary = calculateProjectProfitability(30000000, costs, 20);
  const [newCostCat, setNewCostCat] = useState<'Hosting & Domain' | 'UI/UX Design' | 'Development' | 'Content & Media' | 'Sales Commission' | 'Direct Other'>('Direct Other');
  const [newCostDesc, setNewCostDesc] = useState('');
  const [newCostAmt, setNewCostAmt] = useState(500000);

  if (tab === 'profitability') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Phân tích Lợi nhuận Dự án (Project Profitability)</h1>
          <p className="text-xs text-[#667085] mt-1">Chỉ hiển thị cho Admin / Finance. Kịch bản mẫu V1.1: Hợp đồng 30.000.000 ₫ — chi phí trực tiếp &amp; hoa hồng 19.000.000 ₫ — còn lại 11.000.000 ₫ (36.67%).</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Giá trị HĐ chưa thuế', formatMoney(summary.contractValueExclTax)],
            ['Tổng chi phí thực tế', formatMoney(summary.actualCostTotal)],
            ['Lãi đóng góp sau HH', formatMoney(summary.contributionAfterCommission)],
            ['Tỷ lệ đóng góp', `${summary.contributionMarginPct}%`],
          ].map(([l, v]) => (
            <div key={String(l)} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
              <p className="text-xs text-[#667085]">{l}</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1">{v}</p>
            </div>
          ))}
        </div>
        {summary.alerts.length > 0 && (
          <div className="p-4 bg-[#FFFBEB] border border-amber-200 rounded-md text-xs text-[#92400E] space-y-1">
            {summary.alerts.map((a) => <p key={a}>• {a}</p>)}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCostDesc.trim()) return;
            v11Actions.addProjectCostItem({ projectId: firstProjId, category: newCostCat, description: newCostDesc, estimatedCost: newCostAmt, actualCost: newCostAmt });
            setNewCostDesc('');
          }}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 flex flex-wrap gap-2 text-xs"
        >
          <select value={newCostCat} onChange={(e) => setNewCostCat(e.target.value as typeof newCostCat)} className="px-3 py-2 border border-[#E4E7EC] rounded-md bg-white dark:bg-slate-900">
            {['Hosting & Domain', 'UI/UX Design', 'Development', 'Content & Media', 'Sales Commission', 'Direct Other'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input value={newCostDesc} onChange={(e) => setNewCostDesc(e.target.value)} placeholder="Mô tả chi phí" className="flex-1 min-w-[180px] px-3 py-2 border border-[#E4E7EC] rounded-md bg-transparent" />
          <input type="number" value={newCostAmt} onChange={(e) => setNewCostAmt(Number(e.target.value) || 0)} className="w-36 px-3 py-2 font-mono border border-[#E4E7EC] rounded-md bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Thêm chi phí</button>
        </form>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]"><tr><th className="p-3">Nhóm chi phí</th><th className="p-3">Diễn giải</th><th className="p-3 text-right">Dự toán</th><th className="p-3 text-right">Thực tế</th><th className="p-3">Tham chiếu</th></tr></thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {costs.map((c) => (
                <tr key={c.id}><td className="p-3 font-semibold">{c.category}</td><td className="p-3">{c.description}</td><td className="p-3 text-right font-mono">{formatMoney(c.estimatedCost)}</td><td className="p-3 text-right font-mono font-semibold">{formatMoney(c.actualCost)}</td><td className="p-3 font-mono text-[#667085]">{c.sourceRef || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Nhà cung cấp &amp; Purchase Orders ({db.v11.suppliers.length} NCC · {db.v11.purchaseOrders.length} PO)</h1>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] font-bold text-sm">Danh sách Nhà cung cấp</div>
        <table className="w-full text-xs text-left min-w-[700px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]"><tr><th className="p-3">Mã / Tên</th><th className="p-3">Loại</th><th className="p-3">Danh mục</th><th className="p-3 text-right">Chiết khấu</th><th className="p-3">API</th></tr></thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.v11.suppliers.map((s) => (
              <tr key={s.id}>
                <td className="p-3"><p className="font-semibold">{s.name}</p><p className="font-mono text-[#667085]">{s.code} · {s.region}</p></td>
                <td className="p-3">{s.supplierType}</td>
                <td className="p-3">{s.categories.join(', ')}</td>
                <td className="p-3 text-right font-mono">{s.discountPercent}%</td>
                <td className="p-3 font-mono text-[#667085]">{s.apiStatus === 'disconnected_demo' ? 'Chưa kết nối (Demo)' : 'Planned'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] font-bold text-sm">Purchase Orders (Chi phí đầu vào)</div>
        <table className="w-full text-xs text-left min-w-[700px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]"><tr><th className="p-3">Mã PO</th><th className="p-3">Nhà cung cấp</th><th className="p-3">Nội dung</th><th className="p-3 text-right">Thực tế</th><th className="p-3">Hạn TT</th><th className="p-3">Trạng thái</th></tr></thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.v11.purchaseOrders.map((po) => (
              <tr key={po.id}><td className="p-3 font-mono font-semibold">{po.code}</td><td className="p-3">{po.supplierName}</td><td className="p-3">{po.itemDescription}</td><td className="p-3 text-right font-mono font-semibold">{formatMoney(po.actualCost)}</td><td className="p-3 font-mono">{formatDate(po.dueDate)}</td><td className="p-3"><StatusText status={po.poStatus} /></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
