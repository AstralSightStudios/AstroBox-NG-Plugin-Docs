import rawDownloads from "./downloads.json";
import { localizePath, type Locale } from "./i18n";

export interface LocalizedDownloadItem {
  label: string;
  href: string;
  password?: string;
  linkLabel?: string;
  disabled?: boolean;
}

export interface LocalizedDownloadSource {
  name: string;
  downloads?: LocalizedDownloadItem[];
  command?: string;
}

export interface LocalizedPlatformData {
  icon: string;
  name: string;
  version: string;
  hasDownload: boolean;
  hideVersion?: boolean;
  sources: LocalizedDownloadSource[];
  docHref?: string;
  docLabel?: string;
  actionLabel?: string;
}

export interface LocalizedDeviceSupport {
  name: string;
  status: string;
  note: string;
}

export interface LocalizedProductData {
  id: string;
  name: string;
  tagline: string;
  platforms: LocalizedPlatformData[];
  supportedDevices?: LocalizedDeviceSupport[];
}

export interface ThirdPartyShowcase {
  desktopLight: string;
  desktopDark: string;
  mobileLight: string;
  mobileDark: string;
  desktopAlt: string;
  mobileAlt: string;
}

export interface LocalizedThirdPartyItem {
  name: string;
  featured?: boolean;
  featuredBadge?: string;
  author?: string;
  description?: string;
  highlights?: string[];
  version: string;
  hasDownload: boolean;
  hideVersion?: boolean;
  badge: string | null;
  badgeTooltip: string | null;
  iconLight?: string;
  iconDark?: string;
  showcase?: ThirdPartyShowcase;
  sources: LocalizedDownloadSource[];
  docHref?: string;
  docLabel?: string;
  actionLabel?: string;
}

export interface LocalizedThirdPartySection {
  title: string;
  subtitle: string;
  badge: string;
  badgeTooltip: string;
  items: LocalizedThirdPartyItem[];
}

const enProductTaglines: Record<string, string> = {
  astrobox: "Industry-leading cross-platform third-party toolbox for wearables",
  creatorconsole:
    "All-in-one publishing and management tool for watchfaces, quick apps, and creator resources",
};

const enSourceNames: Record<string, string> = {
  一键安装: "One-click Install",
};

const enDownloadLabels: Record<string, string> = {
  "MacOS（arm64）": "macOS (arm64)",
  "MacOS（x86_64）": "macOS (x86_64)",
  "macOS（Apple Silicon）": "macOS (Apple Silicon)",
  "macOS（Intel）": "macOS (Intel)",
  "Android（标准版）": "Android (Standard)",
  "Android（带 Webview 版本，标准版闪退可用）":
    "Android (Built-in WebView — use if standard crashes)",
  "Android（universal）": "Android (Universal)",
  "iOS / iPadOS（IPA）": "iOS / iPadOS (IPA)",
};

const enLinkLabels: Record<string, string> = {
  链接: "Link",
};

const enDocLabels: Record<string, string> = {
  "查看 Windows 使用教程": "View Windows User Guide",
  "查看 macOS 使用教程": "View macOS User Guide",
  "查看 Linux 使用教程": "View Linux User Guide",
  "查看 Android 使用教程": "View Android User Guide",
  "查看 iOS 使用教程": "View iOS User Guide",
};

const enDeviceTranslations: Record<string, { name: string; note: string }> = {
  "小米手环 9 及未来系列设备": {
    name: "Xiaomi Smart Band 9 and newer",
    note: "—",
  },
  "小米手环 9 Pro 及未来系列设备": {
    name: "Xiaomi Smart Band 9 Pro and newer",
    note: "—",
  },
  "小米手环 8 及更老系列设备": {
    name: "Xiaomi Smart Band 8 and older",
    note: "—",
  },
  "REDMI Watch 5 及未来系列设备": {
    name: "REDMI Watch 5 and newer",
    note: "Android spoofing is required on iOS before connecting to install quick apps",
  },
  "REDMI Watch 4 及更老系列设备": {
    name: "REDMI Watch 4 and older",
    note: "—",
  },
  "小米 Watch S3 及未来系列设备": {
    name: "Xiaomi Watch S3 and newer",
    note: "Android spoofing is required on iOS before connecting to install quick apps",
  },
  "小米 Watch S2 及更老系列设备": {
    name: "Xiaomi Watch S2 and older",
    note: "—",
  },
  "REDMI 手环 / Active 系列": {
    name: "REDMI Band / Active series",
    note: "Unsupported protocol version",
  },
  "vivo Watch GT 系列": {
    name: "vivo Watch GT series",
    note: "Some features may be unstable",
  },
};

