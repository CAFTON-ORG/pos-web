// Liveness check for the host (Render's health check path). It answers from
// this server alone and never calls pos-api, so an API outage doesn't mark the
// web app unhealthy or block its deploys. `/api/health` checks the API through
// the proxy.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
