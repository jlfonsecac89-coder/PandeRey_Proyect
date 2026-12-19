// Datos demo aislados y 100% consistentes para ReyOS 2.0.2 (/preview/admin/reyos).
// Cero conexión a Supabase, Server Actions o reglas productivas.

export type PaymentState =
  | "Pendiente de pago"
  | "En verificación"
  | "Aprobado"
  | "Rechazado"
  | "Reembolso solicitado"
  | "Reembolsado";

export type ManualVerificationState =
  | "No requiere"
  | "Pendiente de comprobante"
  | "Verificado manualmente"
  | "Rechazado";

export type OrderPipelineState =
  | "Pendiente de preparación"
  | "En preparación"
  | "Listo para retirar"
  | "Entregado"
  | "Cancelado";

export type RefundState = "Sin devolución" | "Solicitado" | "Aprobado" | "Ejecutado";

export type PrintCycleState =
  | "Pendiente"
  | "Enviado"
  | "Confirmado técnicamente"
  | "Error"
  | "Estado desconocido";

export type ReservationState =
  | "Activa"
  | "Pendiente de pago"
  | "Expirada"
  | "Cancelada"
  | "Reprogramada"
  | "No presentada";

export type OrderStageStep = {
  stage: string;
  status: "done" | "current" | "pending" | "cancelled";
  startedAt: string;
  endedAt: string;
  responsible: string;
  elapsedMin: number;
  slaTargetMin: number;
};

export type Reyos2Order = {
  id: string;
  orderNumber: string;
  createdAt: string;
  customer: string;
  email: string;
  phone: string;
  store: string;
  pickupDate: string;
  pickupTime: string;
  pickupCode: string;
  paymentMethod: "Mercado Pago" | "Transferencia / Caja sucursal";
  paymentStatus: PaymentState;
  manualVerificationStatus: ManualVerificationState;
  orderStatus: OrderPipelineState;
  refundStatus: RefundState;
  slaMinutesTotal: number;
  slaMinutesElapsed: number;
  assignee: string;
  couponCode?: string;
  discount: number;
  total: number;
  paidAmount: number;
  nextAction: string;
  printRequired: number;
  printCopiesDone: number;
  printStatus: PrintCycleState;
  printerName: string;
  documentType: string;
  idempotencyKey: string;
  printAttempts: number;
  lastPrintAt: string;
  lastPrintUser: string;
  reprintReason?: string;
  items: { name: string; photo: string; variant?: string; qty: number; unitPrice: number }[];
  stageSteps: OrderStageStep[];
  timeline: { at: string; label: string; actor: string }[];
};

export type Reyos2Reservation = {
  id: string;
  reservationNumber: string;
  orderId: string;
  orderNumber: string;
  reservedAt: string;
  customer: string;
  email: string;
  phone?: string;
  paymentMethod?: "Mercado Pago" | "Pago en tienda" | "Transferencia";
  isPreApp?: boolean;
  origin?: "Campaña" | "Venta normal";
  campaignName?: string;
  skip12hExpiry?: boolean;
  receiptNumber?: string;
  rescheduleCount?: number;
  pickupDate: "2026-12-22" | "2026-12-23" | "2026-12-24";
  pickupSlot: string;
  productsLabel: string;
  units: number;
  orderTotal: number;
  paidAmount: number;
  paymentStatus: PaymentState;
  reservationStatus: ReservationState;
  orderStatus: OrderPipelineState;
  deliveredAt: string;
  deliveredBy: string;
  isOverQuota?: boolean;
  overQuotaReason?: string;
};

export type CampaignDayConfig = {
  date: "2026-12-22" | "2026-12-23" | "2026-12-24";
  label: string;
  originalQuota: number;
  authorizedExtra: number;
  slots: string[];
};

export const REYOS2_CAMPAIGN_DAYS_202: CampaignDayConfig[] = [
  { date: "2026-12-22", label: "Mar 22 dic (Disponible)", originalQuota: 20, authorizedExtra: 0, slots: ["10:00", "12:00", "16:00"] },
  { date: "2026-12-23", label: "Mié 23 dic (Completa)", originalQuota: 10, authorizedExtra: 0, slots: ["09:30", "11:30", "17:00"] },
  { date: "2026-12-24", label: "Jue 24 dic (Sobrecupo autorizado)", originalQuota: 12, authorizedExtra: 4, slots: ["08:30", "10:30", "13:00"] },
];

