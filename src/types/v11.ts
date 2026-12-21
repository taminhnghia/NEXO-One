import type { BaseEntity, CurrencyCode } from './index';

// ============================================================================
// NEXO ONE V1.1 — BUSINESS OPERATIONS & PARTNER NETWORK TYPES
// ============================================================================

export type PartnerTypeCode =
  | 'PT01' // Affiliate
  | 'PT02' // Referral Collaborator
  | 'PT03' // Sales Collaborator
  | 'PT04' // Sales Consultant
  | 'PT05' // Reseller
  | 'PT06' // Agency
  | 'PT07' // Freelancer
  | 'PT08' // Solution Partner
  | 'PT09' // Technology Partner
  | 'PT10' // Service Provider
  | 'PT11' // Supplier
  | 'PT12' // White Label Partner
  | 'PT13' // Strategic Partner
  | 'PT14' // Regional Partner
  | 'PT15'; // Training Partner

export type PartnerEntityType =
  | 'Individual'
  | 'Household Business'
  | 'Company'
  | 'Organization'
  | 'Agency'
  | 'Independent Professional';

export type PartnerLevelV11 =
  | 'Registered'
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'Strategic';

export type PartnerVisibility = 'public' | 'private' | 'internal_delivery';

export type PartnerApplicationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Additional Information Required'
  | 'Interview'
  | 'Approved'
  | 'Rejected'
  | 'Suspended'
  | 'Terminated';

export type SalesModelType = 'referral_nexo_closes' | 'direct_sales';

export type ExtendedQuotationStatus =
  | 'draft'
  | 'internal_review'
  | 'sent'
  | 'viewed'
  | 'revision_requested'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'converted'
  | 'cancelled';

export interface QuotationVersionSnapshot {
  version: number;
  createdAt: string;
  actor: string;
  note: string;
  subtotal: number;
  discountTotal: number;
  taxAmount: number;
  totalAmount: number;
  estimatedCost?: number;
  commissionRuleRef?: string;
}

export interface ProfessionalSkill {
  id: string;
  code: string;
  name: string;
  group: string;
  description: string;
}

export interface PartnerProfile extends BaseEntity {
  slug: string;
  displayName: string;
  legalName: string;
  entityType: PartnerEntityType;
  partnerTypes: PartnerTypeCode[];
  representative: string;
  email: string;
  phone: string;
  country: string;
  province: string;
  district: string;
  serviceArea: string;
  languages: string[];
  website?: string;
  intro: string;
  experienceYears: number;
  skills: string[];
  industries: string[];
  serviceCategories: string[];
  salesCategories: string[];
  portfolioItems: { title: string; summary: string; year: string }[];
  certifications: { name: string; issuer: string; verifiedDemo: boolean }[];
  availability: 'available' | 'busy' | 'unavailable';
  workMode: 'remote' | 'onsite' | 'hybrid';
  capacityPerMonth: number;
  currentWorkload: number;
  hourlyRate: number;
  dailyRate: number;
  projectRateFrom: number;
  deliveryTimeDays: number;
  accountManager: string;
  level: PartnerLevelV11;
  approvalStatus: 'pending' | 'approved' | 'suspended';
  verificationStatus: 'unverified' | 'demo_verified' | 'verified';
  visibility: PartnerVisibility;
  rating: number;
  onTimeRate: number;
  revisionRate: number;
  completedProjects: number;
  referralCode: string;
  commissionRate: number;
  joinDate: string;
  expiryDate?: string;
  // Financial internal ledger summary (never exposed in public directory)
  pendingBalance: number;
  availableBalance: number;
  reservedBalance: number;
  paidBalance: number;
  reversedBalance: number;
  adjustmentBalance: number;
  internalNotes?: string;
  linkedUserId?: string;
  linkedPartnerId?: string; // Maps to legacy V1.0 Partner.id when applicable
  brandColor?: string;
}

