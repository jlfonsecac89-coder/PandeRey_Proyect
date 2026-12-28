import { NextResponse } from "next/server";

interface VitalsPayload {
  metric?: string;
  value?: number;
  rating?: string;
  path?: string;
  device?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VitalsPayload;
    if (!body || typeof body.metric !== "string" || typeof body.value !== "number") {
      return new NextResponse(null, { status: 400 });
    }

    const safeMetric = body.metric.slice(0, 32);
    const safePath = typeof body.path === "string" ? body.path.slice(0, 120) : "/";
    const safeDevice = typeof body.device === "string" ? body.device.slice(0, 16) : "unknown";
    const safeRating = typeof body.rating === "string" ? body.rating.slice(0, 16) : "unknown";

    // Structured log for CloudWatch / Amplify monitoring without adding DB load on page views
    console.info(
      JSON.stringify({
        type: "WEB_VITALS",
        metric: safeMetric,
        value: Math.round(body.value * 100) / 100,
        rating: safeRating,
        path: safePath,
        device: safeDevice,
        ts: new Date().toISOString(),
      })
    );

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 400 });
  }
}
