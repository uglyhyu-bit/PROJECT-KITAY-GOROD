import * as THREE from "three";
import { initTTS, sayTTS, stopTTS } from "./tts.js";
import { buildCity } from "./city.js";

const $ = id => document.getElementById(id);
const root = $("game"), start = $("start"), play = $("play");
const joy = $("joy"), stick = $("stick"), near = $("near");
const talk = $("talk"), line = $("line"), choices = $("choices");
const controls = $("controls");

// Кнопка запуска подключается до создания тяжёлой 3D-сцены.
// Если инициализация WebGL завершится ошибкой, кнопка не останется немой.
let bootReady = false;
play.addEventListener("click", () => {
  if (!bootReady) {
    const hint = $("hint");
    if (hint) hint.textContent = "Игра ещё загружается. Подожди пару секунд.";
    return;
  }
  started = true;
  start.style.display = "none";
  const hint = $("hint");
  if (hint) hint.textContent = "Загружаю естественные русские голоса…";
  initTTS(message => { if (hint) hint.textContent = message; })
    .catch(error => {
      if (hint) hint.textContent = "Озвучка не загрузилась; диалоги доступны текстом.";
      console.warn("TTS init error", error);
    });
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aa9b5);
scene.fog = new THREE.Fog(0x9aa9b5, 38, 125);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 180);
camera.position.set(0, 1.68, 9);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce9f7, 0x45513c, 1.8));
const sun = new THREE.DirectionalLight(0xffe4c2, 2.4);
sun.position.set(-22, 32, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(1536,1536);
sun.shadow.camera.left = -38; sun.shadow.camera.right = 38;
sun.shadow.camera.top = 38; sun.shadow.camera.bottom = -38;
scene.add(sun);

const mats = {};

const surfaceMaps = new Map();
function surfaceTexture(kind) {
  if(surfaceMaps.has(kind)) return surfaceMaps.get(kind);
  const canvas=document.createElement("canvas"); canvas.width=256; canvas.height=256;
  const ctx=canvas.getContext("2d");
  const base={plaster:"#b8b2a7",brick:"#9b7966",concrete:"#aaa69e",paving:"#bcb6aa",asphalt:"#45494b",grass:"#61734f",wood:"#76543b",metal:"#747b80",roof:"#555b60",tile:"#9b9183"}[kind]||"#aaa69e";
  ctx.fillStyle=base; ctx.fillRect(0,0,256,256);
  let seed=kind.split("").reduce((a,ch)=>a+ch.charCodeAt(0),17);
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  if(kind==="brick"){
    for(let y=0;y<256;y+=24){ctx.strokeStyle="#59483e";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();const offset=(Math.floor(y/24)%2)*32;for(let x=offset;x<256;x+=64){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+24);ctx.stroke();}}
  } else if(kind==="paving"||kind==="tile"){
    const step=kind==="tile"?32:64;
    for(let y=0;y<256;y+=step)for(let x=0;x<256;x+=step){const n=(rand()-.5)*18;ctx.fillStyle=`rgba(255,255,255,${.04+n/500})`;ctx.fillRect(x+2,y+2,step-4,step-4);ctx.strokeStyle="rgba(65,62,56,.32)";ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,step-2,step-2);}
  } else if(kind==="wood"){
    for(let y=0;y<256;y+=32){ctx.fillStyle="rgba(35,20,12,.15)";ctx.fillRect(0,y,256,2);for(let x=0;x<256;x+=48){ctx.beginPath();ctx.ellipse(x+rand()*30,y+rand()*25,10,2,0,0,Math.PI*2);ctx.strokeStyle="rgba(35,20,12,.25)";ctx.stroke();}}
  } else if(kind==="grass"){
    for(let i=0;i<900;i++){ctx.strokeStyle=rand()>.5?"rgba(28,55,26,.28)":"rgba(205,205,130,.18)";ctx.lineWidth=1;const x=rand()*256,y=rand()*256;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*5,y-2-rand()*8);ctx.stroke();}
  } else if(kind==="asphalt"){
    for(let i=0;i<1700;i++){const v=rand()>.5?255:0;ctx.fillStyle=`rgba(${v},${v},${v},.10)`;const x=rand()*256,y=rand()*256;ctx.fillRect(x,y,1+rand()*2,1+rand()*2);}
  } else {
    for(let i=0;i<1200;i++){const v=rand()>.5?255:0;ctx.fillStyle=`rgba(${v},${v},${v},.07)`;ctx.fillRect(rand()*256,rand()*256,1+rand()*2,1+rand()*2);}
  }
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace; texture.wrapS=texture.wrapT=THREE.RepeatWrapping; texture.generateMipmaps=true; texture.minFilter=THREE.LinearMipmapLinearFilter; texture.magFilter=THREE.LinearFilter;
  surfaceMaps.set(kind,texture); return texture;
}

