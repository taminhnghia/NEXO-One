import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';

/**
 * Executable Firestore Emulator Security Rules Test Suite (V3.9.5 — Mega Prompt 18)
 *
 * Runs automatically with real Firebase SDK operations against the local Firestore Emulator via:
 *   npm run test:rules
 *
 * When executed via `npm run test:run` / `bun run test:run` without FIRESTORE_EMULATOR_HOST
 * (e.g. environments without Java), emulator suites are skipped honestly rather than mocked.
 * When REQUIRE_FIRESTORE_EMULATOR=1 is set (e.g. in CI), missing FIRESTORE_EMULATOR_HOST throws
 * so tests can NEVER be silently skipped.
 *
 * Note on named database: firebase.json targets `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
 * `@firebase/rules-unit-testing` v6 uploads the exact rules source strings (`firestore.rules` and
 * `DRAFT_firestore.rules`) into the isolated emulator rules endpoint for the test project.
 */
const PROJECT_ID = process.env.GCLOUD_PROJECT || 'demo-nexo-one-rules';
const NAMED_DATABASE_ID = 'ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3';
const SUPER_ADMIN_EMAIL = 'taminhnghia.com@gmail.com';
const HAS_EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const REQUIRE_EMULATOR =
  process.env.REQUIRE_FIRESTORE_EMULATOR === '1' ||
  process.env.REQUIRE_FIRESTORE_EMULATOR === 'true';

if (REQUIRE_EMULATOR && !HAS_EMULATOR) {
  throw new Error(
    'FIRESTORE_EMULATOR_HOST is required when REQUIRE_FIRESTORE_EMULATOR=1; refusing to silently skip Firestore rules tests.'
  );
}

function getDb(ctx: RulesTestContext): Firestore {
  return ctx.firestore() as unknown as Firestore;
}

function makeMemberPayload(uid: string, email: string, overrides: Record<string, unknown> = {}) {
  return {
    uid,
    email,
    displayName: 'Test User',
    photoURL: '',
    provider: 'google',
    role: 'member',
    phone: '0901234567',
    companyName: 'NEXO Test Co',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

describe.skipIf(!HAS_EMULATOR)(
  `Live Baseline firestore.rules (Emulator · ${NAMED_DATABASE_ID})`,
  () => {
    let testEnv: RulesTestEnvironment;

    beforeAll(async () => {
      const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
      testEnv = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        firestore: { rules },
      });
    });

    beforeEach(async () => {
      await testEnv.clearFirestore();
    });

    afterAll(async () => {
      await testEnv.cleanup();
    });

    it('blocks guests from reading or writing private users, orders, auditLogs, and finance collections', async () => {
      const guest = getDb(testEnv.unauthenticatedContext());
      await assertFails(getDoc(doc(guest, 'users/alice')));
      await assertFails(setDoc(doc(guest, 'users/alice'), makeMemberPayload('alice', 'alice@example.com')));
      await assertFails(getDoc(doc(guest, 'orders/ord-1')));
      await assertFails(getDoc(doc(guest, 'auditLogs/log-1')));
      await assertFails(getDoc(doc(guest, 'commissionEntries/comm-1')));
      await assertFails(getDoc(doc(guest, 'organizations/org-a')));
    });

    it('allows member to create/read/update own profile while preventing role escalation and cross-user reads', async () => {
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      const bob = getDb(
        testEnv.authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
      );

      await assertSucceeds(setDoc(doc(alice, 'users/alice'), makeMemberPayload('alice', 'alice@example.com')));
      await assertSucceeds(getDoc(doc(alice, 'users/alice')));
      await assertFails(getDoc(doc(bob, 'users/alice')));
      await assertFails(
        updateDoc(doc(alice, 'users/alice'), { role: 'admin', updatedAt: serverTimestamp() })
      );
      await assertSucceeds(
        updateDoc(doc(alice, 'users/alice'), { displayName: 'Alice Updated', updatedAt: serverTimestamp() })
      );
    });

    it('blocks regular users from granting themselves /admins markers and allows verified super admin', async () => {
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      const superAdmin = getDb(
        testEnv.authenticatedContext('owner', { email: SUPER_ADMIN_EMAIL, email_verified: true })
      );

      await assertFails(setDoc(doc(alice, 'admins/alice'), { role: 'admin', grantedAt: serverTimestamp() }));
      await assertSucceeds(setDoc(doc(superAdmin, 'admins/admin-1'), { role: 'admin', grantedAt: serverTimestamp() }));
      await assertSucceeds(getDoc(doc(superAdmin, 'admins/admin-1')));
    });
  }
);

