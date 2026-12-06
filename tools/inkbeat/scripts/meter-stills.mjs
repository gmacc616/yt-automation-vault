// render look-dev stills of MeterLook-<id> with one bundle and one browser
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import path from "path";
const ids = process.argv.slice(2);
const root = process.cwd();
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), outDir: path.join(root, "build/meter") });
const browser = await openBrowser("chrome", { chromiumOptions: { gl: "swangle" } });
for (const id of ids) {
  const t0 = Date.now();
  const comp = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 240000 });
  await renderStill({ serveUrl, composition: comp, output: `out/meter/look/${id}.jpg`, imageFormat: "jpeg", scale: 0.4, puppeteerInstance: browser, chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 240000 });
  console.log(id, ((Date.now() - t0) / 1000).toFixed(0) + "s");
}
await browser.close({ silent: true });
