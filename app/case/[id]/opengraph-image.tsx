import { profile, projects } from "@/lib/data";
import { ogCard, ogSize } from "../../og-card";

export const alt = "Case file from Abhay Sachan's portfolio";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = projects.find((x) => x.id === id) ?? projects[0];
  return ogCard(
    `Case file · ${p.status}`,
    p.title,
    `${profile.name} · ${p.points[0]}`,
  );
}
