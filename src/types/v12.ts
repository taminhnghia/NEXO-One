import type { BaseEntity, BillingCycle, CurrencyCode, ServiceType } from './index';

export type ServiceDetailTemplateKey =
  | 'DomainDetailTemplate'
  | 'HostingDetailTemplate'
  | 'CloudServerDetailTemplate'
  | 'EmailDetailTemplate'
  | 'WebsiteDetailTemplate'
  | 'SoftwareDetailTemplate'
  | 'ERPDetailTemplate'
  | 'MarketingDetailTemplate'
  | 'BrandingDetailTemplate'
  | 'AIServiceDetailTemplate'
  | 'ManagedITDetailTemplate'
  | 'DigitalDownloadTemplate'
  | 'FreelancerServiceTemplate'
  | 'ConsultingDetailTemplate';

export type ProductOwnershipType =
  | 'NEXO_OWNED'
  | 'RESELLER_PRODUCT'
  | 'PARTNER_SERVICE'
  | 'PARTNER_DIGITAL_PRODUCT'
  | 'MANAGED_SOLUTION';

export type SellerType =
  | 'Freelancer'
  | 'Agency'
  | 'Service Provider'
  | 'Technology Partner'
  | 'Digital Creator'
  | 'Software Vendor'
  | 'Training Partner';

export type ListingStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Revision Requested'
  | 'Approved'
  | 'Published'
  | 'Paused'
  | 'Suspended'
  | 'Archived';

export type MarketplaceOrderStatus =
  | 'Pending Payment'
  | 'Awaiting Requirements'
  | 'Waiting Seller Acceptance'
  | 'In Progress'
  | 'Delivered'
  | 'Revision Requested'
  | 'Accepted'
  | 'Completed'
  | 'Disputed'
  | 'Cancelled'
  | 'Refunded';

export type HonestDomainStatus =
  | 'registered'
  | 'dns_detected'
  | 'no_rdap_record'
  | 'available_confirmed'
  | 'reserved'
  | 'premium'
  | 'restricted'
  | 'unknown'
  | 'unsupported'
  | 'temporary_error';

export type RenewalAttributionPolicy =
  | 'original_partner'
  | 'current_account_manager'
  | 'shared_commission'
  | 'no_renewal_commission'
  | 'time_limited_commission'
  | 'contract_specific_commission';

export interface DomainExtensionMaster extends BaseEntity {
  tldCode: string;
  extension: string; // e.g. ".com"
  registry: string;
  registrar: string;
  country: string;
  category: 'Quốc tế' | 'Việt Nam' | 'Công nghệ & AI' | 'Thương mại' | 'Chuyên ngành';
  registrationPrice: number;
  renewalPrice: number;
  transferPrice: number;
  restorePrice: number;
  registrationCost: number;
  renewalCost: number;
  transferCost: number;
  minYears: number;
  maxYears: number;
  firstYearPromoNote?: string;
  premiumSupport: boolean;
  taxRate: number;
  commissionRuleId?: string;
  eligibilityRequirements: string;
  lookupProviderType: 'rdap_authoritative' | 'dns_plus_official_link' | 'unsupported';
  officialVerifyUrl?: string;
  currency: CurrencyCode;
  effectiveDate: string;
  productIdMapping?: string;
}

export interface HostingPlanV12 extends BaseEntity {
  tier: 'personal' | 'business' | 'wordpress' | 'ecommerce' | 'cloud' | 'reseller';
  name: string;
  diskGb: number;
  websiteLimit: string;
  bandwidth: string;
  cpu: string;
  ramGb: number;
  emailAccounts: string;
  databases: string;
  sslIncluded: boolean;
  backupPolicy: string;
  dataCenter: string;
  supportLevel: string;
  migrationIncluded: boolean;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  renewalMonthlyPrice: number;
  setupFee: number;
  costPriceMonthly: number;
  recommended?: boolean;
  note: string;
}

export interface CloudConfigPreset extends BaseEntity {
  tier: 'vps' | 'server' | 'dedicated' | 'storage' | 'backup';
  name: string;
  region: string;
  dataCenter: string;
  vCpu: number;
  ramGb: number;
  storageGb: number;
  storageType: 'NVMe SSD' | 'SSD' | 'Object Storage';
  osOptions: string[];
  bandwidthTb: number;
  publicIpv4: number;
  backupIncluded: boolean;
  snapshotIncluded: number;
  managedSupport: boolean;
  monthlyPrice: number;
  setupFee: number;
  renewalPrice: number;
  costPriceMonthly: number;
}

