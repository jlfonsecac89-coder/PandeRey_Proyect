import { createAwsDbClient } from "@/lib/db/pg-client";

// Cliente con privilegios de administrador para tareas server-side que
// necesitan saltar RLS (por ejemplo webhooks de pago o creación de usuarios
// por staff). NUNCA importar en componentes client.
export function createAdminClient() {
  return createAwsDbClient({ serviceRole: true });
}