const enThirdPartyDescriptions: Record<string, string> = {
  Bandburg:
    "Web app powered by AstroBox-Core for connecting to Vela devices and performing device actions right in the browser.",
  "AstroBooox Creator Console":
    "Third-party all-in-one resource upload tool for AstroBox.",
  OronBox:
    "A VelaOS / ZeppOS wearable device manager partially derived from AstroBox-NG. If your Android version is below our requirements, give this product a try.",
};

const enThirdPartyHighlights: Record<string, string[]> = {
  OronBox: ["VelaOS & ZeppOS", "Older Android Friendly", "Flutter Cross-Platform"],
};

const enThirdPartyFeaturedBadges: Record<string, string> = {
  生态推荐: "Community Pick",
};

const enThirdPartyUrls: Record<string, string> = {
  "https://oronbox.zxor.org/": "https://oronbox.zxor.org/en",
};

const enThirdPartyBadgeTooltips: Record<string, string> = {
  "此版本为第三方社区使用 AstroBox 核心维护制作，不代表官方团队":
    "Built and maintained by the third-party community using AstroBox Core; not affiliated with the official team.",
  "此版本为第三方社区围绕 AstroBox 社区生态维护制作，不代表官方团队":
    "Built and maintained by the third-party community around the AstroBox ecosystem; not affiliated with the official team.",
  "此版本为第三方社区衍生自 AstroBox-NG 制作，不代表官方团队":
    "Forked from AstroBox-NG by the third-party community; not affiliated with the official team.",
};

const enActionLabels: Record<string, string> = {
  前往: "Open",
  前往官网: "Visit Website",
  下载: "Download",
};

function translateSource(
  source: LocalizedDownloadSource,
  locale: Locale,
): LocalizedDownloadSource {
  if (locale !== "en") return source;
  return {
    ...source,
    name: enSourceNames[source.name] ?? source.name,
    downloads: source.downloads?.map((item) => ({
      ...item,
      label: enDownloadLabels[item.label] ?? item.label,
      linkLabel: item.linkLabel
        ? (enLinkLabels[item.linkLabel] ?? item.linkLabel)
        : undefined,
    })),
  };
}

