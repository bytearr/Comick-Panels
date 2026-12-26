import test from "node:test";
import assert from "node:assert/strict";
import { asura } from "../parsers/asura.js";
import { mgeko } from "../parsers/mgeko.js";
import { vtheme } from "../parsers/vtheme.js";
import { sources } from "../parsers/index.js";

const respond = (t, body) => t.mock.method(globalThis, "fetch", async () =>
  new Response(typeof body === "string" ? body : JSON.stringify(body)));

test("source ids are unique and every source has the full interface", () => {
  assert.equal(new Set(sources.map((s) => s.id)).size, sources.length);
  for (const s of sources) for (const fn of ["search", "details", "pages"]) assert.equal(typeof s[fn], "function", s.id);
});

test("Asura keeps alternate titles and skips paid or early-access chapters", async (t) => {
  respond(t, { data: [{ slug: "a", title: "A", alt_titles: ["B"], public_url: "/comics/a-1" }] });
  const [manga] = await asura.search("B");
  assert.deepEqual([manga.altTitles, manga.url], [["B"], "https://asurascans.com/comics/a-1"]);
  respond(t, { data: [
    { id: 1, number: 1, is_premium: false, early_access_until: "2020-01-01T00:00:00Z" },
    { id: 2, number: 2, is_premium: true },
    { id: 3, number: 3, is_premium: false, early_access_until: "2999-01-01T00:00:00Z" }
  ] });
  assert.deepEqual((await asura.details(manga)).chapters.map((c) => c.number), [1]);
});

test("Asura returns page URLs, and nothing for a gated chapter", async (t) => {
  const chapter = { pages: [{ url: "https://cdn.example/1.webp" }] };
  respond(t, { data: { access_gate: "", chapter } });
  assert.deepEqual(await asura.pages({ seriesId: "a", number: 1 }), ["https://cdn.example/1.webp"]);
  respond(t, { data: { access_gate: "login", chapter } });
  assert.deepEqual(await asura.pages({ seriesId: "a", number: 1 }), []);
});

test("Mgeko reads titles, hyphenated decimals, and only reader images", async (t) => {
  respond(t, `<a href="/manga/a/" title="A &amp; B"><h4>x</h4></a><a href="/manga/a/">x</a>`);
  const [manga] = await mgeko.search("x");
  assert.equal(manga.title, "A & B");
  respond(t, `<a href="/reader/en/a-chapter-2-eng-li/">2</a><a href="/reader/en/a-chapter-12-5-eng-li/">12-5</a><a href="/reader/en/a-chapter-3-raw/">3</a>`);
  assert.deepEqual((await mgeko.details(manga)).chapters.map((c) => c.number), [2, 12.5]);
  respond(t, `<img src="/logo.png"><img class="mgr-page" src="https://img.example/0.jpg">`);
  assert.deepEqual(await mgeko.pages({ url: "https://www.mgeko.cc/x" }), ["https://img.example/0.jpg"]);
});

test("the HiveToons theme ignores novels sharing the comic's title", async (t) => {
  respond(t, { posts: [
    { id: 1, postTitle: "Same", isNovel: true, seriesType: "NOVEL", slug: "n" },
    { id: 2, postTitle: "Same", isNovel: false, seriesType: "MANHWA", slug: "m" }
  ] });
  const found = await vtheme({ id: "X", label: "X", origin: "https://x.example" }).search("Same");
  assert.deepEqual(found.map((m) => m.id), [2]);
});
