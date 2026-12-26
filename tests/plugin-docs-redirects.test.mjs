import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import nextConfig from "../next.config.mjs";

const expectedRedirects = [
  ["/docs/plugin-v4", "/docs/plugin-development/v4"],
  ["/docs/plugin-v4/:path*", "/docs/plugin-development/v4/:path*"],
  ["/docs/plugin-dev", "/docs/plugin-development/v2"],
  ["/docs/plugin-dev/:path*", "/docs/plugin-development/v2/:path*"],
  ["/docs/plugin-v1", "/docs/plugin-development/v1"],
  ["/docs/plugin-v1/:path*", "/docs/plugin-development/v1/:path*"],
  [
    "/docs/creator-tools/resource-std/cover",
    "/blog/resource-cover-guide",
  ],
];

test("legacy plugin doc URLs redirect permanently to their new version paths", async () => {
  const redirects = (await nextConfig.redirects?.()) ?? [];

  for (const [source, destination] of expectedRedirects) {
    assert.ok(
      redirects.some(
        (redirect) =>
          redirect.source === source &&
          redirect.destination === destination &&
          redirect.permanent === true,
      ),
      `Missing permanent redirect: ${source} -> ${destination}`,
    );
  }
});

test("/docs/plugin-development redirects temporarily to the latest plugin doc version", async () => {
  const redirects = (await nextConfig.redirects?.()) ?? [];
  const expectedVersion = existsSync(docsMetaUrl)
    ? (() => {
        const pluginMeta = JSON.parse(
          readFileSync(
            new URL("../content/docs/plugin-development/meta.json", import.meta.url),
            "utf8",
          ),
        );
        const versions = (pluginMeta.pages ?? []).filter((entry) => /^v\d+$/i.test(entry));
        versions.sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)));
        return versions[0] ?? "v5";
      })()
    : "v5";

  assert.ok(
    redirects.some(
      (redirect) =>
        redirect.source === "/docs/plugin-development" &&
        redirect.destination === `/docs/plugin-development/${expectedVersion}` &&
        redirect.permanent === false,
    ),
    `Expected /docs/plugin-development -> /docs/plugin-development/${expectedVersion} (permanent: false)`,
  );
});

const docsMetaUrl = new URL("../content/docs/meta.json", import.meta.url);

test(
  "plugin versions are nested in descending version order under one root folder",
  { skip: !existsSync(docsMetaUrl) },
  () => {
    const rootMeta = JSON.parse(readFileSync(docsMetaUrl, "utf8"));
    const pluginMetaUrl = new URL(
      "../content/docs/plugin-development/meta.json",
      import.meta.url,
    );
    const pluginMeta = JSON.parse(readFileSync(pluginMetaUrl, "utf8"));

    assert.equal(rootMeta.pages.filter((page) => page === "plugin-development").length, 1);
    assert.ok(Array.isArray(pluginMeta.pages) && pluginMeta.pages.length > 0);
    assert.ok(pluginMeta.pages.every((page) => /^v\d+$/i.test(page)));
    const expectedSorted = [...pluginMeta.pages].sort(
      (a, b) => Number(b.slice(1)) - Number(a.slice(1)),
    );
    assert.deepEqual(pluginMeta.pages, expectedSorted);
    assert.deepEqual(pluginMeta.pages, ["v5", "v4", "v2", "v1"]);
    assert.equal(pluginMeta.root, true);

    for (const version of pluginMeta.pages) {
      const versionMetaUrl = new URL(
        `../content/docs/plugin-development/${version}/meta.json`,
        import.meta.url,
      );
      const versionMeta = JSON.parse(readFileSync(versionMetaUrl, "utf8"));
      assert.equal(versionMeta.root, undefined);
    }
  },
);
