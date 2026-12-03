import { redirect } from "next/navigation";
import { requireTeam } from "@/lib/team";

export default async function Home() {
  await requireTeam();
  redirect("/hunt");
}
