export interface DocsUser {
  email: string;
  name?: string;
  appId?: string;
  refCode?: string;
}

export interface DocsSession extends DocsUser {
  exp: number;
}

export interface DocsRefreshPayload {
  refreshToken: string;
  email: string;
  name?: string;
  appId?: string;
  refCode?: string;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'dyno_docs_session';
export const REFRESH_COOKIE_NAME = 'dyno_docs_refresh';

const DEFAULT_DEV_BACKEND = 'http://localhost:8080';
const DEFAULT_PROD_BACKEND = 'https://api.swatantra.co.in';
const DEFAULT_SESSION_SECRET = 'dynotools-docs-session-signing-secret-v1';

export function getEnvironmentMode(): 'production' | 'development' {
  return process.env.NODE_ENV === 'production' ? 'production' : 'development';
}

export function getBackendBaseUrl(): string {
  const explicit = process.env.BACKEND_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, '');
  }

  if (getEnvironmentMode() === 'production') {
    const prod = process.env.BACKEND_URL_PROD?.trim() || DEFAULT_PROD_BACKEND;
    return prod.replace(/\/+$/, '');
  }

  const dev = process.env.BACKEND_URL_DEV?.trim() || DEFAULT_DEV_BACKEND;
  return dev.replace(/\/+$/, '');
}

function getSigningSecret(): string {
  return process.env.AUTH_SECRET?.trim() || DEFAULT_SESSION_SECRET;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(usage: 'sign' | 'verify'): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(getSigningSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

export async function signPayload<T extends object>(payload: T): Promise<string> {
  const encoder = new TextEncoder();
  const dataPart = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey('sign');
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(dataPart));
  const sigPart = toBase64Url(new Uint8Array(signature));
  return `${dataPart}.${sigPart}`;
}

export async function verifyPayload<T extends { exp?: number }>(
  token: string | undefined | null
): Promise<T | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [dataPart, sigPart] = parts;
  if (!dataPart || !sigPart) return null;

  try {
    const encoder = new TextEncoder();
    const key = await getHmacKey('verify');
    const sigBytes = fromBase64Url(sigPart);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as unknown as BufferSource,
      encoder.encode(dataPart)
    );
    if (!valid) return null;

    const jsonBytes = fromBase64Url(dataPart);
    const decoded = JSON.parse(new TextDecoder().decode(jsonBytes)) as T;
    if (typeof decoded.exp === 'number' && decoded.exp <= Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function decodeJwtPayloadUnsafe(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split('.');
    if (parts.length < 2) return null;
    const jsonBytes = fromBase64Url(parts[1]);
    return JSON.parse(new TextDecoder().decode(jsonBytes)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function sanitizeCallbackUrl(raw?: string | null): string {
  if (!raw) return '/docs';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '/docs';
  }
  if (trimmed.startsWith('/signin') || trimmed.startsWith('/api/auth')) {
    return '/docs';
  }
  return trimmed;
}

export function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return false;
  }
}
