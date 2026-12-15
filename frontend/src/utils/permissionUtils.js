export function hasPermission(user, moduleName, action) {
  if (!user) return false;
  const roleName = typeof user.role === 'string' ? user.role : user.role?.name;
  if (roleName === 'Admin') return true;
  const modPerms = user.permissions?.[moduleName] || [];
  return modPerms.includes(action);
}