export function getLocalizedDownloads(locale: Locale): {
  products: LocalizedProductData[];
  thirdParty: LocalizedThirdPartySection;
} {
  const products: LocalizedProductData[] = rawDownloads.products.map(
    (product) => ({
      id: product.id,
      name: product.name,
      tagline:
        locale === "en"
          ? (enProductTaglines[product.id] ?? product.tagline)
          : product.tagline,
      platforms: product.platforms.map((platform) => ({
        ...platform,
        sources: ((platform as any).sources ?? []).map(
          (source: LocalizedDownloadSource) => translateSource(source, locale),
        ),
        docHref: platform.docHref
          ? localizePath(platform.docHref, locale)
          : undefined,
        docLabel:
          locale === "en" && platform.docLabel
            ? (enDocLabels[platform.docLabel] ?? platform.docLabel)
            : platform.docLabel,
        actionLabel:
          locale === "en" && (platform as any).actionLabel
            ? (enActionLabels[(platform as any).actionLabel] ??
              (platform as any).actionLabel)
            : (platform as any).actionLabel,
      })),
      supportedDevices: product.supportedDevices?.map((device) => {
        if (locale !== "en") return device;
        const translated = enDeviceTranslations[device.name];
        return translated
          ? {
              name: translated.name,
              status: device.status,
              note: translated.note,
            }
          : device;
      }),
    }),
  );

  const rawThirdParty = (rawDownloads.thirdParty ?? {
    title: "第三方社区作品",
    subtitle: "",
    items: [],
  }) as any;

  const sectionBadge =
    locale === "en"
      ? "Third-Party"
      : (rawThirdParty.badge ?? "第三方社区");
  const sectionBadgeTooltip =
    locale === "en"
      ? "Built by the third-party community using AstroBox Core; not affiliated with the official team."
      : (rawThirdParty.badgeTooltip ??
        "此版本为第三方社区使用 AstroBox 核心制作，不代表官方团队");

  const thirdParty: LocalizedThirdPartySection = {
    title:
      locale === "en" ? "Community Third-Party Projects" : rawThirdParty.title,
    subtitle:
      locale === "en"
        ? "The projects below are built and maintained by third-party community contributors based on AstroBox Core or around the AstroBox ecosystem, and are independent of the AstroBox team.\nWe encourage open-source contributions and derivatives under the applicable open-source licenses."
        : rawThirdParty.subtitle,
    badge: sectionBadge,
    badgeTooltip: sectionBadgeTooltip,
    items: (rawThirdParty.items ?? []).map((item: any) => ({
      name: item.name,
      featured: Boolean(item.featured),
      featuredBadge:
        locale === "en" && item.featuredBadge
          ? (enThirdPartyFeaturedBadges[item.featuredBadge] ??
            item.featuredBadge)
          : item.featuredBadge,
      author: item.author,
      description:
        locale === "en"
          ? (enThirdPartyDescriptions[item.name] ?? item.description)
          : item.description,
      highlights:
        locale === "en" && enThirdPartyHighlights[item.name]
          ? enThirdPartyHighlights[item.name]
          : item.highlights,
      version: item.version ?? "",
      hasDownload: Boolean(item.hasDownload),
      hideVersion: item.hideVersion,
      badge:
        item.badge === undefined
          ? sectionBadge
          : item.badge === null
            ? null
            : locale === "en" && item.badge === "第三方"
              ? "Third-Party"
              : item.badge,
      badgeTooltip:
        item.badgeTooltip === undefined
          ? sectionBadgeTooltip
          : item.badgeTooltip === null
            ? null
            : locale === "en"
              ? (enThirdPartyBadgeTooltips[item.badgeTooltip] ??
                item.badgeTooltip)
              : item.badgeTooltip,
      iconLight: item.iconLight,
      iconDark: item.iconDark,
      showcase: item.showcase
        ? locale === "en" && item.name === "OronBox"
          ? {
              desktopLight: "/assets/third-party/oronbox/en_purple_light.webp",
              desktopDark: "/assets/third-party/oronbox/en_purple_dark.webp",
              mobileLight:
                "/assets/third-party/oronbox/mobile_en_purple_light.webp",
              mobileDark:
                "/assets/third-party/oronbox/mobile_en_purple_dark.webp",
              desktopAlt: "OronBox desktop UI preview",
              mobileAlt: "OronBox Android UI preview",
            }
          : item.showcase
        : undefined,
      sources: (item.sources ?? []).map((source: LocalizedDownloadSource) => {
        const translated = translateSource(source, locale);
        if (locale !== "en" || !translated.downloads) return translated;
        return {
          ...translated,
          downloads: translated.downloads.map((d) => ({
            ...d,
            href: enThirdPartyUrls[d.href] ?? d.href,
          })),
        };
      }),
      docHref: item.docHref ? localizePath(item.docHref, locale) : undefined,
      docLabel:
        locale === "en" && item.docLabel
          ? (enDocLabels[item.docLabel] ?? item.docLabel)
          : item.docLabel,
      actionLabel:
        locale === "en" && item.actionLabel
          ? (enActionLabels[item.actionLabel] ?? item.actionLabel)
          : item.actionLabel,
    })),
  };

  return { products, thirdParty };
}
