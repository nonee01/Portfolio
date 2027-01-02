import {mkdirSync} from "node:fs";
// Films the site frame by frame, with its clock driven by hand. Start it first: npx next start -p 4127
// node loop.mjs <outdir> 4127 800 500 'car:90:1.75>2.65>1.75'
// node loop.mjs <outdir> 4127 800 500 'station:110:4.1>5.6>5.6>4.1'
// node loop.mjs <outdir> 4127 800 500 'gear:120:9.0>10.9>12.5>12.5>10.9>9.0'
// node loop.mjs <outdir> 4127 800 500 'pendulum:110:25.6>26.4>25.6'
// node loop.mjs <outdir> 4127 1280 640 'take:708:0@0.15>3.4@0.6>4.1@1.75>5.7@2.6>6.6@3.45>7.2@4.1>7.9@5.1>9.4@6>10.3@7.1>11.3@8.5>11.8@9.1>12.4@10.2>13.6@11.15>14.3@11.95>15.6@12.85>16.3@13.7>17.8@14.55>18.5@15.35>20@16.25>20.7@17.05>22.2@17.95>22.9@18.75>24.4@19.65>25.1@20.45>26.6@21.35>27.3@22.15>28.8@23.05>29.5@23.85>31@24.75>31.7@25.6>33.2@26.45>33.9@27.25>35.4@28.1'
// Then: ffmpeg -framerate 20 -i loops/car/%03d.png -vf scale=640:-1 -c:v libwebp_anim -quality 55 -loop 0 car.webp  (take: fps=12, 800 wide, quality 28)
import {spawn} from "node:child_process"; import {mkdtempSync, writeFileSync} from "node:fs";
const [,,S,site,W,H,list,prefix="q"]=process.argv, port=9500+Math.floor(Math.random()*400), dir=mkdtempSync(S+"/cdp-");
const ch=spawn("chromium",["--headless=new","--use-angle=gl","--enable-gpu","--ignore-gpu-blocklist","--hide-scrollbars","--disable-accelerated-video-decode",`--user-data-dir=${dir}`,`--remote-debugging-port=${port}`,`--window-size=${W},${H}`,"about:blank"],{stdio:"ignore"});
const wait=ms=>new Promise(r=>setTimeout(r,ms)); let t;
for(let i=0;i<60&&!t;i++){await wait(200); try{t=(await (await fetch(`http://localhost:${port}/json`)).json()).find(x=>x.type==="page")}catch{}}
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let id=0; const p={};
ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id)p[d.id](d.result??d.error); else if(d.method==="Runtime.consoleAPICalled"&&["error","warning"].includes(d.params.type))console.log("console",d.params.args.map(a=>a.value??a.description).join(" ").slice(0,900)); else if(d.method==="Runtime.exceptionThrown")console.log("EXC",JSON.stringify(d.params.exceptionDetails).slice(0,500))};
const cmd=(method,params={})=>new Promise(r=>{p[++id]=r; ws.send(JSON.stringify({id,method,params}))});
const js=async e=>(await cmd("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true})).result?.value;
await cmd("Runtime.enable"); await cmd("Emulation.setDeviceMetricsOverride",{width:+W,height:+H,deviceScaleFactor:1,mobile:+W<600});

// list = name:frames:s0>s1>...  (camera times, eased between them), 20 frames a second
const [name,frames,path]=list.split(":"), N=+frames, stops=path.split(">").map(x=>+x.split("@").pop()), L=28.2; mkdirSync(`${S}/loops/${name}`,{recursive:true});
await cmd("Page.enable");
await cmd("Page.addScriptToEvaluateOnNewDocument",{source:`(()=>{let t=1000,q=[],iv=new Map(),n=1e6;performance.now=()=>t;window.requestAnimationFrame=f=>{q.push([++n,f]);return n};window.cancelAnimationFrame=i=>{q=q.filter(([k])=>k!==i)};
window.setInterval=(f,ms)=>{iv.set(++n,{f,ms,at:t+ms});return n};window.clearInterval=i=>iv.delete(i);
window.__tick=dt=>{t+=dt;for(const v of [...iv.values()])while(v.at<=t){v.at+=v.ms;v.f()}const r=q;q=[];for(const[,f]of r)f(t)}})()`});
await cmd("Page.navigate",{url:`http://localhost:${site}/`}); await wait(1500);
await js(`(()=>{const s=document.createElement('style');s.textContent=`+"`"+(name==="hero"||name==="take"?"header,body>button,nav,.plate-scale{display:none!important}.plate-name{top:9%!important}.plate-title+.plate-line:has(.plate-link) .plate-link{display:none!important}.plate-title{font-size:1.6rem!important}.plate-line{font-size:1.1rem!important}":"header,body>button,nav,.plate-name,.plate-scale,.plate-line,img[src*=logo],svg[role=img],.plate-formula{display:none!important}.plate-title{font-size:1.7rem!important}.plate-tag{font-size:1.25rem!important}"+(name==="gear"?".plate-title{max-width:16rem}":""))+" [aria-hidden=true].fixed{display:none!important}"+"`"+`;document.head.append(s)})()`);
const keys=name==="take"?path.split(">").map(k=>k.split("@").map(Number)):0;
const e=u=>u*u*(3-2*u), at=u=>{if(keys){const t=u*N/20;let k=0;while(k<keys.length-2&&keys[k+1][0]<t)k++;const [a,x]=keys[k],[b,y]=keys[k+1];return x+(y-x)*Math.min(1,Math.max(0,(t-a)/(b-a)))}const m=stops.length-1,k=Math.min(m-1,Math.floor(u*m));return stops[k]+(stops[k+1]-stops[k])*e(u*m-k)};
const go=s=>js(`(()=>{const e=document.querySelector('#work');scrollTo({top:${s}/${L}*(e.offsetHeight-innerHeight),behavior:'instant'})})()`);
await go(stops[0]); await wait(3500);
if(name!=="hero"&&name!=="take")for(let k=0;k<80;k++)await js("__tick(50)"); 
// The page invites the visitor to scroll and grab, which a picture cannot do.
const still=()=>js(`(()=>{const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const v=n.nodeValue.replace(" Scroll to walk around five of my projects.","").replace(" Grab it and throw it.","").replace("Grab and throw","Mass");if(v!==n.nodeValue)n.nodeValue=v}})()`);
for(let k=0;k<N;k++){await go(at(k/N)); await js("__tick(50)"); await still(); writeFileSync(`${S}/loops/${name}/${String(k).padStart(3,"0")}.png`,Buffer.from((await cmd("Page.captureScreenshot")).data,"base64"))}
console.log(name,"done"); ws.close(); ch.kill();