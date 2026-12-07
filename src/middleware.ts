import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  DocsRefreshPayload,
  DocsSession,
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  sanitizeCallbackUrl,
  verifyPayload,
} from '@/lib/auth';

function isPrefetchRequest(request: NextRequest): boolean {
  return Boolean(
    request.headers.get('next-router-prefetch') ||
      request.headers.get('purpose') === 'prefetch'
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const refreshCookie = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  const session = await verifyPayload<DocsSession>(sessionCookie);

  // If user visits /signin while already authenticated, send them to callbackUrl or /docs
  if (pathname === '/signin') {
    if (session) {
      const target = sanitizeCallbackUrl(
        request.nextUrl.searchParams.get('callbackUrl')
      );
      const res = NextResponse.redirect(new URL(target, request.url));
      res.headers.set('Cache-Control', 'no-store');
      return res;
    }
    return NextResponse.next();
  }

  // Protect search API
  if (pathname.startsWith('/api/search')) {
    if (session) {
      return NextResponse.next();
    }
    return NextResponse.json(
      { error: 'Authentication required to search documentation.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Protect /docs and all nested doc pages
  if (pathname === '/docs' || pathname.startsWith('/docs/')) {
    if (session) {
      return NextResponse.next();
    }

    // Never let Next.js <Link> prefetch cache a redirect to /signin
    if (isPrefetchRequest(request)) {
      return new NextResponse(null, {
        status: 401,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const fullPath = `${pathname}${search}`;
    const refresh = await verifyPayload<DocsRefreshPayload>(refreshCookie);

    if (refresh) {
      const refreshUrl = new URL('/api/auth/refresh', request.url);
      refreshUrl.searchParams.set('redirect', fullPath);
      const res = NextResponse.redirect(refreshUrl);
      res.headers.set('Cache-Control', 'no-store');
      return res;
    }

    const signInUrl = new URL('/signin', request.url);
    signInUrl.searchParams.set('callbackUrl', fullPath);
    const res = NextResponse.redirect(signInUrl);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/docs', '/docs/:path*', '/api/search', '/api/search/:path*', '/signin'],
};