function mat(color, roughness=.88, surface=null) {
  const key = color + ":" + roughness + ":" + (surface||"");
  return mats[key] ||= new THREE.MeshStandardMaterial({color, roughness, map:surface?surfaceTexture(surface):null, bumpMap:surface?surfaceTexture(surface):null, bumpScale:surface ? 0.035 : 0});
}
function block(x,y,z,w,h,d,color, opts={}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(color, opts.roughness ?? .88, opts.surface));
  m.position.set(x,y,z);
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
function sphere(parent,x,y,z,sx,sy,sz,color,segments=12) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1,segments,Math.max(8,segments-2)),mat(color));
  m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; parent.add(m); return m;
}
function cylinder(parent,x,y,z,rt,rb,h,color,segments=10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat(color));
  m.position.set(x,y,z); m.castShadow=true; parent.add(m); return m;
}

// Парк: газон, плитка и бордюры
block(0,-.34,0,82,.55,82,0xffffff,{surface:"grass"});
block(0,-.015,0,5.5,.1,48,0xffffff,{surface:"paving"});
block(0,-.01,0,36,.1,4.2,0xffffff,{surface:"paving"});
for(let z=-22;z<=22;z+=2.2){
  block(0,.045,z,5.35,.025,.035,0x8e8a82,{shadow:false});
}
for(const x of [-2.85,2.85]) block(x,.04,0,.13,.14,48,0x777a78);
for(const z of [-2.2,2.2]) block(0,.04,z,36,.14,.13,0x777a78);

// Фасады вокруг сквера с цоколем, окнами и карнизами
const buildingColors=[0xaaa49a,0x8d8982,0xb4aa9c,0x777d80,0xa59a8b];
for(let i=0;i<8;i++){
  const side=i%2===0?-1:1, x=side*22, z=-28+Math.floor(i/2)*18;
  const h=12+(i%3)*2.5, color=buildingColors[i%buildingColors.length];
  block(x,h/2-.2,z,9,h,11,color,{surface:"plaster"});
  block(x,h-.25,z,9.3,.35,11.3,0xffffff,{surface:"roof"});
  block(x,.65,z,9.1,1.3,11.1,0x686b6a);
  for(let floor=1;floor<h-1;floor+=2.7){
    for(let col=-2;col<=2;col++){
      const wx=x+col*1.55, wz=z+5.53;
      block(wx,floor+1,wz,.92,1.35,.09,0x343b40,{shadow:false});
      block(wx,floor+1,wz+.06,.72,1.12,.035,0x8ca4b3,{shadow:false});
      block(wx,floor+1,wz+.085,.045,1.12,.025,0x4c555b,{shadow:false});
      block(wx,floor+.29,wz+.09,.72,.045,.025,0x4c555b,{shadow:false});
    }
  }
  block(x,h-.8,z+5.6,9.3,.16,.28,0xe0d5c4);
}

// Деревья с ветвями, кронами и кустами
const treeGroups=[];
function tree(x,z,s=1){
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  cylinder(g,0,1.25*s,0,.19*s,.25*s,2.5*s,0x594431,8);
  for(let i=0;i<3;i++){
    const branch=cylinder(g,(i-1)*.28*s,2.25*s,.02,.075*s,.11*s,1.15*s,0x594431,7);
    branch.rotation.z=(i-1)*-.45;
  }
  sphere(g,0,3.15*s,0,1.45*s,1.55*s,1.35*s,0x365b3c,12);
  sphere(g,-.7*s,3*s,.25*s,.85*s,1*s,.9*s,0x426b43,10);
  sphere(g,.72*s,3.25*s,-.12*s,.9*s,1*s,.9*s,0x31543a,10);
  treeGroups.push(g);
}
for(let i=0;i<26;i++){
  const side=i%2===0?-1:1;
  tree(side*(5.8+(i%3)*2.1),-22+Math.floor(i/2)*3.5,.82+(i%4)*.08);
}
for(let i=0;i<18;i++){
  const x=-13+(i%9)*3.2, z=(i<9?-14:15);
  sphere(scene,x,.55,z,.85,.58,.7,i%2?0x456b42:0x527748,10);
}

