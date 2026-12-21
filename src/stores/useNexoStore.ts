import { create } from 'zustand';
import { ROLE_DEFINITIONS, ROLE_TO_USER_ID } from '../config/roles';
import { demoRepository } from '../repositories/storage';
import type {
  CartItem,
  CmsSettings,
  Commission,
  CommissionStatus,
  ContentStatus,
  Coupon,
  CurrencyCode,
  DigitalAsset,
  Lead,
  LeadStage,
  Locale,
  MarketingCampaign,
  MarketingContent,
  NexoDatabase,
  NotificationItem,
  Order,
  OrderItem,
  OrderStatus,
  Organization,
  Partner,
  PayoutRequest,
  PriceSnapshot,
  Product,
  Project,
  ProjectStage,
  Quotation,
  RoleKey,
  SavedSolutionConfig,
  Subscription,
  SupportTicket,
  TicketStatus,
} from '../types';
import { addDaysIso, addMonthsIso, genId } from '../utils/format';
import { calculateCommission } from '../utils/pricing';
import { canTransitionOrder } from '../utils/validators';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}

const PREFS_KEY = 'nexo_one_prefs_v1';

interface PrefsState {
  locale: Locale;
  currency: CurrencyCode;
  activeRole: RoleKey;
  activeOrgId: string;
  darkMode: boolean;
  cart: CartItem[];
  appliedCouponCode: string | null;
}

function loadPrefs(): PrefsState {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<PrefsState>;
      return {
        locale: p.locale || 'vi',
        currency: p.currency || 'VND',
        activeRole: p.activeRole || 'org_owner',
        activeOrgId: p.activeOrgId || 'ORG-ROAR',
        darkMode: Boolean(p.darkMode),
        cart: Array.isArray(p.cart) ? p.cart : [],
        appliedCouponCode: p.appliedCouponCode || null,
      };
    }
  } catch {
    // ignore
  }
  return {
    locale: 'vi',
    currency: 'VND',
    activeRole: 'org_owner',
    activeOrgId: 'ORG-ROAR',
    darkMode: false,
    cart: [],
    appliedCouponCode: null,
  };
}

function savePrefs(p: PrefsState) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

interface NexoStore {
  db: NexoDatabase;
  locale: Locale;
  currency: CurrencyCode;
  activeRole: RoleKey;
  activeOrgId: string;
  darkMode: boolean;
  cart: CartItem[];
  appliedCouponCode: string | null;
  toasts: ToastItem[];
  searchOpen: boolean;

  // UI controls
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setActiveRole: (role: RoleKey) => void;
  setActiveOrgId: (orgId: string) => void;
  toggleDarkMode: () => void;
  setSearchOpen: (open: boolean) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  addSearchHistory: (q: string) => void;

  // Preferences / Lists
  toggleWishlist: (productId: string) => void;
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  recordRecentlyViewed: (productId: string) => void;
  setReferralCode: (code: string | null) => void;

  // Cart
  addToCart: (item: CartItem) => void;
  updateCartQty: (cartItemId: string, qty: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string | null) => { ok: boolean; message: string };

  // Checkout & Orders
  placeDemoOrder: (params: {
    customerType: 'personal' | 'business';
    fullName: string;
    email: string;
    phone: string;
    companyName?: string;
    taxCode?: string;
    billingAddress?: string;
    deploymentNotes?: string;
    paymentMethod: Order['paymentMethod'];
    simulatedOutcome: 'success' | 'failed' | 'pending' | 'cancelled';
    pricing: PriceSnapshot;
    items: CartItem[];
  }) => Order;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus) => { ok: boolean; message: string };
  updateOrderDetails: (
    orderId: string,
    patch: {
      customerName?: string;
      customerEmail?: string;
      customerType?: 'personal' | 'business';
      companyName?: string;
      taxCode?: string;
      billingAddress?: string;
      deploymentNotes?: string;
      paymentMethod?: Order['paymentMethod'];
      paymentStatus?: Order['paymentStatus'];
      orderStatus?: OrderStatus;
      referralPartnerId?: string;
      referralCode?: string;
      salesOwnerId?: string;
      sellerName?: string;
      items?: OrderItem[];
      discountAmount?: number;
      couponCode?: string;
      taxRate?: number;
      adBudgetSeparated?: number;
      reviewNote?: string;
    }
  ) => { ok: boolean; message: string };

  // Subscriptions
  renewSubscription: (subId: string) => void;
  changeSubscriptionPlan: (subId: string, newPlanName: string, newRenewalPrice: number, note: string) => void;
  toggleAutoRenewalConsent: (subId: string) => void;
  requestCancelSubscription: (subId: string) => void;

  // Digital Assets
  upsertAsset: (asset: Omit<DigitalAsset, 'id' | 'code' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  deleteAsset: (assetId: string) => void;
  importAssets: (assets: Omit<DigitalAsset, 'id' | 'code' | 'createdAt' | 'updatedAt'>[]) => void;

  // Projects & Tasks
  addProjectComment: (projectId: string, text: string, internal?: boolean) => void;
  approveProjectItem: (projectId: string, approvalId: string, decision: 'approved' | 'revision_requested', note: string) => void;
  advanceProjectStage: (projectId: string, stage: ProjectStage) => void;
  moveTaskColumn: (taskId: string, column: 'todo' | 'in_progress' | 'review' | 'done') => void;
  createTask: (projectId: string, title: string, assignee: string, priority: 'low' | 'normal' | 'high' | 'urgent') => void;

  // Marketing
  updateContentStatus: (contentId: string, nextStatus: ContentStatus, note?: string, newCaption?: string) => void;
  createCampaign: (c: Omit<MarketingCampaign, 'id' | 'code' | 'createdAt' | 'updatedAt'>) => void;
  createContent: (c: Omit<MarketingContent, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'version' | 'revisionHistory'>) => void;

  // Tickets
  createTicket: (t: {
    subject: string;
    department: SupportTicket['department'];
    category: string;
    priority: SupportTicket['priority'];
    relatedService?: string;
    description: string;
  }) => SupportTicket;
  replyTicket: (ticketId: string, body: string, role: 'customer' | 'staff', isInternalNote?: boolean) => void;
  updateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  rateTicket: (ticketId: string, rating: number, comment: string) => void;

  // Quotations & CRM
  createQuotation: (q: {
    title: string;
    customerName: string;
    customerEmail: string;
    items: Quotation['items'];
    notes?: string;
    leadId?: string;
  }) => Quotation;
  updateQuotationStatus: (quoteId: string, status: Quotation['quoteStatus']) => void;
  convertQuotationToOrder: (quoteId: string) => Order | null;
  updateLeadStage: (leadId: string, stage: LeadStage) => void;
  createLead: (lead: { name: string; companyName: string; email: string; phone: string; interest: string; source: string; estimatedValue: number }) => Lead;
  convertLeadToCustomer: (leadId: string) => void;

  // Partners & Commissions
  registerPartner: (p: { name: string; email: string; partnerType: Partner['partnerType'] }) => Partner;
  updateCommissionStatus: (commissionId: string, next: CommissionStatus) => void;
  createPayoutRequest: (partnerId: string, amount: number, bankInfo: string) => PayoutRequest | null;
  updatePayoutStatus: (payoutId: string, next: PayoutRequest['payoutStatus']) => void;

  // Catalog & Admin
  upsertProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  toggleCouponStatus: (couponId: string) => void;
  upsertCoupon: (coupon: Coupon) => void;
  upsertOrganization: (org: Organization) => void;
  toggleIntegration: (integrationId: string) => void;
  toggleFeatureFlag: (key: string) => void;
  saveCmsDraft: (draft: CmsSettings) => void;
  publishCmsDraft: () => void;
  discardCmsDraft: () => void;
  updateTaxSettings: (rate: number, enabled: boolean) => void;

  // Downloads & Solutions
  incrementDownload: (downloadId: string) => void;
  saveSolutionConfig: (cfg: Omit<SavedSolutionConfig, 'id' | 'code' | 'createdAt' | 'updatedAt'>) => SavedSolutionConfig;

  // Notifications
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  // DB admin
  resetDemoData: () => void;
  importDatabaseJson: (raw: string) => { ok: boolean; message: string };
}

const initialPrefs = loadPrefs();
if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', initialPrefs.darkMode);
}

const initialDb = demoRepository.load();

function persistDb(db: NexoDatabase) {
  demoRepository.save(db);
}

function appendAudit(db: NexoDatabase, role: RoleKey, action: string, entityType: string, entityId: string, detail: string) {
  const actor = ROLE_DEFINITIONS[role]?.label || role;
  db.auditLogs = [
    {
      id: genId('AUD'),
      code: `AUD-${db.auditLogs.length + 1}`,
      actor,
      actorRole: role,
      action,
      entityType,
      entityId,
      detail,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDemo: true,
    },
    ...db.auditLogs.slice(0, 199),
  ];
}

