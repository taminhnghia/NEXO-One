import { useNexoStore } from './useNexoStore';
import { demoRepository } from '../repositories/storage';
import { ROLE_DEFINITIONS } from '../config/roles';
import { genId, slugify } from '../utils/format';
import { appendLedgerEntryImmutable } from '../services/partnerLedgerService';
import type { NexoDatabase, RoleKey } from '../types';
import type {
  AiServiceV12,
  CloudConfigPreset,
  CreativeServiceV12,
  CustomerOwnershipHistoryItem,
  CustomerOwnershipRecord,
  DisputeCase,
  DomainExtensionMaster,
  EmailPlanV12,
  HostingPlanV12,
  ListingStatus,
  MarketingPackageV12,
  MarketplaceListing,
  MarketplaceOrder,
  MarketplaceOrderStatus,
  RenewalAttributionPolicy,
  SellerSettlement,
  ServiceDetailTemplateKey,
  WebsiteModuleV12,
  WebsiteTemplateV12,
} from '../types/v12';

function mutateV12(mutator: (db: NexoDatabase) => void) {
  const current = useNexoStore.getState().db;
  const cloned = structuredClone(current);
  mutator(cloned);
  demoRepository.save(cloned);
  useNexoStore.setState({ db: cloned });
}

function isAdminRole(role: RoleKey): boolean {
  return role === 'admin' || role === 'super_admin';
}

function isFinanceOrAdmin(role: RoleKey): boolean {
  return role === 'admin' || role === 'super_admin' || role === 'finance';
}

export interface PartnerReconciliationRow {
  partnerId: string;
  partnerName: string;
  referralCode: string;
  pendingBalance: number;
  availableBalance: number;
  reservedBalance: number;
  paidBalance: number;
  reversedBalance: number;
  adjustmentBalance: number;
  ledgerNetSum: number;
  ledgerEntriesCount: number;
  duplicateKeysCount: number;
  legacyPartnerBalanceDiff: number;
  status: 'ok' | 'warning';
}

export interface LedgerReconciliationReport {
  generatedAt: string;
  totalEntries: number;
  duplicateIdempotencyKeys: string[];
  rows: PartnerReconciliationRow[];
  totalPending: number;
  totalAvailable: number;
  totalReserved: number;
  totalPaid: number;
  totalReversed: number;
  totalAdjustment: number;
  isHealthy: boolean;
}

/**
 * Generates a full reconciliation report across Partner Profiles, Legacy Partners,
 * Commissions, Payouts, and the Immutable Partner Ledger.
 */
