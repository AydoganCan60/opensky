// When does macOS count a shortcut that Opensky sends, with and without another app's key filter?
if (!process.env.GITHUB_ACTIONS) throw Error("Only on hosted machines");
const native = require("../app/native"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => { const [, , name] = process.argv; await wait(1500); const seen = [];
  for (let i = 0; i < 12; i++) { const from = native.strokes(), at = performance.now(); native.press("primary+a"); const sent = performance.now() - at; let last = from; const steps = [];
    while (performance.now() - at < 900) { const now = native.strokes(); if (now !== last) { steps.push("+" + (now - last) + " at " + (performance.now() - at).toFixed(1)); last = now; } await new Promise(setImmediate); } seen.push((last - from) + " (" + steps.join(", ") + "; sent in " + sent.toFixed(1) + ")"); }
  console.log("COUNT", name, seen.join(" | "));
  const from = native.strokes(); for (const part of [["Hello wor"], ["ld, how a"]]) { native.type(part); await wait(200); } console.log("COUNT", name, "typing adds", native.strokes() - from);
})();
