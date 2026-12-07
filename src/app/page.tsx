import Link from 'next/link';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { getBaseOptions } from '@/app/layout.config';
import { getCurrentDocsUser, getServerSession } from '@/lib/session';
import {
  Blocks,
  Code2,
  Wrench,
  LayoutGrid,
  Layers,
  Rocket,
  ArrowRight,
  Users,
  Lock,
  CheckCircle2,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

const pillars = [
  {
    title: 'For Developer (Code & Events)',
    description:
      'Angular FormComponent & FormFieldComponent event mappings, method internals, and backend JSON field keys.',
    href: '/docs/developer',
    icon: Code2,
  },
  {
    title: 'For Implementation Team',
    description:
      'Configure fields, cascading dropdowns, built-in formulas, validations, and actions without writing frontend code.',
    href: '/docs/implementation',
    icon: Wrench,
  },
  {
    title: 'For End Users',
    description:
      'Step-by-step operator manual for navigating tabs, filling forms, searching grids, exporting reports, and uploading files.',
    href: '/docs/end-users',
    icon: Users,
  },
  {
    title: 'Platform Capabilities',
    description:
      'Explore what you can build with DynoTools — ERP, LIMS, CRM, VDR, Reports, and Dashboards.',
    href: '/docs',
    icon: Blocks,
  },
  {
    title: 'Tabs & View Modes',
    description:
      'Set up multi-tab templates, tab overflow menus, and switch view modes per tab.',
    href: '/docs/tabs-and-views/tabs-configuration',
    icon: Layers,
  },
  {
    title: 'Grid Types & Creation',
    description:
      'Configure Table, Card, Chart, Inline Form, Chat, and Map views with filters and exports.',
    href: '/docs/grids/grid-types',
    icon: LayoutGrid,
  },
  {
    title: 'Recipes & MERN Roadmap',
    description:
      'End-to-end builder guides and how this portal connects with MongoDB + Express in Phase 2.',
    href: '/docs/recipes/mern-roadmap',
    icon: Rocket,
  },
];

export default async function HomePage() {
  const session = await getServerSession();
  const currentUser = session
    ? {
        email: session.email,
        name: session.name,
        appId: session.appId,
        refCode: session.refCode,
      }
    : await getCurrentDocsUser();

  return (
    <HomeLayout
      {...getBaseOptions(currentUser)}
      searchToggle={{ enabled: Boolean(session) }}
    >
      <main className="flex-1 container mx-auto px-4 py-14 max-w-6xl">
        <section className="text-center max-w-3xl mx-auto mb-14">
          <div className="flex justify-center mb-5">
            <img
              src="/images/dyno-logo-full.png"
              alt="DynoTools Logo"
              className="h-12 w-auto object-contain"
            />
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-secondary/60 px-3.5 py-1 text-xs font-medium text-fd-muted-foreground mb-5">
            {currentUser ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  Signed in as {currentUser.name || currentUser.email}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-fd-primary" />
                <span>Sign in with your DynoTools account to view docs</span>
              </>
            )}
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            DynoTools Platform Documentation
          </h1>
          <p className="text-base sm:text-lg text-fd-muted-foreground mb-8">
            Everything you need to design Modules, Forms, Input Fields, Tabs, and Dynamic Grids in DynoTools.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/docs"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-semibold text-fd-primary-foreground shadow-sm hover:opacity-90 transition"
            >
              Read Documentation
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/docs/grids/grid-types"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-lg border border-fd-border bg-fd-card px-5 py-2.5 text-sm font-semibold hover:bg-fd-accent transition"
            >
              Explore Grid Types
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className="group rounded-xl border border-fd-border bg-fd-card p-6 transition hover:border-fd-primary/50 hover:shadow-md"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-fd-primary/10 text-fd-primary">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold mb-2 group-hover:text-fd-primary transition">
                  {item.title}
                </h2>
                <p className="text-sm text-fd-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </section>
      </main>
    </HomeLayout>
  );
}