export interface EmailPlanV12 extends BaseEntity {
  provider: 'Business Email' | 'Google Workspace' | 'Microsoft 365' | 'VinaOffice';
  name: string;
  storagePerUserGb: number;
  domainsLimit: string;
  licenseType: string;
  pricePerUserMonthly: number;
  annualPricePerUserMonthly: number;
  renewalPricePerUserMonthly: number;
  costPerUserMonthly: number;
  migrationFee: number;
  features: string[];
  verifiedSpecNote: string;
}

export interface WebsiteModuleV12 {
  id: string;
  code: string;
  name: string;
  category: 'Bán hàng' | 'Tương tác' | 'Quản trị' | 'Tích hợp' | 'Tăng trưởng';
  description: string;
  oneTimePrice: number;
  monthlyPrice: number;
  daysAdded: number;
}

export interface WebsiteTemplateV12 extends BaseEntity {
  slug: string;
  templateCode: string;
  name: string;
  industryCode: string; // WEB01..WEB30
  industryName: string;
  accentColor: string;
  secondaryColor: string;
  layoutStyle: 'editorial' | 'grid_commerce' | 'split_hero' | 'minimal_studio' | 'booking_bar' | 'saas_dashboard';
  fontFamily: 'Inter' | 'Serif Editorial' | 'Mono Tech' | 'Geometric Sans';
  tagline: string;
  sampleHeroTitle: string;
  sampleHeroSubtitle: string;
  sampleNavItems: string[];
  sampleHighlights: string[];
  pageList: string[];
  includedFeatures: string[];
  optionalModuleIds: string[];
  technology: string;
  deliveryDays: number;
  licensePrice: number;
  implementationPrice: number;
  subscriptionMonthlyPrice: number;
  maintenanceMonthlyFee: number;
  author: string;
  version: string;
  livePreviewReady: boolean;
  isFeaturedDeep?: boolean;
  updateHistory: { version: string; date: string; note: string }[];
}

export interface MarketingPackageV12 extends BaseEntity {
  name: string;
  category: 'social-media' | 'seo' | 'advertising' | 'content' | 'video' | 'outsourcing';
  targetAudience: string;
  channels: string[];
  postsPerMonth: number;
  designsPerMonth: number;
  videosPerMonth: number;
  strategyFee: number;
  contentProductionFee: number;
  designFee: number;
  videoProductionFee: number;
  managementFee: number;
  recommendedAdBudget: number;
  thirdPartyCostEstimate: number;
  taxRate: number;
  deliverables: string[];
  durationMonths: number;
}

export interface CreativeServiceV12 extends BaseEntity {
  name: string;
  category: string;
  conceptsCount: number;
  revisionsCount: number;
  deliverableFormats: string[];
  sourceFilesIncluded: boolean;
  printReady: boolean;
  deliveryDays: number;
  usageRights: string;
  rushDeliveryFee: number;
  basePrice: number;
  costPrice: number;
  summary: string;
}

export interface AiServiceV12 extends BaseEntity {
  name: string;
  category: string;
  useCase: string;
  setupFee: number;
  implementationFee: number;
  monthlyMaintenance: number;
  estimatedUsageCostMonthly: number;
  thirdPartyApiCostNote: string;
  trainingFeeOptional: number;
  channels: string[];
  humanHandoff: boolean;
  demoReady: boolean;
  summary: string;
}

export interface MarketplacePackageTier {
  tier: 'Basic' | 'Standard' | 'Premium';
  title: string;
  price: number;
  deliveryDays: number;
  revisions: number;
  deliverables: string[];
  sourceFiles?: boolean;
}