export const REYOS2_ORDERS: Reyos2Order[] = [
  {
    id: "r1",
    orderNumber: "PDR-000128",
    createdAt: "Hoy 09:42",
    customer: "Camila Rojas",
    email: "camila@ejemplo.cl",
    phone: "+56 9 8765 4321",
    store: "San Diego 699",
    pickupDate: "2026-12-22",
    pickupTime: "10:00",
    pickupCode: "482910",
    paymentMethod: "Mercado Pago",
    paymentStatus: "Aprobado",
    manualVerificationStatus: "No requiere",
    orderStatus: "En preparación",
    refundStatus: "Sin devolución",
    slaMinutesTotal: 45,
    slaMinutesElapsed: 28,
    assignee: "Carolina Méndez",
    couponCode: "NAVIDAD10",
    discount: 1794,
    total: 16146,
    paidAmount: 16146,
    nextAction: "Marcar Listo para retirar",
    printRequired: 1,
    printCopiesDone: 1,
    printStatus: "Confirmado técnicamente",
    printerName: "Epson-TM-T20III-Meson",
    documentType: "Comanda Mesón 80mm",
    idempotencyKey: "prt-pdr-000128-v1",
    printAttempts: 1,
    lastPrintAt: "09:44",
    lastPrintUser: "Carolina Méndez",
    items: [
      { name: "Hallulla", photo: "/preview/hallulla.jpg", qty: 3, unitPrice: 2990 },
      { name: "Marraqueta", photo: "/preview/marraqueta.jpg", qty: 3, unitPrice: 2990 },
    ],
    stageSteps: [
      { stage: "Pago", status: "done", startedAt: "09:42", endedAt: "09:42", responsible: "Webhook MP", elapsedMin: 0, slaTargetMin: 5 },
      { stage: "Preparación", status: "current", startedAt: "09:45", endedAt: "—", responsible: "Carolina Méndez", elapsedMin: 28, slaTargetMin: 35 },
      { stage: "Listo mesón", status: "pending", startedAt: "—", endedAt: "—", responsible: "Por asignar", elapsedMin: 0, slaTargetMin: 10 },
      { stage: "Entregado", status: "pending", startedAt: "—", endedAt: "—", responsible: "Por asignar", elapsedMin: 0, slaTargetMin: 5 },
    ],
    timeline: [
      { at: "09:42", label: "Pago aprobado (Mercado Pago · Cupón NAVIDAD10)", actor: "Webhook MP" },
      { at: "09:44", label: "Comanda 80mm confirmada (1 copia)", actor: "Carolina Méndez" },
      { at: "09:45", label: "Pasó a En preparación", actor: "Carolina Méndez" },
    ],
  },
  {
    id: "r2",
    orderNumber: "PDR-000127",
    createdAt: "Hoy 09:15",
    customer: "Matías Fuentes",
    email: "matias@ejemplo.cl",
    phone: "+56 9 9123 4567",
    store: "San Diego 699",
    pickupDate: "2026-12-22",
    pickupTime: "12:00",
    pickupCode: "739204",
    paymentMethod: "Transferencia / Caja sucursal",
    paymentStatus: "Aprobado",
    manualVerificationStatus: "Verificado manualmente",
    orderStatus: "Listo para retirar",
    refundStatus: "Sin devolución",
    slaMinutesTotal: 60,
    slaMinutesElapsed: 52,
    assignee: "Carolina Méndez",
    discount: 0,
    total: 23480,
    paidAmount: 23480,
    nextAction: "Validar código 739204 y entregar",
    printRequired: 1,
    printCopiesDone: 2,
    printStatus: "Enviado",
    printerName: "Navegador-PDF-80mm",
    documentType: "Comanda Mesón 80mm",
    idempotencyKey: "prt-pdr-000127-v2",
    printAttempts: 2,
    lastPrintAt: "09:30",
    lastPrintUser: "Carolina Méndez",
    reprintReason: "Copia adicional para empaque",
    items: [
      { name: "Torta de hojarasca", photo: "/preview/hojarasca.jpg", variant: "Manjar · Chocolate amargo", qty: 1, unitPrice: 20490 },
      { name: "Marraqueta", photo: "/preview/marraqueta.jpg", qty: 1, unitPrice: 2990 },
    ],
    stageSteps: [
      { stage: "Pago", status: "done", startedAt: "09:15", endedAt: "09:18", responsible: "Carolina Méndez", elapsedMin: 3, slaTargetMin: 15 },
      { stage: "Preparación", status: "done", startedAt: "09:20", endedAt: "09:58", responsible: "Carolina Méndez", elapsedMin: 38, slaTargetMin: 40 },
      { stage: "Listo mesón", status: "current", startedAt: "09:58", endedAt: "—", responsible: "Carolina Méndez", elapsedMin: 11, slaTargetMin: 15 },
      { stage: "Entregado", status: "pending", startedAt: "—", endedAt: "—", responsible: "Mesón", elapsedMin: 0, slaTargetMin: 5 },
    ],
    timeline: [
      { at: "09:15", label: "Pedido creado", actor: "Web" },
      { at: "09:18", label: "Transferencia verificada manualmente", actor: "Carolina Méndez" },
      { at: "09:58", label: "Listo para retirar · Código 739204", actor: "Carolina Méndez" },
    ],
  },
  {
    id: "r3",
    orderNumber: "PDR-000126",
    createdAt: "Hoy 10:05",
    customer: "Tomás Vega",
    email: "tomas@ejemplo.cl",
    phone: "+56 9 5511 2233",
    store: "San Diego 699",
    pickupDate: "2026-12-22",
    pickupTime: "16:00",
    pickupCode: "619044",
    paymentMethod: "Transferencia / Caja sucursal",
    paymentStatus: "En verificación",
    manualVerificationStatus: "Pendiente de comprobante",
    orderStatus: "Pendiente de preparación",
    refundStatus: "Sin devolución",
    slaMinutesTotal: 30,
    slaMinutesElapsed: 36,
    assignee: "Sin asignar",
    discount: 0,
    total: 13500,
    paidAmount: 0,
    nextAction: "Verificar comprobante (SLA vencido)",
    printRequired: 1,
    printCopiesDone: 0,
    printStatus: "Pendiente",
    printerName: "Epson-TM-T20III-Meson",
    documentType: "Comanda Mesón 80mm",
    idempotencyKey: "prt-pdr-000126-v1",
    printAttempts: 0,
    lastPrintAt: "—",
    lastPrintUser: "—",
    items: [{ name: "Pan de Jamón", photo: "/preview/jamon.jpg", variant: "Tradicional", qty: 3, unitPrice: 4500 }],
    stageSteps: [
      { stage: "Pago", status: "current", startedAt: "10:05", endedAt: "—", responsible: "Finanzas / Caja", elapsedMin: 36, slaTargetMin: 15 },
      { stage: "Preparación", status: "pending", startedAt: "—", endedAt: "—", responsible: "—", elapsedMin: 0, slaTargetMin: 30 },
      { stage: "Listo mesón", status: "pending", startedAt: "—", endedAt: "—", responsible: "—", elapsedMin: 0, slaTargetMin: 10 },
      { stage: "Entregado", status: "pending", startedAt: "—", endedAt: "—", responsible: "—", elapsedMin: 0, slaTargetMin: 5 },
    ],
    timeline: [{ at: "10:05", label: "Pago en verificación manual (retenido hasta aprobar)", actor: "Sistema" }],
  },
  {
    id: "r4",
    orderNumber: "PDR-000125",
    createdAt: "Hoy 08:30",
    customer: "Valentina Silva",
    email: "valen@ejemplo.cl",
    phone: "+56 9 7788 1122",
    store: "San Diego 699",
    pickupDate: "2026-12-22",
    pickupTime: "10:00",
    pickupCode: "194022",
    paymentMethod: "Mercado Pago",
    paymentStatus: "Aprobado",
    manualVerificationStatus: "No requiere",
    orderStatus: "Entregado",
    refundStatus: "Sin devolución",
    slaMinutesTotal: 45,
    slaMinutesElapsed: 31,
    assignee: "Carolina Méndez",
    couponCode: "NAVIDAD10",
    discount: 900,
    total: 8100,
    paidAmount: 8100,
    nextAction: "Completado",
    printRequired: 1,
    printCopiesDone: 1,
    printStatus: "Confirmado técnicamente",
    printerName: "Epson-TM-T20III-Meson",
    documentType: "Comanda Mesón 80mm",
    idempotencyKey: "prt-pdr-000125-v1",
    printAttempts: 1,
    lastPrintAt: "08:32",
    lastPrintUser: "Carolina Méndez",
    items: [{ name: "Pan de Jamón", photo: "/preview/jamon.jpg", variant: "Tradicional", qty: 2, unitPrice: 4500 }],
    stageSteps: [
      { stage: "Pago", status: "done", startedAt: "08:30", endedAt: "08:30", responsible: "Webhook MP", elapsedMin: 0, slaTargetMin: 5 },
      { stage: "Preparación", status: "done", startedAt: "08:33", endedAt: "08:55", responsible: "Carolina Méndez", elapsedMin: 22, slaTargetMin: 30 },
      { stage: "Listo mesón", status: "done", startedAt: "08:55", endedAt: "09:40", responsible: "Carolina Méndez", elapsedMin: 45, slaTargetMin: 60 },
      { stage: "Entregado", status: "done", startedAt: "09:40", endedAt: "09:40", responsible: "Carolina Méndez", elapsedMin: 0, slaTargetMin: 5 },
    ],
    timeline: [
      { at: "08:30", label: "Pago aprobado", actor: "Webhook MP" },
      { at: "09:40", label: "Entregado con código 194022", actor: "Carolina Méndez" },
    ],
  },
  {
    id: "r5",
    orderNumber: "PDR-000124",
    createdAt: "Hoy 08:10",
    customer: "Sofía Morales",
    email: "sofia@ejemplo.cl",
    phone: "+56 9 5432 1098",
    store: "San Diego 699",
    pickupDate: "2026-12-22",
    pickupTime: "12:00",
    pickupCode: "301944",
    paymentMethod: "Mercado Pago",
    paymentStatus: "Reembolso solicitado",
    manualVerificationStatus: "No requiere",
    orderStatus: "Cancelado",
    refundStatus: "Solicitado",
    slaMinutesTotal: 45,
    slaMinutesElapsed: 15,
    assignee: "José Fonseca",
    discount: 0,
    total: 5980,
    paidAmount: 5980,
    nextAction: "Aprobar reembolso en MP",
    printRequired: 0,
    printCopiesDone: 0,
    printStatus: "Error",
    printerName: "Epson-TM-T20III-Meson",
    documentType: "Comanda Mesón 80mm",
    idempotencyKey: "prt-pdr-000124-v1",
    printAttempts: 1,
    lastPrintAt: "08:11",
    lastPrintUser: "Sistema",
    reprintReason: "Error de spooler al cancelar",
    items: [{ name: "Hallulla", photo: "/preview/hallulla.jpg", qty: 2, unitPrice: 2990 }],
    stageSteps: [
      { stage: "Pago", status: "done", startedAt: "08:10", endedAt: "08:10", responsible: "Webhook MP", elapsedMin: 0, slaTargetMin: 5 },
      { stage: "Cancelación", status: "cancelled", startedAt: "08:15", endedAt: "08:15", responsible: "José Fonseca", elapsedMin: 5, slaTargetMin: 30 },
    ],
    timeline: [
      { at: "08:15", label: "Cancelado y reembolso solicitado por cliente", actor: "José Fonseca" },
    ],
  },
  {
    id: "r6",
    orderNumber: "PDR-000123",
    createdAt: "Hoy 10:20",
    customer: "Diego Pérez",
    email: "diego@ejemplo.cl",
    phone: "+56 9 6655 4433",
    store: "San Diego 699",
    pickupDate: "2026-12-22",
    pickupTime: "16:00",
    pickupCode: "558192",
    paymentMethod: "Mercado Pago",
    paymentStatus: "Pendiente de pago",
    manualVerificationStatus: "No requiere",
    orderStatus: "Pendiente de preparación",
    refundStatus: "Sin devolución",
    slaMinutesTotal: 30,
    slaMinutesElapsed: 12,
    assignee: "Sin asignar",
    discount: 0,
    total: 9000,
    paidAmount: 0,
    nextAction: "Esperando confirmación checkout MP",
    printRequired: 1,
    printCopiesDone: 0,
    printStatus: "Estado desconocido",
    printerName: "Epson-TM-T20III-Meson",
    documentType: "Comanda Mesón 80mm",
    idempotencyKey: "prt-pdr-000123-v1",
    printAttempts: 1,
    lastPrintAt: "10:21",
    lastPrintUser: "Sistema",
    items: [{ name: "Pan de Jamón", photo: "/preview/jamon.jpg", variant: "Tradicional", qty: 2, unitPrice: 4500 }],
    stageSteps: [
      { stage: "Pago", status: "current", startedAt: "10:20", endedAt: "—", responsible: "Mercado Pago", elapsedMin: 12, slaTargetMin: 30 },
      { stage: "Preparación", status: "pending", startedAt: "—", endedAt: "—", responsible: "—", elapsedMin: 0, slaTargetMin: 30 },
      { stage: "Listo mesón", status: "pending", startedAt: "—", endedAt: "—", responsible: "—", elapsedMin: 0, slaTargetMin: 10 },
      { stage: "Entregado", status: "pending", startedAt: "—", endedAt: "—", responsible: "—", elapsedMin: 0, slaTargetMin: 5 },
    ],
    timeline: [{ at: "10:20", label: "Checkout iniciado, pendiente de pago", actor: "Web" }],
  },
  {
    id: "r7",
    orderNumber: "PDR-000122",
    createdAt: "Ayer 17:40",
    customer: "Lucas Araya",
    email: "lucas.a@ejemplo.cl",
    phone: "+56 9 4411 8899",
    store: "San Diego 699",
    pickupDate: "2026-12-23",
    pickupTime: "09:30",
    pickupCode: "910233",
    paymentMethod: "Mercado Pago",
    paymentStatus: "Aprobado",
    manualVerificationStatus: "No requiere",
    orderStatus: "Pagado" as never,
    refundStatus: "Sin devolución",
    slaMinutesTotal: 45,
    slaMinutesElapsed: 10,
    assignee: "Carolina Méndez",
    discount: 0,
    total: 45000,
    paidAmount: 45000,
    nextAction: "Enviar a preparación",
    printRequired: 1,
    printCopiesDone: 0,
    printStatus: "Pendiente",
    printerName: "Epson-TM-T20III-Meson",
    documentType: "Comanda Mesón 80mm",
    idempotencyKey: "prt-pdr-000122-v1",
    printAttempts: 0,
    lastPrintAt: "—",
    lastPrintUser: "—",
    items: [{ name: "Pan de Jamón", photo: "/preview/jamon.jpg", variant: "Tradicional", qty: 10, unitPrice: 4500 }],
    stageSteps: [
      { stage: "Pago", status: "done", startedAt: "Ayer 17:40", endedAt: "Ayer 17:40", responsible: "Webhook MP", elapsedMin: 0, slaTargetMin: 5 },
      { stage: "Preparación", status: "pending", startedAt: "—", endedAt: "—", responsible: "Obrador", elapsedMin: 0, slaTargetMin: 35 },
      { stage: "Listo mesón", status: "pending", startedAt: "—", endedAt: "—", responsible: "Mesón", elapsedMin: 0, slaTargetMin: 10 },
      { stage: "Entregado", status: "pending", startedAt: "—", endedAt: "—", responsible: "Mesón", elapsedMin: 0, slaTargetMin: 5 },
    ],
    timeline: [{ at: "Ayer 17:40", label: "Pago aprobado", actor: "Webhook MP" }],
  },
];

