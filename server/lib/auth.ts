import type { Request } from 'express';
import { AppError } from './errors.js';
import { getAdminAuth, getAdminDb } from './firebaseAdmin.js';
import { hasPermission, normalizeRole, type BusinessRole, type Permission } from './permissions.js';

const SUPER_ADMIN_EMAILS = new Set([
  'taminhnghia.com@gmail.com',
  'unicoffee.vn@gmail.com',
]);

export interface AuthenticatedActor {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  role: BusinessRole;
  isSuperAdmin: boolean;
  isAuthenticated: boolean;
  organizationId: string | null;
  status?: 'active' | 'disabled' | 'suspended';
  orgRole?: string | null;
  orgRoles?: Record<string, string>;
  orgMembershipStatuses?: Record<string, 'active' | 'revoked' | 'suspended' | 'invited' | 'expired'>;
  memberOrgIds?: string[];
  partnerIds?: string[];
  partnerMembershipStatuses?: Record<string, 'active' | 'revoked' | 'suspended' | 'expired'>;
}

export const GUEST_ACTOR: AuthenticatedActor = {
  uid: '',
  email: '',
  emailVerified: false,
  displayName: 'Guest',
  role: 'guest',
  isSuperAdmin: false,
  isAuthenticated: false,
  organizationId: null,
  status: 'active',
  orgRole: null,
  orgRoles: {},
  orgMembershipStatuses: {},
  memberOrgIds: [],
  partnerIds: [],
  partnerMembershipStatuses: {},
};

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length >= 20 && token.length <= 4096 ? token : null;
}

