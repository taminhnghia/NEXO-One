import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Eye,
  Monitor,
  Printer,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Upload,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { buildDomainCartItem } from '../../services/domainPricingService';
import { formatMoney, genId } from '../../utils/format';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';
import type { WebsiteTemplateV12 } from '../../types/v12';

// ---------------------------------------------------------------------------
// 6 GENUINELY DISTINCT INTERACTIVE LIVE WEBSITE PREVIEWS
// ---------------------------------------------------------------------------
interface LivePreviewProps {
  template: WebsiteTemplateV12;
  brandName: string;
  accentColor: string;
  logoUrl: string | null;
}

const CoffeeShopPreview: React.FC<LivePreviewProps> = ({ brandName, accentColor, logoUrl }) => (
  <div className="bg-[#FAF7F2] text-[#2C1E16] min-h-[560px] font-sans">
    <div className="px-6 py-4 flex items-center justify-between border-b border-[#E7DDD0] bg-[#FFFDF9]">
      <div className="flex items-center gap-2.5">
        {logoUrl ? <img src={logoUrl} alt={brandName} className="w-8 h-8 object-contain" /> : <span className="w-7 h-7 rounded-full inline-block" style={{ backgroundColor: accentColor }} />}
        <span className="font-bold tracking-wide text-sm uppercase">{brandName}</span>
      </div>
      <div className="hidden sm:flex gap-5 text-xs font-medium">
        <span>Thực đơn</span><span>Không gian</span><span>Cửa hàng hạt</span><span>Đặt bàn</span>
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-12">
      <div className="md:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-4">
        <p className="text-xs font-mono uppercase tracking-widest" style={{ color: accentColor }}>Specialty Roastery · Thủ công mỗi ngày</p>
        <h2 className="text-3xl sm:text-4xl font-bold leading-tight">Hương vị rang mộc chuẩn bản địa từ {brandName}</h2>
        <p className="text-sm text-[#5C493D] max-w-md">Không gian ấm cúng cho công việc và gặp gỡ. Đặt đồ uống giao nhanh hoặc đăng ký gói hạt rang định kỳ hàng tháng.</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <span className="px-5 py-2.5 text-xs font-semibold text-white rounded" style={{ backgroundColor: accentColor }}>Xem thực đơn</span>
          <span className="px-5 py-2.5 text-xs font-semibold border border-[#2C1E16] rounded">Đặt bàn trước</span>
        </div>
      </div>
      <div className="md:col-span-5 p-6 bg-[#2C1E16] text-[#FAF7F2] flex flex-col justify-between gap-4">
        <p className="text-xs font-mono uppercase text-[#D4A373]">Món nổi bật tuần này</p>
        <div className="space-y-3 text-xs">
          {[
            ['Cold Brew Cam Sả', '55.000 ₫'],
            ['Latte Hạt Dẻ Cười', '65.000 ₫'],
            ['Espresso Tonic', '60.000 ₫'],
            ['Túi hạt Arabica Cầu Đất 250g', '195.000 ₫'],
          ].map(([name, price]) => (
            <div key={name} className="flex justify-between border-b border-white/15 pb-2">
              <span className="font-medium">{name}</span>
              <span className="font-mono text-[#D4A373]">{price}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-white/70">Mở cửa: 07:00 – 22:00 hàng ngày · Demo Layout Coffee Shop</p>
      </div>
    </div>
    <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#E7DDD0]">
      {['Đặt món qua QR tại bàn', 'Thẻ tích điểm thành viên', 'Cửa hàng bán gói cà phê rang'].map((f) => (
        <div key={f} className="bg-white border border-[#E7DDD0] p-4 rounded text-xs font-semibold">{f}</div>
      ))}
    </div>
  </div>
);

const RestaurantPreview: React.FC<LivePreviewProps> = ({ brandName, accentColor, logoUrl }) => (
  <div className="bg-[#141414] text-white min-h-[560px]">
    <div className="px-6 py-4 flex items-center justify-between border-b border-white/10">
      <div className="flex items-center gap-2">
        {logoUrl && <img src={logoUrl} alt={brandName} className="w-7 h-7 object-contain" />}
        <span className="font-serif text-lg tracking-wider">{brandName}</span>
      </div>
      <span className="text-xs px-3 py-1.5 font-semibold" style={{ backgroundColor: accentColor }}>Đặt bàn ngay</span>
    </div>
    <div className="px-6 sm:px-10 py-14 text-center space-y-4 border-b border-white/10">
      <p className="text-xs tracking-[0.25em] uppercase text-white/60">Fine Dining &amp; Tasting Menu</p>
      <h2 className="text-3xl sm:text-5xl font-serif font-bold">Ẩm thực đương đại Việt</h2>
      <p className="text-sm text-white/70 max-w-xl mx-auto">Thực đơn 7 món theo mùa được chế biến từ nguyên liệu hữu cơ địa phương. Phòng VIP riêng tư 8–24 khách.</p>
    </div>
    <div className="max-w-4xl mx-auto p-6 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
      <div className="border border-white/15 p-5 space-y-3">
        <p className="font-serif text-base text-white">Khai vị &amp; Món chính</p>
        {[
          ['Gỏi bưởi tôm càng nướng', '185.000 ₫'],
          ['Cá chẽm áp chảo sốt chanh dây', '340.000 ₫'],
          ['Thăn bò nướng tiêu Phú Quốc', '490.000 ₫'],
        ].map(([n, p]) => (
          <div key={n} className="flex justify-between text-white/80"><span>{n}</span><span className="font-mono">{p}</span></div>
        ))}
      </div>
      <div className="border border-white/15 p-5 space-y-3">
        <p className="font-serif text-base text-white">Đặt bàn trực tuyến</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white/10 px-3 py-2">Số khách: 4 người</div>
          <div className="bg-white/10 px-3 py-2">Giờ: 19:00</div>
        </div>
        <div className="py-2.5 text-center font-semibold" style={{ backgroundColor: accentColor }}>Xác nhận giữ bàn (Demo)</div>
      </div>
    </div>
  </div>
);

const HotelPreview: React.FC<LivePreviewProps> = ({ brandName, accentColor, logoUrl }) => (
  <div className="bg-white text-[#081B33] min-h-[560px]">
    <div className="px-6 py-4 flex items-center justify-between border-b border-[#E4E7EC]">
      <div className="flex items-center gap-2">
        {logoUrl && <img src={logoUrl} alt={brandName} className="w-7 h-7 object-contain" />}
        <span className="font-bold text-base">{brandName} Resort</span>
      </div>
      <div className="hidden sm:flex gap-5 text-xs text-[#475467]"><span>Hạng phòng</span><span>Spa &amp; Hồ bơi</span><span>Ưu đãi</span><span>Liên hệ</span></div>
    </div>
    <div className="bg-[#0B2545] text-white px-6 sm:px-10 py-14 space-y-5">
      <h2 className="text-3xl sm:text-4xl font-bold max-w-xl">Kỳ nghỉ thư thái ven biển với tiện nghi chuẩn quốc tế</h2>
      <div className="bg-white text-[#101828] rounded-md p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs max-w-3xl">
        <div className="border-r border-[#E4E7EC] pr-2"><p className="text-[#667085]">Nhận phòng</p><p className="font-bold font-mono mt-0.5">25/12/2026</p></div>
        <div className="border-r border-[#E4E7EC] pr-2"><p className="text-[#667085]">Trả phòng</p><p className="font-bold font-mono mt-0.5">28/12/2026</p></div>
        <div><p className="text-[#667085]">Số khách</p><p className="font-bold mt-0.5">2 Người lớn</p></div>
        <div className="flex items-center justify-center font-semibold text-white rounded px-3 py-2" style={{ backgroundColor: accentColor }}>
          <Calendar className="w-3.5 h-3.5 mr-1.5" /> Tìm phòng
        </div>
      </div>
    </div>
    <div className="p-6 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-4">
      {[
        ['Deluxe Ocean View', '2.450.000 ₫/đêm', '42m² · Ban công hướng biển'],
        ['Executive Suite', '3.890.000 ₫/đêm', '68m² · Bồn tắm nằm & phòng khách'],
        ['Family Pool Villa', '6.200.000 ₫/đêm', '110m² · Hồ bơi riêng biệt'],
      ].map(([name, price, spec]) => (
        <div key={name} className="border border-[#E4E7EC] rounded-md p-4 space-y-2">
          <div className="h-24 bg-[#EFF5FF] rounded flex items-center justify-center text-xs font-mono text-[#155EEF]">{name}</div>
          <p className="font-bold text-sm">{name}</p>
          <p className="text-xs text-[#667085]">{spec}</p>
          <p className="font-mono font-bold text-sm" style={{ color: accentColor }}>{price}</p>
        </div>
      ))}
    </div>
  </div>
);

const SpaPreview: React.FC<LivePreviewProps> = ({ brandName, accentColor, logoUrl }) => (
  <div className="bg-[#F6F9F8] text-[#1A2E2B] min-h-[560px]">
    <div className="px-6 py-4 flex items-center justify-between bg-white border-b border-[#DCE7E4]">
      <div className="flex items-center gap-2">
        {logoUrl && <img src={logoUrl} alt={brandName} className="w-7 h-7 object-contain" />}
        <span className="font-semibold tracking-wider text-sm uppercase">{brandName} Wellness</span>
      </div>
      <span className="text-xs px-3 py-1.5 text-white rounded-full font-medium" style={{ backgroundColor: accentColor }}>Đặt lịch liệu trình</span>
    </div>
    <div className="max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
      <div className="space-y-4">
        <p className="text-xs uppercase tracking-widest" style={{ color: accentColor }}>Chăm sóc da &amp; Thư giãn chuyên sâu</p>
        <h2 className="text-3xl font-bold leading-snug">Cân bằng thân — tâm — trí cùng liệu pháp thảo mộc tự nhiên</h2>
        <p className="text-sm text-[#49635E]">Đội ngũ kỹ thuật viên được đào tạo bài bản, phòng trị liệu riêng tư và đặt lịch trực tuyến chỉ trong 30 giây.</p>
      </div>
      <div className="bg-white border border-[#DCE7E4] rounded-lg p-6 space-y-3 text-xs">
        <p className="font-bold text-sm">Bảng dịch vụ tiêu biểu</p>
        {[
          ['Massage đá nóng 90 phút', '690.000 ₫'],
          ['Chăm sóc da phục hồi chuyên sâu', '850.000 ₫'],
          ['Gội đầu dưỡng sinh thảo dược', '320.000 ₫'],
          ['Liệu trình Couple Retreat 120 phút', '1.850.000 ₫'],
        ].map(([s, p]) => (
          <div key={s} className="flex justify-between py-2 border-b border-[#EDF3F1] last:border-0">
            <span>{s}</span>
            <span className="font-mono font-bold" style={{ color: accentColor }}>{p}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const EcommercePreview: React.FC<LivePreviewProps> = ({ brandName, accentColor, logoUrl }) => (
  <div className="bg-white text-[#101828] min-h-[560px]">
    <div className="bg-[#081B33] text-white text-[11px] text-center py-1.5">Giao hàng toàn quốc · Đổi trả trong 30 ngày (Demo Storefront)</div>
    <div className="px-6 py-4 flex items-center justify-between gap-4 border-b border-[#E4E7EC]">
      <div className="flex items-center gap-2 shrink-0">
        {logoUrl && <img src={logoUrl} alt={brandName} className="w-7 h-7 object-contain" />}
        <span className="font-bold text-base">{brandName}</span>
      </div>
      <div className="hidden sm:block flex-1 max-w-md border border-[#D0D5DD] rounded px-3 py-1.5 text-xs text-[#667085]">Tìm kiếm sản phẩm, mã SKU...</div>
      <div className="text-xs font-semibold flex items-center gap-1.5"><ShoppingCart className="w-4 h-4" /> Giỏ hàng (2)</div>
    </div>
    <div className="p-6 sm:p-8 space-y-6">
      <div className="p-6 rounded-lg text-white flex flex-wrap items-center justify-between gap-4" style={{ backgroundColor: accentColor }}>
        <div>
          <p className="text-xs uppercase font-mono">Bộ sưu tập mới</p>
          <h2 className="text-2xl font-bold mt-1">Ưu đãi khai trương đến 25%</h2>
        </div>
        <span className="px-4 py-2 bg-white text-[#081B33] text-xs font-bold rounded">Mua ngay</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        {[
          ['Áo sơ mi Linen Cao cấp', '490.000 ₫'],
          ['Túi Tote Canvas Minimal', '320.000 ₫'],
          ['Giày Sneaker Urban', '1.190.000 ₫'],
          ['Bình giữ nhiệt Matte', '285.000 ₫'],
        ].map(([name, price]) => (
          <div key={name} className="border border-[#E4E7EC] rounded-md p-3 space-y-2">
            <div className="aspect-square bg-[#F7F9FC] rounded flex items-center justify-center text-[#667085] font-mono text-[10px]">Product</div>
            <p className="font-semibold line-clamp-1">{name}</p>
            <p className="font-mono font-bold" style={{ color: accentColor }}>{price}</p>
            <div className="py-1.5 text-center border border-[#D0D5DD] rounded font-semibold">Thêm giỏ</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const CorporatePreview: React.FC<LivePreviewProps> = ({ brandName, accentColor, logoUrl }) => (
  <div className="bg-white text-[#081B33] min-h-[560px]">
    <div className="px-6 py-4 flex items-center justify-between border-b border-[#E4E7EC]">
      <div className="flex items-center gap-2">
        {logoUrl && <img src={logoUrl} alt={brandName} className="w-7 h-7 object-contain" />}
        <span className="font-bold tracking-tight text-base">{brandName} Group</span>
      </div>
      <div className="hidden sm:flex gap-5 text-xs font-medium text-[#475467]">
        <span>Về chúng tôi</span><span>Lĩnh vực</span><span>Dự án</span><span>Tuyển dụng</span><span>Liên hệ</span>
      </div>
    </div>
    <div className="px-6 sm:px-10 py-14 bg-[#F7F9FC] border-b border-[#E4E7EC] grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
      <div className="md:col-span-8 space-y-4">
        <p className="text-xs font-mono uppercase font-semibold" style={{ color: accentColor }}>Đối tác chiến lược doanh nghiệp</p>
        <h2 className="text-3xl sm:text-4xl font-bold leading-tight">Kiến tạo giá trị bền vững cho chuỗi cung ứng và tăng trưởng dài hạn</h2>
        <p className="text-sm text-[#475467] max-w-2xl">Trang giới thiệu năng lực doanh nghiệp chuẩn B2B với hồ sơ năng lực, mạng lưới chi nhánh, tin tức cổ đông và kênh tiếp nhận yêu cầu hợp tác.</p>
      </div>
      <div className="md:col-span-4 grid grid-cols-2 gap-3 text-center">
        {[
          ['12+', 'Năm kinh nghiệm'],
          ['150+', 'Khách hàng B2B'],
          ['4', 'Chi nhánh'],
          ['ISO', 'Quy trình chuẩn'],
        ].map(([num, lbl]) => (
          <div key={lbl} className="bg-white border border-[#E4E7EC] p-4 rounded">
            <p className="text-2xl font-bold font-mono" style={{ color: accentColor }}>{num}</p>
            <p className="text-[11px] text-[#667085] mt-1">{lbl}</p>
          </div>
        ))}
      </div>
    </div>
    <div className="p-6 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      {['Tư vấn & Chiến lược', 'Vận hành & Triển khai', 'Đối tác & Nhà đầu tư'].map((s) => (
        <div key={s} className="border border-[#E4E7EC] rounded-md p-5 space-y-2">
          <p className="font-bold text-sm">{s}</p>
          <p className="text-[#475467]">Trình bày dịch vụ trọng tâm, báo cáo năng lực và case study thực tế rõ ràng, chuẩn SEO.</p>
        </div>
      ))}
    </div>
  </div>
);

function pickPreviewRenderer(tpl: WebsiteTemplateV12): React.FC<LivePreviewProps> {
  const txt = `${tpl.name} ${tpl.industryName} ${tpl.slug}`.toLowerCase();
  if (txt.includes('cà phê') || txt.includes('coffee') || txt.includes('cafe')) return CoffeeShopPreview;
  if (txt.includes('nhà hàng') || txt.includes('restaurant') || txt.includes('ẩm thực') || txt.includes('f&b')) return RestaurantPreview;
  if (txt.includes('khách sạn') || txt.includes('hotel') || txt.includes('resort') || txt.includes('du lịch')) return HotelPreview;
  if (txt.includes('spa') || txt.includes('thẩm mỹ') || txt.includes('clinic') || txt.includes('nha khoa') || txt.includes('yoga')) return SpaPreview;
  if (txt.includes('bán hàng') || txt.includes('thời trang') || txt.includes('commerce') || txt.includes('shop') || txt.includes('mỹ phẩm')) return EcommercePreview;
  return CorporatePreview;
}

// ---------------------------------------------------------------------------
// WEBSITE LANDING, TEMPLATE STORE, DETAIL & LIVE PREVIEW
// ---------------------------------------------------------------------------
export const WebsiteLandingPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);

  const featured = db.v12.websiteTemplates.filter((t) => t.status !== 'archived').slice(0, 6);

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <section className="bg-[#081B33] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <p className="text-xs font-mono text-[#00B8A9] uppercase">NEXO Website Store · {db.v12.websiteTemplates.length} mẫu đa ngành</p>
          <h1 className="text-3xl sm:text-4xl font-bold max-w-3xl">Thiết kế Website theo ngành hàng hoặc tự cấu hình 12 bước</h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Xem trước tương tác thực tế 6 bố cục chuyên biệt (Coffee Shop, Nhà hàng, Khách sạn, Spa, E-commerce, Doanh nghiệp). Thử đổi màu thương hiệu, tên doanh nghiệp, logo và kiểm tra Desktop/Tablet/Mobile ngay trên trình duyệt.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/websites/templates" className="px-5 py-2.5 text-sm font-semibold bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
              Khám phá kho {db.v12.websiteTemplates.length} mẫu
            </Link>
            <Link to="/websites/builder" className="px-5 py-2.5 text-sm font-semibold bg-white text-[#081B33] rounded-md">
              Tự cấu hình Website (12 bước)
            </Link>
            <Link to="/websites/custom-design" className="px-5 py-2.5 text-sm font-semibold border border-white/25 rounded-md">
              Thiết kế theo yêu cầu
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#081B33]">Mẫu Website nổi bật (Interactive Live Preview)</h2>
            <p className="text-xs text-[#667085] mt-1">Bấm "Xem thử trực tiếp" để tùy biến màu sắc, logo và giao diện responsive.</p>
          </div>
          <Link to="/websites/templates" className="text-xs font-semibold text-[#155EEF] hover:underline">Xem tất cả →</Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featured.map((tpl) => (
            <div key={tpl.id} className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden flex flex-col">
              <div className="h-36 p-5 flex flex-col justify-between text-white" style={{ backgroundColor: tpl.accentColor }}>
                <span className="text-[11px] font-mono opacity-90">{tpl.industryCode} · {tpl.industryName}</span>
                <p className="text-lg font-bold leading-snug">{tpl.name}</p>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#475467]">{tpl.tagline}</p>
                  <p className="text-xs text-[#667085]">{tpl.pageList.length} trang · {tpl.deliveryDays} ngày bàn giao · {tpl.technology}</p>
                </div>
                <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold font-mono tabular-nums text-[#081B33]">
                      {formatMoney(tpl.implementationPrice, currency, currencies)}
                    </p>
                    <p className="text-[10px] text-[#667085]">Triển khai trọn gói (Demo)</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Link to={`/websites/preview/${tpl.slug}`} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#D0D5DD] rounded hover:bg-[#F7F9FC]">
                      <Eye className="w-3.5 h-3.5" /> Live Preview
                    </Link>
                    <Link to={`/websites/templates/${tpl.slug}`} className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#155EEF] rounded">
                      Chi tiết
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const WebsiteTemplatesStorePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('all');

  const industries = useMemo(
    () => ['all', ...Array.from(new Set(db.v12.websiteTemplates.map((t) => t.industryName)))],
    [db.v12.websiteTemplates]
  );

  const filtered = useMemo(() => {
    return db.v12.websiteTemplates.filter((t) => {
      if (t.status === 'archived') return false;
      if (industry !== 'all' && t.industryName !== industry) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return t.name.toLowerCase().includes(q) || t.industryName.toLowerCase().includes(q) || t.industryCode.toLowerCase().includes(q);
      }
      return true;
    });
  }, [db.v12.websiteTemplates, industry, search]);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33]">Kho mẫu Website ({filtered.length} / {db.v12.websiteTemplates.length})</h1>
            <p className="text-xs text-[#667085] mt-1">Tất cả mẫu hỗ trợ xem trước trực tiếp (Live Preview), tùy chỉnh màu sắc, logo và đặt triển khai.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mẫu (coffee, spa, hotel...)" className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white" />
            <select value={industry} onChange={(e) => setIndustry(e.target.value)} className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white">
              {industries.map((i) => <option key={i} value={i}>{i === 'all' ? 'Tất cả ngành' : i}</option>)}
            </select>
            <Link to="/websites/builder" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Tự cấu hình 12 bước</Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((tpl) => (
            <div key={tpl.id} className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden flex flex-col">
              <div className="h-28 p-4 flex flex-col justify-between text-white" style={{ backgroundColor: tpl.accentColor }}>
                <div className="flex justify-between text-[11px] font-mono">
                  <span>{tpl.industryCode}</span>
                  <span>{tpl.deliveryDays} ngày</span>
                </div>
                <p className="font-bold text-base leading-tight">{tpl.name}</p>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold text-[#155EEF]">{tpl.industryName}</p>
                  <p className="text-[#475467] line-clamp-2">{tpl.tagline}</p>
                </div>
                <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
                  <span className="font-mono font-bold tabular-nums text-[#081B33]">{formatMoney(tpl.implementationPrice, currency, currencies)}</span>
                  <div className="flex gap-1.5">
                    <Link to={`/websites/preview/${tpl.slug}`} className="px-2.5 py-1.5 border border-[#D0D5DD] rounded font-semibold hover:bg-[#F7F9FC]">Preview</Link>
                    <Link to={`/websites/templates/${tpl.slug}`} className="px-2.5 py-1.5 bg-[#081B33] text-white rounded font-semibold">Chi tiết</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const WebsiteTemplateDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const tpl = db.v12.websiteTemplates.find((t) => t.slug === slug);
  if (!tpl) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-bold">Không tìm thấy mẫu website.</p>
        <Link to="/websites/templates" className="text-xs text-[#155EEF] hover:underline">← Kho mẫu Website</Link>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <Link to="/websites/templates" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467]">
          <ArrowLeft className="w-3.5 h-3.5" /> Kho mẫu Website
        </Link>
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="p-8 text-white" style={{ backgroundColor: tpl.accentColor }}>
            <p className="text-xs font-mono opacity-90">{tpl.industryCode} · {tpl.industryName} · v{tpl.version}</p>
            <h1 className="text-3xl font-bold mt-2">{tpl.name}</h1>
            <p className="text-sm opacity-90 mt-2 max-w-2xl">{tpl.tagline}</p>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
            <div className="md:col-span-7 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#081B33] mb-2">Danh sách trang mẫu ({tpl.pageList.length})</h2>
                <div className="flex flex-wrap gap-2">
                  {tpl.pageList.map((p) => <span key={p} className="px-2.5 py-1 bg-[#F7F9FC] border border-[#E4E7EC] rounded">{p}</span>)}
                </div>
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#081B33] mb-2">Tính năng tích hợp sẵn</h2>
                <ul className="space-y-1.5 text-[#344054]">
                  {tpl.includedFeatures.map((f) => (
                    <li key={f} className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-[#16A34A]" /> {f}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="md:col-span-5 bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <div className="flex justify-between"><span>Bản quyền giao diện</span><strong className="font-mono">{formatMoney(tpl.licensePrice, currency, currencies)}</strong></div>
              <div className="flex justify-between"><span>Triển khai hoàn chỉnh</span><strong className="font-mono">{formatMoney(tpl.implementationPrice, currency, currencies)}</strong></div>
              <div className="flex justify-between"><span>Bảo trì định kỳ (tùy chọn)</span><strong className="font-mono">{formatMoney(tpl.maintenanceMonthlyFee, currency, currencies)}/tháng</strong></div>
              <div className="flex justify-between"><span>Thời gian bàn giao</span><strong>{tpl.deliveryDays} ngày làm việc</strong></div>
              <div className="pt-3 flex flex-col gap-2">
                <Link to={`/websites/preview/${tpl.slug}`} className="w-full py-2.5 text-center font-semibold border border-[#081B33] rounded-md bg-white">
                  Mở Live Preview tương tác
                </Link>
                <button
                  onClick={() => {
                    const product = db.products.find((p) => p.serviceType === 'PROJECT');
                    addToCart({
                      id: genId('CI'),
                      productId: product?.id || '',
                      productCode: tpl.industryCode,
                      productName: `Website mẫu ${tpl.name}`,
                      serviceType: 'PROJECT',
                      planId: tpl.id,
                      planName: 'Triển khai trọn gói theo mẫu',
                      billingCycle: 'project',
                      quantity: 1,
                      selectedConfig: { templateCode: tpl.industryCode, slug: tpl.slug },
                      selectedAddonIds: [],
                      selectedAddons: [],
                      unitPrice: tpl.implementationPrice,
                      setupFee: 0,
                      recurringUnitPrice: 0,
                      renewalPrice: tpl.maintenanceMonthlyFee * 12,
                      requiresQuote: !product,
                      configHash: `WEB:${tpl.id}`,
                    });
                    navigate('/cart');
                  }}
                  className="w-full py-2.5 font-semibold text-white bg-[#155EEF] rounded-md"
                >
                  Đặt triển khai mẫu này
                </button>
                <Link to={`/websites/builder?template=${tpl.slug}`} className="w-full py-2 text-center font-semibold text-[#155EEF] hover:underline">
                  Tùy biến thêm module tại Configurator →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <SmartInterlinkSection
          contextText={`website template ${tpl.name} ${tpl.industryCode} domain hosting seo marketing`}
        />
      </div>
    </div>
  );
};

export const WebsiteLivePreviewPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const tpl = slug ? db.v12.websiteTemplates.find((t) => t.slug === slug) : undefined;
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [brandName, setBrandName] = useState(tpl?.name.replace(/^Mẫu\s+/i, '') || 'Thương hiệu Demo');
  const [accentColor, setAccentColor] = useState(tpl?.accentColor || '#155EEF');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  if (!tpl) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <p className="text-xs font-mono font-semibold text-[#DC2626]">404 · NOT FOUND</p>
        <h1 className="text-2xl font-bold text-[#081B33]">Không tìm thấy mẫu website</h1>
        <p className="text-sm text-[#667085]">Mẫu giao diện bạn truy cập không tồn tại hoặc đã bị gỡ khỏi danh mục.</p>
        <Link to="/websites/templates" className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
          Quay lại kho giao diện
        </Link>
      </div>
    );
  }
  const Renderer = pickPreviewRenderer(tpl);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogoUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-[#E4E7EC] flex flex-col">
      {/* Live Preview Toolbar */}
      <div className="bg-[#081B33] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Link to={`/websites/templates/${tpl.slug}`} className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" /> Thoát Preview
          </Link>
          <span className="text-xs font-mono text-[#00B8A9] hidden sm:inline">{tpl.industryCode} · {tpl.industryName}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex bg-white/10 rounded p-0.5">
            {([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([v, Icon]) => (
              <button
                key={v}
                onClick={() => setViewport(v)}
                className={`p-1.5 rounded ${viewport === v ? 'bg-[#155EEF] text-white' : 'text-slate-300'}`}
                aria-label={`Chế độ ${v}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
          <input
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Tên thương hiệu..."
            className="px-2.5 py-1.5 rounded bg-white/10 text-white placeholder-slate-400 outline-none border border-white/15 w-36"
          />
          <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent" aria-label="Chọn màu thương hiệu" />
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 rounded cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Logo
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
          <button
            onClick={() => {
              const product = db.products.find((p) => p.serviceType === 'PROJECT');
              addToCart({
                id: genId('CI'),
                productId: product?.id || '',
                productCode: tpl.industryCode,
                productName: `Website ${brandName} (${tpl.industryCode})`,
                serviceType: 'PROJECT',
                planId: tpl.id,
                planName: 'Triển khai theo mẫu Live Preview',
                billingCycle: 'project',
                quantity: 1,
                selectedConfig: { templateCode: tpl.industryCode, brandName, accentColor },
                selectedAddonIds: [],
                selectedAddons: [],
                unitPrice: tpl.implementationPrice,
                setupFee: 0,
                recurringUnitPrice: 0,
                renewalPrice: tpl.maintenanceMonthlyFee * 12,
                requiresQuote: !product,
                configHash: `WEB-PRV:${tpl.id}:${brandName}:${accentColor}`,
              });
              navigate('/cart');
            }}
            className="px-3.5 py-1.5 bg-[#155EEF] hover:bg-[#2970FF] font-semibold rounded"
          >
            Chọn mẫu này
          </button>
        </div>
      </div>

      {/* Viewport Frame */}
      <div className="flex-1 p-4 sm:p-6 flex justify-center overflow-auto">
        <div
          className={`bg-white shadow-xl border border-[#CBD5E1] transition-all overflow-hidden ${
            viewport === 'mobile' ? 'w-[375px]' : viewport === 'tablet' ? 'w-[768px]' : 'w-full max-w-[1280px]'
          }`}
        >
          <Renderer template={tpl} brandName={brandName || tpl.name} accentColor={accentColor} logoUrl={logoUrl} />
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 12-STEP WEBSITE CONFIGURATOR (/websites/builder)
// ---------------------------------------------------------------------------
const BUILDER_STEPS = [
  '1. Loại Website',
  '2. Ngành hàng',
  '3. Quy mô & Trang',
  '4. Giao diện mẫu',
  '5. Tính năng / Module',
  '6. Ngôn ngữ',
  '7. Tên miền',
  '8. Hosting / Cloud',
  '9. Email doanh nghiệp',
  '10. Tích hợp bên thứ 3',
  '11. SEO & Bảo trì',
  '12. Tổng hợp & Đặt hàng',
];

export const WebsiteConfiguratorPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const saveSolutionConfig = useNexoStore((s) => s.saveSolutionConfig);
  const createQuotation = useNexoStore((s) => s.createQuotation);
  const addToast = useNexoStore((s) => s.addToast);
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [siteType, setSiteType] = useState('Doanh nghiệp B2B');
  const [industry, setIndustry] = useState('F&B / Hospitality');
  const [pageCount, setPageCount] = useState(8);
  const [templateId, setTemplateId] = useState(db.v12.websiteTemplates[0]?.id || '');
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [languages, setLanguages] = useState(1);
  const [domainInput, setDomainInput] = useState('');
  const [hostingPlanId, setHostingPlanId] = useState(db.v12.hostingPlans[1]?.id || '');
  const [emailSeats, setEmailSeats] = useState(5);
  const [integrations, setIntegrations] = useState<string[]>(['Google Analytics 4', 'Zalo OA Chat']);
  const [maintenance, setMaintenance] = useState(true);
  const [configName, setConfigName] = useState('Phương án Website 2026');

  const tpl = db.v12.websiteTemplates.find((t) => t.id === templateId) || db.v12.websiteTemplates[0];
  const hosting = db.v12.hostingPlans.find((h) => h.id === hostingPlanId);
  const activeModules = db.v12.websiteModules.filter((m) => selectedModules.includes(m.id));

  const domainBuilt = useMemo(
    () => (domainInput.trim().includes('.') ? buildDomainCartItem(db, { domain: domainInput.trim(), years: 1 }) : null),
    [db, domainInput]
  );

  const summary = useMemo(() => {
    const baseDesign = tpl?.implementationPrice || 9500000;
    const extraPages = Math.max(0, pageCount - 5) * 650000;
    const langFee = Math.max(0, languages - 1) * 2500000;
    const modOneTime = activeModules.reduce((s, m) => s + m.oneTimePrice, 0);
    const modMonthly = activeModules.reduce((s, m) => s + m.monthlyPrice, 0);
    const hostingAnnual = hosting ? hosting.annualMonthlyPrice * 12 : 0;
    const emailAnnual = emailSeats * 45000 * 12;
    const domainAnnual = domainBuilt && !domainBuilt.isQuotedOnly ? domainBuilt.item.unitPrice : 0;
    const maintMonthly = maintenance ? (tpl?.maintenanceMonthlyFee || 500000) : 0;
    const totalOneTime = baseDesign + extraPages + langFee + modOneTime;
    const totalFirstYearRecurring = hostingAnnual + emailAnnual + domainAnnual + (modMonthly + maintMonthly) * 12;
    const days = (tpl?.deliveryDays || 12) + activeModules.reduce((s, m) => s + m.daysAdded, 0) + (languages - 1) * 3;
    return { baseDesign, extraPages, langFee, modOneTime, hostingAnnual, emailAnnual, domainAnnual, maintMonthly, modMonthly, totalOneTime, totalFirstYearRecurring, days };
  }, [tpl, pageCount, languages, activeModules, hosting, emailSeats, domainBuilt, maintenance]);

  const savedConfigs = db.savedSolutions.filter((s) => s.goals.includes('website-configurator'));

  const handleSave = () => {
    saveSolutionConfig({
      organizationId: useNexoStore.getState().activeOrgId,
      name: configName || 'Phương án Website',
      industry: industry || 'Chung',
      scale: `${pageCount} trang · ${languages} ngôn ngữ`,
      goals: ['website-configurator', siteType, ...activeModules.map((m) => m.name)],
      selectedProductIds: db.products.filter((p) => p.serviceType === 'PROJECT').slice(0, 1).map((p) => p.id),
      billingCycle: 'annually',
      estimatedSetup: summary.totalOneTime,
      estimatedRecurring: Math.round(summary.totalFirstYearRecurring / 12),
      status: 'active',
    });
  };

  const handleDuplicateLast = () => {
    if (!savedConfigs[0]) return;
    saveSolutionConfig({
      organizationId: useNexoStore.getState().activeOrgId,
      name: `${savedConfigs[0].name} (Bản sao)`,
      industry: savedConfigs[0].industry,
      scale: savedConfigs[0].scale,
      goals: savedConfigs[0].goals,
      selectedProductIds: savedConfigs[0].selectedProductIds,
      billingCycle: savedConfigs[0].billingCycle,
      estimatedSetup: savedConfigs[0].estimatedSetup,
      estimatedRecurring: savedConfigs[0].estimatedRecurring,
      status: 'active',
    });
  };

  const handleAddToCart = () => {
    const webProduct = db.products.find((p) => p.serviceType === 'PROJECT');
    addToCart({
      id: genId('CI'),
      productId: webProduct?.id || '',
      productCode: tpl?.industryCode || 'WEB-CFG',
      productName: `Website cấu hình: ${configName}`,
      serviceType: 'PROJECT',
      planName: `${siteType} · ${pageCount} trang · ${languages} ngôn ngữ`,
      billingCycle: 'project',
      quantity: 1,
      selectedConfig: { template: tpl?.name || '', modules: activeModules.map((m) => m.name).join(', '), domain: domainInput },
      selectedAddonIds: [],
      selectedAddons: [],
      unitPrice: summary.totalOneTime,
      setupFee: 0,
      recurringUnitPrice: 0,
      renewalPrice: (summary.maintMonthly + summary.modMonthly) * 12,
      requiresQuote: !webProduct,
      configHash: `WEBCFG:${templateId}:${selectedModules.sort().join(',')}:${pageCount}:${languages}:${domainInput}`,
    });
    if (domainBuilt) addToCart(domainBuilt.item);
    navigate('/cart');
  };

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-[#155EEF]" /> Website Configurator — 12 bước
            </h1>
            <p className="text-xs text-[#667085] mt-1">Tách rõ chi phí triển khai 1 lần, chi phí định kỳ năm đầu (Domain/Hosting/Email/Bảo trì) và thời gian bàn giao.</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#D0D5DD] bg-white rounded-md">
              <Printer className="w-3.5 h-3.5" /> In / PDF
            </button>
            {savedConfigs.length > 0 && (
              <button onClick={handleDuplicateLast} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#D0D5DD] bg-white rounded-md">
                <Copy className="w-3.5 h-3.5" /> Nhân bản
              </button>
            )}
          </div>
        </div>

        {/* Stepper */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 print:hidden">
          {BUILDER_STEPS.map((label, idx) => (
            <button
              key={label}
              onClick={() => setStep(idx)}
              className={`px-3 py-2 text-[11px] font-semibold rounded-md whitespace-nowrap border ${
                step === idx ? 'bg-[#081B33] text-white border-[#081B33]' : idx < step ? 'bg-[#EFF5FF] text-[#155EEF] border-blue-200' : 'bg-white text-[#475467] border-[#E4E7EC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5 text-sm">
            <h2 className="text-base font-bold text-[#081B33]">{BUILDER_STEPS[step]}</h2>

            {step === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {['Doanh nghiệp B2B', 'Bán hàng E-commerce', 'Landing Page Chiến dịch', 'Đặt lịch / Booking', 'Tin tức / Tạp chí', 'Cổng thông tin nội bộ'].map((t) => (
                  <button key={t} onClick={() => setSiteType(t)} className={`p-3.5 text-left text-xs font-semibold rounded-md border ${siteType === t ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF]' : 'border-[#E4E7EC]'}`}>{t}</button>
                ))}
              </div>
            )}
            {step === 1 && (
              <input value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full px-3 py-2.5 border border-[#D0D5DD] rounded-md" placeholder="VD: F&B, Bất động sản, Giáo dục..." />
            )}
            {step === 2 && (
              <div className="space-y-3 text-xs">
                <label className="block font-semibold">Số lượng trang ước tính: <span className="font-mono text-[#155EEF]">{pageCount} trang</span></label>
                <input type="range" min={3} max={40} value={pageCount} onChange={(e) => setPageCount(Number(e.target.value))} className="w-full accent-[#155EEF]" />
              </div>
            )}
            {step === 3 && (
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="w-full px-3 py-2.5 border border-[#D0D5DD] rounded-md bg-white text-xs">
                {db.v12.websiteTemplates.map((t) => (
                  <option key={t.id} value={t.id}>{t.industryCode} — {t.name} ({formatMoney(t.implementationPrice, currency, currencies)})</option>
                ))}
              </select>
            )}
            {step === 4 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {db.v12.websiteModules.map((m) => {
                  const checked = selectedModules.includes(m.id);
                  return (
                    <label key={m.id} className={`flex items-start gap-2 p-3 border rounded-md cursor-pointer ${checked ? 'border-[#155EEF] bg-[#EFF5FF]' : 'border-[#E4E7EC]'}`}>
                      <input type="checkbox" checked={checked} onChange={() => setSelectedModules((prev) => checked ? prev.filter((x) => x !== m.id) : [...prev, m.id])} className="mt-0.5 accent-[#155EEF]" />
                      <div>
                        <p className="font-semibold text-[#081B33]">{m.name}</p>
                        <p className="text-[11px] font-mono text-[#667085]">+{formatMoney(m.oneTimePrice, currency, currencies)}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
            {step === 5 && (
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button key={n} onClick={() => setLanguages(n)} className={`px-4 py-2 text-xs font-semibold border rounded-md ${languages === n ? 'bg-[#155EEF] text-white border-[#155EEF]' : 'border-[#D0D5DD]'}`}>{n} ngôn ngữ</button>
                ))}
              </div>
            )}
            {step === 6 && (
              <div className="space-y-2 text-xs">
                <label className="block font-semibold">Tên miền gắn kèm (dùng buildDomainCartItem từ bảng giá Master)</label>
                <input value={domainInput} onChange={(e) => setDomainInput(e.target.value)} placeholder="VD: thuonghieu.vn" className="w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
                {domainBuilt && (
                  <p className="text-[#475467]">
                    {domainBuilt.isQuotedOnly
                      ? `Chuyển thành báo giá: ${domainBuilt.missingMappingReason}`
                      : `Giá năm đầu: ${formatMoney(domainBuilt.item.unitPrice, currency, currencies)} · Gia hạn: ${formatMoney(domainBuilt.item.renewalPrice, currency, currencies)}/năm`}
                  </p>
                )}
              </div>
            )}
            {step === 7 && (
              <select value={hostingPlanId} onChange={(e) => setHostingPlanId(e.target.value)} className="w-full px-3 py-2.5 border border-[#D0D5DD] rounded-md bg-white text-xs">
                {db.v12.hostingPlans.map((h) => (
                  <option key={h.id} value={h.id}>{h.name} — {formatMoney(h.annualMonthlyPrice, currency, currencies)}/tháng</option>
                ))}
              </select>
            )}
            {step === 8 && (
              <div className="space-y-2 text-xs">
                <label className="block font-semibold">Số tài khoản Email doanh nghiệp</label>
                <input type="number" min={0} max={200} value={emailSeats} onChange={(e) => setEmailSeats(Math.max(0, Number(e.target.value) || 0))} className="w-32 px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
            )}
            {step === 9 && (
              <div className="flex flex-wrap gap-2 text-xs">
                {['Google Analytics 4', 'Meta Pixel', 'Zalo OA Chat', 'CRM Webhook', 'ERP API Ready', 'VNPay / PayOS'].map((it) => {
                  const on = integrations.includes(it);
                  return (
                    <button key={it} onClick={() => setIntegrations((p) => on ? p.filter((x) => x !== it) : [...p, it])} className={`px-3 py-1.5 border rounded-md ${on ? 'bg-[#081B33] text-white border-[#081B33]' : 'border-[#D0D5DD]'}`}>{it}</button>
                  );
                })}
              </div>
            )}
            {step === 10 && (
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={maintenance} onChange={(e) => setMaintenance(e.target.checked)} className="accent-[#155EEF]" />
                Đăng ký gói SEO kỹ thuật &amp; Bảo trì định kỳ hàng tháng
              </label>
            )}
            {step === 11 && (
              <div className="space-y-3 text-xs">
                <label className="block font-semibold">Tên phương án lưu trữ</label>
                <input value={configName} onChange={(e) => setConfigName(e.target.value)} className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md" />
                <div className="flex flex-wrap gap-2 pt-2">
                  <button onClick={handleSave} className="px-4 py-2 bg-[#081B33] text-white font-semibold rounded-md">Lưu phương án</button>
                  <button
                    onClick={() => {
                      createQuotation({
                        title: `Báo giá Website: ${configName}`,
                        customerName: 'Khách cấu hình Website',
                        customerEmail: 'demo@example.com',
                        items: [{ id: genId('QI'), productId: db.products.find((p) => p.serviceType === 'PROJECT')?.id || '', name: configName, description: `${siteType} · ${pageCount} trang`, quantity: 1, unitPrice: summary.totalOneTime, setupFee: 0, billingCycle: 'project', discount: 0 }],
                      });
                      addToast({ type: 'success', title: 'Đã tạo yêu cầu báo giá từ cấu hình Website.' });
                    }}
                    className="px-4 py-2 border border-[#155EEF] text-[#155EEF] font-semibold rounded-md"
                  >
                    Tạo báo giá
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E4E7EC] print:hidden">
              <button disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} className="px-4 py-2 text-xs font-semibold border border-[#D0D5DD] rounded-md disabled:opacity-40">← Bước trước</button>
              <button disabled={step === 11} onClick={() => setStep((s) => Math.min(11, s + 1))} className="px-4 py-2 text-xs font-semibold bg-[#155EEF] text-white rounded-md disabled:opacity-40">Bước tiếp →</button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#081B33] text-white rounded-lg p-6 space-y-3 text-xs">
              <h2 className="text-sm font-bold text-[#00B8A9] uppercase">Tóm tắt chi phí tách bạch (Live Summary)</h2>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span className="text-slate-300">Thiết kế theo mẫu ({tpl?.industryCode})</span><span className="font-mono tabular-nums">{formatMoney(summary.baseDesign, currency, currencies)}</span></div>
                <div className="flex justify-between"><span className="text-slate-300">Trang bổ sung ({Math.max(0, pageCount - 5)})</span><span className="font-mono tabular-nums">{formatMoney(summary.extraPages, currency, currencies)}</span></div>
                <div className="flex justify-between"><span className="text-slate-300">Đa ngôn ngữ ({languages})</span><span className="font-mono tabular-nums">{formatMoney(summary.langFee, currency, currencies)}</span></div>
                <div className="flex justify-between"><span className="text-slate-300">Module bổ sung ({activeModules.length})</span><span className="font-mono tabular-nums">{formatMoney(summary.modOneTime, currency, currencies)}</span></div>
                <div className="flex justify-between font-bold text-sm pt-2 border-t border-white/15">
                  <span>Chi phí triển khai 1 lần</span>
                  <span className="font-mono tabular-nums text-[#00B8A9]">{formatMoney(summary.totalOneTime, currency, currencies)}</span>
                </div>
              </div>
              <div className="space-y-1.5 pt-3 border-t border-white/15">
                <div className="flex justify-between"><span className="text-slate-300">Tên miền (năm đầu)</span><span className="font-mono tabular-nums">{domainBuilt?.isQuotedOnly ? 'Báo giá' : formatMoney(summary.domainAnnual, currency, currencies)}</span></div>
                <div className="flex justify-between"><span className="text-slate-300">Hosting (năm đầu)</span><span className="font-mono tabular-nums">{formatMoney(summary.hostingAnnual, currency, currencies)}</span></div>
                <div className="flex justify-between"><span className="text-slate-300">Email ({emailSeats} user / năm)</span><span className="font-mono tabular-nums">{formatMoney(summary.emailAnnual, currency, currencies)}</span></div>
                <div className="flex justify-between"><span className="text-slate-300">Bảo trì &amp; Module / năm</span><span className="font-mono tabular-nums">{formatMoney((summary.maintMonthly + summary.modMonthly) * 12, currency, currencies)}</span></div>
                <div className="flex justify-between font-bold text-sm pt-2 border-t border-white/15">
                  <span>Định kỳ năm đầu (ước tính)</span>
                  <span className="font-mono tabular-nums">{formatMoney(summary.totalFirstYearRecurring, currency, currencies)}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 pt-1">Thời gian bàn giao dự kiến: <strong>{summary.days} ngày làm việc</strong></p>
              <button onClick={handleAddToCart} className="w-full py-2.5 text-sm font-semibold bg-[#155EEF] hover:bg-[#2970FF] rounded-md mt-2">
                Thêm vào giỏ hàng (Demo)
              </button>
            </div>

            {savedConfigs.length > 0 && (
              <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-2 text-xs">
                <p className="font-bold text-[#081B33]">So sánh phương án đã lưu ({savedConfigs.length})</p>
                {savedConfigs.slice(0, 4).map((sc) => (
                  <div key={sc.id} className="flex justify-between border-t border-[#E4E7EC] pt-2">
                    <span className="font-medium truncate pr-2">{sc.name}</span>
                    <span className="font-mono tabular-nums shrink-0">{formatMoney(sc.estimatedSetup, currency, currencies)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const WebsiteCustomAndMaintenancePage: React.FC<{ mode: 'custom' | 'maintenance' }> = ({ mode }) => (
  <div className="bg-[#F7F9FC] min-h-screen py-12">
    <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 space-y-4">
        <div className="flex items-center gap-2 text-[#155EEF] text-xs font-mono uppercase">
          <Star className="w-4 h-4" /> {mode === 'custom' ? 'Bespoke Design' : 'Website Care & SLA'}
        </div>
        <h1 className="text-2xl font-bold text-[#081B33]">
          {mode === 'custom' ? 'Thiết kế Website theo yêu cầu riêng (UI/UX & Backend)' : 'Dịch vụ Bảo trì, Sao lưu & Tối ưu Website định kỳ'}
        </h1>
        <p className="text-sm text-[#475467]">
          {mode === 'custom'
            ? 'Dành cho doanh nghiệp cần trải nghiệm thương hiệu độc bản, tích hợp ERP/CRM/Kho hoặc hệ thống đặt lịch phức tạp.'
            : 'Giám sát uptime, cập nhật bản vá bảo mật, backup định kỳ, tối ưu tốc độ Core Web Vitals và hỗ trợ chỉnh sửa nội dung hàng tháng.'}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/websites/builder" className="px-4 py-2.5 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Ước tính nhanh tại Configurator
          </Link>
          <Link to="/contact?topic=website" className="px-4 py-2.5 text-xs font-semibold border border-[#D0D5DD] rounded-md">
            Gửi yêu cầu tư vấn
          </Link>
        </div>
      </div>
    </div>
  </div>
);
