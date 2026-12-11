"use strict";
/* Graph Flight: each answer plots a point, each ILM is a straight line. Questions live in questions.js. */
const POINTS={"Recall/Understand":4,"Application":6,"HOTS":10};
const TOTAL=QUESTIONS.length;                 // 18
const PER_ILM=3,ILMS=TOTAL/PER_ILM;           // 6 ILMs
const PER_MILESTONE=6;
const READ_LONG=8000,READ_SHORT=5000,LONG_QUESTION=85;   // reading time before the options open

const $=id=>document.getElementById(id);
const stage=$("stage"),nextBtn=$("nextBtn");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const topic=i=>ILM_NAMES[i].split(":")[1].trim().replace(/^The /,"");
const plain=t=>t.replace(/^\s*[A-C][).]\s*/i,"");        // options show no A, B, C
// Maths text: coordinates never split across lines, and symbols use a font that draws them clearly.
const maths=t=>esc(t).replace(/\([^()]{1,14}\)/g,m=>m.replace(/ /g,"\u00a0")).replace(/[√θₙ∠π]+/g,'<span class="sym">$&</span>');
let screen="intro",index=0,answers=[],order=[],sound=false,readTimer=null;

const deck=$("deck"),graph=$("graph");
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
const REWARDS=["Paper Plane","Biplane","Jet Plane","Rocket"];

/* ---------- The route: one straight line per ILM. Height is part of the route, not a score. ---------- */
const SLOPE=[1,0,2,-1,0,1];
const HEIGHT=[1,2,3, 3,3,3, 5,7,9, 8,7,6, 6,6,6, 7,8,9];
const X=q=>130+q*94,Y=v=>292-v*27;            // question number and height to pixels
const spot=q=>q===0?{x:X(0),y:Y(0)}:{x:X(q),y:Y(HEIGHT[q-1])};
const signed=n=>String(n).replace("-","−");

const BIPLANE=`<path d="M62 132L34 44H88L150 118Z" fill="#a82420"/><path d="M28 136h92q10 0 10 9t-10 9H28q-10 0-10-9t10-9Z" fill="#fff"/>
  <path d="M58 138Q70 112 118 118L300 94Q424 88 448 146 440 206 330 210L196 200Q92 186 58 138Z" fill="#e03a35"/><path d="M62 146Q110 176 200 176L440 168Q424 206 330 210L196 200Q92 186 62 146Z" fill="#a82420"/>
  <path d="M226 106q4-20 24-20h72q10 0 14 12Z" fill="#3a1233"/><circle cx="268" cy="66" r="25" fill="#c98552"/><path d="M242 66a26 26 0 0 1 52-6l-4 4h-30v10h-16Z" fill="#6b3a1c"/><rect x="268" y="54" width="28" height="18" rx="9" fill="#bfeef0" stroke="#3a1233" stroke-width="5"/><path d="M250 88Q206 84 176 62 196 100 248 102Z" fill="#ffd05a"/>
  <path d="M306 96l20-38 12 36Z" fill="#bfeef0"/>
  <path d="M222 30L214 170M352 30L362 168" stroke="#3a1233" stroke-width="7"/><rect x="176" y="14" width="232" height="24" rx="12" fill="#fff"/><rect x="172" y="158" width="232" height="26" rx="13" fill="#fff"/><path d="M172 171h232a13 13 0 0 1-13 13H185a13 13 0 0 1-13-13Z" fill="#f3dfe0"/>
  <path d="M300 204l-14 42M338 204l10 42" stroke="#3a1233" stroke-width="9"/><circle cx="286" cy="254" r="23" fill="#3a1233"/><circle cx="286" cy="254" r="9" fill="#fff"/><circle cx="350" cy="254" r="23" fill="#3a1233"/><circle cx="350" cy="254" r="9" fill="#fff"/>
  <path d="M440 122q30 4 30 26t-30 26Z" fill="#ffd05a"/><ellipse class="prop" cx="472" cy="148" rx="8" ry="76" fill="#3a1233"/>`;
const bigPlane=`<svg class="plane" viewBox="0 -10 500 300" aria-hidden="true"><g fill="#fff" opacity=".85"><path d="M-60 262q4-34 40-34 12-34 50-30 34-4 44 28 36-2 40 36Z"/><path d="M380 22q2-22 26-22 8-22 34-20 24 0 30 20 24 0 26 22Z"/></g><g class="bob">${BIPLANE}</g></svg>`;
const DART=`<svg viewBox="0 0 46 38" aria-hidden="true"><path d="M2 3L45 19 2 35 11 21 30 19 11 17Z"/></svg>`;

