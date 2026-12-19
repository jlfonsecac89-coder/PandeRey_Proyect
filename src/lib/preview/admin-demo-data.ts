// Datos simulados para el Mockup del CMS (/preview/admin).
// Totalmente aislado de Supabase y producción.

export type AdminProductItem = {
  id: string;
  sku: string;
  name: string;
  department: string;
  category: string;
  price: number;
  isActive: boolean;
  isAvailable: boolean;
  isCampaign?: boolean;
  photos: string[];
  optionGroups: { name: string; choices: { label: string; extraPrice?: number }[] }[];
};

export type AdminOrderItem = {
  id: string;
  orderNumber: string;
  customer: string;
  email: string;
  phone: string;
  store: string;
  pickupDate: string;
  pickupTime: string;
  pickupCode: string;
  receiptNumber?: string;
  paymentMethod: "Mercado Pago" | "Sucursal";
  status: "Pagado" | "En preparación" | "Listo para retirar" | "Entregado" | "Cancelado";
  printed: boolean;
  isCampaignPickup?: boolean;
  total: number;
  items: { name: string; variant?: string; qty: number; unitPrice: number }[];
};

export type AdminCouponItem = {
  code: string;
  discountPct: number;
  uses: number;
  maxUses: number;
  revenue: number;
  segment: string;
  active: boolean;
};

export const INITIAL_ADMIN_PRODUCTS: AdminProductItem[] = [
  {
    id: "p1",
    sku: "PAN-JAM-001",
    name: "Pan de Jamón",
    department: "Temporada Navidad",
    category: "Navidad",
    price: 4500,
    isActive: true,
    isAvailable: true,
    isCampaign: true,
    photos: ["/preview/jamon.jpg"],
    optionGroups: [{ name: "Variante", choices: [{ label: "Tradicional" }, { label: "Con queso crema" }] }],
  },
  {
    id: "p2",
    sku: "PAS-HOJ-002",
    name: "Torta de hojarasca",
    department: "Pastelería",
    category: "Pastelería",
    price: 18990,
    isActive: true,
    isAvailable: true,
    photos: ["/preview/hojarasca.jpg", "/preview/obrador.jpg", "/preview/kuchen.jpg"],
    optionGroups: [
      { name: "Relleno", choices: [{ label: "Manjar artesanal" }, { label: "Crema pastelera" }, { label: "Frambuesa" }] },
      { name: "Cobertura", choices: [{ label: "Merengue dorado" }, { label: "Chocolate amargo", extraPrice: 1500 }] },
    ],
  },
  {
    id: "p3",
    sku: "PAN-MAR-003",
    name: "Marraqueta",
    department: "Panadería",
    category: "Panes",
    price: 2990,
    isActive: true,
    isAvailable: true,
    photos: ["/preview/marraqueta.jpg"],
    optionGroups: [],
  },
  {
    id: "p4",
    sku: "PAN-HAL-004",
    name: "Hallulla",
    department: "Panadería",
    category: "Panes",
    price: 2990,
    isActive: true,
    isAvailable: true,
    photos: ["/preview/hallulla.jpg"],
    optionGroups: [],
  },
  {
    id: "p5",
    sku: "DUL-BER-005",
    name: "Berlín",
    department: "Pastelería",
    category: "Dulces",
    price: 2490,
    isActive: true,
    isAvailable: true,
    photos: ["/preview/berlin.jpg", "/preview/obrador.jpg"],
    optionGroups: [{ name: "Relleno", choices: [{ label: "Crema pastelera" }, { label: "Manjar" }, { label: "Mermelada" }] }],
  },
  {
    id: "p6",
    sku: "SAL-EMP-006",
    name: "Empanada de pino",
    department: "Panadería",
    category: "Salados",
    price: 2790,
    isActive: true,
    isAvailable: true,
    photos: ["/preview/empanada.jpg"],
    optionGroups: [],
  },
  {
    id: "p7",
    sku: "PAS-KUC-007",
    name: "Kuchen de nuez",
    department: "Pastelería",
    category: "Pastelería",
    price: 9990,
    isActive: true,
    isAvailable: false,
    photos: ["/preview/kuchen.jpg"],
    optionGroups: [],
  },
];

