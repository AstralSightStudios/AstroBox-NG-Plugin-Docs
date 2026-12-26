"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { collectBlogTags, type BlogListItem } from "@/lib/blog-utils";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

interface BlogListProps {
  posts: BlogListItem[];
}

export function BlogList({ posts }: BlogListProps) {
  const { locale } = useI18n();
  const { blog } = getMessages(resolveLocale(locale));
  const tags = useMemo(() => collectBlogTags(posts), [posts]);

  const [activeTag, setActiveTag] = useState<string | null>(null);
  const filtered = activeTag
    ? posts.filter((post) => post.tags.includes(activeTag))
    : posts;

  return (
    <div>
      {tags.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-x-1 gap-y-2">
          <FilterTab active={activeTag === null} onClick={() => setActiveTag(null)}>
            {blog.allTags}
          </FilterTab>
          {tags.map((tag) => (
            <FilterTab
              key={tag}
              active={activeTag === tag}
              onClick={() => setActiveTag(tag)}
            >
              {tag}
            </FilterTab>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((post, index) => (
          <BlogCard key={post.url} post={post} priority={index === 0} />
        ))}
      </div>
    </div>
  );
}

function FilterTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        active
          ? "rounded-xl bg-fd-foreground/10 px-4 py-1.5 text-sm font-medium text-fd-foreground"
          : "rounded-xl px-4 py-1.5 text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground"
      }
    >
      {children}
    </button>
  );
}

function BlogCard({
  post,
  priority,
}: {
  post: BlogListItem;
  priority: boolean;
}) {
  return (
    <Link
      href={post.url}
      className={
        post.cover
          ? "group flex flex-col"
          : "group flex flex-col rounded-2xl border border-fd-border bg-fd-foreground/[0.02] p-5 transition-colors hover:border-fd-primary/40 hover:bg-fd-primary/5"
      }
    >
      {post.cover && (
        <div className="relative aspect-[64/27] overflow-hidden rounded-2xl bg-fd-foreground/5">
          <Image
            src={post.cover}
            alt={post.title}
            fill
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            loading={priority ? "eager" : "lazy"}
          />
        </div>
      )}

      <h2 className={`${post.cover ? "mt-5 " : ""}text-lg font-semibold leading-snug tracking-tight text-fd-foreground md:text-xl`}>
        {post.title}
      </h2>

      {post.description && (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-fd-muted-foreground">
          {post.description}
        </p>
      )}
    </Link>
  );
}
