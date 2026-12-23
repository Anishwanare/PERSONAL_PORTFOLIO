import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { DRACOLoader } from './lib/DRACOLoader.js';

const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STACK = ['Node.js','NestJS','Express.js','TypeScript','JavaScript','React','PostgreSQL','MongoDB','REST APIs','Socket.io','Docker','AWS','RAG','Git','Postman','Tailwind CSS','SQL'];
$('#stackChips').innerHTML = STACK.map(s=>`<span>${s}</span>`).join('');

/* ---------- renderer / scene ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' });
} catch(e) {
  $('#loader').style.display='none'; $('#fallback').style.display='block'; throw e;
}
let pixelRatio = location.search.includes('qa=1') ? .5 : Math.min(devicePixelRatio||1, 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
$('#stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2A2150);
scene.fog = new THREE.Fog(0x2A2150, 26, 85);
const camera = new THREE.PerspectiveCamera(58, innerWidth/innerHeight, .1, 220);
scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x3a2a1a, 1.25));
const sun = new THREE.DirectionalLight(0xffb066, 1.1); sun.position.set(-18,14,20); scene.add(sun);
const fill = new THREE.PointLight(0xffc46b, 12, 30, 1.8); scene.add(fill);

/* stars + moon glow for night */
{
  const n=700, pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, e=Math.random()*Math.PI*.48+.06, r=95;
    pos[i*3]=Math.cos(a)*Math.cos(e)*r; pos[i*3+1]=Math.sin(e)*r; pos[i*3+2]=Math.sin(a)*Math.cos(e)*r-10; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos,3));
  window.__stars = new THREE.Points(g, new THREE.PointsMaterial({color:0xffffff,size:.55,transparent:true,opacity:0,fog:false}));
  scene.add(window.__stars);
}

/* ---------- zones ---------- */
const ZONES = {
  exterior:{file:'exterior.glb', pos:[0,0,14], rot:0},
  baithak:{file:'baithak.glb', pos:[0,0,1.5], rot:0},
  aangan:{file:'aangan.glb', pos:[-10.5,0,1.5], rot:0},
  study:{file:'study.glb', pos:[-10.5,0,-8.5], rot:0},
  seedhi:{file:'seedhi.glb', pos:[-19,0,1.5], rot:Math.PI/2},
  workshop:{file:'workshop.glb', pos:[-6,3.4,-13], rot:0},
  studio:{file:'studio.glb', pos:[5.5,3.4,-10], rot:0},
  terrace:{file:'terrace.glb', pos:[5.5,3.4,1], rot:0},
  cat:{file:'cat.glb', pos:[0,0,8], rot:Math.PI},
};
const zoneObj={}, zoneState={}, nodes={};
const draco = new DRACOLoader(); draco.setDecoderPath('./assets/lib/draco/');
const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
let loadedCount=0; const totalZones=Object.keys(ZONES).length;
function setProgress(){ const p=Math.round(loadedCount/totalZones*100);
  $('#barFill').style.width=p+'%'; $('#loadPct').textContent=p+'%'; }
function loadZone(name){
  if(zoneState[name]) return zoneState[name];
  const z=ZONES[name];
  zoneState[name]=new Promise(res=>{
    loader.load('./assets/'+z.file, gltf=>{
      const o=gltf.scene; o.position.set(...z.pos); o.rotation.y=z.rot;
      o.traverse(m=>{
        if(m.isMesh){ m.frustumCulled=true;
          const mats=Array.isArray(m.material)?m.material:[m.material];
          const conv=mats.map(mt=>{
            if(!mt) return mt;
            const b=new THREE.MeshLambertMaterial({color:mt.color?mt.color.clone():0xffffff, emissive:mt.color?mt.color.clone().multiplyScalar(.38):0x222222,
              map:mt.map||null, vertexColors:true, transparent:!!mt.transparent,
              opacity:mt.opacity!==undefined?mt.opacity:1, side:mt.side});
            if(mt.emissive && mt.emissiveIntensity>0){ b.color.copy(mt.emissive).lerp(new THREE.Color(0xffffff),.35); }
            return b;
          });
          m.material=Array.isArray(m.material)?conv:conv[0];
        }
        if(m.name) (nodes[m.name] ||= []).push(m);
      });
      scene.add(o); zoneObj[name]=o; loadedCount++; setProgress(); if(curBeat>=0) setBeatUI(curBeat);
      if(name==='cat') setupCat(o);
      res(o);
    }, undefined, err=>{ console.warn('zone fail',name,err); loadedCount++; setProgress(); res(null); });
  });
  return zoneState[name];
}
const node = n => (nodes[n]||[])[0];

