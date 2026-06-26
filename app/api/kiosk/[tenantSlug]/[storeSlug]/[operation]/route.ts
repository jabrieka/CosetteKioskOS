import { NextRequest, NextResponse } from "next/server";
import { resolveRuntimeConfig } from "@/lib/tenancy/runtime-config";

const supportedOperations = new Set(["session", "products", "consult", "checkout", "share", "voice"]);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ tenantSlug: string; storeSlug: string; operation: string }> }
) {
  return proxyLegacyRequest(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ tenantSlug: string; storeSlug: string; operation: string }> }
) {
  return proxyLegacyRequest(request, context);
}

async function proxyLegacyRequest(
  request: NextRequest,
  context: { params: Promise<{ tenantSlug: string; storeSlug: string; operation: string }> }
) {
  const { tenantSlug, storeSlug, operation } = await context.params;
  const config = resolveRuntimeConfig(tenantSlug, storeSlug);
  if (!config || !supportedOperations.has(operation)) {
    return NextResponse.json({ error: "Kiosk operation not found." }, { status: 404 });
  }
  if (!config.legacyApiHostname) {
    return NextResponse.json(
      { error: "The THB compatibility bridge is not configured. Set THB_LEGACY_KIOSK_URL." },
      { status: 503 }
    );
  }

  const target = new URL(`/api/kiosk/${operation}`, config.legacyApiHostname);
  target.search = request.nextUrl.search;
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer();
  const response = await fetch(target, {
    method: request.method,
    headers: forwardHeaders(request.headers),
    body,
    redirect: "manual",
    cache: "no-store"
  });

  const headers = new Headers(response.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.set("x-cosette-bridge", "thb-legacy");
  return new NextResponse(response.body, { status: response.status, headers });
}

function forwardHeaders(source: Headers) {
  const headers = new Headers();
  for (const name of ["accept", "content-type", "user-agent"]) {
    const value = source.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}
