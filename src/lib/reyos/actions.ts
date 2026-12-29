"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePermission, requireRole } from "@/lib/auth/rbac";
import { staffUsernameToEmail } from "@/lib/auth/staff-email";
import { getDbPool } from "@/lib/db/pool";

const PROTECTED_CONFIG_MODULES = new Set([
  "sistema_auditoria",
  "usuarios_roles",
  "auditoria",
  "Configuración",
  "Usuarios y Roles",
  "Auditoría",
]);

async function writeAuditLog(params: {
  actorId: string;
  actorRole: string;
  module: string;
  actionType: "Creación" | "Edición" | "Estado" | "Impresión / Exportación" | "Bloqueo RBAC";
  action: string;
  entityType: string;
  entityId?: string | null;
  reason?: string;
  beforeData?: unknown;
  afterData?: unknown;
}) {
  const admin = createAdminClient();
  await admin.from("audit_log").insert({
    actor_id: params.actorId,
    actor_role: params.actorRole,
    module: params.module,
    action_type: params.actionType,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    reason: params.reason ?? null,
    before_data: params.beforeData ?? null,
    after_data: params.afterData ?? null,
  });
}

export async function saveCustomRoleAction(input: {
  id?: string;
  name: string;
  description: string;
  permissions: Record<string, { view: boolean; edit: boolean }>;
}): Promise<{ ok: true; roleId: string } | { ok: false; error: string }> {
  const profile = await requirePermission("Usuarios y Roles", "edit", "/admin-login");
  const cleanName = input.name.trim();
  if (!cleanName) return { ok: false, error: "El nombre del rol es obligatorio." };

  const admin = createAdminClient();
  const isAdmin = profile.role === "admin";

  const sanitizedEntries = Object.entries(input.permissions).map(([mod, perm]) => {
    if (!isAdmin && PROTECTED_CONFIG_MODULES.has(mod)) {
      return [mod, { view: false, edit: false }] as const;
    }
    return [mod, { view: Boolean(perm.view || perm.edit), edit: Boolean(perm.edit) }] as const;
  });

  let roleId = input.id;
  if (roleId) {
    const { error } = await admin
      .from("custom_roles")
      .update({ name: cleanName, description: input.description.trim() })
      .eq("id", roleId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { data, error } = await admin
      .from("custom_roles")
      .insert({ name: cleanName, description: input.description.trim(), created_by: profile.id })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: error?.message ?? "No se pudo crear el rol." };
    roleId = data.id;
  }

  const rows = sanitizedEntries.map(([moduleKey, perm]) => ({
    role_id: roleId!,
    module_key: moduleKey,
    can_view: perm.view,
    can_edit: perm.edit,
  }));

  if (rows.length > 0) {
    const { error: permErr } = await admin
      .from("custom_role_permissions")
      .upsert(rows, { onConflict: "role_id,module_key" });
    if (permErr) return { ok: false, error: permErr.message };
  }

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Usuarios y Roles",
    actionType: input.id ? "Edición" : "Creación",
    action: input.id ? "Editó rol personalizado" : "Creó rol personalizado",
    entityType: "custom_roles",
    entityId: roleId,
    reason: cleanName,
    afterData: Object.fromEntries(sanitizedEntries),
  });

  revalidatePath("/admin");
  return { ok: true, roleId: roleId! };
}