// done: points plotted. The plane waits at point "at", arriving from point "from".
function drawGraph(done,at,from,scores){
  let grid="",ticks="",labels="",dots="",slopes="";
  for(let q=1;q<=TOTAL;q++)grid+=`M${X(q)} 14V292`;
  for(let v=1;v<=10;v++)grid+=`M130 ${Y(v)}H1850`;
  if(!scores)for(let q=0;q<=TOTAL;q++)ticks+=`<text class="tick" x="${X(q)}" y="318">${q}</text>`;
  [5,10].forEach(v=>{ticks+=`<text class="tick" x="102" y="${Y(v)+7}">${v}</text>`;});
  const now=screen==="question"?Math.floor((at-1)/PER_ILM):-1;
  for(let i=0;i<ILMS;i++){
    const cx=X(i*PER_ILM+2),y=scores?326:353;
    if(i===now)labels+=`<rect class="here" x="${cx-139}" y="${y-25}" width="278" height="37" rx="18"/>`;
    labels+=`<text class="name${i===now?" now":""}" x="${cx}" y="${y}">${esc(topic(i))}</text>`;
    if(scores)labels+=`<text class="got" x="${cx}" y="360">${scores[i]}/20</text>`;
    if(done>=(i+1)*PER_ILM){
      const m=spot(i*PER_ILM+2);
      slopes+=`<text class="slope" x="${m.x+(SLOPE[i]>0?52:0)}" y="${m.y+(SLOPE[i]<0?-24:38)}">slope ${signed(SLOPE[i])}</text>`;
    }
  }
  const line=n=>Array.from({length:n+1},(_,q)=>{const p=spot(q);return `${q?"L":"M"}${p.x} ${p.y}`;}).join("");
  for(let q=1;q<=TOTAL;q++){
    const p=spot(q);
    if(q%PER_MILESTONE===0)dots+=`<path class="pole" d="M${p.x} 290V246"/><path class="flag" d="M${p.x} 244h34l-9 12 9 12h-34Z"/>`;
    dots+=`<circle class="dot${q<=done?" on":""}" cx="${p.x}" cy="${p.y}" r="${q<=done?11:8}"/>`;
  }
  graph.innerHTML=`<svg viewBox="0 0 1920 380" aria-hidden="true"><path class="grid" d="${grid}"/><path class="plan" d="${line(TOTAL)}"/><path class="flown" d="${line(done)}"/>
    <path class="axis" d="M130 8V292H1862M120 20l10-13 10 13M1850 282l13 10-13 10"/>${ticks}${labels}${dots}${slopes}<g class="craft"><g transform="translate(-66 -62) scale(.25)">${BIPLANE}</g></g></svg>`;
  const craft=graph.querySelector(".craft"),to=spot(at);
  const tilt=at===0?0:-Math.max(-14,Math.min(20,SLOPE[Math.floor((at-1)/PER_ILM)]*11));
  const pose=p=>`translate(${p.x}px,${p.y}px) rotate(${tilt}deg)`;
  craft.style.transform=pose(to);
  if(from!==undefined&&!still)craft.animate([{transform:pose(spot(from))},{transform:pose(to)}],{duration:900,easing:"ease-in-out"});
  graph.setAttribute("aria-label",`Graph of your flight. ${done} of ${TOTAL} points plotted.`);
}

/* ---------- Reward drawings ---------- */
const PRIZE=[
  `<path d="M26 132L336 34 196 226 150 168Z" fill="#fff"/><path d="M336 34L150 168 158 238 196 226Z" fill="#f0c9c0"/><path d="M336 34L150 168 26 132ZM336 34L196 226 150 168 158 238 178 202" fill="none" stroke="#3a1233" stroke-width="6" stroke-linejoin="round"/><path d="M112 208q-34 30-74 26M128 238q-20 18-44 18" fill="none" stroke="#007f86" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 16"/>`,
  `<g transform="translate(6 34) scale(.71)">${BIPLANE}</g>`,
  `<path d="M52 128L20 40H64L128 112Z" fill="#007f86"/><path d="M206 110L150 60H126L148 110Z" fill="#a82420"/><path d="M34 138Q60 108 120 108H262Q330 112 346 150 326 176 262 178H120Q56 174 34 138Z" fill="#fff"/><path d="M36 146H345Q330 176 262 178H120Q60 174 36 146Z" fill="#f0d8dc"/><path d="M286 116q36 6 50 24h-42Z" fill="#3a1233"/><g fill="#007f86"><circle cx="132" cy="132" r="8"/><circle cx="162" cy="132" r="8"/><circle cx="192" cy="132" r="8"/><circle cx="222" cy="132" r="8"/><circle cx="252" cy="132" r="8"/></g><rect x="150" y="186" width="70" height="30" rx="15" fill="#3a1233"/><path d="M210 152L120 238H82L132 152Z" fill="#e03a35"/>`,
  `<g transform="rotate(38 180 135)"><path d="M156 210Q180 300 204 210Z" fill="#ffd05a"/><path d="M166 210Q180 262 194 210Z" fill="#e03a35"/><path d="M134 136L94 200 138 196ZM226 136L266 200 222 196Z" fill="#e03a35"/><path d="M180-14Q236 48 228 140L218 212H142L132 140Q124 48 180-14Z" fill="#fff"/><path d="M180-14Q236 48 228 140L218 212H184Q204 80 180-14Z" fill="#f0d8dc"/><path d="M180-14Q208 18 220 56H140Q152 18 180-14Z" fill="#e03a35"/><circle cx="180" cy="100" r="25" fill="#bfeef0" stroke="#3a1233" stroke-width="9"/><path d="M136 168H224" stroke="#007f86" stroke-width="11"/></g><g fill="#fff"><circle cx="56" cy="60" r="7"/><circle cx="104" cy="28" r="5"/><circle cx="316" cy="196" r="7"/><circle cx="278" cy="244" r="5"/></g>`
].map(d=>`<svg viewBox="0 0 360 270" aria-hidden="true">${d}</svg>`);

