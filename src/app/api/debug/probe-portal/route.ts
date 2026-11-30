import { NextResponse } from "next/server";
import { publicBaseUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

// GET /api/debug/probe-portal
// Hits the resolved portal URL from this server, the same way Coasty's
// browser would. Reports:
//   - HTTP status
//   - whether Vercel auth wall is intercepting (title contains "Authentication")
//   - response size
//
// This is a server-side check; it runs in the Vercel runtime, not the
// browser. Useful for diagnosing "where Coasty will see a login page" issues.
export async function GET() {
  const resolved = publicBaseUrl();
  const target = `${resolved}/portal?chaos=auto&live=1&patient=john-doe`;

  try {
    const res = await fetch(target, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "PortalSentryProbe/1.0",
        // Vercel password protection can be bypassed with the password
        // header if env is set. We do NOT have that header, so we will
        // see the auth wall if it's enabled.
      },
    });

    const html = await res.text();
    const title = (html.match(/<title>([^<]+)/) || [])[1] ?? "";
    const hasLoginWall =
      title.toLowerCase().includes("authentication") ||
      html.includes("vercel.com/login") ||
      html.includes("Authentication required");
    const looksLikePortal =
      html.includes("Patient") ||
      html.includes("Authorization") ||
      html.includes("Submit");

    return NextResponse.json({
      target,
      resolved_base_url: resolved,
      status: res.status,
      final_url: res.url,
      title,
      response_size: html.length,
      has_login_wall: hasLoginWall,
      looks_like_portal: looksLikePortal,
      // Trim HTML to first 500 chars so we can see what came back
      head: html.slice(0, 500),
    });
  } catch (e) {
    return NextResponse.json({
      target,
      resolved_base_url: resolved,
      error: String(e),
    }, { status: 500 });
  }
}
