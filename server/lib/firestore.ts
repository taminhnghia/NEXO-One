import { FieldValue, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { AppError } from './errors.js';
import { getAdminDb, getFirebaseAdminStatus } from './firebaseAdmin.js';

export type BusinessCodePrefix = 'ORD' | 'QT' | 'LEAD' | 'TKT' | 'WO' | 'SVC';

export function requireAdminDb(): Firestore {
  const db = getAdminDb();
  if (!db) {
    const status = getFirebaseAdminStatus();
    throw new AppError(
      503,
      'SERVER_DB_NOT_CONFIGURED',
      'Cơ sở dữ liệu máy chủ (Firebase Admin SDK) chưa được cấu hình trên môi trường này. Vui lòng thiết lập FIREBASE_PROJECT_ID, FIREBASE_DATABASE_ID, FIREBASE_CLIENT_EMAIL và FIREBASE_PRIVATE_KEY trên server (hoặc FIREBASE_SERVICE_ACCOUNT_JSON).',
      {
        databaseId: status.databaseId,
        credentialSource: status.credentialSource,
      }
    );
  }
  return db;
}

export function formatCode(prefix: BusinessCodePrefix, year: number, seq: number): string {
  return `NEXO-${prefix}-${year}-${String(seq).padStart(6, '0')}`;
}

/**
 * Generates an atomic, gap-free sequential business code inside an existing Firestore transaction.
 */
export async function nextCodeInTransaction(
  db: Firestore,
  tx: Transaction,
  prefix: BusinessCodePrefix
): Promise<string> {
  const year = new Date().getUTCFullYear();
  const counterId = `${prefix}_${year}`;
  const ref = db.collection('counters').doc(counterId);
  const snap = await tx.get(ref);
  const current = snap.exists && typeof snap.data()?.seq === 'number' ? (snap.data()!.seq as number) : 0;
  const next = current + 1;

  tx.set(
    ref,
    {
      prefix,
      year,
      seq: next,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return formatCode(prefix, year, next);
}

export function serializeDocData<T extends Record<string, unknown>>(
  id: string,
  data: FirebaseFirestore.DocumentData | undefined
): T {
  const raw = (data || {}) as Record<string, unknown>;
  const clean: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(raw)) {
    if (v && typeof v === 'object' && typeof (v as { toDate?: () => Date }).toDate === 'function') {
      clean[k] = (v as { toDate: () => Date }).toDate().toISOString();
    } else {
      clean[k] = v;
    }
  }
  return clean as T;
}
