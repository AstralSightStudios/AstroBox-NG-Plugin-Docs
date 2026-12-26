import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { AstroBoxBrandTitle } from "@/components/brand";
import { FumadocsNavbar } from "@/components/nav";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { localizePath, resolveLocale } from "@/lib/i18n";
import {
  getTopNavLinks,
  siteGithubUrl,
  siteHomeHref,
} from "@/lib/site-config";

type BaseOptionsConfig = {
  showNav?: boolean;
  locale?: string;
};

export function baseOptions({
  showNav = true,
  locale = "zh-CN",
}: BaseOptionsConfig = {}): BaseLayoutProps {
  const resolvedLocale = resolveLocale(locale);
  return {
    links: getTopNavLinks(resolvedLocale),
    nav: {
      enabled: showNav,
      ...(showNav
        ? {
            component: <FumadocsNavbar />,
            transparentMode: "top",
          }
        : {}),
      title: (
        <span className="inline-flex items-center rounded-full py-1 transition-all duration-200 hover:bg-fd-foreground/10 active:scale-[0.96] active:opacity-[0.55]">
          <AstroBoxBrandTitle className="mx-0" />
        </span>
      ),
      url: localizePath(siteHomeHref, resolvedLocale),
    },
    githubUrl: siteGithubUrl,
    themeSwitch: {
      component: <ThemeSwitcher mode="light-dark-system" variant="slider" />,
      mode: "light-dark-system",
    },
  };
}
