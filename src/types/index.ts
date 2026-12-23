export type Locale = 'vi' | 'en' | 'zh' | 'ja';
export type CurrencyCode = 'VND' | 'USD' | 'JPY' | 'CNY';

export type RoleKey =
  | 'visitor'
  | 'personal_customer'
  | 'business_customer'
  | 'org_owner'
  | 'partner'
  | 'sales_executive'
  | 'project_manager'
  | 'marketing_staff'
  | 'technical_support'
  | 'finance'
  | 'admin'
  | 'super_admin';

export type OrgRole =
  | 'owner'
  | 'administrator'
  | 'finance'
  | 'it_manager'
  | 'marketing_manager'
  | 'project_manager'
  | 'member'
  | 'viewer';

export type ServiceType =
  | 'DOMAIN'
  | 'HOSTING'
  | 'CLOUD_SERVER'
  | 'EMAIL_LICENSE'
  | 'SAAS'
  | 'PROJECT'
  | 'MARKETING_RETAINER'
  | 'CREATIVE_SERVICE'
  | 'MANAGED_SERVICE'
  | 'DIGITAL_DOWNLOAD'
  | 'CONSULTING'
  | 'CUSTOM_QUOTE';

export type PricingModel =
  | 'one_time'
  | 'monthly'
  | 'quarterly'
  | 'semi_annually'
  | 'annually'
  | 'multi_year'
  | 'per_user'
  | 'per_device'
  | 'per_branch'
  | 'per_website'
  | 'per_project'
  | 'per_hour'
  | 'usage_based'
  | 'tiered'
  | 'custom_quote'
  | 'free_trial'
  | 'freemium';

export type BillingCycle = 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';

