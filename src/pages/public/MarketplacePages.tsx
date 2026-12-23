import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, Download, ShoppingCart, Check } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatMoney, genId, matchesSearch } from '../../utils/format';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

export const MarketplacePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const [query, setQuery] = useState('');
  const [sub, setSub] = useState('ALL');

  const items = useMemo(
    () => db.products.filter((p) => p.categoryId === 'CAT-12' && p.isPublished),
    [db.products]
  );

  const subs = ['ALL', ...Array.from(new Set(items.map((i) => i.subcategory)))];
  const filtered = items.filter(
    (i) => (sub === 'ALL' || i.subcategory === sub) && matchesSearch(`${i.name} ${i.shortDescription} ${i.subcategory}`, query)
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#081B33]">Digital Marketplace</h1>
          <p className="text-sm text-[#667085] mt-1.5">
            Template website, biểu mẫu Excel, workflow n8n, AI Prompt Library và tài liệu vận hành tải xuống ngay sau thanh toán Demo.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm sản phẩm số..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {subs.map((s) => (
          <button
            key={s}
            onClick={() => setSub(s)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              sub === s ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'
            }`}
          >
            {s === 'ALL' ? 'Tất cả' : s}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <Link
            key={item.id}
            to={`/marketplace/${item.slug}`}
            className="bg-white border border-[#E4E7EC] rounded-lg p-6 hover:border-[#155EEF] transition-colors flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-[#667085]">{item.subcategory} · {item.digitalMeta?.fileFormat} · {item.digitalMeta?.fileSize}</p>
              <h2 className="text-base font-bold text-[#081B33] mt-2">{item.name}</h2>
              <p className="text-xs text-[#344054] mt-2 leading-relaxed">{item.shortDescription}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#E4E7EC] flex items-center justify-between">
              <span className="text-lg font-bold font-mono tabular-nums text-[#155EEF]">
                {formatMoney(item.basePrice, currency, db.currencies)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#081B33]">
                <Download className="w-3.5 h-3.5" /> Chi tiết
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const MarketplaceDetailPage: React.FC = () => {
  const { slug } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const publishedCatalog = useMemo(
    () => db.products.filter((p) => p.categoryId === 'CAT-12' && p.isPublished),
    [db.products]
  );
  const item = useMemo(
    () => (slug ? publishedCatalog.find((p) => p.slug === slug) : undefined),
    [publishedCatalog, slug]
  );

  if (!item) {
    const suggestions = publishedCatalog.slice(0, 3);
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center space-y-3">
          <p className="text-xs font-mono font-semibold text-[#DC2626]">404 · LISTING NOT FOUND</p>
          <h1 className="text-2xl font-bold text-[#081B33]">Không tìm thấy sản phẩm số</h1>
          <p className="text-sm text-[#667085] max-w-lg mx-auto">
            Đường dẫn <span className="font-mono text-[#081B33]">/marketplace/{slug}</span> không tồn tại hoặc sản phẩm chưa được phê duyệt xuất bản. Hệ thống không tự động chuyển sang sản phẩm khác.
          </p>
          <Link to="/marketplace" className="inline-flex px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Quay lại Digital Marketplace
          </Link>
        </div>
        {suggestions.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[#081B33]">Sản phẩm liên quan đang hiển thị</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {suggestions.map((s) => (
                <Link key={s.id} to={`/marketplace/${s.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF]">
                  <p className="text-xs text-[#667085]">{s.subcategory}</p>
                  <p className="text-sm font-semibold text-[#081B33] mt-1">{s.name}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const buyNow = () => {
    if (!item.isPublished || item.requiresQuote) return;
    addToCart({
      id: genId('CI'),
      productId: item.id,
      productCode: item.code,
      productName: item.name,
      serviceType: 'DIGITAL_DOWNLOAD',
      planName: 'Standard License',
      billingCycle: 'one_time',
      quantity: 1,
      selectedConfig: { license: 'single' },
      selectedAddonIds: [],
      selectedAddons: [],
      unitPrice: item.basePrice,
      setupFee: 0,
      recurringUnitPrice: 0,
      renewalPrice: 0,
      requiresQuote: false,
    });
    navigate('/checkout');
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link to="/marketplace" className="text-xs text-[#155EEF] hover:underline">← Quay lại Digital Marketplace</Link>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <p className="text-xs font-mono text-[#667085]">{item.code} · {item.subcategory}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33]">{item.name}</h1>
          <p className="text-sm text-[#344054] leading-relaxed">{item.fullDescription}</p>
          {item.digitalMeta && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E4E7EC] text-xs">
              <div><span className="text-[#667085]">Định dạng file</span><p className="font-semibold mt-0.5">{item.digitalMeta.fileFormat}</p></div>
              <div><span className="text-[#667085]">Dung lượng</span><p className="font-semibold mt-0.5">{item.digitalMeta.fileSize}</p></div>
              <div><span className="text-[#667085]">Phiên bản</span><p className="font-semibold font-mono mt-0.5">{item.digitalMeta.version}</p></div>
              <div><span className="text-[#667085]">Tương thích</span><p className="font-semibold mt-0.5">{item.digitalMeta.compatibility}</p></div>
              <div><span className="text-[#667085]">Giới hạn tải</span><p className="font-semibold font-mono mt-0.5">{item.digitalMeta.downloadLimit} lượt</p></div>
              <div><span className="text-[#667085]">Cập nhật</span><p className="font-semibold mt-0.5">{item.digitalMeta.updatePolicy}</p></div>
            </div>
          )}
          <div className="pt-4 border-t border-[#E4E7EC]">
            <h2 className="text-sm font-bold text-[#101828] mb-2">Bao gồm trong gói tải xuống</h2>
            <ul className="space-y-1.5 text-sm text-[#344054]">
              {item.deliverables.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <p className="text-xs text-[#667085]">Thanh toán một lần (Demo)</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#081B33]">
            {formatMoney(item.basePrice, currency, db.currencies)}
          </p>
          <button onClick={buyNow} className="w-full py-3 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
            <ShoppingCart className="w-4 h-4" /> Mua & nhận quyền tải (Demo)
          </button>
          <p className="text-xs text-[#667085]">
            Sau khi thanh toán mô phỏng thành công, file mẫu sẽ xuất hiện ngay trong mục <strong>Customer Portal &gt; Downloads</strong>.
          </p>
        </aside>
      </div>

      <SmartInterlinkSection
        contextText={`${item.name} ${item.nameEn} ${item.subcategory} ${item.shortDescription}`}
        excludeProductId={item.id}
      />
    </div>
  );
};