export const INITIAL_ADMIN_ORDERS: AdminOrderItem[] = [
  {
    id: "o1",
    orderNumber: "PDR-000124",
    customer: "Camila Rojas",
    email: "camila@ejemplo.cl",
    phone: "+56 9 8765 4321",
    store: "San Diego 699",
    pickupDate: "Hoy",
    pickupTime: "10:30 hrs",
    pickupCode: "482910",
    paymentMethod: "Mercado Pago",
    status: "En preparación",
    printed: false,
    total: 8970,
    items: [
      { name: "Marraqueta", qty: 2, unitPrice: 2990 },
      { name: "Hallulla", qty: 1, unitPrice: 2990 },
    ],
  },
  {
    id: "o2",
    orderNumber: "PDR-000123",
    customer: "Matías Fuentes",
    email: "matias@ejemplo.cl",
    phone: "+56 9 9123 4567",
    store: "San Diego 699",
    pickupDate: "Hoy",
    pickupTime: "11:15 hrs",
    pickupCode: "739204",
    paymentMethod: "Sucursal",
    status: "Listo para retirar",
    printed: true,
    total: 23490,
    items: [
      { name: "Torta de hojarasca", variant: "Manjar · Chocolate amargo", qty: 1, unitPrice: 20490 },
      { name: "Marraqueta", qty: 1, unitPrice: 2990 },
    ],
  },
  {
    id: "o3",
    orderNumber: "PDR-000122",
    customer: "Valentina Silva",
    email: "valen@ejemplo.cl",
    phone: "+56 9 7788 1122",
    store: "San Diego 699",
    pickupDate: "Hoy",
    pickupTime: "09:45 hrs",
    pickupCode: "194022",
    receiptNumber: "BOL-00481",
    paymentMethod: "Mercado Pago",
    status: "Entregado",
    printed: true,
    isCampaignPickup: true,
    total: 9000,
    items: [{ name: "Pan de Jamón", variant: "Tradicional", qty: 2, unitPrice: 4500 }],
  },
  {
    id: "o4",
    orderNumber: "PDR-000121",
    customer: "Diego Pérez",
    email: "diego@ejemplo.cl",
    phone: "+56 9 6655 4433",
    store: "San Diego 699",
    pickupDate: "Hoy",
    pickupTime: "12:00 hrs",
    pickupCode: "558192",
    paymentMethod: "Mercado Pago",
    status: "Pagado",
    printed: false,
    isCampaignPickup: true,
    total: 10560,
    items: [
      { name: "Pan de Jamón", variant: "Con queso crema", qty: 1, unitPrice: 5500 },
      { name: "Berlín", variant: "Crema pastelera", qty: 2, unitPrice: 2530 },
    ],
  },
  {
    id: "o5",
    orderNumber: "PDR-000120",
    customer: "Sofía Morales",
    email: "sofia@ejemplo.cl",
    phone: "+56 9 5432 1098",
    store: "San Diego 699",
    pickupDate: "Hoy",
    pickupTime: "09:00 hrs",
    pickupCode: "301944",
    paymentMethod: "Mercado Pago",
    status: "Cancelado",
    printed: false,
    total: 5980,
    items: [{ name: "Hallulla", qty: 2, unitPrice: 2990 }],
  },
];

export const INITIAL_ADMIN_COUPONS: AdminCouponItem[] = [
  { code: "NAVIDAD10", discountPct: 10, uses: 42, maxUses: 150, revenue: 486000, segment: "Todos", active: true },
  { code: "PAN15", discountPct: 15, uses: 19, maxUses: 50, revenue: 214500, segment: "Clientes Frecuentes", active: true },
  { code: "BIENVENIDO10", discountPct: 10, uses: 64, maxUses: 200, revenue: 392000, segment: "Nuevos", active: false },
];

export const RFM_SEGMENTS = [
  { name: "Campeones (Frecuentes)", count: 48, avgTicket: 18400, share: 38, color: "#D4AF37" },
  { name: "Leales", count: 72, avgTicket: 12900, share: 31, color: "#A3835B" },
  { name: "Nuevos", count: 54, avgTicket: 7800, share: 21, color: "#F5F1E6" },
  { name: "En riesgo", count: 21, avgTicket: 9400, share: 10, color: "#B2A996" },
];

