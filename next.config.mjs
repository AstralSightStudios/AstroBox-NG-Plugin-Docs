import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMDX } from "fumadocs-mdx/next";

// Redeploy trigger
const withMDX = createMDX();

function pickHighestVersion(candidates) {
  const versions = candidates.filter((entry) => /^v\d+$/i.test(entry));
  if (versions.length === 0) return null;
  versions.sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)));
  return versions[0];
}

function resolveLatestPluginDocVersion() {
  const pluginDocsDir = fileURLToPath(
    new URL("./content/docs/plugin-development", import.meta.url),
  );
  const metaPath = path.join(pluginDocsDir, "meta.json");

  if (existsSync(metaPath)) {
    try {
      const meta = JSON.parse(readFileSync(metaPath, "utf8"));
      if (Array.isArray(meta.pages)) {
        const fromMeta = pickHighestVersion(meta.pages);
        if (fromMeta) return fromMeta;
      }
    } catch {
      // Fallback to directory scan if meta.json is unavailable or malformed
    }
  }

  if (existsSync(pluginDocsDir)) {
    const dirNames = readdirSync(pluginDocsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    const fromDirs = pickHighestVersion(dirNames);
    if (fromDirs) return fromDirs;
  }

  return "v5";
}

const latestPluginDocVersion = resolveLatestPluginDocVersion();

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
    destination: `/docs/plugin-development/${latestPluginDocVersion}`,
    permanent: false,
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
