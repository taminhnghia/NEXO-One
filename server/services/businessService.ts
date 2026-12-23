import { FieldValue, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { getServerBusinessMode, getServerIntegrationBooleans } from '../envConfig.js';
import type { AuthenticatedActor } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';
import { nextCodeInTransaction, requireAdminDb, serializeDocData } from '../lib/firestore.js';
import { executeIdempotentTransaction } from '../lib/idempotency.js';
import { hasPermission } from '../lib/permissions.js';
import {
  assertActiveAuthenticatedActor,
  assertResourceAccess,
  hasOrgPermission,
  isGlobalAdminActor,
  resolveScopedOrganizationId,
} from '../lib/authorization.js';
import { createOrderReceiptToken, hasDurableReceiptSecret, verifyOrderReceiptToken } from '../lib/orderReceiptToken.js';
import { enqueueAutomationEventInTx } from './opsService.js';
import { calculateAuthoritativeOrderPricing, type PricingResolutionParams } from './pricingService.js';
import {
  assertFulfillmentStatusTransition,
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
  assertQuoteStatusTransition,
  type ServerFulfillmentStatus,
  type ServerOrderStatus,
  type ServerPaymentStatus,
  type ServerQuoteStatus,
} from './orderStateMachine.js';

function appendAuditInTx(
  db: Firestore,
  tx: Transaction,
  params: { actorUid: string; action: string; entityType: string; entityId: string; detail: string }
) {
  const ref = db.collection('auditLogs').doc();
  tx.set(ref, {
    actorUid: params.actorUid || 'anonymous',
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    detail: params.detail.slice(0, 1000),
    createdAt: FieldValue.serverTimestamp(),
  });
}

function appendNotificationInTx(
  db: Firestore,
  tx: Transaction,
  params: { recipientScope: string; title: string; message: string; entityType: string; entityId: string }
) {
  const ref = db.collection('notifications').doc();
  tx.set(ref, {
    recipientScope: params.recipientScope,
    title: params.title,
    message: params.message,
    entityType: params.entityType,
    entityId: params.entityId,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });
}

// =========================
// 1. CONTACT & LEADS
// =========================

export async function createContactLeadRecord(params: {
  actor: AuthenticatedActor;
  idempotencyKey?: string;
  input: {
    fullName: string;
    email: string;
    phone: string;
    company?: string;
    subject: string;
    message: string;
  };
  source?: string;
}) {
  const db = requireAdminDb();
  const { actor, idempotencyKey, input, source = 'Contact Form' } = params;

  const result = await executeIdempotentTransaction(db, {
    scope: 'contact_lead',
    key: idempotencyKey,
    payload: { email: input.email.toLowerCase(), subject: input.subject, message: input.message, phone: input.phone },
    actorUid: actor.uid,
    run: async (tx) => {
      const code = await nextCodeInTransaction(db, tx, 'LEAD');
      const leadRef = db.collection('leads').doc();
      const nowIso = new Date().toISOString();

      tx.set(leadRef, {
        code,
        fullName: input.fullName,
        companyName: input.company || 'Khách hàng cá nhân',
        email: input.email.toLowerCase(),
        phone: input.phone,
        subject: input.subject,
        message: input.message,
        source,
        status: 'new',
        ownerUid: null,
        submittedByUid: actor.isAuthenticated ? actor.uid : null,
        estimatedValue: 0,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      appendNotificationInTx(db, tx, {
        recipientScope: 'role:sales_manager',
        title: `Yêu cầu tư vấn mới ${code}`,
        message: `${input.fullName} (${input.email}) — ${input.subject}`,
        entityType: 'lead',
        entityId: leadRef.id,
      });

      enqueueAutomationEventInTx(db, tx, {
        eventType: 'lead.created',
        entityType: 'lead',
        entityId: leadRef.id,
        organizationId: actor.organizationId || null,
        actorUid: actor.uid || 'public_form',
        payload: { code, source },
      });

      appendAuditInTx(db, tx, {
        actorUid: actor.uid || 'public_form',
        action: 'lead.created',
        entityType: 'lead',
        entityId: leadRef.id,
        detail: `Tạo lead ${code} từ ${source}`,
      });

      return {
        id: leadRef.id,
        leadCode: code,
        status: 'new',
        source,
        receivedAt: nowIso,
        persisted: true,
      };
    },
  });

  return result;
}

export async function listLeadRecords(
  actor: AuthenticatedActor,
  limitCount: number,
  requestedOrgId?: string | null
) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();
  const scopedOrg = resolveScopedOrganizationId(actor, requestedOrgId ?? null);
  if (isGlobalAdminActor(actor)) {
    const query = scopedOrg
      ? db.collection('leads').where('organizationId', '==', scopedOrg).orderBy('createdAt', 'desc').limit(limitCount)
      : db.collection('leads').orderBy('createdAt', 'desc').limit(limitCount);
    const snap = await query.get();
    return snap.docs.map((d) => serializeDocData(d.id, d.data()));
  }
  if (!scopedOrg || !hasOrgPermission(actor, scopedOrg, 'leads:read_all')) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền xem danh sách Leads.');
  }
  const snap = await db
    .collection('leads')
    .where('organizationId', '==', scopedOrg)
    .orderBy('createdAt', 'desc')
    .limit(limitCount)
    .get();
  return snap.docs.map((d) => serializeDocData(d.id, d.data()));
}

export async function getLeadRecordById(actor: AuthenticatedActor, id: string) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();
  const snap = await db.collection('leads').doc(id).get();
  if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy Lead.');
  const data = snap.data() || {};
  assertResourceAccess(actor, {
    organizationId: (data.organizationId as string | null) || null,
    ownerUid: (data.submittedByUid as string | null) || null,
    assignedToUid: (data.ownerUid as string | null) || null,
  }, { readAllPermission: 'leads:read_all', allowAssignedStaff: true });
  return serializeDocData(snap.id, data);
}