/* ---------- Screens ---------- */
function say(html){deck.innerHTML=`<div class="say"><div>${html}</div>${bigPlane}</div>`;}
function intro(){
  show("intro","","Start assessment");
  drawGraph(0,0);
  say(`<p class="sub">End of Skill assessment, about 20 minutes</p>
    <h1>Graph Flight</h1>
    <p>Welcome back! Now that you have explored the world of Maths, it’s time for the final challenge.</p>
    <p>Fly your plane across the graph. Each of your 18 answers plots one point, and every ILM is a straight line with its own slope.</p>
    <p>Read each question carefully, trust your knowledge, and give it your best.</p>`);
}
function question(){
  const q=QUESTIONS[index],ilm=Math.floor(index/PER_ILM);
  show("question",`ILM ${ilm+1}`,"Next");
  drawGraph(index,index+1,index);
  deck.innerHTML=`<div class="ticket"><div class="qtext" id="qtext" tabindex="-1">${maths(q.question)}</div>
      <div class="stub"><strong>Question ${index+1} of ${TOTAL}</strong><span>${esc(ILM_NAMES[ilm])}</span></div></div>
    <div class="options" role="radiogroup" aria-labelledby="qtext">${order[index].map(o=>
      `<button class="option" role="radio" aria-checked="false" disabled><span class="path">${DART}</span><span class="text"><span>${maths(plain(o.text))}</span></span></button>`).join("")}</div>`;
  const time=openAfterReading(()=>{});
  deck.querySelectorAll(".path svg").forEach(p=>p.animate([{left:"0px"},{left:"calc(100% - 72px)"}],{duration:time,easing:"linear"}));
}
function milestone(n){
  const done=n*PER_MILESTONE,a=done/PER_ILM-2;
  const leg=k=>`${topic(k)} ${SLOPE[k]>0?"climbed":SLOPE[k]<0?"came down":"flew level"} with a slope of ${signed(SLOPE[k])}`;
  show("milestone",`Milestone ${n} of 3`,"Continue");
  drawGraph(done,done);
  say(`<p class="sub">Milestone ${n} of 3</p>
    <h1>${n===3?"Fantastic!":"Well done!"}</h1>
    <p>You’ve completed ${done} questions.</p>
    <p>Look at your route: ${esc(leg(a))}, and ${esc(leg(a+1))}.</p>`);
}
function confirmScreen(){
  show("confirm","Final submission","Confirm submit");
  drawGraph(TOTAL,TOTAL);
  say(`<p class="sub">Assessment complete</p>
    <h1>Ready to submit?</h1>
    <p>You have answered all 18 questions. Once submitted, your answers are locked and cannot be changed.</p>
    <p>Your result summary will be displayed after submission.</p>`);
}
function report(){
  const s=score();
  show("report","Result report","End");
  drawGraph(TOTAL,TOTAL,undefined,s.ilm);
  deck.innerHTML=`<div class="result"><div class="award">${PRIZE[s.reward-1]}<strong>${REWARDS[s.reward-1]}</strong><span>Aircraft ${s.reward} of 4</span></div>
    <div class="figures"><h1>You scored ${s.pct.toFixed(1)}%</h1><p>Flight complete! Your score for each ILM is under the graph.</p><strong>${s.points}/${s.max}</strong><span>Rank points</span></div>
    <div class="levels"><h2>Results by thinking level</h2>${levelBars(s)}</div></div>`;
}
function end(){
  show("end","","");
  drawGraph(TOTAL,TOTAL);
  say(`<h1>Thank you!</h1><p>You have completed the End of Skill assessment. Safe landing!</p>`);
}