export async function createDailyClosureAction(input: {
  storeId: string;
  businessDate: string;
  closureType: "partial" | "total";
  webSalesTotal: number;
  mpSettledTotal: number;
  storeCashReported: number;
  posManualTotal: number;
  refundsTotal: number;
  discountsTotal: number;
  pointsRedeemedClp: number;
  notes?: string;
}): Promise<{ ok: true; closureId: string } | { ok: false; error: string }> {
  const profile = await requirePermission("Venta diaria y Cierre", "edit", "/admin-login");
  const admin = createAdminClient();
  const difference = input.storeCashReported + input.mpSettledTotal - (input.webSalesTotal - input.refundsTotal);

  const { data, error } = await admin
    .from("daily_closures")
    .insert({
      store_id: input.storeId,
      business_date: input.businessDate,
      closure_type: input.closureType,
      web_sales_total: input.webSalesTotal,
      mp_settled_total: input.mpSettledTotal,
      store_cash_reported: input.storeCashReported,
      pos_manual_total: input.posManualTotal,
      refunds_total: input.refundsTotal,
      discounts_total: input.discountsTotal,
      points_redeemed_clp: input.pointsRedeemedClp,
      difference_amount: difference,
      notes: input.notes?.trim() || null,
      status: "confirmed",
      closed_by: profile.id,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? "No se pudo registrar el cierre." };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Finanzas",
    actionType: "Creación",
    action: `Confirmó cierre ${input.closureType === "total" ? "total" : "parcial"}`,
    entityType: "daily_closures",
    entityId: data.id,
    reason: `${input.businessDate} · Dif: ${difference}`,
  });

  revalidatePath("/admin");
  return { ok: true, closureId: data.id };
}

export async function reopenDailyClosureAction(input: {
  closureId: string;
  reason: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requireRole(["admin"], "/admin-login");
  if (!input.reason.trim()) return { ok: false, error: "Debes indicar un motivo para reabrir el cierre." };

  const admin = createAdminClient();
  const { error } = await admin
    .from("daily_closures")
    .update({
      status: "reopened",
      reopen_reason: input.reason.trim(),
      reopened_by: profile.id,
      reopened_at: new Date().toISOString(),
    })
    .eq("id", input.closureId);

  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Finanzas",
    actionType: "Estado",
    action: "Reabrió cierre diario confirmado",
    entityType: "daily_closures",
    entityId: input.closureId,
    reason: input.reason.trim(),
  });

  revalidatePath("/admin");
  return { ok: true };
}

export async function updateOrderStatusAction(input: {
  orderId: string;
  nextStatus: "preparing" | "ready_for_pickup" | "delivered" | "cancelled";
  note?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requirePermission("Pedidos", "edit", "/admin-login");
  const admin = createAdminClient();

  const { error } = await admin
    .from("orders")
    .update({ status: input.nextStatus })
    .eq("id", input.orderId);

  if (error) return { ok: false, error: error.message };

  await admin.from("order_status_history").insert({
    order_id: input.orderId,
    status: input.nextStatus,
    changed_by: profile.id,
    note: input.note?.trim() || `Actualizado desde ReyOS (${profile.role})`,
  });

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Pedidos",
    actionType: "Estado",
    action: `Cambió estado de pedido a ${input.nextStatus}`,
    entityType: "orders",
    entityId: input.orderId,
    reason: input.note,
  });

  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleSystemModuleAction(input: {
  moduleKey: string;
  enabled: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requireRole(["admin", "gerente"], "/admin-login");
  const admin = createAdminClient();
  const settingKey = `module_${input.moduleKey}`;

  const { error } = await admin
    .from("system_settings")
    .upsert({ key: settingKey, value: String(input.enabled), updated_at: new Date().toISOString() });

  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Configuración",
    actionType: "Estado",
    action: input.enabled ? `Activó módulo ${input.moduleKey}` : `Ocultó módulo ${input.moduleKey}`,
    entityType: "system_settings",
  });

  revalidatePath("/admin");
  return { ok: true };
}

