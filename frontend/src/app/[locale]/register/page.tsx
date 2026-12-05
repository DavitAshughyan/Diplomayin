import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import { RegisterForm } from "@/components/auth/RegisterForm";
import { routing } from "@/i18n/routing";

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(hasLocale(routing.locales, locale) ? locale : routing.defaultLocale);
  return <RegisterForm />;
}
