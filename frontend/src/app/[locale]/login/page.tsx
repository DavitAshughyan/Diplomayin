import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import { LoginForm } from "@/components/auth/LoginForm";
import { routing } from "@/i18n/routing";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(hasLocale(routing.locales, locale) ? locale : routing.defaultLocale);
  return <LoginForm />;
}
