import { redirect } from "next/navigation";
import { getSessionStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const staff = await getSessionStaff();
  if (staff) {
    redirect("/dashboard");
  }
  redirect("/login");
}