/* ---------- beats: camera + story ---------- */
/* pos/look in world coords; hold = dwell fraction of beat */
const BEATS = [
 {id:'gali', label:'Gali · Shaam', ch:'01', ttl:'Gali, shaam', sub:'Billi darwaze par hai',
  cap:'Sunehri shaam. Ek chhota ghar, nameplate par ANISH WANARE.', hint:'Scroll karo — billi ke peeche chalo',
  zones:['exterior','cat'], pos:[1.6,1.55,25.5], look:[0,2.6,12], fov:58, sky:0x2A2150, sun:1.5, exp:1.22},
 {id:'bagicha', label:'Bagicha', ch:'02', ttl:'Bagicha', sub:'Gate khula hai',
  cap:'Billi pagdandi par aage chalti hai. Diye jal rahe hain.', hint:'',
  zones:['exterior','cat'], pos:[-.9,1.55,19.5], look:[.2,1.8,10], fov:56, sky:0x33245c, sun:1.15, exp:1.16},
 {id:'baramda', label:'Baramda', ch:'03', ttl:'Baramda', sub:'Darwaza khul raha hai',
  cap:'Andar ki garam roshni bahar girti hai.', hint:'',
  zones:['exterior','baithak','cat'], pos:[.5,1.55,12.5], look:[0,1.9,6], fov:54, sky:0x2c2054, sun:.6, exp:1.06},
 {id:'baithak', label:'Baithak', ch:'04', ttl:'Baithak', sub:'Main kaun hoon',
  cap:'Full Stack Developer, Ahmedabad. Chai ki bhaap, deewar par naam.', hint:'',
  zones:['baithak','cat'], pos:[0,1.55,6.6], look:[0,1.55,-1], fov:52, sky:0x241a48, sun:.35, exp:1.1},
 {id:'degree', label:'Baithak · Safar', ch:'04', ttl:'Safar', sub:'Gears se code tak',
  cap:'BTech Mechanical, VIIT Pune — CGPA 8.56. MESA Web Development Head.', hint:'',
  zones:['baithak','aangan'], pos:[-1.6,1.6,4.6], look:[-2.6,1.8,-1], fov:50, sky:0x201845, sun:.25, exp:1.08},
 {id:'aangan', label:'Aangan', ch:'05', ttl:'Aangan', sub:'Neela andhera',
  cap:'Beech me khula aangan. Chaaron taraf kamre, upar aasmaan.', hint:'Baye mudo — study wahan hai',
  zones:['aangan','study','baithak','cat'], pos:[-8.4,1.7,5.6], look:[-11.2,2.3,-.5], fov:58, sky:0x1c1744, sun:.15, exp:1.04},
 {id:'study', label:'Study · Asli raaz', ch:'06', ttl:'Study', sub:'Asli raaz',
  cap:'Shelf par stack: Node, NestJS, React, PostgreSQL, MongoDB, TypeScript, AWS, RAG, Docker… Billi switch ki taraf badhti hai.', hint:'',
  zones:['study','aangan','cat'], pos:[-10.4,1.65,-2.6], look:[-10.6,1.7,-10], fov:52, sky:0x181238, sun:.08, exp:1.02},
 {id:'raaz', label:'Study · Raaz', ch:'06', ttl:'Klik.', sub:'Deewarein kaanch ho gayin',
  cap:'Ghar ke peeche ek poora system chal raha hai. Khud request bhej kar dekho.', hint:'Demo animation hai — asli backend aise kaam karta hai',
  zones:['study','cat'], pos:[-10.5,1.85,-2.9], look:[-10.5,1.85,-11], fov:56, sky:0x141030, sun:.05, exp:1.05, action:'req'},
 {id:'seedhi', label:'Seedhi · Raasta', ch:'07', ttl:'Seedhi', sub:'Raasta — 2020 → 2025',
  cap:'Neeche gears aur drawings, upar code aur diagrams.', hint:'',
  zones:['seedhi','aangan'], pos:[-14.8,1.6,5.6], look:[-19.5,2.6,0], fov:56, sky:0x161236, sun:.1, exp:1.03},
 {id:'balcony', label:'Balcony', ch:'08', ttl:'Balcony', sub:'Neeche aangan, bagicha',
  cap:'Upar se poora ghar samajh aata hai.', hint:'',
  zones:['aangan','exterior','workshop'], pos:[-11,5.2,-1], look:[-4,1,10], fov:60, sky:0x141034, sun:.06, exp:1.0},
 {id:'workshop', label:'Workshop', ch:'09', ttl:'Workshop', sub:'Jo banaya — paanch projects',
  cap:'Bidsxpert, Job Portal, Quiz App, GitHub Data Analysis, MESA. X-ray on karke andar dekho.', hint:'Live links placeholder hain — jald aayenge',
  zones:['workshop','studio'], pos:[-6,5.15,-7.7], look:[-6,4.55,-13.5], fov:58, sky:0x120e30, sun:.04, exp:1.04, action:'xray'},
 {id:'studio', label:'Studio · Services', ch:'10', ttl:'Studio', sub:'Tumhare liye kya bana sakta hoon',
  cap:'APIs, web apps, small-business automation, AI/RAG — chaar blueprints.', hint:'',
  zones:['studio','terrace'], pos:[5.5,5.5,-7.3], look:[5.5,4.45,-10.3], fov:54, sky:0x100c2c, sun:.03, exp:1.03},
 {id:'terrace', label:'Terrace · Raat', ch:'11', ttl:'Terrace', sub:'Ab baat karte hain',
  cap:'Taare, sheher ki roshni, postbox. Kagaz ka jahaz tumhara message hai.', hint:'',
  zones:['terrace','exterior'], pos:[5.5,5.2,6.4], look:[5.5,4.8,-1], fov:58, sky:0x0d0a28, sun:.02, exp:1.0, contact:true},
 {id:'ending', label:'Poora ghar', ch:'12', ttl:'', sub:'',
  cap:'', hint:'',
  zones:Object.keys(ZONES), pos:[0,13,38], look:[-3,2.5,-2], fov:55, sky:0x0b0924, sun:.05, exp:1.06, ending:true},
];
const N=BEATS.length;
$('#roomLinks').innerHTML = BEATS.filter(b=>b.ttl).map((b,i)=>
  `<a class="room" href="#" data-beat="${BEATS.indexOf(b)}">${b.ttl}<small>${b.sub}</small></a>`).join('');