// Скамейки с металлическими опорами
function bench(x,z,rot=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot; scene.add(g);
  block(0,.62,0,2.15,.16,.62,0xffffff,{surface:"wood"});
  block(0,1.08,.25,2.15,.82,.13,0xffffff,{surface:"wood"});
  for(const dx of [-.78,.78]){
    block(dx,.32,0,.12,.64,.12,0x343a3e);
    block(dx,.72,.25,.12,.9,.12,0x343a3e);
  }
}
bench(-6,-2,.15); bench(-6,12,.1); bench(7,-13,Math.PI);

// Фонари с плафонами
const lamps=[];
function lamp(x,z){
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  cylinder(g,0,2,0,.055,.085,4,0x343a40,8);
  block(0,4.05,0,.55,.18,.55,0x30363b);
  sphere(g,0,3.91,0,.22,.15,.22,0xffe2a1,10);
  const light=new THREE.PointLight(0xffdca0,.25,8); light.position.set(0,3.8,0); g.add(light);
  lamps.push(g);
}
lamp(-3.5,-8); lamp(3.5,8); lamp(-3.5,18); lamp(3.5,-18);

// Мусорная урна, клумбы и небольшие детали
function bin(x,z){
  cylinder(scene,x,.55,z,.34,.29,1.05,0x42494d,12);
  cylinder(scene,x,1.1,z,.36,.36,.1,0x252b30,12);
}
bin(3.8,-3); bin(-3.8,14);
for(const [x,z] of [[-8,5],[8,-7],[-9,-12],[9,15]]){
  cylinder(scene,x,.22,z,.75,.75,.42,0x777b72,12);
  for(let k=0;k<5;k++) sphere(scene,x+Math.cos(k*1.25)*.35,.55,z+Math.sin(k*1.25)*.35,.35,.42,.35,0x426b43,9);
}

// Расширение города: улицы, фасады, двор, кофейня и точки взаимодействия.
const cityTargets = buildCity(scene, THREE);

// Настя: отдельные детали тела, волосы, лицо, одежда и обувь
const nastya=new THREE.Group(); nastya.position.set(0,0,-3.8); scene.add(nastya);
const body=new THREE.Group(); nastya.add(body);
cylinder(body,0,.93,0,.3,.34,.95,0x252a35,12);
sphere(body,0,1.62,0,.235,.27,.22,0xf0c7a8,14);
sphere(body,0,1.78,-.025,.25,.19,.24,0x382820,12);
sphere(body,-.19,1.62,.02,.09,.24,.18,0x382820,10);
sphere(body,.19,1.62,.02,.09,.24,.18,0x382820,10);
sphere(body,0,1.64,.205,.15,.055,.025,0xe9b7a0,10);
for(const x of [-.085,.085]) sphere(body,x,1.68,.207,.025,.025,.018,0x292526,8);
for(const x of [-.36,.36]){
  const arm=cylinder(body,x,.95,0,.095,.11,.72,0x252a35,9);
  arm.rotation.z=x*.35;
  cylinder(body,x,.52,0,.075,.075,.13,0xf0c7a8,8);
}
for(const x of [-.14,.14]){
  cylinder(body,x,.22,0,.105,.12,.42,0x242631,9);
  sphere(body,x,.055,.07,.13,.07,.22,0x17191e,9);
}
const bag=sphere(body,.34,.77,.13,.19,.2,.1,0x5b4140,10);
bag.rotation.z=-.2;
const hair=sphere(body,0,1.79,-.08,.25,.24,.25,0x30231f,12);
hair.rotation.x=.15;

function addFaceDetails(group, eyeColor=0x332a28){
  const eyes=[];
  for(const x of [-.085,.085]){
    const white=sphere(group,x,1.68,.215,.035,.027,.018,0xf5eee8,8);
    const iris=sphere(group,x,1.68,.232,.014,.019,.009,eyeColor,8);
    eyes.push(white,iris);
    const brow=new THREE.Mesh(new THREE.BoxGeometry(.07,.012,.018),mat(0x392b27));
    brow.position.set(x,1.735,.218); brow.rotation.z=x*.7; group.add(brow);
  }
  sphere(group,0,1.595,.222,.045,.009,.009,0x9b5555,8);
  for(const eye of eyes) eye.userData.baseScaleY=eye.scale.y;
  group.userData.eyeMeshes=eyes;
}
function localDetail(group,x,y,z,w,h,d,color){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));
  mesh.position.set(x,y,z); mesh.castShadow=true; group.add(mesh); return mesh;
}
addFaceDetails(body,0x4a342c);
localDetail(body,0,.98,.18,.16,.07,.035,0x394252);
localDetail(body,0,.83,.19,.018,.25,.025,0x9aa8b8);


