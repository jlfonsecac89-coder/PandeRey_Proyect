import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createAwsAuthClient } from "@/lib/db/pg-auth";

export async function GET() {
  const cookieStore = await cookies();
  const auth = createAwsAuthClient(cookieStore);
  const { data, error } = await auth.getSession();
  if (error) {
    return NextResponse.json({ session: null, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ session: data.session });
}