/* ---------- in-world text labels ---------- */
function textPlane(text, sub, w=3.4, color='#f5ead6', accent='#F59E2E'){
  const c=document.createElement('canvas'); c.width=1024; c.height=sub?300:200;
  const x=c.getContext('2d'); x.textAlign='center';
  x.fillStyle=color; x.font='600 92px Georgia,serif';
  x.shadowColor='rgba(0,0,0,.55)'; x.shadowBlur=18;
  x.fillText(text,512,sub?118:128);
  if(sub){ x.fillStyle=accent; x.font='52px Georgia,serif'; x.fillText(sub,512,216); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*(sub?300:200)/1024),
    new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
  return m;
}
const LABELS=[];
function addLabel(text,sub,pos,rotY=0,w=3.4,beats=null){
  const p=textPlane(text,sub,w); p.position.set(...pos); p.rotation.y=rotY; p.userData.beats=beats; scene.add(p); LABELS.push(p); return p;
}
addLabel('ANISH WANARE','Full Stack Developer · Ahmedabad',[0,3.1,5.6],0,4.6,[0,1,2,3]);
addLabel('2020','Mechanical',[-17.2,1.1,3.4],Math.PI/2,1.7,[8]);
addLabel('2025','Software',[-17.2,4.6,-1.5],Math.PI/2,1.7,[8]);
['Bidsxpert','Job Portal','Quiz App','GitHub Data','MESA'].forEach((t,i)=>{
  addLabel(t,['Socket.io live bidding','Supabase + Clerk','Redux + timer','OAuth + Docker','Web Dev Head'][i],
    [-10.4+i*2.2,6.0,-12.2],0,1.7,[10]);
});
['Backend APIs','Web Apps','Automation','AI / RAG'].forEach((t,i)=>{
  addLabel(t,'',[3.4+i*1.45,5.9,-9.2],0,1.35,[11]);
});
addLabel('anishwanare@gmail.com','',[5.5,5.75,-.4],0,2.55,[12,13]);