describe.skipIf(!HAS_EMULATOR)(
  `DRAFT_firestore.rules Full Security Matrix (Emulator · ${NAMED_DATABASE_ID})`,
  () => {
    let testEnv: RulesTestEnvironment;

    beforeAll(async () => {
      const rules = fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');
      testEnv = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        firestore: { rules },
      });

      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = getDb(ctx);
        const now = Timestamp.now();

        // Admin marker
        await setDoc(doc(db, 'admins/staff-admin'), { role: 'admin', grantedAt: now });

        // Users
        await setDoc(doc(db, 'users/alice'), {
          uid: 'alice',
          email: 'alice@example.com',
          displayName: 'Alice',
          photoURL: '',
          provider: 'google',
          role: 'member',
          phone: '',
          companyName: 'Org A',
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'users/bob'), {
          uid: 'bob',
          email: 'bob@example.com',
          displayName: 'Bob',
          photoURL: '',
          provider: 'google',
          role: 'member',
          phone: '',
          companyName: 'Org B',
          createdAt: now,
          updatedAt: now,
        });

        // Organizations & Memberships
        await setDoc(doc(db, 'organizations/org-a'), {
          ownerUid: 'alice',
          name: 'Alpha Corp',
          email: 'alpha@example.com',
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'organizations/org-b'), {
          ownerUid: 'bob',
          name: 'Beta Corp',
          email: 'beta@example.com',
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'organizationMemberships/mem-alice-a'), {
          uid: 'alice',
          organizationId: 'org-a',
          role: 'organization_admin',
          status: 'active',
        });
        await setDoc(doc(db, 'organizationMemberships/mem-charlie-revoked'), {
          uid: 'charlie',
          organizationId: 'org-a',
          role: 'employee',
          status: 'revoked',
        });

        // Catalog
        await setDoc(doc(db, 'products/prd-public'), { name: 'Public Cloud', status: 'published' });
        await setDoc(doc(db, 'products/prd-draft'), { name: 'Internal Draft', status: 'draft' });
        await setDoc(doc(db, 'priceLists/pl-approved'), { tier: 'retail', status: 'approved' });
        await setDoc(doc(db, 'priceLists/pl-draft'), { tier: 'contract', status: 'draft' });
        await setDoc(doc(db, 'cmsItems/cms-pub'), { status: 'PUBLISHED', visibility: 'public' });
        await setDoc(doc(db, 'cmsItems/cms-priv'), { status: 'DRAFT', visibility: 'private' });

        // Orders & Quotes
        await setDoc(doc(db, 'orders/ord-alice'), {
          code: 'ORD-A001',
          ownerUid: 'alice',
          orderStatus: 'pending_review',
          paymentStatus: 'unpaid',
          totalFirstPayment: 500000,
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'orders/ord-bob'), {
          code: 'ORD-B001',
          ownerUid: 'bob',
          orderStatus: 'pending_review',
          paymentStatus: 'unpaid',
          totalFirstPayment: 900000,
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'quotes/qt-alice'), {
          code: 'QT-A001',
          ownerUid: 'alice',
          title: 'Cloud Quote',
          customerEmail: 'alice@example.com',
          status: 'requested',
          totalAmount: 1000000,
          createdAt: now,
          updatedAt: now,
        });

        // Finance & Audit
        await setDoc(doc(db, 'commissionEntries/comm-partner-a'), {
          partnerOwnerUid: 'partner-a',
          amount: 250000,
          status: 'approved',
        });
        await setDoc(doc(db, 'partnerLedger/led-partner-a'), {
          partnerOwnerUid: 'partner-a',
          balanceDelta: 250000,
        });
        await setDoc(doc(db, 'settlementStatements/stmt-partner-a'), {
          partnerOwnerUid: 'partner-a',
          total: 250000,
        });
        await setDoc(doc(db, 'auditLogs/log-1'), {
          actorUid: 'staff-admin',
          action: 'RULE_CHECK',
          createdAt: now,
        });
        await setDoc(doc(db, 'idempotencyKeys/idem-1'), { state: 'LOCKED' });

        // V3.9.5 Payment, Finance & Reconciliation seed records
        await setDoc(doc(db, 'paymentIntents/pi-alice'), {
          customerId: 'alice',
          organizationId: 'org-a',
          amountMinor: 500000,
          currency: 'VND',
          status: 'PENDING_PAYMENT',
        });
        await setDoc(doc(db, 'paymentIntents/pi-bob'), {
          customerId: 'bob',
          organizationId: 'org-b',
          amountMinor: 900000,
          currency: 'VND',
          status: 'PENDING_PAYMENT',
        });
        await setDoc(doc(db, 'paymentTransactions/tx-alice'), {
          customerId: 'alice',
          amountMinor: 500000,
          currency: 'VND',
        });
        await setDoc(doc(db, 'refundRequests/ref-alice'), {
          requestedByUid: 'alice',
          amountMinor: 100000,
          status: 'REQUESTED',
        });
        await setDoc(doc(db, 'financialJournalEntries/je-1'), {
          currency: 'VND',
          debitMinor: 500000,
          creditMinor: 500000,
        });
        await setDoc(doc(db, 'financialAuditLogs/fa-1'), {
          action: 'PAYMENT_WEBHOOK_VERIFIED',
          createdAt: now,
        });
        await setDoc(doc(db, 'creditPolicies/cp-org-a'), {
          organizationId: 'org-a',
          creditLimitMinor: 10000000,
        });
      });
    });

    afterAll(async () => {
      await testEnv.cleanup();
    });

    it('1. Guest access: allows only public catalog/CMS and blocks all private collections', async () => {
      const guest = getDb(testEnv.unauthenticatedContext());
      await assertSucceeds(getDoc(doc(guest, 'products/prd-public')));
      await assertSucceeds(getDoc(doc(guest, 'priceLists/pl-approved')));
      await assertSucceeds(getDoc(doc(guest, 'cmsItems/cms-pub')));

      await assertFails(getDoc(doc(guest, 'products/prd-draft')));
      await assertFails(getDoc(doc(guest, 'priceLists/pl-draft')));
      await assertFails(getDoc(doc(guest, 'cmsItems/cms-priv')));
      await assertFails(getDoc(doc(guest, 'users/alice')));
      await assertFails(getDoc(doc(guest, 'orders/ord-alice')));
      await assertFails(getDoc(doc(guest, 'organizations/org-a')));
      await assertFails(getDoc(doc(guest, 'auditLogs/log-1')));
      await assertFails(getDoc(doc(guest, 'commissionEntries/comm-partner-a')));
      await assertFails(getDoc(doc(guest, 'idempotencyKeys/idem-1')));
    });

    it('2. Customer ownership: owner reads own orders/quotes and cannot forge paid status or read others', async () => {
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      await assertSucceeds(getDoc(doc(alice, 'orders/ord-alice')));
      await assertSucceeds(getDoc(doc(alice, 'quotes/qt-alice')));
      await assertFails(getDoc(doc(alice, 'orders/ord-bob')));
      await assertFails(getDocs(collection(alice, 'orders')));
      await assertSucceeds(
        getDocs(query(collection(alice, 'orders'), where('ownerUid', '==', 'alice')))
      );

      // Cannot create pre-paid order
      await assertFails(
        setDoc(doc(alice, 'orders/ord-forged'), {
          code: 'ORD-F001',
          ownerUid: 'alice',
          orderStatus: 'confirmed',
          paymentStatus: 'paid',
          totalFirstPayment: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      // Can create valid pending_review/unpaid order for self
      await assertSucceeds(
        setDoc(doc(alice, 'orders/ord-valid-new'), {
          code: 'ORD-V001',
          ownerUid: 'alice',
          orderStatus: 'pending_review',
          paymentStatus: 'unpaid',
          totalFirstPayment: 500000,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      // Cannot update order after creation
      await assertFails(
        updateDoc(doc(alice, 'orders/ord-alice'), {
          paymentStatus: 'paid',
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('3 & 4. Organization membership & org-specific roles: strictly server/superAdmin managed', async () => {
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      const staffAdmin = getDb(
        testEnv.authenticatedContext('staff-admin', { email: 'staff@nexoone.asia', email_verified: true })
      );
      const superAdmin = getDb(
        testEnv.authenticatedContext('super', { email: SUPER_ADMIN_EMAIL, email_verified: true })
      );

      await assertSucceeds(getDoc(doc(alice, 'organizations/org-a')));
      await assertSucceeds(getDoc(doc(alice, 'organizationMemberships/mem-alice-a')));
      await assertFails(
        updateDoc(doc(alice, 'organizationMemberships/mem-alice-a'), { role: 'super_admin' })
      );
      await assertFails(
        setDoc(doc(staffAdmin, 'organizationMemberships/mem-staff-new'), {
          uid: 'bob',
          organizationId: 'org-a',
          role: 'organization_admin',
          status: 'active',
        })
      );
      await assertSucceeds(
        setDoc(doc(superAdmin, 'organizationMemberships/mem-super-new'), {
          uid: 'bob',
          organizationId: 'org-b',
          role: 'organization_admin',
          status: 'active',
        })
      );
    });

    it('5. Revoked membership: revoked member cannot self-reactivate or read organization', async () => {
      const charlie = getDb(
        testEnv.authenticatedContext('charlie', { email: 'charlie@example.com', email_verified: true })
      );
      await assertSucceeds(getDoc(doc(charlie, 'organizationMemberships/mem-charlie-revoked')));
      await assertFails(
        updateDoc(doc(charlie, 'organizationMemberships/mem-charlie-revoked'), { status: 'active' })
      );
      await assertFails(getDoc(doc(charlie, 'organizations/org-a')));
    });

    it('6. Cross-tenant isolation: org-a owner cannot read or mutate org-b resources', async () => {
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      await assertFails(getDoc(doc(alice, 'organizations/org-b')));
      await assertFails(
        updateDoc(doc(alice, 'organizations/org-b'), { name: 'Hijacked', updatedAt: serverTimestamp() })
      );
      await assertFails(getDoc(doc(alice, 'organizationMemberships/mem-charlie-revoked')));
    });

    it('7. Published vs private catalog: regular users cannot read draft catalog or write any catalog', async () => {
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      const staffAdmin = getDb(
        testEnv.authenticatedContext('staff-admin', { email: 'staff@nexoone.asia', email_verified: true })
      );

      await assertSucceeds(getDoc(doc(alice, 'products/prd-public')));
      await assertFails(getDoc(doc(alice, 'products/prd-draft')));
      await assertFails(setDoc(doc(alice, 'products/prd-hack'), { name: 'Hack', status: 'published' }));
      await assertFails(updateDoc(doc(alice, 'priceLists/pl-approved'), { status: 'draft' }));
      await assertSucceeds(getDoc(doc(staffAdmin, 'products/prd-draft')));
      await assertSucceeds(getDoc(doc(staffAdmin, 'priceLists/pl-draft')));
      await assertSucceeds(setDoc(doc(staffAdmin, 'products/prd-admin-new'), { name: 'New', status: 'draft' }));
    });

    it('8 & 9. Unauthorized writes, finance ledger, and immutable audit log protection', async () => {
      const partnerA = getDb(
        testEnv.authenticatedContext('partner-a', { email: 'pa@example.com', email_verified: true })
      );
      const partnerB = getDb(
        testEnv.authenticatedContext('partner-b', { email: 'pb@example.com', email_verified: true })
      );
      const staffAdmin = getDb(
        testEnv.authenticatedContext('staff-admin', { email: 'staff@nexoone.asia', email_verified: true })
      );
      const superAdmin = getDb(
        testEnv.authenticatedContext('super', { email: SUPER_ADMIN_EMAIL, email_verified: true })
      );

      // Partner isolation & zero client writes on financial collections
      await assertSucceeds(getDoc(doc(partnerA, 'commissionEntries/comm-partner-a')));
      await assertSucceeds(getDoc(doc(partnerA, 'partnerLedger/led-partner-a')));
      await assertSucceeds(getDoc(doc(partnerA, 'settlementStatements/stmt-partner-a')));
      await assertFails(getDoc(doc(partnerB, 'commissionEntries/comm-partner-a')));
      await assertFails(
        updateDoc(doc(partnerA, 'commissionEntries/comm-partner-a'), { amount: 999999999 })
      );
      await assertFails(
        setDoc(doc(superAdmin, 'commissionEntries/comm-manual'), {
          partnerOwnerUid: 'partner-a',
          amount: 1000,
          status: 'paid',
        })
      );
      await assertFails(setDoc(doc(superAdmin, 'partnerLedger/led-manual'), { amount: 1000 }));
      await assertFails(setDoc(doc(superAdmin, 'settlementStatements/stmt-manual'), { total: 1000 }));

      // Server-internal collections denied to everyone including superAdmin
      await assertFails(getDoc(doc(superAdmin, 'idempotencyKeys/idem-1')));
      await assertFails(setDoc(doc(superAdmin, 'counters/orders'), { value: 1 }));
      await assertFails(setDoc(doc(superAdmin, 'orderEvents/ev-1'), { type: 'paid' }));

      // Audit logs: append-only for admins; immutable (no update/delete even for superAdmin)
      await assertFails(getDoc(doc(partnerA, 'auditLogs/log-1')));
      await assertSucceeds(getDoc(doc(staffAdmin, 'auditLogs/log-1')));
      await assertSucceeds(
        setDoc(doc(staffAdmin, 'auditLogs/log-2'), {
          actorUid: 'staff-admin',
          action: 'ORDER_REVIEWED',
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(updateDoc(doc(superAdmin, 'auditLogs/log-1'), { action: 'TAMPERED' }));
      await assertFails(deleteDoc(doc(superAdmin, 'auditLogs/log-1')));
    });

    it('10. V3.9.5 payment, journal, refund, and financialAuditLogs are strictly server-controlled', async () => {
      const guest = getDb(testEnv.unauthenticatedContext());
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      const bob = getDb(
        testEnv.authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
      );
      const staffAdmin = getDb(
        testEnv.authenticatedContext('staff-admin', { email: 'staff@nexoone.asia', email_verified: true })
      );
      const superAdmin = getDb(
        testEnv.authenticatedContext('super', { email: SUPER_ADMIN_EMAIL, email_verified: true })
      );

      // Guests blocked from all payment/finance collections
      await assertFails(getDoc(doc(guest, 'paymentIntents/pi-alice')));
      await assertFails(getDoc(doc(guest, 'financialJournalEntries/je-1')));
      await assertFails(getDoc(doc(guest, 'financialAuditLogs/fa-1')));
      await assertFails(getDoc(doc(guest, 'refundRequests/ref-alice')));
      await assertFails(setDoc(doc(guest, 'paymentIntents/pi-guest'), { customerId: 'guest' }));

      // Customers read only own intents/tx/refunds; isolated from other users and internal finance tables
      await assertSucceeds(getDoc(doc(alice, 'paymentIntents/pi-alice')));
      await assertSucceeds(getDoc(doc(alice, 'paymentTransactions/tx-alice')));
      await assertSucceeds(getDoc(doc(alice, 'refundRequests/ref-alice')));
      await assertFails(getDoc(doc(bob, 'paymentIntents/pi-alice')));
      await assertFails(getDoc(doc(alice, 'paymentIntents/pi-bob')));
      await assertFails(getDoc(doc(alice, 'financialJournalEntries/je-1')));
      await assertFails(getDoc(doc(alice, 'financialAuditLogs/fa-1')));
      await assertFails(getDoc(doc(alice, 'creditPolicies/cp-org-a')));

      // Customers CANNOT write/forge payment records
      await assertFails(
        setDoc(doc(alice, 'paymentIntents/pi-fake'), { customerId: 'alice', status: 'PAID' })
      );
      await assertFails(
        updateDoc(doc(alice, 'paymentIntents/pi-alice'), { status: 'PAID' })
      );
      await assertFails(
        setDoc(doc(alice, 'paymentTransactions/tx-fake'), { customerId: 'alice', amountMinor: 0 })
      );
      await assertFails(
        setDoc(doc(alice, 'refundRequests/ref-fake'), { requestedByUid: 'alice', status: 'APPROVED' })
      );
      await assertFails(
        setDoc(doc(alice, 'creditPolicies/cp-fake'), { organizationId: 'org-a', creditLimitMinor: 999999999 })
      );

      // Even admins & superAdmins can read journals/audit logs but CANNOT mutate/delete them
      await assertSucceeds(getDoc(doc(staffAdmin, 'financialJournalEntries/je-1')));
      await assertSucceeds(getDoc(doc(staffAdmin, 'financialAuditLogs/fa-1')));
      await assertFails(
        setDoc(doc(superAdmin, 'financialJournalEntries/je-manual'), { debitMinor: 1, creditMinor: 1 })
      );
      await assertFails(
        updateDoc(doc(superAdmin, 'financialJournalEntries/je-1'), { debitMinor: 0 })
      );
      await assertFails(deleteDoc(doc(superAdmin, 'financialJournalEntries/je-1')));
      await assertFails(
        setDoc(doc(superAdmin, 'financialAuditLogs/fa-manual'), { action: 'FORGED' })
      );
      await assertFails(
        updateDoc(doc(superAdmin, 'financialAuditLogs/fa-1'), { action: 'TAMPERED' })
      );
      await assertFails(deleteDoc(doc(superAdmin, 'financialAuditLogs/fa-1')));
    });

    it('11. V3.9.6 payment integrity collections (providerOrderCodes, refundEvidence, bankStatementTransactions, ecosystemConsents) deny client writes', async () => {
      const guest = getDb(testEnv.unauthenticatedContext());
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      const superAdmin = getDb(
        testEnv.authenticatedContext('super', { email: SUPER_ADMIN_EMAIL, email_verified: true })
      );

      await assertFails(getDoc(doc(guest, 'providerOrderCodes/PAYOS_live_123')));
      await assertFails(getDoc(doc(alice, 'providerOrderCodes/PAYOS_live_123')));
      await assertFails(getDoc(doc(superAdmin, 'providerOrderCodes/PAYOS_live_123')));
      await assertFails(setDoc(doc(superAdmin, 'providerOrderCodes/PAYOS_live_123'), { paymentIntentId: 'pi-1' }));

      await assertFails(setDoc(doc(alice, 'refundEvidence/ev-1'), { bankReference: 'FAKE' }));
      await assertFails(setDoc(doc(superAdmin, 'refundEvidence/ev-1'), { bankReference: 'MANUAL' }));
      await assertFails(setDoc(doc(alice, 'bankStatementTransactions/tx-1'), { amount: 1000 }));
      await assertFails(setDoc(doc(superAdmin, 'ecosystemConsents/bizbox_org-a'), { status: 'ACTIVE' }));
      await assertFails(setDoc(doc(alice, 'financeSummaries/vnd'), { verifiedCashCollected: 999999 }));
    });

    it('12. V3.9.7 financial integrity collections deny client writes and isolate obligationReservations completely', async () => {
      const guest = getDb(testEnv.unauthenticatedContext());
      const alice = getDb(
        testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      );
      const superAdmin = getDb(
        testEnv.authenticatedContext('super', { email: SUPER_ADMIN_EMAIL, email_verified: true })
      );

      await assertFails(getDoc(doc(guest, 'obligationReservations/LIVE_obl_1')));
      await assertFails(getDoc(doc(alice, 'obligationReservations/LIVE_obl_1')));
      await assertFails(getDoc(doc(superAdmin, 'obligationReservations/LIVE_obl_1')));
      await assertFails(setDoc(doc(superAdmin, 'obligationReservations/LIVE_obl_1'), { status: 'RELEASED' }));

      await assertFails(setDoc(doc(alice, 'providerVerifications/PAYOS_live_m1'), { verificationStatus: 'VERIFIED' }));
      await assertFails(setDoc(doc(superAdmin, 'providerVerifications/PAYOS_live_m1'), { verificationStatus: 'VERIFIED' }));
      await assertFails(setDoc(doc(alice, 'refundTransactions/ptx_rev_1'), { amount: 1000 }));
      await assertFails(setDoc(doc(superAdmin, 'reconciliationRecords/rec_1'), { status: 'APPROVED' }));
      await assertFails(setDoc(doc(alice, 'pilotParticipants/p1'), { active: true }));
    });
  }
);
