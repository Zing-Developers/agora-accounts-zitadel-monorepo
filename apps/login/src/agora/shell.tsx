"use client";

// Agora: the frame around every page of a site's login, after the Conta Agora
// canvas (docs/design/conta-agora-login in agora-workspace). On a phone, one
// column with the mark and the language at the top and the links at the
// bottom; from 640px, the same column in a 440px card over the background.
// The pages keep their two zones, title and form: the frame only wraps them.

import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeWrapper } from "@/components/theme-wrapper";
import type { Lang } from "@/lib/i18n";
import type { BrandingSettings } from "@zitadel/proto/zitadel/settings/v2/branding_settings_pb";
import { useLocale } from "next-intl";
import { Children, createContext, ReactNode, useContext } from "react";

import { AGORA_THEMES, type AgoraThemeId } from "./themes";

export type AgoraLinks = { help?: string; tos?: string; privacy?: string };

type Shell = { theme: AgoraThemeId; languages: Lang[]; links: AgoraLinks };

const ShellContext = createContext<Shell | undefined>(undefined);

// Set by the layout when the request belongs to a site; undefined otherwise.
export function AgoraShellProvider({ children, ...shell }: Shell & { children: ReactNode }) {
  return <ShellContext.Provider value={shell}>{children}</ShellContext.Provider>;
}

export const useAgoraShell = () => useContext(ShellContext);

// The footer is ours, so its words are too: the three languages the login offers.
const FOOTER = {
  pt: { help: "Ajuda", tos: "Termos", privacy: "Privacidade" },
  en: { help: "Help", tos: "Terms", privacy: "Privacy" },
  fr: { help: "Aide", tos: "Conditions", privacy: "Confidentialité" },
} as const;

function Mark({ theme, branding }: { theme: AgoraThemeId; branding?: BrandingSettings }) {
  const { wordmark } = AGORA_THEMES[theme];
  // the organization's logo from the console wins over the text mark
  const logo =
    AGORA_THEMES[theme].mode === "light"
      ? branding?.lightTheme?.logoUrl || branding?.darkTheme?.logoUrl
      : branding?.darkTheme?.logoUrl || branding?.lightTheme?.logoUrl;

  if (logo) return <img className="agora-logo" src={logo} alt={wordmark.name} />;
  return (
    <span className="agora-wordmark" aria-label={wordmark.name}>
      <span aria-hidden="true">{wordmark.name}</span>
      {wordmark.tagline && <small aria-hidden="true">{wordmark.tagline}</small>}
    </span>
  );
}

export function AgoraShell({ branding, children }: { branding?: BrandingSettings; children: ReactNode }) {
  const shell = useAgoraShell()!;
  const locale = useLocale();
  const words = FOOTER[locale as keyof typeof FOOTER] ?? FOOTER.en;

  const zones = Children.toArray(children);
  const links = (["help", "tos", "privacy"] as const).filter((key) => shell.links[key]);

  return (
    <ThemeWrapper branding={branding}>
      <div className="agora-page">
        <div className="agora-card">
          <header className="agora-top">
            <Mark theme={shell.theme} branding={branding} />
            {shell.languages.length > 1 && (
              <div className="agora-lang">
                <LanguageSwitcher languages={shell.languages} />
              </div>
            )}
          </header>

          <main className="agora-body">
            {zones.length > 1 ? (
              <>
                <div className="agora-head">{zones[0]}</div>
                <div className="agora-form">{zones.slice(1)}</div>
              </>
            ) : (
              <div className="agora-form">{children}</div>
            )}
          </main>

          {links.length > 0 && (
            <footer className="agora-foot">
              {links.map((key) => (
                <a key={key} href={shell.links[key]} target="_blank" rel="noreferrer">
                  {words[key]}
                </a>
              ))}
            </footer>
          )}
        </div>
      </div>
    </ThemeWrapper>
  );
}