export interface PartnerApplication extends BaseEntity {
  applicantName: string;
  legalName: string;
  entityType: PartnerEntityType;
  email: string;
  phone: string;
  province: string;
  requestedTypes: PartnerTypeCode[];
  approvedTypes: PartnerTypeCode[];
  industries: string[];
  salesCategories: string[];
  serviceCategories: string[];
  skills: string[];
  portfolioSummary: string;
  experienceYears: number;
  acceptedTerms: boolean;
  applicationStatus: PartnerApplicationStatus;
  reviewerName?: string;
  assignedLevel?: PartnerLevelV11;
  assignedCommissionRate?: number;
  internalNote?: string;
  createdPartnerId?: string;
}

export interface PartnerStore extends BaseEntity {
  partnerId: string;
  slug: string;
  title: string;
  tagline: string;
  about: string;
  brandColor: string;
  contactEmail: string;
  contactPhone: string;
  featuredProductIds: string[];
  allowedCategoryIds: string[];
  published: boolean;
  visits: number;
  leadsCount: number;
  ordersCount: number;
  revenue: number;
}

export type AttributionRule =
  | 'first_click'
  | 'last_eligible_click'
  | 'registered_lead'
  | 'manual'
  | 'approved_deal_registration';

export interface ReferralLink extends BaseEntity {
  partnerId: string;
  partnerName: string;
  referralCode: string;
  campaignName: string;
  targetPath: string;
  attributionRule: AttributionRule;
  attributionWindowDays: number;
  clicks: number;
  uniqueClicks: number;
  leadsCount: number;
  ordersCount: number;
  paidOrdersCount: number;
  revenue: number;
  commissionTotal: number;
  refundsTotal: number;
}

export interface PartnerLeadRegistration extends BaseEntity {
  partnerId: string;
  partnerName: string;
  salesModel: SalesModelType;
  customerType: 'personal' | 'business';
  customerName: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  taxId?: string;
  website?: string;
  interestedServices: string[];
  estimatedBudget: number;
  expectedCloseDate: string;
  customerConsent: boolean;
  protectionDays: number;
  protectionUntil: string;
  registrationStatus: 'pending' | 'approved' | 'rejected' | 'duplicate_flagged' | 'disputed' | 'won';
  notes: string;
  assignedSales?: string;
}

export interface LeadDispute extends BaseEntity {
  leadRegistrationId: string;
  leadCode: string;
  challengerPartnerId: string;
  challengerPartnerName: string;
  reason: string;
  evidenceNote: string;
  disputeStatus: 'open' | 'under_review' | 'resolved_original' | 'resolved_challenger' | 'rejected';
  resolutionNote?: string;
  resolvedBy?: string;
}

export type CommissionBaseType = 'net_revenue' | 'gross_profit' | 'fixed';

export interface CommissionRule extends BaseEntity {
  name: string;
  categoryKey: string;
  serviceType?: string;
  partnerType?: PartnerTypeCode;
  minPartnerLevel?: PartnerLevelV11;
  baseType: CommissionBaseType;
  newRate: number; // % or fixed VND
  renewalRate: number; // % or fixed VND
  maxAmount?: number;
  minGrossMarginPercent: number;
  holdingDays: number;
  effectiveFrom: string;
  effectiveTo?: string;
  active: boolean;
  note?: string;
}

export type LedgerEntryType =
  | 'commission_pending'
  | 'commission_approved'
  | 'commission_reversed'
  | 'service_income_pending'
  | 'service_income_approved'
  | 'payout_reserved'
  | 'payout_released'
  | 'payout_paid'
  | 'adjustment'
  | 'clawback';

export interface PartnerLedgerEntry {
  id: string;
  transactionCode: string;
  partnerId: string;
  sourceType: 'order' | 'commission' | 'work_order' | 'payout' | 'refund' | 'adjustment';
  sourceId: string;
  orderId?: string;
  commissionId?: string;
  workOrderId?: string;
  entryType: LedgerEntryType;
  amount: number; // integer VND (positive credit or negative debit)
  currency: CurrencyCode;
  reference: string;
  idempotencyKey: string;
  createdAt: string;
  createdBy: string;
}

export interface PaymentMilestoneItem {
  id: string;
  orderId: string;
  label: string;
  percentage: number;
  dueDate: string;
  expectedAmount: number;
  receivedAmount: number;
  outstandingAmount: number;
  paymentMethod: string;
  paymentStatus: 'unpaid' | 'partial' | 'paid' | 'refunded' | 'cancelled';
  transactionRef?: string;
  paidAt?: string;
}

