import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { Teams } from "./teams";

export default async function TeamsPage({ params }: PageProps<"/admin/events/[id]/teams">) {
  const { id } = await params;
  const db = await requireAdmin();
  const { data: event, error } = await db.from("events").select("name, status").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!event) notFound();

  const [teams, routes] = await Promise.all([
    db.from("teams").select("id, username, display_name, route_id").eq("event_id", id).order("username"),
    db.from("routes").select("id, name").eq("event_id", id).order("created_at").order("id"),
  ]);
  if (teams.error) throw new Error(teams.error.message);
  if (routes.error) throw new Error(routes.error.message);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "";
  return (
    <Teams
      eventId={id}
      eventName={event.name}
      draft={event.status === "draft"}
      teams={teams.data.sort((a, b) => a.username.length - b.username.length)}
      routes={routes.data}
      loginUrl={`${appUrl}/login`}
    />
  );
}
