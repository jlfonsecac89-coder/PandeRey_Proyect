import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDbPool } from "@/lib/db/pool";
import { requireRole } from "@/lib/auth/rbac";
import type { Profile } from "@/lib/auth/session";
import type { CustomRoleDef, ReyosRole } from "@/lib/preview/reyos-rbac";
import type { OrderPipelineState, PaymentState, Reyos2Order } from "@/lib/preview/reyos2-demo-data";
import type { ExtendedCatalogProduct, ReyosUnifiedState } from "@/lib/preview/reyos-store";
import { createInitialUnifiedState } from "@/lib/preview/reyos-store";

function mapProfileRoleToReyos(role: Profile["role"]): ReyosRole {
  if (role === "admin") return "Superadmin";
  if (role === "gerente") return "Gerente";
  if (role === "marketing") return "Marketing";
  return "Operaciones";
}

function mapDbOrderStatus(status: string): OrderPipelineState {
  if (status === "preparing") return "En preparación";
  if (status === "ready" || status === "ready_for_pickup" || status === "driver_assigned" || status === "in_route" || status === "at_address") {
    return "Listo para retirar";
  }
  if (status === "delivered") return "Entregado";
  if (status === "cancelled" || status === "abandoned") return "Cancelado";
  return "Pendiente de preparación";
}

function mapDbPaymentStatus(order: { status: string; payment_method: string; mp_payment_id?: string | null; refund_status?: string | null }): PaymentState {
  if (order.refund_status === "refunded") return "Reembolsado";
  if (order.refund_status === "requested") return "Reembolso solicitado";
  if (order.status === "cancelled") return "Rechazado";
  if (order.status === "pending_payment") {
    return order.payment_method === "bank_transfer" ? "En verificación" : "Pendiente de pago";
  }
  return "Aprobado";
}

/**
 * Carga el estado completo del CMS ReyOS desde Supabase para `/admin` y `/admin/reyos`.
 * Usa `requireRole` (Capa 2) antes de consultar datos administrativos.
 */
