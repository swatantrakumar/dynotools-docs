import { NextResponse } from 'next/server';
import { getBackendBaseUrl, getEnvironmentMode } from '@/lib/auth';
import {
  encodeBackendPayload,
  finalizeBackendAuthResponse,
} from '@/lib/backend-auth';

export async function POST(req: Request) {
  let body: { userId?: string; code?: string };
  try {
    body = (await req.json()) as { userId?: string; code?: string };
  } catch {
    return NextResponse.json(
      { status: 'error', message: 'Invalid request body.' },
      { status: 400 }
    );
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';

  if (!userId || !code) {
    return NextResponse.json(
      { status: 'error', message: 'User ID and verification code are required.' },
      { status: 400 }
    );
  }

  const backendUrl = getBackendBaseUrl();

  try {
    const backendRes = await fetch(`${backendUrl}/rest/login/tfa`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: encodeBackendPayload({ userId, code }),
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    });

    const data = (await backendRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    return finalizeBackendAuthResponse(req, backendUrl, backendRes, data, userId);
  } catch (err) {
    console.error('[Auth TFA] Failed to reach backend:', backendUrl, err);
    return NextResponse.json(
      {
        status: 'error',
        message: `Unable to reach the ${getEnvironmentMode()} authentication server.`,
      },
      { status: 502 }
    );
  }
}
