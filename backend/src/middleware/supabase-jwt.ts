/**
 * Supabase JWT verification using the JWKS discovery URL and jose.
 *
 * Security contract:
 * - SUPABASE_URL and SUPABASE_JWKS_URL are REQUIRED — no hardcoded fallbacks,
 *   so a misconfigured deployment fails fast instead of trusting another origin.
 * - Tokens must be ES256-signed (Supabase asymmetric signing keys), issued by
 *   this project's auth server, and intended for authenticated end users.
 * - Authorization roles are NEVER read from the token: user_metadata is
 *   client-writable. Role decisions are made server-side (see auth.ts).
 */
import { jwtVerify, createRemoteJWKSet, JWTPayload } from 'jose';
import { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from '../types/index.js';

// Load backend/.env explicitly so this module is safe regardless of import order.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

// Expected Supabase JWT payload structure (no 'any').
export interface SupabaseJwtPayload extends JWTPayload {
  sub: string; // user id
  email?: string;
  phone?: string;
  user_metadata?: {
    name?: string;
    [key: string]: unknown;
  };
}

// Extend Express Request to include the authenticated user.
declare module 'express-serve-static-core' {
  interface Request {
    user?: User;
  }
}

const SUPABASE_URL = process.env.SUPABASE_URL;
const JWKS_URL = process.env.SUPABASE_JWKS_URL;

if (!SUPABASE_URL || !JWKS_URL) {
  throw new Error(
    'Missing SUPABASE_URL or SUPABASE_JWKS_URL environment variable — JWT verification cannot start safely.'
  );
}

// Supabase access tokens are issued by this project's own auth server.
const EXPECTED_ISSUER = `${SUPABASE_URL.replace(/\/+$/, '')}/auth/v1`;
const JWKS = createRemoteJWKSet(new URL(JWKS_URL));

export async function verifySupabaseJWT(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res
        .status(401)
        .json({ success: false, error: 'Access token required' });
    }

    // Verifies signature, issuer, and audience before trusting any claims.
    const { payload } = await jwtVerify(token, JWKS, {
      algorithms: ['ES256'],
      issuer: EXPECTED_ISSUER,
      audience: 'authenticated',
    });

    const supabasePayload = payload as SupabaseJwtPayload;

    const user: User = {
      id: supabasePayload.sub,
      email: supabasePayload.email || '',
      // Display name only — never used for authorization.
      name: supabasePayload.user_metadata?.name || '',
      // Placeholder; authorization roles are resolved from the database.
      role: 'USER',
      createdAt: '', // Not available in JWT; fetched from DB if needed.
      updatedAt: '', // Not available in JWT; fetched from DB if needed.
    };
    req.user = user;
    next();
    return;
  } catch {
    return res
      .status(401)
      .json({ success: false, error: 'Invalid or expired token' });
  }
}
