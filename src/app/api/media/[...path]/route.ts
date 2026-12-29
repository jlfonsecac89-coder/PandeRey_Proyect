import { NextResponse } from "next/server";
import { getMediaObject } from "@/lib/aws/s3";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const key = path.map((seg) => decodeURIComponent(seg)).join("/");
  if (!key || key.includes("..")) {
    return new NextResponse("Invalid path", { status: 400 });
  }

  try {
    const obj = await getMediaObject(key);
    if (!obj.Body) {
      return new NextResponse("Not found", { status: 404 });
    }
    const bytes = await obj.Body.transformToByteArray();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": obj.ContentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("[api/media] S3 get error:", key, (err as Error)?.message ?? err);
    return new NextResponse("Not found", { status: 404 });
  }
}
