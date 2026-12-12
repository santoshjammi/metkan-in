"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MobileNav } from "./MobileNav";
import { primaryAction, site } from "@/content/site";

/**
 * Sticky header. Transparent while the hero is behind it, solid ink once the
 * page has scrolled. Only the surface state is client-side: the nav links
 * themselves are plain anchors that exist in the server-rendered HTML.
 *
 * Primary navigation is set at 14px/500 in ivory at 90% so it reads as
 * navigation rather than as secondary meta, and carries a copper rule for
 * hover and for the current page.
 */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  /* One button, chosen by where the visitor already is. */
  const action = primaryAction(pathname);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={[
        "fixed inset-x-0 top-0 z-50 transition-colors duration-300 ease-arc lg:hidden",
        scrolled
          ? "border-b border-line bg-ink"
          : "border-b border-transparent bg-transparent",
      ].join(" ")}
    >
      {/* Anchors the transparent header over the hero photograph. Sits below the
          header content, never intercepts a pointer, and fades out on scroll. */}
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120px]",
          "bg-[linear-gradient(to_bottom,rgba(11,15,19,0.55)_0%,rgba(11,15,19,0.28)_55%,rgba(11,15,19,0)_100%)]",
          "transition-opacity duration-300 ease-arc",
          scrolled ? "opacity-0" : "opacity-100",
        ].join(" ")}
      />

      <div className="shell flex h-16 items-center gap-4 md:h-20">
        {/* No aria-label: the visible wordmark + registered name are the accessible
            name. An aria-label that omits visible text fails WCAG 2.5.3 (label in name). */}
        <Link
          href="/"
          className="group flex shrink-0 flex-col justify-center leading-none"
        >
          <span className="font-display text-[1.35rem] font-bold tracking-[-0.06em] text-ivory">
            {site.name}
          </span>
          <span className="mt-1.5 hidden text-[0.56rem] uppercase leading-none tracking-[0.22em] text-steel-hi sm:block lg:hidden">
            {site.legalName}
          </span>
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3">
          {/* A number people can tap is worth more here than another link. Hidden
              below xl, where it would crowd the bar; the mobile panel carries it. */}
          <a
            href={site.phone.href}
            className="hidden min-h-11 items-center text-[0.8125rem] tabular-nums text-ivory/80 transition-colors duration-200 hover:text-ivory xl:inline-flex"
          >
            {site.phone.display}
          </a>
          <Link
            href={action.href}
            className="hidden min-h-11 items-center justify-center rounded-xs border border-copper bg-copper px-5 text-[0.8rem] font-medium text-ink transition-colors duration-200 hover:border-copper-hi hover:bg-copper-hi md:inline-flex"
          >
            {action.label}
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