['REQUEST','NESTJS','DATABASE','RESPONSE'].forEach((t,i)=>{
  addLabel(t,'',[-11.6+i*.9,2.62,-11.35],0,1.05,[7]);
});

/* ---------- ek taar: pole -> bagicha -> aangan -> study ---------- */
const wirePts=[[-5.5,6.4,20],[-4.6,5.4,14],[-3.4,4.6,8],[-4.8,4.2,3],[-8.2,3.9,1.8],[-10.4,3.6,-3],[-10.5,3.1,-7.6],[-10.5,2.6,-11.2]];
const wireCurve=new THREE.CatmullRomCurve3(wirePts.map(p=>new THREE.Vector3(...p)));
const wireMat=new THREE.MeshBasicMaterial({color:0x14101e});
const wire=new THREE.Mesh(new THREE.TubeGeometry(wireCurve,90,.013,5),wireMat); scene.add(wire);
const pulse=new THREE.Mesh(new THREE.SphereGeometry(.11,12,10),
  new THREE.MeshBasicMaterial({color:0x2DD4BF,transparent:true,opacity:0}));
scene.add(pulse);
const pulseGlow=new THREE.PointLight(0x2DD4BF,0,7,1.6); scene.add(pulseGlow);

/* request packet */
const packet=new THREE.Mesh(new THREE.SphereGeometry(.13,14,12),
  new THREE.MeshBasicMaterial({color:0xffb84d,transparent:true,opacity:0}));
scene.add(packet);
const packetLight=new THREE.PointLight(0xffb84d,0,6,1.6); scene.add(packetLight);

/* fireflies */
let flies;
{
  const n=90,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*22;pos[i*3+1]=Math.random()*3+.4;pos[i*3+2]=Math.random()*26-8;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  flies=new THREE.Points(g,new THREE.PointsMaterial({color:0xffd98a,size:.09,transparent:true,opacity:.0}));
  scene.add(flies);
}