export async function updateLeadRecord(
  actor: AuthenticatedActor,
  id: string,
  patch: { status?: string; ownerUid?: string; notes?: string; estimatedValue?: number }
) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();
  return db.runTransaction(async (tx) => {
    const ref = db.collection('leads').doc(id);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy Lead.');
    const cur = snap.data() || {};
    assertResourceAccess(actor, {
      organizationId: (cur.organizationId as string | null) || null,
      assignedToUid: (cur.ownerUid as string | null) || null,
    }, { readAllPermission: 'leads:write', allowAssignedStaff: true });

    const updates: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };
    if (patch.status) updates.status = patch.status;
    if (patch.ownerUid !== undefined) updates.ownerUid = patch.ownerUid;
    if (patch.notes !== undefined) updates.notes = patch.notes;
    if (patch.estimatedValue !== undefined) updates.estimatedValue = patch.estimatedValue;

    tx.update(ref, updates);
    if (patch.status === 'qualified' || patch.ownerUid) {
      enqueueAutomationEventInTx(db, tx, {
        eventType: patch.ownerUid ? 'lead.assigned' : 'lead.qualified',
        entityType: 'lead',
        entityId: id,
        organizationId: (cur.organizationId as string | null) || null,
        actorUid: actor.uid,
        payload: { code: cur.code || id, ownerUid: patch.ownerUid || cur.ownerUid || null },
      });
    }
    appendAuditInTx(db, tx, {
      actorUid: actor.uid,
      action: 'lead.updated',
      entityType: 'lead',
      entityId: id,
      detail: `Cập nhật lead: ${Object.keys(updates).join(', ')}`,
    });

    return {
      ...serializeDocData(id, { ...cur, ...updates }),
      updatedAt: new Date().toISOString(),
    };
  });
}

// =========================
// 2. ORDERS (Authoritative pricing + atomic events)
// =========================

