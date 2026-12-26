import { getJson } from "./http.js";

const ORIGIN = "https://asurascans.com";
const API = "https://api.asurascans.com/api/series";

export const asura = {
  id: "ASURASCANS",
  label: "Asura Scans",
  origin: ORIGIN,

  async search(query) {
    const data = await getJson(`${API}?search=${encodeURIComponent(query)}&limit=20`);
    return (data.data || []).filter((series) => series.slug).map((series) => ({
      id: series.slug,
      title: series.title || "",
      altTitles: (series.alt_titles || []).filter((title) => typeof title === "string"),
      url: new URL(series.public_url || `/comics/${series.slug}`, ORIGIN).href
    }));
  },

  async details(manga) {
    const data = await getJson(`${API}/${encodeURIComponent(manga.id)}/chapters`);
    const now = Date.now();
    const chapters = (data.data || [])
      // Paid and early-access chapters are left to the site itself.
      .filter((row) => !row.is_premium && !(Date.parse(row.early_access_until) > now) && Number.isFinite(row.number))
      .map((row) => ({ id: row.id, number: row.number, title: row.title || "", seriesId: manga.id }));
    return { ...manga, publicUrl: manga.url, chapters };
  },

  async pages(chapter) {
    const data = await getJson(`${API}/${encodeURIComponent(chapter.seriesId)}/chapters/${chapter.number}`);
    if (data.data?.access_gate) return [];
    return (data.data?.chapter?.pages || []).map((page) => page?.url).filter(Boolean);
  }
};
