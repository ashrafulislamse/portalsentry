import { NextResponse } from "next/server";
import { getPatient } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const patient = getPatient(id);
  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  }
  // Strip nothing — all data is synthetic. This is the endpoint Coasty
  // (or any client) hits to read the EHR record.
  return NextResponse.json({ patient });
}
