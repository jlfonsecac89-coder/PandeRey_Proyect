import { requireRole } from "@/lib/auth/rbac";

// Capa 2 (sección 10): vuelve a verificar el rol acá, además de lo que ya
// filtró middleware.ts (Capa 1) — nunca confiar en una sola capa.
// El layout pasa el control visual completo al workspace ReyOS 2.1 para
// evitar duplicar barras laterales.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["admin", "gerente", "marketing", "operaciones"], "/admin-login");
  return <div className="min-h-screen bg-[#0B0B0B] text-white print:block print:bg-white">{children}</div>;
}
