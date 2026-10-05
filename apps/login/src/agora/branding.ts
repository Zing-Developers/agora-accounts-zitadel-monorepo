import "server-only";

import { ThemeMode, type BrandingSettings } from "@zitadel/proto/zitadel/settings/v2/branding_settings_pb";
import { headers } from "next/headers";

import { AGORA_THEMES, AGORA_THEME_HEADER, isAgoraTheme } from "./themes";

const MODES = { dark: ThemeMode.DARK, light: ThemeMode.LIGHT, auto: ThemeMode.AUTO } as const;

// The site's theme for this request, as the proxy found it.
export async function currentAgoraTheme() {
  const id = (await headers()).get(AGORA_THEME_HEADER);
  return isAgoraTheme(id) ? id : undefined;
}

// The organization's branding with the site's colours and mode on top. Logo,
// icon and font stay the organization's: they come from the console.
export async function withAgoraTheme(settings: BrandingSettings | undefined): Promise<BrandingSettings | undefined> {
  const id = await currentAgoraTheme();
  if (!id || !settings) return settings;
  const theme = AGORA_THEMES[id];
  return {
    ...settings,
    // an organization without branding of its own has no themes yet
    lightTheme: { ...settings.lightTheme, ...theme.light } as BrandingSettings["lightTheme"],
    darkTheme: { ...settings.darkTheme, ...theme.dark } as BrandingSettings["darkTheme"],
    themeMode: MODES[theme.mode],
  };
}
