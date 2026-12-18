import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const html = fs.readFileSync("hub/converter/index.html", "utf8");
const inline = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)]
  .filter((match) => !/\\bsrc\\s*=/.test(match[1]) && !/type=["']application\\/ld\\+json["']/i.test(match[1]))
  .map((match) => match[2].trim())
  .filter(Boolean);
if (inline.length !== 1) throw new Error("Expected exactly one inline Android builder script.");
const temp = path.join(os.tmpdir(), "dk7-android-builder-check.js");
fs.writeFileSync(temp, inline[0]);
const syntax = spawnSync(process.execPath, ["--check", temp], { encoding: "utf8" });
fs.rmSync(temp, { force: true });
if (syntax.status !== 0) {
  process.stderr.write(syntax.stderr || syntax.stdout);
  process.exit(syntax.status || 1);
}
const required = [
  "app/build.gradle.kts",
  "app/src/main/AndroidManifest.xml",
  "MainActivity.java",
  "SAFE_BROWSING_ENABLE",
  "MIXED_CONTENT_NEVER_ALLOW",
  "SslErrorHandler",
  "SplashScreen.installSplashScreen",
  "appIcon.setImageResource",
  "const navCode=mode===",
  ".github/workflows/build-android.yml",
  "review/app-listing.json",
  "review/screenshots/",
  'h!==baseHost&&!h.endsWith("."+baseHost)',
  'root.addView(nav,1)'
];
for (const token of required) {
  if (!html.includes(token)) throw new Error("Android builder is missing required feature/check: " + token);
}
console.log("PASS Android builder inline JavaScript syntax");
console.log("PASS native Android project and APK build workflow templates");
console.log("PASS WebView safety, host allowlist, navigation and review package checks");
if (html.includes("${externalCode}' : ''}") || html.includes("${backCode}' : ''}")) {
  throw new Error("Android Java template contains an unresolved conditional fragment.");
}
if (!html.includes("${externalCode}return true;}public void onReceivedSslError")) {
  throw new Error("Android WebView URL handler template is malformed.");
}
if (!html.includes("${navCode}") || !html.includes("setContentView(root);web.loadUrl(START_URL)")) {
  throw new Error("Android navigation template is not connected to the app layout.");
}
console.log("PASS generated Java template structure and navigation insertion");