export async function createOrderRecord(params: {
  actor: AuthenticatedActor;
  idempotencyKey?: string;
  input: {
    customerType: 'personal' | 'business';
    fullName: string;
    email: string;
    phone: string;
    companyName?: string;
    taxCode?: string;
    billingAddress?: string;
    deploymentNotes?: string;
    couponCode?: string;
    paymentMethod: 'quote_only' | 'bank_transfer' | 'vietqr' | 'vnpay' | 'payos' | 'card' | 'demo_sim';
    items: Array<{
      productId: string;
      planId?: string;
      billingCycle?: 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';
      quantity: number;
      addonIds?: string[];
      configuration?: Record<string, string>;
    }>;
    expectedTotalFirstPayment?: number;
  };
}) {
  const { actor, idempotencyKey, input } = params;
  const businessMode = getServerBusinessMode();
  const ints = getServerIntegrationBooleans();

  // Strictly block unconfigured payment gateways or fake demo_sim in non-demo modes
  if (
    businessMode !== 'demo' &&
    (input.paymentMethod === 'demo_sim' ||
      (input.paymentMethod === 'vnpay' && !ints.vnpayConfigured) ||
      (input.paymentMethod === 'payos' && !ints.payosConfigured) ||
      input.paymentMethod === 'card')
  ) {
    throw new AppError(
      409,
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      'Cổng thanh toán trực tuyến chưa được kích hoạt trong giai đoạn Pre-Commercial. Vui lòng chọn Yêu cầu báo giá / Chờ xác nhận thanh toán.'
    );
  }

  if (!actor.isAuthenticated && !hasDurableReceiptSecret()) {
    throw new AppError(
      503,
      'RECEIPT_SIGNING_NOT_CONFIGURED',
      'Hệ thống chưa cấu hình khóa bảo mật phiên (SESSION_SECRET) để cấp biên nhận cho đơn hàng khách vãng lai. Vui lòng đăng nhập tài khoản hoặc gửi yêu cầu tư vấn.'
    );
  }

  const db = requireAdminDb();

  return executeIdempotentTransaction(db, {
    scope: `order:${actor.uid || 'guest'}`,
    key: idempotencyKey,
    payload: {
      customerType: input.customerType,
      email: input.email.toLowerCase(),
      paymentMethod: input.paymentMethod,
      couponCode: input.couponCode || '',
      items: input.items,
    },
    actorUid: actor.uid,
    run: async (tx) => {
      // Mega 16 §04: Resolve pricing actor context ONLY from trusted server identity (never request body!)
      const activeOrgId =
        actor.isAuthenticated &&
        actor.organizationId &&
        actor.orgMembershipStatuses?.[actor.organizationId] === 'active'
          ? actor.organizationId
          : null;
      const activeAuthorizedPartner =
        actor.isAuthenticated &&
        Array.isArray(actor.partnerIds) &&
        actor.partnerIds.some((pid) => actor.partnerMembershipStatuses?.[pid] === 'active');

      const trustedActorContext: Pick<
        PricingResolutionParams,
        'isAuthenticated' | 'customerId' | 'organizationId' | 'activeAuthorizedPartner' | 'publicDisplayOnly'
      > = {
        isAuthenticated: actor.isAuthenticated,
        customerId: actor.isAuthenticated ? actor.uid : null,
        organizationId: activeOrgId,
        activeAuthorizedPartner,
        publicDisplayOnly: !actor.isAuthenticated,
      };

      const pricing = await calculateAuthoritativeOrderPricing(db, tx, {
        items: input.items,
        couponCode: input.couponCode,
        expectedTotalFirstPayment: input.expectedTotalFirstPayment,
        actorContext: trustedActorContext,
      });

      const orderCode = await nextCodeInTransaction(db, tx, 'ORD');
      const orderRef = db.collection('orders').doc();
      const eventRef = db.collection('orderEvents').doc();
      const nowIso = new Date().toISOString();
      const isPilot = businessMode !== 'commercial';
      const dataScope = businessMode === 'commercial' ? 'commercial' : 'pilot';
      const pricingSnapshots = pricing.items.map((line) => line.pricingSnapshot || null);

      tx.set(orderRef, {
        code: orderCode,
        ownerUid: actor.isAuthenticated ? actor.uid : null,
        organizationId: activeOrgId,
        customerType: input.customerType,
        fullName: input.fullName,
        email: input.email.toLowerCase(),
        phone: input.phone,
        companyName: input.companyName || '',
        taxCode: input.taxCode || '',
        billingAddress: input.billingAddress || '',
        deploymentNotes: input.deploymentNotes || '',
        paymentMethod: input.paymentMethod,
        orderStatus: 'pending_review' as ServerOrderStatus,
        paymentStatus: 'unpaid' as ServerPaymentStatus,
        fulfillmentStatus: 'not_started' as ServerFulfillmentStatus,
        taxInvoiceIssued: false,
        businessMode,
        // Mega 16 §10: Server-assigned pilot classification (client can NEVER override)
        isPilot,
        dataScope,
        excludeFromCommercialRevenue: isPilot,
        items: pricing.items,
        pricingSnapshots,
        subtotalFirstPayment: pricing.subtotalFirstPayment,
        setupFeesTotal: pricing.setupFeesTotal,
        discountAmount: pricing.discountAmount,
        couponCode: pricing.couponCode,
        taxRate: pricing.taxRate,
        taxAmount: pricing.taxAmount,
        totalFirstPayment: pricing.totalFirstPayment,
        currency: 'VND',
        priceSource: pricing.priceSource,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      tx.set(eventRef, {
        orderId: orderRef.id,
        orderCode,
        type: 'order_created',
        actorUid: actor.uid || 'guest_checkout',
        note: `Đơn hàng tạo từ checkout (${businessMode}). Chưa ghi nhận thanh toán.`,
        createdAt: FieldValue.serverTimestamp(),
      });

      appendNotificationInTx(db, tx, {
        recipientScope: 'role:sales_manager',
        title: `Đơn hàng mới ${orderCode}`,
        message: `${input.fullName} — ${pricing.totalFirstPayment.toLocaleString('vi-VN')} VND (Chờ xác nhận)`,
        entityType: 'order',
        entityId: orderRef.id,
      });

      enqueueAutomationEventInTx(db, tx, {
        eventType: 'order.created',
        entityType: 'order',
        entityId: orderRef.id,
        organizationId: actor.organizationId || null,
        actorUid: actor.uid || 'guest_checkout',
        payload: { code: orderCode, totalFirstPayment: pricing.totalFirstPayment },
      });

      appendAuditInTx(db, tx, {
        actorUid: actor.uid || 'guest_checkout',
        action: 'order.created',
        entityType: 'order',
        entityId: orderRef.id,
        detail: `Tạo đơn ${orderCode}, tổng server tính ${pricing.totalFirstPayment} VND, paymentStatus=unpaid`,
      });

      const receiptToken = createOrderReceiptToken(orderRef.id, orderCode);
      return {
        id: orderRef.id,
        orderCode,
        orderStatus: 'pending_review',
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'not_started',
        taxInvoiceIssued: false,
        businessMode,
        pricing,
        receiptToken,
        createdAt: nowIso,
        persisted: true,
      };
    },
  });
}

export async function getOrderRecordByReceiptToken(idOrCode: string, token: string) {
  const verified = verifyOrderReceiptToken(token);
  if (!verified || (verified.orderId !== idOrCode && verified.orderCode !== idOrCode)) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Mã xác thực xem đơn hàng không hợp lệ hoặc đã hết hạn.');
  }
  const db = requireAdminDb();
  const snap = await db.collection('orders').doc(verified.orderId).get();
  if (!snap.exists) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
  }
  const data = snap.data() || {};
  // Privacy boundary: guest receipt lookup NEVER exposes full PII/billing details.
  return {
    id: snap.id,
    code: data.code || verified.orderCode,
    orderStatus: data.orderStatus || 'pending_review',
    paymentStatus: data.paymentStatus || 'unpaid',
    fulfillmentStatus: data.fulfillmentStatus || 'not_started',
    taxInvoiceIssued: Boolean(data.taxInvoiceIssued),
    totalFirstPayment: Number(data.totalFirstPayment || 0),
    currency: data.currency || 'VND',
    itemCount: Array.isArray(data.items) ? data.items.length : 0,
    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
    verifiedFromBackend: true,
  };
}

