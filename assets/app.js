"use strict";
const cfg = window.LINKHUB;
const get = selector => document.querySelector(selector);
document.title = cfg.title;
get("#copyright").textContent = cfg.footer;

cfg.groups.forEach((group, index) => {
  const panel = get(index ? "#right" : "#left");
  const heading = document.createElement("h2");
  heading.textContent = group.title;
  panel.append(heading);
  for (const {icon, label, url} of group.links) {
    const link = document.createElement("a");
    link.href = url;
    const glyph = window.LINKHUB_ICONS[icon] || window.LINKHUB_ICONS.website;
    const shape = glyph.s ? '<g fill="none" stroke="#965525" stroke-width="1.8" stroke-linecap="round">'+glyph.s+'</g>'
      : glyph.raw || '<path d="'+glyph.d+'"/>';
    link.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">'+shape+'</svg>';
    link.append(label);
    panel.append(link);
    if (glyph.fit) {
      const box = link.querySelector("path").getBBox();
      link.querySelector("svg").setAttribute("viewBox",[box.x,box.y,box.width,box.height].join(" "));
    }
  }
});

function installClock({timezone, label}) {
  const svg = (parent, tag, attrs) => {
    const item = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const key in attrs) item.setAttribute(key, attrs[key]);
    parent.append(item);
    return item;
  };
  const face = get("#hours");
  const roman = "XII I II III IV V VI VII VIII IX X XI".split(" ");
  for (let i=0; i<60; i++) {
    svg(face,"path",{d:i%5?"M0 -131v5":"M0 -134v10",transform:"rotate("+6*i+")",stroke:"#532918","stroke-width":i%5?1:2.4});
    if (i%5===0) {
      const t = i*Math.PI/30;
      svg(face,"text",{x:103*Math.sin(t),y:8-103*Math.cos(t)}).textContent=roman[i/5];
    }
  }
  // Opposite rotations, equal tooth pitch and equal tangential velocity.
  for (const [x,y,teeth,reverse] of [[-13,38,18,false],[17,38,12,true],[8,60,12,false]]) {
    const pivot=svg(get("#works"),"g",{transform:"translate("+x+" "+y+")"});
    const wheel=svg(pivot,"g",{class:"wheel",fill:"url(#gold)"});
    wheel.style.animationDuration=teeth+"s";
    wheel.style.animationDirection=reverse?"reverse":"normal";
    for(let i=0;i<teeth;i++) {
      svg(wheel,"rect",{x:-1.55,y:-teeth-1.6,width:3.1,height:4,rx:.5,transform:"rotate("+(i+.25)*360/teeth+")"});
    }
    svg(wheel,"circle",{r:teeth-3,stroke:"url(#gold)","stroke-width":4,fill:"none"});
    for(let i=0;i<3;i++) svg(wheel,"rect",{x:-1,y:3-teeth,width:2,height:2*teeth-6,transform:"rotate("+60*i+")"});
    svg(wheel,"circle",{r:4}); svg(wheel,"circle",{r:1.6,fill:"#422015"});
  }
  const clock = new Intl.DateTimeFormat("en-GB",{timeZone:timezone,hourCycle:"h23",hour:"2-digit",minute:"2-digit",second:"2-digit"});
  const calendar = new Intl.DateTimeFormat("en-GB",{timeZone:timezone,weekday:"long",day:"numeric",month:"long"});
  const local = new Intl.DateTimeFormat("en-US",{timeZone:timezone,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"});
  get(".local span").textContent=label;
  let lastMinute, timer;
  function tick() {
    clearTimeout(timer);
    const now = new Date();
    const [h,m,s] = clock.format(now).split(":").map(Number);
    const rotate = (id,degrees) => get(id).setAttribute("transform","rotate("+degrees+")");
    rotate("#hour",h*30+m/2+s/120);
    rotate("#minute",m*6+s/10);
    rotate("#second",s*6);
    const minute = Math.floor(now.getTime()/60000);
    if(lastMinute!==minute){
      lastMinute=minute;
      get(".date").textContent=calendar.format(now);
      get("time").textContent=clock.format(now).slice(0,5);
      const p=Object.fromEntries(local.formatToParts(now).map(x=>[x.type,x.value]));
      const diff=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)/60000-minute+now.getTimezoneOffset();
      const abs=Math.abs(diff);
      const span=[abs>=60?Math.floor(abs/60)+" h":"",abs%60?abs%60+" min":""].filter(Boolean).join(" ");
      get(".offset").textContent=diff ? span+(diff>0?" ahead of you":" behind you") : "Same time as you";
    }
    timer=setTimeout(tick,1005-now.getMilliseconds());
  }
  document.addEventListener("visibilitychange",()=>document.hidden?clearTimeout(timer):tick());
  tick();
}
if (cfg.clock?.timezone) installClock(cfg.clock);
else get(".clock").remove();

const audio=get("audio"), button=get("#listen");
audio.volume=.28;
function playbackState(){
  button.setAttribute("aria-pressed",String(!audio.paused));
  button.setAttribute("aria-label",(audio.paused?"Play":"Pause")+" Morning Mood");
  button.firstElementChild.textContent=audio.paused?"▶":"Ⅱ";
}
audio.addEventListener("play",playbackState);
audio.addEventListener("pause",playbackState);
button.onclick=()=>{
  if (!audio.paused) return audio.pause();
  audio.play().catch(()=>{button.textContent="Music unavailable";});
};
audio.play().catch(playbackState);
const share=get("#share");
share.onclick=async()=>{
  try {
    await navigator.clipboard.writeText(location.origin+location.pathname);
    share.textContent="Copied!";
    setTimeout(()=>share.textContent="Copy link",2000);
  } catch {
    window.prompt("Copy this link",location.href);
  }
};
