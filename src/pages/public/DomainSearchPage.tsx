import React, { useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, AlertCircle, ShoppingCart } from 'lucide-react';
import { DOMAIN_EXTENSIONS } from '../../utils/validators';
import { formatMoney, genId, slugify } from '../../utils/format';
import { useNexoStore } from '../../stores/useNexoStore';

const EXT_PRICES: Record<string, number> = {
  '.com': 290000,
  '.vn': 610000,
  '.com.vn': 530000,
  '.net': 330000,
  '.org': 310000,
  '.asia': 340000,
  '.app': 450000,
  '.io': 1140000,
  '.ai': 1940000,
  '.store': 290000,
  '.tech': 260000,
};

export const DomainSearchPage: React.FC = () => {
  const [params] = useSearchParams();
  const [input, setInput] = useState(params.get('q') || 'roarcoffee');
  const [searched, setSearched] = useState(params.get('q') || 'roarcoffee');
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const cleanBase = slugify(searched || 'doanhnghiep').replace(/-/g, '') || 'doanhnghiep';

  const results = useMemo(() => {
    return DOMAIN_EXTENSIONS.map((ext, idx) => ({
      domain: `${cleanBase}${ext}`,
      ext,
      price: EXT_PRICES[ext] || 300000,
      simulatedStatus: idx % 4 === 1 ? 'Cần kiểm tra API thật (Mẫu: Có thể đã đăng ký)' : 'Mô phỏng Demo (Chưa kiểm tra Registrar thật)',
    }));
  }, [cleanBase]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(input.trim().split('.')[0] || 'doanhnghiep');
  };

  const handleAdd = (domain: string, ext: string, price: number) => {
    addToCart({
      id: genId('CI'),
      productId: 'PRD-001',
      productCode: 'NXO-DOM-001',
      productName: `Tên miền ${domain} (Demo)`,
      serviceType: 'DOMAIN',
      planName: 'Đăng ký 1 năm',
      billingCycle: 'annually',
      quantity: 1,
      selectedConfig: { domain, extension: ext, years: 1 },
      selectedAddonIds: [],
      selectedAddons: [],
      unitPrice: price,
      setupFee: 0,
      recurringUnitPrice: price,
      renewalPrice: price + 30000,
      requiresQuote: false,
    });
    navigate('/cart');
  };

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33]">Tra cứu Tên miền</h1>
        <p className="text-sm text-[#667085] mt-1.5">Kiểm tra nhanh ý tưởng tên miền trên 11 đuôi phổ biến.</p>
      </div>

      <div className="flex items-start gap-2.5 p-4 bg-[#FFFBEB] border border-amber-200 rounded-lg text-xs text-[#92400E]">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          <strong>Lưu ý Demo Mode:</strong> Ứng dụng chưa kết nối Domain Registrar API thực tế. Các kết quả dưới đây chỉ mang tính mô phỏng để trải nghiệm luồng thêm giỏ hàng & checkout.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập tên thương hiệu (không cần nhập http://)..."
            className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap"
        >
          Tra cứu
        </button>
      </form>

      <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
        {results.map((r) => (
          <div key={r.domain} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-base font-bold font-mono text-[#081B33]">{r.domain}</p>
              <p className="text-xs text-[#667085] mt-0.5">{r.simulatedStatus}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-bold font-mono tabular-nums text-[#101828]">
                  {formatMoney(r.price, currency, currencies)}
                </p>
                <p className="text-[11px] text-[#667085]">/ năm (demo)</p>
              </div>
              <button
                onClick={() => handleAdd(r.domain, r.ext, r.price)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Chọn mua (Demo)
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
