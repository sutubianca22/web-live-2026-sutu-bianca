const bearerPattern = /^bearer ([A-Za-z0-9_-]{43})$/i;

const deny = (response) =>
  response
    .set("WWW-Authenticate", "Bearer")
    .status(401)
    .json({ error: { code: "authentication_required", message: "Autentificare necesară" } });

export function createAuthentication({ repository, now = () => new Date() }) {
  return async function authenticate(request, response, next) {
    try {
      const match = bearerPattern.exec(request.get("Authorization") ?? "");
      if (!match) return deny(response);

      const token = await repository.findToken(match[1]);
      if (!token || token.revokedAt || new Date(token.expiresAt) <= now()) return deny(response);

      const user = await repository.findUserById(token.userId);
      if (!user || !user.enabled) return deny(response);

      request.principal = Object.freeze({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      });
      request.authenticatedTokenId = token.id;
    } catch (error) {
      return next(error);
    }

    return next();
  };
}
