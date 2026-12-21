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
  totalFirstPayment: number;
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

export async function fetchMyFirestoreOrders(uid: string, maxItems = 25): Promise<FirestoreOrderSummary[]> {
  if (!uid) return [];
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(Math.min(100, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreOrderSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyFirestoreQuotes(uid: string, maxItems = 25): Promise<FirestoreQuoteSummary[]> {
  if (!uid) return [];
  const path = 'quotes';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(Math.min(100, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreQuoteSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyFirestoreTickets(uid: string, maxItems = 25): Promise<FirestoreTicketSummary[]> {
  if (!uid) return [];
  const path = 'supportTickets';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(Math.min(100, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTicketSummary, 'id'>) }));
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