/* ---------- cat ---------- */
let cat=null, catParts={};
function setupCat(o){ cat=o; o.scale.setScalar(.82);
  ['body','head','tail','legFL','legFR','legBL','legBR','earL','earR'].forEach(n=>catParts[n]=node(n));
}
const CAT_PATH=[ /* beatIndex -> [x,y,z,rotY] */
 [0,[1.2,0,12.5,Math.PI]], [1,[.8,0,9,Math.PI]], [2,[.4,0,6.4,Math.PI]],
 [3,[1.5,0,3.4,Math.PI+.5]], [5,[-9.2,0,1.2,Math.PI]], [6,[-11.9,0,-5.4,Math.PI]],
 [7,[-12.1,.75,-7.6,Math.PI]], [8,[-17.6,1.5,1.2,-Math.PI/2]], [10,[-8.6,3.4,-10.6,Math.PI]],
 [12,[4.4,3.4,1.8,Math.PI]], [13,[2,0,12,Math.PI]],
];
function catAt(p){ /* p = beat float */
  let a=CAT_PATH[0], b=CAT_PATH[CAT_PATH.length-1];
  for(let i=0;i<CAT_PATH.length-1;i++) if(p>=CAT_PATH[i][0]&&p<=CAT_PATH[i+1][0]){a=CAT_PATH[i];b=CAT_PATH[i+1];break;}
  const t=a[0]===b[0]?0:(p-a[0])/(b[0]-a[0]), e=t*t*(3-2*t);
  return a[1].map((v,i)=>v+(b[1][i]-v)*e);
}

/* ---------- scroll / beats ---------- */
const beatParam=new URLSearchParams(location.search).get('beat');
let progress=beatParam!==null? (+beatParam)/13 : 0, smooth=progress, dragX=0, dragTX=0;
addEventListener('scroll',()=>{
  const max=document.documentElement.scrollHeight-innerHeight;
  progress=max>0?scrollY/max:0;
},{passive:true});
let dragging=false,lastX=0;
addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;});
addEventListener('pointermove',e=>{ if(dragging){ dragTX=THREE.MathUtils.clamp(dragTX+(e.clientX-lastX)*.0016,-.45,.45); lastX=e.clientX; }});
addEventListener('pointerup',()=>{dragging=false; dragTX=0;});

function beatFloat(p){ return p*(N-1); }
function dwell(t){ /* hold at ends, ease middle */
  if(t<.22) return 0; if(t>.78) return 1;
  const u=(t-.22)/.56; return u*u*(3-2*u);
}
const V=(a)=>new THREE.Vector3(...a);
let curBeat=-1, chapterT=0;
function setBeatUI(i){
  const b=BEATS[i];
  $('#roomLabel').textContent=b.label;
  const cap=$('#caption .line'), hint=$('#caption .hint');
  cap.textContent=b.cap; cap.style.display=b.cap?'inline-block':'none';
  hint.textContent=b.hint||'';
  $('#reqBtn').classList.toggle('show', b.action==='req');
  $('#xrayBtn').classList.toggle('show', b.action==='xray');
  if(b.action!=='req') $('#reqPanel').classList.remove('show');
  $('#contactBar').classList.toggle('show', !!b.contact || !!b.ending);
  $('#finalLine').style.opacity=b.ending?1:0;
  $('#caption').style.display=b.ending?'none':'block';
  if(b.ttl && !reduced){
    const ch=$('#chapter');
    ch.querySelector('.no').textContent='— '+b.ch+' —';
    ch.querySelector('.ttl').textContent=b.ttl;
    ch.querySelector('.sub').textContent=b.sub;
    chapterT=1;
  }
  /* lazy load current + next zones */
  b.zones.forEach(loadZone);
  if(BEATS[i+1]) BEATS[i+1].zones.forEach(loadZone);
  /* visibility: current+next beat zones (+cat, +all at ending) */
  const vis=new Set([...b.zones,'cat']);
  if(BEATS[i+1]) BEATS[i+1].zones.forEach(z=>vis.add(z));
  if(b.ending) ['exterior','aangan','baithak','terrace'].forEach(z=>vis.add(z));
  Object.entries(zoneObj).forEach(([name,o])=>o.visible=vis.has(name));
  LABELS.forEach(l=>l.visible=!l.userData.beats||l.userData.beats.includes(i));
}