export async function listOrderRecords(actor: AuthenticatedActor, limitCount: number, requestedOrgId?: string | null) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();
  let query;
  if (isGlobalAdminActor(actor)) {
    const scopedOrg = resolveScopedOrganizationId(actor, requestedOrgId ?? null);
    query = scopedOrg
      ? db.collection('orders').where('organizationId', '==', scopedOrg).orderBy('createdAt', 'desc').limit(limitCount)
      : db.collection('orders').orderBy('createdAt', 'desc').limit(limitCount);
  } else {
    const scopedOrg = resolveScopedOrganizationId(actor, requestedOrgId ?? null, { allowUnscopedPersonal: true });
    if (scopedOrg && hasOrgPermission(actor, scopedOrg, 'orders:read_all')) {
      query = db
        .collection('orders')
        .where('organizationId', '==', scopedOrg)
        .orderBy('createdAt', 'desc')
        .limit(limitCount);
    } else {
      query = db
        .collection('orders')
        .where('ownerUid', '==', actor.uid)
        .orderBy('createdAt', 'desc')
        .limit(limitCount);
    }
  }

  const snap = await query.get();
  return snap.docs.map((d) => serializeDocData(d.id, d.data()));
}

export async function getOrderRecordById(actor: AuthenticatedActor, idOrCode: string) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();
  let snap = await db.collection('orders').doc(idOrCode).get();
  if (!snap.exists) {
    const q = await db.collection('orders').where('code', '==', idOrCode).limit(1).get();
    if (!q.empty) snap = q.docs[0];
  }
  if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');

  const data = snap.data() || {};
  assertResourceAccess(
    actor,
    {
      ownerUid: (data.ownerUid as string | null) || null,
      organizationId: (data.organizationId as string | null) || null,
      partnerId: (data.partnerId as string | null) || null,
    },
    { readAllPermission: 'orders:read_all', allowOwner: true, allowPartnerMember: true }
  );
  return serializeDocData(snap.id, data);
}

