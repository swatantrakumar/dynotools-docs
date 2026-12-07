import { cookies } from 'next/headers';
import {
  DocsSession,
  DocsUser,
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  DocsRefreshPayload,
  verifyPayload,
} from './auth';

export async function getServerSession(): Promise<DocsSession | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyPayload<DocsSession>(sessionCookie);
}

export async function getServerRefreshSession(): Promise<DocsRefreshPayload | null> {
  const cookieStore = await cookies();
  const refreshCookie = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  return verifyPayload<DocsRefreshPayload>(refreshCookie);
}

export async function getCurrentDocsUser(): Promise<DocsUser | null> {
  const session = await getServerSession();
  if (session) {
    return {
      email: session.email,
      name: session.name,
      appId: session.appId,
      refCode: session.refCode,
    };
  }
  const refresh = await getServerRefreshSession();
  if (refresh) {
    return {
      email: refresh.email,
      name: refresh.name,
      appId: refresh.appId,
      refCode: refresh.refCode,
    };
  }
  return null;
}
