import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { routing } from "@/i18n/routing";

export default async function ForgotPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(hasLocale(routing.locales, locale) ? locale : routing.defaultLocale);
  return <ForgotPasswordForm />;
}