/* menu / list / skip */
const openEl=id=>{$('#'+id).classList.add('open');};
const closeEl=id=>{$('#'+id).classList.remove('open');};
$('#menuBtn').onclick=()=>openEl('menu');
$('#listBtn').onclick=()=>openEl('listView');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeEl(b.dataset.close));
function goBeat(i){
  const max=document.documentElement.scrollHeight-innerHeight;
  scrollTo({top:max*i/(N-1),behavior:reduced?'auto':'smooth'});
}
$('#skipBtn').onclick=()=>goBeat(N-2);
$('#roomLinks').addEventListener('click',e=>{
  const a=e.target.closest('[data-beat]'); if(!a)return;
  e.preventDefault(); closeEl('menu'); goBeat(+a.dataset.beat);
});

/* ---------- signature: switch + glass + request ---------- */
let switchOn=false, blackout=0;
function fireSwitch(){
  if(switchOn) return; switchOn=true; blackout=1;
  setTimeout(()=>{ /* wire lights, pulse pole->study */
    wireMat.color.set(0x1d7a6e);
    animatePulse(0,1,2600);
  }, reduced?0:340);
}
let pulseAnim=null;
function animatePulse(from,to,dur){ pulseAnim={from,to,t0:performance.now(),dur}; }
let reqRunning=false;
$('#reqBtn').onclick=()=>{
  if(reqRunning) return; reqRunning=true;
  const btn=$('#reqBtn'), panel=$('#reqPanel');
  btn.disabled=true; panel.classList.add('show');
  if(!switchOn){ fireSwitch(); panel.textContent='Billi switch daba rahi hai…'; }
  const stages=[
    ['→ POST /orders  { item:"chai", qty:1 }',0],
    ['→ NestJS controller → service → validation ✓',900],
    ['→ Database (PostgreSQL) INSERT … ✓',1800],
    ['← 200 OK · 45 ms\n{ "orderId": 1042, "status": "confirmed" }\n(Demo animation — asli backend aise kaam karta hai)',2700],
  ];
  const path=[[-10.5,1.5,-8.6],[-11.6,2.0,-10.2],[-10.5,2.5,-10.6],[-9.4,2.0,-10.2],[-10.5,1.5,-8.6]];
  const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
  const t0=performance.now(), dur=reduced?600:3600;
  packet.material.opacity=1; packetLight.intensity=9;
  (function step(){
    const t=(performance.now()-t0)/dur;
    stages.forEach(([txt,at])=>{ if(t*dur>=at) panel.textContent=txt; });
    if(t>=1){ packet.material.opacity=0; packetLight.intensity=0;
      btn.disabled=false; btn.textContent='Ek aur request bhejo →'; reqRunning=false; return; }
    const e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    packet.position.copy(curve.getPoint(e));
    packetLight.position.copy(packet.position);
    requestAnimationFrame(step);
  })();
};

/* ---------- x-ray ---------- */
let xrayOn=false, xrayDemoDone=false;
function setXray(on){
  xrayOn=on;
  $('#xrayBtn').textContent=on?'X-RAY OFF':'X-RAY ON';
  Object.keys(nodes).filter(n=>n.startsWith('XRAY_')).forEach(n=>{
    nodes[n].forEach(o=>o.visible=on);
  });
}
$('#xrayBtn').onclick=()=>setXray(!xrayOn);

/* ---------- resize / fps watchdog ---------- */
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
let frames=0,fpsT=performance.now(),degraded=0;
function watchdog(now){
  frames++;
  if(now-fpsT>2500){
    const fps=frames*1000/(now-fpsT); frames=0; fpsT=now;
    if(fps<34 && degraded<2){
      degraded++;
      pixelRatio=Math.max(.75,pixelRatio-.3);
      renderer.setPixelRatio(pixelRatio);
      if(degraded===2){ flies.visible=false; }
    }
  }
}

