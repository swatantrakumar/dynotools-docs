import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';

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
  links: [
    {
      text: 'Documentation',
      url: '/docs',
      active: 'nested-url',
    },
    {
      text: 'Input Types',
      url: '/docs/forms-and-inputs/input-types',
    },
    {
      text: 'Grid Types',
      url: '/docs/grids/grid-types',
    },
    {
      text: 'Recipes',
      url: '/docs/recipes/create-module-and-form',
    },
  ],
};
