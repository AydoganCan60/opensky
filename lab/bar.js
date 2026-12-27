// Does a step under Opensky's bar go out when the AI takes a while? The real app
// with a made-up AI, on a throwaway machine. DELAY = how long the AI thinks.
const { spawn } = require("node:child_process");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DELAY = Number(process.env.DELAY || 900);
const N = +(process.env.N || 12);
if (!process.env.GITHUB_ACTIONS) throw Error("Only on hosted machines");
let t, step, tries = 0, held = 0, started = 0;
http.createServer((req, res) => {
  let b = ""; req.on("data", (d) => (b += d)); req.on("end", async () => {
    const all = JSON.stringify(JSON.parse(b || "{}").messages || "");
    if (/screen changed before the next step/i.test(all)) held++;
    const hit = started && (await t("log.length"));
    await wait(DELAY);
    const go = !hit && tries < 6; if (go) tries++;
    const message = go ? { role: "assistant", content: null, tool_calls: [{ id: "c" + Date.now(), type: "function", function: { name: "desktop", arguments: JSON.stringify({ steps: [step] }) } }] } : { role: "assistant", content: "All finished." };
    res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ choices: [{ index: 0, finish_reason: go ? "tool_calls" : "stop", message }] }));
  });
}).listen(8765, "127.0.0.1");
async function page(port, match) {
  for (let i = 0; i < 80; i++) { await wait(500);
    const p = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((p) => p.url.includes(match))).catch(() => null);
    if (!p) continue;
    const ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
    let id = 0; return (expression) => new Promise((resolve) => { const mine = ++id; const f = (e) => { const m = JSON.parse(e.data); if (m.id !== mine) return; ws.removeEventListener("message", f); resolve(m.result?.result?.value ?? m.result?.exceptionDetails?.exception?.description); }; ws.addEventListener("message", f); ws.send(JSON.stringify({ id: mine, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } })); });
  }
  throw Error("No page " + match);
}
(async () => {
  const electron = require("electron"), here = __dirname, dir = path.resolve(process.argv[2] || ".");
  const data = fs.mkdtempSync(path.join(os.tmpdir(), "osky-"));
  fs.writeFileSync(path.join(data, "preferences.json"), JSON.stringify({ onboarded: true, automaticUpdates: false, provider: "custom", customBaseUrl: "http://127.0.0.1:8765/v1", models: { custom: "made-up" }, reviewMode: "never", asksLess: true, voice: false }));
  const dump = path.resolve("shots"); fs.mkdirSync(dump, { recursive: true });
  const target = spawn(electron, [path.join(here, "under.js"), "--remote-debugging-port=9444", "--user-data-dir=" + fs.mkdtempSync(path.join(os.tmpdir(), "tgt-"))], { stdio: "ignore" });
  t = await page(9444, "data:text/html"); await wait(1500);
  const app = spawn(electron, [dir, "--user-data-dir=" + data, "--remote-debugging-port=9333"], { stdio: "ignore", cwd: dir, env: { ...process.env, DUMP: dump } });
  const bar = await page(9333, "bar.html"); await wait(4000);
  await bar(`window.__lags=[];window.__lag=async(at)=>{if(!display)return;const c=document.createElement("canvas");c.width=80;c.height=12;const x=c.getContext("2d",{willReadFrequently:true});
    const grab=()=>{const k=video.videoWidth/screen.width;x.drawImage(video,(screenX+outerWidth/2-40)*k,(screenY+outerHeight/2-6)*k,80*k,12*k,0,0,80,12);return new Uint8ClampedArray(x.getImageData(0,0,80,12).data)};
    const diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);return d/(a.length*.75)};
    const list=[];const now=()=>performance.timeOrigin+performance.now()-at;while(now()<900){list.push([now(),grab()]);await new Promise(r=>setTimeout(r,4))}
    const first=list[0][1];let prev=first;const times=[];for(const [t,d] of list.slice(1))if(diff(d,prev)>2){times.push([Math.round(t),Math.round(diff(d,first))]);prev=d}
    __lags.push({from:Math.round(list[0][0]),n:list.length,times:times.slice(0,8)})};1`);
  const place = async () => JSON.parse(await bar("JSON.stringify([screenX+outerWidth/2,screenY+outerHeight/2,outerWidth,outerHeight,screen.width,screen.height])"));
  const origin = JSON.parse(await t("JSON.stringify([screenX+(outerWidth-innerWidth)/2,screenY+outerHeight-innerHeight-(outerWidth-innerWidth)/2,innerWidth,innerHeight])"));
  const first = await place();
  console.log("version", await bar("prefs.version"), process.platform, os.release(), "bar", JSON.stringify(first), "page", JSON.stringify(origin));
  const settle = async (text) => {
    await bar("closeSheet();closeSettings?.();show('idle');1");
    await t("log=[];1"); tries = held = 0; started = performance.now();
    await bar(`input.focus();input.value=${JSON.stringify(text)};$("command").requestSubmit();1`);
    let last = "", seen = 0; const end = Date.now() + 40000;
    while (Date.now() < end) { await wait(100); last = await bar(`JSON.stringify([mode, said, $("sheet").hidden ? "" : $("sheet").innerText.slice(0,120)])`); const [mode] = JSON.parse(last); if (!["idle"].includes(mode)) seen++; if (seen && ["idle", "done", "paused"].includes(mode)) break; }
    return { hits: await t("log.length"), last, ms: Math.round(performance.now() - started) };
  };
  if (process.env.THREE) {}
  // The bar can be somewhere else while it works, so look where it is then.
  step = { action: "wait", effect: "none" }; tries = 5; const p = settle("Where is the bar"); await wait(700 + DELAY / 2); const [bx, by, , , sw, sh] = await place(); await p;
  const at = { x: Math.round(bx - origin[0]), y: Math.max(32, Math.round(by - origin[1])) };
  console.log("button at", JSON.stringify(at), "bar while it works", bx, by, "of", sw, sh);
  await t(`at=${JSON.stringify(at)};draw();1`); await wait(500);
  const click = { action: "click", x: ((origin[0] + at.x) * 1000) / sw, y: ((origin[1] + at.y) * 1000) / sh, effect: "none" };
  for (const [name, one] of [["click under the bar", click], ["shortcut, no text box", { action: "press", text: "primary+t", effect: "none" }]]) {
    step = one; let ok = 0, again = 0; const took = [], bad = [];
    for (let i = 0; i < N; i++) {
      const r = await settle("Please do this " + i); await wait(700);
      if (r.hits === 1 && /All finished/.test(r.last)) ok++; else bad.push(r.hits + " " + r.last);
      again += tries - 1; took.push(r.ms);
    }
    console.log("RESULT", name.padEnd(22), "done", ok, "of " + N + " | asked the AI again", again, "| median", took.sort((x, y) => x - y)[N >> 1], "ms", bad.length ? "| " + bad.slice(0, 3).join(" ; ") : "");
  }
  for (const l of JSON.parse(await bar("JSON.stringify(__lags)"))) console.log("LAG", JSON.stringify(l));
  try { console.log(fs.readFileSync(path.join(dump, "why.log"), "utf8").trim().split("\n").map((l) => "WHY " + l.slice(0, 300)).join("\n")); } catch {}
  app.kill(); target.kill(); process.exit(0);
})().catch((e) => { console.log("FAIL", e.message); process.exit(1); });