export async function updateOrderRecord(
  actor: AuthenticatedActor,
  id: string,
  patch: {
    orderStatus?: ServerOrderStatus;
    paymentStatus?: ServerPaymentStatus;
    fulfillmentStatus?: ServerFulfillmentStatus;
    note?: string;
  }
) {
  assertActiveAuthenticatedActor(actor);

  const db = requireAdminDb();
  return db.runTransaction(async (tx) => {
    const ref = db.collection('orders').doc(id);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
    const cur = snap.data() || {};
    const curOrgId = (cur.organizationId as string | null) || null;
    if (patch.paymentStatus) {
      assertResourceAccess(actor, { organizationId: curOrgId }, { readAllPermission: 'orders:manage_payment' });
      const canPay = curOrgId
        ? isGlobalAdminActor(actor) || hasOrgPermission(actor, curOrgId, 'orders:manage_payment')
        : isGlobalAdminActor(actor) && hasPermission(actor.role, 'orders:manage_payment');
      if (!canPay) {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Chỉ bộ phận Kế toán / Super Admin mới có quyền cập nhật trạng thái thanh toán.'
        );
      }
    }
    if (patch.orderStatus || patch.fulfillmentStatus) {
      assertResourceAccess(actor, { organizationId: curOrgId }, { readAllPermission: 'orders:manage_status' });
      const canStatus = curOrgId
        ? isGlobalAdminActor(actor) || hasOrgPermission(actor, curOrgId, 'orders:manage_status')
        : isGlobalAdminActor(actor) && hasPermission(actor.role, 'orders:manage_status');
      if (!canStatus) {
        throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thay đổi trạng thái đơn hàng.');
      }
    }

    const updates: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };
    if (patch.orderStatus) {
      assertOrderStatusTransition(cur.orderStatus as ServerOrderStatus, patch.orderStatus);
      updates.orderStatus = patch.orderStatus;
    }
    if (patch.paymentStatus) {
      assertPaymentStatusTransition(cur.paymentStatus as ServerPaymentStatus, patch.paymentStatus);
      updates.paymentStatus = patch.paymentStatus;
    }
    if (patch.fulfillmentStatus) {
      assertFulfillmentStatusTransition(
        (cur.fulfillmentStatus || 'not_started') as ServerFulfillmentStatus,
        patch.fulfillmentStatus
      );
      updates.fulfillmentStatus = patch.fulfillmentStatus;
    }

    tx.update(ref, updates);
    tx.set(db.collection('orderEvents').doc(), {
      orderId: id,
      orderCode: cur.code || id,
      type: 'order_updated',
      actorUid: actor.uid,
      changes: {
        orderStatus: patch.orderStatus || null,
        paymentStatus: patch.paymentStatus || null,
        fulfillmentStatus: patch.fulfillmentStatus || null,
      },
      note: patch.note || '',
      createdAt: FieldValue.serverTimestamp(),
    });

    if (patch.orderStatus === 'confirmed') {
      enqueueAutomationEventInTx(db, tx, {
        eventType: 'order.confirmed',
        entityType: 'order',
        entityId: id,
        organizationId: (cur.organizationId as string | null) || null,
        actorUid: actor.uid,
        payload: { code: cur.code || id },
      });
    } else if (patch.fulfillmentStatus === 'delivered' || patch.orderStatus === 'completed') {
      enqueueAutomationEventInTx(db, tx, {
        eventType: 'order.fulfilled',
        entityType: 'order',
        entityId: id,
        organizationId: (cur.organizationId as string | null) || null,
        actorUid: actor.uid,
        payload: { code: cur.code || id },
      });
    }

    appendAuditInTx(db, tx, {
      actorUid: actor.uid,
      action: 'order.updated',
      entityType: 'order',
      entityId: id,
      detail: `Cập nhật ${cur.code}: ${Object.keys(updates).join(', ')}`,
    });

    return serializeDocData(id, { ...cur, ...updates, updatedAt: new Date().toISOString() });
  });
}

// =========================
// 3. QUOTES & ACCEPT -> ORDER
// =========================

