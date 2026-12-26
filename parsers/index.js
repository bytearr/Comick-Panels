// A contributed source is a file next to these imports.
// Copy parsers/template/source.example.js, then import it and append it below.
import { asura } from "./asura.js";
import { flame } from "./flame.js";
import { mangadex } from "./mangadex.js";
import { mangak } from "./mangak.js";
import { mgeko } from "./mgeko.js";
import { mangapill } from "./mangapill.js";
import { mangakatana } from "./mangakatana.js";
import { vtheme } from "./vtheme.js";
import { weebcentral } from "./weebcentral.js";

export const sources = [
  asura,
  mangapill,
  mangakatana,
  vtheme({
    id: "HIVETOONS",
    label: "HiveToons",
    origin: "https://hivetoons.org"
  }),
  mgeko,
  mangadex,
  flame,
  mangak,
  weebcentral
];