// Два дополнительных персонажа. Это самостоятельные NPC с отдельными точками встречи.
function makeNpc(name,x,z,shirt,hairColor,pants,style="long"){
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  const torso=cylinder(g,0,.98,0,.31,.34,.92,shirt,12);
  sphere(g,0,1.66,0,.235,.27,.22,0xf0c7a8,14);
  sphere(g,0,1.82,-.035,.255,.22,.25,hairColor,12);
  if(style==="long"){
    sphere(g,-.19,1.61,.015,.085,.29,.17,hairColor,10);
    sphere(g,.19,1.61,.015,.085,.29,.17,hairColor,10);
  } else {
    sphere(g,0,1.93,-.02,.23,.09,.22,hairColor,10);
  }
  sphere(g,0,1.67,.205,.15,.05,.025,0xe9b7a0,10);
  for(const ex of [-.085,.085]) sphere(g,ex,1.7,.208,.024,.024,.018,0x292526,8);
  g.userData.animationParts={arms:[],legs:[]};
  for(const side of [-1,1]){
    const arm=cylinder(g,side*.36,.98,0,.09,.105,.7,shirt,9);
    arm.rotation.z=side*.28;
    g.userData.animationParts.arms.push({mesh:arm,base:arm.rotation.z,side});
    const leg=cylinder(g,side*.14,.22,0,.105,.12,.42,pants,9);
    g.userData.animationParts.legs.push({mesh:leg,base:leg.rotation.z,side});
    sphere(g,side*.14,.055,.07,.13,.07,.22,0x17191e,9);
  }
  const badge=sphere(g,.32,.78,.12,.14,.16,.09,0x4b5360,9);
  return {name,group:g,body:g,dialogue:null};
}
const lera=makeNpc("ЛЕРА",4.2,1.8,0x8c536e,0x4a2b24,0x252b39,"long");
const danya=makeNpc("ДАНЯ",-4.2,1.8,0x344e68,0x3a3028,0x34363a,"short");

function detailNpcLooks(){
  // Лера: более заметная причёска, серьги, слой одежды и детали куртки.
  addFaceDetails(lera.group,0x4b302b);
  const skirt=new THREE.Mesh(new THREE.CylinderGeometry(.28,.39,.42,12),mat(0x65415f));
  skirt.position.set(0,.55,0); skirt.castShadow=true; lera.group.add(skirt);
  for(const side of [-1,1]){
    sphere(lera.group,side*.245,1.58,.015,.035,.055,.035,0xe5b86d,8);
    sphere(lera.group,side*.23,1.68,.01,.055,.12,.065,0x4a2b24,8);
  }
  localDetail(lera.group,0,1.08,.315,.16,.07,.035,0xc58ba9);
  localDetail(lera.group,0,.88,.315,.018,.29,.025,0xd4a8bd);
  // Даня: худи с карманом, шнурками и более короткой стрижкой.
  addFaceDetails(danya.group,0x302a25);
  localDetail(danya.group,0,.79,.315,.38,.22,.035,0x263e55);
  for(const side of [-1,1]){
    const cord=sphere(danya.group,side*.055,1.15,.326,.012,.11,.012,0xc6d0dc,7);
    cord.rotation.z=side*.12;
  }
  localDetail(danya.group,0,1.23,.31,.23,.08,.04,0x526b84);
  // Небольшие различия обуви и деталей силуэта.
  for(const side of [-1,1]){
    sphere(lera.group,side*.14,.06,.12,.14,.065,.24,0xeee7e8,8);
    sphere(danya.group,side*.14,.06,.12,.14,.065,.24,0x242a31,8);
  }
}
detailNpcLooks();


