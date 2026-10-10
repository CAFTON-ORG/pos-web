import { NextRequest, NextResponse } from "next/server";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:3000";

/**
 * Forwards a request to the pos-api backend, 1:1 on path (this app's
 * `/api/*` routes mirror the backend's `/api/*` routes exactly). Cookies flow
 * both ways transparently: the incoming `Cookie` header is forwarded to the
 * backend, and every `Set-Cookie` the backend returns is relayed back to the
 * browser — scoped to *this* app's origin, so `httpOnly` refresh cookies work
 * as same-site, first-party cookies instead of needing cross-origin CORS.
 *
 * The request body is buffered (not streamed) before forwarding. Our payloads
 * are small JSON bodies, so this trades a little efficiency for avoiding the
 * `duplex` stream requirements that made this fail intermittently.
 */
export async function proxyToBackend(request: NextRequest): Promise<NextResponse> {
  const targetUrl = `${API_ORIGIN}${request.nextUrl.pathname}${request.nextUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete("host");

  const canHaveBody = !["GET", "HEAD"].includes(request.method);
  const rawBody = canHaveBody ? await request.arrayBuffer() : undefined;
  const hasBody = !!rawBody && rawBody.byteLength > 0;

  let backendResponse: Response;
  try {
    backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? rawBody : undefined,
      redirect: "manual",
    });
  } catch (error) {
    console.error("[proxy]", targetUrl, error);
    return NextResponse.json({ message: "The API is unreachable." }, { status: 502 });
  }

  // 204/205/304 must not carry a body — the Response constructor throws if one
  // is passed, so relay these status-only (e.g. a 204 from DELETE /books/:id).
  const isBodyless = [204, 205, 304].includes(backendResponse.status);
  const body = isBodyless ? null : await backendResponse.arrayBuffer();
  const response = new NextResponse(body, {
    status: backendResponse.status,
    statusText: backendResponse.statusText,
  });

  const contentType = backendResponse.headers.get("content-type");
  if (contentType) response.headers.set("content-type", contentType);

  for (const cookie of backendResponse.headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }

  return response;
}
