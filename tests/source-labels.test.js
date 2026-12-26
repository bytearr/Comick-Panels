import test from "node:test";
import assert from "node:assert/strict";
import { mangakatana } from "../parsers/mangakatana.js";
import { mangapill } from "../parsers/mangapill.js";
import { weebcentral } from "../parsers/weebcentral.js";
import { scoreManga } from "../match.js";

const respond = (t, body) => t.mock.method(globalThis, "fetch", async () => new Response(body));

test("WeebCentral accepts series numbered by episode", async (t) => {
  respond(t, `<a href="/chapters/AAA"><span class="">Episode 343</span></a><a href="/chapters/BBB"><span class="">Chapter 2.5</span></a>`);
  const manga = await weebcentral.details({ id: "x", url: "https://weebcentral.com/series/x" });
  assert.deepEqual(manga.chapters.map((c) => c.number), [343, 2.5]);
});

test("MangaPill keeps original and English titles apart so either matches", async (t) => {
  respond(t, `<a href="/manga/1/a"><div class="x">Tensai Ouji</div> <div> The Genius Prince&#39;s Guide</div></a>`);
  const [manga] = await mangapill.search("x");
  assert.equal(scoreManga("Tensai Ouji", manga), 100);
  assert.equal(scoreManga("The Genius Prince's Guide", manga), 99);
});

test("a blank MangaKatana response is an error, not a missing series", async (t) => {
  respond(t, "");
  await assert.rejects(mangakatana.search("Berserk"), /empty page/);
});