export function buildLedgerReconciliationReport(db: NexoDatabase): LedgerReconciliationReport {
  const entries = db.v11.partnerLedger || [];
  const keyCounts = new Map<string, number>();
  for (const e of entries) {
    keyCounts.set(e.idempotencyKey, (keyCounts.get(e.idempotencyKey) || 0) + 1);
  }
  const duplicateIdempotencyKeys = Array.from(keyCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([key]) => key);

  const rows: PartnerReconciliationRow[] = db.v11.partnerProfiles.map((pp) => {
    const pEntries = entries.filter((e) => e.partnerId === pp.id);
    const ledgerNetSum = pEntries.reduce((sum, e) => sum + e.amount, 0);
    const legacy = db.partners.find(
      (p) => p.id === pp.linkedPartnerId || p.id === pp.id || p.referralCode === pp.referralCode
    );
    const legacyDiff = legacy
      ? Math.abs(legacy.availableBalance - pp.availableBalance) +
        Math.abs(legacy.pendingBalance - pp.pendingBalance) +
        Math.abs(legacy.paidBalance - pp.paidBalance)
      : 0;
    const dupCount = pEntries.filter((e) => (keyCounts.get(e.idempotencyKey) || 0) > 1).length;
    return {
      partnerId: pp.id,
      partnerName: pp.displayName,
      referralCode: pp.referralCode,
      pendingBalance: pp.pendingBalance,
      availableBalance: pp.availableBalance,
      reservedBalance: pp.reservedBalance,
      paidBalance: pp.paidBalance,
      reversedBalance: pp.reversedBalance,
      adjustmentBalance: pp.adjustmentBalance,
      ledgerNetSum,
      ledgerEntriesCount: pEntries.length,
      duplicateKeysCount: dupCount,
      legacyPartnerBalanceDiff: legacyDiff,
      status: dupCount > 0 || legacyDiff > 0 ? 'warning' : 'ok',
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    totalEntries: entries.length,
    duplicateIdempotencyKeys,
    rows,
    totalPending: rows.reduce((s, r) => s + r.pendingBalance, 0),
    totalAvailable: rows.reduce((s, r) => s + r.availableBalance, 0),
    totalReserved: rows.reduce((s, r) => s + r.reservedBalance, 0),
    totalPaid: rows.reduce((s, r) => s + r.paidBalance, 0),
    totalReversed: rows.reduce((s, r) => s + r.reversedBalance, 0),
    totalAdjustment: rows.reduce((s, r) => s + r.adjustmentBalance, 0),
    isHealthy: duplicateIdempotencyKeys.length === 0 && rows.every((r) => r.status === 'ok'),
  };
}

export const v12Actions = {
  // --- Domain Search History & Favorites ---
  addDomainSearchHistory(query: string) {
    const clean = query.trim().toLowerCase();
    if (!clean) return;
    mutateV12((d) => {
      d.v12.domainSearchHistory = [
        { query: clean, timestamp: new Date().toISOString() },
        ...d.v12.domainSearchHistory.filter((x) => x.query !== clean),
      ].slice(0, 15);
    });
  },

  toggleFavoriteDomain(domain: string) {
    const clean = domain.trim().toLowerCase();
    if (!clean) return;
    mutateV12((d) => {
      const exists = d.v12.favoriteDomains.includes(clean);
      d.v12.favoriteDomains = exists
        ? d.v12.favoriteDomains.filter((x) => x !== clean)
        : [clean, ...d.v12.favoriteDomains].slice(0, 50);
    });
  },

  toggleSavedExpert(partnerId: string) {
    mutateV12((d) => {
      const exists = d.v12.savedExpertIds.includes(partnerId);
      d.v12.savedExpertIds = exists
        ? d.v12.savedExpertIds.filter((x) => x !== partnerId)
        : [partnerId, ...d.v12.savedExpertIds];
    });
  },

  // --- Domain Extension Pricing Master CRUD (Admin only) ---
  upsertDomainExtension(ext: DomainExtensionMaster): { ok: boolean; message: string } {
    const role = useNexoStore.getState().activeRole;
    if (!isFinanceOrAdmin(role)) {
      return { ok: false, message: 'Chỉ Admin hoặc Finance mới có quyền cập nhật bảng giá tên miền.' };
    }
    const now = new Date().toISOString();
    const normExt = ext.extension.trim().toLowerCase().startsWith('.')
      ? ext.extension.trim().toLowerCase()
      : `.${ext.extension.trim().toLowerCase()}`;
    mutateV12((d) => {
      const idx = d.v12.domainExtensions.findIndex((e) => e.id === ext.id);
      const record: DomainExtensionMaster = {
        ...ext,
        extension: normExt,
        updatedAt: now,
        createdAt: idx >= 0 ? d.v12.domainExtensions[idx].createdAt : now,
      };
      if (idx >= 0) d.v12.domainExtensions[idx] = record;
      else d.v12.domainExtensions = [record, ...d.v12.domainExtensions];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu bảng giá đuôi ${normExt}` });
    return { ok: true, message: `Đã lưu ${normExt}. Giao dịch mới sẽ áp dụng giá mới, đơn cũ giữ snapshot.` };
  },

  setDomainExtensionStatus(id: string, status: 'active' | 'inactive' | 'archived') {
    const role = useNexoStore.getState().activeRole;
    if (!isAdminRole(role)) return { ok: false, message: 'Chỉ Admin có quyền thay đổi trạng thái bảng giá.' };
    mutateV12((d) => {
      const e = d.v12.domainExtensions.find((x) => x.id === id);
      if (e) {
        e.status = status;
        e.updatedAt = new Date().toISOString();
      }
    });
    return { ok: true, message: 'Đã cập nhật trạng thái.' };
  },

  // --- Generic Master Data Upsert/Duplicate/Status helpers ---
  upsertHostingPlan(plan: HostingPlanV12) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    mutateV12((d) => {
      const idx = d.v12.hostingPlans.findIndex((x) => x.id === plan.id);
      if (idx >= 0) d.v12.hostingPlans[idx] = { ...plan, updatedAt: now };
      else d.v12.hostingPlans = [{ ...plan, createdAt: now, updatedAt: now }, ...d.v12.hostingPlans];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu gói Hosting: ${plan.name}` });
    return { ok: true, message: 'OK' };
  },

  upsertCloudPreset(preset: CloudConfigPreset) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    mutateV12((d) => {
      const idx = d.v12.cloudPresets.findIndex((x) => x.id === preset.id);
      if (idx >= 0) d.v12.cloudPresets[idx] = { ...preset, updatedAt: now };
      else d.v12.cloudPresets = [{ ...preset, createdAt: now, updatedAt: now }, ...d.v12.cloudPresets];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu gói Cloud: ${preset.name}` });
    return { ok: true, message: 'OK' };
  },

  upsertEmailPlan(plan: EmailPlanV12) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    mutateV12((d) => {
      const idx = d.v12.emailPlans.findIndex((x) => x.id === plan.id);
      if (idx >= 0) d.v12.emailPlans[idx] = { ...plan, updatedAt: now };
      else d.v12.emailPlans = [{ ...plan, createdAt: now, updatedAt: now }, ...d.v12.emailPlans];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu gói Email: ${plan.name}` });
    return { ok: true, message: 'OK' };
  },

  upsertWebsiteTemplate(tpl: WebsiteTemplateV12) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    mutateV12((d) => {
      const idx = d.v12.websiteTemplates.findIndex((x) => x.id === tpl.id);
      if (idx >= 0) d.v12.websiteTemplates[idx] = { ...tpl, updatedAt: now };
      else d.v12.websiteTemplates = [{ ...tpl, createdAt: now, updatedAt: now }, ...d.v12.websiteTemplates];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu mẫu Website: ${tpl.name}` });
    return { ok: true, message: 'OK' };
  },

  upsertWebsiteModule(mod: WebsiteModuleV12) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    mutateV12((d) => {
      const idx = d.v12.websiteModules.findIndex((x) => x.id === mod.id);
      if (idx >= 0) d.v12.websiteModules[idx] = mod;
      else d.v12.websiteModules = [mod, ...d.v12.websiteModules];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu module Website: ${mod.name}` });
    return { ok: true, message: 'OK' };
  },

  upsertMarketingPackage(pkg: MarketingPackageV12) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    mutateV12((d) => {
      const idx = d.v12.marketingPackages.findIndex((x) => x.id === pkg.id);
      if (idx >= 0) d.v12.marketingPackages[idx] = { ...pkg, updatedAt: now };
      else d.v12.marketingPackages = [{ ...pkg, createdAt: now, updatedAt: now }, ...d.v12.marketingPackages];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu gói Marketing: ${pkg.name}` });
    return { ok: true, message: 'OK' };
  },

  upsertCreativeService(svc: CreativeServiceV12) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    mutateV12((d) => {
      const idx = d.v12.creativeServices.findIndex((x) => x.id === svc.id);
      if (idx >= 0) d.v12.creativeServices[idx] = { ...svc, updatedAt: now };
      else d.v12.creativeServices = [{ ...svc, createdAt: now, updatedAt: now }, ...d.v12.creativeServices];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu dịch vụ Creative: ${svc.name}` });
    return { ok: true, message: 'OK' };
  },

  upsertAiService(svc: AiServiceV12) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    mutateV12((d) => {
      const idx = d.v12.aiServices.findIndex((x) => x.id === svc.id);
      if (idx >= 0) d.v12.aiServices[idx] = { ...svc, updatedAt: now };
      else d.v12.aiServices = [{ ...svc, createdAt: now, updatedAt: now }, ...d.v12.aiServices];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu dịch vụ AI: ${svc.name}` });
    return { ok: true, message: 'OK' };
  },

  setProductTemplateAssignment(productId: string, templateKey: ServiceDetailTemplateKey) {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    mutateV12((d) => {
      d.v12.productTemplateAssignments[productId] = templateKey;
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã gán template ${templateKey}` });
    return { ok: true, message: 'OK' };
  },

  duplicateMasterEntity(
    entity:
      | 'domainExtensions'
      | 'hostingPlans'
      | 'cloudPresets'
      | 'emailPlans'
      | 'websiteTemplates'
      | 'marketingPackages'
      | 'creativeServices'
      | 'aiServices',
    id: string
  ): { ok: boolean; message: string } {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    const now = new Date().toISOString();
    let clonedName = '';
    mutateV12((d) => {
      const list = d.v12[entity] as unknown as Array<Record<string, unknown>>;
      const orig = list.find((item) => item.id === id);
      if (!orig) return;
      const copy = structuredClone(orig);
      copy.id = genId(entity.slice(0, 3).toUpperCase());
      copy.code = `${String(orig.code || 'ITEM')}-COPY`;
      copy.status = 'inactive';
      copy.createdAt = now;
      copy.updatedAt = now;
      if (typeof orig.name === 'string') {
        copy.name = `${orig.name} (Bản sao)`;
        clonedName = String(copy.name);
      }
      if (typeof orig.extension === 'string') {
        copy.extension = `${orig.extension}-copy`;
        clonedName = String(copy.extension);
      }
      if (typeof orig.slug === 'string') {
        copy.slug = `${orig.slug}-${String(copy.id).slice(-4).toLowerCase()}`;
      }
      list.unshift(copy);
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã nhân bản ${clonedName || id} (tạm ẩn).` });
    return { ok: true, message: 'Đã nhân bản.' };
  },

  setMasterEntityStatus(
    entity:
      | 'domainExtensions'
      | 'hostingPlans'
      | 'cloudPresets'
      | 'emailPlans'
      | 'websiteTemplates'
      | 'marketingPackages'
      | 'creativeServices'
      | 'aiServices',
    id: string,
    status: 'active' | 'inactive' | 'archived'
  ): { ok: boolean; message: string } {
    if (!isAdminRole(useNexoStore.getState().activeRole)) return { ok: false, message: 'Cần quyền Admin.' };
    mutateV12((d) => {
      const list = d.v12[entity] as Array<{ id: string; status: string; updatedAt?: string }>;
      const target = list.find((x) => x.id === id);
      if (target) {
        target.status = status;
        target.updatedAt = new Date().toISOString();
      }
    });
    return { ok: true, message: `Đã chuyển trạng thái sang ${status}.` };
  },

  // --- Multi-Vendor Marketplace: Seller Listings (Approval Mandatory) ---
  createSellerListing(
    input: Omit<MarketplaceListing, 'id' | 'code' | 'slug' | 'rating' | 'reviewsCount' | 'completedOrders' | 'listingStatus' | 'status' | 'createdAt' | 'updatedAt'>
  ): { ok: boolean; message: string; listing?: MarketplaceListing } {
    const state = useNexoStore.getState();
    const role = state.activeRole;
    if (!(role === 'partner' || isAdminRole(role))) {
      return { ok: false, message: 'Chỉ đối tác (Partner) hoặc Admin mới được tạo dịch vụ Marketplace.' };
    }
    if (!input.sellerId) {
      return { ok: false, message: 'Chưa xác định hồ sơ nhà bán (sellerId) hợp lệ.' };
    }
    const now = new Date().toISOString();
    const id = genId('LST');
    // P0: Always create as Draft — never auto-publish without Admin approval
    const listing: MarketplaceListing = {
      ...input,
      id,
      code: `MKP-${String(state.db.v12.marketplaceListings.length + 1).padStart(3, '0')}`,
      slug: slugify(`${input.title}-${id.slice(-4)}`),
      rating: 5,
      reviewsCount: 0,
      completedOrders: 0,
      listingStatus: 'Draft',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    mutateV12((d) => {
      d.v12.marketplaceListings = [listing, ...d.v12.marketplaceListings];
    });
    state.addToast({ type: 'success', title: `Đã tạo bản nháp dịch vụ ${listing.code}. Gửi duyệt để xuất bản.` });
    return { ok: true, message: 'Đã tạo bản nháp.', listing };
  },

  updateSellerListing(listingId: string, patch: Partial<MarketplaceListing>): { ok: boolean; message: string } {
    const state = useNexoStore.getState();
    const role = state.activeRole;
    const existing = state.db.v12.marketplaceListings.find((l) => l.id === listingId);
    if (!existing) return { ok: false, message: 'Không tìm thấy listing.' };
    if (role === 'partner' && existing.sellerId !== state.db.v11.activePartnerProfileId) {
      return { ok: false, message: 'Truy cập bị từ chối: Listing này thuộc nhà bán khác.' };
    }
    if (!(role === 'partner' || isAdminRole(role))) {
      return { ok: false, message: 'Không có quyền chỉnh sửa listing.' };
    }
    // Non-admin cannot self-publish or self-approve
    const safePatch: Partial<MarketplaceListing> = { ...patch };
    if (!isAdminRole(role)) {
      delete safePatch.listingStatus;
      delete safePatch.approvedBy;
      delete safePatch.approvedAt;
      delete safePatch.platformFeePct;
    }
    mutateV12((d) => {
      const target = d.v12.marketplaceListings.find((l) => l.id === listingId);
      if (!target) return;
      Object.assign(target, safePatch, { updatedAt: new Date().toISOString() });
    });
    state.addToast({ type: 'success', title: 'Đã lưu thay đổi dịch vụ Marketplace.' });
    return { ok: true, message: 'Đã lưu.' };
  },

  submitSellerListing(listingId: string): { ok: boolean; message: string } {
    const state = useNexoStore.getState();
    const existing = state.db.v12.marketplaceListings.find((l) => l.id === listingId);
    if (!existing) return { ok: false, message: 'Không tìm thấy listing.' };
    if (state.activeRole === 'partner' && existing.sellerId !== state.db.v11.activePartnerProfileId) {
      return { ok: false, message: 'Bạn chỉ có thể gửi duyệt listing của chính mình.' };
    }
    mutateV12((d) => {
      const l = d.v12.marketplaceListings.find((x) => x.id === listingId);
      if (!l) return;
      l.listingStatus = 'Submitted';
      l.updatedAt = new Date().toISOString();
    });
    state.addToast({ type: 'info', title: `Đã gửi duyệt listing ${existing.code}. Chờ Admin phê duyệt.` });
    return { ok: true, message: 'Đã gửi duyệt.' };
  },

  reviewMarketplaceListing(
    listingId: string,
    decision: Extract<ListingStatus, 'Under Review' | 'Revision Requested' | 'Approved' | 'Published' | 'Paused' | 'Suspended' | 'Archived'>,
    note: string,
    platformFeePct?: number
  ): { ok: boolean; message: string } {
    const role = useNexoStore.getState().activeRole;
    if (!isAdminRole(role)) {
      return { ok: false, message: 'Chỉ Admin hoặc Super Admin mới có quyền phê duyệt listing Marketplace.' };
    }
    const now = new Date().toISOString();
    const actor = ROLE_DEFINITIONS[role].label;
    mutateV12((d) => {
      const l = d.v12.marketplaceListings.find((x) => x.id === listingId);
      if (!l) return;
      l.listingStatus = decision;
      l.reviewNote = note;
      if (platformFeePct !== undefined && platformFeePct >= 0 && platformFeePct <= 50) {
        l.platformFeePct = platformFeePct;
      }
      if (decision === 'Approved' || decision === 'Published') {
        l.approvedBy = actor;
        l.approvedAt = now;
      }
      l.updatedAt = now;
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Listing → ${decision}` });
    return { ok: true, message: `Đã cập nhật trạng thái listing sang ${decision}.` };
  },

  // --- Marketplace Orders (Separating GMV, Platform Fee, Seller Payable & Affiliate) ---
  placeMarketplaceOrder(params: {
    listingId: string;
    packageTier: 'Basic' | 'Standard' | 'Premium';
    addonIds?: string[];
    brief: string;
    buyerName: string;
    buyerEmail: string;
    affiliatePartnerId?: string;
    affiliateSource?: 'from_platform_fee' | 'separate_budget' | 'none';
    affiliateRatePct?: number;
    simulatePaid?: boolean;
  }): { ok: boolean; message: string; order?: MarketplaceOrder } {
    const state = useNexoStore.getState();
    const listing = state.db.v12.marketplaceListings.find((l) => l.id === params.listingId);
    if (!listing) return { ok: false, message: 'Không tìm thấy dịch vụ Marketplace.' };
    if (listing.listingStatus !== 'Published') {
      return { ok: false, message: 'Dịch vụ này chưa được xuất bản (chưa qua phê duyệt Admin).' };
    }
    const pkg = listing.packages.find((p) => p.tier === params.packageTier) || listing.packages[0];
    if (!pkg) return { ok: false, message: 'Gói dịch vụ không hợp lệ.' };

    const selectedAddons = listing.addons.filter((a) => params.addonIds?.includes(a.id));
    const gmvAmount = pkg.price + selectedAddons.reduce((s, a) => s + a.price, 0);
    const platformFeePct = listing.platformFeePct;
    const platformFeeAmount = Math.round((gmvAmount * platformFeePct) / 100);
    const sellerPayableAmount = Math.max(0, gmvAmount - platformFeeAmount);

    const affiliateSource = params.affiliatePartnerId ? params.affiliateSource || 'from_platform_fee' : 'none';
    const affiliateRate = params.affiliateRatePct ?? 0;
    const affiliateCommissionAmount =
      affiliateSource !== 'none' && affiliateRate > 0
        ? Math.round((gmvAmount * affiliateRate) / 100)
        : 0;
    const netPlatformContribution =
      affiliateSource === 'from_platform_fee'
        ? platformFeeAmount - affiliateCommissionAmount
        : platformFeeAmount;

    const now = new Date().toISOString();
    const mOrder: MarketplaceOrder = {
      id: genId('MKO'),
      code: `MKO-${2026}-${String(state.db.v12.marketplaceOrders.length + 1).padStart(3, '0')}`,
      listingId: listing.id,
      listingTitle: listing.title,
      sellerId: listing.sellerId,
      sellerName: listing.sellerName,
      buyerOrgId: state.activeOrgId,
      buyerName: params.buyerName,
      buyerEmail: params.buyerEmail,
      packageTier: pkg.tier,
      selectedAddonNames: selectedAddons.map((a) => a.name),
      brief: params.brief,
      gmvAmount,
      platformFeePct,
      platformFeeAmount,
      sellerPayableAmount,
      affiliatePartnerId: params.affiliatePartnerId,
      affiliateCommissionAmount,
      affiliateSource,
      netPlatformContribution,
      orderStatus: params.simulatePaid ? 'Waiting Seller Acceptance' : 'Pending Payment',
      revisionCount: 0,
      timeline: [
        { time: now, label: `Tạo đơn Marketplace (${pkg.tier})`, actor: params.buyerName },
        ...(params.simulatePaid
          ? [{ time: now, label: 'Thanh toán Demo thành công — chờ nhà bán xác nhận', actor: 'Demo Payment' }]
          : []),
      ],
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };

    mutateV12((d) => {
      d.v12.marketplaceOrders = [mOrder, ...d.v12.marketplaceOrders];
    });
    state.addToast({ type: 'success', title: `Đã tạo đơn Marketplace ${mOrder.code}` });
    return { ok: true, message: 'OK', order: mOrder };
  },

  updateMarketplaceOrderStatus(
    orderId: string,
    nextStatus: MarketplaceOrderStatus,
    note: string,
    deliveryUrl?: string
  ): { ok: boolean; message: string } {
    const state = useNexoStore.getState();
    const role = state.activeRole;
    const order = state.db.v12.marketplaceOrders.find((o) => o.id === orderId);
    if (!order) return { ok: false, message: 'Không tìm thấy đơn Marketplace.' };

    if (role === 'partner' && order.sellerId !== state.db.v11.activePartnerProfileId) {
      return { ok: false, message: 'Truy cập bị từ chối: Đơn hàng thuộc nhà bán khác.' };
    }
    const actor = ROLE_DEFINITIONS[role]?.label || role;
    const now = new Date().toISOString();

    mutateV12((d) => {
      const o = d.v12.marketplaceOrders.find((x) => x.id === orderId);
      if (!o) return;
      o.orderStatus = nextStatus;
      if (deliveryUrl) o.deliveryUrl = deliveryUrl;
      if (nextStatus === 'Revision Requested') o.revisionCount += 1;
      o.updatedAt = now;
      o.timeline.push({ time: now, label: `${nextStatus}${note ? ` — ${note}` : ''}`, actor });

      // Generate SellerSettlement ONLY when buyer accepts / completes order (and no open dispute)
      if ((nextStatus === 'Accepted' || nextStatus === 'Completed') && !o.settlementId && !o.disputeId) {
        const setId = genId('SST');
        o.settlementId = setId;
        const settlement: SellerSettlement = {
          id: setId,
          code: `SST-${String(d.v12.sellerSettlements.length + 1).padStart(3, '0')}`,
          sellerId: o.sellerId,
          sellerName: o.sellerName,
          marketplaceOrderId: o.id,
          gmvAmount: o.gmvAmount,
          platformFeeAmount: o.platformFeeAmount,
          netPayableAmount: o.sellerPayableAmount,
          settlementStatus: 'eligible',
          reference: `Đủ điều kiện quyết toán đơn ${o.code}`,
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        };
        d.v12.sellerSettlements = [settlement, ...d.v12.sellerSettlements];

        const pp = d.v11.partnerProfiles.find((p) => p.id === o.sellerId);
        if (pp) {
          pp.availableBalance += o.sellerPayableAmount;
          d.v11.partnerLedger = appendLedgerEntryImmutable(d.v11.partnerLedger, {
            id: genId('LED'),
            transactionCode: `TX-${o.code}`,
            partnerId: pp.id,
            sourceType: 'work_order',
            sourceId: o.id,
            entryType: 'service_income_approved',
            amount: o.sellerPayableAmount,
            currency: 'VND',
            reference: `Thu nhập Marketplace ${o.code} (GMV ${o.gmvAmount.toLocaleString('vi-VN')} - Phí sàn ${o.platformFeeAmount.toLocaleString('vi-VN')})`,
            idempotencyKey: `MKO_SETTLE_ELIGIBLE:${o.id}`,
            createdAt: now,
            createdBy: actor,
          }).entries;
        }
      }
    });
    state.addToast({ type: 'success', title: `Đơn ${order.code} → ${nextStatus}` });
    return { ok: true, message: 'OK' };
  },

  settleSellerPayout(settlementId: string): { ok: boolean; message: string } {
    const role = useNexoStore.getState().activeRole;
    if (!isFinanceOrAdmin(role)) return { ok: false, message: 'Chỉ Admin hoặc Finance mới được quyết toán nhà bán.' };
    const now = new Date().toISOString();
    const actor = ROLE_DEFINITIONS[role].label;
    let ok = false;
    mutateV12((d) => {
      const s = d.v12.sellerSettlements.find((x) => x.id === settlementId);
      if (!s || s.settlementStatus === 'paid' || s.settlementStatus === 'reversed') return;
      s.settlementStatus = 'paid';
      s.paidAt = now;
      s.updatedAt = now;
      const pp = d.v11.partnerProfiles.find((p) => p.id === s.sellerId);
      if (pp) {
        pp.availableBalance = Math.max(0, pp.availableBalance - s.netPayableAmount);
        pp.paidBalance += s.netPayableAmount;
        d.v11.partnerLedger = appendLedgerEntryImmutable(d.v11.partnerLedger, {
          id: genId('LED'),
          transactionCode: `TX-PAID-${s.code}`,
          partnerId: pp.id,
          sourceType: 'payout',
          sourceId: s.id,
          entryType: 'payout_paid',
          amount: -s.netPayableAmount,
          currency: 'VND',
          reference: `Quyết toán nhà bán ${s.code} (Demo)`,
          idempotencyKey: `SELLER_PAYOUT_PAID:${s.id}`,
          createdAt: now,
          createdBy: actor,
        }).entries;
      }
      ok = true;
    });
    if (!ok) return { ok: false, message: 'Không thể quyết toán (đã xử lý hoặc không tồn tại).' };
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã quyết toán nhà bán (Demo).' });
    return { ok: true, message: 'OK' };
  },

  // --- Disputes ---
  createDisputeCase(input: Omit<DisputeCase, 'id' | 'code' | 'disputeStatus' | 'status' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    const id = genId('DSP');
    mutateV12((d) => {
      const rec: DisputeCase = {
        ...input,
        id,
        code: `TC-${String(d.v12.disputeCases.length + 1).padStart(3, '0')}`,
        disputeStatus: 'open',
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      d.v12.disputeCases = [rec, ...d.v12.disputeCases];
      if (input.marketplaceOrderId) {
        const o = d.v12.marketplaceOrders.find((x) => x.id === input.marketplaceOrderId);
        if (o) {
          o.disputeId = id;
          o.orderStatus = 'Disputed';
        }
      }
      if (input.workOrderId) {
        const wo = d.v11.workOrders.find((x) => x.id === input.workOrderId);
        if (wo) wo.disputeNote = input.reason;
      }
    });
    useNexoStore.getState().addToast({ type: 'warning', title: 'Đã mở hồ sơ tranh chấp. Thanh toán đã tạm giữ.' });
    return { ok: true, message: 'Đã tạo tranh chấp.' };
  },

  resolveDisputeCase(
    disputeId: string,
    decision: 'resolved_refund' | 'resolved_release' | 'closed',
    resolutionNote: string
  ): { ok: boolean; message: string } {
    const role = useNexoStore.getState().activeRole;
    if (!isFinanceOrAdmin(role)) return { ok: false, message: 'Chỉ Admin hoặc Finance mới được xử lý tranh chấp.' };
    const now = new Date().toISOString();
    const actor = ROLE_DEFINITIONS[role].label;
    mutateV12((d) => {
      const disp = d.v12.disputeCases.find((x) => x.id === disputeId);
      if (!disp) return;
      disp.disputeStatus = decision;
      disp.resolutionNote = resolutionNote;
      disp.resolvedBy = actor;
      disp.resolvedAt = now;
      disp.updatedAt = now;
      if (disp.marketplaceOrderId) {
        const o = d.v12.marketplaceOrders.find((x) => x.id === disp.marketplaceOrderId);
        if (o) {
          o.disputeId = undefined;
          o.orderStatus = decision === 'resolved_refund' ? 'Refunded' : 'Completed';
        }
      }
      if (disp.workOrderId && decision !== 'resolved_refund') {
        const wo = d.v11.workOrders.find((x) => x.id === disp.workOrderId);
        if (wo) wo.disputeNote = undefined;
      }
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã xử lý tranh chấp → ${decision}` });
    return { ok: true, message: 'OK' };
  },

  // --- Customer Ownership Transfer (Preserves Original Referral Partner!) ---
  transferCustomerOwnership(params: {
    ownershipId?: string;
    organizationId: string;
    subscriptionId?: string;
    field: CustomerOwnershipHistoryItem['field'];
    toPartnerId: string;
    reason: string;
    effectiveDate: string;
    renewalPolicy?: RenewalAttributionPolicy;
  }): { ok: boolean; message: string } {
    const role = useNexoStore.getState().activeRole;
    if (!isAdminRole(role)) return { ok: false, message: 'Chỉ Admin hoặc Super Admin mới có quyền chuyển giao phụ trách khách hàng.' };
    if (!params.reason.trim()) return { ok: false, message: 'Bắt buộc nhập lý do chuyển giao.' };
    const now = new Date().toISOString();
    const actor = ROLE_DEFINITIONS[role].label;

    mutateV12((d) => {
      let rec: CustomerOwnershipRecord | undefined = params.ownershipId
        ? d.v12.customerOwnerships.find((o) => o.id === params.ownershipId)
        : d.v12.customerOwnerships.find(
            (o) => o.organizationId === params.organizationId && o.subscriptionId === params.subscriptionId
          );

      if (!rec) {
        rec = {
          id: genId('OWN'),
          code: `OWN-${String(d.v12.customerOwnerships.length + 1).padStart(3, '0')}`,
          organizationId: params.organizationId,
          subscriptionId: params.subscriptionId,
          renewalPolicy: params.renewalPolicy || 'original_partner',
          history: [],
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        };
        d.v12.customerOwnerships.unshift(rec);
      }

      const prevPartner =
        params.field === 'account_manager'
          ? rec.currentAccountManagerId
          : params.field === 'service_partner'
          ? rec.currentServicePartnerId
          : params.field === 'renewal_partner'
          ? rec.renewalPartnerId
          : rec.customerSuccessManagerId;

      if (params.field === 'account_manager') rec.currentAccountManagerId = params.toPartnerId;
      else if (params.field === 'service_partner') rec.currentServicePartnerId = params.toPartnerId;
      else if (params.field === 'renewal_partner') rec.renewalPartnerId = params.toPartnerId;
      else rec.customerSuccessManagerId = params.toPartnerId;

      if (params.renewalPolicy) rec.renewalPolicy = params.renewalPolicy;

      // Never overwrite originalReferralPartnerId / originalSalesPartnerId on handoff!
      rec.history.unshift({
        at: now,
        fromPartnerId: prevPartner,
        toPartnerId: params.toPartnerId,
        field: params.field,
        reason: params.reason.trim(),
        approvedBy: actor,
        effectiveDate: params.effectiveDate,
      });
      rec.updatedAt = now;
    });

    useNexoStore.getState().addToast({ type: 'success', title: 'Đã ghi nhận chuyển giao phụ trách (giữ nguyên đối tác bán gốc).' });
    return { ok: true, message: 'OK' };
  },
};
