import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { getBaseOptions } from '@/app/layout.config';
import { AuthNavAction } from '@/components/AuthNavAction';
import { getServerSession } from '@/lib/session';
import { source } from '@/lib/source';

export const dynamic = 'force-dynamic';

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  if (!session) {
    redirect('/signin');
  }

  const user = {
    email: session.email,
    name: session.name,
    appId: session.appId,
    refCode: session.refCode,
  };

  return (
    <DocsLayout
      tree={source.pageTree}
      {...getBaseOptions(user, { includeAuthAction: false })}
      sidebar={{
        footer: <AuthNavAction initialUser={user} variant="sidebar" />,
      }}
    >
      {children}
    </DocsLayout>
  );
}
