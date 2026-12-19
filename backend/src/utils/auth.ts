import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const DEV_FALLBACK_ACCESS_SECRET = 'kartochka-dev-access-secret-key-change-in-prod';
const DEV_FALLBACK_REFRESH_SECRET = 'kartochka-dev-refresh-secret-key-change-in-prod';

function getAccessSecret(): string {
  const configured = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_ACCESS_SECRET must be configured in production');
  }
  return DEV_FALLBACK_ACCESS_SECRET;
}

function getRefreshSecret(): string {
  const configured = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_REFRESH_SECRET must be configured in production');
  }
  return DEV_FALLBACK_REFRESH_SECRET;
}

export interface AccessTokenPayload {
  sub: number;
  email: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: number;
  familyId: string;
  jti: string;
  type: 'refresh';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(userId: number, email: string): string {
  return jwt.sign(
    { sub: userId, email, type: 'access' },
    getAccessSecret(),
    { expiresIn: '15m' },
  );
}

export function signRefreshToken(
  userId: number,
  familyId: string,
  jti: string = crypto.randomUUID(),
): string {
  return jwt.sign(
    { sub: userId, familyId, jti, type: 'refresh' },
    getRefreshSecret(),
    { expiresIn: '7d' },
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getAccessSecret()) as unknown as AccessTokenPayload;
    if (!decoded || decoded.type !== 'access' || typeof decoded.sub !== 'number') {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getRefreshSecret()) as unknown as RefreshTokenPayload;
    if (
      !decoded ||
      decoded.type !== 'refresh' ||
      typeof decoded.sub !== 'number' ||
      typeof decoded.familyId !== 'string'
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
