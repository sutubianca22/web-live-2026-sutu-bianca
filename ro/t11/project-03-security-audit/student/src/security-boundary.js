const PROFILE_SEARCH_SQL =
  "SELECT id, name, biography, avatar_url AS avatarUrl FROM profiles WHERE name LIKE ? ORDER BY name";
const AVATAR_FALLBACK = "/assets/avatar-placeholder.svg";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const isExactOrigin = (value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && url.origin === value;
  } catch {
    return false;
  }
};

export function loadSecurityConfig(env) {
  const sessionSecret = env.APP_SESSION_SECRET;

  if (typeof sessionSecret !== "string" || Buffer.byteLength(sessionSecret) < 32) {
    throw new Error("APP_SESSION_SECRET lipsește sau este prea scurt");
  }

  const origins = String(env.APP_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0 || !origins.every(isExactOrigin)) {
    throw new Error("APP_TRUSTED_ORIGINS trebuie să conțină origini exacte");
  }

  return Object.freeze({ sessionSecret, trustedOrigins: new Set(origins) });
}

export function corsForTrustedOrigin({ trustedOrigins }) {
  return function cors(request, response, next) {
    const origin = request.get("origin");
    response.vary("Origin");

    if (origin === undefined) return next();

    if (!trustedOrigins.has(origin)) {
      return response.status(403).json({ error: { code: "origin_forbidden", message: "Origine nepermisă" } });
    }

    response.set("Access-Control-Allow-Origin", origin);
    response.set("Access-Control-Allow-Credentials", "true");

    if (request.method === "OPTIONS" && request.get("access-control-request-method")) {
      response.set("Access-Control-Allow-Methods", "GET, PATCH");
      response.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-CSRF-Token");
      return response.status(204).end();
    }

    return next();
  };
}

export function requireCsrf({ compareTokens }) {
  return function csrf(request, response, next) {
    if (request.authMethod !== "cookie" || SAFE_METHODS.has(request.method)) return next();

    const supplied = request.get("x-csrf-token") ?? "";

    if (!compareTokens(request.sessionCsrfToken, supplied)) {
      return response.status(403).json({ error: { code: "csrf_failed", message: "Verificare CSRF eșuată" } });
    }

    return next();
  };
}

export function buildProfileSearch(term) {
  const value = typeof term === "string" ? term.trim() : "";

  if (value.length === 0 || value.length > 80) {
    const error = new TypeError("Termenul de căutare trebuie să aibă între 1 și 80 de caractere");
    error.status = 400;
    error.code = "invalid_search";
    throw error;
  }

  return { sql: PROFILE_SEARCH_SQL, parameters: [`%${value}%`] };
}

const escapeText = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const escapeAttribute = (value) => escapeText(value).replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const safeAvatarUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : AVATAR_FALLBACK;
  } catch {
    return AVATAR_FALLBACK;
  }
};

export function renderProfileCard(profile) {
  const avatar = escapeAttribute(safeAvatarUrl(profile.avatarUrl));
  const name = escapeAttribute(profile.name);
  const heading = escapeText(profile.name);
  const biography = escapeText(profile.biography);

  return `<article><img src="${avatar}" alt="${name}"><h2>${heading}</h2><p>${biography}</p></article>`;
}