export async function loadReyosAdminState(): Promise<{
  profile: Profile;
  initialState: ReyosUnifiedState;
}> {
  const profile = await requireRole(["admin", "gerente", "marketing", "operaciones"], "/admin-login");
  const admin = createAdminClient();
  const { rows: authEmailRows } = await getDbPool()
    .query<{ id: string; email: string }>(`SELECT id, email FROM auth.users`)
    .catch(() => ({ rows: [] as { id: string; email: string }[] }));
  const emailByUserId = new Map(authEmailRows.map((u) => [u.id, u.email]));
  const base = createInitialUnifiedState();

  const [
    { data: dbStores },
    { data: dbStaff },
    { data: dbRoles },
    { data: dbPerms },
    { data: dbAudit },
    { data: dbClosures },
    { data: dbSettings },
    { data: dbDepartments },
    { data: dbCategories },
    { data: dbCollections },
    { data: dbProducts },
    { data: dbSkus },
    { data: dbProductImages },
    { data: dbOrders },
    { data: dbOrderItems },
    { data: dbCampaigns },
    { data: dbPromotions },
    { data: dbRewards },
    { data: dbReviews },
  ] = await Promise.all([
    admin.from("stores").select("id, name, contact_address, contact_phone, max_orders_per_slot, is_active").order("name"),
    admin
      .from("profiles")
      .select("id, full_name, phone, role, is_active, store_id, custom_role_id, points_balance, created_at")
      .order("full_name"),
    admin.from("custom_roles").select("id, name, description, is_active").order("created_at"),
    admin.from("custom_role_permissions").select("role_id, module_key, can_view, can_edit"),
    admin
      .from("audit_log")
      .select("id, actor_role, action, entity_type, module, action_type, effective_at, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    admin.from("daily_closures").select("*").order("business_date", { ascending: false }).limit(30),
    admin.from("system_settings").select("key, value"),
    admin.from("departments").select("id, name").eq("is_active", true).order("sort_order"),
    admin.from("categories").select("id, name, department_id").eq("is_active", true).order("sort_order"),
    admin.from("collections").select("id, name").eq("is_active", true),
    admin.from("products").select("id, name, sku, price, is_active, is_available, category_id, description, points_cost").order("name"),
    admin.from("product_skus").select("*").order("sort_order"),
    admin.from("product_images").select("product_id, storage_path, sort_order").order("sort_order"),
    admin
      .from("orders")
      .select("id, order_number, user_id, guest_name, guest_email, guest_phone, store_id, status, payment_method, mp_payment_id, total, discount_total, scheduled_at, delivery_confirmation_code, ticket_printed_at, refund_status, created_at")
      .order("created_at", { ascending: false })
      .limit(120),
    admin.from("order_items").select("order_id, product_name_snapshot, quantity, unit_price, subtotal").limit(400),
    admin.from("campaigns").select("id, name, product_id, orders_open_at, orders_close_at, is_active").order("orders_open_at", { ascending: false }),
    admin.from("promotions").select("*").order("starts_at", { ascending: false }),
    admin.from("loyalty_rewards").select("*").order("created_at", { ascending: false }),
    admin.from("product_reviews").select("id, user_id, product_id, rating, comment, status, created_at").order("created_at", { ascending: false }).limit(60),
  ]);

  const settingsMap = new Map((dbSettings ?? []).map((s) => [s.key, s.value]));
  const storeById = new Map((dbStores ?? []).map((s) => [s.id, s.name]));
  const deptById = new Map((dbDepartments ?? []).map((d) => [d.id, d.name]));
  const catById = new Map((dbCategories ?? []).map((c) => [c.id, c]));
  const prodById = new Map((dbProducts ?? []).map((p) => [p.id, p]));
  const profileById = new Map((dbStaff ?? []).map((u) => [u.id, u]));

  const customRoles: CustomRoleDef[] = (dbRoles ?? []).map((r) => {
    const permsForRole = (dbPerms ?? []).filter((p) => p.role_id === r.id);
    const permissions: CustomRoleDef["permissions"] = {};
    const moduleMatrix: NonNullable<CustomRoleDef["moduleMatrix"]> = {};
    for (const p of permsForRole) {
      moduleMatrix[p.module_key] = { view: Boolean(p.can_view), edit: Boolean(p.can_edit) };
      permissions[p.module_key] = p.can_edit ? "Completo" : p.can_view ? "Parcial" : "Sin acceso";
    }
    return {
      id: r.id,
      name: r.name,
      description: r.description ?? "",
      permissions,
      moduleMatrix,
    };
  });
  const roleById = new Map(customRoles.map((r) => [r.id, r.name]));

  const staffRows = (dbStaff ?? []).filter((u) => ["admin", "gerente", "marketing", "operaciones", "repartidor"].includes(u.role));
  const staffUsers =
    staffRows.length > 0
      ? staffRows.map((u) => ({
          name: u.full_name || "Staff Pan de Rey",
          email: emailByUserId.get(u.id) ?? `${u.id.slice(0, 8)}@panderey.cl`,
          role: (u.custom_role_id && roleById.get(u.custom_role_id)) || mapProfileRoleToReyos(u.role as Profile["role"]),
          store: (u.store_id && storeById.get(u.store_id)) || "Todas",
          active: u.is_active,
        }))
      : base.staffUsers;

  const customerRows = (dbStaff ?? []).filter((u) => u.role === "customer");
  const clients =
    customerRows.length > 0
      ? customerRows.slice(0, 40).map((c) => ({
          id: c.id,
          name: c.full_name || "Cliente Pan de Rey",
          email: emailByUserId.get(c.id) ?? `${c.id.slice(0, 8)}@cliente.cl`,
          phone: c.phone ?? "+56 9 0000 0000",
          orders: (dbOrders ?? []).filter((o) => o.user_id === c.id).length,
          totalSpent: (dbOrders ?? []).filter((o) => o.user_id === c.id).reduce((s, o) => s + Number(o.total ?? 0), 0),
          points: c.points_balance ?? 0,
          segment: "Leal",
          isRegistered: true,
          registeredAt: c.created_at ? String(c.created_at).slice(0, 10) : "2026-08-01",
        }))
      : base.clients;

  const products: ExtendedCatalogProduct[] =
    dbProducts && dbProducts.length > 0
      ? dbProducts.map((p) => {
          const cat = catById.get(p.category_id);
          const deptName = (cat && deptById.get(cat.department_id)) || "Panadería";
          const skus = (dbSkus ?? []).filter((s) => s.product_id === p.id);
          const imgs = (dbProductImages ?? [])
            .filter((img) => img.product_id === p.id)
            .slice(0, 5)
            .map((img) =>
              img.storage_path.startsWith("http") || img.storage_path.startsWith("/")
                ? img.storage_path
                : `/api/media/product-images/${img.storage_path}`
            );
          return {
            id: p.id,
            name: p.name,
            sku: p.sku,
            department: deptName,
            category: cat?.name ?? "Panes",
            price: Number(p.price),
            isActive: Boolean(p.is_active),
            isAvailable: Boolean(p.is_available ?? p.is_active),
            isCampaign: false,
            photosCount: imgs.length,
            photos: imgs,
            optionGroups: [],
            productType: skus.length > 1 ? "Con variantes" : "Simple",
            collections: [],
            occasions: [],
            variants:
              skus.length > 0
                ? skus.map((s) => ({
                    id: s.id,
                    name: [s.variant_label, s.filling_label, s.coating_label].filter(Boolean).join(" · "),
                    sku: s.sku,
                    price: Number(p.price) + Number(s.price_delta ?? 0),
                    available: Boolean(s.is_available),
                  }))
                : [{ id: `v-${p.id}`, name: "Estándar", sku: `${p.sku}-STD`, price: Number(p.price), available: Boolean(p.is_available ?? true) }],
            additionals: [],
            prepMinutes: 35,
            slug: p.sku.toLowerCase(),
            publishStatus: p.is_active ? "Publicado" : "Borrador",
            pointsCost: p.points_cost ?? null,
          };
        })
      : base.products;

  const orders: Reyos2Order[] =
    dbOrders && dbOrders.length > 0
      ? dbOrders.map((o) => {
          const custProfile = o.user_id ? profileById.get(o.user_id) : undefined;
          const items = (dbOrderItems ?? [])
            .filter((it) => it.order_id === o.id)
            .map((it) => ({ name: it.product_name_snapshot, photo: "/preview/hero.jpg", qty: it.quantity, unitPrice: Number(it.unit_price) }));
          const payStatus = mapDbPaymentStatus(o);
          const ordStatus = mapDbOrderStatus(o.status);
          return {
            id: o.id,
            orderNumber: o.order_number ? `PDR-${String(o.order_number).padStart(6, "0")}` : `PDR-${o.id.slice(0, 6).toUpperCase()}`,
            createdAt: new Date(o.created_at).toLocaleString("es-CL"),
            customer: o.guest_name || custProfile?.full_name || "Cliente Web",
            email: o.guest_email || "cliente@panderey.cl",
            phone: o.guest_phone || custProfile?.phone || "+56 9 0000 0000",
            store: storeById.get(o.store_id) ?? "San Diego 699",
            pickupDate: o.scheduled_at ? String(o.scheduled_at).slice(0, 10) : "2026-12-22",
            pickupTime: o.scheduled_at ? String(o.scheduled_at).slice(11, 16) : "10:00",
            pickupCode: o.delivery_confirmation_code || "000000",
            paymentMethod: o.payment_method === "mercadopago" ? "Mercado Pago" : "Transferencia / Caja sucursal",
            paymentStatus: payStatus,
            manualVerificationStatus: payStatus === "En verificación" ? ("Pendiente de comprobante" as const) : ("No requiere" as const),
            orderStatus: ordStatus,
            refundStatus: o.refund_status === "refunded" ? ("Ejecutado" as const) : ("Sin devolución" as const),
            slaMinutesTotal: Number(settingsMap.get("order_prep_sla_minutes") ?? 35),
            slaMinutesElapsed: 10,
            assignee: "Operaciones",
            discount: Number(o.discount_total ?? 0),
            total: Number(o.total ?? 0),
            paidAmount: payStatus === "Aprobado" ? Number(o.total ?? 0) : 0,
            nextAction: ordStatus === "Listo para retirar" ? `Validar código ${o.delivery_confirmation_code || ""}` : "Revisar etapa",
            printRequired: 1,
            printCopiesDone: o.ticket_printed_at ? 1 : 0,
            printStatus: o.ticket_printed_at ? "Confirmado técnicamente" : "Pendiente",
            printerName: "EPSON TM-T20III (80mm)",
            documentType: "Comanda de Mesón",
            idempotencyKey: o.id,
            lastPrintAt: o.ticket_printed_at ? new Date(o.ticket_printed_at).toLocaleString("es-CL") : "—",
            lastPrintUser: o.ticket_printed_at ? "Sistema" : "—",
            printAttempts: o.ticket_printed_at ? 1 : 0,
            items: items.length > 0 ? items : [{ name: "Pedido Pan de Rey", photo: "/preview/hero.jpg", qty: 1, unitPrice: Number(o.total ?? 0) }],
            stageSteps: [
              { stage: "Pago", status: payStatus === "Aprobado" ? ("done" as const) : ("current" as const), startedAt: "—", endedAt: payStatus === "Aprobado" ? "—" : "—", responsible: "Sistema", slaTargetMin: 15, elapsedMin: 0 },
              { stage: "En preparación", status: ordStatus === "En preparación" ? ("current" as const) : ordStatus === "Listo para retirar" || ordStatus === "Entregado" ? ("done" as const) : ("pending" as const), startedAt: "—", endedAt: "—", responsible: "Obrador", slaTargetMin: 35, elapsedMin: 0 },
              { stage: "Listo para retirar", status: ordStatus === "Listo para retirar" ? ("current" as const) : ordStatus === "Entregado" ? ("done" as const) : ("pending" as const), startedAt: "—", endedAt: "—", responsible: "Mesón", slaTargetMin: 45, elapsedMin: 0 },
              { stage: "Entregado", status: ordStatus === "Entregado" ? ("done" as const) : ("pending" as const), startedAt: "—", endedAt: "—", responsible: "Mesón", slaTargetMin: 120, elapsedMin: 0 },
            ],
            timeline: [{ at: new Date(o.created_at).toLocaleString("es-CL"), label: `Estado actual: ${ordStatus}`, actor: "Supabase" }],
          };
        })
      : base.orders;

  const campaigns =
    dbCampaigns && dbCampaigns.length > 0
      ? dbCampaigns.map((c) => {
          const prod = prodById.get(c.product_id);
          return {
            id: c.id,
            name: c.name,
            startDate: String(c.orders_open_at).slice(0, 10),
            endDate: String(c.orders_close_at).slice(0, 10),
            status: c.is_active ? ("Activa" as const) : ("Pausada" as const),
            productNames: [prod?.name ?? "Producto Campaña"],
            totalQuota: 40,
            reservedCount: 0,
          };
        })
      : base.campaigns;

  const promotions =
    dbPromotions && dbPromotions.length > 0
      ? dbPromotions.map((p) => ({
          id: p.id,
          name: p.name,
          code: p.code ?? "AUTO",
          discountPct: p.type === "percentage" ? Number(p.value) : 0,
          uses: Number(p.usage_count ?? 0),
          maxUses: p.max_uses ?? 100,
          revenue: 0,
          segment: p.target_segment ?? "Todos",
          active: Boolean(p.is_active),
          archived: Boolean(p.is_archived),
          singleUsePerEmail: Boolean(p.single_use_per_customer),
          startsAt: String(p.starts_at).slice(0, 10),
          endsAt: String(p.ends_at).slice(0, 10),
        }))
      : base.promotions;

  const rewards =
    dbRewards && dbRewards.length > 0
      ? dbRewards.map((r) => ({
          sku: r.id.slice(0, 8).toUpperCase(),
          product: r.name,
          pointsCost: r.points_cost,
          redeemedCount: 0,
          active: r.is_active,
          kind: r.reward_type as "product" | "giftcard",
          valueClp: r.giftcard_amount_clp ? Number(r.giftcard_amount_clp) : undefined,
          validityDays: r.expires_days ?? undefined,
        }))
      : base.rewards;

  const reviews =
    dbReviews && dbReviews.length > 0
      ? dbReviews.map((rv) => {
          const cust = profileById.get(rv.user_id);
          const prod = prodById.get(rv.product_id);
          return {
            id: rv.id,
            customer: cust?.full_name ?? "Cliente",
            product: prod?.name ?? "Producto",
            status: rv.status === "approved" ? ("Aprobada" as const) : rv.status === "rejected" ? ("Rechazada" as const) : ("Pendiente" as const),
            modBy: "Staff",
            text: rv.comment ?? "",
            rating: rv.rating,
            verifiedPurchase: true,
            createdAt: new Date(rv.created_at).toLocaleString("es-CL"),
          };
        })
      : base.reviews;

  const stores =
    dbStores && dbStores.length > 0
      ? dbStores.map((s) => ({
          id: s.id,
          name: s.name,
          address: s.contact_address ?? "",
          phone: s.contact_phone ?? "",
          hours: "Lun–Sáb 08:30–20:00",
          minOrder: 0,
          maxPerSlot: s.max_orders_per_slot ?? 15,
          active: s.is_active,
        }))
      : base.stores;

  const auditLog =
    dbAudit && dbAudit.length > 0
      ? dbAudit.map((a) => ({
          id: a.id,
          at: new Date(a.created_at).toLocaleString("es-CL"),
          user: a.actor_role,
          module: a.module ?? a.entity_type,
          action: a.action,
          detail: a.reason ?? a.entity_type,
        }))
      : base.auditLog;

  const closures =
    dbClosures && dbClosures.length > 0
      ? dbClosures.map((c) => ({
          id: String(c.id),
          date: String(c.business_date),
          store: storeById.get(c.store_id) ?? "San Diego 699",
          commercialSales: Number(c.web_sales_total ?? 0),
          collectedStore: Number(c.store_cash_reported ?? 0),
          collectedMp: Number(c.mp_settled_total ?? 0),
          refunds: Number(c.refunds_total ?? 0),
          posManualDeclared: Number(c.pos_manual_total ?? 0),
          mpSettlementEstimated: Number(c.mp_settled_total ?? 0),
          status: c.status === "reopened" ? ("Validación de diferencias" as const) : ("Confirmado (Inmutable)" as const),
          confirmedBy: "Admin",
          closedAt: new Date(c.closed_at).toLocaleString("es-CL"),
          adjustments: c.reopen_reason
            ? [{ id: `${c.id}-reopen`, at: c.reopened_at ?? c.closed_at, actor: "Admin", amount: Number(c.difference_amount ?? 0), reason: String(c.reopen_reason) }]
            : [],
        }))
      : base.closures;

  const initialState: ReyosUnifiedState = {
    ...base,
    rolePreview: mapProfileRoleToReyos(profile.role),
    orders,
    products,
    departments: dbDepartments && dbDepartments.length > 0 ? dbDepartments.map((d) => d.name) : base.departments,
    categories: dbCategories && dbCategories.length > 0 ? dbCategories.map((c) => c.name) : base.categories,
    collections: dbCollections && dbCollections.length > 0 ? dbCollections.map((c) => c.name) : base.collections,
    campaigns,
    promotions,
    clients,
    rewards,
    reviews,
    staffUsers,
    customRoles: customRoles.length > 0 ? customRoles : base.customRoles,
    stores,
    auditLog,
    closures,
    sysSettings: {
      ...base.sysSettings,
      orderPrepSlaMinutes: Number(settingsMap.get("order_prep_sla_minutes") ?? base.sysSettings.orderPrepSlaMinutes),
      maxDeliveryIssueWaitMinutes: Number(
        settingsMap.get("max_delivery_issue_wait_minutes") ?? base.sysSettings.maxDeliveryIssueWaitMinutes,
      ),
      pointsPerClp: Number(settingsMap.get("loyalty_points_per_clp") ?? base.sysSettings.pointsPerClp),
      clpPerPoint: Number(settingsMap.get("loyalty_points_to_clp_rate") ?? base.sysSettings.clpPerPoint),
    },
  };

  return { profile, initialState };
}
