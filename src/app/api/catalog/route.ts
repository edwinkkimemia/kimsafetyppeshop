import { NextResponse } from "next/server";
import { liveCatalog, liveGetBySlug } from "@/lib/catalog";

// Fully dynamic: the merged catalog is memoized in-process for 5s (catalog.ts
// TTL) and busted instantly on admin saves, so an extra HTTP caching layer
// here only ever served STALE prices/images to the browser. no-store keeps
// every storefront fetch honest.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  try {
    if (slug) {
      const product = await liveGetBySlug(slug);
      return NextResponse.json(
        { products: product ? [product] : [] },
        { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }
      );
    }
    return NextResponse.json(
      { products: await liveCatalog() },
      // Server memoizes for 5s; letting the CDN hold it for 5s coalesces
      // concurrent visitors into one lambda + one DB round instead of N.
      { headers: { "Cache-Control": "public, s-maxage=5, stale-while-revalidate=30" } }
    );
  } catch (err) {
    console.error("[catalog] failed, serving empty fallback:", (err as Error).message);
    return NextResponse.json(
      { products: [], fallback: true },
      { headers: { "Cache-Control": "public, s-maxage=5, stale-while-revalidate=30" } }
    );
  }
}
