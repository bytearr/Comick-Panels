import { isNewer, UPDATE_KEY } from "./update.js";

const byId = (id) => document.getElementById(id);
const read = async () => (await chrome.storage.local.get(UPDATE_KEY))[UPDATE_KEY] || {};
const installed = chrome.runtime.getManifest().version;

function render(state) {
  const available = isNewer(state.latest, installed);
  byId("heading").textContent = available ? "An update is available" : "ComicK panels updates";
  byId("versions").textContent = available
    ? `You have version ${installed}. Version ${state.latest} is on GitHub.`
    : `You have version ${installed}. No newer version has been found.`;
  byId("mute").textContent = state.muted ? "Turn update notices back on" : "Don't notify me about updates";
  byId("muted").textContent = state.muted
    ? "Update notices are off. You can turn them back on here, from the extension's options."
    : "Checked at most once every 24 hours, when you open a ComicK chapter.";
}

byId("mute").addEventListener("click", async () => {
  const state = await read();
  // Turning notices back on also allows an immediate check.
  const next = { ...state, muted: !state.muted, next: state.muted ? 0 : state.next };
  await chrome.storage.local.set({ [UPDATE_KEY]: next });
  render(next);
});

render(await read());
