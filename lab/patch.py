import sys
f="app/main.js"; s=open(f,encoding="utf8").read()
def r(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
r("    if (!reviewing() && visibility.park()) {\n",'    if (!reviewing() && visibility.park()) {\n      bar.webContents.executeJavaScript("window.__lag?.(" + Date.now() + ")").catch(() => {});\n')
if len(sys.argv)>1: r("windows ? pictureLag : 55)", sys.argv[1]+")")
open(f,"w",encoding="utf8").write(s)
