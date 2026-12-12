"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navGroups, primaryAction, site } from "@/content/site";

/**
 * The left rail: the site's whole navigation, on the left edge of the page.
 *
 * Desktop only (lg and up). On smaller screens the top bar keeps the logo and a
 * menu trigger, and this list moves into the full-screen panel.
 *
 * Why a rail rather than a bar: the page is an editorial scroll, and a horizontal
 * bar competes with the headline for the first fixation while forcing the labels
 * into one line of shrinking space. A rail gives the nav its own column, so it
 * can carry the two audiences as labelled groups without truncating anything —
 * and it stays visible while the page scrolls, which a bar does not.
 */
export function SiteRail() {
  const pathname = usePathname();
  const action = primaryAction(pathname);

  return (
    <aside
      aria-label="Site"
      className="fixed inset-y-0 left-0 z-50 hidden w-60 flex-col overflow-y-auto border-r border-line bg-ink px-5 py-6 lg:flex"
    >
      <Link href="/" className="flex flex-col leading-none">
        <span className="font-display text-[1.5rem] font-bold tracking-[-0.06em] text-ivory">
          {site.name}
        </span>
        <span className="mt-2 text-[0.55rem] uppercase leading-relaxed tracking-[0.2em] text-steel-hi">
          {site.legalName}
        </span>
      </Link>

      <nav aria-label="Primary" className="mt-9">
        {navGroups.map((group) => (
          <div key={group.id} className="mb-6">
            <p className="mb-2 text-[0.58rem] uppercase tracking-[0.22em] text-steel-hi">
              {group.label}
            </p>
            <ul className="flex flex-col">
              {group.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={[
                        "flex min-h-10 items-center border-l-2 pl-3 text-[0.9rem]",
                        "transition-colors duration-200 ease-arc",
                        active
                          ? "border-copper text-ivory"
                          : "border-transparent text-ivory/75 hover:border-line hover:text-ivory",
                      ].join(" ")}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto pt-6">
        <Link
          href={action.href}
          className="flex min-h-11 w-full items-center justify-center rounded-xs border border-copper bg-copper px-4 text-[0.8rem] font-medium text-ink transition-colors duration-200 hover:border-copper-hi hover:bg-copper-hi"
        >
          {action.label}
        </Link>

        {!site.phone.placeholder && site.phone.href.length > 0 ? (
          <a
            href={site.phone.href}
            className="mt-4 flex min-h-10 items-center text-[0.8rem] tabular-nums text-ivory/70 transition-colors duration-200 hover:text-ivory"
          >
            {site.phone.display}
          </a>
        ) : null}
      </div>
    </aside>
  );
}
