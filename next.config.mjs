import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  devIndicators: false,
  output: process.env.NEXT_STANDALONE === 'true' ? 'standalone' : undefined,
  images: {
    unoptimized: true,
  },
};

export default withMDX(config);