// Диалоговые сцены: игрок сначала произносит выбранную реплику, затем отвечает NPC
const dialogue={
  start:{
    npc:"А-а, ну тогда добро пожаловать в дурдом, ахах. Тут по выходным вообще народу куча. Я Настя, кстати.",
    options:[
      {player:"Приятно познакомиться. Я здесь впервые.",next:"first"},
      {player:"А здесь всегда такая движуха?",next:"crowd"},
      {player:"Кто ещё здесь гуляет?",next:"people"}
    ]
  },
  first:{
    npc:"Взаимно! Тогда осваивайся. Тут легко встретить знакомых даже после одной прогулки.",
    options:[
      {player:"Ты часто сюда приходишь?",next:"often"},
      {player:"Что здесь обычно делают?",next:"crowd"}
    ]
  },
  crowd:{
    npc:"Особенно вечером и по выходным. Кто-то просто гуляет, кто-то сидит с компанией, кто-то слушает музыку.",
    options:[
      {player:"А с кем можно познакомиться?",next:"people"},
      {player:"Пойду пока осмотрюсь.",next:"bye"}
    ]
  },
  people:{
    npc:"Вон там Лера и Даня. Лера общительная, а Даня немного странный, ахах. Могу потом вас познакомить.",
    options:[
      {player:"Давай, познакомишь.",next:"meet"},
      {player:"Расскажи сначала про Даню.",next:"danya"}
    ]
  },
  often:{
    npc:"Когда получается, особенно если погода хорошая. Здесь приятно просто посидеть и посмотреть, кто пришёл.",
    options:[
      {player:"Понимаю. Пойду прогуляюсь.",next:"bye"},
      {player:"А кто здесь обычно бывает?",next:"people"}
    ]
  },
  danya:{
    npc:"Да ничего страшного, просто любит выдавать неожиданные комментарии. Сам потом поймёшь.",
    options:[
      {player:"Ладно, познакомь нас.",next:"meet"},
      {player:"Пока останусь здесь.",next:"bye"}
    ]
  },
  meet:{
    npc:"Давай чуть позже, они сейчас заняты разговором. Можешь пока осмотреть парк.",
    options:[{player:"Хорошо, увидимся.",next:"bye"}]
  },
  bye:{
    npc:"Ладно, не буду тебя задерживать. Увидимся ещё!",
    options:[{player:"Пока, Настя!",next:null}]
  }
};

const leraDialogue={
  start:{npc:"О, привет! Ты новенький? Я Лера. Если ищешь компанию, тут сегодня много знакомых лиц.",options:[
    {player:"Да, только осматриваюсь.",next:"new"},
    {player:"Настя сказала, что ты здесь.",next:"nastya"},
    {player:"Что тут сегодня происходит?",next:"event"}
  ]},
  new:{npc:"Тогда не теряйся. Обычно все собираются ближе к дорожке, но можно просто гулять и знакомиться.",options:[
    {player:"Спасибо, ещё увидимся.",next:"bye"},
    {player:"Кого стоит знать?",next:"people"}
  ]},
  nastya:{npc:"А, Настя! Она классная, конечно. Но Настя грязнулька, ахах! Мы часто тут пересекаемся. Передавай ей привет.",options:[
    {player:"Обязательно.",next:"bye"},
    {player:"Вы давно знакомы?",next:"people"}
  ]},
  event:{npc:"Ничего особенного, просто вечерняя тусовка. Кто-то болтает, кто-то слушает музыку, кто-то знакомится.",options:[
    {player:"Звучит неплохо.",next:"bye"},
    {player:"Кто здесь ещё есть?",next:"people"}
  ]},
  people:{npc:"Вон Даня. Он сначала кажется молчаливым, но если заговорить — разговорится.",options:[
    {player:"Подойду к нему.",next:"bye"},
    {player:"Ладно, спасибо!",next:"bye"}
  ]},
  bye:{npc:"Увидимся!",options:[{player:"Пока!",next:null}]}
};
const danyaDialogue={
  start:{npc:"Здорово. Ты от Насти или сам по себе?",options:[
    {player:"Мы уже познакомились с Настей.",next:"nastya"},
    {player:"Пока сам по себе.",next:"alone"},
    {player:"Что слушаешь?",next:"music"}
  ]},
  nastya:{npc:"Понял. Она тут почти всех знает. Я Даня, если что.",options:[
    {player:"Приятно. Давно здесь бываешь?",next:"often"},
    {player:"Ладно, не отвлекаю.",next:"bye"}
  ]},
  alone:{npc:"Тогда добро пожаловать. Тут можно просто спокойно погулять, никто не заставляет сразу вливатьcя в компанию.",options:[
    {player:"Хорошо сказано.",next:"bye"},
    {player:"А ты часто здесь?",next:"often"}
  ]},
  music:{npc:"Сейчас разное слушаю, по настроению. У меня плейлист постоянно меняется.",options:[
    {player:"Понимаю, у меня так же.",next:"often"},
    {player:"Ладно, хорошего вечера.",next:"bye"}
  ]},
  often:{npc:"Периодически. Здесь удобно встретиться с друзьями и потом решить, куда идти дальше.",options:[
    {player:"Увидимся ещё.",next:"bye"},
    {player:"Спасибо за разговор.",next:"bye"}
  ]},
  bye:{npc:"Давай, хорошего вечера.",options:[{player:"Пока!",next:null}]}
};

function armSafeLegSwing(t,parts,leg){ return leg.base+Math.sin(t*1.6+(leg.side>0?Math.PI:0))*.018; }

