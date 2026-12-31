/**
 * Authorization middleware.
 *
 * Roles are resolved from the database (public.users), never from the JWT:
 * user_metadata is client-writable and must not be trusted for authorization.
 * The service-role client bypasses RLS for this lookup; regular users cannot
 * change their own role because public.users has RLS enabled with only a
 * SELECT policy, plus a trigger that rejects role changes made outside the
 * service role (see backend/src/database/001_auth_hardening.sql).
 */
import type { Request, Response, NextFunction } from 'express';
import { supabase } from '../config/database.js';

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res
        .status(401)
        .json({ success: false, error: 'Authentication required' });
      return;
    }

    const { data, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', req.user.id)
      .single();

    if (error || !data) {
      // Deny by default: no mirrored profile row or lookup failure.
      console.error(
        `requireAdmin: role lookup failed for user ${req.user.id}`,
        error?.message
      );
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    if (data.role !== 'ADMIN') {
      res
        .status(403)
        .json({ success: false, error: 'Admin access required' });
      return;
    }

    next();
  } catch (err) {
    next(err);
  }
}
