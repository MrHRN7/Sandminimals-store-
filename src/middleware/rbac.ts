import type { NextFunction, Response } from 'express';
import { getOrCreateUser } from '../db/queries.ts';
import type { AdminRole } from '../db/schema.ts';
import { requireAuth, type AuthRequest } from './auth.ts';

export type AdminPermission =
  | 'overview:read'
  | 'products:read'
  | 'products:write'
  | 'orders:read'
  | 'orders:write'
  | 'orders:fulfill'
  | 'orders:cancel'
  | 'rma:read'
  | 'rma:write'
  | 'customers:read'
  | 'customers:write'
  | 'promotions:read'
  | 'promotions:write'
  | 'cms:read'
  | 'cms:write'
  | 'reports:read'
  | 'audit:read'
  | 'roles:manage'
  | 'settings:write';

export const ADMIN_ROLES: ReadonlyArray<Exclude<AdminRole, 'customer'>> = [
  'owner',
  'sales_manager',
  'warehouse',
  'support',
];

export const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<AdminPermission>> = {
  customer: new Set(),
  owner: new Set<AdminPermission>([
    'overview:read',
    'products:read',
    'products:write',
    'orders:read',
    'orders:write',
    'orders:fulfill',
    'orders:cancel',
    'rma:read',
    'rma:write',
    'customers:read',
    'customers:write',
    'promotions:read',
    'promotions:write',
    'cms:read',
    'cms:write',
    'reports:read',
    'audit:read',
    'roles:manage',
    'settings:write',
  ]),
  sales_manager: new Set<AdminPermission>([
    'overview:read',
    'products:read',
    'products:write',
    'orders:read',
    'orders:write',
    'orders:cancel',
    'rma:read',
    'rma:write',
    'customers:read',
    'customers:write',
    'promotions:read',
    'promotions:write',
    'cms:read',
    'cms:write',
    'reports:read',
  ]),
  warehouse: new Set<AdminPermission>([
    'overview:read',
    'products:read',
    'orders:read',
    'orders:fulfill',
    'rma:read',
  ]),
  support: new Set<AdminPermission>([
    'overview:read',
    'orders:read',
    'rma:read',
    'rma:write',
    'customers:read',
    'customers:write',
    'cms:read',
    'cms:write',
  ]),
};

export interface AdminUserContext {
  id: number;
  uid: string;
  email: string;
  fullName: string | null;
  role: Exclude<AdminRole, 'customer'>;
  permissions: AdminPermission[];
}

export interface AdminRequest extends AuthRequest {
  adminUser?: AdminUserContext;
}

export function isStaffRole(role: string): role is Exclude<AdminRole, 'customer'> {
  return (ADMIN_ROLES as ReadonlyArray<string>).includes(role);
}

export function hasPermission(role: string, perm: AdminPermission): boolean {
  const safeRole = isStaffRole(role) ? role : 'customer';
  return ROLE_PERMISSIONS[safeRole].has(perm);
}

export function maskPhone(phone: string | null | undefined, canSeeFull: boolean): string {
  if (!phone) return '—';
  if (canSeeFull) return phone;
  if (phone.length < 7) return '***';
  return `${phone.slice(0, 4)}***${phone.slice(-3)}`;
}

export function maskEmail(email: string | null | undefined, canSeeFull: boolean): string {
  if (!email) return '—';
  if (canSeeFull) return email;
  const [local, domain] = email.split('@');
  if (!domain || !local) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
}

export async function requireAdmin(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  await requireAuth(req, res, async () => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const name = typeof req.user!.name === 'string' ? req.user!.name : null;
      const user = await getOrCreateUser(uid, email, name);

      // Promote configured owner email only when Firebase reports email_verified === true
      const ownerEmail = (process.env['ADMIN_OWNER_EMAIL'] || 'hrn.master22@gmail.com')
        .trim()
        .toLowerCase();
      let effectiveRole = user.role;
      if (
        effectiveRole !== 'owner' &&
        email &&
        email.toLowerCase() === ownerEmail &&
        req.user?.email_verified === true
      ) {
        const { db } = await import('../db/index.ts');
        const { users } = await import('../db/schema.ts');
        const { eq } = await import('drizzle-orm');
        await db.update(users).set({ role: 'owner' }).where(eq(users.id, user.id));
        effectiveRole = 'owner';
      }

      if (!isStaffRole(effectiveRole)) {
        res.status(403).json({
          error: 'شما دسترسی ورود به پنل مدیریت را ندارید.',
        });
        return;
      }

      req.adminUser = {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        role: effectiveRole,
        permissions: Array.from(ROLE_PERMISSIONS[effectiveRole]),
      };
      next();
    } catch (error) {
      console.error('Admin auth guard error:', error);
      res.status(500).json({ error: 'خطا در بررسی سطح دسترسی.' });
    }
  });
}

export function requirePermission(permission: AdminPermission) {
  return (req: AdminRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      res.status(401).json({ error: 'احراز هویت مدیریت انجام نشده است.' });
      return;
    }
    if (!ROLE_PERMISSIONS[req.adminUser.role].has(permission)) {
      res.status(403).json({ error: 'نقش کاربری شما مجاز به انجام این عملیات نیست.' });
      return;
    }
    next();
  };
}
