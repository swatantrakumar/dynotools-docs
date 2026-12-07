import { NextResponse } from 'next/server';
import {
  DocsRefreshPayload,
  DocsSession,
  DocsUser,
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  decodeJwtPayloadUnsafe,
  isHttpsRequest,
  signPayload,
} from './auth';

const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

export function encodeBackendPayload(payload: object): string {
  return Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64');
}

export function extractRefreshTokenCookie(response: Response): string | null {
  const headersAny = response.headers as unknown as {
    getSetCookie?: () => string[];
  };
  const setCookies =
    typeof headersAny.getSetCookie === 'function'
      ? headersAny.getSetCookie()
      : response.headers.get('set-cookie')
        ? [response.headers.get('set-cookie') as string]
        : [];

  for (const cookieStr of setCookies) {
    const match = cookieStr.match(/(?:^|,\s*)refreshToken=([^;]+)/i);
    if (match && match[1]) {
      return decodeURIComponent(match[1].trim());
    }
  }
  return null;
}

export async function fetchUserProfile(
  backendUrl: string,
  accessToken: string,
  fallbackEmail: string
): Promise<DocsUser> {
  try {
    const res = await fetch(`${backendUrl}/rest/user/utvn/v2/null`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ key: accessToken }),
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });

    if (res.ok) {
      const data = (await res.json()) as {
        user?: {
          email?: string;
          name?: string;
          appId?: string;
          refCode?: string;
        } | null;
      };
      if (data?.user) {
        return {
          email: data.user.email || fallbackEmail,
          name: data.user.name || undefined,
          appId: data.user.appId || undefined,
          refCode: data.user.refCode || undefined,
        };
      }
    }
  } catch {
    // Non-fatal: JWT from signIn is already authoritative; fall back to JWT claims.
  }

  const jwtClaims = decodeJwtPayloadUnsafe(accessToken);
  const emailFromJwt =
    typeof jwtClaims?.email === 'string' ? jwtClaims.email : fallbackEmail;

  return { email: emailFromJwt };
}

export async function attachSessionCookies(
  req: Request,
  res: NextResponse,
  params: {
    accessToken: string;
    expiresInSeconds?: number;
    user: DocsUser;
    refreshToken?: string | null;
  }
): Promise<void> {
  const expiresIn =
    typeof params.expiresInSeconds === 'number' && params.expiresInSeconds > 0
      ? params.expiresInSeconds
      : 900;
  const secure = isHttpsRequest(req);

  const sessionPayload: DocsSession = {
    email: params.user.email,
    name: params.user.name,
    appId: params.user.appId,
    refCode: params.user.refCode,
    exp: Date.now() + expiresIn * 1000,
  };

  const signedSession = await signPayload(sessionPayload);
  res.cookies.set(SESSION_COOKIE_NAME, signedSession, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: expiresIn,
  });

  if (params.refreshToken) {
    const refreshPayload: DocsRefreshPayload = {
      refreshToken: params.refreshToken,
      email: params.user.email,
      name: params.user.name,
      appId: params.user.appId,
      refCode: params.user.refCode,
      exp: Date.now() + SEVEN_DAYS_SECONDS * 1000,
    };
    const signedRefresh = await signPayload(refreshPayload);
    res.cookies.set(REFRESH_COOKIE_NAME, signedRefresh, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: SEVEN_DAYS_SECONDS,
    });
  }
}

export function clearAuthCookies(req: Request, res: NextResponse): void {
  const secure = isHttpsRequest(req);
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  res.cookies.set(REFRESH_COOKIE_NAME, '', {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function finalizeBackendAuthResponse(
  req: Request,
  backendUrl: string,
  backendRes: Response,
  data: Record<string, unknown>,
  userId: string
): Promise<NextResponse> {
  if (data.message === 'two_factor') {
    return NextResponse.json(
      { status: 'two_factor', userId },
      { status: 200 }
    );
  }

  if (typeof data.token === 'string' && data.token.length > 0) {
    const accessToken = data.token;
    const expiresIn =
      typeof data.expiresIn === 'number' ? data.expiresIn : 900;
    const refreshToken = extractRefreshTokenCookie(backendRes);
    const user = await fetchUserProfile(backendUrl, accessToken, userId);

    const response = NextResponse.json(
      {
        status: 'success',
        user,
        message: typeof data.message === 'string' ? data.message : undefined,
      },
      { status: 200 }
    );

    await attachSessionCookies(req, response, {
      accessToken,
      expiresInSeconds: expiresIn,
      user,
      refreshToken,
    });
    return response;
  }

  const status = backendRes.ok ? 401 : backendRes.status || 400;
  const errorMessage =
    typeof data.message === 'string' && data.message
      ? data.message
      : data.error === 'not_confirmed'
        ? 'User has not been verified.'
        : 'Invalid credentials.';

  return NextResponse.json(
    {
      status: 'error',
      message: errorMessage,
      wrongLoginAttempt:
        typeof data.wrongLoginAttempt === 'number' ? data.wrongLoginAttempt : 0,
    },
    { status }
  );
}

export async function refreshWithBackend(
  backendUrl: string,
  refreshPayload: DocsRefreshPayload
): Promise<{
  ok: boolean;
  accessToken?: string;
  expiresIn?: number;
  refreshToken?: string | null;
  user?: DocsUser;
}> {
  try {
    const backendRes = await fetch(`${backendUrl}/rest/login/refreshToken`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `refreshToken=${encodeURIComponent(refreshPayload.refreshToken)}`,
      },
      body: JSON.stringify({ refreshToken: refreshPayload.refreshToken }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });

    if (!backendRes.ok) {
      return { ok: false };
    }

    const data = (await backendRes.json()) as {
      token?: string;
      expiresIn?: number;
    };
    if (!data?.token) {
      return { ok: false };
    }

    const rotatedRefresh =
      extractRefreshTokenCookie(backendRes) || refreshPayload.refreshToken;

    return {
      ok: true,
      accessToken: data.token,
      expiresIn: typeof data.expiresIn === 'number' ? data.expiresIn : 900,
      refreshToken: rotatedRefresh,
      user: {
        email: refreshPayload.email,
        name: refreshPayload.name,
        appId: refreshPayload.appId,
        refCode: refreshPayload.refCode,
      },
    };
  } catch {
    return { ok: false };
  }
}
