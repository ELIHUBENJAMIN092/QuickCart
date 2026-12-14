// Rol que da acceso al panel de administración y rol que se asigna al quitarlo.
export const ADMIN_ROLE = "seller";
export const REVOKED_ROLE = "customer";

export function normalizeAdminEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function isValidAdminEmail(email) {
  return email.length > 0 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function normalizeAdminName(value) {
  return String(value ?? "").trim().slice(0, 80);
}

export function toAdminView(profile) {
  return {
    id: profile.id,
    name: profile.name || "",
    email: profile.email || "",
    role: profile.role,
  };
}
