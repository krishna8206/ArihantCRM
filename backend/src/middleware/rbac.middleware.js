const ApiError = require('../utils/ApiError');

/**
 * Resolves effective permissions for a user on a given module.
 * Custom per-user overrides take precedence over role permissions when defined.
 */
function getEffectiveModulePermissions(user, moduleName) {
  if (!user || !user.role) return [];
  if (user.role.name === 'Admin') {
    return ['View', 'Add', 'Edit', 'Delete', 'Export', 'Manage'];
  }

  if (user.customPermissions && typeof user.customPermissions.get === 'function') {
    const override = user.customPermissions.get(moduleName);
    if (Array.isArray(override)) {
      return override;
    }
  } else if (user.customPermissions && Array.isArray(user.customPermissions[moduleName])) {
    return user.customPermissions[moduleName];
  }

  return (user.role.permissions && user.role.permissions[moduleName]) || [];
}

/**
 * Express middleware enforcing module + action permission (View/Add/Edit/Delete/Export/Manage).
 */
function authorize(moduleName, requiredPermission) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    const permissions = getEffectiveModulePermissions(req.user, moduleName);
    if (!permissions.includes(requiredPermission)) {
      return next(
        new ApiError(
          403,
          `Access denied: '${requiredPermission}' permission required for '${moduleName}' module.`
        )
      );
    }

    return next();
  };
}

module.exports = { authorize, getEffectiveModulePermissions };
