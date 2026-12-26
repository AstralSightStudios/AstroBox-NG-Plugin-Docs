import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

const baseRedirects = [
  {
    source: "/docs/canopus-dev/ui-gallery/card-menu",
    destination: "/docs/canopus-dev/ui-gallery/menu",
    permanent: true,
  },
  {
    source: "/docs/canopus-dev/ui-gallery/detail-time",
    destination: "/docs/canopus-dev/ui-gallery/rolling-time",
    permanent: true,
  },
  {
    source: "/docs/plugin-development",
    destination: "/docs/plugin-development/v4",
    permanent: true,
  },
  {
    source: "/docs/plugin-v4",
    destination: "/docs/plugin-development/v4",
    permanent: true,
  },
  {
    source: "/docs/plugin-v4/:path*",
    destination: "/docs/plugin-development/v4/:path*",
    permanent: true,
  },
  {
    source: "/docs/plugin-dev",
    destination: "/docs/plugin-development/v2",
    permanent: true,
  },
  {
    source: "/docs/plugin-dev/:path*",
    destination: "/docs/plugin-development/v2/:path*",
    permanent: true,
  },
  {
    source: "/docs/plugin-v1",
    destination: "/docs/plugin-development/v1",
    permanent: true,
  },
  {
    source: "/docs/plugin-v1/:path*",
    destination: "/docs/plugin-development/v1/:path*",
    permanent: true,
  },
  {
    source: "/docs/creator-tools/resource-std/cover",
    destination: "/blog/resource-cover-guide",
    permanent: true,
  },
];

const externalRedirects = [
  {
    source: "/discord",
    destination: "https://discord.gg/P4PcVegAt4",
    permanent: false,
  },
  {
    source: "/en/discord",
    destination: "https://discord.gg/P4PcVegAt4",
    permanent: false,
  },
  {
    source: "/zh-CN/discord",
    destination: "https://discord.gg/P4PcVegAt4",
    permanent: false,
  },
];

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  ...(process.env.NEXT_OUTPUT_STANDALONE === "1" ? { output: "standalone" } : {}),
  transpilePackages: ["@claralight-design/abweb-navbar"],
  async redirects() {
    return [
      ...externalRedirects,
      ...baseRedirects,
      ...baseRedirects.map((item) => ({
        ...item,
        source: `/en${item.source}`,
        destination: `/en${item.destination}`,
      })),
    ];
  },
  env: {
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
  },
};

export default withMDX(config);