export async function saveSystemSettingsAction(input: {
  orderPrepSlaMinutes: number;
  maxDeliveryIssueWaitMinutes: number;
  pointsPerClp: number;
  clpPerPoint: number;
  returnRequestDays: number;
  debitRefundDays: number;
  maxResolutionDays: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requireRole(["admin", "gerente"], "/admin-login");
  const admin = createAdminClient();
  const now = new Date().toISOString();

  const rows = [
    { key: "order_prep_sla_minutes", value: String(input.orderPrepSlaMinutes), updated_at: now },
    { key: "max_delivery_issue_wait_minutes", value: String(input.maxDeliveryIssueWaitMinutes), updated_at: now },
    { key: "loyalty_points_per_clp", value: String(input.pointsPerClp), updated_at: now },
    { key: "loyalty_points_to_clp_rate", value: String(input.clpPerPoint), updated_at: now },
    { key: "refund_request_business_days", value: String(input.returnRequestDays), updated_at: now },
    { key: "refund_debit_business_days", value: String(input.debitRefundDays), updated_at: now },
    { key: "refund_max_days", value: String(input.maxResolutionDays), updated_at: now },
  ];

  const { error } = await admin.from("system_settings").upsert(rows);
  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Configuración",
    actionType: "Edición",
    action: "Guardó ajustes del sistema",
    entityType: "system_settings",
    reason: `SLA ${input.orderPrepSlaMinutes}m / Puntos ${input.clpPerPoint} CLP`,
  });

  revalidatePath("/admin");
  return { ok: true };
}

export async function archivePromotionAction(input: {
  promotionId: string;
  archived: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requirePermission("Promociones", "edit", "/admin-login");
  const admin = createAdminClient();

  const { error } = await admin
    .from("promotions")
    .update({ is_archived: input.archived, is_active: input.archived ? false : undefined })
    .eq("id", input.promotionId);

  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Promociones",
    actionType: "Estado",
    action: input.archived ? "Archivó promoción" : "Restauró promoción",
    entityType: "promotions",
    entityId: input.promotionId,
  });

  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleProductSkuAvailabilityAction(input: {
  skuId: string;
  isAvailable: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requirePermission("Productos", "edit", "/admin-login");
  const admin = createAdminClient();

  const { error } = await admin
    .from("product_skus")
    .update({ is_available: input.isAvailable })
    .eq("id", input.skuId);

  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Productos",
    actionType: "Estado",
    action: input.isAvailable ? "Activó disponibilidad Sub-SKU" : "Marcó Sub-SKU agotado",
    entityType: "product_skus",
    entityId: input.skuId,
  });

  revalidatePath("/admin");
  revalidatePath("/tienda");
  return { ok: true };
}

export async function createLoyaltyRewardAction(input: {
  rewardType: "product" | "giftcard";
  name: string;
  productId?: string;
  giftcardAmountClp?: number;
  pointsCost: number;
  expiresDays?: number;
}): Promise<{ ok: true; rewardId: string } | { ok: false; error: string }> {
  const profile = await requirePermission("Canje de puntos", "edit", "/admin-login");
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("loyalty_rewards")
    .insert({
      reward_type: input.rewardType,
      name: input.name.trim(),
      product_id: input.rewardType === "product" ? input.productId ?? null : null,
      giftcard_amount_clp: input.rewardType === "giftcard" ? input.giftcardAmountClp ?? null : null,
      points_cost: input.pointsCost,
      expires_days: input.expiresDays ?? null,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? "No se pudo crear la recompensa." };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Fidelización",
    actionType: "Creación",
    action: `Creó recompensa (${input.rewardType})`,
    entityType: "loyalty_rewards",
    entityId: data.id,
    reason: `${input.name.trim()} (${input.pointsCost} pts)`,
  });

  revalidatePath("/admin");
  return { ok: true, rewardId: data.id };
}