function addNameTag(group,label,color){
  const canvas=document.createElement("canvas");
  canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext("2d");
  ctx.clearRect(0,0,512,128);
  ctx.fillStyle="rgba(9,14,22,.86)";
  ctx.strokeStyle="rgba(220,235,255,.72)";
  ctx.lineWidth=4;
  ctx.beginPath(); ctx.roundRect(8,8,496,112,30); ctx.fill(); ctx.stroke();
  ctx.fillStyle=color; ctx.font="700 46px -apple-system,Arial";
  ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(label,256,66);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
  sprite.position.set(0,2.55,0); sprite.scale.set(2.2,.55,1);
  group.add(sprite);
}
const npcList=[
  {name:"НАСТЯ",group:nastya,dialogue,voice:"female"},
  {name:"ЛЕРА",group:lera.group,dialogue:leraDialogue,voice:"female_alt"},
  {name:"ДАНЯ",group:danya.group,dialogue:danyaDialogue,voice:"male"}
];
for(const npc of npcList) addNameTag(npc.group,npc.name,npc.voice==="male"?"#a8c9f4":"#f2b9d5");

let activeNpc=npcList[0];
let activeTarget=null;
let insideLocation=null;
let returnPosition=null;
let started=false, talking=false, speaking=false;
let currentNode="start", yaw=0, pitch=0, moveX=0, moveY=0;
let lookId=null, lastX=0, lastY=0, lastTime=0;
async function say(text,rate=1,profile="female"){
  try {
    await sayTTS(text,profile,rate);
  } catch(error) {
    const hint=$("hint");
    if(hint) hint.textContent="Озвучка пока недоступна — диалог можно читать на экране.";
    console.warn("Russian TTS error",error);
  }
}
function setSpeaker(name){$("speaker").textContent=name;}
function renderOptions(node){
  choices.innerHTML="";
  node.options.forEach(option=>{
    const b=document.createElement("button");
    b.type="button"; b.className="choice"; b.textContent=option.player;
    b.addEventListener("click",()=>choose(option,b),{once:true});
    choices.appendChild(b);
  });
  addEndButton();
}
function lockOptions(disabled){
  choices.querySelectorAll("button").forEach(b=>b.disabled=disabled);
}
async function beginConversation(){
  if(talking || !activeNpc || camera.position.distanceTo(activeNpc.group.position)>3.8) return;
  talking=true; speaking=false; currentNode="start";
  controls.style.display="none"; near.style.display="none";
  talk.style.display="block";
  const first=activeNpc.dialogue.start;
  await showNpc(first.npc);
  renderOptions(first);
}
async function showNpc(text){
  speaking=true; lockOptions(true);
  setSpeaker(activeNpc.name);
  line.textContent=text;
  await say(text,.96,activeNpc.voice || "female");
  speaking=false; lockOptions(false);
}
async function choose(option,button){
  if(!talking || speaking || !button.isConnected) return;
  speaking=true; lockOptions(true);
  setSpeaker("ТЫ");
  line.textContent=option.player;
  await say(option.player,1.02,"male");
  if(!talking) return;
  if(option.next===null){endConversation();return;}
  currentNode=option.next;
  await new Promise(resolve=>setTimeout(resolve,220));
  if(!talking)return;
  const node=activeNpc.dialogue[currentNode];
  await showNpc(node.npc);
  renderOptions(node);
}
function endConversation(){
  stopTTS();
  talking=false; speaking=false;
  talk.style.display="none"; controls.style.display="flex";
  choices.innerHTML="";
}
function addEndButton(){
  const b=document.createElement("button");
  b.type="button"; b.className="choice"; b.textContent="Завершить разговор";
  b.addEventListener("click",endConversation);
  choices.appendChild(b);
}

near.style.pointerEvents="auto";
near.style.cursor="pointer";
near.textContent="НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ";
function enterLocation(target){
  returnPosition=camera.position.clone();
  insideLocation=target.kind;
  if(target.kind==="cafe") camera.position.set(23,1.68,-55.9);
  else if(target.kind==="courtyard") camera.position.set(-23,1.68,-60.2);
  yaw=0; pitch=0;
  const hint=$("hint"); if(hint) hint.textContent=target.kind==="cafe"?"Кофейня · осмотри стойку и интерьер":"Старый двор · осмотрись во дворе";
  near.textContent="ВЫЙТИ НАРУЖУ";
}
function leaveLocation(){
  if(!returnPosition)return;
  camera.position.copy(returnPosition);
  returnPosition=null; insideLocation=null;
  const hint=$("hint"); if(hint) hint.textContent="Ты вернулся на улицу.";
  activeTarget=null;
}
near.addEventListener("click",()=>{
  if(insideLocation){leaveLocation();return;}
  if(activeNpc){beginConversation();return;}
  if(!activeTarget)return;
  const hint=$("hint"); if(hint) hint.textContent=activeTarget.description;
  if(activeTarget.kind==="cafe"||activeTarget.kind==="courtyard"){
    const target=activeTarget; enterLocation(target); return;
  }
  if(activeTarget.kind==="map"){
    if(hint) hint.textContent="Карта района: улицы и здания показаны на мини-карте справа.";
  } else if(activeTarget.kind==="gate"){
    if(hint) hint.textContent="Ты у входа в квартал. Впереди городские улицы и площадь.";
  } else if(hint) hint.textContent=activeTarget.description;
  near.textContent="ОСМОТРЕНО · "+activeTarget.name.toUpperCase();
});