// Corregimos r7 orderStatus a valor válido del pipeline
REYOS2_ORDERS[6].orderStatus = "Pendiente de preparación";

export const REYOS2_RESERVATIONS: Reyos2Reservation[] = [
  // 22 DIC (Capacidad original 20, ocupadas 11 -> Disponible 9)
  {
    id: "res-1",
    reservationNumber: "RES-22-001",
    orderId: "r4",
    orderNumber: "PDR-000125",
    reservedAt: "08 dic 08:30",
    customer: "Valentina Silva",
    email: "valen@ejemplo.cl",
    pickupDate: "2026-12-22",
    pickupSlot: "10:00",
    productsLabel: "Pan de Jamón Tradicional",
    units: 2,
    orderTotal: 8100,
    paidAmount: 8100,
    paymentStatus: "Aprobado",
    reservationStatus: "Activa",
    orderStatus: "Entregado",
    deliveredAt: "Hoy 09:40",
    deliveredBy: "Carolina Méndez",
  },
  {
    id: "res-2",
    reservationNumber: "RES-22-002",
    orderId: "r1",
    orderNumber: "PDR-000128",
    reservedAt: "09 dic 09:42",
    customer: "Camila Rojas",
    email: "camila@ejemplo.cl",
    pickupDate: "2026-12-22",
    pickupSlot: "10:00",
    productsLabel: "Pan de Jamón + Hallulla",
    units: 2,
    orderTotal: 16146,
    paidAmount: 16146,
    paymentStatus: "Aprobado",
    reservationStatus: "Activa",
    orderStatus: "En preparación",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  {
    id: "res-3",
    reservationNumber: "RES-22-003",
    orderId: "r2",
    orderNumber: "PDR-000127",
    reservedAt: "09 dic 09:15",
    customer: "Matías Fuentes",
    email: "matias@ejemplo.cl",
    pickupDate: "2026-12-22",
    pickupSlot: "12:00",
    productsLabel: "Pan de Jamón Queso crema",
    units: 2,
    orderTotal: 23480,
    paidAmount: 23480,
    paymentStatus: "Aprobado",
    reservationStatus: "Activa",
    orderStatus: "Listo para retirar",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  {
    id: "res-4",
    reservationNumber: "RES-22-004",
    orderId: "r3",
    orderNumber: "PDR-000126",
    reservedAt: "09 dic 10:05",
    customer: "Tomás Vega",
    email: "tomas@ejemplo.cl",
    pickupDate: "2026-12-22",
    pickupSlot: "16:00",
    productsLabel: "Pan de Jamón Tradicional",
    units: 3,
    orderTotal: 13500,
    paidAmount: 0,
    paymentStatus: "En verificación",
    reservationStatus: "Activa",
    orderStatus: "Pendiente de preparación",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  {
    id: "res-5",
    reservationNumber: "RES-22-005",
    orderId: "r6",
    orderNumber: "PDR-000123",
    reservedAt: "09 dic 10:20",
    customer: "Diego Pérez",
    email: "diego@ejemplo.cl",
    pickupDate: "2026-12-22",
    pickupSlot: "16:00",
    productsLabel: "Pan de Jamón Tradicional",
    units: 2,
    orderTotal: 9000,
    paidAmount: 0,
    paymentStatus: "Pendiente de pago",
    reservationStatus: "Pendiente de pago",
    orderStatus: "Pendiente de preparación",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  {
    id: "res-6",
    reservationNumber: "RES-22-006",
    orderId: "r5",
    orderNumber: "PDR-000124",
    reservedAt: "09 dic 08:10",
    customer: "Sofía Morales",
    email: "sofia@ejemplo.cl",
    pickupDate: "2026-12-22",
    pickupSlot: "12:00",
    productsLabel: "Pan de Jamón Tradicional",
    units: 2,
    orderTotal: 5980,
    paidAmount: 5980,
    paymentStatus: "Reembolso solicitado",
    reservationStatus: "Cancelada",
    orderStatus: "Cancelado",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  {
    id: "res-7",
    reservationNumber: "RES-22-007",
    orderId: "r4",
    orderNumber: "PDR-000119",
    reservedAt: "07 dic 14:00",
    customer: "Ignacio Soto",
    email: "ignacio@ejemplo.cl",
    pickupDate: "2026-12-22",
    pickupSlot: "10:00",
    productsLabel: "Pan de Jamón Tradicional",
    units: 1,
    orderTotal: 4500,
    paidAmount: 4500,
    paymentStatus: "Aprobado",
    reservationStatus: "No presentada",
    orderStatus: "Listo para retirar",
    deliveredAt: "No retirado",
    deliveredBy: "—",
  },
  // 23 DIC (Capacidad completa 10/10)
  {
    id: "res-8",
    reservationNumber: "RES-23-001",
    orderId: "r7",
    orderNumber: "PDR-000122",
    reservedAt: "08 dic 17:40",
    customer: "Lucas Araya",
    email: "lucas.a@ejemplo.cl",
    pickupDate: "2026-12-23",
    pickupSlot: "09:30",
    productsLabel: "Pan de Jamón Tradicional",
    units: 10,
    orderTotal: 45000,
    paidAmount: 45000,
    paymentStatus: "Aprobado",
    reservationStatus: "Activa",
    orderStatus: "Pendiente de preparación",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  // 24 DIC (Original 12 + Extra autorizado 4 = 16; Ocupadas 14 con sobrecupo autorizado)
  {
    id: "res-9",
    reservationNumber: "RES-24-001",
    orderId: "r1",
    orderNumber: "PDR-000118",
    reservedAt: "06 dic 11:00",
    customer: "Fernanda Díaz",
    email: "fer@ejemplo.cl",
    pickupDate: "2026-12-24",
    pickupSlot: "08:30",
    productsLabel: "Pan de Jamón Tradicional",
    units: 10,
    orderTotal: 45000,
    paidAmount: 45000,
    paymentStatus: "Aprobado",
    reservationStatus: "Activa",
    orderStatus: "En preparación",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  {
    id: "res-10",
    reservationNumber: "RES-24-002",
    orderId: "r2",
    orderNumber: "PDR-000117",
    reservedAt: "08 dic 16:20",
    customer: "Pedro Castro",
    email: "pedro@ejemplo.cl",
    pickupDate: "2026-12-24",
    pickupSlot: "10:30",
    productsLabel: "Pan de Jamón Queso crema",
    units: 4,
    orderTotal: 22000,
    paidAmount: 22000,
    paymentStatus: "Aprobado",
    reservationStatus: "Activa",
    orderStatus: "Pendiente de preparación",
    deliveredAt: "—",
    deliveredBy: "—",
    isOverQuota: true,
    overQuotaReason: "Cliente corporativo autorizado por Gerencia",
  },
  {
    id: "res-11",
    reservationNumber: "RET-22-011",
    orderId: "r1",
    orderNumber: "PDR-000125",
    reservedAt: "Hoy 09:15",
    customer: "Valentina Soto",
    email: "valentina@ejemplo.cl",
    phone: "+56 9 8412 3300",
    paymentMethod: "Mercado Pago",
    origin: "Venta normal",
    pickupDate: "2026-12-22",
    pickupSlot: "12:00",
    productsLabel: "Torta de hojarasca manjar lúcuma",
    units: 1,
    orderTotal: 18990,
    paidAmount: 18990,
    paymentStatus: "Aprobado",
    reservationStatus: "Activa",
    orderStatus: "Listo para retirar",
    deliveredAt: "—",
    deliveredBy: "—",
  },
  {
    id: "res-12",
    reservationNumber: "RET-24-012",
    orderId: "r2",
    orderNumber: "PDR-000126",
    reservedAt: "Hoy 10:05",
    customer: "Diego Morales",
    email: "diego@ejemplo.cl",
    phone: "+56 9 7721 1900",
    paymentMethod: "Pago en tienda",
    origin: "Venta normal",
    pickupDate: "2026-12-24",
    pickupSlot: "10:00",
    productsLabel: "Marraqueta · Hallulla (Pack desayuno)",
    units: 3,
    orderTotal: 8970,
    paidAmount: 0,
    paymentStatus: "Pendiente de pago",
    reservationStatus: "Pendiente de pago",
    orderStatus: "Pendiente de preparación",
    deliveredAt: "—",
    deliveredBy: "—",
  },
];

export const REYOS2_PERIOD_COMPARISONS = [
  { id: "day_prev", label: "Día vs ayer (corte 11:00)", gross: 218000, discounts: 14500, returns: 5980, net: 197520, orders: 16, ticket: 12345, units: 42, delta: "+11.4%" },
  { id: "day_wow", label: "Día vs sem. ant. (corte 11:00)", gross: 218000, discounts: 14500, returns: 5980, net: 197520, orders: 16, ticket: 12345, units: 42, delta: "+18.2%" },
  { id: "week_prev", label: "Semana vs sem. anterior", gross: 1420000, discounts: 89600, returns: 40000, net: 1290400, orders: 96, ticket: 13441, units: 312, delta: "+24.0%" },
  { id: "month_prev", label: "Mes vs mes anterior", gross: 5890000, discounts: 342000, returns: 127200, net: 5420800, orders: 412, ticket: 13157, units: 1380, delta: "+31.5%" },
  { id: "quarter_prev", label: "Trimestre vs trim. anterior", gross: 16400000, discounts: 910000, returns: 310000, net: 15180000, orders: 1185, ticket: 12810, units: 3940, delta: "+27.8%" },
] as const;

export const REYOS2_KPI_DEFINITIONS = [
  { key: "Venta bruta", formula: "Σ (precio_unitario × cantidad) de pedidos con pago aprobado", source: "orders + order_items", empty: "$0" },
  { key: "Descuentos", formula: "Σ descuentos por cupones, promociones y canjes", source: "orders.discount_amount", empty: "$0" },
  { key: "Devoluciones", formula: "Σ refund_amount con refund_status = Ejecutado", source: "orders.refund_amount", empty: "$0" },
  { key: "Venta neta comercial", formula: "Venta bruta − Descuentos − Devoluciones (antes de comisión MP)", source: "Cálculo derivado", empty: "$0" },
];

export const REYOS2_STORE_BLOCKS = [
  { id: "blk-hero", type: "Hero Principal", title: "Pan de Jamón Navidad 2026", active: true, lockedLogo: true },
  { id: "blk-cats", type: "Categorías", title: "Nuestra Carta Artesanal", active: true, lockedLogo: false },
  { id: "blk-feat", type: "Productos destacados", title: "Horneados del Día", active: true, lockedLogo: false },
  { id: "blk-camp", type: "Campaña", title: "Reserva tu Pan de Jamón", active: true, lockedLogo: false },
  { id: "blk-rev", type: "Reseñas y Testimonios", title: "Clientes del Club", active: true, lockedLogo: false },
  { id: "blk-news", type: "Newsletter y Redes", title: "Novedades del Obrador", active: false, lockedLogo: false },
];

export const REYOS2_MBA_RULES = [
  { pair: "Marraqueta + Hallulla", support: "34%", confidence: "71%", lift: "1.82x", sampleSize: 48 },
  { pair: "Pan de Jamón + Torta de hojarasca", support: "19%", confidence: "58%", lift: "2.15x", sampleSize: 27 },
  { pair: "Berlín + Empanada de pino", support: "14%", confidence: "49%", lift: "1.44x", sampleSize: 22 },
];

export type DailyClosureStatus =
  | "Sin cerrar"
  | "Cierre Parcial"
  | "Cierre Total (Inmutable)"
  | "En preparación"
  | "Validación de diferencias"
  | "Confirmado (Inmutable)";

export type DailyClosureRecord = {
  id: string;
  date: string;
  store: string;
  commercialSales: number;
  collectedStore: number;
  collectedMp: number;
  refunds: number;
  cancelledAmount?: number;
  cancelledCount?: number;
  webOrdersCount?: number;
  storeOrdersCount?: number;
  posManualDeclared?: number;
  mpSettlementEstimated: number;
  status: DailyClosureStatus;
  confirmedBy: string;
  closedAt?: string;
  partialCount?: number;
  adjustments: { id: string; at: string; actor: string; amount: number; reason: string }[];
};

export const REYOS2_DAILY_CLOSURES: DailyClosureRecord[] = [
  {
    id: "CIERRE-2026-12-08",
    date: "08 dic 2026",
    store: "San Diego 699",
    commercialSales: 212400,
    collectedStore: 48900,
    collectedMp: 163500,
    refunds: 0,
    cancelledAmount: 4500,
    cancelledCount: 1,
    webOrdersCount: 11,
    storeOrdersCount: 4,
    posManualDeclared: 48900,
    mpSettlementEstimated: 157941,
    status: "Cierre Total (Inmutable)",
    confirmedBy: "José Fonseca",
    closedAt: "08 dic 20:10",
    partialCount: 1,
    adjustments: [{ id: "ADJ-01", at: "08 dic 20:15", actor: "José Fonseca", amount: -1500, reason: "Ajuste diferencia vuelto caja" }],
  },
  {
    id: "CIERRE-2026-12-10",
    date: "10 dic 2026 (Hoy)",
    store: "San Diego 699",
    commercialSales: 197520,
    collectedStore: 21490,
    collectedMp: 176030,
    refunds: 5980,
    cancelledAmount: 8970,
    cancelledCount: 1,
    webOrdersCount: 9,
    storeOrdersCount: 3,
    posManualDeclared: 21490,
    mpSettlementEstimated: 170045,
    status: "Sin cerrar",
    confirmedBy: "Pendiente",
    partialCount: 0,
    adjustments: [],
  },
];

export const REYOS2_RBAC_FULL_MATRIX = [
  { domain: "01 · Dashboard y Analítica", superadmin: "L / E / X", gerente: "L / X", operaciones: "L", marketing: "L" },
  { domain: "02 · Operación (Pedidos, Retiros, Comandas)", superadmin: "L / C / E / A", gerente: "L / C / E / A", operaciones: "L / E / A", marketing: "✕" },
  { domain: "03 · Catálogo y Carga Masiva", superadmin: "L / C / E / B", gerente: "L / C / E / B", operaciones: "L / E (Disp.)", marketing: "✕" },
  { domain: "04 · Comercial (Campañas, Promociones, Tienda)", superadmin: "L / C / E / A", gerente: "L / C / E / A", operaciones: "✕", marketing: "L / C / E" },
  { domain: "05 · Clientes, Fidelización y Reseñas", superadmin: "L / E / A / X", gerente: "L / E / A", operaciones: "✕", marketing: "L / E / A" },
  { domain: "06 · Finanzas y Cierre Diario", superadmin: "L / C / A / X", gerente: "✕ (Protegido)", operaciones: "✕", marketing: "✕" },
  { domain: "07 · Usuarios, Roles Protegidos y Auditoría", superadmin: "L / C / E / A", gerente: "✕ (Protegido)", operaciones: "✕", marketing: "✕" },
];
