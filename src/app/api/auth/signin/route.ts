import { NextResponse } from 'next/server';
import { getBackendBaseUrl, getEnvironmentMode } from '@/lib/auth';
import {
  encodeBackendPayload,
  finalizeBackendAuthResponse,
} from '@/lib/backend-auth';

export async function POST(req: Request) {
  let body: { userId?: string; password?: string };
  try {
    body = (await req.json()) as { userId?: string; password?: string };
  } catch {
    return NextResponse.json(
      { status: 'error', message: 'Invalid request body.' },
      { status: 400 }
    );
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!userId || !password) {
    return NextResponse.json(
      { status: 'error', message: 'User ID and password are required.' },
      { status: 400 }
    );
  }

  const backendUrl = getBackendBaseUrl();

  try {
    const backendRes = await fetch(`${backendUrl}/rest/login/signIn`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: encodeBackendPayload({ userId, password }),
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    });

    const data = (await backendRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    return finalizeBackendAuthResponse(req, backendUrl, backendRes, data, userId);
  } catch (err) {
    console.error('[Auth SignIn] Failed to reach backend:', backendUrl, err);
    return NextResponse.json(
      {
        status: 'error',
        message: `Unable to reach the ${getEnvironmentMode()} authentication server. Please try again shortly.`,
      },
      { status: 502 }
    );
  }
}
