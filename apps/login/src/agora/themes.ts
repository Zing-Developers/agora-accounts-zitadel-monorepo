// Agora: one look per site. The login reads the OIDC client behind the
// request and dresses itself in that site's colours. Everything else
// (flows, settings, texts) stays as ZITADEL ships it.
//
// Colours feed ZITADEL's own palette (helpers/colors computes every shade
// from these four), so the components need no change.

export type AgoraThemeId = "duku";

type Colors = { backgroundColor: string; fontColor: string; primaryColor: string; warnColor: string };

export type AgoraTheme = {
  // the site is dark only: the login is too, without the light/dark switch
  mode: "dark" | "light" | "auto";
  light: Colors;
  dark: Colors;
  // the mark at the top of the card when the organization has no logo
  wordmark: { name: string; tagline?: string };
};

// DUKU Barela: the site's palette (apps/web globals.css in the DUKU repo).
const duku: Colors = {
  backgroundColor: "#090807", // ink
  fontColor: "#f3ece0", // cream
  primaryColor: "#e3ae4f", // gold
  warnColor: "#d6624a", // terra
};

export const AGORA_THEMES: Record<AgoraThemeId, AgoraTheme> = {
  duku: { mode: "dark", light: duku, dark: duku, wordmark: { name: "DUKU BARELA", tagline: "Grogue · Santiago" } },
};

export const isAgoraTheme = (value: string | null | undefined): value is AgoraThemeId =>
  !!value && Object.hasOwn(AGORA_THEMES, value);

// Set by the proxy on every request whose site is known; read by the layout
// and by getBrandingSettings.
export const AGORA_THEME_HEADER = "x-agora-theme";
// Keeps the site for the steps that arrive without a requestId (the link in
// a verification email opened in the same browser, say).
export const AGORA_THEME_COOKIE = "agora-login-theme";