export const STAFF_USERS = [
  { name: "José Fonseca", email: "jose@panderey.cl", role: "Administrador", store: "Todas", active: true },
  { name: "Carolina Méndez", email: "carolina@panderey.cl", role: "Operaciones", store: "San Diego 699", active: true },
  { name: "Lucas Herrera", email: "lucas@panderey.cl", role: "Marketing", store: "Todas", active: true },
];

export const ROLE_PERMISSION_MATRIX = [
  { area: "Dashboard y Analítica", admin: true, operaciones: true, marketing: true },
  { area: "Operación (Pedidos, Retiros, Comandas, Sucursales)", admin: true, operaciones: true, marketing: false },
  { area: "Catálogo (Productos, Deptos, Categorías, Colecciones)", admin: true, operaciones: true, marketing: false },
  { area: "Comercial y Marketing (Campañas, Promociones, Banners)", admin: true, operaciones: false, marketing: true },
  { area: "Clientes y Fidelización (RFM, Ranking, Canje, Reseñas)", admin: true, operaciones: false, marketing: true },
  { area: "Administración (Usuarios, Ajustes, Auditoría)", admin: true, operaciones: false, marketing: false },
];

export const DEMO_STORES = [
  { id: "s1", name: "San Diego 699", address: "San Diego 699, Santiago", hours: "Lun–Sáb 08:30–20:00 · Dom 09:00–14:30", active: true, pickup: true },
  { id: "s2", name: "Obrador Central (Simulada)", address: "Av. Matta 1140, Santiago", hours: "Lun–Vie 09:00–18:00", active: false, pickup: false },
];

export const DEMO_CATALOG_TAXONOMY = {
  departments: ["Panadería", "Pastelería", "Temporada Navidad"],
  categories: ["Panes", "Pastelería", "Dulces", "Salados", "Navidad"],
  collections: ["Clásicos de Obrador", "Navidad 2026", "Favoritos del Club"],
};

export const DEMO_BANNERS = [
  { id: "b1", title: "Pan de Jamón Navidad 2026", placement: "Hero principal", linkedTo: "Campaña Navidad", active: true },
  { id: "b2", title: "Marraqueta y Hallulla recién horneadas", placement: "Vitrina tienda", linkedTo: "Categoría Panes", active: true },
];

export const DEMO_POINTS_REWARDS = [
  { sku: "PAN-MAR-003", product: "Marraqueta 500 g", pointsCost: 250, redeemedCount: 38, active: true },
  { sku: "DUL-BER-005", product: "Berlín artesanal", pointsCost: 200, redeemedCount: 29, active: true },
  { sku: "PAN-JAM-001", product: "Pan de Jamón tradicional", pointsCost: 450, redeemedCount: 14, active: true },
];

export const DEMO_CUSTOMER_RANKING = [
  { rank: 1, name: "Camila Rojas", orders: 14, totalSpent: 248900, points: 1240, segment: "Campeones" },
  { rank: 2, name: "Matías Fuentes", orders: 11, totalSpent: 194500, points: 970, segment: "Campeones" },
  { rank: 3, name: "Valentina Silva", orders: 7, totalSpent: 112000, points: 560, segment: "Leales" },
  { rank: 4, name: "Diego Pérez", orders: 3, totalSpent: 42800, points: 210, segment: "Nuevos" },
];

export const DEMO_PAYMENT_METHODS = [
  { method: "Mercado Pago (Web)", orders: 75, amount: 1006512, share: 78 },
  { method: "Pago en Sucursal", orders: 21, amount: 283888, share: 22 },
];

export const DEMO_SYSTEM_MODULES = [
  { key: "module_store_pickup", label: "Retiro en sucursal", enabled: true },
  { key: "module_campaigns", label: "Campañas programadas (Pan de Jamón)", enabled: true },
  { key: "module_loyalty_club", label: "Pan de Rey Club y Canje de puntos", enabled: true },
  { key: "module_delivery", label: "Despacho a domicilio (Desactivado)", enabled: false },
];
