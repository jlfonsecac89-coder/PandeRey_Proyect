import { cookies } from "next/headers";
import { createAwsDbClient } from "@/lib/db/pg-client";

export async function createClient() {
  const cookieStore = await cookies();
  return createAwsDbClient({ cookies: cookieStore, serviceRole: false });
}
