import { NextRequest } from "next/server";
import { startLiveRun, cancelLiveRun, type LiveEvent } from "@/lib/live-run";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// GET /api/run/live-stream?patient=john-doe
// SSE stream that submits a Coasty Task and polls for status.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const patientId = url.searchParams.get("patient") ?? "john-doe";

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const emit = (event: LiveEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          closed = true;
        }
      };

      const close = () => {
        if (closed) return;
        closed = true;
        try { controller.close(); } catch {}
      };

      // keepalive
      const ka = setInterval(() => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`: keepalive\n\n`)); } catch { closed = true; }
      }, 10000);

      const runId = `task-${Date.now()}`;

      startLiveRun(runId, patientId, emit);

      req.signal.addEventListener("abort", () => {
        clearInterval(ka);
        cancelLiveRun(runId);
        close();
      });

      // safety timeout: 5 minutes
      setTimeout(() => { clearInterval(ka); close(); }, 300000);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
