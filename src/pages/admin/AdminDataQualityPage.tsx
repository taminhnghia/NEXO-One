import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { CLIENT_ENV } from '../../config/env';
import { runCatalogDataQualityScan } from '../../services/v25Operations';

export const AdminDataQualityPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'warning'>('all');
  const [scanTick, setScanTick] = useState(0);

  const report = useMemo(() => {
    void scanTick;
    return runCatalogDataQualityScan({
      products: db.products,
      domainExtensions: db.v12.domainExtensions.map((d) => ({
        id: d.id,
        tld: d.extension,
        registrationPrice: d.registrationPrice,
        renewalPrice: d.renewalPrice,
      })),
      blogPosts: db.blogPosts,
    });
  }, [db.products, db.v12.domainExtensions, db.blogPosts, scanTick]);

  const visibleIssues = report.issues.filter((i) =>
    severityFilter === 'all' ? true : i.severity === severityFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Data Quality Center ({CLIENT_ENV.version})
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Kiểm toán Chất lượng Dữ liệu &amp; Master Data
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Phát hiện trùng SKU/slug, sản phẩm thiếu giá duyệt, đuôi tên miền thiếu giá gia hạn và bất thường cấu trúc. Không tự ý sửa/xóa dữ liệu thật.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setScanTick((t) => t + 1)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Quét lại ngay
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <p className="text-xs text-[#667085]">Sản phẩm đã quét</p>
          <p className="text-2xl font-bold font-mono text-[#081B33] dark:text-white mt-1">{db.products.length}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <p className="text-xs text-[#667085]">Đuôi tên miền đã quét</p>
          <p className="text-2xl font-bold font-mono text-[#081B33] dark:text-white mt-1">{db.v12.domainExtensions.length}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <p className="text-xs text-[#667085]">Lỗi nghiêm trọng (Critical)</p>
          <p className={`text-2xl font-bold font-mono mt-1 ${report.criticalCount > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
            {report.criticalCount}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <p className="text-xs text-[#667085]">Cảnh báo (Warning)</p>
          <p className={`text-2xl font-bold font-mono mt-1 ${report.warningCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
            {report.warningCount}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs">
        {(['all', 'critical', 'warning'] as const).map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => setSeverityFilter(sev)}
            className={`px-3 py-1.5 rounded-md border font-medium ${
              severityFilter === sev
                ? 'bg-[#081B33] text-white border-[#081B33]'
                : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#155EEF]'
            }`}
          >
            {sev === 'all' ? `Tất cả (${report.totalIssues})` : sev === 'critical' ? `Critical (${report.criticalCount})` : `Warning (${report.warningCount})`}
          </button>
        ))}
        <span className="ml-auto text-[11px] text-[#667085]">
          Quét lúc: {new Date(report.checkedAt).toLocaleTimeString('vi-VN')}
        </span>
      </div>

      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
        {visibleIssues.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-[#16A34A] mx-auto" />
            <p className="text-sm font-semibold text-[#081B33] dark:text-white">Không phát hiện lỗi chất lượng dữ liệu nào</p>
            <p className="text-xs text-[#667085]">Toàn bộ SKU, slug, giá tên miền và bài viết hiện tại đều đạt tiêu chí kiểm tra cơ bản.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[720px]">
              <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-[#667085]">
                <tr>
                  <th className="p-3.5">Mức độ</th>
                  <th className="p-3.5">Phân hệ / Mã</th>
                  <th className="p-3.5">Vấn đề phát hiện</th>
                  <th className="p-3.5">Khuyến nghị xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {visibleIssues.map((it) => (
                  <tr key={it.id}>
                    <td className="p-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          it.severity === 'critical' ? 'text-[#DC2626]' : 'text-[#D97706]'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {it.severity.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[#344054] dark:text-slate-300">
                      {it.entity} · {it.code}
                    </td>
                    <td className="p-3.5 text-[#081B33] dark:text-white">{it.message}</td>
                    <td className="p-3.5 text-[#667085]">{it.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
