import { NextResponse } from "next/server";
import { getSessionStaff } from "@/lib/auth";

export async function GET() {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ staff });
}

