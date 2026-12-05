import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";

import { SectionIcon } from "@/components/layout/SectionIcon";
import { Link } from "@/i18n/navigation";
import type { LearningSection } from "@/lib/sections";

export async function SectionCard({
  section,
  locale,
}: {
  section: LearningSection;
  locale: string;
}) {
  const tHome = await getTranslations({ locale, namespace: "Home" });
  const tNav = await getTranslations({ locale, namespace: "Nav" });
  const tSections = await getTranslations({ locale, namespace: "Sections" });

  const title = tSections(`${section.slug}.title`);
  const shortDescription = tSections(`${section.slug}.shortDescription`);
  const highlights = tSections.raw(`${section.slug}.highlights`) as string[];

  return (
    <Link
      href={section.href}
      className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs transition hover:border-zinc-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900 transition group-hover:bg-zinc-950 group-hover:text-white dark:bg-zinc-800 dark:text-zinc-100 dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-950">
            <SectionIcon icon={section.icon} className="size-5" />
          </span>
          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {section.levels}
          </span>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {title}
          </h3>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {shortDescription}
          </p>
        </div>

        <ul className="space-y-1.5 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {highlights.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="size-1.5 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex items-center gap-1.5 text-sm font-medium text-zinc-900 transition-transform group-hover:translate-x-0.5 dark:text-zinc-100">
        <span>
          {tHome("explorePrefix")} {tNav(section.slug)}
        </span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </div>
    </Link>
  );
}
