import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import nextConfig from "../next.config.mjs";
import {
  buildSwitchedPath,
  detectPreferredLocale,
  getLocaleFromPathname,
  isBotUserAgent,
  localizePath,
  stripLocalePrefix,
} from "../src/lib/i18n.ts";
import { getMessages } from "../src/lib/messages.ts";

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

test("detectPreferredLocale parses Accept-Language headers with q-weights accurately", () => {
  assert.equal(detectPreferredLocale("en-US,en;q=0.9"), "en");
  assert.equal(detectPreferredLocale("en-GB,zh-CN;q=0.8,zh;q=0.7"), "en");
  assert.equal(detectPreferredLocale("zh-CN,zh;q=0.9,en;q=0.8"), "zh-CN");
  assert.equal(detectPreferredLocale("zh-TW,en;q=0.8"), "zh-CN");
  assert.equal(detectPreferredLocale("fr-FR,en;q=0.7"), "en");
  assert.equal(detectPreferredLocale("ja-JP,ko;q=0.8"), "zh-CN");
  assert.equal(detectPreferredLocale("en;q=0,zh-CN;q=0.5"), "zh-CN");
  assert.equal(detectPreferredLocale(""), "zh-CN");
  assert.equal(detectPreferredLocale(null), "zh-CN");
});

test("isBotUserAgent identifies crawlers without blocking normal browsers", () => {
  assert.equal(isBotUserAgent("Googlebot/2.1 (+http://www.google.com/bot.html)"), true);
  assert.equal(isBotUserAgent("Mozilla/5.0 (compatible; Baiduspider/2.0)"), true);
  assert.equal(
    isBotUserAgent(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    ),
    false,
  );
  assert.equal(isBotUserAgent(null), false);
});

test("next.config.mjs mirrors permanent redirects under /en", async () => {
  const redirects = (await nextConfig.redirects?.()) ?? [];

  assert.ok(
    redirects.some(
      (r) =>
        r.source === "/en/docs/plugin-development" &&
        r.destination === "/en/docs/plugin-development/v5" &&
        r.permanent === false,
    ),
  );
  assert.ok(
    redirects.some(
      (r) =>
        r.source === "/en/docs/plugin-v4" &&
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

test("next.config.mjs exposes /discord redirects to the Discord invite", async () => {
  const redirects = (await nextConfig.redirects?.()) ?? [];

  for (const source of ["/discord", "/en/discord", "/zh-CN/discord"]) {
    assert.ok(
      redirects.some(
        (r) =>
          r.source === source &&
          r.destination === "https://discord.gg/P4PcVegAt4" &&
          r.permanent === false,
      ),
      `Missing /discord redirect for ${source}`,
    );
  }
});

test("footer community link uses QQ group in zh-CN and Discord in en", () => {
  const zhFooter = getMessages("zh-CN").footer;
  assert.equal(zhFooter.communityLabel, "QQ 群: 1102457938");
  assert.equal(zhFooter.communityUrl, "https://qm.qq.com/q/AL8Js6khKq");

  const enFooter = getMessages("en").footer;
  assert.equal(enFooter.communityLabel, "Discord");
  assert.equal(enFooter.communityUrl, "/discord");
});
