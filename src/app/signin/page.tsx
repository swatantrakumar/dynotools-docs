import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { SignInForm } from '@/components/SignInForm';
import { getEnvironmentMode, sanitizeCallbackUrl } from '@/lib/auth';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in with your DynoTools account to access documentation.',
};

export default async function SignInPage(props: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const searchParams = await props.searchParams;
  const callbackUrl = sanitizeCallbackUrl(searchParams?.callbackUrl);

  const session = await getServerSession();
  if (session) {
    redirect(callbackUrl);
  }

  return (
    <Suspense fallback={null}>
      <SignInForm
        callbackUrl={callbackUrl}
        environmentMode={getEnvironmentMode()}
      />
    </Suspense>
  );
}