export async function authorizeCampaignOverbookAction(input: {
  pickupDateId: string;
  extraUnits: number;
  reason: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requirePermission("Retiros por día", "edit", "/admin-login");
  if (!input.reason.trim()) return { ok: false, error: "Debes indicar el motivo del sobrecupo." };
  if (input.extraUnits < 0) return { ok: false, error: "Las unidades adicionales no pueden ser negativas." };

  const admin = createAdminClient();
  const { error } = await admin
    .from("campaign_pickup_dates")
    .update({
      authorized_extra_units: input.extraUnits,
      overbook_reason: input.reason.trim(),
      overbooked_by: profile.id,
      overbooked_at: new Date().toISOString(),
    })
    .eq("id", input.pickupDateId);

  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Campañas / Retiros",
    actionType: "Edición",
    action: "Autorizó sobrecupo en fecha de retiro",
    entityType: "campaign_pickup_dates",
    entityId: input.pickupDateId,
    reason: `+${input.extraUnits} unid. · ${input.reason.trim()}`,
  });

  revalidatePath("/admin");
  return { ok: true };
}

export async function bulkUploadImagesBySkuAction(
  formData: FormData,
): Promise<{ ok: true; uploaded: number; skipped: string[] } | { ok: false; error: string }> {
  const profile = await requirePermission("Productos", "edit", "/admin-login");
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { ok: false, error: "Selecciona al menos una imagen." };

  const admin = createAdminClient();
  const [{ data: products }, { data: skus }] = await Promise.all([
    admin.from("products").select("id, sku"),
    admin.from("product_skus").select("product_id, sku"),
  ]);

  const productBySku = new Map<string, string>();
  for (const p of products ?? []) productBySku.set(p.sku.trim(), p.id);
  for (const s of skus ?? []) {
    if (!productBySku.has(s.sku.trim())) productBySku.set(s.sku.trim(), s.product_id);
  }

  let uploaded = 0;
  const skipped: string[] = [];

  for (const file of files) {
    const match = file.name.match(/^([A-Za-z0-9_-]+)-([1-5])\.(jpg|jpeg|png|webp)$/i);
    if (!match) {
      skipped.push(`${file.name} (formato esperado: SKU-1.jpg .. SKU-5.webp)`);
      continue;
    }
    const [, rawSku, slotStr, ext] = match;
    const productId = productBySku.get(rawSku.trim());
    if (!productId) {
      skipped.push(`${file.name} (SKU ${rawSku} no encontrado)`);
      continue;
    }

    const storagePath = `products/${productId}/${slotStr}.${ext.toLowerCase()}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await admin.storage
      .from("product-images")
      .upload(storagePath, buffer, { contentType: file.type || "image/jpeg", upsert: true });

    if (uploadErr) {
      skipped.push(`${file.name} (error Storage: ${uploadErr.message})`);
      continue;
    }

    const { data: pub } = admin.storage.from("product-images").getPublicUrl(storagePath);
    const sortOrder = Number(slotStr) - 1;
    await admin.from("product_images").delete().eq("product_id", productId).eq("sort_order", sortOrder);
    await admin.from("product_images").insert({
      product_id: productId,
      storage_path: pub.publicUrl,
      alt_text: rawSku,
      sort_order: sortOrder,
    });
    uploaded += 1;
  }

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Productos",
    actionType: "Creación",
    action: "Subida masiva de fotos por SKU",
    entityType: "product_images",
    reason: `${uploaded} subidas, ${skipped.length} omitidas`,
  });

  revalidatePath("/admin");
  revalidatePath("/tienda");
  return { ok: true, uploaded, skipped };
}

export async function setProductsActiveAction(input: {
  productIds: string[];
  isActive: boolean;
}) {
  const profile = await requireRole(["admin", "gerente", "operaciones"]);
  const admin = createAdminClient();
  const ids = input.productIds.filter(Boolean);
  if (ids.length === 0) return { ok: false, error: "Selecciona al menos un producto." };

  const { error } = await admin
    .from("products")
    .update({ is_active: input.isActive, updated_at: new Date().toISOString() })
    .in("id", ids);

  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: profile.id,
    actorRole: profile.role,
    module: "Productos",
    actionType: "Edición",
    action: input.isActive
      ? `Publicó ${ids.length} producto(s) en tienda`
      : `Ocultó ${ids.length} producto(s) de tienda`,
    entityType: "products",
    reason: `is_active=${input.isActive}`,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/reyos");
  revalidatePath("/admin/productos");
  revalidatePath("/tienda");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  return { ok: true, updated: ids.length };
}

function mapRoleLabelToDb(roleLabel: string): {
  dbRole: "admin" | "gerente" | "marketing" | "operaciones" | "repartidor";
  isCustomCandidate: boolean;
} {
  const norm = roleLabel.trim().toLowerCase();
  if (norm === "superadmin" || norm === "administrador" || norm === "admin") {
    return { dbRole: "admin", isCustomCandidate: false };
  }
  if (norm === "gerente") return { dbRole: "gerente", isCustomCandidate: false };
  if (norm === "marketing") return { dbRole: "marketing", isCustomCandidate: false };
  if (norm === "repartidor") return { dbRole: "repartidor", isCustomCandidate: false };
  if (norm === "operaciones") return { dbRole: "operaciones", isCustomCandidate: false };
  return { dbRole: "operaciones", isCustomCandidate: true };
}

function validateStaffPassword(pw: string): string | null {
  if (pw.length < 10) return "La contraseña debe tener al menos 10 caracteres.";
  if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) {
    return "La contraseña debe incluir al menos una letra y un número.";
  }
  return null;
}

export async function createStaffUserAction(input: {
  fullName: string;
  usernameOrEmail: string;
  roleLabel: string;
  password: string;
  mustChangePassword: boolean;
}) {
  const actor = await requireRole(["admin", "gerente"]);
  const fullName = input.fullName.trim();
  const rawUser = input.usernameOrEmail.trim().toLowerCase();
  if (!fullName || !rawUser) return { ok: false, error: "Completa nombre y usuario." };

  const pwErr = validateStaffPassword(input.password);
  if (pwErr) return { ok: false, error: pwErr };

  const { dbRole, isCustomCandidate } = mapRoleLabelToDb(input.roleLabel);
  if (actor.role !== "admin" && (dbRole === "admin" || dbRole === "gerente")) {
    return { ok: false, error: "Solo Superadmin puede crear usuarios Superadmin o Gerente." };
  }

  const email = rawUser.includes("@") ? rawUser : staffUsernameToEmail(rawUser);
  const admin = createAdminClient();

  let customRoleId: string | null = null;
  if (isCustomCandidate) {
    const { data: cr } = await admin
      .from("custom_roles")
      .select("id")
      .eq("name", input.roleLabel.trim())
      .maybeSingle();
    if (cr?.id) customRoleId = cr.id;
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createErr || !created.user) {
    return { ok: false, error: createErr?.message ?? "No se pudo crear el usuario (puede que ya exista)." };
  }

  const { error: profErr } = await admin
    .from("profiles")
    .update({
      full_name: fullName,
      role: dbRole,
      custom_role_id: customRoleId,
      is_active: true,
      must_change_password: input.mustChangePassword,
    })
    .eq("id", created.user.id);

  if (profErr) return { ok: false, error: profErr.message };

  await writeAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    module: "Usuarios y Roles",
    actionType: "Creación",
    action: `Creó usuario ${email} (${input.roleLabel})`,
    entityType: "profiles",
    entityId: created.user.id,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/reyos");
  revalidatePath("/admin/configuracion/usuarios");
  return { ok: true, id: created.user.id, email };
}

export async function updateStaffUserRoleAction(input: {
  email: string;
  roleLabel: string;
}) {
  const actor = await requireRole(["admin", "gerente"]);
  const pool = getDbPool();
  const { rows } = await pool.query<{ id: string; role: string }>(
    `SELECT u.id, p.role FROM auth.users u JOIN public.profiles p ON p.id = u.id WHERE lower(u.email) = $1 LIMIT 1`,
    [input.email.trim().toLowerCase()]
  );
  if (rows.length === 0) return { ok: false, error: "Usuario no encontrado." };

  const target = rows[0];
  const { dbRole, isCustomCandidate } = mapRoleLabelToDb(input.roleLabel);
  if (
    actor.role !== "admin" &&
    (target.role === "admin" || target.role === "gerente" || dbRole === "admin" || dbRole === "gerente")
  ) {
    return { ok: false, error: "Gerente no puede modificar cuentas protegidas ni asignar Superadmin/Gerente." };
  }

  const admin = createAdminClient();
  let customRoleId: string | null = null;
  if (isCustomCandidate) {
    const { data: cr } = await admin
      .from("custom_roles")
      .select("id")
      .eq("name", input.roleLabel.trim())
      .maybeSingle();
    if (cr?.id) customRoleId = cr.id;
  }

  const { error } = await admin
    .from("profiles")
    .update({ role: dbRole, custom_role_id: customRoleId })
    .eq("id", target.id);
  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    module: "Usuarios y Roles",
    actionType: "Edición",
    action: `Cambió rol de ${input.email} a ${input.roleLabel}`,
    entityType: "profiles",
    entityId: target.id,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/reyos");
  return { ok: true };
}

export async function toggleStaffUserActiveAction(input: {
  email: string;
  active: boolean;
}) {
  const actor = await requireRole(["admin", "gerente"]);
  const pool = getDbPool();
  const { rows } = await pool.query<{ id: string; role: string }>(
    `SELECT u.id, p.role FROM auth.users u JOIN public.profiles p ON p.id = u.id WHERE lower(u.email) = $1 LIMIT 1`,
    [input.email.trim().toLowerCase()]
  );
  if (rows.length === 0) return { ok: false, error: "Usuario no encontrado." };

  const target = rows[0];
  if (target.id === actor.id && !input.active) {
    return { ok: false, error: "No puedes desactivar tu propia cuenta." };
  }
  if (actor.role !== "admin" && (target.role === "admin" || target.role === "gerente")) {
    return { ok: false, error: "Gerente no puede desactivar cuentas Superadmin o Gerente." };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ is_active: input.active })
    .eq("id", target.id);
  if (error) return { ok: false, error: error.message };

  await writeAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    module: "Usuarios y Roles",
    actionType: "Estado",
    action: `${input.active ? "Activó" : "Desactivó"} usuario ${input.email}`,
    entityType: "profiles",
    entityId: target.id,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/reyos");
  return { ok: true };
}

export async function resetStaffUserPasswordAction(input: {
  email: string;
  newPassword: string;
  mustChangePassword: boolean;
}) {
  const actor = await requireRole(["admin", "gerente"]);
  const pwErr = validateStaffPassword(input.newPassword);
  if (pwErr) return { ok: false, error: pwErr };

  const pool = getDbPool();
  const { rows } = await pool.query<{ id: string; role: string }>(
    `SELECT u.id, p.role FROM auth.users u JOIN public.profiles p ON p.id = u.id WHERE lower(u.email) = $1 LIMIT 1`,
    [input.email.trim().toLowerCase()]
  );
  if (rows.length === 0) return { ok: false, error: "Usuario no encontrado." };

  const target = rows[0];
  if (actor.role !== "admin" && (target.role === "admin" || target.role === "gerente")) {
    return { ok: false, error: "Gerente no puede cambiar contraseñas de Superadmin o Gerente." };
  }

  const admin = createAdminClient();
  const { error: authErr } = await admin.auth.admin.updateUserById(target.id, {
    password: input.newPassword,
  });
  if (authErr) return { ok: false, error: authErr.message };

  await admin
    .from("profiles")
    .update({ must_change_password: input.mustChangePassword })
    .eq("id", target.id);

  await writeAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    module: "Usuarios y Roles",
    actionType: "Edición",
    action: `Actualizó contraseña de ${input.email}`,
    entityType: "auth.users",
    entityId: target.id,
    reason: `must_change_password=${input.mustChangePassword}`,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/reyos");
  return { ok: true };
}
