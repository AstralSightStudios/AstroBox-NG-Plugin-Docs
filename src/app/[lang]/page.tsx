import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  BookOpenIcon,
  ArrowRight,
  CaretRightIcon,
  MagicWandIcon,
  PlugIcon,
} from "@phosphor-icons/react/dist/ssr";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { baseOptions } from "@/lib/layout.shared";
import { HomeHeroBackground } from "@/components/home-hero-background";
import { HeroTyping } from "@/components/hero-typing";
import { DownloadCards } from "@/components/download-cards";
import { ThirdPartyDownloads } from "@/components/third-party-downloads";
import { Footer } from "@/components/footer";
import { blogSource } from "@/lib/blog-source";
import { getFeaturedBlogItems, toBlogListItem } from "@/lib/blog-utils";
import { localizePath, resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { getSiteMeta } from "@/lib/site-config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  const meta = getSiteMeta(locale);
  const canonical = localizePath("/", locale);

  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    alternates: {
      canonical,
      languages: {
        "zh-CN": "/",
        en: "/en",
      },
    },
    openGraph: {
      type: "website",
      locale: meta.ogLocale,
      url: canonical,
      title: meta.title,
      description: meta.description,
      siteName: meta.title,
    },
    twitter: {
      card: "summary",
      title: meta.title,
      description: meta.description,
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  const { home } = getMessages(locale);

  const docEntries = [
    {
      title: home.entries.usage.title,
      desc: home.entries.usage.desc,
      icon: BookOpenIcon,
      href: localizePath("/docs/usage", locale),
    },
    {
      title: home.entries.plugin.title,
      desc: home.entries.plugin.desc,
      icon: PlugIcon,
      href: localizePath("/docs/plugin-development", locale),
    },
    {
      title: home.entries.creator.title,
      desc: home.entries.creator.desc,
      icon: MagicWandIcon,
      href: localizePath("/docs/creator-tools", locale),
    },
  ];

  const featuredPosts = getFeaturedBlogItems(
    blogSource.getPages(locale).map(toBlogListItem),
    ["2p2p5", "2p1", "2p0"].map((slug) => localizePath(`/blog/${slug}`, locale)),
  );

  return (
    <>
      <HomeLayout
        {...baseOptions({ locale })}
        searchToggle={{ enabled: true }}
        className="bg-fd-background"
      >
        <div className="pb-16 pt-2 md:pb-24 *:font-sans">
          {/* Hero Section */}
          <section className="relative mx-auto flex min-h-[80%] w-full max-w-[95%] flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-fd-border/60 px-6 py-24 text-center md:px-12">
            <HomeHeroBackground />
            <div className="relative z-10 flex max-w-7xl flex-col items-center">
              {/* App Store 上线通知 */}
              <a
                href={home.appStoreHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-6 inline-flex items-center gap-3 rounded-full bg-blue-100/80 px-4 py-2 text-sm text-fd-primary transition-all hover:bg-blue-200/80 dark:bg-fd-primary/10 dark:hover:bg-fd-primary/15"
              >
                <span className="font-regular">{home.appStoreBanner}</span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  {home.appStoreCta}
                  <ArrowRight weight="bold" className="size-3.5" />
                </span>
              </a>

              {/* 大标题与打字机效果 */}
              <h1 className="text-4xl font-semibold tracking-tight text-fd-foreground leading-[1.25] sm:text-5xl md:text-6xl">
                <span className="block md:inline">{home.heroPrefix}</span>{" "}
                <span
                  className="hero-typing-wrapper block md:inline"
                  style={{ minHeight: "1.25em" }}
                >
                  <HeroTyping
                    words={home.heroTypingWords}
                    className="text-fd-primary"
                  />
                </span>
                <br className="hidden md:block" />
                <span className="hero-bottom-line block md:inline">
                  {home.heroSuffix}
                </span>
              </h1>

              {/* CTA 按钮 */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href={localizePath("/docs/usage", locale)}
                  className="group inline-flex items-center justify-center rounded-full border border-transparent bg-fd-primary px-6 py-3 text-sm font-medium text-fd-primary-foreground transition-all hover:brightness-110"
                >
                  <span className="flex items-center gap-2">
                    {home.getStarted}
                    <ArrowRight
                      weight="bold"
                      className="size-4 transition-transform group-hover:translate-x-1"
                    />
                  </span>
                </Link>
                <a
                  href="https://astrobox.online"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-fd-border bg-fd-secondary px-6 py-3 text-sm font-medium text-fd-secondary-foreground transition-all hover:brightness-95"
                >
                  {home.officialWebsite}
                </a>
                <a
                  href="https://xykong-technology.feishu.cn/share/base/form/shrcnZScNiXcdtK7xhoDo4Fwysd"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-fd-border bg-fd-secondary px-6 py-3 text-sm font-medium text-fd-secondary-foreground transition-all hover:brightness-95"
                >
                  {home.feedbackForm}
                </a>
              </div>

              {/* 三大入口模块 */}
              <div className="mt-16 grid w-full gap-6 text-left md:grid-cols-3">
                {docEntries.map((entry) => {
                  const Icon = entry.icon;
                  return (
                    <Link
                      key={entry.title}
                      href={entry.href}
                      className="group relative flex flex-col rounded-3xl border border-fd-border/60 bg-fd-background/60 p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-fd-primary/50 hover:bg-fd-primary/5 hover:shadow-xl hover:shadow-fd-primary/10"
                    >
                      <div className="mb-4 inline-flex size-12 items-center justify-center rounded-xl bg-fd-primary/10 text-fd-primary transition-colors group-hover:bg-fd-primary group-hover:text-primary-foreground">
                        <Icon className="size-6" />
                      </div>
                      <h3 className="mb-2 text-xl font-bold tracking-tight text-fd-foreground transition-colors">
                        {entry.title}
                      </h3>
                      <p className="flex-1 text-sm leading-relaxed text-fd-foreground/50">
                        {entry.desc}
                      </p>
                      <div className="mt-6 flex items-center text-sm font-medium text-fd-primary opacity-80 transition-opacity group-hover:opacity-100">
                        {home.browseDocs}{" "}
                        <CaretRightIcon className="ml-1 size-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 下载平台卡片 */}
          <div className="mt-12 md:mt-16">
            <DownloadCards />
          </div>

          {/* 最新博客 */}
          <section className="mx-auto mt-16 w-full max-w-5xl px-4 sm:px-6 md:mt-24">
            <h2 className="mb-8 text-center text-3xl font-semibold tracking-tight text-fd-foreground">
              {home.latestBlog}
            </h2>

            {featuredPosts.length > 0 ? (
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-3">
                {featuredPosts.map((post, index) => (
                  <Link
                    key={post.url}
                    href={post.url}
                    className="group mx-auto flex w-full max-w-2xl flex-col md:max-w-none"
                  >
                    <div className="relative aspect-[64/27] overflow-hidden rounded-2xl bg-fd-foreground/5">
                      {post.cover ? (
                        <Image
                          src={post.cover}
                          alt={post.title}
                          fill
                          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          sizes="(max-width: 767px) 100vw, 33vw"
                          loading={index === 0 ? "eager" : "lazy"}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-fd-primary/10 to-fd-primary/5">
                          <span className="text-4xl font-bold text-fd-primary/30">
                            {post.title.charAt(0)}
                          </span>
                        </div>
                      )}
                    </div>

                    <h3 className="mt-5 text-lg font-semibold leading-snug tracking-tight text-fd-foreground md:text-xl">
                      {post.title}
                    </h3>
                    {post.description && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-fd-muted-foreground">
                        {post.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-fd-muted-foreground">{home.emptyBlogs}</p>
            )}

            <div className="mt-8 flex justify-center">
              <Link
                href={localizePath("/blog", locale)}
                className="inline-flex items-center text-sm tracking-wide text-fd-foreground transition-colors hover:text-fd-primary"
              >
                {home.allBlogs} <CaretRightIcon className="ml-0.5 size-4" />
              </Link>
            </div>
          </section>

          {/* 第三方社区版 */}
          <div className="mt-16 md:mt-24">
            <ThirdPartyDownloads />
          </div>
        </div>
      </HomeLayout>
      <Footer />
    </>
  );
}
