"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { GraduationCap, LayoutDashboard, LogOut, Menu, Settings, X } from "lucide-react";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth-context";
import { ALL_PUBLIC_SECTIONS, MY_LEARNING_SPACE_LINK } from "@/lib/sections";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const { user, preferences, isLoading, logout } = useAuth();
  const tCommon = useTranslations("Common");
  const tNav = useTranslations("Nav");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const handleCloseMenu = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="flex min-h-16 w-full items-center justify-between gap-2 px-4 py-2 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          onClick={handleCloseMenu}
          className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
            <GraduationCap className="size-4" aria-hidden="true" />
          </span>
          <span className="text-sm sm:text-base">{tCommon("brand")}</span>
        </Link>

        {/* Desktop Navigation (>=1024px) */}
        <nav
          aria-label="Main navigation"
          className="hidden min-w-0 flex-1 flex-wrap items-center justify-center gap-0.5 lg:flex xl:gap-1"
        >
          {ALL_PUBLIC_SECTIONS.map((section) => {
            const active = isActive(section.href);
            return (
              <Link
                key={section.slug}
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors xl:px-2.5",
                  active
                    ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50",
                )}
              >
                {tNav(section.slug)}
              </Link>
            );
          })}

          {user ? (
            <Link
              href={MY_LEARNING_SPACE_LINK.href}
              aria-current={isActive(MY_LEARNING_SPACE_LINK.href) ? "page" : undefined}
              className={cn(
                "ml-1 inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors xl:px-2.5",
                isActive(MY_LEARNING_SPACE_LINK.href)
                  ? "bg-emerald-600 text-white"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60",
              )}
            >
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              {tNav("learningSpace")}
            </Link>
          ) : null}
        </nav>

        {/* Desktop Language Switcher, Settings & Auth Actions */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <LanguageSwitcher />

          <Link
            href="/settings"
            aria-label={tNav("settings")}
            title={tNav("settings")}
            aria-current={isActive("/settings") ? "page" : undefined}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-lg border transition",
              isActive("/settings")
                ? "border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50",
            )}
          >
            <Settings className="size-4" aria-hidden="true" />
          </Link>

          {isLoading ? (
            <span className="text-xs text-zinc-400">...</span>
          ) : user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                className="hidden max-w-[130px] truncate rounded-md px-2 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 xl:inline dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                title={user.email}
              >
                {preferences?.display_name || user.email}
              </Link>
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                <LogOut className="size-3.5" aria-hidden="true" />
                {tCommon("signOut")}
              </Button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-xs font-medium whitespace-nowrap text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
              >
                {tCommon("signIn")}
              </Link>
              <Link
                href="/register"
                className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-2.5 text-xs font-medium whitespace-nowrap text-primary-foreground transition hover:bg-primary/90"
              >
                {tCommon("getStarted")}
              </Link>
            </>
          )}
        </div>

        {/* Tablet & Mobile Controls (<1024px) */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <Link
            href="/settings"
            onClick={handleCloseMenu}
            aria-label={tNav("settings")}
            title={tNav("settings")}
            aria-current={isActive("/settings") ? "page" : undefined}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-lg border transition",
              isActive("/settings")
                ? "border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800",
            )}
          >
            <Settings className="size-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? tNav("closeMenu") : tNav("openMenu")}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {mobileMenuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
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
                  <span>{tNav(section.slug)}</span>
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
                {tNav("learningSpace")}
              </Link>
            ) : null}
            <Link
              href="/settings"
              onClick={handleCloseMenu}
              aria-current={isActive("/settings") ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium sm:col-span-2",
                isActive("/settings")
                  ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900",
              )}
            >
              <Settings className="size-4" aria-hidden="true" />
              {tNav("settings")}
            </Link>
          </nav>

          <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <Link
                  href="/profile"
                  onClick={handleCloseMenu}
                  className="truncate text-xs font-medium text-zinc-700 underline-offset-4 hover:underline dark:text-zinc-300"
                >
                  {preferences?.display_name || user.email}
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleCloseMenu();
                    void logout();
                  }}
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  {tCommon("signOut")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  href="/login"
                  onClick={handleCloseMenu}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {tCommon("signIn")}
                </Link>
                <Link
                  href="/register"
                  onClick={handleCloseMenu}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
                >
                  {tCommon("getStarted")}
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
