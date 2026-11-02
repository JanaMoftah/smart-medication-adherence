import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "HEALTHY",
    service: "smart-medication-web",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
  });
}
