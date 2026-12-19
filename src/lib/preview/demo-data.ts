// Datos de DEMOSTRACIÓN del mockup /preview (ruta "Horno de noche").
// No salen de Supabase ni se escriben en ningún lado.
//
// Qué es real y qué no:
// - Real: Pan de Jamón ($4.500, variantes), fechas de la campaña Navidad
//   (encargos hasta el 15/12, retiros 20–24 y 28–31/12), retiro en tienda como
//   único método activo, y la frase "Raíces venezolanas, alma chilena.".
// - Simulado: el resto del catálogo y sus precios, el estado "no disponible",
//   el cupo diario de 100 y los cupos restantes, las franjas de retiro y las
//   sucursales. Las descripciones son genéricas del tipo de producto, no de la
//   receta de Pan de Rey.
// - Fotos de public/preview/: generadas con IA, provisorias.

export type PreviewCategory = { slug: string; name: string; blurb: string; image: string };

export type PreviewOptionGroup = {
  name: string;
  choices: { label: string; extraPrice?: number }[];
};

export type PreviewProduct = {
  slug: string;
  name: string;
  category: string;
  price: number;
  image: string;
  images?: string[];
  description: string;
  available: boolean;
  tag?: string;
  variants?: string[];
  optionGroups?: PreviewOptionGroup[];
  campaign?: boolean;
  /** true = precio inventado para la demo */
  demoPrice: boolean;
  /** true = disponibilidad inventada para la demo */
  demoAvailability?: boolean;
};

export const DEMO_NOTICE =
  "Mockup de demostración. Catálogo, precios, cupos, horarios y sucursales simulados (salvo campaña Pan de Jamón). Fotos provisionales generadas con IA.";

export const categories: PreviewCategory[] = [
  { slug: "panes", name: "Panes", blurb: "Los de todos los días", image: "/preview/amasado.jpg" },
  { slug: "pasteleria", name: "Pastelería", blurb: "Para celebrar y para la once", image: "/preview/hojarasca.jpg" },
  { slug: "dulces", name: "Dulces", blurb: "Lo que se pide con el café", image: "/preview/berlin.jpg" },
  { slug: "salados", name: "Salados", blurb: "Para el almuerzo al paso", image: "/preview/empanada.jpg" },
  { slug: "navidad", name: "Navidad", blurb: "Por encargo, con día de retiro", image: "/preview/jamon.jpg" },
];

export const products: PreviewProduct[] = [
  {
    slug: "pan-de-jamon", name: "Pan de Jamón", category: "navidad", price: 4500, image: "/preview/jamon.jpg",
    description: "El pan de la Navidad venezolana: masa enrollada con jamón, pasas y aceitunas. Se encarga con anticipación y se retira el día que elijas.",
    available: true, tag: "Navidad · por encargo", variants: ["Tradicional", "Con queso crema"], campaign: true, demoPrice: false,
  },
  {
    slug: "marraqueta", name: "Marraqueta", category: "panes", price: 2990, image: "/preview/marraqueta.jpg",
    description: "Pan chileno de corteza crujiente y miga aireada.", available: true, demoPrice: true,
  },
  {
    slug: "hallulla", name: "Hallulla", category: "panes", price: 2990, image: "/preview/hallulla.jpg",
    description: "Pan chileno redondo y plano, de miga suave.", available: true, demoPrice: true,
  },
  {
    slug: "pan-amasado", name: "Pan amasado", category: "panes", price: 3490, image: "/preview/amasado.jpg",
    description: "Pan casero chileno, de miga densa.", available: true, demoPrice: true,
  },
  {
    slug: "berlin", name: "Berlín", category: "dulces", price: 2490, image: "/preview/berlin.jpg",
    images: ["/preview/berlin.jpg", "/preview/obrador.jpg"],
    description: "Masa frita esponjosa rellena, espolvoreada con azúcar flor.", available: true, demoPrice: true,
    optionGroups: [
      {
        name: "Relleno",
        choices: [{ label: "Crema pastelera" }, { label: "Manjar" }, { label: "Mermelada" }],
      },
    ],
  },
  {
    slug: "empanada-de-pino", name: "Empanada de pino", category: "salados", price: 2790, image: "/preview/empanada.jpg",
    description: "Empanada horneada de pino, la clásica chilena.", available: true, demoPrice: true,
  },
  {
    slug: "torta-hojarasca", name: "Torta de hojarasca", category: "pasteleria", price: 18990, image: "/preview/hojarasca.jpg",
    images: ["/preview/hojarasca.jpg", "/preview/obrador.jpg", "/preview/kuchen.jpg"],
    description: "Torta chilena de capas finas y crujientes, personalizable en relleno y cobertura.", available: true, tag: "Para celebrar", demoPrice: true,
    optionGroups: [
      {
        name: "Relleno",
        choices: [{ label: "Manjar artesanal" }, { label: "Crema pastelera" }, { label: "Frambuesa" }],
      },
      {
        name: "Cobertura",
        choices: [{ label: "Merengue dorado" }, { label: "Chocolate amargo", extraPrice: 1500 }, { label: "Azúcar flor" }],
      },
    ],
  },
  {
    slug: "kuchen-de-nuez", name: "Kuchen de nuez", category: "pasteleria", price: 9990, image: "/preview/kuchen.jpg",
    description: "Kuchen con cobertura de nueces.", available: false, demoPrice: true, demoAvailability: true,
  },
];

// Campaña Navidad 2026. Fechas reales; el cupo diario (100) y lo que queda
// por día son SIMULADOS hasta que se confirme la capacidad comercial real.
export const campaignDays = [
  { id: "2026-12-20", dow: "Dom", day: 20, left: 0 },
  { id: "2026-12-21", dow: "Lun", day: 21, left: 14 },
  { id: "2026-12-22", dow: "Mar", day: 22, left: 38 },
  { id: "2026-12-23", dow: "Mié", day: 23, left: 61 },
  { id: "2026-12-24", dow: "Jue", day: 24, left: 7 },
  { id: "2026-12-28", dow: "Lun", day: 28, left: 92 },
  { id: "2026-12-29", dow: "Mar", day: 29, left: 100 },
  { id: "2026-12-30", dow: "Mié", day: 30, left: 100 },
  { id: "2026-12-31", dow: "Jue", day: 31, left: 55 },
];
export const SIMULATED_DAILY_QUOTA = 100;
export const CAMPAIGN_CLOSES = "15 de diciembre";

// Sucursales y franjas: marcadores. No reservan nada.
export const stores = [
  { id: "s1", name: "Sucursal 1", note: "Dirección y horario por confirmar" },
  { id: "s2", name: "Sucursal 2", note: "Dirección y horario por confirmar" },
];
export const pickupSlots = ["Franja A", "Franja B", "Franja C"];

export function productBySlug(slug: string) {
  return products.find((p) => p.slug === slug);
}
export function categoryBySlug(slug: string) {
  return categories.find((c) => c.slug === slug);
}
export function campaignDayLabel(id: string) {
  const d = campaignDays.find((x) => x.id === id);
  return d ? `${d.dow} ${d.day} dic` : id;
}
export function formatPrice(v: number) {
  return "$" + v.toLocaleString("es-CL");
}
