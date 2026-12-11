import { profile } from "@/lib/data";
import { ogCard, ogSize } from "./og-card";

export const alt = `${profile.name}, ${profile.role}`;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogCard(
    `Sachan & Co. presents · ${profile.role}`,
    profile.name,
    "Medical computer vision · 98.46% test accuracy · 100% critical-class recall",
  );
}
