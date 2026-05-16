import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export const config = {
  // Skip Next internals, static files, and the login UI / login API.
  matcher: ["/((?!_next/|favicon.ico|login|api/auth/).*)"],
};

export async function middleware(req: NextRequest) {
  const secret = process.env.OT_SESSION_SECRET;
  if (!secret) {
    // Missing secret = misconfigured deploy. Fail closed.
    return new NextResponse("Server misconfigured: OT_SESSION_SECRET not set", { status: 500 });
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const ok = await verifySession(secret, token);
  if (ok) return NextResponse.next();

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}
