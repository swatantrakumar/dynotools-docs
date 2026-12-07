import type { BaseLayoutProps, LinkItemType } from 'fumadocs-ui/layouts/shared';
import type { DocsUser } from '@/lib/auth';
import { AuthNavAction } from '@/components/AuthNavAction';

const navLinks: LinkItemType[] = [
  {
    text: 'Overview',
    url: '/docs',
  },
  {
    text: 'For Developer',
    url: '/docs/developer',
    active: 'nested-url',
  },
  {
    text: 'For Implementation',
    url: '/docs/implementation',
    active: 'nested-url',
  },
  {
    text: 'For End Users',
    url: '/docs/end-users',
    active: 'nested-url',
  },
  {
    text: 'Grid Types',
    url: '/docs/grids/grid-types',
  },
  {
    text: 'Recipes',
    url: '/docs/recipes/create-module-and-form',
  },
];

export const baseOptions: BaseLayoutProps = {
  nav: {
    title: (
      <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
        <img
          src="/images/dyno-logo-icon.png"
          alt="DynoTools"
          width={24}
          height={24}
          className="h-6 w-6 rounded-sm object-contain"
        />
        <span>DynoTools Docs</span>
      </span>
    ),
  },
  links: navLinks,
};

export function getBaseOptions(
  user: DocsUser | null,
  options?: { includeAuthAction?: boolean }
): BaseLayoutProps {
  const includeAuthAction = options?.includeAuthAction ?? true;
  return {
    ...baseOptions,
    links: includeAuthAction
      ? [
          ...navLinks,
          {
            type: 'custom',
            secondary: true,
            children: <AuthNavAction initialUser={user} variant="navbar" />,
          },
        ]
      : navLinks,
  };
}
