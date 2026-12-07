import { NextResponse } from 'next/server';
import { getBackendBaseUrl } from '@/lib/auth';
import { clearAuthCookies } from '@/lib/backend-auth';
import { getServerRefreshSession } from '@/lib/session';

export async function POST(req: Request) {
  const refreshPayload = await getServerRefreshSession();
  const backendUrl = getBackendBaseUrl();

  if (refreshPayload?.refreshToken) {
    try {
      await fetch(`${backendUrl}/rest/login/signOut`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `refreshToken=${encodeURIComponent(refreshPayload.refreshToken)}`,
        },
        body: JSON.stringify({}),
        signal: AbortSignal.timeout(4000),
        cache: 'no-store',
      });
    } catch {
      // Clear local cookies even if backend signOut call fails
    }
  }

  const res = NextResponse.json({ status: 'success' }, { status: 200 });
  clearAuthCookies(req, res);
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