export async function resolveActor(req: Request): Promise<AuthenticatedActor> {
  const token = extractBearerToken(req);
  if (!token) return GUEST_ACTOR;

  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    throw new AppError(
      503,
      'SERVER_DB_NOT_CONFIGURED',
      'Xác thực phiên đăng nhập máy chủ chưa sẵn sàng trên môi trường này.'
    );
  }

  let decoded: Awaited<ReturnType<typeof adminAuth.verifyIdToken>>;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch {
    throw new AppError(401, 'UNAUTHENTICATED', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
  }

  const email = (decoded.email || '').trim().toLowerCase();
  const emailVerified = Boolean(decoded.email_verified);
  const isSuperAdmin = emailVerified && SUPER_ADMIN_EMAILS.has(email);

  let role: BusinessRole = isSuperAdmin ? 'super_admin' : 'individual_customer';
  let displayName = (decoded.name as string | undefined) || email.split('@')[0] || 'Member';
  let organizationId: string | null = null;
  let orgRole: string | null = null;
  let accountStatus: 'active' | 'disabled' | 'suspended' = 'active';
  const orgRoles: Record<string, string> = {};
  const orgMembershipStatuses: Record<string, 'active' | 'revoked' | 'suspended' | 'invited' | 'expired'> = {};
  const memberOrgIds: string[] = [];
  const partnerIds: string[] = [];
  const partnerMembershipStatuses: Record<string, 'active' | 'revoked' | 'suspended' | 'expired'> = {};

  const db = getAdminDb();
  if (db) {
    try {
      const [userSnap, adminSnap, orgMemSnap, partnerMemSnap] = await Promise.all([
        db.collection('users').doc(decoded.uid).get(),
        db.collection('admins').doc(decoded.uid).get(),
        db.collection('organizationMemberships').where('uid', '==', decoded.uid).limit(50).get(),
        db.collection('partnerMemberships').where('uid', '==', decoded.uid).limit(50).get(),
      ]);

      if (userSnap.exists) {
        const u = userSnap.data() || {};
        if (u.disabled === true || u.status === 'disabled' || u.status === 'suspended') {
          accountStatus = u.status === 'suspended' ? 'suspended' : 'disabled';
          throw new AppError(403, 'FORBIDDEN', 'Tài khoản của bạn đã bị tạm khóa.');
        }
        if (typeof u.displayName === 'string' && u.displayName.trim()) {
          displayName = u.displayName.trim();
        }
        if (typeof u.organizationId === 'string' && u.organizationId.trim()) {
          organizationId = u.organizationId.trim();
        }
        if (typeof u.orgRole === 'string' && u.orgRole.trim()) {
          orgRole = u.orgRole.trim().toLowerCase();
        }
        if (!isSuperAdmin && typeof u.role === 'string') {
          role = normalizeRole(u.role);
        }
      }

      // Per-organization role & membership status map (strict fail-closed — missing/unknown !== active)
      for (const d of orgMemSnap.docs) {
        const m = d.data() || {};
        if (typeof m.organizationId !== 'string' || !m.organizationId.trim()) continue;
        const oid = m.organizationId.trim();
        const rawStatus = typeof m.status === 'string' ? m.status.trim().toLowerCase() : '';
        const memStatus: 'active' | 'revoked' | 'suspended' | 'invited' | 'expired' =
          rawStatus === 'active'
            ? 'active'
            : rawStatus === 'suspended' || rawStatus === 'invited' || rawStatus === 'expired'
              ? rawStatus
              : 'revoked';
        orgMembershipStatuses[oid] = memStatus;

        if (memStatus === 'active') {
          if (!memberOrgIds.includes(oid)) memberOrgIds.push(oid);
          const scopedRole = typeof m.role === 'string' ? m.role.trim().toLowerCase() : '';
          if (scopedRole) {
            orgRoles[oid] = scopedRole;
          }
        }
      }

      // Primary organizationId MUST come from a verified active membership (never blind legacy fallback)
      if (organizationId && orgMembershipStatuses[organizationId] === 'active') {
        orgRole = orgRoles[organizationId] || null;
      } else {
        organizationId = memberOrgIds[0] || null;
        orgRole = organizationId ? orgRoles[organizationId] || null : null;
      }

      // Partner membership verification (strict fail-closed — active only)
      for (const d of partnerMemSnap.docs) {
        const m = d.data() || {};
        if (typeof m.partnerId !== 'string' || !m.partnerId.trim()) continue;
        const pid = m.partnerId.trim();
        const rawPStatus = typeof m.status === 'string' ? m.status.trim().toLowerCase() : '';
        const pStatus: 'active' | 'revoked' | 'suspended' | 'expired' =
          rawPStatus === 'active'
            ? 'active'
            : rawPStatus === 'suspended' || rawPStatus === 'expired'
              ? rawPStatus
              : 'revoked';
        partnerMembershipStatuses[pid] = pStatus;
        if (pStatus === 'active' && !partnerIds.includes(pid)) {
          partnerIds.push(pid);
        }
      }

      if (!isSuperAdmin && adminSnap.exists) {
        const adminData = adminSnap.data() || {};
        const adminRole = normalizeRole(adminData.role || 'system_admin');
        if (adminRole !== 'guest') role = adminRole;
      }
    } catch (err) {
      if (err instanceof AppError) throw err;
      // Preserve verified token identity even if Firestore IAM isn't granted on Starter Tier.
    }
  }

  return {
    uid: decoded.uid,
    email,
    emailVerified,
    displayName,
    role,
    isSuperAdmin,
    isAuthenticated: true,
    organizationId,
    status: accountStatus,
    orgRole,
    orgRoles,
    orgMembershipStatuses,
    memberOrgIds,
    partnerIds,
    partnerMembershipStatuses,
  };
}

export async function requireAuth(req: Request): Promise<AuthenticatedActor> {
  const actor = await resolveActor(req);
  if (!actor.isAuthenticated) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để thực hiện thao tác này.');
  }
  return actor;
}

export function requirePermission(actor: AuthenticatedActor, permission: Permission): void {
  if (!actor.isAuthenticated) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để thực hiện thao tác này.');
  }
  if (!hasPermission(actor.role, permission)) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
  }
}
