import test from "node:test";
import assert from "node:assert/strict";
import { checkForUpdate, isNewer, UPDATE_KEY } from "../update.js";

const HOUR = 60 * 60 * 1000;

function setup(t, { installed = "0.9.0", latest = "0.10.0", state } = {}) {
  const app = { stored: state ? { [UPDATE_KEY]: state } : {}, opened: [], fetches: 0, now: 1e12, latest, onFetch() {} };
  globalThis.chrome = {
    storage: { local: {
      async get(key) { return { [key]: structuredClone(app.stored[key]) }; },
      async set(data) { Object.assign(app.stored, structuredClone(data)); }
    } },
    runtime: { getManifest: () => ({ version: installed }), getURL: (path) => `chrome-extension://id/${path}` },
    tabs: { async create({ url }) { app.opened.push(url); } }
  };
  t.after(() => { delete globalThis.chrome; });
  t.mock.method(Date, "now", () => app.now);
  t.mock.method(globalThis, "fetch", async () => {
    app.fetches += 1;
    app.onFetch();
    if (!app.latest) throw new Error("offline");
    return Response.json({ version: app.latest });
  });
  return app;
}

test("versions compare numerically and malformed ones are never newer", () => {
  assert.equal(isNewer("0.10.0", "0.9.0"), true);
  assert.equal(isNewer("1.0", "0.9.9"), true);
  assert.equal(isNewer("0.9", "0.9.0"), false);
  assert.equal(isNewer("0.8.0", "0.9.0"), false);
  for (const bad of [undefined, null, "", "abc", "1.x"]) assert.equal(isNewer(bad, "0.9.0"), false);
});

test("the notice opens once per 24 hours, even with several tabs", async (t) => {
  const app = setup(t);
  await Promise.all([checkForUpdate(), checkForUpdate()]);
  app.now += 23 * HOUR;
  await checkForUpdate();
  assert.equal(app.fetches, 1);
  assert.deepEqual(app.opened, ["chrome-extension://id/update.html"]);
  app.now += 2 * HOUR;
  await checkForUpdate();
  assert.equal(app.opened.length, 2);
});

test("no notice when up to date or ahead of GitHub", async (t) => {
  const app = setup(t, { latest: "0.9.0" });
  await checkForUpdate();
  assert.equal(app.fetches, 1);
  assert.equal(app.opened.length, 0);
});

test("muting stops requests, and wins over a check already running", async (t) => {
  const app = setup(t, { state: { muted: true } });
  await checkForUpdate();
  assert.equal(app.fetches, 0);
  app.stored = {};
  app.onFetch = () => { app.stored[UPDATE_KEY] = { muted: true }; };
  await checkForUpdate();
  assert.equal(app.fetches, 1);
  assert.equal(app.opened.length, 0);
  assert.equal(app.stored[UPDATE_KEY].muted, true);
});

test("a failed check is retried after an hour, not a day", async (t) => {
  const app = setup(t, { latest: null });
  await checkForUpdate();
  app.latest = "0.10.0";
  app.now += HOUR / 2;
  await checkForUpdate();
  assert.equal(app.fetches, 1);
  app.now += HOUR;
  await checkForUpdate();
  assert.equal(app.opened.length, 1);
});
