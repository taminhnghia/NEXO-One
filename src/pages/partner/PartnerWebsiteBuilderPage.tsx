import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Monitor, Smartphone, Palette } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { getAccessiblePartnerProfile } from '../../services/accessControlService';

export const PartnerWebsiteBuilderPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const profile = getAccessiblePartnerProfile(db, {
    activeRole,
    activePartnerProfileId: db.v11.activePartnerProfileId,
  });

  const themes = db.v12.partnerWebsiteThemes;
  const existingStore = profile ? db.v11.partnerStores.find((s) => s.partnerId === profile.id) : undefined;

  const [selectedThemeId, setSelectedThemeId] = useState(themes[0]?.id || '');
  const [title, setTitle] = useState(existingStore?.title || (profile ? `${profile.displayName} Digital` : 'Partner Store'));
  const [tagline, setTagline] = useState(existingStore?.tagline || 'Tư vấn chuyển đổi số và triển khai trọn gói cùng NEXO ONE.');
  const [about, setAbout] = useState(existingStore?.about || (profile?.intro || 'Đối tác phân phối & triển khai giải pháp số chính thức.'));
  const [primaryColor, setPrimaryColor] = useState(existingStore?.brandColor || themes[0]?.defaultPrimaryColor || '#081B33');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  if (!profile) {
    return (
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center text-xs text-[#667085]">
        Vui lòng chọn hồ sơ đối tác hợp lệ trước khi tùy chỉnh Partner Mini Website.
      </div>
    );
  }

  const slug = existingStore?.slug || `store-${profile.code.toLowerCase()}`;
  const theme = themes.find((t) => t.id === selectedThemeId) || themes[0];

  const handlePublish = () => {
    v11Actions.savePartnerStore({
      id: existingStore?.id || `PST-${profile.id}`,
      code: existingStore?.code || `STORE-${profile.code}`,
      partnerId: profile.id,
      slug,
      title,
      tagline,
      about,
      brandColor: primaryColor,
      contactEmail: profile.email,
      contactPhone: profile.phone,
      featuredProductIds: existingStore?.featuredProductIds || db.products.slice(0, 6).map((p) => p.id),
      allowedCategoryIds: existingStore?.allowedCategoryIds || ['CAT-01', 'CAT-02'],
      published: true,
      visits: existingStore?.visits || 0,
      leadsCount: existingStore?.leadsCount || 0,
      ordersCount: existingStore?.ordersCount || 0,
      revenue: existingStore?.revenue || 0,
      status: 'active',
      createdAt: existingStore?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDemo: true,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2"><Palette className="w-6 h-6 text-[#155EEF]" /> Partner Mini Website Builder (6 giao diện)</h1>
          <p className="text-xs text-[#667085] mt-1">Tùy biến giao diện thương hiệu riêng và xuất bản tại <code>/p/{slug}</code>.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePublish} className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Lưu &amp; Xuất bản
          </button>
          <Link to={`/p/${slug}`} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#D0D5DD] bg-white rounded-md">
            <Globe className="w-3.5 h-3.5" /> Mở /p/{slug}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
          <div>
            <p className="font-bold text-[#081B33] mb-2">Chọn giao diện mẫu ({themes.length} themes)</p>
            <div className="grid grid-cols-2 gap-2">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedThemeId(t.id);
                    setPrimaryColor(t.defaultPrimaryColor);
                  }}
                  className={`p-3 text-left border rounded-md ${selectedThemeId === t.id ? 'border-[#155EEF] bg-[#EFF5FF]' : 'border-[#E4E7EC]'}`}
                >
                  <span className="inline-block w-3 h-3 rounded-full mr-1.5 align-middle" style={{ backgroundColor: t.defaultPrimaryColor }} />
                  <span className="font-bold text-[#081B33]">{t.name}</span>
                  <p className="text-[10px] text-[#667085] mt-1 line-clamp-2">{t.recommendedFor}</p>
                </button>
              ))}
            </div>
          </div>
          <div><label className="font-semibold">Tiêu đề Website</label><input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md" /></div>
          <div><label className="font-semibold">Khẩu hiệu</label><input value={tagline} onChange={(e) => setTagline(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md" /></div>
          <div><label className="font-semibold">Giới thiệu năng lực</label><textarea rows={3} value={about} onChange={(e) => setAbout(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md" /></div>
          <div className="flex items-center gap-3"><label className="font-semibold">Màu thương hiệu</label><input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-10 h-8" /></div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#081B33]">Xem trước trực tiếp · Theme: {theme?.name}</span>
            <div className="flex gap-1 bg-white border border-[#E4E7EC] rounded p-0.5">
              <button onClick={() => setViewport('desktop')} className={`p-1.5 rounded ${viewport === 'desktop' ? 'bg-[#081B33] text-white' : 'text-[#667085]'}`}><Monitor className="w-3.5 h-3.5" /></button>
              <button onClick={() => setViewport('mobile')} className={`p-1.5 rounded ${viewport === 'mobile' ? 'bg-[#081B33] text-white' : 'text-[#667085]'}`}><Smartphone className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          <div className={`mx-auto bg-white border border-[#E4E7EC] rounded-lg overflow-hidden shadow-sm transition-all ${viewport === 'mobile' ? 'w-[340px]' : 'w-full'}`}>
            <div className="p-6 text-white space-y-2" style={{ backgroundColor: primaryColor }}>
              <p className="text-[10px] font-mono uppercase opacity-80">{theme?.code} · Đối tác chính thức NEXO ONE</p>
              <h2 className="text-2xl font-bold">{title}</h2>
              <p className="text-xs opacity-90">{tagline}</p>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-[#475467]">{about}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {db.products.slice(0, 4).map((p) => (
                  <div key={p.id} className="border border-[#E4E7EC] rounded p-3">
                    <p className="font-bold text-[#081B33]">{p.name}</p>
                    <p className="text-[11px] text-[#667085] mt-1">{p.shortDescription.slice(0, 65)}...</p>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-[#667085] border-t border-[#E4E7EC] pt-3">
                Liên hệ: {profile.email} · {profile.phone} · Mã giới thiệu: <strong className="font-mono">{profile.referralCode}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