// Джойстик: ограничение по кругу и корректный сброс даже при отмене касания
function updateJoy(e){
  const r=joy.getBoundingClientRect();
  const dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2);
  const len=Math.hypot(dx,dy), scale=len>38?38/len:1;
  const x=dx*scale,y=dy*scale;
  stick.style.transform=`translate(${x}px,${y}px)`;
  moveX=x/38; moveY=y/38;
}
function stopJoy(){moveX=0;moveY=0;stick.style.transform="translate(0,0)";}
joy.addEventListener("pointerdown",e=>{joy.setPointerCapture(e.pointerId);updateJoy(e);});
joy.addEventListener("pointermove",e=>{if(joy.hasPointerCapture(e.pointerId))updateJoy(e);});
joy.addEventListener("pointerup",stopJoy);
joy.addEventListener("pointercancel",stopJoy);

// Поворот камеры — отдельная область, без конфликтов с кнопками диалога
renderer.domElement.addEventListener("pointerdown",e=>{
  if(!started||talking)return;
  lookId=e.pointerId; lastX=e.clientX; lastY=e.clientY;
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener("pointermove",e=>{
  if(e.pointerId!==lookId||!started||talking)return;
  const dx=e.clientX-lastX,dy=e.clientY-lastY;
  yaw-=dx*.0042; pitch=THREE.MathUtils.clamp(pitch-dy*.0032,-1.05,1.05);
  lastX=e.clientX;lastY=e.clientY;
});
function stopLook(e){if(e.pointerId===lookId)lookId=null;}
renderer.domElement.addEventListener("pointerup",stopLook);
renderer.domElement.addEventListener("pointercancel",stopLook);

// Небольшие естественные движения персонажа
const clock=new THREE.Clock();
const mapCanvas=$("mapCanvas"), mapCtx=mapCanvas?.getContext("2d");
function drawMinimap(){
  if(!mapCtx)return;
  const ctx=mapCtx, w=mapCanvas.width, h=mapCanvas.height, scale=w/150;
  ctx.clearRect(0,0,w,h); ctx.fillStyle="#111a27"; ctx.fillRect(0,0,w,h);
  const sx=x=>(x+75)*scale, sy=z=>(z+75)*scale;
  // District roads and sidewalks, mapped from the same world coordinate system.
  ctx.fillStyle="#303b47";
  ctx.fillRect(sx(-59),sy(-52),118*scale,8*scale);
  ctx.fillRect(sx(-59),sy(44),118*scale,8*scale);
  ctx.fillRect(sx(-52),sy(-44),8*scale,88*scale);
  ctx.fillRect(sx(44),sy(-44),8*scale,88*scale);
  ctx.fillStyle="#b8b3a8";
  ctx.fillRect(sx(-56),sy(-43),112*scale,2.1*scale);
  ctx.fillRect(sx(-56),sy(41),112*scale,2.1*scale);
  ctx.fillRect(sx(-43),sy(-42),2.1*scale,84*scale);
  ctx.fillRect(sx(41),sy(-42),2.1*scale,84*scale);
  // Park paths.
  ctx.fillStyle="#657d5d"; ctx.fillRect(sx(-18),sy(-24),36*scale,48*scale);
  ctx.fillStyle="#c1b9aa"; ctx.fillRect(sx(-2.75),sy(-24),5.5*scale,48*scale); ctx.fillRect(sx(-18),sy(-2.1),36*scale,4.2*scale);
  // Building footprints follow the city block coordinates.
  ctx.fillStyle="#777e83";
  for(let i=0;i<8;i++){const side=i%2===0?-1:1,x=side*22,z=-28+Math.floor(i/2)*18;ctx.fillRect(sx(x-4.5),sy(z-5.5),9*scale,11*scale);}
  for(const x of [-34,-12,12,34]){ctx.fillRect(sx(x-9),sy(-73),18*scale,14*scale);ctx.fillRect(sx(x-9),sy(59),18*scale,14*scale);}
  for(const z of [-28,0,28]){ctx.fillRect(sx(-73),sy(z-9),14*scale,18*scale);ctx.fillRect(sx(59),sy(z-9),14*scale,18*scale);}
  // Courtyard and cafe markers.
  ctx.fillStyle="#c9a878";ctx.fillRect(sx(-29),sy(-68),13*scale,13*scale);ctx.fillRect(sx(20),sy(-59),6*scale,5*scale);
  const pin=(x,z,color,label)=>{ctx.beginPath();ctx.fillStyle=color;ctx.arc(sx(x),sy(z),5.2*scale,0,Math.PI*2);ctx.fill();ctx.fillStyle="#101722";ctx.font="bold 8px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,sx(x),sy(z));};
  pin(nastya.position.x,nastya.position.z,"#f0a8c8","Н"); pin(lera.group.position.x,lera.group.position.z,"#bca5ff","Л"); pin(danya.group.position.x,danya.group.position.z,"#8fc4ff","Д");
  const px=sx(camera.position.x), py=sy(camera.position.z);
  ctx.save();ctx.translate(px,py);ctx.rotate(-yaw);ctx.fillStyle="#ffffff";ctx.strokeStyle="#6db7ff";ctx.lineWidth=2.2*scale;
  ctx.beginPath();ctx.moveTo(0,-8*scale);ctx.lineTo(5*scale,6*scale);ctx.lineTo(0,3*scale);ctx.lineTo(-5*scale,6*scale);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.fillStyle="#aabbd0";ctx.font="bold 10px sans-serif";ctx.textAlign="left";ctx.fillText("РАЙОН",10,18);
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04), t=clock.elapsedTime;
  nastya.position.y=Math.sin(t*1.5)*.018;
  body.rotation.y=Math.sin(t*.7)*.035;
  lera.group.position.y=Math.sin(t*1.25+1)*.018;
  danya.group.position.y=Math.sin(t*1.4+2)*.018;
  lera.group.rotation.y=Math.sin(t*.55+1)*.045;
  danya.group.rotation.y=Math.sin(t*.48+2)*.035;
  for(const npc of [lera,danya]){
    const parts=npc.group.userData.animationParts;
    if(parts){
      for(const arm of parts.arms) arm.mesh.rotation.z=arm.base+Math.sin(t*2.2+(arm.side>0?Math.PI:0))*.045;
      for(const leg of parts.legs) leg.mesh.rotation.z=armSafeLegSwing(t,parts,leg);
    }
  }
  for(const npc of npcList){
    const eyes=npc.group.userData.eyeMeshes||[];
    const phase=(t+(npc.name==="ЛЕРА" ? .7 : npc.name==="ДАНЯ" ? 1.4 : 0))%4.6;
    const blink=phase>4.42?0.12:1;
    for(const eye of eyes) eye.scale.y=eye.userData.baseScaleY*blink;
  }
  if(started&&!talking){
    const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const moving=Math.abs(moveX)+Math.abs(moveY)>.08;
    const speed=moving?3.1:0;
    camera.position.addScaledVector(forward,-moveY*speed*dt);
    camera.position.addScaledVector(right,moveX*speed*dt);
    camera.position.x=THREE.MathUtils.clamp(camera.position.x,-74,74);
    camera.position.z=THREE.MathUtils.clamp(camera.position.z,-76,76);
    camera.position.y=1.68+(moving?Math.sin(t*10)*.018:0);
    camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;
    let closest=null, closestDistance=3.8;
    for(const npc of npcList){
      const distance=camera.position.distanceTo(npc.group.position);
      if(distance<closestDistance){closest=npc;closestDistance=distance;}
    }
    let target=null, targetDistance=2.9;
    for(const item of cityTargets){
      const distance=camera.position.distanceTo(item.position);
      if(distance<targetDistance){target=item;targetDistance=distance;}
    }
    activeNpc=closest; activeTarget=closest?null:target;
    near.style.display=(closest||target)?"block":"none";
    if(closest) near.textContent="ПОГОВОРИТЬ · "+closest.name;
    else if(target) near.textContent="ОСМОТРЕТЬ · "+target.name;

  }
  drawMinimap();
  if(insideLocation){near.style.display="block";near.textContent="ВЫЙТИ НАРУЖУ";}
  renderer.render(scene,camera);
}
animate();
bootReady = true;
addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
});