export interface MarketplaceListing extends BaseEntity {
  slug: string;
  title: string;
  sellerId: string;
  sellerName: string;
  sellerType: SellerType;
  ownershipType: ProductOwnershipType;
  category: string;
  serviceType: ServiceType;
  shortDescription: string;
  description: string;
  serviceArea: string;
  skills: string[];
  platformFeePct: number;
  capacityPerMonth: number;
  packages: MarketplacePackageTier[];
  addons: { id: string; name: string; price: number; deliveryDaysDelta: number }[];
  buyerRequirements: string[];
  faqs: { q: string; a: string }[];
  portfolioLinks: string[];
  rating: number;
  reviewsCount: number;
  completedOrders: number;
  listingStatus: ListingStatus;
  reviewNote?: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface MarketplaceOrder extends BaseEntity {
  parentOrderId?: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  sellerName: string;
  buyerOrgId: string;
  buyerName: string;
  buyerEmail: string;
  packageTier: 'Basic' | 'Standard' | 'Premium';
  selectedAddonNames: string[];
  brief: string;
  gmvAmount: number; // Total paid for service (excluding tax)
  platformFeePct: number;
  platformFeeAmount: number;
  sellerPayableAmount: number; // GMV - platformFee
  affiliatePartnerId?: string;
  affiliateCommissionAmount: number;
  affiliateSource: 'from_platform_fee' | 'separate_budget' | 'none';
  netPlatformContribution: number; // platformFee - (affiliate if from platform fee)
  orderStatus: MarketplaceOrderStatus;
  deliveryUrl?: string;
  revisionCount: number;
  disputeId?: string;
  settlementId?: string;
  timeline: { time: string; label: string; actor: string }[];
}

export interface CustomOffer extends BaseEntity {
  buyerOrgId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  title: string;
  scope: string;
  amount: number;
  deliveryDays: number;
  offerStatus: 'sent' | 'accepted' | 'declined' | 'expired';
}

export interface ReviewRequest extends BaseEntity {
  marketplaceOrderId: string;
  listingId: string;
  sellerId: string;
  buyerOrgId: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  reviewStatus: 'pending' | 'published' | 'flagged';
}

export interface SellerSettlement extends BaseEntity {
  sellerId: string;
  sellerName: string;
  marketplaceOrderId: string;
  gmvAmount: number;
  platformFeeAmount: number;
  netPayableAmount: number;
  settlementStatus: 'eligible' | 'scheduled' | 'paid' | 'on_hold' | 'reversed';
  paidAt?: string;
  reference: string;
}

export interface DisputeCase extends BaseEntity {
  marketplaceOrderId?: string;
  workOrderId?: string;
  buyerOrgId: string;
  sellerId: string;
  sellerName: string;
  reason: string;
  amountInDispute: number;
  disputeStatus: 'open' | 'investigating' | 'resolved_refund' | 'resolved_release' | 'closed';
  resolutionNote?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface PartnerWebsiteTheme {
  id: string;
  code: string;
  name: string;
  description: string;
  layoutKey: 'consultant' | 'reseller' | 'agency' | 'freelancer' | 'regional' | 'solutions';
  defaultPrimaryColor: string;
  defaultAccentColor: string;
  recommendedFor: string;
}

export interface CustomerOwnershipHistoryItem {
  at: string;
  fromPartnerId?: string;
  toPartnerId: string;
  field: 'account_manager' | 'service_partner' | 'renewal_partner' | 'csm';
  reason: string;
  approvedBy: string;
  effectiveDate: string;
}

export interface CustomerOwnershipRecord extends BaseEntity {
  organizationId: string;
  subscriptionId?: string;
  originalReferralPartnerId?: string;
  originalSalesPartnerId?: string;
  currentAccountManagerId?: string;
  currentServicePartnerId?: string;
  renewalPartnerId?: string;
  customerSuccessManagerId?: string;
  renewalPolicy: RenewalAttributionPolicy;
  contractCommissionRatePct?: number;
  commissionExpiresAt?: string;
  sharedSplitPct?: { original: number; current: number };
  history: CustomerOwnershipHistoryItem[];
}

export interface ParentOrderGroup {
  parentOrderId: string;
  parentOrderCode: string;
  childOrderIds: string[];
  sellerIds: string[];
  createdAt: string;
  totalAmount: number;
}

export interface V12DatabaseExtension {
  domainExtensions: DomainExtensionMaster[];
  hostingPlans: HostingPlanV12[];
  cloudPresets: CloudConfigPreset[];
  emailPlans: EmailPlanV12[];
  websiteModules: WebsiteModuleV12[];
  websiteTemplates: WebsiteTemplateV12[];
  marketingPackages: MarketingPackageV12[];
  creativeServices: CreativeServiceV12[];
  aiServices: AiServiceV12[];
  marketplaceListings: MarketplaceListing[];
  marketplaceOrders: MarketplaceOrder[];
  customOffers: CustomOffer[];
  reviewRequests: ReviewRequest[];
  sellerSettlements: SellerSettlement[];
  disputeCases: DisputeCase[];
  partnerWebsiteThemes: PartnerWebsiteTheme[];
  customerOwnerships: CustomerOwnershipRecord[];
  parentOrderGroups: ParentOrderGroup[];
  domainSearchHistory: { query: string; timestamp: string }[];
  favoriteDomains: string[];
  savedExpertIds: string[];
  productTemplateAssignments: Record<string, ServiceDetailTemplateKey>;
}
