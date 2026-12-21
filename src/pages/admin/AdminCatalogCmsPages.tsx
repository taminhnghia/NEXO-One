import React, { useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, RotateCcw, Download } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatDate, formatMoney, genId, slugify } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { demoRepository } from '../../repositories/storage';
import type { Product, ServiceType } from '../../types';

export const AdminCatalogPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const upsertProduct = useNexoStore((s) => s.upsertProduct);
  const deleteProduct = useNexoStore((s) => s.deleteProduct);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    nameEn: '',
    categoryId: 'CAT-02',
    serviceType: 'CLOUD_SERVER' as ServiceType,
    basePrice: 990000,
    setupFee: 0,
    shortDescription: '',
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const now = new Date().toISOString();
    const id = genId('PRD');
    const slug = `${slugify(form.nameEn || form.name)}-${id.slice(-4).toLowerCase()}`;
    const newProduct: Product = {
      id,
      code: `NXO-NEW-${id.slice(-4)}`,
      slug,
      name: form.name,
      nameEn: form.nameEn || form.name,
      categoryId: form.categoryId,
      subcategory: 'Tùy chỉnh (Admin)',
      serviceType: form.serviceType,
      pricingModel: form.serviceType === 'PROJECT' ? 'per_project' : form.serviceType === 'DIGITAL_DOWNLOAD' ? 'one_time' : 'monthly',
      shortDescription: form.shortDescription || `${form.name} được tạo bởi Admin trong Service Catalog động.`,
      fullDescription: form.shortDescription || `${form.name} được xuất bản ngay lên website và sẵn sàng cấu hình đặt hàng.`,
      targetAudience: ['Doanh nghiệp SME'],
      basePrice: form.basePrice,
      costPrice: Math.round(form.basePrice * 0.55),
      setupFee: form.setupFee,
      renewalPrice: form.serviceType === 'PROJECT' || form.serviceType === 'DIGITAL_DOWNLOAD' ? 0 : form.basePrice,
      partnerPrice: Math.round(form.basePrice * 0.85),
      requiresQuote: false,
      isFeatured: true,
      isBestSeller: false,
      isNew: true,
      isPublished: true,
      plans: [
        {
          id: `${id}-PL1`,
          productId: id,
          name: 'Standard',
          description: 'Gói tiêu chuẩn',
          billingCycle: form.serviceType === 'PROJECT' ? 'project' : form.serviceType === 'DIGITAL_DOWNLOAD' ? 'one_time' : 'monthly',
          costPrice: Math.round(form.basePrice * 0.55),
          listPrice: Math.round(form.basePrice * 1.15),
          salePrice: form.basePrice,
          renewalPrice: form.basePrice,
          partnerPrice: Math.round(form.basePrice * 0.85),
          setupFee: form.setupFee,
          features: ['Cấu hình động từ Admin', 'Hỗ trợ qua Ticket'],
          limits: { 'Hỗ trợ': '8x5' },
          isRecommended: true,
        },
      ],
      attributes: [
        {
          key: 'tier',
          label: 'Mức cấu hình',
          type: 'select',
          options: [
            { value: 'std', label: 'Tiêu chuẩn', priceDelta: 0 },
            { value: 'pro', label: 'Mở rộng (+500.000 ₫)', priceDelta: 500000 },
          ],
          defaultValue: 'std',
        },
      ],
      addons: [],
      deliverables: ['Bàn giao theo cấu hình đã chọn'],
      onboardingQuestions: ['Mục tiêu sử dụng chính?'],
      faqs: [{ q: 'Dịch vụ có xuất hiện ngay không?', a: 'Có, sản phẩm xuất bản hiển thị ngay tại /services.' }],
      tags: ['Admin Created'],
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    upsertProduct(newProduct);
    setForm({ ...form, name: '', nameEn: '', shortDescription: '' });
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Quản lý Danh mục &amp; Dịch vụ ({db.products.length})</h1>
          <p className="text-xs text-[#667085] mt-1">Tạo dịch vụ mới, cấu hình bảng giá và Publish hiển thị ngay trên website (Flow 08).</p>
        </div>
        <button onClick={() => setShowForm((o) => !o)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
          <Plus className="w-3.5 h-3.5" /> Thêm dịch vụ mới
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <input required placeholder="Tên dịch vụ *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <input placeholder="Tên tiếng Anh" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800">
            {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value as ServiceType })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800">
            {['DOMAIN', 'HOSTING', 'CLOUD_SERVER', 'EMAIL_LICENSE', 'SAAS', 'PROJECT', 'MARKETING_RETAINER', 'CREATIVE_SERVICE', 'MANAGED_SERVICE', 'DIGITAL_DOWNLOAD'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input type="number" placeholder="Giá bán (VND)" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) || 0 })} className="px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <input type="number" placeholder="Phí khởi tạo" value={form.setupFee} onChange={(e) => setForm({ ...form, setupFee: Number(e.target.value) || 0 })} className="px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <input placeholder="Mô tả ngắn" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="sm:col-span-2 lg:col-span-2 px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#16A34A] text-white font-semibold rounded-md">Publish lên website</button>
        </form>
      )}

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[740px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3">Mã / Tên dịch vụ</th>
              <th className="p-3">Loại</th>
              <th className="p-3 text-right">Giá vốn</th>
              <th className="p-3 text-right">Giá bán</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3 text-right">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.products.slice(0, 35).map((p) => (
              <tr key={p.id}>
                <td className="p-3"><p className="font-mono text-[#667085]">{p.code}</p><p className="font-semibold text-[#101828] dark:text-white">{p.name}</p></td>
                <td className="p-3">{p.serviceType}</td>
                <td className="p-3 text-right font-mono tabular-nums text-[#667085]">{formatMoney(p.costPrice)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold">{p.requiresQuote ? 'Báo giá' : formatMoney(p.basePrice)}</td>
                <td className="p-3"><StatusText status={p.isPublished ? 'Published' : 'Draft'} /></td>
                <td className="p-3 text-right">
                  <button onClick={() => deleteProduct(p.id)} className="p-1 text-[#667085] hover:text-[#DC2626]" aria-label="Xóa sản phẩm"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminCmsBuilderPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const saveDraft = useNexoStore((s) => s.saveCmsDraft);
  const publishDraft = useNexoStore((s) => s.publishCmsDraft);
  const discardDraft = useNexoStore((s) => s.discardCmsDraft);

  const [draft, setDraft] = useState(db.cmsDraft || db.cms);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const arr = [...draft.sections].sort((a, b) => a.order - b.order);
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    const updated = arr.map((s, i) => ({ ...s, order: i + 1 }));
    setDraft({ ...draft, sections: updated });
  };

  const toggleSection = (id: string) => {
    setDraft({
      ...draft,
      sections: draft.sections.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">CMS &amp; Homepage Builder</h1>
          <p className="text-xs text-[#667085] mt-1">Thay đổi nội dung Hero Banner, bật/tắt và sắp xếp section → Publish hiển thị ngay tại trang chủ (Flow 11).</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => saveDraft(draft)} className="px-3.5 py-2 text-xs font-semibold border border-[#E4E7EC] dark:border-slate-700 rounded-md">Lưu nháp</button>
          <button onClick={() => { saveDraft(draft); publishDraft(); }} className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Publish lên Trang chủ</button>
          {db.cmsDraft && <button onClick={() => { discardDraft(); setDraft(db.cms); }} className="px-3 py-2 text-xs text-[#DC2626]">Hủy nháp</button>}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6 space-y-4 text-sm">
        <h2 className="text-sm font-bold text-[#101828] dark:text-white">Hero Banner &amp; Liên hệ Header</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="md:col-span-2"><label className="font-semibold">Tiêu đề Hero chính</label><input value={draft.heroTitle} onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" /></div>
          <div className="md:col-span-2"><label className="font-semibold">Mô tả Hero</label><textarea rows={2} value={draft.heroSubtitle} onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" /></div>
          <div><label className="font-semibold">Hotline Top Bar</label><input value={draft.hotline} onChange={(e) => setDraft({ ...draft, hotline: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" /></div>
          <div><label className="font-semibold">Email hỗ trợ Top Bar</label><input value={draft.supportEmail} onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" /></div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg divide-y divide-[#E4E7EC] dark:divide-slate-800">
        <div className="p-4 font-bold text-sm">Bật / Tắt &amp; Sắp xếp Section Trang chủ</div>
        {[...draft.sections].sort((a, b) => a.order - b.order).map((sec, idx) => (
          <div key={sec.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={sec.enabled} onChange={() => toggleSection(sec.id)} className="accent-[#155EEF]" />
              <span className="font-mono text-[#667085]">0{idx + 1}.</span>
              <span className="font-semibold text-[#101828] dark:text-white">{sec.label}</span>
            </label>
            <div className="flex gap-1">
              <button onClick={() => moveSection(idx, -1)} className="p-1 border border-[#E4E7EC] dark:border-slate-700 rounded" aria-label="Lên"><ArrowUp className="w-3.5 h-3.5" /></button>
              <button onClick={() => moveSection(idx, 1)} className="p-1 border border-[#E4E7EC] dark:border-slate-700 rounded" aria-label="Xuống"><ArrowDown className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminIntegrationsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const toggleIntegration = useNexoStore((s) => s.toggleIntegration);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Integration Center ({db.integrations.length})</h1>
        <p className="text-xs text-[#667085] mt-1">Không hiển thị &ldquo;Connected&rdquo; khi chưa có cấu hình và kết nối thực tế.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.integrations.map((it) => (
          <div key={it.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-2.5 text-xs flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center">
                <span className="font-mono text-[#667085]">{it.group}</span>
                <StatusText status="Planned" label={it.connectionStatus} />
              </div>
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white mt-2">{it.name}</h2>
              <p className="text-[#667085] mt-1">{it.description}</p>
              <p className="text-[11px] font-mono text-[#667085] mt-2">Env: {it.requiredConfig.join(', ')}</p>
            </div>
            <div className="pt-3 border-t border-[#E4E7EC] dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] text-[#667085]">{it.docsNote}</span>
              <input type="checkbox" checked={it.enabled} onChange={() => toggleIntegration(it.id)} className="accent-[#155EEF] shrink-0" aria-label="Bật tắt adapter" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminSystemDemoPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const toggleFlag = useNexoStore((s) => s.toggleFeatureFlag);
  const resetDemoData = useNexoStore((s) => s.resetDemoData);
  const updateTax = useNexoStore((s) => s.updateTaxSettings);
  const [confirmReset, setConfirmReset] = useState(false);

  const exportDb = () => {
    const raw = demoRepository.exportJson(db);
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexo-one-demo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">System Settings, Feature Flags &amp; Demo Data</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold">Cấu hình Thuế VAT mặc định</h2>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={db.taxSettings.enabled} onChange={(e) => updateTax(db.taxSettings.defaultVatRate, e.target.checked)} className="accent-[#155EEF]" /> Áp dụng VAT</label>
            <input type="number" min={0} max={20} value={db.taxSettings.defaultVatRate} onChange={(e) => updateTax(Number(e.target.value) || 0, db.taxSettings.enabled)} className="w-20 px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent" />
            <span>%</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold">Quản lý Dữ liệu Demo (Schema v{db.schemaVersion})</h2>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportDb} className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md font-medium"><Download className="w-3.5 h-3.5" /> Xuất JSON Backup</button>
            <button onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#DC2626] text-white rounded-md font-semibold"><RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data</button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg divide-y divide-[#E4E7EC] dark:divide-slate-800">
        <div className="p-4 font-bold text-sm">Global Feature Flags</div>
        {db.featureFlags.map((f) => (
          <div key={f.key} className="p-4 flex items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-[#101828] dark:text-white">{f.label}</p>
              <p className="text-[#667085]">{f.description}</p>
            </div>
            <input type="checkbox" checked={f.enabled} onChange={() => toggleFlag(f.key)} className="w-4 h-4 accent-[#155EEF]" />
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 font-bold text-sm border-b border-[#E4E7EC] dark:border-slate-800">Audit Logs ({db.auditLogs.length})</div>
        <table className="w-full text-xs border-collapse min-w-[640px]">
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.auditLogs.slice(0, 20).map((log) => (
              <tr key={log.id}>
                <td className="p-3 font-mono text-[#667085] whitespace-nowrap">{formatDate(log.createdAt)}</td>
                <td className="p-3 font-semibold">{log.action}</td>
                <td className="p-3">{log.actor}</td>
                <td className="p-3 text-[#667085]">{log.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Đặt lại toàn bộ dữ liệu Demo?"
        description="Hành động này sẽ xóa mọi thay đổi bạn đã thực hiện trong localStorage và khôi phục lại bộ dữ liệu mẫu NEXO ONE V1.0 ban đầu."
        confirmLabel="Xác nhận đặt lại"
        danger
        onConfirm={() => { resetDemoData(); setConfirmReset(false); }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
