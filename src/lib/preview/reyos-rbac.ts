export type ReyosRole = "Superadmin" | "Gerente" | "Operaciones" | "Marketing";

export type ReyosModule =
  | "dashboard"
  | "retiros"
  | "pedidos"
  | "vigia_impresion"
  | "comandas"
  | "catalogo"
  | "campanas"
  | "promociones"
  | "editor_tienda"
  | "clientes_rfm"
  | "fidelizacion"
  | "resenas"
  | "finanzas"
  | "cierre_diario"
  | "usuarios"
  | "usuarios_roles"
  | "sucursales"
  | "sistema_auditoria"
  | "auditoria";

export type AccessLevel = "Sin acceso" | "Parcial" | "Completo";

export type ModulePermission = { view: boolean; edit: boolean };

export const ROLE_MODULE_GROUPS: {
  domain: string;
  items: { key: string; label: string; adminOnlyForGrant?: boolean }[];
}[] = [
  {
    domain: "01 · Seguimiento y Control",
    items: [{ key: "Dashboard", label: "Dashboard" }],
  },
  {
    domain: "02 · Operación",
    items: [
      { key: "Pedidos", label: "Pedidos" },
      { key: "Vigía de impresión", label: "Vigía de impresión" },
      { key: "Retiros por día", label: "Retiros por día" },
      { key: "Comandas 80mm", label: "Comandas 80mm" },
    ],
  },
  {
    domain: "03 · Producto y Categorías",
    items: [{ key: "Productos", label: "Productos (Catálogo y Carga masiva)" }],
  },
  {
    domain: "04 · Comercial y Marketing",
    items: [
      { key: "Campañas", label: "Campañas" },
      { key: "Promociones", label: "Promociones" },
      { key: "Web Studio", label: "Web Studio" },
    ],
  },
  {
    domain: "05 · Clientes y Fidelización",
    items: [
      { key: "Clientes", label: "Clientes (CRM y RFM)" },
      { key: "Canje de puntos", label: "Canje de puntos" },
      { key: "Reseñas", label: "Reseñas" },
    ],
  },
  {
    domain: "06 · Finanzas",
    items: [
      { key: "Análisis de ventas", label: "Análisis de ventas" },
      { key: "Venta diaria y Cierre", label: "Venta diaria y Cierre" },
    ],
  },
  {
    domain: "07 · Configuración y Seguridad",
    items: [
      { key: "Sucursales", label: "Sucursales" },
      { key: "Usuarios y Roles", label: "Usuarios y Roles", adminOnlyForGrant: true },
      { key: "Configuración", label: "Configuración (Ajustes del sistema)", adminOnlyForGrant: true },
      { key: "Auditoría", label: "Auditoría", adminOnlyForGrant: true },
    ],
  },
];

export type CustomRoleDef = {
  id: string;
  name: string;
  description: string;
  permissions: Record<string, AccessLevel>;
  moduleMatrix?: Record<string, ModulePermission>;
};

export function normalizeRoleMatrix(role: CustomRoleDef): Record<string, ModulePermission> {
  const result: Record<string, ModulePermission> = {};
  for (const grp of ROLE_MODULE_GROUPS) {
    for (const item of grp.items) {
      const explicit = role.moduleMatrix?.[item.key];
      if (explicit) {
        result[item.key] = { view: !!explicit.view, edit: !!explicit.edit };
      } else {
        const legacy = role.permissions[item.key] ?? role.permissions[item.key.split(" ")[0]] ?? "Sin acceso";
        result[item.key] =
          legacy === "Completo"
            ? { view: true, edit: true }
            : legacy === "Parcial"
              ? { view: true, edit: false }
              : { view: false, edit: false };
      }
    }
  }
  return result;
}

export type ReyosAction = "read" | "create" | "update" | "approve" | "export" | "archive" | "rollback";

export type StateMachineKey =
  | "payment"
  | "manualVerification"
  | "orderOperation"
  | "reservation"
  | "printJob"
  | "refund";

