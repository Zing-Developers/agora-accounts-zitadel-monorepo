import "server-only";

import type { NextRequest } from "next/server";

import { createLogger } from "@/lib/server/logger";
import type { ServiceConfig } from "@/lib/server/zitadel";

import { AGORA_THEME_COOKIE, isAgoraTheme, type AgoraThemeId } from "./themes";

const logger = createLogger("agora-theme");

// Which site each OIDC client is, from AGORA_LOGIN_THEMES:
// "<client id>=duku,<client id>=dans". Client ids differ per environment, so
// they live in the deployment, not in the code.
const clients: Map<string, AgoraThemeId> = new Map(
  (process.env.AGORA_LOGIN_THEMES ?? "")
    .split(",")
    .map((pair) => pair.split("=").map((part) => part.trim()))
    .filter((pair): pair is [string, AgoraThemeId] => pair.length === 2 && !!pair[0] && isAgoraTheme(pair[1])),
);

// The site of each auth request already asked about: every step of a sign-in
// carries the same requestId, and the answer never changes. Bounded, oldest out.
const MAX_REMEMBERED = 1000;
const remembered = new Map<string, AgoraThemeId | null>();

async function themeOfRequest(requestId: string, serviceConfig: ServiceConfig): Promise<AgoraThemeId | null> {
  if (remembered.has(requestId)) return remembered.get(requestId)!;
  let theme: AgoraThemeId | null;
  try {
    const { getAuthRequest } = await import("@/lib/server/zitadel");
    const { authRequest } = await getAuthRequest({ serviceConfig, authRequestId: requestId.replace("oidc_", "") });
    theme = (authRequest?.clientId && clients.get(authRequest.clientId)) || null;
  } catch (error) {
    // an expired or unknown request: the login shows its own error, in the default look
    logger.warn("Could not read the auth request", { error: error instanceof Error ? error.message : String(error) });
    return null;
  }
  remembered.set(requestId, theme);
  if (remembered.size > MAX_REMEMBERED) remembered.delete(remembered.keys().next().value!);
  return theme;
}

// The site this request belongs to: from its OIDC request when it has one,
// otherwise from the cookie an earlier step left. Undefined: the default look.
export async function resolveAgoraTheme(
  request: NextRequest,
  serviceConfig: ServiceConfig,
): Promise<AgoraThemeId | undefined> {
  if (!clients.size) return undefined;
  // SAML and device requests have no OIDC client: the default look
  const requestId = request.nextUrl.searchParams.get("requestId");
  if (requestId?.startsWith("oidc_")) return (await themeOfRequest(requestId, serviceConfig)) ?? undefined;
  const kept = request.cookies.get(AGORA_THEME_COOKIE)?.value;
  return isAgoraTheme(kept) ? kept : undefined;
}
