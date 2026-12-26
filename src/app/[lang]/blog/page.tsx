import type { Metadata } from "next";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { baseOptions } from "@/lib/layout.shared";
import { blogSource } from "@/lib/blog-source";
import { localizePath, resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { getSiteMeta } from "@/lib/site-config";
import { Footer } from "@/components/footer";
import { BlogBreadcrumb } from "@/components/blog-breadcrumb";
import { BlogList } from "@/components/blog-list";
import { sortBlogItems, toBlogListItem } from "@/lib/blog-utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  const siteMeta = getSiteMeta(locale);
  const { meta } = getMessages(locale);
  const pageTitle = `${meta.blogTitle} | ${siteMeta.title}`;
  const canonical = localizePath("/blog", locale);

  return {
    title: pageTitle,
    description: meta.blogDescription,
    alternates: {
      canonical,
      languages: {
        "zh-CN": "/blog",
        en: "/en/blog",
      },
    },
    openGraph: {
      type: "website",
      locale: siteMeta.ogLocale,
      url: canonical,
      title: pageTitle,
      description: meta.blogDescription,
      siteName: siteMeta.title,
    },
    twitter: {
      card: "summary",
      title: pageTitle,
      description: meta.blogDescription,
    },
  };
}

export default async function BlogPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  const { blog } = getMessages(locale);
  const posts = sortBlogItems(blogSource.getPages(locale).map(toBlogListItem));

  return (
    <HomeLayout {...baseOptions({ locale })} className="bg-fd-background">
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 md:py-16">
        <BlogBreadcrumb
          items={[
            { label: blog.home, href: localizePath("/", locale) },
            { label: blog.blog },
          ]}
        />

        <header className="mt-6 mb-10">
          <h1 className="text-4xl font-semibold tracking-tight text-fd-foreground md:text-5xl">
            {blog.blog}
          </h1>
          <p className="mt-4 text-lg text-fd-muted-foreground">
            {blog.subtitle}
          </p>
        </header>

        {posts.length === 0 ? (
          <div className="rounded-2xl bg-fd-foreground/5 p-12 text-center">
            <p className="text-fd-muted-foreground">{blog.empty}</p>
          </div>
        ) : (
          <BlogList posts={posts} />
        )}
      </div>
      <Footer />
    </HomeLayout>
  );
}
