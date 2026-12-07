import { NextResponse } from 'next/server';
import { getBackendBaseUrl, getEnvironmentMode } from '@/lib/auth';
import {
  attachSessionCookies,
  clearAuthCookies,
  refreshWithBackend,
} from '@/lib/backend-auth';
import { getServerRefreshSession, getServerSession } from '@/lib/session';

export async function GET(req: Request) {
  const environment = getEnvironmentMode();
  const session = await getServerSession();

  if (session) {
    return NextResponse.json(
      {
        authenticated: true,
        environment,
        user: {
          email: session.email,
          name: session.name,
          appId: session.appId,
          refCode: session.refCode,
        },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const refreshPayload = await getServerRefreshSession();
  if (refreshPayload) {
    const refreshed = await refreshWithBackend(
      getBackendBaseUrl(),
      refreshPayload
    );
    if (refreshed.ok && refreshed.accessToken && refreshed.user) {
      const res = NextResponse.json(
        {
          authenticated: true,
          environment,
          user: refreshed.user,
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
      await attachSessionCookies(req, res, {
        accessToken: refreshed.accessToken,
        expiresInSeconds: refreshed.expiresIn,
        user: refreshed.user,
        refreshToken: refreshed.refreshToken,
      });
      return res;
    }

    const res = NextResponse.json(
      { authenticated: false, environment, user: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
    clearAuthCookies(req, res);
    return res;
  }

  return NextResponse.json(
    { authenticated: false, environment, user: null },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
