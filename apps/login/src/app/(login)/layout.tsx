import "@/agora/themes.scss";
import "@/styles/globals.scss";

import { currentAgoraTheme } from "@/agora/branding";
import { AgoraShellProvider } from "@/agora/shell";

import { BackgroundWrapper } from "@/components/background-wrapper";
import { LanguageProvider } from "@/components/language-provider";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Skeleton } from "@/components/skeleton";
import { ThemeProvider } from "@/components/theme-provider";
import ThemeSwitch from "@/components/theme-switch";
import { LANGS, getLanguage } from "@/lib/i18n";
import { getServiceConfig } from "@/lib/server/service-url";
import { getAllowedLanguages, getLegalAndSupportSettings } from "@/lib/server/zitadel";
import * as Tooltip from "@radix-ui/react-tooltip";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Archivo, Lato } from "next/font/google";
import { headers } from "next/headers";
import React, { Suspense } from "react";

const lato = Lato({
  weight: ["400", "700", "900"],
  subsets: ["latin"],
});

// Agora: DUKU's typeface, as on its site
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return { title: t("title") };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const _headers = await headers();
  const { serviceConfig } = getServiceConfig(_headers);
  const agoraTheme = await currentAgoraTheme();

  let languages = LANGS;
  try {
    const settings = await getAllowedLanguages({ serviceConfig });
    if (settings.allowedLanguages?.length) {
      languages = settings.allowedLanguages
        .filter((code) => LANGS.find((l) => l.code === code))
        .map((code) => getLanguage(code));
    }
  } catch (e) {
    console.error("Failed to load supported languages", e);
  }

  // Agora: a site's login draws its own frame, with the languages at the top
  // and the instance's help, terms and privacy links at the bottom
  if (agoraTheme) {
    const legal = await getLegalAndSupportSettings({ serviceConfig }).catch(() => undefined);
    const links = { help: legal?.helpLink, tos: legal?.tosLink, privacy: legal?.privacyPolicyLink };
    return (
      <html
        lang={await getLocale()}
        className={`${archivo.className} ${archivo.variable}`}
        data-agora-theme={agoraTheme}
        suppressHydrationWarning
      >
        <head />
        <body>
          <ThemeProvider>
            <Tooltip.Provider>
              <Suspense fallback={<div className="agora-page" />}>
                <LanguageProvider>
                  <AgoraShellProvider theme={agoraTheme} languages={languages} links={links}>
                    {children}
                  </AgoraShellProvider>
                </LanguageProvider>
              </Suspense>
            </Tooltip.Provider>
          </ThemeProvider>
        </body>
      </html>
    );
  }

  return (
    <html className={`${lato.className}`} suppressHydrationWarning>
      <head />
      <body>
        <ThemeProvider>
          <Tooltip.Provider>
            <Suspense
              fallback={
                <BackgroundWrapper
                  className={`bg-background-light-600 dark:bg-background-dark-600 relative flex min-h-screen flex-col justify-center`}
                >
                  <div className="relative mx-auto w-full max-w-[440px] py-8">
                    <Skeleton>
                      <div className="h-40"></div>
                    </Skeleton>
                    <div className="flex flex-row items-center justify-end space-x-4 py-4">
                      <ThemeSwitch />
                    </div>
                  </div>
                </BackgroundWrapper>
              }
            >
              <LanguageProvider>
                <BackgroundWrapper
                  className={`bg-background-light-600 dark:bg-background-dark-600 relative flex min-h-screen flex-col justify-center`}
                >
                  <div className="relative mx-auto w-full max-w-[1100px] py-8">
                    <div>{children}</div>
                    <div className="mx-auto flex max-w-[440px] flex-row items-center justify-end space-x-4 px-4 py-4 md:max-w-full md:px-8">
                      <LanguageSwitcher languages={languages} />
                      <ThemeSwitch />
                    </div>
                  </div>
                </BackgroundWrapper>
              </LanguageProvider>
            </Suspense>
          </Tooltip.Provider>
        </ThemeProvider>
      </body>
    </html>
  );
}