function pushNotification(db: NexoDatabase, n: Omit<NotificationItem, 'id' | 'code' | 'status' | 'createdAt' | 'updatedAt' | 'isRead'>) {
  db.notifications = [
    {
      ...n,
      id: genId('NTF'),
      code: `NTF-${db.notifications.length + 1}`,
      status: 'active',
      isRead: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDemo: true,
    },
    ...db.notifications,
  ];
}

export const useNexoStore = create<NexoStore>((set, get) => {
  const syncPrefs = (partial: Partial<PrefsState>) => {
    const s = get();
    const next: PrefsState = {
      locale: partial.locale ?? s.locale,
      currency: partial.currency ?? s.currency,
      activeRole: partial.activeRole ?? s.activeRole,
      activeOrgId: partial.activeOrgId ?? s.activeOrgId,
      darkMode: partial.darkMode ?? s.darkMode,
      cart: partial.cart ?? s.cart,
      appliedCouponCode: partial.appliedCouponCode !== undefined ? partial.appliedCouponCode : s.appliedCouponCode,
    };
    savePrefs(next);
    set(partial);
  };

  const updateDb = (mutator: (draft: NexoDatabase) => void) => {
    const next: NexoDatabase = structuredClone(get().db);
    mutator(next);
    persistDb(next);
    set({ db: next });
  };

  return {
    db: initialDb,
    ...initialPrefs,
    toasts: [],
    searchOpen: false,

    setLocale: (locale) => syncPrefs({ locale }),
    setCurrency: (currency) => syncPrefs({ currency }),
    setActiveRole: (activeRole) => {
      syncPrefs({ activeRole });
      get().addToast({
        type: 'info',
        title: `Đã chuyển vai trò Demo: ${ROLE_DEFINITIONS[activeRole].label}`,
        message: 'Chỉ dùng để kiểm thử phân quyền trong Demo Mode.',
      });
    },
    setActiveOrgId: (activeOrgId) => {
      syncPrefs({ activeOrgId });
      const org = get().db.organizations.find((o) => o.id === activeOrgId);
      if (org) {
        get().addToast({ type: 'info', title: `Đã chuyển doanh nghiệp: ${org.name}` });
      }
    },
    toggleDarkMode: () => {
      const next = !get().darkMode;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next);
      }
      syncPrefs({ darkMode: next });
    },
    setSearchOpen: (searchOpen) => set({ searchOpen }),
    addToast: (toast) => {
      const id = genId('TST');
      set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
      setTimeout(() => {
        get().dismissToast(id);
      }, 4200);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    addSearchHistory: (q) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      updateDb((d) => {
        d.searchHistory = [trimmed, ...d.searchHistory.filter((x) => x.toLowerCase() !== trimmed.toLowerCase())].slice(0, 8);
      });
    },

    toggleWishlist: (productId) => {
      const exists = get().db.wishlistIds.includes(productId);
      updateDb((d) => {
        d.wishlistIds = exists ? d.wishlistIds.filter((id) => id !== productId) : [...d.wishlistIds, productId];
      });
      get().addToast({
        type: 'info',
        title: exists ? 'Đã bỏ khỏi danh sách yêu thích' : 'Đã lưu vào danh sách yêu thích',
      });
    },

    toggleCompare: (productId) => {
      const current = get().db.compareIds;
      if (current.includes(productId)) {
        updateDb((d) => {
          d.compareIds = d.compareIds.filter((id) => id !== productId);
        });
        return;
      }
      if (current.length >= 4) {
        get().addToast({ type: 'warning', title: 'Chỉ so sánh tối đa 4 sản phẩm cùng lúc.' });
        return;
      }
      updateDb((d) => {
        d.compareIds = [...d.compareIds, productId];
      });
      get().addToast({ type: 'success', title: 'Đã thêm vào bảng so sánh' });
    },

    clearCompare: () => updateDb((d) => { d.compareIds = []; }),

    recordRecentlyViewed: (productId) => {
      updateDb((d) => {
        d.recentlyViewedIds = [productId, ...d.recentlyViewedIds.filter((id) => id !== productId)].slice(0, 10);
      });
    },

    setReferralCode: (code) => {
      updateDb((d) => {
        d.activePartnerReferralCode = code ? code.trim().toUpperCase() : null;
      });
    },

    addToCart: (item) => {
      const cart = [...get().cart];
      const matchIdx = cart.findIndex(
        (c) =>
          c.productId === item.productId &&
          c.planId === item.planId &&
          c.billingCycle === item.billingCycle &&
          JSON.stringify(c.selectedConfig) === JSON.stringify(item.selectedConfig)
      );
      if (matchIdx >= 0) {
        cart[matchIdx] = { ...cart[matchIdx], quantity: cart[matchIdx].quantity + item.quantity };
      } else {
        cart.push(item);
      }
      syncPrefs({ cart });
      get().addToast({ type: 'success', title: 'Đã thêm vào giỏ hàng', message: item.productName });
    },

    updateCartQty: (cartItemId, qty) => {
      const next = qty <= 0
        ? get().cart.filter((c) => c.id !== cartItemId)
        : get().cart.map((c) => (c.id === cartItemId ? { ...c, quantity: qty } : c));
      syncPrefs({ cart: next });
    },

    removeFromCart: (cartItemId) => {
      syncPrefs({ cart: get().cart.filter((c) => c.id !== cartItemId) });
    },

    clearCart: () => syncPrefs({ cart: [], appliedCouponCode: null }),

    applyCoupon: (code) => {
      if (!code) {
        syncPrefs({ appliedCouponCode: null });
        return { ok: true, message: 'Đã gỡ mã giảm giá.' };
      }
      const norm = code.trim().toUpperCase();
      const found = get().db.coupons.find((c) => c.code.toUpperCase() === norm && c.status === 'active');
      if (!found) {
        return { ok: false, message: 'Mã giảm giá không tồn tại hoặc đã hết hiệu lực.' };
      }
      if (found.usedCount >= found.usageLimit) {
        return { ok: false, message: 'Mã giảm giá đã hết lượt sử dụng.' };
      }
      if (new Date(found.validUntil).getTime() < Date.now()) {
        return { ok: false, message: 'Mã giảm giá đã hết hạn.' };
      }
      syncPrefs({ appliedCouponCode: found.code });
      return { ok: true, message: `Đã áp dụng mã ${found.code} (${found.name}).` };
    },

    placeDemoOrder: (params) => {
      const state = get();
      const orgId = state.activeOrgId;
      const now = new Date().toISOString();
      const orderId = genId('ORD');
      const orderCode = `NXO-ORD-${1061 + state.db.orders.length}`;
      const outcome = params.simulatedOutcome;
      const paymentStatus: Order['paymentStatus'] =
        outcome === 'success' ? 'paid' : outcome === 'failed' ? 'failed' : outcome === 'cancelled' ? 'cancelled' : 'pending';
      const orderStatus: OrderStatus =
        outcome === 'success' ? 'paid' : outcome === 'failed' ? 'failed' : outcome === 'cancelled' ? 'cancelled' : 'pending_payment';

      const refCode = state.db.activePartnerReferralCode;
      const refPartner = refCode
        ? state.db.partners.find((p) => p.referralCode.toUpperCase() === refCode.toUpperCase())
        : undefined;

      const orderItems = params.items
        .filter((i) => !i.requiresQuote)
        .map((i) => {
          const prod = state.db.products.find((p) => p.id === i.productId);
          const addonTotal = i.selectedAddons.reduce((s, a) => s + a.price, 0);
          return {
            id: genId('OI'),
            productId: i.productId,
            productCode: i.productCode,
            productName: i.productName,
            serviceType: i.serviceType,
            planName: i.planName,
            billingCycle: i.billingCycle,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            costPrice: prod?.costPrice || Math.round(i.unitPrice * 0.55),
            setupFee: i.setupFee,
            renewalPrice: i.renewalPrice,
            selectedConfig: i.selectedConfig,
            selectedAddonNames: i.selectedAddons.map((a) => a.name),
            lineTotal: (i.unitPrice + i.setupFee + addonTotal) * i.quantity,
          };
        });

      const order: Order = {
        id: orderId,
        code: orderCode,
        organizationId: orgId,
        customerId: ROLE_TO_USER_ID[state.activeRole] || 'USR-ROAR-OWNER',
        customerName: params.customerType === 'business' && params.companyName ? params.companyName : params.fullName,
        customerEmail: params.email,
        customerType: params.customerType,
        companyName: params.companyName,
        taxCode: params.taxCode,
        billingAddress: params.billingAddress,
        deploymentNotes: params.deploymentNotes,
        items: orderItems,
        pricing: params.pricing,
        paymentMethod: params.paymentMethod,
        paymentStatus,
        orderStatus,
        referralPartnerId: refPartner?.id,
        referralCode: refPartner?.referralCode,
        timeline: [
          { time: now, label: 'Tạo đơn hàng (Demo Mode)', actor: params.fullName },
          {
            time: now,
            label:
              outcome === 'success'
                ? 'Thanh toán Demo thành công'
                : outcome === 'failed'
                ? 'Thanh toán Demo thất bại'
                : outcome === 'cancelled'
                ? 'Đã hủy thanh toán Demo'
                : 'Đang chờ xác nhận thanh toán (Demo)',
            actor: 'Demo Payment Provider',
          },
        ],
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };

      updateDb((d) => {
        d.orders = [order, ...d.orders];
        if (params.pricing.couponCode) {
          const c = d.coupons.find((cp) => cp.code === params.pricing.couponCode);
          if (c && outcome === 'success') c.usedCount += 1;
        }

        if (outcome === 'success') {
          for (const item of orderItems) {
            // Provision Subscription for recurring services
            if (
              item.serviceType === 'DOMAIN' ||
              item.serviceType === 'HOSTING' ||
              item.serviceType === 'CLOUD_SERVER' ||
              item.serviceType === 'EMAIL_LICENSE' ||
              item.serviceType === 'SAAS' ||
              item.serviceType === 'MARKETING_RETAINER' ||
              item.serviceType === 'MANAGED_SERVICE'
            ) {
              const nextDate =
                item.billingCycle === 'annually'
                  ? addMonthsIso(now, 12)
                  : item.billingCycle === 'quarterly'
                  ? addMonthsIso(now, 3)
                  : addMonthsIso(now, 1);
              const sub: Subscription = {
                id: genId('SUB'),
                code: `SUB-${2041 + d.subscriptions.length}`,
                organizationId: orgId,
                customerName: order.customerName,
                productId: item.productId,
                productCode: item.productCode,
                productName: item.productName,
                serviceType: item.serviceType,
                planName: item.planName || 'Standard',
                provider: 'NEXO ONE (Demo)',
                billingCycle: item.billingCycle,
                startDate: now,
                nextBillingDate: nextDate,
                endDate: nextDate,
                quantity: item.quantity,
                userSeats: Number(item.selectedConfig.users || item.selectedConfig.seats || 1),
                renewalPrice: item.renewalPrice || item.unitPrice,
                autoRenewalConsent: false,
                subStatus: 'Active',
                configSummary: item.selectedConfig,
                orderId: order.id,
                history: [{ date: now, action: 'Kích hoạt từ đơn hàng', detail: order.code, amount: item.lineTotal }],
                status: 'active',
                createdAt: now,
                updatedAt: now,
                isDemo: true,
              };
              d.subscriptions = [sub, ...d.subscriptions];
            }

            // Provision Project for Project / Creative services
            if (item.serviceType === 'PROJECT' || item.serviceType === 'CREATIVE_SERVICE') {
              const prj: Project = {
                id: genId('PRJ'),
                code: `PRJ-2026-${d.projects.length + 1}`,
                organizationId: orgId,
                customerName: order.customerName,
                name: `${item.productName} (${order.code})`,
                category: item.serviceType === 'CREATIVE_SERVICE' ? 'Creative' : 'Website / Software',
                orderId: order.id,
                projectManager: 'Võ Đức Huy',
                teamMembers: ['Võ Đức Huy', 'Đặng Ngọc Linh'],
                stage: 'Discovery',
                progress: 10,
                startDate: now,
                dueDate: addDaysIso(now, 30),
                budget: item.lineTotal,
                scopeOfWork: params.deploymentNotes || `Triển khai gói ${item.productName} theo phạm vi tiêu chuẩn.`,
                milestones: [
                  { id: genId('MS'), title: 'Khảo sát & Chốt yêu cầu', dueDate: addDaysIso(now, 5), done: false },
                  { id: genId('MS'), title: 'Thiết kế / Thực thi', dueDate: addDaysIso(now, 18), done: false },
                  { id: genId('MS'), title: 'Nghiệm thu & Bàn giao', dueDate: addDaysIso(now, 30), done: false },
                ],
                approvals: [],
                comments: [{ id: genId('CM'), author: 'Hệ thống', text: `Dự án tự động khởi tạo từ đơn hàng ${order.code}.`, createdAt: now }],
                status: 'active',
                createdAt: now,
                updatedAt: now,
                isDemo: true,
              };
              d.projects = [prj, ...d.projects];
            }

            // Provision Download entitlement for Digital Downloads
            if (item.serviceType === 'DIGITAL_DOWNLOAD') {
              const prd = d.products.find((p) => p.id === item.productId);
              d.downloads = [
                {
                  id: genId('DL'),
                  code: `DL-${d.downloads.length + 1}`,
                  organizationId: orgId,
                  orderId: order.id,
                  productId: item.productId,
                  productName: item.productName,
                  fileName: prd?.digitalMeta?.sampleFileName || `${item.productCode.toLowerCase()}-sample.txt`,
                  fileFormat: prd?.digitalMeta?.fileFormat || 'ZIP / PDF',
                  fileSize: prd?.digitalMeta?.fileSize || '5.0 MB',
                  licenseKey: `NXO-DEMO-${item.productCode}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
                  version: prd?.digitalMeta?.version || '1.0.0',
                  downloadsUsed: 0,
                  downloadLimit: prd?.digitalMeta?.downloadLimit || 5,
                  status: 'active',
                  createdAt: now,
                  updatedAt: now,
                  isDemo: true,
                },
                ...d.downloads,
              ];
            }
          }

          // Commission creation (idempotent via ruleKey)
          if (refPartner) {
            const ruleKey = `${order.id}:${refPartner.id}:first_purchase`;
            if (!d.commissions.some((c) => c.ruleKey === ruleKey)) {
              const baseAmt = params.pricing.subtotalFirstPayment + params.pricing.setupFeesTotal - params.pricing.discountAmount;
              const comAmt = calculateCommission(baseAmt, refPartner.commissionRate);
              const commission: Commission = {
                id: genId('COM'),
                code: `COM-${3001 + d.commissions.length}`,
                partnerId: refPartner.id,
                partnerName: refPartner.name,
                orderId: order.id,
                orderCode: order.code,
                orderAmount: baseAmt,
                rate: refPartner.commissionRate,
                commissionAmount: comAmt,
                commissionType: 'first_purchase',
                commissionStatus: 'Pending',
                ruleKey,
                status: 'active',
                createdAt: now,
                updatedAt: now,
                isDemo: true,
              };
              d.commissions = [commission, ...d.commissions];
              const pRec = d.partners.find((p) => p.id === refPartner.id);
              if (pRec) {
                pRec.totalReferrals += 1;
                pRec.pendingBalance += comAmt;
              }
            }
          }

          pushNotification(d, {
            organizationId: orgId,
            targetRole: 'all',
            channel: 'in_app',
            event: 'payment_received',
            title: `Thanh toán Demo thành công: ${order.code}`,
            message: `Đã kích hoạt dịch vụ tương ứng cho ${order.customerName}.`,
            link: '/account/orders',
          });
          appendAudit(d, state.activeRole, 'ORDER_PAID_DEMO', 'order', order.id, `Thanh toán demo đơn ${order.code}`);
        } else {
          pushNotification(d, {
            organizationId: orgId,
            targetRole: 'all',
            channel: 'in_app',
            event: 'order_created',
            title: `Đơn hàng ${order.code}: ${orderStatus}`,
            message: `Trạng thái thanh toán mô phỏng: ${paymentStatus}.`,
            link: '/account/orders',
          });
        }
      });

      if (outcome === 'success') {
        const remainingQuoteItems = state.cart.filter((i) => i.requiresQuote);
        syncPrefs({ cart: remainingQuoteItems, appliedCouponCode: null });
      }
      return order;
    },

    updateOrderStatus: (orderId, nextStatus) => {
      const target = get().db.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: 'Không tìm thấy đơn hàng.' };
      if (!canTransitionOrder(target.orderStatus, nextStatus)) {
        return { ok: false, message: `Không thể chuyển từ "${target.orderStatus}" sang "${nextStatus}".` };
      }
      updateDb((d) => {
        const o = d.orders.find((x) => x.id === orderId);
        if (!o) return;
        o.orderStatus = nextStatus;
        if (nextStatus === 'refunded') {
          o.paymentStatus = 'refunded';
          const nowIso = new Date().toISOString();
          // Reverse any commissions tied to this order & reconcile partner balances + immutable ledger
          d.commissions.forEach((c) => {
            if (c.orderId === o.id && c.commissionStatus !== 'Reversed') {
              const prevStatus = c.commissionStatus;
              c.commissionStatus = 'Reversed';
              c.updatedAt = nowIso;
              const p = d.partners.find((pt) => pt.id === c.partnerId);
              if (p) {
                if (prevStatus === 'Pending') {
                  p.pendingBalance = Math.max(0, p.pendingBalance - c.commissionAmount);
                } else if (prevStatus === 'Approved' || prevStatus === 'Available') {
                  p.availableBalance = Math.max(0, p.availableBalance - c.commissionAmount);
                }
                p.reversedBalance = (p.reversedBalance || 0) + c.commissionAmount;
              }
              const pp = d.v11.partnerProfiles.find((pt) => pt.linkedPartnerId === c.partnerId || pt.id === c.partnerId);
              if (pp) {
                if (prevStatus === 'Pending') {
                  pp.pendingBalance = Math.max(0, pp.pendingBalance - c.commissionAmount);
                } else if (prevStatus === 'Approved' || prevStatus === 'Available') {
                  pp.availableBalance = Math.max(0, pp.availableBalance - c.commissionAmount);
                } else if (prevStatus === 'Paid') {
                  pp.adjustmentBalance -= c.commissionAmount;
                }
                pp.reversedBalance += c.commissionAmount;
              }
              const key = `COM_REV:${c.id}:${o.id}`;
              if (!d.v11.partnerLedger.some((e) => e.idempotencyKey === key)) {
                d.v11.partnerLedger = [
                  {
                    id: genId('LED'),
                    transactionCode: `TX-REV-${c.code}`,
                    partnerId: pp?.id || c.partnerId,
                    sourceType: 'refund',
                    sourceId: o.id,
                    orderId: o.id,
                    commissionId: c.id,
                    entryType: prevStatus === 'Paid' ? 'clawback' : 'commission_reversed',
                    amount: -c.commissionAmount,
                    currency: 'VND',
                    reference: `Đảo hoa hồng do hoàn tiền đơn ${o.code}`,
                    idempotencyKey: key,
                    createdAt: nowIso,
                    createdBy: ROLE_DEFINITIONS[get().activeRole].label,
                  },
                  ...d.v11.partnerLedger,
                ];
              }
            }
          });
        } else if (nextStatus === 'paid') {
          o.paymentStatus = 'paid';
        }
        o.updatedAt = new Date().toISOString();
        o.timeline.push({ time: o.updatedAt, label: `Cập nhật trạng thái: ${nextStatus}`, actor: ROLE_DEFINITIONS[get().activeRole].label });
        appendAudit(d, get().activeRole, 'ORDER_STATUS_CHANGE', 'order', orderId, `${target.orderStatus} -> ${nextStatus}`);
      });
      return { ok: true, message: `Đã cập nhật trạng thái đơn hàng sang ${nextStatus}.` };
    },

    updateOrderDetails: (orderId, patch) => {
      const role = get().activeRole;
      if (!(role === 'admin' || role === 'super_admin' || role === 'finance')) {
        return { ok: false, message: 'Chỉ Admin, Super Admin hoặc Finance mới có quyền chỉnh sửa chi tiết đơn hàng.' };
      }
      const target = get().db.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: 'Không tìm thấy đơn hàng.' };

      if (patch.orderStatus && patch.orderStatus !== target.orderStatus) {
        if (!canTransitionOrder(target.orderStatus, patch.orderStatus)) {
          return {
            ok: false,
            message: `Không thể chuyển trạng thái từ "${target.orderStatus}" sang "${patch.orderStatus}".`,
          };
        }
      }

      if (patch.items && patch.items.length === 0) {
        return { ok: false, message: 'Đơn hàng phải có ít nhất 1 dòng dịch vụ.' };
      }

      const actorLabel = ROLE_DEFINITIONS[role]?.label || role;
      const nowIso = new Date().toISOString();
      const changedSections: string[] = [];

      updateDb((d) => {
        const o = d.orders.find((x) => x.id === orderId);
        if (!o) return;

        if (
          patch.customerName !== undefined &&
          patch.customerName !== o.customerName
        ) {
          o.customerName = patch.customerName.trim() || o.customerName;
          changedSections.push('khách hàng');
        }
        if (patch.customerEmail !== undefined && patch.customerEmail !== o.customerEmail) {
          o.customerEmail = patch.customerEmail.trim();
          changedSections.push('email');
        }
        if (patch.customerType !== undefined && patch.customerType !== o.customerType) {
          o.customerType = patch.customerType;
          changedSections.push('loại KH');
        }
        if (patch.companyName !== undefined && patch.companyName !== o.companyName) {
          o.companyName = patch.companyName.trim() || undefined;
          changedSections.push('công ty');
        }
        if (patch.taxCode !== undefined && patch.taxCode !== o.taxCode) {
          o.taxCode = patch.taxCode.trim() || undefined;
          changedSections.push('MST');
        }
        if (patch.billingAddress !== undefined && patch.billingAddress !== o.billingAddress) {
          o.billingAddress = patch.billingAddress.trim() || undefined;
          changedSections.push('địa chỉ');
        }
        if (patch.deploymentNotes !== undefined && patch.deploymentNotes !== o.deploymentNotes) {
          o.deploymentNotes = patch.deploymentNotes.trim() || undefined;
          changedSections.push('ghi chú triển khai');
        }
        if (patch.paymentMethod !== undefined && patch.paymentMethod !== o.paymentMethod) {
          o.paymentMethod = patch.paymentMethod;
          changedSections.push('phương thức TT');
        }
        if (patch.paymentStatus !== undefined && patch.paymentStatus !== o.paymentStatus) {
          o.paymentStatus = patch.paymentStatus;
          changedSections.push(`trạng thái TT (${patch.paymentStatus})`);
        }
        if (patch.salesOwnerId !== undefined && patch.salesOwnerId !== o.salesOwnerId) {
          o.salesOwnerId = patch.salesOwnerId.trim() || undefined;
          changedSections.push('nhân sự phụ trách');
        }
        if (patch.referralPartnerId !== undefined && patch.referralPartnerId !== o.referralPartnerId) {
          o.referralPartnerId = patch.referralPartnerId || undefined;
          changedSections.push('đối tác giới thiệu');
        }
        if (patch.referralCode !== undefined && patch.referralCode !== o.referralCode) {
          o.referralCode = patch.referralCode.trim().toUpperCase() || undefined;
        }
        if (patch.sellerName !== undefined && patch.sellerName !== o.sellerName) {
          o.sellerName = patch.sellerName.trim() || undefined;
          changedSections.push('nhà bán');
        }

        let itemsChanged = false;
        if (patch.items) {
          const sanitized: OrderItem[] = patch.items.map((it) => {
            const qty = Math.max(1, Math.round(Number(it.quantity) || 1));
            const unitPrice = Math.max(0, Math.round(Number(it.unitPrice) || 0));
            const costPrice = Math.max(0, Math.round(Number(it.costPrice) || 0));
            const setupFee = Math.max(0, Math.round(Number(it.setupFee) || 0));
            const renewalPrice = Math.max(0, Math.round(Number(it.renewalPrice) || 0));
            return {
              ...it,
              quantity: qty,
              unitPrice,
              costPrice,
              setupFee,
              renewalPrice,
              lineTotal: (unitPrice + setupFee) * qty,
            };
          });
          o.items = sanitized;
          itemsChanged = true;
          changedSections.push(`dòng dịch vụ (${sanitized.length})`);
        }

        const pricingChanged =
          itemsChanged ||
          patch.discountAmount !== undefined ||
          patch.couponCode !== undefined ||
          patch.taxRate !== undefined ||
          patch.adBudgetSeparated !== undefined;

        if (pricingChanged) {
          const subtotalFirstPayment = o.items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
          const setupFeesTotal = o.items.reduce((sum, it) => sum + it.setupFee * it.quantity, 0);
          const subtotalRecurring = o.items.reduce(
            (sum, it) =>
              it.billingCycle === 'one_time' || it.billingCycle === 'project'
                ? sum
                : sum + it.renewalPrice * it.quantity,
            0
          );
          const totalAnnualizedFirstYear = o.items.reduce((sum, it) => {
            if (it.billingCycle === 'monthly') return sum + it.unitPrice * it.quantity * 12 + it.setupFee * it.quantity;
            if (it.billingCycle === 'quarterly') return sum + it.unitPrice * it.quantity * 4 + it.setupFee * it.quantity;
            return sum + it.lineTotal;
          }, 0);
          const discountAmount = Math.max(
            0,
            Math.round(patch.discountAmount !== undefined ? patch.discountAmount : o.pricing.discountAmount)
          );
          const taxRate = Math.min(
            25,
            Math.max(0, Number(patch.taxRate !== undefined ? patch.taxRate : o.pricing.taxRate) || 0)
          );
          const taxableBase = Math.max(0, subtotalFirstPayment + setupFeesTotal - discountAmount);
          const taxAmount = Math.round((taxableBase * taxRate) / 100);
          const totalFirstPayment = taxableBase + taxAmount;
          const adBudgetSeparated = Math.max(
            0,
            Math.round(patch.adBudgetSeparated !== undefined ? patch.adBudgetSeparated : o.pricing.adBudgetSeparated)
          );
          const couponCode =
            patch.couponCode !== undefined
              ? patch.couponCode.trim().toUpperCase() || undefined
              : o.pricing.couponCode;

          o.pricing = {
            ...o.pricing,
            subtotalFirstPayment,
            setupFeesTotal,
            subtotalRecurring,
            discountAmount,
            couponCode,
            taxRate,
            taxAmount,
            totalFirstPayment,
            totalAnnualizedFirstYear,
            totalRenewalEstimate: subtotalRecurring,
            adBudgetSeparated,
          };
          if (!itemsChanged) changedSections.push('giá / thuế / giảm giá');
        }

        if (patch.orderStatus && patch.orderStatus !== o.orderStatus) {
          const prevStatus = o.orderStatus;
          o.orderStatus = patch.orderStatus;
          if (patch.orderStatus === 'paid') {
            o.paymentStatus = 'paid';
          } else if (patch.orderStatus === 'refunded') {
            o.paymentStatus = 'refunded';
            d.commissions.forEach((c) => {
              if (c.orderId === o.id && c.commissionStatus !== 'Reversed') {
                const prevCom = c.commissionStatus;
                c.commissionStatus = 'Reversed';
                c.updatedAt = nowIso;
                const p = d.partners.find((pt) => pt.id === c.partnerId);
                if (p) {
                  if (prevCom === 'Pending') p.pendingBalance = Math.max(0, p.pendingBalance - c.commissionAmount);
                  else if (prevCom === 'Approved' || prevCom === 'Available') {
                    p.availableBalance = Math.max(0, p.availableBalance - c.commissionAmount);
                  }
                  p.reversedBalance = (p.reversedBalance || 0) + c.commissionAmount;
                }
                const pp = d.v11.partnerProfiles.find((pt) => pt.linkedPartnerId === c.partnerId || pt.id === c.partnerId);
                if (pp) {
                  if (prevCom === 'Pending') pp.pendingBalance = Math.max(0, pp.pendingBalance - c.commissionAmount);
                  else if (prevCom === 'Approved' || prevCom === 'Available') {
                    pp.availableBalance = Math.max(0, pp.availableBalance - c.commissionAmount);
                  } else if (prevCom === 'Paid') {
                    pp.adjustmentBalance -= c.commissionAmount;
                  }
                  pp.reversedBalance += c.commissionAmount;
                }
                const key = `COM_REV:${c.id}:${o.id}`;
                if (!d.v11.partnerLedger.some((e) => e.idempotencyKey === key)) {
                  d.v11.partnerLedger = [
                    {
                      id: genId('LED'),
                      transactionCode: `TX-REV-${c.code}`,
                      partnerId: pp?.id || c.partnerId,
                      sourceType: 'refund',
                      sourceId: o.id,
                      orderId: o.id,
                      commissionId: c.id,
                      entryType: prevCom === 'Paid' ? 'clawback' : 'commission_reversed',
                      amount: -c.commissionAmount,
                      currency: 'VND',
                      reference: `Đảo hoa hồng do hoàn tiền đơn ${o.code}`,
                      idempotencyKey: key,
                      createdAt: nowIso,
                      createdBy: actorLabel,
                    },
                    ...d.v11.partnerLedger,
                  ];
                }
              }
            });
          }
          changedSections.push(`trạng thái đơn (${prevStatus} → ${patch.orderStatus})`);
        }

        o.updatedAt = nowIso;
        const noteClean = patch.reviewNote?.trim();
        const summary = changedSections.length > 0 ? changedSections.join(', ') : 'Lưu ghi chú review';
        o.timeline.push({
          time: nowIso,
          label: noteClean ? `Admin review & cập nhật (${summary}) — "${noteClean}"` : `Admin cập nhật chi tiết: ${summary}`,
          actor: actorLabel,
        });
        appendAudit(
          d,
          role,
          'ORDER_DETAILS_UPDATED',
          'order',
          orderId,
          `${o.code}: ${summary}${noteClean ? ` | Ghi chú: ${noteClean}` : ''}`
        );
      });

      return { ok: true, message: `Đã lưu thay đổi đơn hàng ${target.code}.` };
    },

    renewSubscription: (subId) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        const s = d.subscriptions.find((x) => x.id === subId);
        if (!s) return;
        const baseDate = new Date(s.endDate).getTime() > Date.now() ? s.endDate : now;
        const nextEnd =
          s.billingCycle === 'annually'
            ? addMonthsIso(baseDate, 12)
            : s.billingCycle === 'quarterly'
            ? addMonthsIso(baseDate, 3)
            : addMonthsIso(baseDate, 1);
        s.nextBillingDate = nextEnd;
        s.endDate = nextEnd;
        s.subStatus = 'Active';
        s.updatedAt = now;
        s.history.unshift({
          date: now,
          action: 'Gia hạn thành công (Demo)',
          detail: `Gia hạn thêm 1 kỳ (${s.billingCycle})`,
          amount: s.renewalPrice,
        });
        pushNotification(d, {
          organizationId: s.organizationId,
          targetRole: 'all',
          channel: 'in_app',
          event: 'subscription_renewed',
          title: `Đã gia hạn dịch vụ ${s.productName}`,
          message: `Hạn mới đến ${nextEnd.slice(0, 10)}.`,
          link: '/account/subscriptions',
        });
        appendAudit(d, get().activeRole, 'SUBSCRIPTION_RENEWED', 'subscription', subId, `Gia hạn demo ${s.code}`);
      });
      get().addToast({ type: 'success', title: 'Gia hạn dịch vụ (Demo) thành công!' });
    },

    changeSubscriptionPlan: (subId, newPlanName, newRenewalPrice, note) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        const s = d.subscriptions.find((x) => x.id === subId);
        if (!s) return;
        const old = s.planName;
        s.planName = newPlanName;
        s.renewalPrice = newRenewalPrice;
        s.updatedAt = now;
        s.history.unshift({
          date: now,
          action: `Đổi gói ${old} → ${newPlanName}`,
          detail: note,
          amount: newRenewalPrice,
        });
      });
      get().addToast({ type: 'success', title: `Đã chuyển sang gói ${newPlanName}` });
    },

    toggleAutoRenewalConsent: (subId) => {
      updateDb((d) => {
        const s = d.subscriptions.find((x) => x.id === subId);
        if (s) s.autoRenewalConsent = !s.autoRenewalConsent;
      });
    },

    requestCancelSubscription: (subId) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        const s = d.subscriptions.find((x) => x.id === subId);
        if (!s) return;
        s.subStatus = 'Cancelled';
        s.autoRenewalConsent = false;
        s.history.unshift({ date: now, action: 'Yêu cầu hủy thuê bao (Demo)', detail: 'Khách hàng xác nhận hủy.' });
      });
      get().addToast({ type: 'info', title: 'Đã ghi nhận yêu cầu hủy thuê bao.' });
    },

    upsertAsset: (asset) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        if (asset.id) {
          const idx = d.assets.findIndex((a) => a.id === asset.id);
          if (idx >= 0) {
            d.assets[idx] = { ...d.assets[idx], ...asset, updatedAt: now };
            return;
          }
        }
        const created: DigitalAsset = {
          ...asset,
          id: genId('AST'),
          code: `AST-${String(d.assets.length + 1).padStart(3, '0')}`,
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        };
        d.assets = [created, ...d.assets];
        pushNotification(d, {
          organizationId: created.organizationId,
          targetRole: 'all',
          channel: 'in_app',
          event: 'asset_added',
          title: `Đã thêm tài sản số: ${created.name}`,
          message: `Ngày hết hạn: ${created.expiryDate.slice(0, 10)}. Đã đưa vào Renewal Calendar.`,
          link: '/account/assets',
        });
      });
      get().addToast({ type: 'success', title: asset.id ? 'Đã cập nhật tài sản số' : 'Đã thêm tài sản số mới' });
    },

    deleteAsset: (assetId) => {
      updateDb((d) => {
        d.assets = d.assets.filter((a) => a.id !== assetId);
      });
      get().addToast({ type: 'info', title: 'Đã xóa tài sản số' });
    },

    importAssets: (assets) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        const added: DigitalAsset[] = assets.map((a, i) => ({
          ...a,
          id: genId('AST'),
          code: `AST-${String(d.assets.length + i + 1).padStart(3, '0')}`,
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        }));
        d.assets = [...added, ...d.assets];
      });
      get().addToast({ type: 'success', title: `Đã nhập ${assets.length} tài sản số từ CSV` });
    },

    addProjectComment: (projectId, text, internal = false) => {
      const author = ROLE_DEFINITIONS[get().activeRole].label;
      updateDb((d) => {
        const p = d.projects.find((x) => x.id === projectId);
        if (p) p.comments.push({ id: genId('CM'), author, text, createdAt: new Date().toISOString(), internal });
      });
    },

    approveProjectItem: (projectId, approvalId, decision, note) => {
      const now = new Date().toISOString();
      const reviewer = ROLE_DEFINITIONS[get().activeRole].label;
      updateDb((d) => {
        const p = d.projects.find((x) => x.id === projectId);
        if (!p) return;
        const ap = p.approvals.find((a) => a.id === approvalId);
        if (!ap) return;
        ap.status = decision;
        ap.reviewer = reviewer;
        ap.reviewedAt = now;
        ap.note = note;
        if (decision === 'approved') {
          p.progress = Math.min(100, p.progress + 15);
          p.stage = 'Acceptance';
        }
      });
      get().addToast({
        type: decision === 'approved' ? 'success' : 'warning',
        title: decision === 'approved' ? 'Đã phê duyệt hạng mục dự án' : 'Đã gửi yêu cầu chỉnh sửa',
      });
    },

    advanceProjectStage: (projectId, stage) => {
      updateDb((d) => {
        const p = d.projects.find((x) => x.id === projectId);
        if (p) p.stage = stage;
      });
      get().addToast({ type: 'success', title: `Đã chuyển giai đoạn: ${stage}` });
    },

    moveTaskColumn: (taskId, column) => {
      updateDb((d) => {
        const t = d.tasks.find((x) => x.id === taskId);
        if (t) t.column = column;
      });
    },

    createTask: (projectId, title, assignee, priority) => {
      const prj = get().db.projects.find((p) => p.id === projectId);
      if (!prj) return;
      const now = new Date().toISOString();
      updateDb((d) => {
        d.tasks = [
          {
            id: genId('TSK'),
            code: `TSK-${d.tasks.length + 1}`,
            projectId,
            organizationId: prj.organizationId,
            title,
            assignee,
            priority,
            dueDate: addDaysIso(now, 7),
            column: 'todo',
            hoursLogged: 0,
            status: 'active',
            createdAt: now,
            updatedAt: now,
            isDemo: true,
          },
          ...d.tasks,
        ];
      });
      get().addToast({ type: 'success', title: 'Đã tạo công việc mới' });
    },

    updateContentStatus: (contentId, nextStatus, note, newCaption) => {
      const now = new Date().toISOString();
      const author = ROLE_DEFINITIONS[get().activeRole].label;
      updateDb((d) => {
        const c = d.contents.find((x) => x.id === contentId);
        if (!c) return;
        c.approvalStatus = nextStatus;
        if (newCaption !== undefined) {
          c.caption = newCaption;
          c.version += 1;
        }
        c.revisionHistory.unshift({
          version: c.version,
          author,
          note: note || `Chuyển trạng thái sang ${nextStatus}`,
          createdAt: now,
        });
        c.updatedAt = now;
      });
      get().addToast({ type: 'success', title: `Cập nhật nội dung: ${nextStatus}` });
    },

    createCampaign: (c) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        d.campaigns = [
          {
            ...c,
            id: genId('CMP'),
            code: `CMP-${d.campaigns.length + 1}`,
            createdAt: now,
            updatedAt: now,
            isDemo: true,
          },
          ...d.campaigns,
        ];
      });
      get().addToast({ type: 'success', title: 'Đã tạo chiến dịch Marketing mới' });
    },

    createContent: (c) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        d.contents = [
          {
            ...c,
            id: genId('CNT'),
            code: `CT-${d.contents.length + 1}`,
            version: 1,
            revisionHistory: [{ version: 1, author: c.assignedStaff, note: 'Tạo bản thảo mới', createdAt: now }],
            createdAt: now,
            updatedAt: now,
            isDemo: true,
          },
          ...d.contents,
        ];
      });
      get().addToast({ type: 'success', title: 'Đã thêm nội dung vào lịch biên tập' });
    },

    createTicket: (t) => {
      const now = new Date().toISOString();
      const orgId = get().activeOrgId;
      if (!orgId) {
        get().addToast({ type: 'error', title: 'Vui lòng chọn tổ chức hợp lệ trước khi tạo ticket.' });
      }
      const org = get().db.organizations.find((o) => o.id === orgId);
      const slaHours = t.priority === 'Critical' ? 2 : t.priority === 'Urgent' ? 4 : t.priority === 'High' ? 8 : 24;
      const ticket: SupportTicket = {
        id: genId('TKT'),
        code: `TK-${5021 + get().db.tickets.length}`,
        organizationId: orgId,
        customerName: org?.name || 'Tài khoản chưa gán tổ chức',
        customerEmail: org?.email || '',
        relatedService: t.relatedService,
        department: t.department,
        category: t.category,
        subject: t.subject,
        description: t.description,
        priority: t.priority,
        assignedAgent: 'Hoàng Gia Khánh',
        slaHours,
        slaDeadline: addDaysIso(now, slaHours / 24),
        ticketStatus: 'Open',
        messages: [
          {
            id: genId('TM'),
            author: org?.name || 'Khách hàng',
            role: 'customer',
            body: t.description,
            isInternalNote: false,
            createdAt: now,
          },
        ],
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      updateDb((d) => {
        d.tickets = [ticket, ...d.tickets];
        pushNotification(d, {
          organizationId: orgId,
          targetRole: 'technical_support',
          channel: 'in_app',
          event: 'new_ticket',
          title: `Ticket mới ${ticket.code}: ${ticket.subject}`,
          message: `Ưu tiên: ${ticket.priority}`,
          link: '/workspace',
        });
      });
      get().addToast({ type: 'success', title: `Đã tạo ticket ${ticket.code}` });
      return ticket;
    },

    replyTicket: (ticketId, body, role, isInternalNote = false) => {
      const now = new Date().toISOString();
      const author = ROLE_DEFINITIONS[get().activeRole].label;
      updateDb((d) => {
        const t = d.tickets.find((x) => x.id === ticketId);
        if (!t) return;
        t.messages.push({ id: genId('TM'), author, role, body, isInternalNote, createdAt: now });
        if (!isInternalNote) {
          t.ticketStatus = role === 'staff' ? 'Waiting for Customer' : 'In Progress';
        }
        t.updatedAt = now;
      });
    },

    updateTicketStatus: (ticketId, status) => {
      updateDb((d) => {
        const t = d.tickets.find((x) => x.id === ticketId);
        if (t) {
          t.ticketStatus = status;
          t.updatedAt = new Date().toISOString();
        }
      });
      get().addToast({ type: 'info', title: `Ticket chuyển sang: ${status}` });
    },

    rateTicket: (ticketId, rating, comment) => {
      updateDb((d) => {
        const t = d.tickets.find((x) => x.id === ticketId);
        if (t) {
          t.rating = rating;
          t.ratingComment = comment;
          t.ticketStatus = 'Closed';
        }
      });
      get().addToast({ type: 'success', title: 'Cảm ơn bạn đã đánh giá chất lượng hỗ trợ!' });
    },

    createQuotation: (q) => {
      const now = new Date().toISOString();
      const subtotal = q.items.reduce((s, it) => s + (it.unitPrice + it.setupFee) * it.quantity, 0);
      const discountTotal = q.items.reduce((s, it) => s + it.discount, 0);
      const taxRate = get().db.taxSettings.enabled ? get().db.taxSettings.defaultVatRate : 0;
      const taxAmount = Math.round(((subtotal - discountTotal) * taxRate) / 100);
      const quote: Quotation = {
        id: genId('QT'),
        code: `BG-2026-${String(get().db.quotations.length + 1).padStart(3, '0')}`,
        organizationId: get().activeOrgId,
        customerName: q.customerName,
        customerEmail: q.customerEmail,
        title: q.title,
        items: q.items,
        subtotal,
        discountTotal,
        taxRate,
        taxAmount,
        totalAmount: subtotal - discountTotal + taxAmount,
        validUntil: addDaysIso(now, 30),
        notes: q.notes || 'Báo giá tham khảo trong Demo Mode.',
        terms: 'Thanh toán theo tiến độ thỏa thuận. Không có giá trị pháp lý.',
        quoteStatus: 'sent',
        salesOwner: 'Đặng Ngọc Linh',
        leadId: q.leadId,
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      updateDb((d) => {
        d.quotations = [quote, ...d.quotations];
        pushNotification(d, {
          organizationId: quote.organizationId,
          targetRole: 'all',
          channel: 'in_app',
          event: 'quote_created',
          title: `Báo giá mới ${quote.code}`,
          message: `${quote.title} — ${quote.customerName}`,
          link: '/account/quotations',
        });
      });
      get().addToast({ type: 'success', title: `Đã tạo báo giá ${quote.code}` });
      return quote;
    },

    updateQuotationStatus: (quoteId, status) => {
      updateDb((d) => {
        const q = d.quotations.find((x) => x.id === quoteId);
        if (q) q.quoteStatus = status;
      });
    },

    convertQuotationToOrder: (quoteId) => {
      const q = get().db.quotations.find((x) => x.id === quoteId);
      if (!q) {
        get().addToast({ type: 'error', title: 'Không tìm thấy báo giá.' });
        return null;
      }
      if (q.quoteStatus === 'converted' || q.orderId) {
        get().addToast({ type: 'warning', title: `Báo giá ${q.code} đã được chuyển thành đơn hàng trước đó.` });
        return null;
      }
      if (q.quoteStatus === 'rejected' || q.quoteStatus === 'cancelled') {
        get().addToast({ type: 'error', title: `Không thể chuyển đổi báo giá ở trạng thái "${q.quoteStatus}".` });
        return null;
      }
      if (q.validUntil && new Date(q.validUntil).getTime() < Date.now()) {
        get().addToast({ type: 'error', title: `Báo giá ${q.code} đã hết hạn. Vui lòng duyệt lại trước khi chuyển đổi.` });
        return null;
      }
      if (q.quoteStatus !== 'approved') {
        get().addToast({ type: 'warning', title: `Báo giá ${q.code} cần được khách hàng duyệt (Approved) trước khi tạo đơn.` });
        return null;
      }
      const missingProduct = q.items.find((it) => !it.productId || !get().db.products.some((p) => p.id === it.productId));
      if (missingProduct) {
        get().addToast({
          type: 'error',
          title: `Mục "${missingProduct.name}" chưa gắn Product ID hợp lệ. Vui lòng cập nhật báo giá trước khi tạo đơn.`,
        });
        return null;
      }
      const org = get().db.organizations.find((o) => o.id === q.organizationId);
      const items: CartItem[] = q.items.map((it) => {
        const prd = get().db.products.find((p) => p.id === it.productId)!;
        return {
          id: genId('CI'),
          productId: prd.id,
          productCode: prd.code,
          productName: it.name,
          serviceType: prd.serviceType,
          billingCycle: it.billingCycle,
          quantity: it.quantity,
          selectedConfig: {},
          selectedAddonIds: [],
          selectedAddons: [],
          unitPrice: it.unitPrice,
          setupFee: it.setupFee,
          recurringUnitPrice: it.billingCycle === 'project' || it.billingCycle === 'one_time' ? 0 : it.unitPrice,
          renewalPrice: it.billingCycle === 'project' || it.billingCycle === 'one_time' ? 0 : it.unitPrice,
          requiresQuote: false,
        };
      });
      // P0 Fix: Create order in Pending Payment — NEVER auto-pay on quote conversion
      const order = get().placeDemoOrder({
        customerType: 'business',
        fullName: q.customerName,
        email: q.customerEmail,
        phone: org?.phone || '',
        companyName: org?.name || q.customerName,
        deploymentNotes: `Chuyển đổi từ báo giá ${q.code} (chờ thanh toán / đặt cọc)`,
        paymentMethod: 'demo_sim',
        simulatedOutcome: 'pending',
        pricing: {
          subtotalFirstPayment: q.subtotal - q.items.reduce((s, i) => s + i.setupFee * i.quantity, 0),
          subtotalRecurring: 0,
          setupFeesTotal: q.items.reduce((s, i) => s + i.setupFee * i.quantity, 0),
          discountAmount: q.discountTotal,
          taxRate: q.taxRate,
          taxAmount: q.taxAmount,
          totalFirstPayment: q.totalAmount,
          totalAnnualizedFirstYear: q.totalAmount,
          totalRenewalEstimate: 0,
          adBudgetSeparated: 0,
          currency: 'VND',
          exchangeRateUsed: 1,
        },
        items,
      });
      updateDb((d) => {
        const qt = d.quotations.find((x) => x.id === quoteId);
        if (qt) {
          qt.quoteStatus = 'converted';
          qt.orderId = order.id;
          qt.updatedAt = new Date().toISOString();
        }
        appendAudit(d, get().activeRole, 'QUOTE_CONVERTED_TO_PENDING_ORDER', 'quotation', quoteId, `${q.code} -> ${order.code} (pending_payment)`);
      });
      get().addToast({ type: 'success', title: `Đã chuyển báo giá ${q.code} thành đơn ${order.code} (Chờ thanh toán)` });
      return order;
    },

    updateLeadStage: (leadId, stage) => {
      updateDb((d) => {
        const l = d.leads.find((x) => x.id === leadId);
        if (l) {
          l.stage = stage;
          l.updatedAt = new Date().toISOString();
        }
      });
    },

    createLead: (lead) => {
      const now = new Date().toISOString();
      const created: Lead = {
        ...lead,
        id: genId('LD'),
        code: `LD-${String(get().db.leads.length + 1).padStart(3, '0')}`,
        stage: 'New Lead',
        assignedTo: 'Đặng Ngọc Linh',
        notes: 'Tạo từ biểu mẫu trên website.',
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      updateDb((d) => {
        d.leads = [created, ...d.leads];
      });
      get().addToast({ type: 'success', title: 'Đã tiếp nhận thông tin tư vấn!', message: `Mã Lead: ${created.code}` });
      return created;
    },

    convertLeadToCustomer: (leadId) => {
      const lead = get().db.leads.find((l) => l.id === leadId);
      if (!lead || lead.convertedCustomerId) return;
      const now = new Date().toISOString();
      const cusId = genId('CUS');
      updateDb((d) => {
        d.customers = [
          {
            id: cusId,
            code: `CUS-${String(d.customers.length + 1).padStart(3, '0')}`,
            organizationId: get().activeOrgId,
            fullName: lead.name,
            companyName: lead.companyName,
            email: lead.email,
            phone: lead.phone,
            segment: 'SME',
            totalSpent: 0,
            activeServicesCount: 0,
            accountOwner: lead.assignedTo,
            status: 'active',
            createdAt: now,
            updatedAt: now,
            isDemo: true,
          },
          ...d.customers,
        ];
        const l = d.leads.find((x) => x.id === leadId);
        if (l) {
          l.stage = 'Won';
          l.convertedCustomerId = cusId;
        }
      });
      get().addToast({ type: 'success', title: `Đã chuyển Lead ${lead.name} thành Khách hàng.` });
    },

    registerPartner: (p) => {
      const now = new Date().toISOString();
      const refCode = `NEXO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const partner: Partner = {
        id: genId('PTR'),
        code: `PTR-${String(get().db.partners.length + 1).padStart(3, '0')}`,
        name: p.name,
        email: p.email,
        partnerType: p.partnerType,
        level: 'Registered',
        referralCode: refCode,
        commissionRate: 10,
        totalReferrals: 0,
        totalRevenue: 0,
        availableBalance: 0,
        pendingBalance: 0,
        paidBalance: 0,
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      updateDb((d) => {
        d.partners = [partner, ...d.partners];
      });
      get().addToast({ type: 'success', title: `Đăng ký đối tác thành công! Mã: ${refCode}` });
      return partner;
    },

    updateCommissionStatus: (commissionId, next) => {
      updateDb((d) => {
        const c = d.commissions.find((x) => x.id === commissionId);
        if (!c) return;
        const prev = c.commissionStatus;
        c.commissionStatus = next;
        const p = d.partners.find((pt) => pt.id === c.partnerId);
        if (p && prev === 'Pending' && (next === 'Approved' || next === 'Available')) {
          p.pendingBalance = Math.max(0, p.pendingBalance - c.commissionAmount);
          p.availableBalance += c.commissionAmount;
        } else if (p && next === 'Paid' && prev !== 'Paid') {
          p.availableBalance = Math.max(0, p.availableBalance - c.commissionAmount);
          p.paidBalance += c.commissionAmount;
        }
      });
      get().addToast({ type: 'success', title: `Cập nhật hoa hồng: ${next}` });
    },

    createPayoutRequest: (partnerId, amount, bankInfo) => {
      const partner = get().db.partners.find((p) => p.id === partnerId);
      const amt = Math.round(amount);
      if (!partner || amt <= 0 || amt > partner.availableBalance) {
        get().addToast({ type: 'error', title: 'Số tiền đối soát vượt quá số dư khả dụng.' });
        return null;
      }
      const now = new Date().toISOString();
      const req: PayoutRequest = {
        id: genId('PAY'),
        code: `DOISOAT-${String(get().db.payoutRequests.length + 1).padStart(3, '0')}`,
        partnerId,
        partnerName: partner.name,
        amount: amt,
        bankInfo,
        payoutStatus: 'pending',
        note: 'Đề nghị đối soát Demo (đã tạm giữ số dư)',
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      updateDb((d) => {
        const p = d.partners.find((x) => x.id === partnerId);
        if (!p || amt > p.availableBalance) return;
        p.availableBalance -= amt;
        p.reservedBalance = (p.reservedBalance || 0) + amt;
        d.payoutRequests = [req, ...d.payoutRequests];
        const pp = d.v11.partnerProfiles.find((x) => x.linkedPartnerId === partnerId || x.id === partnerId);
        if (pp) {
          pp.availableBalance = Math.max(0, pp.availableBalance - amt);
          pp.reservedBalance += amt;
        }
        d.v11.partnerLedger = [
          {
            id: genId('LED'),
            transactionCode: `TX-${req.code}`,
            partnerId: pp?.id || partnerId,
            sourceType: 'payout',
            sourceId: req.id,
            entryType: 'payout_reserved',
            amount: -amt,
            currency: 'VND',
            reference: `Tạm giữ số dư cho yêu cầu ${req.code}`,
            idempotencyKey: `PAYOUT_RESERVE:${req.id}`,
            createdAt: now,
            createdBy: ROLE_DEFINITIONS[get().activeRole].label,
          },
          ...d.v11.partnerLedger,
        ];
        appendAudit(d, get().activeRole, 'PAYOUT_RESERVED', 'payout', req.id, `Tạm giữ ${amt.toLocaleString('vi-VN')} ₫ cho ${partner.name}`);
      });
      get().addToast({ type: 'success', title: `Đã gửi yêu cầu đối soát ${req.code} và tạm giữ số dư.` });
      return req;
    },

    updatePayoutStatus: (payoutId, next) => {
      const now = new Date().toISOString();
      updateDb((d) => {
        const r = d.payoutRequests.find((x) => x.id === payoutId);
        if (!r) return;
        const prev = r.payoutStatus;
        if (prev === next || prev === 'paid' || prev === 'rejected') return;
        const p = d.partners.find((x) => x.id === r.partnerId);
        const pp = d.v11.partnerProfiles.find((x) => x.linkedPartnerId === r.partnerId || x.id === r.partnerId);
        if (next === 'paid') {
          if (p) {
            p.reservedBalance = Math.max(0, (p.reservedBalance || 0) - r.amount);
            p.paidBalance += r.amount;
          }
          if (pp) {
            pp.reservedBalance = Math.max(0, pp.reservedBalance - r.amount);
            pp.paidBalance += r.amount;
          }
          d.v11.partnerLedger = [
            {
              id: genId('LED'),
              transactionCode: `TX-PAID-${r.code}`,
              partnerId: pp?.id || r.partnerId,
              sourceType: 'payout',
              sourceId: r.id,
              entryType: 'payout_paid',
              amount: -r.amount,
              currency: 'VND',
              reference: `Quyết toán Demo thành công ${r.code}`,
              idempotencyKey: `PAYOUT_PAID:${r.id}`,
              createdAt: now,
              createdBy: ROLE_DEFINITIONS[get().activeRole].label,
            },
            ...d.v11.partnerLedger,
          ];
        } else if (next === 'rejected') {
          if (p) {
            p.reservedBalance = Math.max(0, (p.reservedBalance || 0) - r.amount);
            p.availableBalance += r.amount;
          }
          if (pp) {
            pp.reservedBalance = Math.max(0, pp.reservedBalance - r.amount);
            pp.availableBalance += r.amount;
          }
          d.v11.partnerLedger = [
            {
              id: genId('LED'),
              transactionCode: `TX-REL-${r.code}`,
              partnerId: pp?.id || r.partnerId,
              sourceType: 'payout',
              sourceId: r.id,
              entryType: 'payout_released',
              amount: r.amount,
              currency: 'VND',
              reference: `Hoàn trả số dư khả dụng do từ chối ${r.code}`,
              idempotencyKey: `PAYOUT_RELEASE:${r.id}`,
              createdAt: now,
              createdBy: ROLE_DEFINITIONS[get().activeRole].label,
            },
            ...d.v11.partnerLedger,
          ];
        }
        r.payoutStatus = next;
        r.updatedAt = now;
        appendAudit(d, get().activeRole, `PAYOUT_${next.toUpperCase()}`, 'payout', r.id, `${prev} -> ${next}`);
      });
      get().addToast({ type: 'success', title: `Trạng thái đối soát: ${next}` });
    },

    upsertProduct: (product) => {
      updateDb((d) => {
        const idx = d.products.findIndex((p) => p.id === product.id);
        if (idx >= 0) {
          d.products[idx] = { ...product, updatedAt: new Date().toISOString() };
        } else {
          d.products = [{ ...product, updatedAt: new Date().toISOString() }, ...d.products];
        }
        appendAudit(d, get().activeRole, idx >= 0 ? 'PRODUCT_UPDATED' : 'PRODUCT_CREATED', 'product', product.id, product.name);
      });
      get().addToast({ type: 'success', title: 'Đã lưu dịch vụ / sản phẩm!' });
    },

    deleteProduct: (productId) => {
      updateDb((d) => {
        d.products = d.products.filter((p) => p.id !== productId);
      });
      get().addToast({ type: 'info', title: 'Đã xóa sản phẩm' });
    },

    toggleCouponStatus: (couponId) => {
      updateDb((d) => {
        const c = d.coupons.find((x) => x.id === couponId);
        if (c) c.status = c.status === 'active' ? 'inactive' : 'active';
      });
    },

    upsertCoupon: (coupon) => {
      updateDb((d) => {
        const idx = d.coupons.findIndex((c) => c.id === coupon.id);
        if (idx >= 0) d.coupons[idx] = coupon;
        else d.coupons = [coupon, ...d.coupons];
      });
      get().addToast({ type: 'success', title: `Đã lưu mã giảm giá ${coupon.code}` });
    },

    upsertOrganization: (org) => {
      updateDb((d) => {
        const idx = d.organizations.findIndex((o) => o.id === org.id);
        if (idx >= 0) d.organizations[idx] = org;
        else d.organizations = [org, ...d.organizations];
      });
      get().addToast({ type: 'success', title: `Đã lưu doanh nghiệp ${org.name}` });
    },

    toggleIntegration: (integrationId) => {
      updateDb((d) => {
        const it = d.integrations.find((x) => x.id === integrationId);
        if (it) {
          it.enabled = !it.enabled;
          it.status = it.enabled ? 'active' : 'inactive';
        }
      });
    },

    toggleFeatureFlag: (key) => {
      updateDb((d) => {
        const ff = d.featureFlags.find((x) => x.key === key);
        if (ff) ff.enabled = !ff.enabled;
      });
    },

    saveCmsDraft: (draft) => {
      updateDb((d) => {
        d.cmsDraft = { ...draft, isDraftDirty: true };
      });
      get().addToast({ type: 'info', title: 'Đã lưu bản nháp CMS' });
    },

    publishCmsDraft: () => {
      updateDb((d) => {
        if (d.cmsDraft) {
          d.cms = { ...d.cmsDraft, isDraftDirty: false, publishedAt: new Date().toISOString() };
          d.cmsDraft = null;
        }
        appendAudit(d, get().activeRole, 'CMS_PUBLISHED', 'cms', 'homepage', 'Xuất bản nội dung trang chủ mới');
      });
      get().addToast({ type: 'success', title: 'Đã xuất bản nội dung CMS lên trang chủ!' });
    },

    discardCmsDraft: () => {
      updateDb((d) => {
        d.cmsDraft = null;
      });
      get().addToast({ type: 'info', title: 'Đã hủy bản nháp CMS' });
    },

    updateTaxSettings: (rate, enabled) => {
      updateDb((d) => {
        d.taxSettings = { ...d.taxSettings, defaultVatRate: rate, enabled };
      });
      get().addToast({ type: 'success', title: 'Đã cập nhật cấu hình thuế' });
    },

    incrementDownload: (downloadId) => {
      updateDb((d) => {
        const dl = d.downloads.find((x) => x.id === downloadId);
        if (dl && dl.downloadsUsed < dl.downloadLimit) {
          dl.downloadsUsed += 1;
        }
      });
    },

    saveSolutionConfig: (cfg) => {
      const now = new Date().toISOString();
      const saved: SavedSolutionConfig = {
        ...cfg,
        id: genId('SOL'),
        code: `SOL-${String(get().db.savedSolutions.length + 1).padStart(3, '0')}`,
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      updateDb((d) => {
        d.savedSolutions = [saved, ...d.savedSolutions];
      });
      get().addToast({ type: 'success', title: `Đã lưu phương án: ${saved.name}` });
      return saved;
    },

    markAllNotificationsRead: () => {
      updateDb((d) => {
        d.notifications = d.notifications.map((n) => ({ ...n, isRead: true }));
      });
    },

    markNotificationRead: (id) => {
      updateDb((d) => {
        const n = d.notifications.find((x) => x.id === id);
        if (n) n.isRead = true;
      });
    },

    resetDemoData: () => {
      const fresh = demoRepository.reset();
      set({ db: fresh });
      syncPrefs({ cart: [], appliedCouponCode: null, activeOrgId: 'ORG-ROAR' });
      get().addToast({ type: 'success', title: 'Đã đặt lại toàn bộ dữ liệu Demo về trạng thái ban đầu.' });
    },

    importDatabaseJson: (raw) => {
      try {
        const imported = demoRepository.importJson(raw);
        set({ db: imported });
        get().addToast({ type: 'success', title: 'Đã nhập dữ liệu JSON thành công.' });
        return { ok: true, message: 'OK' };
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Lỗi đọc file JSON.';
        get().addToast({ type: 'error', title: msg });
        return { ok: false, message: msg };
      }
    },
  };
});
