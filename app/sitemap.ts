import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/dashboard", "/explore/new", "/explore/trending", "/explore/gainers", "/explore/busiest", "/sell", "/compare", "/wallet", "/proof", "/guide", "/privacy"].map((p) => ({ url: SITE + p }));
}
