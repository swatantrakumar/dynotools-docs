import { NextResponse } from 'next/server';
import { getBackendBaseUrl, sanitizeCallbackUrl } from '@/lib/auth';
import {
  attachSessionCookies,
  clearAuthCookies,
  refreshWithBackend,
} from '@/lib/backend-auth';
import { getServerRefreshSession } from '@/lib/session';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const redirectTarget = sanitizeCallbackUrl(url.searchParams.get('redirect'));
  const refreshPayload = await getServerRefreshSession();

  if (!refreshPayload) {
    const signInUrl = new URL('/signin', url.origin);
    signInUrl.searchParams.set('callbackUrl', redirectTarget);
    const res = NextResponse.redirect(signInUrl);
    clearAuthCookies(req, res);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  const backendUrl = getBackendBaseUrl();
  const refreshed = await refreshWithBackend(backendUrl, refreshPayload);

  if (!refreshed.ok || !refreshed.accessToken || !refreshed.user) {
    const signInUrl = new URL('/signin', url.origin);
    signInUrl.searchParams.set('callbackUrl', redirectTarget);
    const res = NextResponse.redirect(signInUrl);
    clearAuthCookies(req, res);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  const res = NextResponse.redirect(new URL(redirectTarget, url.origin));
  await attachSessionCookies(req, res, {
    accessToken: refreshed.accessToken,
    expiresInSeconds: refreshed.expiresIn,
    user: refreshed.user,
    refreshToken: refreshed.refreshToken,
  });
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export async function POST(req: Request) {
  const refreshPayload = await getServerRefreshSession();
  if (!refreshPayload) {
    const res = NextResponse.json(
      { status: 'error', message: 'No active refresh session.' },
      { status: 401 }
    );
    clearAuthCookies(req, res);
    return res;
  }

  const backendUrl = getBackendBaseUrl();
  const refreshed = await refreshWithBackend(backendUrl, refreshPayload);

  if (!refreshed.ok || !refreshed.accessToken || !refreshed.user) {
    const res = NextResponse.json(
      { status: 'error', message: 'Session expired.' },
      { status: 401 }
    );
    clearAuthCookies(req, res);
    return res;
  }

  const res = NextResponse.json(
    { status: 'success', user: refreshed.user },
    { status: 200 }
  );
  await attachSessionCookies(req, res, {
    accessToken: refreshed.accessToken,
    expiresInSeconds: refreshed.expiresIn,
    user: refreshed.user,
    refreshToken: refreshed.refreshToken,
  });
  return res;
}
