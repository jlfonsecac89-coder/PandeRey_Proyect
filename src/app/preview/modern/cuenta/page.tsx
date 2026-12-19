"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { usePreviewCart } from "@/components/preview/PreviewCart";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { M } from "@/components/preview/variants/paths";
import { formatPrice } from "@/lib/preview/demo-data";

type Section = "resumen" | "pedidos" | "puntos" | "direcciones" | "datos";
type AuthMode = "login" | "register";
type DemoUser = { name: string; email: string; phone: string; rut?: string; gender?: string; birthDate?: string };

const USER_KEY = "pdr-preview-user";
const emptySub = () => () => {};

function readStoredUser(): DemoUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as DemoUser) : null;
  } catch {
    return null;
  }
}

const NAV_ITEMS: { id: Section; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "pedidos", label: "Mis pedidos" },
  { id: "puntos", label: "Pan de Rey Club" },
  { id: "direcciones", label: "Sucursales / Direcciones" },
  { id: "datos", label: "Mis datos" },
];

type DemoOrder = {
  id: string;
  date: string;
  status: string;
  store: string;
  pickupCode?: string;
  paymentMethod: string;
  discount: number;
  items: { slug: string; name: string; variant?: string; qty: number; unitPrice: number }[];
};

const DEMO_ORDERS: DemoOrder[] = [
  {
    id: "PDR-000123",
    date: "Jue 24 dic · 10:00 hrs",
    status: "Listo para retirar",
    store: "San Diego 699",
    pickupCode: "482910",
    paymentMethod: "Mercado Pago",
    discount: 0,
    items: [
      { slug: "pan-de-jamon", name: "Pan de Jamón", variant: "Tradicional", qty: 1, unitPrice: 4500 },
      { slug: "marraqueta", name: "Marraqueta", qty: 2, unitPrice: 2990 },
    ],
  },
  {
    id: "PDR-000098",
    date: "Lun 14 dic · 17:30 hrs",
    status: "Entregado",
    store: "San Diego 699",
    paymentMethod: "Pagar en sucursal",
    discount: 1899,
    items: [
      { slug: "torta-hojarasca", name: "Torta de hojarasca", variant: "Relleno: Manjar artesanal · Cobertura: Merengue dorado", qty: 1, unitPrice: 18990 },
      { slug: "hallulla", name: "Hallulla", qty: 1, unitPrice: 2990 },
    ],
  },
];

