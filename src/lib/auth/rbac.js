export const ROLE = {
  ROOT: "Root",
  MOD: "GOLMod",
  STAFF: "GOLStaff",
  MERCHANT: "Merchant",
  CUSTOMER: "Customer",
};

export function hasRole(user, roles = []) {
  if (!user) return false;
  return roles.includes(user.role);
}

