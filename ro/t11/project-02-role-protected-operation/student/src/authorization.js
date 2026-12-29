import { knownPermissions, permissionsByRole } from "./permissions.js";

const knownRoles = Object.keys(permissionsByRole);

const assertKnown = (values, known, label) => {
  if (values.length === 0 || values.some((value) => !known.includes(value))) {
    throw new TypeError(`Configurare invalidă pentru ${label}`);
  }
};

const createGate = (isAllowed) =>
  function authorize(request, response, next) {
    const { principal } = request;

    if (!principal) {
      return response
        .set("WWW-Authenticate", "Bearer")
        .status(401)
        .json({ error: { code: "authentication_required", message: "Autentificare necesară" } });
    }

    if (!isAllowed(principal)) {
      return response.status(403).json({ error: { code: "forbidden", message: "Acces interzis" } });
    }

    return next();
  };

export function requireRole(...roles) {
  assertKnown(roles, knownRoles, "roluri");
  return createGate((principal) => roles.includes(principal.role));
}

export function requirePermission(...permissions) {
  assertKnown(permissions, knownPermissions, "permisiuni");
  return createGate((principal) => {
    const granted = Object.hasOwn(permissionsByRole, principal.role) ? permissionsByRole[principal.role] : [];
    return permissions.every((permission) => granted.includes(permission));
  });
}