export const RBAC_RULES: Record<ReyosRole, Partial<Record<ReyosModule, ReyosAction[]>>> = {
  Superadmin: {
    dashboard: ["read", "export"],
    retiros: ["read", "create", "update", "approve", "export", "archive", "rollback"],
    pedidos: ["read", "create", "update", "approve", "export", "archive", "rollback"],
    vigia_impresion: ["read", "create", "update", "approve"],
    comandas: ["read", "create", "update", "approve"],
    catalogo: ["read", "create", "update", "approve", "export", "archive"],
    campanas: ["read", "create", "update", "approve", "archive"],
    promociones: ["read", "create", "update", "archive"],
    editor_tienda: ["read", "create", "update", "approve"],
    clientes_rfm: ["read", "update", "export"],
    fidelizacion: ["read", "create", "update", "archive"],
    resenas: ["read", "approve", "archive"],
    finanzas: ["read", "create", "update", "approve", "export"],
    cierre_diario: ["read", "create", "update", "approve", "export", "rollback"],
    usuarios: ["read", "create", "update", "approve", "archive"],
    usuarios_roles: ["read", "create", "update", "approve", "archive"],
    sucursales: ["read", "create", "update", "archive"],
    sistema_auditoria: ["read", "update", "export"],
    auditoria: ["read", "export"],
  },
  // Regla PMO: Gerencia NO accede a Usuarios, Finanzas/Cierre ni Auditoría, ni crea Superadmin/Gerente.
  Gerente: {
    dashboard: ["read", "export"],
    retiros: ["read", "create", "update", "approve", "export"],
    pedidos: ["read", "create", "update", "approve", "export", "rollback"],
    vigia_impresion: ["read", "create", "update", "approve"],
    comandas: ["read", "create", "update", "approve"],
    catalogo: ["read", "create", "update", "archive"],
    campanas: ["read", "create", "update", "approve", "archive"],
    promociones: ["read", "create", "update", "archive"],
    editor_tienda: ["read", "update", "approve"],
    clientes_rfm: ["read", "update", "export"],
    fidelizacion: ["read", "create", "update"],
    resenas: ["read", "approve", "archive"],
    sucursales: ["read", "update"],
    usuarios: ["read", "create", "update"],
    usuarios_roles: ["read", "create", "update"],
    sistema_auditoria: ["read", "update"],
  },
  Operaciones: {
    dashboard: ["read"],
    retiros: ["read", "create", "update", "approve"],
    pedidos: ["read", "update", "approve"],
    vigia_impresion: ["read", "create", "update"],
    comandas: ["read", "create", "update"],
    catalogo: ["read"],
    sucursales: ["read"],
  },
  Marketing: {
    dashboard: ["read", "export"],
    catalogo: ["read", "create", "update"],
    campanas: ["read", "create", "update", "archive"],
    promociones: ["read", "create", "update", "archive"],
    editor_tienda: ["read", "create", "update", "approve"],
    clientes_rfm: ["read", "export"],
    fidelizacion: ["read", "create", "update"],
    resenas: ["read", "approve"],
  },
};

export function canPerformAction(role: ReyosRole, mod: ReyosModule, action: ReyosAction): boolean {
  const list = RBAC_RULES[role]?.[mod];
  return Array.isArray(list) && list.includes(action);
}

export function canReadAudit(role: ReyosRole): boolean {
  return role === "Superadmin";
}

export function validateUserRoleAssignment(actorRole: ReyosRole, targetRole: string): { ok: boolean; error?: string } {
  if (!canPerformAction(actorRole, "usuarios", "create")) {
    return {
      ok: false,
      error: `Permiso denegado: el rol ${actorRole} no tiene acceso al módulo de Usuarios y Permisos.`,
    };
  }
  if (actorRole !== "Superadmin" && (targetRole === "Superadmin" || targetRole === "Gerente")) {
    return {
      ok: false,
      error: `Escalamiento bloqueado: ${actorRole} no puede crear ni asignar el rol ${targetRole}.`,
    };
  }
  return { ok: true };
}

interface TransitionSpec {
  from: string;
  to: string;
  roles: ReyosRole[];
  requiresReason: boolean;
  requiresPaid?: boolean;
}