export default function ModernAccountPage() {
  const { add } = usePreviewCart();
  const hydrated = useSyncExternalStore(emptySub, () => true, () => false);
  const [userOverride, setUserOverride] = useState<DemoUser | null | undefined>(undefined);
  const user = userOverride !== undefined ? userOverride : hydrated ? readStoredUser() : null;
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [section, setSection] = useState<Section>("resumen");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>("PDR-000123");
  const [repeatedId, setRepeatedId] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Form states for login / register
  const [loginEmail, setLoginEmail] = useState("");
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");

  function signIn(u: DemoUser) {
    setUserOverride(u);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(u));
    } catch {}
  }

  function signOut() {
    setUserOverride(null);
    setSection("resumen");
    try {
      localStorage.removeItem(USER_KEY);
    } catch {}
  }

  if (!hydrated) {
    return <div className="pv-wrap py-16 text-center text-[14px] text-(--mute)">Cargando cuenta…</div>;
  }

  // 1. Si no está logueado, lo primero que ve es Acceso / Registro
  if (!user) {
    return (
      <div className="pv-wrap py-10 md:py-16">
        <div className="mx-auto max-w-lg rounded-2xl border border-(--accent-aged)/45 bg-(--paper-2) p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <PreviewSeal size={54} variant="clean" />
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-(--accent)">Pan de Rey Club</p>
              <h1 className="text-[1.5rem] font-semibold leading-tight text-(--ink)">
                {authMode === "login" ? "Inicia sesión en tu cuenta" : "Crea tu cuenta"}
              </h1>
            </div>
          </div>

          <p className="mt-3 text-[14px] leading-relaxed text-(--mute)">
            {authMode === "login"
              ? "Accede para revisar tus pedidos, ver tu código de retiro y acumular puntos."
              : "Regístrate para guardar tus datos de retiro, recibir cupones y sumar puntos en cada compra."}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2 rounded-full border border-(--line) bg-(--paper) p-1">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`min-h-9 rounded-full text-[13.5px] font-medium transition-colors ${
                authMode === "login" ? "bg-(--accent) font-semibold text-(--on-accent)" : "text-(--mute) hover:text-(--ink)"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`min-h-9 rounded-full text-[13.5px] font-medium transition-colors ${
                authMode === "register" ? "bg-(--accent) font-semibold text-(--on-accent)" : "text-(--mute) hover:text-(--ink)"
              }`}
            >
              Registrarme
            </button>
          </div>

          {authMode === "login" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                signIn({ name: "Camila Rojas", email: loginEmail || "camila@ejemplo.cl", phone: "+56 9 8765 4321" });
              }}
              className="mt-5 space-y-3.5"
            >
              <label className="block space-y-1 text-[13px] text-(--mute)">
                <span>Correo electrónico</span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="tu@correo.cl"
                  className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-[13px] text-(--mute)">
                <span>Contraseña</span>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                />
              </label>
              <button type="submit" className="pdr-btn pdr-cta min-h-11 w-full">Entrar a mi cuenta</button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                signIn({ name: regName, email: regEmail, phone: regPhone });
              }}
              className="mt-5 space-y-3.5"
            >
              <label className="block space-y-1 text-[13px] text-(--mute)">
                <span>Nombres completos</span>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ej. Camila Rojas"
                  className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-[13px] text-(--mute)">
                  <span>Correo electrónico</span>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="tu@correo.cl"
                    className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                  />
                </label>
                <label className="block space-y-1 text-[13px] text-(--mute)">
                  <span>Teléfono</span>
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+56 9 1234 5678"
                    className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-[13px] text-(--mute)">
                <span>Contraseña</span>
                <input
                  type="password"
                  required
                  placeholder="Mínimo 8 caracteres"
                  className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                />
              </label>
              <button type="submit" className="pdr-btn pdr-cta min-h-11 w-full">Crear cuenta</button>
            </form>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-(--line) pt-4 text-[12.5px] text-(--mute)">
            <button
              type="button"
              onClick={() => signIn({ name: "Camila Rojas", email: "camila@ejemplo.cl", phone: "+56 9 8765 4321" })}
              className="font-medium text-(--accent) hover:underline"
            >
              Entrar con cuenta demo →
            </button>
            <Link href={`${M}/tienda`} className="hover:text-(--ink)">Seguir comprando sin registro</Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Vista logueada: Sidebar (estilo producción actualizado) + Panel principal con transiciones suaves
  return (
    <div className="pv-wrap py-8 md:py-12">
      <div className="flex flex-col gap-8 lg:flex-row">
        <aside className="w-full shrink-0 space-y-4 lg:w-[280px]">
          <div className="rounded-2xl border border-(--accent-aged)/50 bg-(--paper-2) p-5">
            <div className="flex items-center gap-3">
              <PreviewSeal size={52} variant="clean" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-(--ink)">{user.name}</p>
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-(--accent)">Pan de Rey Club</p>
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between border-t border-(--line) pt-3">
              <span className="text-[12.5px] text-(--mute)">Puntos</span>
              <span className="pdr-num text-[1.125rem] font-semibold text-(--accent)">340 pts <span className="text-[12px] font-normal text-(--mute)">($3.400)</span></span>
            </div>
          </div>

          <nav aria-label="Menú de cuenta" className="flex flex-col gap-1 rounded-2xl border border-(--line) bg-(--paper-2) p-2">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setSection(item.id); setSavedMsg(null); }}
                  className={`flex min-h-10 items-center justify-between rounded-xl px-3.5 text-left text-[13.5px] transition-all duration-200 ${
                    active
                      ? "bg-(--accent) font-semibold text-(--on-accent)"
                      : "text-(--ivory) hover:bg-(--paper) hover:text-(--accent)"
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span aria-hidden>→</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={signOut}
              className="mt-1 flex min-h-10 items-center rounded-xl border-t border-(--line) px-3.5 pt-1 text-left text-[13px] text-(--mute) transition-colors hover:text-(--ink)"
            >
              Cerrar sesión
            </button>
          </nav>
        </aside>

        <section className="pdr-in min-h-[460px] min-w-0 flex-1 rounded-2xl border border-(--line) bg-(--paper-2) p-6 sm:p-8" key={section}>
          {section === "resumen" && (
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-(--accent)">Mi cuenta</p>
              <h1 className="pvm-h2 mt-1 text-(--ink)">Hola, {user.name.split(" ")[0]}</h1>
              <p className="mt-1 text-[14px] text-(--mute)">Resumen de tu cuenta en Pan de Rey · <span className="pdr-sim">vista mockup</span></p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-(--accent-aged)/40 bg-(--paper) p-5">
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-(--mute)">Puntos disponibles</p>
                  <p className="pdr-num mt-1 text-[2rem] font-semibold text-(--accent)">340</p>
                  <button type="button" onClick={() => setSection("puntos")} className="mt-2 text-[12.5px] text-(--ivory) hover:text-(--accent)">
                    Ver historial →
                  </button>
                </div>

                <div className="rounded-2xl border border-(--line) bg-(--paper) p-5">
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-(--mute)">Último pedido</p>
                  <p className="pdr-num mt-1 text-[14.5px] text-(--ink)">
                    PDR-000123 · Listo para retirar · <span className="font-semibold text-(--accent)">$4.500</span>
                  </p>
                  <Link href={`${M}/seguimiento`} className="mt-2 inline-block text-[12.5px] text-(--accent) hover:underline">
                    Ver seguimiento →
                  </Link>
                </div>
              </div>

              <div className="mt-8">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-(--mute)">Accesos rápidos</p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Link href={`${M}/tienda`} className="rounded-xl border border-(--line) bg-(--paper) px-4 py-3 text-[13.5px] text-(--ivory) transition-colors hover:border-(--accent)">Ir a la tienda</Link>
                  <button type="button" onClick={() => setSection("pedidos")} className="rounded-xl border border-(--line) bg-(--paper) px-4 py-3 text-left text-[13.5px] text-(--ivory) transition-colors hover:border-(--accent)">Mis pedidos</button>
                  <button type="button" onClick={() => setSection("datos")} className="rounded-xl border border-(--line) bg-(--paper) px-4 py-3 text-left text-[13.5px] text-(--ivory) transition-colors hover:border-(--accent)">Mis datos</button>
                  <Link href={`${M}/seguimiento`} className="rounded-xl border border-(--line) bg-(--paper) px-4 py-3 text-[13.5px] text-(--ivory) transition-colors hover:border-(--accent)">Seguir un pedido</Link>
                </div>
              </div>
            </div>
          )}

          {section === "pedidos" && (
            <div className="space-y-4">
              <div>
                <h1 className="pvm-h2 text-(--ink)">Mis pedidos</h1>
                <p className="mt-1 text-[13.5px] text-(--mute)">Revisa el detalle de cada compra o vuelve a pedir los mismos productos con un clic.</p>
              </div>
              <div className="space-y-3">
                {DEMO_ORDERS.map((ord) => {
                  const isOpen = expandedOrderId === ord.id;
                  const subtotal = ord.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
                  const total = Math.max(0, subtotal - ord.discount);
                  const neto = Math.round(total / 1.19);
                  const iva = total - neto;

                  return (
                    <div key={ord.id} className="rounded-2xl border border-(--accent-aged)/45 bg-(--paper) p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <p className="pdr-num text-[15.5px] font-semibold text-(--ink)">{ord.id}</p>
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              ord.status === "Listo para retirar"
                                ? "bg-(--accent) text-(--on-accent)"
                                : "border border-(--line) bg-(--paper-2) text-(--ivory)"
                            }`}>
                              {ord.status}
                            </span>
                          </div>
                          <p className="mt-1 text-[12.5px] text-(--mute)">{ord.date} · {ord.store} · {ord.paymentMethod}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="pdr-num text-[1rem] font-semibold text-(--accent)">{formatPrice(total)}</span>
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isOpen ? null : ord.id)}
                            aria-expanded={isOpen}
                            className="min-h-9 rounded-full border border-(--line) px-3.5 text-[12.5px] font-medium text-(--ivory) transition-colors hover:border-(--accent) hover:text-(--accent)"
                          >
                            {isOpen ? "Ocultar detalle" : "Ver detalle"}
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="pdr-in mt-4 space-y-4 border-t border-(--line) pt-4">
                          <ul className="divide-y divide-(--line) text-[13.5px]">
                            {ord.items.map((item) => (
                              <li key={item.slug + (item.variant ?? "")} className="flex items-baseline justify-between gap-3 py-2">
                                <span className="text-(--ivory)">
                                  <strong className="pdr-num">{item.qty}×</strong> {item.name}
                                  {item.variant ? <span className="block text-[12px] text-(--mute)">{item.variant}</span> : null}
                                </span>
                                <span className="pdr-num shrink-0 text-(--ink)">{formatPrice(item.unitPrice * item.qty)}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="space-y-1 rounded-xl border border-(--line) bg-(--paper-2) p-3.5 text-[12.5px]">
                            <div className="flex justify-between text-(--mute)"><span>Neto</span><span className="pdr-num">{formatPrice(neto)}</span></div>
                            <div className="flex justify-between text-(--mute)"><span>IVA (19%)</span><span className="pdr-num">{formatPrice(iva)}</span></div>
                            <div className="flex justify-between text-(--mute)"><span>Subtotal</span><span className="pdr-num">{formatPrice(subtotal)}</span></div>
                            {ord.discount > 0 && (
                              <div className="flex justify-between text-(--accent)"><span>Total descuentos</span><span className="pdr-num">−{formatPrice(ord.discount)}</span></div>
                            )}
                            <div className="flex justify-between border-t border-(--line) pt-2 text-[14px] font-semibold">
                              <span className="text-(--ink)">Total pagado</span>
                              <span className="pdr-num text-(--accent)">{formatPrice(total)}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            {ord.pickupCode ? (
                              <span className="text-[13px] text-(--mute)">
                                Código de retiro: <strong className="pdr-num rounded-full bg-(--accent) px-2.5 py-0.5 text-[12px] text-(--on-accent)">{ord.pickupCode}</strong>
                              </span>
                            ) : (
                              <span className="text-[12.5px] text-(--mute)">Pedido retirado y entregado.</span>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <Link href={`${M}/seguimiento`} className="inline-flex min-h-9 items-center rounded-full border border-(--line) px-3.5 text-[12.5px] text-(--ivory) hover:border-(--accent)">
                                Seguimiento
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  ord.items.forEach((item, idx) => {
                                    add(item.slug, item.qty, {
                                      variant: item.variant,
                                      openDrawer: idx === ord.items.length - 1,
                                    });
                                  });
                                  setRepeatedId(ord.id);
                                }}
                                className="pdr-btn pdr-cta min-h-9 px-4 text-[12.5px]"
                              >
                                {repeatedId === ord.id ? "Cargado al carrito ✓" : "Repetir pedido"}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === "puntos" && (
            <div className="space-y-4">
              <h1 className="pvm-h2 text-(--ink)">Pan de Rey Club</h1>
              <p className="text-[14px] text-(--mute)">Acumula puntos en cada compra y canjéalos por productos seleccionados.</p>
              <div className="rounded-2xl border border-(--accent-aged)/45 bg-(--paper) p-5">
                <p className="pdr-num text-[2rem] font-semibold text-(--accent)">340 pts</p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-(--paper-2)">
                  <div className="h-full w-[68%] rounded-full bg-(--accent)" />
                </div>
                <p className="mt-2 text-[12.5px] text-(--mute)">Te faltan 160 pts para tu próximo canje de 500 pts.</p>
              </div>
            </div>
          )}

          {section === "direcciones" && (
            <div className="space-y-4">
              <h1 className="pvm-h2 text-(--ink)">Sucursales de retiro</h1>
              <p className="text-[14px] text-(--mute)">Actualmente solo realizamos retiro en tienda sin costo.</p>
              <div className="rounded-2xl border border-(--line) bg-(--paper) p-5">
                <p className="font-semibold text-(--ink)">Sucursal San Diego (Principal)</p>
                <p className="mt-1 text-[13.5px] text-(--mute)">San Diego 699, Santiago · Lun–Sáb 08:30 a 20:00 h</p>
              </div>
            </div>
          )}

          {section === "datos" && (
            <div className="space-y-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  signIn(user);
                  setSavedMsg("Datos actualizados en el mockup.");
                }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h1 className="pvm-h2 text-(--ink)">Mis datos</h1>
                  <span className="text-[12px] text-(--mute)">* Campos obligatorios</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1 text-[13px] text-(--mute) sm:col-span-2">
                    <span>Correo electrónico *</span>
                    <input type="email" value={user.email} disabled readOnly className="min-h-11 w-full cursor-not-allowed rounded-xl border border-(--line) bg-(--paper)/50 px-3.5 text-[14px] text-(--mute)" />
                    <span className="block text-[11.5px] text-(--mute)/80">El email no se puede modificar.</span>
                  </label>
                  <label className="space-y-1 text-[13px] text-(--mute)">
                    <span>Nombres completos *</span>
                    <input required value={user.name} onChange={(e) => setUserOverride({ ...user, name: e.target.value })} className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink)" />
                  </label>
                  <label className="space-y-1 text-[13px] text-(--mute)">
                    <span>Teléfono *</span>
                    <input required value={user.phone} onChange={(e) => setUserOverride({ ...user, phone: e.target.value })} placeholder="+56 9 1234 5678" className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink)" />
                  </label>
                  <label className="space-y-1 text-[13px] text-(--mute)">
                    <span>RUT <span className="text-(--mute)/70">(opcional)</span></span>
                    <input value={user.rut ?? ""} onChange={(e) => setUserOverride({ ...user, rut: e.target.value })} placeholder="12.345.678-9" className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink)" />
                  </label>
                  <label className="space-y-1 text-[13px] text-(--mute)">
                    <span>Género <span className="text-(--mute)/70">(opcional)</span></span>
                    <select value={user.gender ?? ""} onChange={(e) => setUserOverride({ ...user, gender: e.target.value })} className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink)">
                      <option value="">Prefiero no decir</option>
                      <option value="Femenino">Femenino</option>
                      <option value="Masculino">Masculino</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-[13px] text-(--mute)">
                    <span>Fecha de nacimiento <span className="text-(--mute)/70">(opcional)</span></span>
                    <input type="date" value={user.birthDate ?? ""} onChange={(e) => setUserOverride({ ...user, birthDate: e.target.value })} className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink)" />
                  </label>
                </div>
                <label className="flex items-start gap-2.5 pt-1 text-[13.5px] text-(--ivory)">
                  <input type="checkbox" defaultChecked className="mt-1 h-4 w-4 accent-[#D4AF37]" />
                  <span>Recibir avisos de campañas (Pan de Jamón, fechas de retiro) y cupones exclusivos.</span>
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <button type="submit" className="pdr-btn pdr-cta min-h-11">Guardar cambios</button>
                  {savedMsg && <span className="text-[13px] text-(--accent)">{savedMsg}</span>}
                </div>
              </form>

              <div className="border-t border-(--line) pt-6">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-red-400">Zona de riesgo</p>
                <p className="mt-1 text-[13px] text-(--mute)">Puedes solicitar la baja de tu cuenta; conservamos solo los comprobantes exigidos por ley.</p>
                <button
                  type="button"
                  onClick={() => { signOut(); }}
                  className="mt-3 min-h-9 rounded-full border border-red-400/50 px-4 text-[12.5px] font-medium text-red-300 transition-colors hover:bg-red-500/15"
                >
                  Eliminar mi cuenta (simulado)
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
