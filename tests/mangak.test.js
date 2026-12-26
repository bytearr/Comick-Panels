import test from "node:test";
import assert from "node:assert/strict";
import { mangak } from "../parsers/mangak.js";

const page = (initialChapter) => `<script id="__NEXT_DATA__" type="application/json">${
  JSON.stringify({ props: { pageProps: { initialChapter } } })}</script>`;
const a = "https://img.example/a.webp";
const b = "https://img.example/b.webp";

test("MangaK reads page objects, plain URLs, and falls back from an empty images list", async (t) => {
  const cases = [
    { pages: [{ url: a, width: 900, height: 1000 }, { url: b }, { url: a }, { width: 1 }, null] },
    { images: [a, b] },
    { images: [], pages: [{ url: a }, { url: b }] }
  ];
  let body;
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  for (const chapter of cases) {
    body = page(chapter);
    assert.deepEqual(await mangak.pages({ url: "https://mangak.io/x" }), [a, b]);
  }
});
