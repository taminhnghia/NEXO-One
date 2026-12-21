import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Trash2 } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatMoney } from '../../utils/format';

export const PricingPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const [cycle, setCycle] = useState<'monthly' | 'quarterly' | 'annually'>('monthly');

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#081B33]">Gói Giải pháp Doanh nghiệp</h1>
          <p className="text-sm text-[#667085] mt-1.5">
            5 gói tham khảo (Demo Mode) — Admin có thể tùy chỉnh giá, giới hạn và phạm vi dịch vụ.
          </p>
        </div>
        <div className="inline-flex p-1 bg-white border border-[#E4E7EC] rounded-lg self-start">
          {([['monthly', 'Theo tháng'], ['quarterly', 'Theo quý (-5%)'], ['annually', 'Theo năm (-15%)']] as const).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setCycle(k)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${cycle === k ? 'bg-[#155EEF] text-white' : 'text-[#344054]'}`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {db.businessPackages.map((pkg) => {
          const mult = cycle === 'quarterly' ? 3 * 0.95 : cycle === 'annually' ? 12 * 0.85 : 1;
          return (
            <div key={pkg.id} className={`bg-white rounded-lg p-5 border flex flex-col justify-between ${pkg.isFeatured ? 'border-[#155EEF]' : 'border-[#E4E7EC]'}`}>
              <div>
                <h2 className="text-base font-bold text-[#081B33]">{pkg.name}</h2>
                <p className="text-xs text-[#667085] mt-1">{pkg.tagline}</p>
                <div className="mt-4 pt-4 border-t border-[#E4E7EC]">
                  <p className="text-xl font-bold font-mono tabular-nums text-[#101828]">
                    {pkg.customQuote ? 'Báo giá riêng' : formatMoney(Math.round(pkg.monthlyFee * mult), currency, db.currencies)}
                  </p>
                  {!pkg.customQuote && (
                    <>
                      <p className="text-[11px] text-[#667085]">{cycle === 'monthly' ? '/ tháng' : cycle === 'quarterly' ? '/ quý' : '/ năm'}</p>
                      <p className="text-xs text-[#344054] font-mono tabular-nums mt-1">
                        Khởi tạo: {formatMoney(pkg.setupFee, currency, db.currencies)}
                      </p>
                    </>
                  )}
                </div>
                <ul className="mt-4 space-y-2 text-xs text-[#344054]">
                  {pkg.includedServices.map((s) => (
                    <li key={s} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={pkg.customQuote ? '/quote' : `/solution-builder?package=${pkg.slug}`}
                className={`mt-6 block text-center py-2.5 text-xs font-semibold rounded-md ${
                  pkg.isFeatured ? 'bg-[#155EEF] text-white hover:bg-[#2970FF]' : 'bg-[#F7F9FC] text-[#081B33] border border-[#E4E7EC] hover:border-[#155EEF]'
                }`}
              >
                {pkg.customQuote ? 'Yêu cầu báo giá' : 'Chọn & cấu hình'}
              </Link>
            </div>
          );
        })}
      </div>

      {/* Comparison Matrix */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-sm border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-[#F7F9FC] border-b border-[#E4E7EC] text-left">
              <th className="p-4 font-semibold text-[#101828]">Tiêu chí so sánh</th>
              {db.businessPackages.map((p) => (
                <th key={p.id} className="p-4 font-bold text-[#081B33]">{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] text-xs">
            <tr>
              <td className="p-4 font-medium text-[#344054]">Giới hạn người dùng</td>
              {db.businessPackages.map((p) => <td key={p.id} className="p-4">{p.userLimit}</td>)}
            </tr>
            <tr>
              <td className="p-4 font-medium text-[#344054]">Dung lượng lưu trữ</td>
              {db.businessPackages.map((p) => <td key={p.id} className="p-4">{p.storageLimit}</td>)}
            </tr>
            <tr>
              <td className="p-4 font-medium text-[#344054]">Số lượng website</td>
              {db.businessPackages.map((p) => <td key={p.id} className="p-4">{p.websiteLimit}</td>)}
            </tr>
            <tr>
              <td className="p-4 font-medium text-[#344054]">Mức độ hỗ trợ (SLA)</td>
              {db.businessPackages.map((p) => <td key={p.id} className="p-4">{p.supportLevel}</td>)}
            </tr>
            <tr>
              <td className="p-4 font-medium text-[#344054]">Thời hạn hợp đồng</td>
              {db.businessPackages.map((p) => <td key={p.id} className="p-4">{p.contractDuration}</td>)}
            </tr>
            <tr>
              <td className="p-4 font-medium text-[#344054]">Quy tắc gia hạn</td>
              {db.businessPackages.map((p) => <td key={p.id} className="p-4 text-[#667085]">{p.renewalRule}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ComparePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const toggleCompare = useNexoStore((s) => s.toggleCompare);
  const clearCompare = useNexoStore((s) => s.clearCompare);

  const items = db.compareIds
    .map((id) => db.products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33]">So sánh Dịch vụ & Sản phẩm</h1>
          <p className="text-sm text-[#667085] mt-1">So sánh tối đa 4 sản phẩm tương thích.</p>
        </div>
        {items.length > 0 && (
          <button
            onClick={clearCompare}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#DC2626] border border-[#E4E7EC] rounded-md hover:bg-red-50"
          >
            <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-12 text-center">
          <p className="text-sm text-[#667085]">Bạn chưa chọn sản phẩm nào để so sánh.</p>
          <Link to="/services" className="mt-4 inline-block px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Khám phá danh mục dịch vụ
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-[#F7F9FC] border-b border-[#E4E7EC] text-left">
                <th className="p-4 w-48 font-semibold text-[#101828]">Thuộc tính</th>
                {items.map((p) => (
                  <th key={p.id} className="p-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-[#081B33]">{p.name}</span>
                      <button onClick={() => toggleCompare(p.id)} className="text-[#667085] hover:text-[#DC2626]" aria-label="Bỏ so sánh">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] text-xs">
              <tr><td className="p-4 font-medium">Mã sản phẩm</td>{items.map((p) => <td key={p.id} className="p-4 font-mono">{p.code}</td>)}</tr>
              <tr><td className="p-4 font-medium">Loại dịch vụ</td>{items.map((p) => <td key={p.id} className="p-4">{p.serviceType}</td>)}</tr>
              <tr><td className="p-4 font-medium">Giá cơ bản (demo)</td>{items.map((p) => <td key={p.id} className="p-4 font-mono font-bold tabular-nums text-[#155EEF]">{p.requiresQuote ? 'Báo giá riêng' : formatMoney(p.basePrice, currency, db.currencies)}</td>)}</tr>
              <tr><td className="p-4 font-medium">Phí khởi tạo</td>{items.map((p) => <td key={p.id} className="p-4 font-mono tabular-nums">{formatMoney(p.setupFee, currency, db.currencies)}</td>)}</tr>
              <tr><td className="p-4 font-medium">Số gói tùy chọn</td>{items.map((p) => <td key={p.id} className="p-4">{p.plans.length} gói</td>)}</tr>
              <tr>
                <td className="p-4 font-medium">Bàn giao chính</td>
                {items.map((p) => <td key={p.id} className="p-4 text-[#344054]">{p.deliverables.join('; ')}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-medium">Hành động</td>
                {items.map((p) => {
                  const cat = db.categories.find((c) => c.id === p.categoryId);
                  return (
                    <td key={p.id} className="p-4">
                      <Link to={`/services/${cat?.slug || 'all'}/${p.slug}`} className="inline-block px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
                        Cấu hình
                      </Link>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
