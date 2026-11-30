import { getT } from "@/lib/i18n/server";
export default async function NotFound() {
  const t = await getT();
  return <p className="lead">{t.room.notFound}</p>;
}
