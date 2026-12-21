import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface FirestoreOrderSummary {
  id: string;
  code: string;
  ownerUid: string;
  orderStatus: string;
  paymentStatus: string;
  fulfillmentStatus?: string;
  totalFirstPayment: number;
  currency?: string;
  items?: Array<{ productName?: string; quantity?: number }>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FirestoreQuoteSummary {
  id: string;
  code: string;
  ownerUid: string;
  title: string;
  customerEmail: string;
  status: string;
  totalAmount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FirestoreTicketSummary {
  id: string;
  code: string;
  ownerUid: string;
  subject: string;
  description?: string;
  status: string;
  priority: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FirestoreServiceSummary {
  id: string;
  code?: string;
  name?: string;
  serviceType?: string;
  status: string;
  endDate?: string;
  ownerUid: string;
}

export interface FirestoreNotificationSummary {
  id: string;
  title: string;
  message: string;
  read: boolean;
  entityType?: string;
  entityId?: string;
  createdAt?: unknown;
}

export async function getAuthBearerHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function fetchMyFirestoreOrders(
  uid: string,
  maxItems = 25,
  organizationId?: string | null
): Promise<FirestoreOrderSummary[]> {
  if (!uid) return [];
  const path = 'orders';
  try {
    const constraints = organizationId
      ? [where('ownerUid', '==', uid), where('organizationId', '==', organizationId), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))]
      : [where('ownerUid', '==', uid), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreOrderSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyFirestoreQuotes(
  uid: string,
  maxItems = 25,
  organizationId?: string | null
): Promise<FirestoreQuoteSummary[]> {
  if (!uid) return [];
  const path = 'quotes';
  try {
    const constraints = organizationId
      ? [where('ownerUid', '==', uid), where('organizationId', '==', organizationId), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))]
      : [where('ownerUid', '==', uid), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreQuoteSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyFirestoreTickets(
  uid: string,
  maxItems = 25,
  organizationId?: string | null
): Promise<FirestoreTicketSummary[]> {
  if (!uid) return [];
  const path = 'supportTickets';
  try {
    const constraints = organizationId
      ? [where('ownerUid', '==', uid), where('organizationId', '==', organizationId), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))]
      : [where('ownerUid', '==', uid), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTicketSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyFirestoreServices(
  uid: string,
  maxItems = 25,
  organizationId?: string | null
): Promise<FirestoreServiceSummary[]> {
  if (!uid) return [];
  const path = 'customerServices';
  try {
    const constraints = organizationId
      ? [where('ownerUid', '==', uid), where('organizationId', '==', organizationId), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))]
      : [where('ownerUid', '==', uid), orderBy('createdAt', 'desc'), limit(Math.min(100, Math.max(1, maxItems)))];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreServiceSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyFirestoreNotifications(
  uid: string,
  maxItems = 20,
  organizationId?: string | null
): Promise<FirestoreNotificationSummary[]> {
  if (!uid) return [];
  const path = 'notifications';
  try {
    const constraints = organizationId
      ? [where('recipientUid', '==', uid), where('organizationId', '==', organizationId), orderBy('createdAt', 'desc'), limit(Math.min(50, Math.max(1, maxItems)))]
      : [where('recipientUid', '==', uid), orderBy('createdAt', 'desc'), limit(Math.min(50, Math.max(1, maxItems)))];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreNotificationSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createOrganizationRecord(params: {
  ownerUid: string;
  name: string;
  email: string;
  taxCode?: string;
}): Promise<string> {
  const path = 'organizations';
  const ref = doc(collection(db, path));
  try {
    await setDoc(ref, {
      ownerUid: params.ownerUid,
      name: params.name.trim().slice(0, 160),
      email: params.email.trim().toLowerCase(),
      taxCode: (params.taxCode || '').trim().slice(0, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${path}/${ref.id}`);
  }
}

export async function fetchOrderByIdIfAllowed(orderId: string): Promise<FirestoreOrderSummary | null> {
  const path = `orders/${orderId}`;
  try {
    const snap = await getDoc(doc(db, 'orders', orderId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<FirestoreOrderSummary, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export interface VerifiedOrderReceiptResult {
  state:
    | 'verified'
    | 'pending_review'
    | 'awaiting_payment'
    | 'processing'
    | 'cancelled'
    | 'unauthorized'
    | 'not_found'
    | 'db_unavailable';
  orderCode?: string;
  orderStatus?: string;
  paymentStatus?: string;
  totalFirstPayment?: number;
  currency?: string;
  message?: string;
}

/**
 * Verifies an order strictly against the backend using Bearer token or signed receiptToken.
 * NEVER trusts URL query strings alone as proof of success.
 */
export async function fetchVerifiedOrderReceipt(
  orderCode: string,
  receiptToken?: string | null
): Promise<VerifiedOrderReceiptResult> {
  if (!orderCode) {
    return { state: 'not_found', message: 'Thiếu mã đơn hàng để xác minh.' };
  }
  try {
    const authHeaders = await getAuthBearerHeader();
    const qs = new URLSearchParams({ id: orderCode });
    if (receiptToken) qs.set('receipt', receiptToken);

    const resp = await fetch(`/api/orders?${qs.toString()}`, {
      cache: 'no-store',
      headers: authHeaders,
    });

    const payload = (await resp.json()) as {
      ok?: boolean;
      code?: string;
      message?: string;
      error?: string;
      data?: {
        code?: string;
        orderCode?: string;
        orderStatus?: string;
        paymentStatus?: string;
        totalFirstPayment?: number;
        currency?: string;
      };
    };

    if (resp.status === 503) {
      return {
        state: 'db_unavailable',
        orderCode,
        message: payload.message || 'Cơ sở dữ liệu máy chủ tạm thời chưa khả dụng để xác minh đơn hàng.',
      };
    }
    if (resp.status === 401 || resp.status === 403) {
      return {
        state: 'unauthorized',
        orderCode,
        message: payload.message || 'Bạn cần đăng nhập hoặc sử dụng đúng phiên đặt hàng để xem chi tiết đơn này.',
      };
    }
    if (resp.status === 404) {
      return {
        state: 'not_found',
        orderCode,
        message: 'Không tìm thấy đơn hàng khớp với mã xác minh.',
      };
    }
    if (!resp.ok || !payload.ok || !payload.data) {
      return {
        state: 'db_unavailable',
        orderCode,
        message: payload.message || 'Không thể xác minh trạng thái đơn hàng từ máy chủ.',
      };
    }

    const d = payload.data;
    const os = d.orderStatus || 'pending_review';
    const ps = d.paymentStatus || 'unpaid';
    let state: VerifiedOrderReceiptResult['state'] = 'pending_review';
    if (os === 'cancelled') state = 'cancelled';
    else if (os === 'completed' && ps === 'paid') state = 'verified';
    else if (os === 'in_progress' || os === 'confirmed') state = 'processing';
    else if (ps === 'pending') state = 'awaiting_payment';

    return {
      state,
      orderCode: d.code || d.orderCode || orderCode,
      orderStatus: os,
      paymentStatus: ps,
      totalFirstPayment: typeof d.totalFirstPayment === 'number' ? d.totalFirstPayment : undefined,
      currency: d.currency || 'VND',
    };
  } catch {
    return {
      state: 'db_unavailable',
      orderCode,
      message: 'Không thể kết nối máy chủ để xác minh đơn hàng.',
    };
  }
}