export interface BaseEntity {
  id: string;
  code: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface Organization extends BaseEntity {
  name: string;
  taxCode: string;
  industry: string;
  size: 'individual' | 'startup' | 'sme' | 'enterprise' | 'group';
  employeeCount: number;
  branchCount: number;
  email: string;
  phone: string;
  address: string;
  ownerUserId: string;
}

export interface UserProfile extends BaseEntity {
  fullName: string;
  email: string;
  phone: string;
  role: RoleKey;
  department?: string;
  organizationIds: string[];
  orgRoles: Record<string, OrgRole>;
  avatarInitials: string;
}

export interface Category extends BaseEntity {
  slug: string;
  name: string;
  nameEn: string;
  description: string;
  icon: string;
  sortOrder: number;
  isFeatured: boolean;
  isVisible: boolean;
  serviceCount?: number;
}

export interface DynamicAttributeSpec {
  key: string;
  label: string;
  type: 'select' | 'number' | 'boolean' | 'text';
  options?: { value: string; label: string; priceDelta: number }[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  pricePerUnit?: number;
  defaultValue: string | number | boolean;
}

export interface ServicePlan {
  id: string;
  productId: string;
  name: string;
  description: string;
  billingCycle: BillingCycle;
  costPrice: number;
  listPrice: number;
  salePrice: number;
  renewalPrice: number;
  partnerPrice: number;
  setupFee: number;
  features: string[];
  limits: Record<string, string>;
  isRecommended?: boolean;
}

export interface ProductAddon {
  id: string;
  name: string;
  description: string;
  price: number;
  billingCycle: BillingCycle;
}

export interface Product extends BaseEntity {
  slug: string;
  name: string;
  nameEn: string;
  categoryId: string;
  subcategory: string;
  serviceType: ServiceType;
  pricingModel: PricingModel;
  shortDescription: string;
  fullDescription: string;
  targetAudience: string[];
  basePrice: number;
  costPrice: number;
  setupFee: number;
  renewalPrice: number;
  partnerPrice: number;
  requiresQuote: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  isPublished: boolean;
  plans: ServicePlan[];
  attributes: DynamicAttributeSpec[];
  addons: ProductAddon[];
  deliverables: string[];
  onboardingQuestions: string[];
  faqs: { q: string; a: string }[];
  digitalMeta?: {
    fileFormat: string;
    fileSize: string;
    version: string;
    compatibility: string;
    licenseType: string;
    downloadLimit: number;
    updatePolicy: string;
    sampleFileName: string;
  };
  marketingMeta?: {
    adBudgetSeparated: boolean;
    defaultMonthlyAdBudget: number;
    reportingCadence: string;
  };
  tags: string[];
}

export interface BusinessPackage extends BaseEntity {
  slug: string;
  name: string;
  tagline: string;
  setupFee: number;
  monthlyFee: number;
  customQuote: boolean;
  userLimit: string;
  storageLimit: string;
  websiteLimit: string;
  supportLevel: string;
  contractDuration: string;
  renewalRule: string;
  includedServices: string[];
  excludedServices: string[];
  optionalAddons: string[];
  isFeatured?: boolean;
}

export type EcosystemStatus =
  | 'Planned'
  | 'Coming Soon'
  | 'Beta'
  | 'Active'
  | 'Temporarily Unavailable';

export interface EcosystemProduct extends BaseEntity {
  slug: string;
  name: string;
  category: string;
  market: string;
  targetAudience: string;
  description: string;
  websiteUrl: string | null;
  demoUrl: string | null;
  registrationUrl: string | null;
  documentationUrl: string | null;
  pricingSummary: string;
  features: string[];
  integrationStatus: 'Chưa kết nối' | 'Sẵn sàng API' | 'Đang thiết kế' | 'Tích hợp nội bộ (Demo)';
  productStatus: EcosystemStatus;
  apiConfigured: boolean;
  ssoReady: boolean;
  supportInfo: string;
}

export interface IndustrySolution extends BaseEntity {
  slug: string;
  name: string;
  summary: string;
  characteristics: string[];
  painPoints: string[];
  recommendedSolutions: string[];
  recommendedProductCodes: string[];
  processSteps: string[];
  relatedToolSlugs: string[];
  sampleMonthlyBudget: string;
  sampleSetupBudget: string;
  caseStudyTitle: string;
  caseStudyOutcome: string;
  faqs: { q: string; a: string }[];
}

export interface CartItem {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  serviceType: ServiceType;
  planId?: string;
  planName?: string;
  billingCycle: BillingCycle;
  quantity: number;
  selectedConfig: Record<string, string | number | boolean>;
  selectedAddonIds: string[];
  selectedAddons: { id: string; name: string; price: number; billingCycle: BillingCycle }[];
  unitPrice: number;
  setupFee: number;
  recurringUnitPrice: number;
  renewalPrice: number;
  requiresQuote: boolean;
  adBudgetSeparate?: number;
  notes?: string;
  sellerId?: string;
  sellerName?: string;
  deliveryMethod?: 'instant' | 'provisioning' | 'project' | 'download' | 'consultation';
  approvalRequired?: boolean;
  marketplaceListingId?: string;
  packageTier?: 'Basic' | 'Standard' | 'Premium';
  configHash?: string;
}

export interface PriceSnapshot {
  subtotalFirstPayment: number;
  subtotalRecurring: number;
  setupFeesTotal: number;
  discountAmount: number;
  couponCode?: string;
  taxRate: number;
  taxAmount: number;
  totalFirstPayment: number;
  totalAnnualizedFirstYear: number;
  totalRenewalEstimate: number;
  adBudgetSeparated: number;
  currency: CurrencyCode;
  exchangeRateUsed: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  serviceType: ServiceType;
  planName?: string;
  billingCycle: BillingCycle;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  setupFee: number;
  renewalPrice: number;
  selectedConfig: Record<string, string | number | boolean>;
  selectedAddonNames: string[];
  lineTotal: number;
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'failed';

export interface Order extends BaseEntity {
  organizationId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerType: 'personal' | 'business';
  companyName?: string;
  taxCode?: string;
  billingAddress?: string;
  deploymentNotes?: string;
  items: OrderItem[];
  pricing: PriceSnapshot;
  paymentMethod: 'bank_transfer' | 'vietqr' | 'vnpay' | 'payos' | 'card' | 'demo_sim';
  paymentStatus: 'pending' | 'partial' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  orderStatus: OrderStatus;
  referralPartnerId?: string;
  referralCode?: string;
  quotationId?: string;
  salesOwnerId?: string;
  sellerId?: string;
  sellerName?: string;
  parentOrderId?: string;
  childOrderIds?: string[];
  paymentRecords?: {
    id: string;
    amount: number;
    method: Order['paymentMethod'];
    reference: string;
    recordedAt: string;
    recordedBy: string;
    isDemo: boolean;
  }[];
  adjustments?: {
    id: string;
    type: 'price_adjustment' | 'partial_refund' | 'coupon_adjustment' | 'tax_adjustment' | 'status_revision';
    field: string;
    previousValue: string | number;
    newValue: string | number;
    deltaAmount: number;
    reason: string;
    actor: string;
    actorRole: RoleKey;
    createdAt: string;
    status: 'approved' | 'pending_approval';
  }[];
  timeline: { time: string; label: string; actor: string }[];
}

export type SubscriptionStatus =
  | 'Trial'
  | 'Pending'
  | 'Active'
  | 'Past Due'
  | 'Grace Period'
  | 'Suspended'
  | 'Cancelled'
  | 'Expired';

export interface Subscription extends BaseEntity {
  organizationId: string;
  customerName: string;
  productId: string;
  productCode: string;
  productName: string;
  serviceType: ServiceType;
  planName: string;
  provider: string;
  billingCycle: BillingCycle;
  startDate: string;
  nextBillingDate: string;
  endDate: string;
  quantity: number;
  userSeats: number;
  renewalPrice: number;
  autoRenewalConsent: boolean;
  subStatus: SubscriptionStatus;
  configSummary: Record<string, string | number | boolean>;
  orderId?: string;
  history: { date: string; action: string; detail: string; amount?: number }[];
}

export type DigitalAssetType =
  | 'Domain'
  | 'Hosting'
  | 'Cloud'
  | 'SSL'
  | 'Website'
  | 'Email'
  | 'Software'
  | 'License'
  | 'Social Page'
  | 'Advertising Account'
  | 'Brand Asset'
  | 'Digital Contract'
  | 'Mobile Application'
  | 'Other';

export interface DigitalAsset extends BaseEntity {
  organizationId: string;
  name: string;
  assetType: DigitalAssetType;
  provider: string;
  source: 'nexo_one' | 'external';
  relatedUrl: string;
  responsiblePerson: string;
  purchaseDate: string;
  expiryDate: string;
  acquisitionCost: number;
  renewalCost: number;
  billingCycle: BillingCycle;
  notes: string;
  tags: string[];
  reminderDays: number[];
}

export type ProjectStage =
  | 'Discovery'
  | 'Requirement Analysis'
  | 'Proposal'
  | 'Contract'
  | 'Design'
  | 'Development'
  | 'Testing'
  | 'Customer Review'
  | 'Acceptance'
  | 'Deployment'
  | 'Handover'
  | 'Maintenance';

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
}

export interface ProjectApproval {
  id: string;
  version: string;
  title: string;
  status: 'pending' | 'approved' | 'revision_requested';
  reviewer?: string;
  reviewedAt?: string;
  note?: string;
}

export interface Project extends BaseEntity {
  organizationId: string;
  customerName: string;
  name: string;
  category: string;
  orderId?: string;
  projectManager: string;
  teamMembers: string[];
  stage: ProjectStage;
  progress: number;
  startDate: string;
  dueDate: string;
  budget: number;
  scopeOfWork: string;
  demoUrl?: string;
  milestones: ProjectMilestone[];
  approvals: ProjectApproval[];
  comments: { id: string; author: string; text: string; createdAt: string; internal?: boolean }[];
}

export interface ProjectTask extends BaseEntity {
  projectId: string;
  organizationId: string;
  title: string;
  assignee: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  dueDate: string;
  column: 'todo' | 'in_progress' | 'review' | 'done';
  hoursLogged: number;
}

export type ContentStatus =
  | 'Draft'
  | 'Internal Review'
  | 'Customer Review'
  | 'Revision'
  | 'Approved'
  | 'Scheduled'
  | 'Published'
  | 'Archived';

export interface MarketingCampaign extends BaseEntity {
  organizationId: string;
  name: string;
  channel: string;
  startDate: string;
  endDate: string;
  adBudget: number;
  mediaSpend: number;
  serviceFee: number;
  leads: number;
  clicks: number;
  impressions: number;
  conversions: number;
  revenue: number;
  objective: string;
}

export interface MarketingContent extends BaseEntity {
  organizationId: string;
  campaignId: string;
  channel: 'Facebook' | 'TikTok' | 'Instagram' | 'YouTube' | 'Zalo' | 'Blog';
  contentType: 'Post' | 'Carousel' | 'Short Video' | 'Article' | 'Ad Creative';
  title: string;
  caption: string;
  hashtags: string;
  publishingDate: string;
  assignedStaff: string;
  approvalStatus: ContentStatus;
  version: number;
  revisionHistory: { version: number; author: string; note: string; createdAt: string }[];
}

export type TicketPriority = 'Low' | 'Normal' | 'High' | 'Urgent' | 'Critical';
export type TicketStatus =
  | 'Open'
  | 'Assigned'
  | 'In Progress'
  | 'Waiting for Customer'
  | 'Waiting for Provider'
  | 'Resolved'
  | 'Closed'
  | 'Reopened';

export interface SupportTicket extends BaseEntity {
  organizationId: string;
  customerName: string;
  customerEmail: string;
  relatedService?: string;
  department: 'Technical' | 'Billing' | 'Sales' | 'Marketing' | 'Project';
  category: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  assignedAgent: string;
  slaHours: number;
  slaDeadline: string;
  ticketStatus: TicketStatus;
  rating?: number;
  ratingComment?: string;
  messages: {
    id: string;
    author: string;
    role: 'customer' | 'staff';
    body: string;
    isInternalNote: boolean;
    createdAt: string;
  }[];
}

export type QuotationStatus = 'draft' | 'sent' | 'approved' | 'rejected' | 'cancelled' | 'converted';

export interface Quotation extends BaseEntity {
  organizationId: string;
  customerName: string;
  customerEmail: string;
  title: string;
  items: {
    id: string;
    productId?: string;
    name: string;
    description: string;
    quantity: number;
    unitPrice: number;
    setupFee: number;
    billingCycle: BillingCycle;
    discount: number;
  }[];
  subtotal: number;
  discountTotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  validUntil: string;
  notes: string;
  terms: string;
  quoteStatus: QuotationStatus;
  salesOwner: string;
  leadId?: string;
  orderId?: string;
}

export type LeadStage =
  | 'New Lead'
  | 'Contacted'
  | 'Qualified'
  | 'Consultation'
  | 'Proposal'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export interface Lead extends BaseEntity {
  name: string;
  companyName: string;
  email: string;
  phone: string;
  source: string;
  interest: string;
  estimatedValue: number;
  stage: LeadStage;
  assignedTo: string;
  notes: string;
  convertedCustomerId?: string;
  referralPartnerId?: string;
}

export interface CustomerRecord extends BaseEntity {
  organizationId: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  segment: 'Personal' | 'Startup' | 'SME' | 'Enterprise';
  totalSpent: number;
  activeServicesCount: number;
  accountOwner: string;
}

export interface Employee extends BaseEntity {
  fullName: string;
  email: string;
  roleTitle: string;
  department: string;
  activeTasks: number;
  revenueAttributed: number;
}

export type PartnerType =
  | 'Affiliate'
  | 'Sales Collaborator'
  | 'Reseller'
  | 'Agency'
  | 'Freelancer'
  | 'Technology Partner'
  | 'Supplier'
  | 'White Label Partner';

export type PartnerLevel = 'Registered' | 'Silver' | 'Gold' | 'Platinum' | 'Strategic';

export interface Partner extends BaseEntity {
  name: string;
  email: string;
  partnerType: PartnerType;
  level: PartnerLevel;
  referralCode: string;
  commissionRate: number;
  totalReferrals: number;
  totalRevenue: number;
  availableBalance: number;
  pendingBalance: number;
  reservedBalance?: number;
  paidBalance: number;
  reversedBalance?: number;
}

export type CommissionStatus =
  | 'Pending'
  | 'Approved'
  | 'Available'
  | 'Paid'
  | 'Reversed'
  | 'Cancelled';

export interface Commission extends BaseEntity {
  partnerId: string;
  partnerName: string;
  orderId: string;
  orderCode: string;
  orderAmount: number;
  rate: number;
  commissionAmount: number;
  commissionType: 'first_purchase' | 'recurring' | 'fixed';
  commissionStatus: CommissionStatus;
  ruleKey: string; // Idempotency guard per order+partner+type
}

export interface PayoutRequest extends BaseEntity {
  partnerId: string;
  partnerName: string;
  amount: number;
  bankInfo: string;
  payoutStatus: 'pending' | 'approved' | 'paid' | 'rejected';
  note?: string;
}

export interface Coupon extends BaseEntity {
  name: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  validUntil: string;
}

export interface Promotion extends BaseEntity {
  title: string;
  description: string;
  couponCode: string;
  categoryTarget: string;
  startDate: string;
  endDate: string;
}

export interface BlogPost extends BaseEntity {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  author: string;
  readTime: string;
  publishedAt: string;
}

export interface KnowledgeArticle extends BaseEntity {
  slug: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  views: number;
}

export interface FaqItem extends BaseEntity {
  category: string;
  question: string;
  answer: string;
}

export interface PortfolioItem extends BaseEntity {
  slug: string;
  title: string;
  client: string;
  industry: string;
  industryGroup?: string;
  tagline?: string;
  liveUrl?: string;
  thumbnailUrl?: string;
  servicesUsed: string[];
  challenge: string;
  solution: string;
  outcome: string;
  year: string;
  isVerifiedDemo: boolean;
}

export interface DownloadEntitlement extends BaseEntity {
  organizationId: string;
  orderId: string;
  productId: string;
  productName: string;
  fileName: string;
  fileFormat: string;
  fileSize: string;
  licenseKey: string;
  version: string;
  downloadsUsed: number;
  downloadLimit: number;
}

export interface NotificationItem extends BaseEntity {
  organizationId?: string;
  targetRole?: RoleKey | 'all';
  channel: 'in_app' | 'email_simulated' | 'zalo_simulated' | 'sms_simulated';
  event: string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string;
}

export interface AuditLog extends BaseEntity {
  actor: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  detail: string;
}

export interface IntegrationItem extends BaseEntity {
  group:
    | 'AUTHENTICATION'
    | 'PAYMENT'
    | 'MESSAGING'
    | 'BUSINESS'
    | 'AUTOMATION'
    | 'AI'
    | 'INFRASTRUCTURE'
    | 'ANALYTICS';
  name: string;
  description: string;
  connectionStatus: 'Chưa cấu hình' | 'Sẵn sàng Adapter (Demo)' | 'Cần API Key';
  requiredConfig: string[];
  docsNote: string;
  enabled: boolean;
  lastSync: string | null;
}

export interface HomepageSectionConfig {
  id: string;
  key: string;
  label: string;
  enabled: boolean;
  order: number;
  title?: string;
  subtitle?: string;
  primaryCtaLabel?: string;
  primaryCtaLink?: string;
  secondaryCtaLabel?: string;
  secondaryCtaLink?: string;
}

export interface CmsSettings {
  brandName: string;
  tagline: string;
  hotline: string;
  supportEmail: string;
  salesEmail: string;
  address: string;
  announcementEnabled: boolean;
  announcementText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroTertiaryCta: string;
  sections: HomepageSectionConfig[];
  maintenanceMode: boolean;
  isDraftDirty: boolean;
  publishedAt: string;
}

export interface TaxSettings {
  defaultVatRate: number;
  enabled: boolean;
  label: string;
}

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateFromVnd: number; // 1 VND = rateFromVnd target currency
  effectiveDate: string;
  note: string;
}

export interface SavedSolutionConfig extends BaseEntity {
  organizationId?: string;
  name: string;
  industry: string;
  scale: string;
  goals: string[];
  selectedProductIds: string[];
  billingCycle: BillingCycle;
  estimatedSetup: number;
  estimatedRecurring: number;
}

export interface FeatureFlag {
  key: string;
  label: string;
  enabled: boolean;
  description: string;
}

export interface NexoDatabase {
  schemaVersion: number;
  seededAt: string;
  organizations: Organization[];
  users: UserProfile[];
  categories: Category[];
  products: Product[];
  businessPackages: BusinessPackage[];
  ecosystemProducts: EcosystemProduct[];
  industries: IndustrySolution[];
  customers: CustomerRecord[];
  employees: Employee[];
  partners: Partner[];
  leads: Lead[];
  quotations: Quotation[];
  orders: Order[];
  subscriptions: Subscription[];
  assets: DigitalAsset[];
  projects: Project[];
  tasks: ProjectTask[];
  tickets: SupportTicket[];
  campaigns: MarketingCampaign[];
  contents: MarketingContent[];
  commissions: Commission[];
  payoutRequests: PayoutRequest[];
  coupons: Coupon[];
  promotions: Promotion[];
  blogPosts: BlogPost[];
  knowledgeArticles: KnowledgeArticle[];
  faqs: FaqItem[];
  portfolioItems: PortfolioItem[];
  downloads: DownloadEntitlement[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  integrations: IntegrationItem[];
  savedSolutions: SavedSolutionConfig[];
  cms: CmsSettings;
  cmsDraft: CmsSettings | null;
  taxSettings: TaxSettings;
  currencies: CurrencyConfig[];
  featureFlags: FeatureFlag[];
  wishlistIds: string[];
  compareIds: string[];
  recentlyViewedIds: string[];
  searchHistory: string[];
  activePartnerReferralCode: string | null;
  v11: import('./v11').V11DatabaseExtension;
  v12: import('./v12').V12DatabaseExtension;
}

export * from './v11';
export * from './v12';