export interface RenewalOrder extends BaseEntity {
  subscriptionId: string;
  organizationId: string;
  productName: string;
  cycleMonths: number;
  cycleLabel: string;
  basePrice: number;
  supplierCost: number;
  discountAmount: number;
  couponCode?: string;
  taxAmount: number;
  totalAmount: number;
  grossProfit: number;
  renewalCommission: number;
  renewalOfficer: string;
  customerExpiryBefore: string;
  customerExpiryAfter: string;
  supplierExpiryDate: string;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'cancelled';
  idempotencyKey: string;
}

export interface ServiceJob extends BaseEntity {
  projectId?: string;
  organizationId?: string;
  serviceCategory: string;
  title: string;
  description: string;
  requiredSkills: string[];
  deliverablesSummary: string;
  budgetMin: number;
  budgetMax: number;
  deadline: string;
  workMode: 'remote' | 'onsite' | 'hybrid';
  location: string;
  revisionLimit: number;
  allocationMode: 'direct' | 'invite' | 'job_board' | 'rfq' | 'matching';
  assignedPm: string;
  jobStatus: 'open' | 'invited' | 'in_review' | 'assigned' | 'closed' | 'cancelled';
  invitedPartnerIds: string[];
  selectedPartnerId?: string;
}

export interface JobProposal extends BaseEntity {
  jobId: string;
  jobTitle: string;
  partnerId: string;
  partnerName: string;
  proposedPrice: number;
  proposedDays: number;
  coverNote: string;
  proposalStatus: 'submitted' | 'shortlisted' | 'accepted' | 'rejected';
}

export type WorkOrderStatus =
  | 'Draft'
  | 'Offered'
  | 'Accepted'
  | 'In Progress'
  | 'Submitted'
  | 'Internal Review'
  | 'Revision'
  | 'Approved'
  | 'Completed'
  | 'Payment Eligible'
  | 'Settled';

