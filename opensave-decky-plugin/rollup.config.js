// Decky's shared rollup preset handles the externals (react, @decky/ui,
// @decky/api) and the output shape the loader expects. Hand-rolling this is
// what left the previous config marking decky-frontend-lib external while
// declaring it as a dependency nowhere, so a clean checkout couldn't build.
import deckyPlugin from "@decky/rollup";
import { readFileSync } from "node:fs";

// Decky packages only dist/index.js, so embed the shared icon in that file.
const icon = readFileSync(new URL("../brand/appicon.svg", import.meta.url), "base64");
export default deckyPlugin({
  output: { intro: `const appIconUrl = "data:image/svg+xml;base64,${icon}";` },
});
