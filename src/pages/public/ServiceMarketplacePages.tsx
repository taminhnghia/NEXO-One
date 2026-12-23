import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Plus, ShieldCheck, Store, Star } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v12Actions } from '../../stores/useV12Store';
import { getAccessiblePartnerProfile } from '../../services/accessControlService';
import { formatDate, formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';
import type { SellerType } from '../../types/v12';

// ---------------------------------------------------------------------------
// PUBLIC MULTI-VENDOR MARKETPLACE (/marketplace/services, /sellers)
// ---------------------------------------------------------------------------
export const MarketplaceServicesPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  // P0: Public marketplace ONLY shows Admin-approved 'Published' listings
  const published = useMemo(
    () =>
      db.v12.marketplaceListings.filter((l) => {
        if (l.listingStatus !== 'Published') return false;
        if (category !== 'all' && l.category !== category) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return l.title.toLowerCase().includes(q) || l.sellerName.toLowerCase().includes(q) || l.skills.some((s) => s.toLowerCase().includes(q));
        }
        return true;
      }),
    [db.v12.marketplaceListings, category, search]
  );

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(db.v12.marketplaceListings.filter((l) => l.listingStatus === 'Published').map((l) => l.category)))],
    [db.v12.marketplaceListings]
  );

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#00B8A9] uppercase">Multi-Vendor Service Marketplace</p>
            <h1 className="text-2xl font-bold text-[#081B33]">Sàn dịch vụ số từ Freelancer &amp; Agency đã kiểm duyệt ({published.length})</h1>
            <p className="text-xs text-[#667085] mt-1">Chỉ hiển thị dịch vụ đã qua phê duyệt Admin. Tách bạch GMV, phí sàn và số tiền thanh toán cho nhà bán.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/marketplace/sellers" className="px-3.5 py-2 text-xs font-semibold border border-[#D0D5DD] bg-white rounded-md">Danh bạ Nhà bán</Link>
            <Link to="/partner/listings/new" className="px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Đăng dịch vụ</Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm dịch vụ, kỹ năng, nhà bán..." className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white flex-1 min-w-[220px]" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white">
            {categories.map((c) => <option key={c} value={c}>{c === 'all' ? 'Tất cả danh mục' : c}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          {published.map((l) => {
            const minPrice = Math.min(...l.packages.map((p) => p.price));
            return (
              <div key={l.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#667085]">
                    <span>{l.category} · {l.sellerType}</span>
                    <span className="inline-flex items-center gap-0.5 font-mono text-[#081B33]"><Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {l.rating.toFixed(1)}</span>
                  </div>
                  <Link to={`/marketplace/services/${l.slug}`} className="block text-base font-bold text-[#081B33] hover:text-[#155EEF]">
                    {l.title}
                  </Link>
                  <p className="text-[#475467] line-clamp-2">{l.shortDescription}</p>
                  <p className="text-[11px] text-[#667085]">Nhà bán: <strong className="text-[#101828]">{l.sellerName}</strong> · {l.serviceArea}</p>
                </div>
                <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-[#667085]">Từ gói Basic</p>
                    <p className="text-sm font-bold font-mono tabular-nums text-[#155EEF]">{formatMoney(minPrice, currency, currencies)}</p>
                  </div>
                  <Link to={`/marketplace/services/${l.slug}`} className="px-3 py-1.5 bg-[#081B33] text-white font-semibold rounded">Xem gói</Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MarketplaceServiceDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToast = useNexoStore((s) => s.addToast);
  const navigate = useNavigate();

  const listing = db.v12.marketplaceListings.find((l) => l.slug === slug);
  const [tier, setTier] = useState<'Basic' | 'Standard' | 'Premium'>('Standard');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [brief, setBrief] = useState('');
  const [buyerName, setBuyerName] = useState('Khách hàng Demo');
  const [buyerEmail, setBuyerEmail] = useState('buyer@example.com');

  if (!listing) return <div className="max-w-3xl mx-auto px-4 py-16 text-center"><p className="font-bold">Không tìm thấy dịch vụ.</p><Link to="/marketplace/services" className="text-xs text-[#155EEF]">← Sàn dịch vụ</Link></div>;
  if (listing.listingStatus !== 'Published') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-2">
        <h1 className="text-xl font-bold text-[#081B33]">Dịch vụ đang chờ phê duyệt</h1>
        <p className="text-xs text-[#667085]">Trạng thái hiện tại: {listing.listingStatus}. Chưa xuất bản công khai trên Marketplace.</p>
      </div>
    );
  }

  const pkg = listing.packages.find((p) => p.tier === tier) || listing.packages[0];
  const addonsSum = listing.addons.filter((a) => selectedAddonIds.includes(a.id)).reduce((s, a) => s + a.price, 0);
  const gmv = pkg.price + addonsSum;
  const platformFee = Math.round((gmv * listing.platformFeePct) / 100);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <Link to="/marketplace/services" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467]">
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Marketplace
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5 text-xs">
            <div>
              <p className="font-mono text-[#00B8A9]">{listing.code} · {listing.category} · {listing.sellerType}</p>
              <h1 className="text-2xl font-bold text-[#081B33] mt-1">{listing.title}</h1>
              <p className="text-[#475467] mt-2 text-sm">{listing.description}</p>
              <p className="text-[#667085] mt-2 inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" /> Nhà bán: <Link to={`/marketplace/sellers/${listing.sellerId}`} className="font-bold text-[#155EEF] hover:underline">{listing.sellerName}</Link> · Phí sàn: {listing.platformFeePct}%</p>
            </div>
            <div className="space-y-2 pt-3 border-t border-[#E4E7EC]">
              <p className="font-bold text-sm text-[#081B33]">Dịch vụ bổ sung (Add-ons)</p>
              {listing.addons.map((a) => {
                const on = selectedAddonIds.includes(a.id);
                return (
                  <label key={a.id} className="flex items-center justify-between p-2.5 border border-[#E4E7EC] rounded cursor-pointer">
                    <span className="inline-flex items-center gap-2"><input type="checkbox" checked={on} onChange={() => setSelectedAddonIds((p) => on ? p.filter((x) => x !== a.id) : [...p, a.id])} className="accent-[#155EEF]" /> {a.name}</span>
                    <span className="font-mono font-semibold">+{formatMoney(a.price, currency, currencies)}</span>
                  </label>
                );
              })}
            </div>
            <div className="space-y-2 pt-3 border-t border-[#E4E7EC]">
              <p className="font-bold text-sm text-[#081B33]">Yêu cầu công việc (Brief)</p>
              <textarea rows={3} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Mô tả mục tiêu, deadline, tài liệu đính kèm..." className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md" />
              <div className="grid grid-cols-2 gap-2">
                <input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Tên người đặt" className="px-3 py-2 border border-[#D0D5DD] rounded-md" />
                <input value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} placeholder="Email" className="px-3 py-2 border border-[#D0D5DD] rounded-md" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-xs h-fit">
            <div className="grid grid-cols-3 gap-1 bg-[#F7F9FC] p-1 rounded-md">
              {listing.packages.map((p) => (
                <button key={p.tier} onClick={() => setTier(p.tier)} className={`py-2 font-bold rounded ${tier === p.tier ? 'bg-[#081B33] text-white' : 'text-[#475467]'}`}>{p.tier}</button>
              ))}
            </div>
            <div>
              <p className="font-bold text-sm text-[#081B33]">{pkg.title}</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#155EEF] mt-1">{formatMoney(gmv, currency, currencies)}</p>
              <p className="text-[#667085] mt-1">{pkg.deliveryDays} ngày giao hàng · {pkg.revisions} vòng sửa</p>
              <ul className="space-y-1 mt-3 border-t border-[#E4E7EC] pt-3">
                {pkg.deliverables.map((d) => <li key={d} className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> {d}</li>)}
              </ul>
            </div>
            <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded p-3 space-y-1 text-[11px] text-[#475467]">
              <div className="flex justify-between"><span>GMV đơn hàng</span><span className="font-mono">{formatMoney(gmv, currency, currencies)}</span></div>
              <div className="flex justify-between"><span>Phí nền tảng ({listing.platformFeePct}%)</span><span className="font-mono">{formatMoney(platformFee, currency, currencies)}</span></div>
              <div className="flex justify-between font-semibold text-[#081B33]"><span>Thực nhận nhà bán</span><span className="font-mono">{formatMoney(gmv - platformFee, currency, currencies)}</span></div>
            </div>
            <button
              onClick={() => {
                const res = v12Actions.placeMarketplaceOrder({
                  listingId: listing.id,
                  packageTier: pkg.tier,
                  addonIds: selectedAddonIds,
                  brief: brief || 'Triển khai theo gói đã chọn',
                  buyerName,
                  buyerEmail,
                  simulatePaid: true,
                });
                if (!res.ok) addToast({ type: 'error', title: res.message });
                else navigate('/marketplace/services');
              }}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              Đặt dịch vụ (Demo Escrow Flow)
            </button>
          </div>
        </div>
      </div>

      <SmartInterlinkSection
        contextText={`${listing.title} ${listing.category} ${listing.shortDescription}`}
      />
    </div>
  );
};

export const MarketplaceSellersPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const sellers = useMemo(() => {
    const ids = new Set(db.v12.marketplaceListings.filter((l) => l.listingStatus === 'Published').map((l) => l.sellerId));
    return db.v11.partnerProfiles.filter((p) => ids.has(p.id)).slice(0, 24);
  }, [db.v12.marketplaceListings, db.v11.partnerProfiles]);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33]">Danh bạ Nhà bán trên Marketplace ({sellers.length})</h1>
            <p className="text-xs text-[#667085] mt-1">Các Freelancer, Agency và nhà cung cấp đã có dịch vụ xuất bản.</p>
          </div>
          <Link to="/marketplace/services" className="text-xs font-semibold text-[#155EEF]">← Sàn dịch vụ</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {sellers.map((s) => (
            <Link key={s.id} to={`/marketplace/sellers/${s.slug}`} className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[#667085]">{s.code}</span>
                <span className="font-semibold text-[#00B8A9]">{s.level}</span>
              </div>
              <p className="text-base font-bold text-[#081B33]">{s.displayName}</p>
              <p className="text-[#475467]">{s.entityType} · {s.province}</p>
              <p className="text-[#667085]">{s.completedProjects} dự án · {s.rating.toFixed(1)}/5</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export const MarketplaceSellerDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const seller = db.v11.partnerProfiles.find((p) => p.slug === slug || p.id === slug);
  if (!seller) return <div className="max-w-3xl mx-auto px-4 py-16 text-center"><p className="font-bold">Không tìm thấy nhà bán.</p><Link to="/marketplace/sellers" className="text-xs text-[#155EEF]">← Danh bạ</Link></div>;
  const listings = db.v12.marketplaceListings.filter((l) => l.sellerId === seller.id && l.listingStatus === 'Published');
  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-2">
          <p className="text-xs font-mono text-[#00B8A9]">{seller.code} · {seller.entityType} · {seller.province}</p>
          <h1 className="text-2xl font-bold text-[#081B33]">{seller.displayName}</h1>
          <p className="text-sm text-[#475467]">{seller.intro}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {listings.map((l) => (
            <Link key={l.id} to={`/marketplace/services/${l.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-1.5">
              <p className="font-bold text-sm text-[#081B33]">{l.title}</p>
              <p className="text-[#475467]">{l.shortDescription}</p>
              <p className="font-mono font-bold text-[#155EEF]">Từ {formatMoney(Math.min(...l.packages.map((p) => p.price)))}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// PARTNER SELLER CENTER (/partner/listings, /partner/seller-orders)
// ---------------------------------------------------------------------------
export const PartnerListingsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const profile = getAccessiblePartnerProfile(db, {
    activeRole,
    activePartnerProfileId: db.v11.activePartnerProfileId,
  });

  if (!profile) {
    return (
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center text-xs text-[#667085]">
        Vui lòng chọn hồ sơ đối tác hợp lệ để quản lý dịch vụ Marketplace.
      </div>
    );
  }

  const mine = db.v12.marketplaceListings.filter((l) => l.sellerId === profile.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2"><Store className="w-6 h-6 text-[#155EEF]" /> Dịch vụ Marketplace của tôi ({mine.length})</h1>
          <p className="text-xs text-[#667085] mt-1">Mọi dịch vụ mới tạo ở trạng thái Draft và cần Admin phê duyệt trước khi hiển thị công khai.</p>
        </div>
        <Link to="/partner/listings/new" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
          <Plus className="w-3.5 h-3.5" /> Tạo dịch vụ mới
        </Link>
      </div>
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[680px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
            <tr><th className="p-3">Mã / Tên</th><th className="p-3">Danh mục</th><th className="p-3">Trạng thái</th><th className="p-3 text-right">Thao tác</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {mine.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-[#667085]">Chưa có dịch vụ nào. Bấm "Tạo dịch vụ mới" để bắt đầu.</td></tr>
            ) : mine.map((l) => (
              <tr key={l.id}>
                <td className="p-3"><p className="font-mono text-[#667085]">{l.code}</p><p className="font-bold text-[#081B33]">{l.title}</p></td>
                <td className="p-3">{l.category}</td>
                <td className="p-3"><StatusText status={l.listingStatus} /></td>
                <td className="p-3 text-right space-x-2">
                  <Link to={`/partner/listings/${l.id}/edit`} className="text-[#155EEF] font-semibold hover:underline">Sửa</Link>
                  {(l.listingStatus === 'Draft' || l.listingStatus === 'Revision Requested') && (
                    <button onClick={() => v12Actions.submitSellerListing(l.id)} className="px-2.5 py-1 bg-[#081B33] text-white font-semibold rounded">Gửi duyệt</button>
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

export const PartnerListingEditorPage: React.FC = () => {
  const { id } = useParams();
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const navigate = useNavigate();
  const addToast = useNexoStore((s) => s.addToast);
  const profile = getAccessiblePartnerProfile(db, { activeRole, activePartnerProfileId: db.v11.activePartnerProfileId });
  const existing = id ? db.v12.marketplaceListings.find((l) => l.id === id) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [category, setCategory] = useState(existing?.category || 'Thiết kế & UI/UX');
  const [shortDesc, setShortDesc] = useState(existing?.shortDescription || '');
  const [basicPrice, setBasicPrice] = useState(existing?.packages[0]?.price || 3500000);
  const [stdPrice, setStdPrice] = useState(existing?.packages[1]?.price || 7500000);
  const [prePrice, setPrePrice] = useState(existing?.packages[2]?.price || 15000000);

  if (!profile) {
    return <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center text-xs text-[#667085]">Chưa xác định hồ sơ đối tác hợp lệ.</div>;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (existing) {
      const res = v12Actions.updateSellerListing(existing.id, { title, category, shortDescription: shortDesc, description: shortDesc });
      if (!res.ok) addToast({ type: 'error', title: res.message });
      else navigate('/partner/listings');
    } else {
      const res = v12Actions.createSellerListing({
        title,
        sellerId: profile.id,
        sellerName: profile.displayName,
        sellerType: (profile.entityType === 'Agency' ? 'Agency' : 'Freelancer') as SellerType,
        ownershipType: 'PARTNER_SERVICE',
        category,
        serviceType: 'PROJECT',
        shortDescription: shortDesc || title,
        description: shortDesc || title,
        serviceArea: profile.serviceArea,
        skills: profile.skills.slice(0, 4),
        platformFeePct: 12,
        capacityPerMonth: 5,
        packages: [
          { tier: 'Basic', title: 'Gói cơ bản', price: basicPrice, deliveryDays: 5, revisions: 2, deliverables: ['Bàn giao tiêu chuẩn'] },
          { tier: 'Standard', title: 'Gói tiêu chuẩn', price: stdPrice, deliveryDays: 10, revisions: 4, deliverables: ['Bàn giao đầy đủ', 'File nguồn'] },
          { tier: 'Premium', title: 'Gói cao cấp', price: prePrice, deliveryDays: 15, revisions: 6, deliverables: ['Trọn gói ưu tiên', 'Hỗ trợ 30 ngày'] },
        ],
        addons: [],
        buyerRequirements: ['Mô tả yêu cầu dự án'],
        faqs: [],
        portfolioLinks: [],
      });
      if (!res.ok) addToast({ type: 'error', title: res.message });
      else navigate('/partner/listings');
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33]">{existing ? `Chỉnh sửa ${existing.code}` : 'Tạo dịch vụ Marketplace mới (Draft)'}</h1>
      <form onSubmit={handleSubmit} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-xs">
        <div><label className="font-semibold">Tiêu đề dịch vụ *</label><input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md" /></div>
        <div><label className="font-semibold">Danh mục</label><input value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md" /></div>
        <div><label className="font-semibold">Mô tả ngắn</label><textarea rows={3} value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md" /></div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className="font-semibold">Giá Basic</label><input type="number" value={basicPrice} onChange={(e) => setBasicPrice(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#D0D5DD] rounded-md" /></div>
          <div><label className="font-semibold">Giá Standard</label><input type="number" value={stdPrice} onChange={(e) => setStdPrice(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#D0D5DD] rounded-md" /></div>
          <div><label className="font-semibold">Giá Premium</label><input type="number" value={prePrice} onChange={(e) => setPrePrice(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#D0D5DD] rounded-md" /></div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Lưu bản nháp</button>
          <Link to="/partner/listings" className="px-4 py-2 border border-[#D0D5DD] rounded-md">Hủy</Link>
        </div>
      </form>
    </div>
  );
};

export const PartnerSellerOrdersPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const profile = getAccessiblePartnerProfile(db, { activeRole, activePartnerProfileId: db.v11.activePartnerProfileId });
  if (!profile) return <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center text-xs text-[#667085]">Chưa xác định hồ sơ nhà bán.</div>;

  const orders = db.v12.marketplaceOrders.filter((o) => o.sellerId === profile.id);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33]">Đơn hàng Marketplace của tôi ({orders.length})</h1>
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[720px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
            <tr><th className="p-3">Mã / Dịch vụ</th><th className="p-3">Khách mua</th><th className="p-3 text-right">GMV</th><th className="p-3 text-right">Thực nhận</th><th className="p-3">Trạng thái</th><th className="p-3 text-right">Chi tiết</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {orders.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-[#667085]">Chưa có đơn hàng nào.</td></tr> : orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3"><p className="font-mono text-[#155EEF]">{o.code}</p><p className="font-semibold">{o.listingTitle}</p></td>
                <td className="p-3">{o.buyerName}</td>
                <td className="p-3 text-right font-mono">{formatMoney(o.gmvAmount)}</td>
                <td className="p-3 text-right font-mono font-bold text-[#16A34A]">{formatMoney(o.sellerPayableAmount)}</td>
                <td className="p-3"><StatusText status={o.orderStatus} /></td>
                <td className="p-3 text-right"><Link to={`/partner/seller-orders/${o.id}`} className="text-[#155EEF] font-semibold hover:underline">Mở</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PartnerSellerOrderDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const addToast = useNexoStore((s) => s.addToast);
  const order = db.v12.marketplaceOrders.find((o) => o.id === id);
  const [deliveryUrl, setDeliveryUrl] = useState('https://preview.example.com/deliverable');

  if (!order) return <div className="p-8 text-center text-xs">Không tìm thấy đơn Marketplace.</div>;

  return (
    <div className="max-w-3xl space-y-5 text-xs">
      <Link to="/partner/seller-orders" className="inline-flex items-center gap-1 font-semibold text-[#475467]"><ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách đơn</Link>
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <p className="font-mono text-[#155EEF]">{order.code}</p>
            <h1 className="text-xl font-bold text-[#081B33]">{order.listingTitle} ({order.packageTier})</h1>
            <p className="text-[#667085] mt-1">Khách: {order.buyerName} · {order.buyerEmail}</p>
          </div>
          <StatusText status={order.orderStatus} />
        </div>
        <p className="p-3 bg-[#F7F9FC] border border-[#E4E7EC] rounded">Brief: {order.brief}</p>
        <div className="grid grid-cols-3 gap-3">
          <div className="border border-[#E4E7EC] rounded p-3"><p className="text-[#667085]">GMV</p><p className="font-mono font-bold mt-1">{formatMoney(order.gmvAmount)}</p></div>
          <div className="border border-[#E4E7EC] rounded p-3"><p className="text-[#667085]">Phí sàn ({order.platformFeePct}%)</p><p className="font-mono font-bold mt-1">{formatMoney(order.platformFeeAmount)}</p></div>
          <div className="border border-[#E4E7EC] rounded p-3"><p className="text-[#667085]">Thực nhận</p><p className="font-mono font-bold text-[#16A34A] mt-1">{formatMoney(order.sellerPayableAmount)}</p></div>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <input value={deliveryUrl} onChange={(e) => setDeliveryUrl(e.target.value)} className="flex-1 px-3 py-2 border border-[#D0D5DD] rounded-md font-mono" />
          {order.orderStatus === 'Waiting Seller Acceptance' && (
            <button onClick={() => { const r = v12Actions.updateMarketplaceOrderStatus(order.id, 'In Progress', 'Nhà bán đã nhận việc'); if (!r.ok) addToast({ type: 'error', title: r.message }); }} className="px-3.5 py-2 bg-[#081B33] text-white font-semibold rounded-md">Nhận việc</button>
          )}
          {(order.orderStatus === 'In Progress' || order.orderStatus === 'Revision Requested') && (
            <button onClick={() => { const r = v12Actions.updateMarketplaceOrderStatus(order.id, 'Delivered', 'Bàn giao sản phẩm', deliveryUrl); if (!r.ok) addToast({ type: 'error', title: r.message }); }} className="px-3.5 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Nộp bàn giao</button>
          )}
          {order.orderStatus === 'Delivered' && (
            <button onClick={() => { const r = v12Actions.updateMarketplaceOrderStatus(order.id, 'Accepted', 'Nghiệm thu hoàn tất (Demo)'); if (!r.ok) addToast({ type: 'error', title: r.message }); }} className="px-3.5 py-2 bg-[#16A34A] text-white font-semibold rounded-md">Xác nhận hoàn tất (Demo)</button>
          )}
        </div>
        <div className="border-t border-[#E4E7EC] pt-3 space-y-1.5">
          <p className="font-bold">Timeline đơn hàng</p>
          {order.timeline.map((t, i) => <p key={i} className="text-[#475467] font-mono text-[11px]">{formatDate(t.time)} · {t.actor} — {t.label}</p>)}
        </div>
      </div>
    </div>
  );
};
