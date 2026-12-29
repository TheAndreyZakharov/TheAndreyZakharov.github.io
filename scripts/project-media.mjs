import { readFileSync } from "node:fs";
import galleries from "../src/projectGalleryData.json" with { type: "json" };
import { siteOrigin } from "../src/seo.js";

// Read lazy gallery manifests at build time only. Index a representative example
// per StreamDock category, not thousands of variations of the same icon.
export const projectMedia = new Map();
for (const [id, { first, total }] of Object.entries(galleries)) {
  const folder = "/project-media/" + id + "/";
  const data = total > 1
    ? JSON.parse(readFileSync(new URL("../public" + folder + "gallery.json", import.meta.url), "utf8"))
    : [first];
  const slides = (data.groups ?? data.slides ?? data).map(({ label, media, pages, kind }) => {
    const files = pages ? [pages[0][0]] : media;
    const items = files.map(file => {
      const [video, image] = Array.isArray(file) ? file : [null, file];
      return { image: siteOrigin + folder + image, video: video && siteOrigin + folder + video };
    });
    return { label, items, comparison: kind === "comparison" };
  });
  const images = [...new Set(slides.flatMap(slide => slide.items.map(item => item.image)))];
  projectMedia.set(id, { slides, images });
}