const TRANSITIONS: Record<StateMachineKey, TransitionSpec[]> = {
  payment: [
    { from: "Pendiente de pago", to: "En verificación", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "Pendiente de pago", to: "Aprobado", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: true },
    { from: "En verificación", to: "Aprobado", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "En verificación", to: "Rechazado", roles: ["Superadmin", "Gerente"], requiresReason: true },
    { from: "Aprobado", to: "Reembolso solicitado", roles: ["Superadmin", "Gerente"], requiresReason: true },
    { from: "Reembolso solicitado", to: "Reembolsado", roles: ["Superadmin"], requiresReason: true },
  ],
  manualVerification: [
    { from: "Pendiente de comprobante", to: "Verificado manualmente", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "Pendiente de comprobante", to: "Rechazado", roles: ["Superadmin", "Gerente"], requiresReason: true },
  ],
  orderOperation: [
    { from: "Pendiente de preparación", to: "En preparación", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false, requiresPaid: true },
    { from: "En preparación", to: "Listo para retirar", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "Listo para retirar", to: "Entregado", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "En preparación", to: "Pendiente de preparación", roles: ["Superadmin", "Gerente"], requiresReason: true },
    { from: "Listo para retirar", to: "En preparación", roles: ["Superadmin", "Gerente"], requiresReason: true },
    { from: "Pendiente de preparación", to: "Cancelado", roles: ["Superadmin", "Gerente"], requiresReason: true },
    { from: "En preparación", to: "Cancelado", roles: ["Superadmin", "Gerente"], requiresReason: true },
  ],
  reservation: [
    { from: "Pendiente de pago", to: "Activa", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "Pendiente de pago", to: "Expirada", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "Activa", to: "Reprogramada", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: true },
    { from: "Activa", to: "No presentada", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: true },
    { from: "Activa", to: "Cancelada", roles: ["Superadmin", "Gerente"], requiresReason: true },
  ],
  printJob: [
    { from: "Pendiente", to: "Enviado", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "Enviado", to: "Confirmado técnicamente", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: false },
    { from: "Error", to: "Enviado", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: true },
    { from: "Confirmado técnicamente", to: "Enviado", roles: ["Superadmin", "Gerente", "Operaciones"], requiresReason: true },
  ],
  refund: [
    { from: "Sin devolución", to: "Solicitado", roles: ["Superadmin", "Gerente"], requiresReason: true },
    { from: "Solicitado", to: "Aprobado", roles: ["Superadmin"], requiresReason: true },
    { from: "Aprobado", to: "Ejecutado", roles: ["Superadmin"], requiresReason: true },
  ],
};

export function validateTransition(
  machine: StateMachineKey,
  from: string,
  to: string,
  role: ReyosRole,
  opts?: { paymentStatus?: string; reason?: string }
): { ok: boolean; requiresReason: boolean; error?: string } {
  const spec = TRANSITIONS[machine].find((t) => t.from === from && t.to === to);
  if (!spec) {
    return { ok: false, requiresReason: false, error: `Transición inválida (${machine}): "${from}" → "${to}".` };
  }
  if (!spec.roles.includes(role)) {
    return {
      ok: false,
      requiresReason: spec.requiresReason,
      error: `Permiso denegado: ${role} no puede cambiar "${from}" → "${to}".`,
    };
  }
  const hasReason = Boolean(opts?.reason && opts.reason.trim().length >= 4);
  if (spec.requiresPaid && opts?.paymentStatus !== "Aprobado") {
    return {
      ok: false,
      requiresReason: false,
      error: `Bloqueado: no puede pasar a En preparación sin pago confirmado (estado actual: ${opts?.paymentStatus ?? "Pendiente"}).`,
    };
  }
  if (spec.requiresReason && !hasReason) {
    return {
      ok: false,
      requiresReason: true,
      error: `La transición "${from}" → "${to}" exige motivo obligatorio (mín. 4 caracteres).`,
    };
  }
  return { ok: true, requiresReason: spec.requiresReason };
}
