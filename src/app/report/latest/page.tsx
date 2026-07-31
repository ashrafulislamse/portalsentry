import AuditReport from "../[runId]/page";

// /report/latest renders the same audit view — it reads the current run
// from the store, so the runId param is irrelevant for the demo.
export default function LatestReportPage() {
  return <AuditReport />;
}