export interface WorkOrderDeliverable {
  id: string;
  workOrderId: string;
  version: number;
  title: string;
  previewUrl: string;
  note: string;
  submittedAt: string;
  internalStatus: 'pending' | 'approved' | 'revision_requested';
  customerStatus: 'pending' | 'approved' | 'revision_requested';
  feedback?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface WorkOrder extends BaseEntity {
  projectId: string;
  projectTitle: string;
  organizationId: string;
  jobId?: string;
  partnerId: string;
  partnerName: string;
  title: string;
  scope: string;
  paymentType: 'fixed' | 'hourly' | 'daily' | 'per_deliverable' | 'milestone' | 'retainer';
  estimatedCost: number;
  agreedCost: number;
  startDate: string;
  deadline: string;
  acceptanceCriteria: string;
  workOrderStatus: WorkOrderStatus;
  deliverables: WorkOrderDeliverable[];
  settlementLedgerKey?: string;
  disputeNote?: string;
}

export interface Supplier extends BaseEntity {
  name: string;
  supplierType: 'infrastructure' | 'domain_registrar' | 'software_license' | 'agency' | 'cloud' | 'other';
  contactName: string;
  email: string;
  phone: string;
  categories: string[];
  currency: CurrencyCode;
  discountPercent: number;
  paymentTerms: string;
  sla: string;
  renewalPolicy: string;
  apiStatus: 'disconnected_demo' | 'planned';
  rating: number;
  isDefault: boolean;
  isBackup: boolean;
  region: string;
}

export interface PurchaseOrder extends BaseEntity {
  supplierId: string;
  supplierName: string;
  orderId?: string;
  projectId?: string;
  itemDescription: string;
  costType:
    | 'direct_supplier'
    | 'license'
    | 'infrastructure'
    | 'implementation'
    | 'partner_delivery'
    | 'internal_labor'
    | 'transaction_fee'
    | 'other';
  expectedCost: number;
  actualCost: number;
  dueDate: string;
  poStatus: 'draft' | 'ordered' | 'received' | 'invoiced' | 'paid' | 'cancelled';
}

export interface ProjectCostItem {
  id: string;
  projectId: string;
  category:
    | 'Hosting & Domain'
    | 'UI/UX Design'
    | 'Development'
    | 'Content & Media'
    | 'Sales Commission'
    | 'Transaction Fee'
    | 'Direct Other';
  description: string;
  estimatedCost: number;
  actualCost: number;
  sourceRef?: string;
}

export interface AgencyTeamMember {
  id: string;
  partnerId: string;
  fullName: string;
  email: string;
  agencyRole: 'Owner' | 'Agency Admin' | 'Sales' | 'Project Manager' | 'Designer' | 'Developer' | 'Content Creator' | 'Finance' | 'Member';
  activeTasks: number;
  capacityPercent: number;
}

export interface PartnerCourse extends BaseEntity {
  title: string;
  category: string;
  durationMinutes: number;
  lessonsCount: number;
  requiredForSales?: boolean;
  requiredForDelivery?: boolean;
  summary: string;
  quizQuestion: string;
  quizOptions: string[];
  correctOptionIndex: number;
}

export interface PartnerEnrollment {
  partnerId: string;
  courseId: string;
  progress: number;
  score?: number;
  completed: boolean;
  completedAt?: string;
  demoCertificateCode?: string;
}

export interface SalesMaterial extends BaseEntity {
  title: string;
  materialType:
    | 'Catalogue'
    | 'Price List'
    | 'Comparison'
    | 'Presentation'
    | 'Brochure'
    | 'Proposal Template'
    | 'Email Template'
    | 'Zalo Template'
    | 'Facebook Content'
    | 'Sales Script'
    | 'FAQ'
    | 'Case Study';
  productCategory: string;
  version: string;
  language: 'vi' | 'en' | 'zh' | 'ja';
  validUntil: string;
  accessLevel: 'all_partners' | 'sales_partners' | 'resellers' | 'internal';
  sampleContent: string;
}

export interface MatchingWeights {
  skill: number;
  experience: number;
  rating: number;
  availability: number;
  budget: number;
  onTime: number;
  locationLanguage: number;
}

export type QuickRegistrationStatus = 'pending_profile' | 'converted_customer' | 'cancelled';

export interface QuickServiceRegistration extends BaseEntity {
  productId: string;
  productCode: string;
  productName: string;
  serviceType: string;
  planId?: string;
  planName?: string;
  billingCycle: 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';
  quantity: number;
  selectedConfig: Record<string, string | number | boolean>;
  unitPrice: number;
  setupFee: number;
  renewalPrice: number;
  requiresQuote: boolean;
  referralCode?: string;
  leadId?: string;
  regStatus: QuickRegistrationStatus;
  expiresAt: string;
  // Stage 2: Customer profile filled after 1-tap reservation
  customerType?: 'personal' | 'business';
  fullName?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  taxCode?: string;
  address?: string;
  companySize?: 'individual' | 'startup' | 'sme' | 'enterprise';
  notes?: string;
  // Linked records created when converted to a full customer
  customerId?: string;
  organizationId?: string;
  orderId?: string;
  quotationId?: string;
  completedAt?: string;
}

export interface V11DatabaseExtension {
  partnerProfiles: PartnerProfile[];
  partnerApplications: PartnerApplication[];
  partnerStores: PartnerStore[];
  professionalSkills: ProfessionalSkill[];
  referralLinks: ReferralLink[];
  partnerLeadRegistrations: PartnerLeadRegistration[];
  leadDisputes: LeadDispute[];
  commissionRules: CommissionRule[];
  partnerLedger: PartnerLedgerEntry[];
  paymentSchedules: PaymentMilestoneItem[];
  renewalOrders: RenewalOrder[];
  serviceJobs: ServiceJob[];
  jobProposals: JobProposal[];
  workOrders: WorkOrder[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  projectCosts: ProjectCostItem[];
  agencyTeamMembers: AgencyTeamMember[];
  partnerCourses: PartnerCourse[];
  partnerEnrollments: PartnerEnrollment[];
  salesMaterials: SalesMaterial[];
  matchingWeights: MatchingWeights;
  processedPaymentEvents: string[];
  activePartnerProfileId: string;
  migrationLog: { fromVersion: number; toVersion: number; migratedAt: string; backupKey?: string }[];
  quickRegistrations?: QuickServiceRegistration[];
}
