import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth/session";

const AUTO_PRINT_LEAD_MINUTES = 60;
const STAFF_ROLES = new Set(["admin", "gerente", "marketing", "operaciones"]);

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile || !STAFF_ROLES.has(profile.role)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const supabase = await createClient();
  const leadWindow = new Date(
    Date.now() + AUTO_PRINT_LEAD_MINUTES * 60000
  ).toISOString();

  const { data: due, error } = await supabase
    .from("orders")
    .select("id, order_number, sla_deadline")
    .in("status", ["paid", "preparing"])
    .is("ticket_printed_at", null)
    .not("sla_deadline", "is", null)
    .lte("sla_deadline", leadWindow)
    .order("sla_deadline", { ascending: true })
    .limit(1);

  if (error) {
    return NextResponse.json({ due: [], error: error.message }, { status: 500 });
  }

  return NextResponse.json({ due: due ?? [] });
}
