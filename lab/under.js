// A page that fills the screen, with a button that no app names, drawn where the bar is.
const { app, BrowserWindow } = require("electron");
app.whenReady().then(async () => {
  const w = new BrowserWindow({ frame: process.platform !== "darwin", autoHideMenuBar: true, title: "Target" });
  w.removeMenu(); w.maximize();
  await w.loadURL("data:text/html," + encodeURIComponent(`<body style="margin:0;background:#fff;overflow:hidden"><canvas id=c aria-hidden=true></canvas><script>
  log=[];on=false;at={x:300,y:300};c.width=innerWidth;c.height=innerHeight;const x=c.getContext("2d");
  draw=()=>{x.fillStyle="#e8f0fe";x.fillRect(0,0,c.width,c.height);x.fillStyle=on?"#2a2":"#36c";x.fillRect(at.x-150,at.y-30,300,60);x.fillStyle="#fff";x.font="24px sans-serif";x.fillText(on?"Pressed":"Press me",at.x-50,at.y+8);x.fillStyle="#223";for(let i=0;i<20;i++)x.fillText("Line "+i+" of an ordinary page with words on it",60,220+i*34)};draw();
  c.onclick=e=>{if(Math.abs(e.offsetX-at.x)<150&&Math.abs(e.offsetY-at.y)<30){log.push("click");on=!on;draw()}};
  onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==="t"){log.push("key");on=!on;draw();e.preventDefault()}};</script>`));
  w.focus();
});
