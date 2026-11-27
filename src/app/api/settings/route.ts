import { NextResponse } from "next/server";
import { getAllSettings, getSettingsVersion } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const [settings, version] = await Promise.all([getAllSettings(), getSettingsVersion()]);
    return NextResponse.json(
      { settings, version },
      // force-dynamic keeps it fresh, but s-maxage coalesces the stampede:
      // every mount no longer means a DB hit.
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }
    );
  } catch (err) {
    console.error("[settings] failed:", (err as Error).message);
    return NextResponse.json(
      { settings: {}, version: "0", fallback: true },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }
    );
  }
}
