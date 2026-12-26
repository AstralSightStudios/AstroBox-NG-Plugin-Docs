import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import nextConfig from "../next.config.mjs";
import {
  buildSwitchedPath,
  getLocaleFromPathname,
  localizePath,
  stripLocalePrefix,
} from "../src/lib/i18n.ts";

test("stripLocalePrefix removes locale prefixes and preserves queries/hashes", () => {
  assert.equal(stripLocalePrefix("/"), "/");
  assert.equal(stripLocalePrefix("/en"), "/");
  assert.equal(stripLocalePrefix("/en/"), "/");
  assert.equal(stripLocalePrefix("/en/docs/usage"), "/docs/usage");
  assert.equal(stripLocalePrefix("/zh-CN/blog/2p0"), "/blog/2p0");
  assert.equal(stripLocalePrefix("/en/docs/usage?q=1#top"), "/docs/usage?q=1#top");
  assert.equal(stripLocalePrefix("/docs/usage"), "/docs/usage");
});

test("localizePath formats internal paths for zh-CN and en while leaving external URLs intact", () => {
  assert.equal(localizePath("/", "zh-CN"), "/");
  assert.equal(localizePath("/", "en"), "/en");
  assert.equal(localizePath("/docs/usage", "zh-CN"), "/docs/usage");
  assert.equal(localizePath("/docs/usage", "en"), "/en/docs/usage");
  assert.equal(localizePath("/en/docs/usage", "zh-CN"), "/docs/usage");
  assert.equal(localizePath("/en/docs/usage#install", "en"), "/en/docs/usage#install");
  assert.equal(localizePath("https://astrobox.online", "en"), "https://astrobox.online");
  assert.equal(localizePath("#android", "en"), "#android");
});

test("buildSwitchedPath and getLocaleFromPathname switch cleanly between locales", () => {
  assert.equal(getLocaleFromPathname("/docs/usage"), "zh-CN");
  assert.equal(getLocaleFromPathname("/en"), "en");
  assert.equal(getLocaleFromPathname("/en/blog/2p0"), "en");

  assert.equal(buildSwitchedPath("/docs/usage", "en"), "/en/docs/usage");
  assert.equal(buildSwitchedPath("/en/docs/usage", "zh-CN"), "/docs/usage");
  assert.equal(buildSwitchedPath("/", "en"), "/en");
  assert.equal(buildSwitchedPath("/en", "zh-CN"), "/");
});

test("next.config.mjs mirrors permanent redirects under /en", async () => {
  const redirects = (await nextConfig.redirects?.()) ?? [];

  assert.ok(
    redirects.some(
      (r) =>
        r.source === "/en/docs/plugin-development" &&
        r.destination === "/en/docs/plugin-development/v4" &&
        r.permanent === true,
    ),
  );
  assert.ok(
    redirects.some(
      (r) =>
        r.source === "/en/docs/creator-tools/resource-std/cover" &&
        r.destination === "/en/blog/resource-cover-guide" &&
        r.permanent === true,
    ),
  );
});

test("search API configures localeMap for both zh-CN and en", () => {
  const searchRoute = readFileSync(
    new URL("../src/app/api/search/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(searchRoute, /"zh-CN":\s*\{/);
  assert.match(searchRoute, /en:\s*"english"/);
});