/* ================= Assessment engine =================
   Scoring, shuffle seed, reward limits and reading times match Y3_L3_MA_EOS_V1. */
function fit(){                               // fixed 1920 x 1080 stage, scaled to fit the window
  const s=Math.min(innerWidth/1920,innerHeight/1080);
  stage.style.transform=`translate(-50%,-50%) scale(${s})`;
}
function setSound(on){
  sound=on;
  $("soundBtn").textContent=`Sound: ${on?"On":"Off"}`;
  $("soundBtn").setAttribute("aria-pressed",on);
  const b=$("bgm");
  if(!on){b.pause();return;}
  b.volume=.16;
  const p=b.play();
  if(p)p.catch(()=>{if(sound)setSound(false);});
}
function show(name,label,button){
  clearTimeout(readTimer);
  screen=name;
  stage.dataset.screen=name;
  $("ilmIndicator").textContent=label;
  nextBtn.hidden=!button;
  nextBtn.textContent=button;
  nextBtn.disabled=false;
}
function shuffle(list,seed){
  const a=list.slice();
  let x=(seed>>>0)||123456789;
  for(let i=a.length-1;i>0;i--){x=(1664525*x+1013904223)>>>0;const j=x%(i+1);[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function start(){
  index=0;
  answers=Array(TOTAL).fill(null);
  order=QUESTIONS.map((q,i)=>shuffle(q.options.map((text,original)=>({text,original})),(i+1)*997+q.question.length));
  setSound(true);
  question();
}
// Wires up the options that question() has just drawn, and opens them after the reading time.
function openAfterReading(onOpen){
  const list=[...document.querySelectorAll(".option")],length=QUESTIONS[index].question.length;
  const time=length>LONG_QUESTION?READ_LONG:READ_SHORT;
  nextBtn.disabled=true;
  list.forEach((b,i)=>{b.onclick=()=>choose(i);});
  $("qtext").focus({preventScroll:true});
  readTimer=setTimeout(()=>{list.forEach(b=>{b.disabled=false;});onOpen();},time);
  return time;
}
function choose(i){
  const list=[...document.querySelectorAll(".option")];
  if(screen!=="question"||!list[i]||list[i].disabled)return;
  answers[index]=order[index][i].original;
  list.forEach((b,n)=>{b.classList.toggle("selected",n===i);b.setAttribute("aria-checked",n===i);});
  nextBtn.disabled=false;
}
function score(){
  const level={},ilm=Array.from({length:ILMS},()=>0);
  Object.keys(POINTS).forEach(k=>{level[k]={p:0,max:0};});
  let points=0,correct=0,max=0;
  QUESTIONS.forEach((q,i)=>{
    const v=POINTS[q.thinking];
    max+=v;
    level[q.thinking].max+=v;
    if(q.options[answers[i]]!==q.answer)return;
    points+=v;correct++;level[q.thinking].p+=v;ilm[Math.floor(i/PER_ILM)]+=v;
  });
  const pct=Math.round(points/max*1000)/10;
  return {level,ilm,points,correct,max,pct,reward:pct>=85?4:pct>=70?3:pct>=50?2:1};
}
function levelBars(s){
  return Object.entries(s.level).map(([k,v])=>
    `<div class="bar"><span>${esc(k)}</span><em>${v.p}/${v.max}</em><i><b style="width:${v.p/v.max*100}%"></b></i></div>`).join("");
}
function next(){
  if(nextBtn.disabled||nextBtn.hidden)return;
  if(screen==="intro")start();
  else if(screen==="question"){
    index++;
    if(index%PER_MILESTONE===0)milestone(index/PER_MILESTONE);else question();
  }
  else if(screen==="milestone"){if(index>=TOTAL)confirmScreen();else question();}
  else if(screen==="confirm"){setSound(false);report();}
  else if(screen==="report"){end();$("helpBtn").disabled=true;$("soundBtn").disabled=true;}
}
function help(open){
  $("overlay").hidden=!open;
  (open?$("closeDialog"):$("helpBtn")).focus();
}
nextBtn.onclick=next;
$("helpBtn").onclick=()=>help(true);
$("closeDialog").onclick=()=>help(false);
$("soundBtn").onclick=()=>setSound(!sound);
addEventListener("keydown",e=>{
  if(!$("overlay").hidden){
    if(e.key==="Escape")help(false);
    if(e.key==="Tab")e.preventDefault();
    return;
  }
  const pick={1:0,2:1,3:2}[e.key];
  if(pick!==undefined&&!e.ctrlKey&&!e.metaKey&&!e.altKey)choose(pick);
  else if(e.key==="Enter"&&!e.repeat&&!(e.target.closest&&e.target.closest("button"))){e.preventDefault();next();}
});
addEventListener("resize",fit);
fit();
intro();
