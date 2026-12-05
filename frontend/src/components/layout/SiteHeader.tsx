"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, LayoutDashboard, LogOut, Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { ALL_PUBLIC_SECTIONS, MY_LEARNING_SPACE_LINK } from "@/lib/sections";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const handleCloseMenu = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          onClick={handleCloseMenu}
          className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
            <GraduationCap className="size-4" aria-hidden="true" />
          </span>
          <span className="text-sm sm:text-base">Learn English</span>
        </Link>

        {/* Desktop Navigation (>=1024px) */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-0.5 lg:flex xl:gap-1"
        >
          {ALL_PUBLIC_SECTIONS.map((section) => {
            const active = isActive(section.href);
            return (
              <Link
                key={section.slug}
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors xl:px-2.5 xl:text-sm",
                  active
                    ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50",
                )}
              >
                {section.navLabel}
              </Link>
            );
          })}

          {user ? (
            <Link
              href={MY_LEARNING_SPACE_LINK.href}
              aria-current={isActive(MY_LEARNING_SPACE_LINK.href) ? "page" : undefined}
              className={cn(
                "ml-1 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors xl:text-sm",
                isActive(MY_LEARNING_SPACE_LINK.href)
                  ? "bg-emerald-600 text-white"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60",
              )}
            >
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              {MY_LEARNING_SPACE_LINK.navLabel}
            </Link>
          ) : null}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {isLoading ? (
            <span className="text-xs text-zinc-400">...</span>
          ) : user ? (
            <div className="flex items-center gap-2">
              <span
                className="hidden max-w-[140px] truncate text-xs text-zinc-600 xl:inline dark:text-zinc-400"
                title={user.email}
              >
                {user.email}
              </span>
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                <LogOut className="size-3.5" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-8 items-center justify-center rounded-lg px-3 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition hover:bg-primary/90"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Tablet & Mobile Menu Button (<1024px) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex size-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100 lg:hidden dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {mobileMenuOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-zinc-200 bg-white px-4 py-4 lg:hidden dark:border-zinc-800 dark:bg-zinc-950"
        >
          <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {ALL_PUBLIC_SECTIONS.map((section) => {
              const active = isActive(section.href);
              return (
                <Link
                  key={section.slug}
                  href={section.href}
                  onClick={handleCloseMenu}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                      : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900",
                  )}
                >
                  <span>{section.navLabel}</span>
                  <span className="text-xs opacity-70">{section.levels}</span>
                </Link>
              );
            })}

            {user ? (
              <Link
                href={MY_LEARNING_SPACE_LINK.href}
                onClick={handleCloseMenu}
                aria-current={isActive(MY_LEARNING_SPACE_LINK.href) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium sm:col-span-2",
                  isActive(MY_LEARNING_SPACE_LINK.href)
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
                )}
              >
                <LayoutDashboard className="size-4" aria-hidden="true" />
                {MY_LEARNING_SPACE_LINK.navLabel}
              </Link>
            ) : null}
          </nav>

          <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                  {user.email}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleCloseMenu();
                    void logout();
                  }}
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  Sign out
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  href="/login"
                  onClick={handleCloseMenu}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={handleCloseMenu}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
