import { proxyToBackend } from "@/lib/api/proxy";

// Catch-all proxy: every request under /api/* in this app is forwarded to the
// pos-api backend at the same path. See src/lib/api/proxy.ts for why.
export const GET = proxyToBackend;
export const POST = proxyToBackend;
export const PATCH = proxyToBackend;
export const PUT = proxyToBackend;
export const DELETE = proxyToBackend;