export async function createQuoteRecord(params: {
  actor: AuthenticatedActor;
  idempotencyKey?: string;
  input: {
    title: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    notes?: string;
    items: Array<{
      productId?: string;
      name: string;
      quantity: number;
      billingCycle: 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';
      description?: string;
    }>;
  };
}) {
  const db = requireAdminDb();
  const { actor, idempotencyKey, input } = params;

  return executeIdempotentTransaction(db, {
    scope: `quote:${actor.uid || 'guest'}`,
    key: idempotencyKey,
    payload: { title: input.title, email: input.customerEmail.toLowerCase(), items: input.items },
    actorUid: actor.uid,
    run: async (tx) => {
      const quoteCode = await nextCodeInTransaction(db, tx, 'QT');
      const ref = db.collection('quotes').doc();

      tx.set(ref, {
        code: quoteCode,
        ownerUid: actor.isAuthenticated ? actor.uid : null,
        organizationId: actor.organizationId || null,
        title: input.title,
        customerName: input.customerName,
        customerEmail: input.customerEmail.toLowerCase(),
        customerPhone: input.customerPhone || '',
        notes: input.notes || '',
        items: input.items,
        status: 'requested' as ServerQuoteStatus,
        totalAmount: 0, // Set officially by Sales after reviewing scope
        convertedOrderId: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      enqueueAutomationEventInTx(db, tx, {
        eventType: 'quote.created',
        entityType: 'quote',
        entityId: ref.id,
        organizationId: actor.organizationId || null,
        actorUid: actor.uid || 'public_quote',
        payload: { code: quoteCode, title: input.title },
      });

      appendNotificationInTx(db, tx, {
        recipientScope: 'role:sales_manager',
        title: `Yêu cầu báo giá mới ${quoteCode}`,
        message: `${input.customerName} — ${input.title}`,
        entityType: 'quote',
        entityId: ref.id,
      });

      appendAuditInTx(db, tx, {
        actorUid: actor.uid || 'public_quote',
        action: 'quote.requested',
        entityType: 'quote',
        entityId: ref.id,
        detail: `Yêu cầu báo giá ${quoteCode}`,
      });

      return {
        id: ref.id,
        quoteCode,
        status: 'requested',
        createdAt: new Date().toISOString(),
        persisted: true,
      };
    },
  });
}

export async function listQuoteRecords(actor: AuthenticatedActor, limitCount: number, requestedOrgId?: string | null) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();
  let query;
  if (isGlobalAdminActor(actor)) {
    const scopedOrg = resolveScopedOrganizationId(actor, requestedOrgId ?? null);
    query = scopedOrg
      ? db.collection('quotes').where('organizationId', '==', scopedOrg).orderBy('createdAt', 'desc').limit(limitCount)
      : db.collection('quotes').orderBy('createdAt', 'desc').limit(limitCount);
  } else {
    const scopedOrg = resolveScopedOrganizationId(actor, requestedOrgId ?? null, { allowUnscopedPersonal: true });
    if (scopedOrg && hasOrgPermission(actor, scopedOrg, 'quotes:read_all')) {
      query = db
        .collection('quotes')
        .where('organizationId', '==', scopedOrg)
        .orderBy('createdAt', 'desc')
        .limit(limitCount);
    } else {
      query = db
        .collection('quotes')
        .where('ownerUid', '==', actor.uid)
        .orderBy('createdAt', 'desc')
        .limit(limitCount);
    }
  }

  const snap = await query.get();
  return snap.docs.map((d) => serializeDocData(d.id, d.data()));
}

export async function transitionQuoteRecord(
  actor: AuthenticatedActor,
  id: string,
  action: 'send' | 'approve' | 'reject' | 'accept_to_order' | 'expire',
  note?: string
) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();

  return db.runTransaction(async (tx) => {
    const qRef = db.collection('quotes').doc(id);
    const snap = await tx.get(qRef);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy báo giá.');
    const q = snap.data() || {};
    assertResourceAccess(
      actor,
      {
        ownerUid: (q.ownerUid as string | null) || null,
        organizationId: (q.organizationId as string | null) || null,
      },
      { readAllPermission: 'quotes:approve', allowOwner: true }
    );
    const curStatus = (q.status || 'requested') as ServerQuoteStatus;
    const isOwner = q.ownerUid === actor.uid;
    const quoteOrgId = (q.organizationId as string | null) || null;
    const canApprove =
      isGlobalAdminActor(actor) && hasPermission(actor.role, 'quotes:approve')
        ? true
        : quoteOrgId
          ? hasOrgPermission(actor, quoteOrgId, 'quotes:approve')
          : false;

    if (action === 'accept_to_order') {
      if (!isOwner && !canApprove) {
        throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền chấp nhận báo giá này.');
      }
      // Idempotent guard: if already converted, return existing linked order
      if (q.convertedOrderId) {
        return {
          quoteId: id,
          quoteCode: q.code,
          status: 'converted',
          orderId: q.convertedOrderId,
          orderCode: q.convertedOrderCode || null,
          idempotentReplay: true,
        };
      }
      assertQuoteStatusTransition(curStatus, 'converted');
      const orderCode = await nextCodeInTransaction(db, tx, 'ORD');
      const orderRef = db.collection('orders').doc();

      tx.set(orderRef, {
        code: orderCode,
        sourceQuoteId: id,
        sourceQuoteCode: q.code || id,
        ownerUid: q.ownerUid || actor.uid,
        organizationId: (q.organizationId as string | null) || actor.organizationId || null,
        customerType: 'business',
        fullName: q.customerName || actor.displayName,
        email: q.customerEmail || actor.email,
        phone: q.customerPhone || '',
        orderStatus: 'pending_review',
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'not_started',
        taxInvoiceIssued: false,
        items: q.items || [],
        totalFirstPayment: Number(q.totalAmount || 0),
        currency: 'VND',
        priceSource: 'approved_quote',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      tx.update(qRef, {
        status: 'converted',
        convertedOrderId: orderRef.id,
        convertedOrderCode: orderCode,
        acceptedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      appendAuditInTx(db, tx, {
        actorUid: actor.uid,
        action: 'quote.converted_to_order',
        entityType: 'quote',
        entityId: id,
        detail: `Chuyển báo giá ${q.code} thành đơn hàng ${orderCode}`,
      });

      return {
        quoteId: id,
        quoteCode: q.code,
        status: 'converted',
        orderId: orderRef.id,
        orderCode,
      };
    }

    const nextStatusMap: Record<Exclude<typeof action, 'accept_to_order'>, ServerQuoteStatus> = {
      send: 'sent',
      approve: 'approved',
      reject: 'rejected',
      expire: 'expired',
    };
    const nextStatus = nextStatusMap[action];
    if ((action === 'send' || action === 'expire') && !canApprove) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền gửi hoặc đóng báo giá này.');
    }
    if ((action === 'approve' || action === 'reject') && !isOwner && !canApprove) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thao tác báo giá này.');
    }

    assertQuoteStatusTransition(curStatus, nextStatus);
    tx.update(qRef, {
      status: nextStatus,
      lastActionNote: note || '',
      updatedAt: FieldValue.serverTimestamp(),
    });
    appendAuditInTx(db, tx, {
      actorUid: actor.uid,
      action: `quote.${action}`,
      entityType: 'quote',
      entityId: id,
      detail: `Báo giá ${q.code} -> ${nextStatus}`,
    });

    return serializeDocData(id, { ...q, status: nextStatus, updatedAt: new Date().toISOString() });
  });
}

// =========================
// 4. SUPPORT TICKETS & MESSAGES
// =========================

export async function createTicketRecord(params: {
  actor: AuthenticatedActor;
  idempotencyKey?: string;
  input: {
    subject: string;
    description: string;
    category: 'technical' | 'billing' | 'sales' | 'domain' | 'general';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    contactEmail?: string;
  };
}) {
  const { actor, idempotencyKey, input } = params;
  if (!actor.isAuthenticated) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để tạo Ticket hỗ trợ.');
  }
  const db = requireAdminDb();

  return executeIdempotentTransaction(db, {
    scope: `ticket:${actor.uid}`,
    key: idempotencyKey,
    payload: { subject: input.subject, description: input.description, category: input.category },
    actorUid: actor.uid,
    run: async (tx) => {
      const ticketCode = await nextCodeInTransaction(db, tx, 'TKT');
      const ref = db.collection('supportTickets').doc();
      const msgRef = ref.collection('messages').doc();

      tx.set(ref, {
        code: ticketCode,
        ownerUid: actor.uid,
        organizationId: actor.organizationId || null,
        contactEmail: (input.contactEmail || actor.email || '').toLowerCase(),
        subject: input.subject,
        description: input.description,
        category: input.category,
        priority: input.priority,
        status: 'open',
        assignedToUid: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      enqueueAutomationEventInTx(db, tx, {
        eventType: 'ticket.created',
        entityType: 'ticket',
        entityId: ref.id,
        organizationId: actor.organizationId || null,
        actorUid: actor.uid,
        payload: { code: ticketCode, priority: input.priority },
      });

      tx.set(msgRef, {
        senderUid: actor.uid,
        senderRole: actor.role,
        senderName: actor.displayName,
        body: input.description,
        createdAt: FieldValue.serverTimestamp(),
      });

      appendNotificationInTx(db, tx, {
        recipientScope: 'role:customer_support',
        title: `Ticket hỗ trợ mới ${ticketCode}`,
        message: `${actor.displayName} — ${input.subject}`,
        entityType: 'ticket',
        entityId: ref.id,
      });

      appendAuditInTx(db, tx, {
        actorUid: actor.uid,
        action: 'ticket.created',
        entityType: 'ticket',
        entityId: ref.id,
        detail: `Tạo ticket ${ticketCode} (${input.priority})`,
      });

      return {
        id: ref.id,
        ticketCode,
        status: 'open',
        createdAt: new Date().toISOString(),
        persisted: true,
      };
    },
  });
}

export async function listTicketRecords(actor: AuthenticatedActor, limitCount: number, requestedOrgId?: string | null) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();
  let query;
  if (isGlobalAdminActor(actor)) {
    const scopedOrg = resolveScopedOrganizationId(actor, requestedOrgId ?? null);
    query = scopedOrg
      ? db.collection('supportTickets').where('organizationId', '==', scopedOrg).orderBy('createdAt', 'desc').limit(limitCount)
      : db.collection('supportTickets').orderBy('createdAt', 'desc').limit(limitCount);
  } else {
    const scopedOrg = resolveScopedOrganizationId(actor, requestedOrgId ?? null, { allowUnscopedPersonal: true });
    if (scopedOrg && hasOrgPermission(actor, scopedOrg, 'tickets:read_all')) {
      query = db
        .collection('supportTickets')
        .where('organizationId', '==', scopedOrg)
        .orderBy('createdAt', 'desc')
        .limit(limitCount);
    } else {
      query = db
        .collection('supportTickets')
        .where('ownerUid', '==', actor.uid)
        .orderBy('createdAt', 'desc')
        .limit(limitCount);
    }
  }

  const snap = await query.get();
  return snap.docs.map((d) => serializeDocData(d.id, d.data()));
}

export async function updateTicketRecord(
  actor: AuthenticatedActor,
  id: string,
  patch: { status?: string; priority?: string; replyMessage?: string; assignedToUid?: string }
) {
  assertActiveAuthenticatedActor(actor);
  const db = requireAdminDb();

  return db.runTransaction(async (tx) => {
    const ref = db.collection('supportTickets').doc(id);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy Ticket.');
    const cur = snap.data() || {};
    assertResourceAccess(
      actor,
      {
        ownerUid: (cur.ownerUid as string | null) || null,
        organizationId: (cur.organizationId as string | null) || null,
        assignedToUid: (cur.assignedToUid as string | null) || null,
      },
      { readAllPermission: 'tickets:reply_staff', allowOwner: true, allowAssignedStaff: true }
    );
    const isOwner = cur.ownerUid === actor.uid;
    const ticketOrgId = (cur.organizationId as string | null) || null;
    const isSupport =
      isGlobalAdminActor(actor) && hasPermission(actor.role, 'tickets:reply_staff')
        ? true
        : ticketOrgId
          ? hasOrgPermission(actor, ticketOrgId, 'tickets:reply_staff')
          : false;

    if (!isOwner && !isSupport) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập Ticket này.');
    }

    const updates: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };
    if (isSupport) {
      if (patch.status) updates.status = patch.status;
      if (patch.priority) updates.priority = patch.priority;
      if (patch.assignedToUid !== undefined) updates.assignedToUid = patch.assignedToUid;
    } else if (patch.status && patch.status !== cur.status) {
      throw new AppError(403, 'FORBIDDEN', 'Chỉ nhân sự hỗ trợ mới có quyền thay đổi trạng thái Ticket.');
    }

    if (patch.replyMessage) {
      const msgRef = ref.collection('messages').doc();
      tx.set(msgRef, {
        senderUid: actor.uid,
        senderRole: actor.role,
        senderName: actor.displayName,
        body: patch.replyMessage,
        createdAt: FieldValue.serverTimestamp(),
      });
      if (isSupport && !patch.status) {
        updates.status = 'waiting_customer';
      }
      if (!isSupport) {
        updates.status = 'open';
      }
    }

    tx.update(ref, updates);
    appendAuditInTx(db, tx, {
      actorUid: actor.uid,
      action: patch.replyMessage ? 'ticket.replied' : 'ticket.updated',
      entityType: 'ticket',
      entityId: id,
      detail: `Ticket ${cur.code} cập nhật bởi ${actor.role}`,
    });

    return serializeDocData(id, { ...cur, ...updates, updatedAt: new Date().toISOString() });
  });
}