/* ---------- main loop ---------- */
const clock=new THREE.Clock();
const skyA=new THREE.Color(), skyB=new THREE.Color();
let menuOpen=false;
function animate(){
  requestAnimationFrame(animate);
  const now=performance.now(), t=clock.getElapsedTime();
  menuOpen=$('#menu').classList.contains('open')||$('#listView').classList.contains('open');
  if(menuOpen) return;
  watchdog(now);
  smooth += (progress-smooth)*(reduced?1:.065);
  dragX += (dragTX-dragX)*.06;
  const bf=beatFloat(smooth), i=Math.min(N-2,Math.floor(bf)), lt=bf-i;
  const e=reduced?(lt<.5?0:1):dwell(lt);
  const A=BEATS[i], B=BEATS[i+1];
  const pos=V(A.pos).lerp(V(B.pos),e), look=V(A.look).lerp(V(B.look),e);
  /* gentle handheld sway + drag peek */
  if(!reduced){ pos.x+=Math.sin(t*.5)*.05; pos.y+=Math.sin(t*.37)*.035; }
  const dir=look.clone().sub(pos);
  const ang=dragX; const cos=Math.cos(ang),sin=Math.sin(ang);
  const dx=dir.x*cos-dir.z*sin, dz=dir.x*sin+dir.z*cos;
  camera.position.copy(pos);
  camera.lookAt(pos.x+dx,pos.y+dir.y,pos.z+dz);
  camera.fov=A.fov+(B.fov-A.fov)*e; camera.updateProjectionMatrix();
  /* time journey */
  skyA.set(A.sky); skyB.set(B.sky);
  scene.background.copy(skyA.lerp(skyB,e));
  scene.fog.color.copy(scene.background);
  sun.intensity=A.sun+(B.sun-A.sun)*e;
  renderer.toneMappingExposure=(A.exp+(B.exp-A.exp)*e)*(1-blackout*.92);
  if(blackout>0) blackout=Math.max(0,blackout-.028);
  window.__stars.material.opacity=THREE.MathUtils.clamp((bf-8)/4,0,.9);
  flies.material.opacity=THREE.MathUtils.clamp(1-Math.abs(bf-2)/3,0,1)*.8;
  fill.position.copy(pos).add(new THREE.Vector3(0,1.4,-2));
  fill.intensity=5+bf*.4;

  const beatIdx=Math.round(bf);
  if(beatIdx!==curBeat){ curBeat=beatIdx; setBeatUI(beatIdx);
    if(beatIdx>=7) fireSwitch();
    if(beatIdx===10 && !xrayDemoDone){ xrayDemoDone=true;
      setTimeout(()=>{setXray(true); setTimeout(()=>setXray(false),2600);},700); }
    if(BEATS[beatIdx].ending) animatePulse(0,1,3200);
  }
  if(chapterT>0){ chapterT=Math.max(0,chapterT-.012);
    $('#chapter').style.opacity=Math.sin(Math.min(1,chapterT)*Math.PI)*.96; }

  /* glass wall + wiring glow */
  const glass=node('GLASS_wall');
  if(glass){ const mats=Array.isArray(glass.material)?glass.material:[glass.material];
    mats.forEach(m=>{ m.transparent=true; m.opacity=switchOn?.14:.5; }); }
  ['WIRE_node_request','WIRE_node_nestjs','WIRE_node_database','WIRE_node_response','WIRE_tubes']
    .forEach(n=>{ const o=node(n); if(o) o.visible=switchOn; });

  /* wire pulse */
  if(pulseAnim){
    const u=(now-pulseAnim.t0)/pulseAnim.dur;
    if(u>=1){ pulseAnim=null; pulse.material.opacity=0; pulseGlow.intensity=0; }
    else{ const p=pulseAnim.from+(pulseAnim.to-pulseAnim.from)*u;
      pulse.position.copy(wireCurve.getPoint(Math.min(.999,Math.max(0,p))));
      pulse.material.opacity=.95; pulseGlow.position.copy(pulse.position); pulseGlow.intensity=8; }
  }

  /* cat */
  if(cat){
    const c=catAt(bf);
    const moving=Math.abs(progress-smooth)>.0004;
    cat.position.set(c[0],c[1]+(moving&&!reduced?Math.abs(Math.sin(t*9))*.035:0),c[2]);
    cat.rotation.y=c[3];
    if(catParts.tail&&!reduced) catParts.tail.rotation.z=Math.sin(t*2.2)*.35;
    if(catParts.head&&!reduced) catParts.head.rotation.y=Math.sin(t*.7)*.18;
    if(catParts.legFL&&moving&&!reduced){
      const s=Math.sin(t*9)*.5;
      ['legFL','legBR'].forEach(n=>{if(catParts[n])catParts[n].rotation.x=s;});
      ['legFR','legBL'].forEach(n=>{if(catParts[n])catParts[n].rotation.x=-s;});
    }
    if(catParts.legFR) catParts.legFR.rotation.x =
      (beatIdx===6||beatIdx===7)? -1.15+Math.sin(t*3)*.12 : catParts.legFR.rotation.x;
  }

  /* alive details */
  const fan=node('ANIM_fan'); if(fan&&!reduced) fan.rotation.y+=.14;
  const swing=node('ANIM_swing'); if(swing&&!reduced) swing.rotation.x=Math.sin(t*1.1)*.09;
  const gate=node('ANIM_gate'); if(gate) gate.rotation.y=-THREE.MathUtils.clamp((bf-.6),0,1)*1.9;
  const door=node('ANIM_door'); if(door) door.rotation.y=-THREE.MathUtils.clamp((bf-1.7),0,1)*1.7;
  const steam=node('ANIM_steam'); if(steam&&!reduced){ steam.position.y=Math.sin(t*1.4)*.05; steam.rotation.y=t*.25; }
  ['ANIM_gear1','ANIM_gear2','ANIM_gear3'].forEach((n,k)=>{
    const g=node(n); if(g&&!reduced) g.rotation.z+=.012*(k%2?-1.4:1); });
  const gavel=node('ANIM_gavel'); if(gavel&&!reduced) gavel.rotation.x=Math.max(0,Math.sin(t*2.4))*.7-.2;
  const jc=node('ANIM_jobcard'); if(jc&&!reduced) jc.position.x+=Math.sin(t*1.3)*.0016;
  const qt=node('ANIM_quiztimer'); if(qt&&!reduced) qt.rotation.z-= .02;
  const plane=node('ANIM_plane');
  if(plane){ const u=THREE.MathUtils.clamp((bf-11.6)/1.2,0,1);
    plane.position.x+=0; plane.rotation.z=Math.sin(t*1.6)*.16;
    plane.visible=bf>11.2; }
  /* blueprint rise in studio */
  ['ANIM_bp_api','ANIM_bp_web','ANIM_bp_auto','ANIM_bp_rag'].forEach((n,k)=>{
    const o=node(n); if(!o)return;
    const u=THREE.MathUtils.clamp((bf-10.6-k*.22)*2.2,0,1);
    o.visible=u>0; o.scale.setScalar(.25+.75*u);
  });
  /* lights ahead of visitor: emissive groups brighten near their beat */
  renderer.render(scene,camera); window.__zones=zoneObj; window.__nodes=nodes; window.__info={calls:renderer.info.render.calls,tris:renderer.info.render.triangles};
}

/* boot: first zones, then reveal */
(async()=>{
  setProgress();
  await Promise.all([loadZone('exterior'),loadZone('baithak'),loadZone('cat')]);
  if(beatParam!==null) await Promise.all(Object.keys(ZONES).map(loadZone));
  setBeatUI(Math.round(beatFloat(progress)));
  $('#loader').classList.add('done');
  animate();
  /* background-load the rest */
  ['aangan','study','seedhi','workshop','studio','terrace'].forEach(loadZone);
  setXray(false);
})();
