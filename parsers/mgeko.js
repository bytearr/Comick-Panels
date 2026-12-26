import { getText } from "./http.js";
import { attributes, httpsUrl, links } from "./html.js";

const ORIGIN = "https://www.mgeko.cc";

export const mgeko = {
  id: "MGEKO",
  label: "Mgeko",
  origin: ORIGIN,

  async search(query) {
    const html = await getText(`${ORIGIN}/search/?search=${encodeURIComponent(query)}`);
    const found = new Map();
    for (const link of links(html)) {
      const url = httpsUrl(link.href, ORIGIN);
      if (!url || !link.title || new URL(url).origin !== ORIGIN || !/^\/manga\/[^/]+\/$/.test(new URL(url).pathname)) continue;
      found.set(url, { id: url, title: link.title.trim(), url });
    }
    return [...found.values()];
  },

  async details(manga) {
    const html = await getText(new URL("all-chapters/", manga.url));
    const chapters = new Map();
    for (const link of links(html)) {
      const url = httpsUrl(link.href, ORIGIN);
      if (!url || new URL(url).origin !== ORIGIN) continue;
      // Decimals are hyphenated: ...-chapter-12-5-eng-li
      const match = new URL(url).pathname.match(/^\/reader\/en\/.*-chapter-(\d+)(?:-(\d+))?-eng(?:-|\/|$)/);
      if (!match) continue;
      const number = Number(match[2] ? `${match[1]}.${match[2]}` : match[1]);
      chapters.set(url, { id: url, url, number, title: "" });
    }
    return { ...manga, publicUrl: manga.url, chapters: [...chapters.values()] };
  },

  async pages(chapter) {
    const html = await getText(chapter.url);
    const pages = [];
    for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
      const attrs = attributes(match[0]);
      if (!(attrs.class || "").split(/\s+/).includes("mgr-page")) continue;
      const url = httpsUrl(attrs.src, ORIGIN);
      if (url) pages.push(url);
    }
    return [...new Set(pages)];
  }
};
