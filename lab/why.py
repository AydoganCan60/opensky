# Says why a step was held back. Throwaway copy only.
import sys
f=sys.argv[1]+'/app/controls/guard.js'; s=open(f,encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
r('const stale = () => {\n','const why = (...a) => { try { require("node:fs").appendFileSync(process.env.DUMP + "/why.log", a.map((x) => typeof x === "string" ? x : JSON.stringify(x)).join(" ") + "\\n"); } catch {} };\nconst line = () => Error().stack.split("\\n").slice(3, 5).map((l) => l.replace(/.*guard\\.js:/, "")).join(" < ");\nconst stale = () => {\n  why("stale at", line());\n')
r('const redrawn = (step, area = null, lively = false, pressed = false) => {\n','const redrawn = (step, area = null, lively = false, pressed = false) => {\n  why("redrawn at", line(), step, area);\n')
r('        if (area === false) stale();\n','        if (area === false) { why("other place", { seen, at }); stale(); }\n')
if 'v0918' not in sys.argv[1]:
    r('''        if (!(await this.watchPlace(before, step, area)))
          redrawn(step, area, !!before.place?.movement);
''','''        if (!(await this.watchPlace(before, step, area))) {
          const fs = require("node:fs"), name = process.env.DUMP + "/held-" + Date.now(); const after = await this.read();
          for (const [k, f] of [["before", frame], ["now", now], ["after", after]]) fs.writeFileSync(name + "-" + k + ".jpg", Buffer.from(f.split(",")[1], "base64"));
          redrawn(step, area, !!before.place?.movement);
        }
''')
open(f,'w',encoding='utf8').write(s)
