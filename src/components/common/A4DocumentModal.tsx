import React from 'react';
import { Printer, X } from 'lucide-react';
import { NexoLogo } from './NexoLogo';
import { formatDate, formatMoney } from '../../utils/format';

export interface A4DocumentData {
  docType: string;
  docNumber: string;
  date: string;
  title: string;
  customerName: string;
  customerEmail?: string;
  taxCode?: string;
  address?: string;
  items: {
    name: string;
    detail?: string;
    qty: number;
    unitPrice: number;
    setupFee?: number;
    total: number;
  }[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes?: string;
  terms?: string;
}

interface A4DocumentModalProps {
  doc: A4DocumentData | null;
  onClose: () => void;
}

export const A4DocumentModal: React.FC<A4DocumentModalProps> = ({ doc, onClose }) => {
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-black/55 overflow-y-auto p-4 md:p-8 flex justify-center items-start">
      <div className="w-full max-w-[820px] bg-white rounded-lg border border-[#E4E7EC] overflow-hidden">
        <div className="no-print flex items-center justify-between px-5 py-3 bg-[#081B33] text-white">
          <p className="text-sm font-medium">Xem trước chứng từ A4 — {doc.docNumber} (DEMO)</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              <Printer className="w-3.5 h-3.5" />
              In / Lưu PDF A4
            </button>
            <button onClick={onClose} className="p-1 text-slate-300 hover:text-white" aria-label="Đóng">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="a4-document relative p-8 md:p-10 text-[#101828] bg-white">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E4E7EC]">
            <div>
              <NexoLogo variant="horizontal" theme="light" />
              <p className="mt-2 text-xs text-[#667085]">Một nền tảng. Mọi giải pháp.</p>
              <p className="text-xs text-[#667085]">Email: sales@example.com (Thông tin cấu hình Demo)</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-[#155EEF] tracking-wide">{doc.docType}</p>
              <p className="text-lg font-bold font-mono tabular-nums mt-0.5">{doc.docNumber}</p>
              <p className="text-xs text-[#667085] mt-1">Ngày lập: {formatDate(doc.date)}</p>
              <p className="text-[11px] font-semibold text-[#DC2626] mt-1">CHỨNG TỪ MÔ PHỎNG — DEMO</p>
            </div>
          </div>

          {/* Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#E4E7EC]">
            <div>
              <p className="text-xs font-semibold text-[#667085]">Thông tin khách hàng</p>
              <p className="mt-1 text-sm font-semibold">{doc.customerName}</p>
              {doc.taxCode && <p className="text-xs text-[#344054] mt-0.5">Mã số thuế: {doc.taxCode}</p>}
              {doc.customerEmail && <p className="text-xs text-[#344054] mt-0.5">Email: {doc.customerEmail}</p>}
              {doc.address && <p className="text-xs text-[#344054] mt-0.5">Địa chỉ: {doc.address}</p>}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#667085]">Nội dung chứng từ</p>
              <p className="mt-1 text-sm font-semibold">{doc.title}</p>
              <p className="text-xs text-[#667085] mt-1">
                Lưu ý: Tài liệu này được tạo trong Demo Mode, không phải hóa đơn điện tử hoặc hợp đồng có giá trị pháp lý.
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="py-6 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#101828] text-left text-xs font-semibold text-[#344054]">
                  <th className="py-2 pr-3">STT</th>
                  <th className="py-2 pr-3">Hạng mục dịch vụ</th>
                  <th className="py-2 pr-3 text-right">SL</th>
                  <th className="py-2 pr-3 text-right">Đơn giá</th>
                  <th className="py-2 pr-3 text-right">Khởi tạo</th>
                  <th className="py-2 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {doc.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-3 font-mono tabular-nums text-xs">{idx + 1}</td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[#101828]">{it.name}</p>
                      {it.detail && <p className="text-xs text-[#667085]">{it.detail}</p>}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums">{it.qty}</td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatMoney(it.unitPrice)}</td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatMoney(it.setupFee || 0)}</td>
                    <td className="py-3 text-right font-mono tabular-nums font-medium">{formatMoney(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end border-t border-[#E4E7EC] pt-4">
            <div className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between text-[#344054]">
                <span>Tạm tính trước thuế</span>
                <span className="font-mono tabular-nums">{formatMoney(doc.subtotal)}</span>
              </div>
              {doc.discount > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Chiết khấu / Voucher</span>
                  <span className="font-mono tabular-nums">-{formatMoney(doc.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#344054]">
                <span>Thuế VAT ({doc.taxRate}%)</span>
                <span className="font-mono tabular-nums">{formatMoney(doc.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#081B33] pt-2 border-t border-[#E4E7EC]">
                <span>Tổng cộng</span>
                <span className="font-mono tabular-nums">{formatMoney(doc.total)}</span>
              </div>
            </div>
          </div>

          {(doc.notes || doc.terms) && (
            <div className="mt-6 pt-4 border-t border-[#E4E7EC] text-xs text-[#667085] space-y-1.5">
              {doc.notes && <p><strong className="text-[#344054]">Ghi chú:</strong> {doc.notes}</p>}
              {doc.terms && <p><strong className="text-[#344054]">Điều khoản tham khảo:</strong> {doc.terms}</p>}
            </div>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mt-10 pt-4 text-center text-xs">
            <div>
              <p className="font-semibold text-[#101828]">ĐẠI DIỆN KHÁCH HÀNG</p>
              <p className="text-[#667085] mt-1">(Ký và ghi rõ họ tên)</p>
              <div className="h-16" />
              <p className="text-[#344054] font-medium">{doc.customerName}</p>
            </div>
            <div>
              <p className="font-semibold text-[#101828]">ĐẠI DIỆN NEXO ONE (DEMO)</p>
              <p className="text-[#667085] mt-1">(Tài liệu mẫu không có hiệu lực pháp lý)</p>
              <div className="h-16" />
              <p className="text-[#344054] font-medium">NEXO ONE Platform</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
