// Unpacked extensions never update themselves. A ZIP install does not know its
// commit, so compare the version in GitHub's manifest with the installed one.
const MANIFEST_URL = "https://raw.githubusercontent.com/bytearr/Comick-Panels/main/manifest.json";
export const UPDATE_KEY = "update";
const DAY = 24 * 60 * 60 * 1000;
const RETRY = 60 * 60 * 1000;
let running = null;

export function isNewer(latest, installed) {
  if (!/^\d+(?:\.\d+)*$/.test(String(latest))) return false;
  const a = String(latest).split(".").map(Number);
  const b = String(installed).split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}

async function check() {
  const read = async () => (await chrome.storage.local.get(UPDATE_KEY))[UPDATE_KEY] || {};
  const state = await read();
  const now = Date.now();
  // A clock set back must not silence checks for longer than a day.
  if (state.muted || (state.next > now && state.next <= now + DAY)) return;
  let latest = null;
  try {
    const response = await fetch(MANIFEST_URL, {
      cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(12000)
    });
    if (response.ok) latest = (await response.json()).version;
  } catch { /* Offline or GitHub unavailable: try again in an hour. */ }
  // Re-read: the user may have muted notices while the request was running.
  const current = await read();
  await chrome.storage.local.set({ [UPDATE_KEY]: {
    ...current, latest: latest || current.latest, next: now + (latest ? DAY : RETRY)
  } });
  if (!current.muted && latest && isNewer(latest, chrome.runtime.getManifest().version)) {
    await chrome.tabs.create({ url: chrome.runtime.getURL("update.html") });
  }
}

// Several ComicK tabs can connect at once; they share a single check.
export function checkForUpdate() {
  running ||= check().catch(() => {}).finally(() => { running = null; });
  return running;
}
