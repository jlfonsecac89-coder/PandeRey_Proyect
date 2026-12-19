import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, type Profile } from "./session";

// Capa 2 de la sección 10 del blueprint: cada Server Action/layout staff-only
// debe volver a verificar el rol acá — nunca confiar en que el middleware
// (Capa 1) ya filtró correctamente. Repite también el gate de
// must_change_password (criterio de aceptación de la Fase 2) como defensa
// en profundidad, no solo dependiendo del middleware.
//
// `loginPath` existe para /admin: ese módulo tiene su propio login interno
// por usuario (/admin-login, no debe cruzarse con el login de clientes) —
// todo lo demás sigue cayendo a /auth/login.
export async function requireRole(
  allowed: Profile["role"][],
  loginPath: string = "/auth/login",
): Promise<Profile> {
  const profile = await getCurrentProfile();

  if (!profile) redirect(loginPath);
  if (!profile.is_active) redirect("/");
  if (!allowed.includes(profile.role)) redirect("/");
  if (profile.must_change_password) redirect("/auth/cambiar-password");

  return profile;
}

const GERENTE_FORBIDDEN_MODULES = new Set(["sistema_auditoria", "auditoria", "Configuración", "Auditoría"]);

const BASE_ROLE_MODULE_PERMS: Record<
  Exclude<Profile["role"], "customer" | "repartidor">,
  Record<string, { view: boolean; edit: boolean }>
> = {
  admin: {},
  gerente: {
    Dashboard: { view: true, edit: true },
    Pedidos: { view: true, edit: true },
    "Vigía de impresión": { view: true, edit: true },
    "Retiros por día": { view: true, edit: true },
    "Comandas 80mm": { view: true, edit: true },
    Productos: { view: true, edit: true },
    Campañas: { view: true, edit: true },
    Promociones: { view: true, edit: true },
    Clientes: { view: true, edit: true },
    "Canje de puntos": { view: true, edit: true },
    Reseñas: { view: true, edit: true },
    Sucursales: { view: true, edit: true },
    "Usuarios y Roles": { view: true, edit: true },
  },
  marketing: {
    Dashboard: { view: true, edit: false },
    Productos: { view: true, edit: true },
    Campañas: { view: true, edit: true },
    Promociones: { view: true, edit: true },
    Clientes: { view: true, edit: false },
    "Canje de puntos": { view: true, edit: true },
    Reseñas: { view: true, edit: true },
  },
  operaciones: {
    Dashboard: { view: true, edit: false },
    Pedidos: { view: true, edit: true },
    "Vigía de impresión": { view: true, edit: true },
    "Retiros por día": { view: true, edit: true },
    "Comandas 80mm": { view: true, edit: true },
    Productos: { view: true, edit: false },
    Sucursales: { view: true, edit: false },
  },
};

/**
 * Verifica acceso granular (Ver / Editar) por módulo en Capa 2 (Server Components / Server Actions).
 * Si el usuario tiene `custom_role_id`, evalúa `custom_role_permissions` en Supabase;
 * en caso contrario usa la matriz base del rol. `admin` siempre tiene acceso total.
 */
export async function requirePermission(
  moduleKey: string,
  mode: "view" | "edit" = "view",
  loginPath: string = "/admin-login",
): Promise<Profile> {
  const profile = await requireRole(["admin", "gerente", "marketing", "operaciones"], loginPath);
  if (profile.role === "admin") return profile;
  if (profile.role === "gerente" && GERENTE_FORBIDDEN_MODULES.has(moduleKey)) {
    redirect("/admin");
  }

  if (profile.custom_role_id) {
    const supabase = await createClient();
    const { data: perm } = await supabase
      .from("custom_role_permissions")
      .select("can_view, can_edit")
      .eq("role_id", profile.custom_role_id)
      .eq("module_key", moduleKey)
      .maybeSingle();

    const allowed = mode === "edit" ? Boolean(perm?.can_edit) : Boolean(perm?.can_view || perm?.can_edit);
    if (!allowed) redirect("/admin");
    return profile;
  }

  const basePerm = BASE_ROLE_MODULE_PERMS[profile.role as keyof typeof BASE_ROLE_MODULE_PERMS]?.[moduleKey];
  const allowed = mode === "edit" ? Boolean(basePerm?.edit) : Boolean(basePerm?.view || basePerm?.edit);
  if (!allowed) redirect("/admin");
  return profile;
}
