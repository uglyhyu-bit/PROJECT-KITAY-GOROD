// Expanded outer district around the existing Gorka park.
// Original stylized geometry; not a surveyed 1:1 reconstruction.
export function buildCity(scene, THREE) {
  const mats = new Map();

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

  const mat = (color, roughness=.88, surface=null) => {
    const key=color+":"+roughness+":"+(surface||"");
    if(!mats.has(key)) mats.set(key,new THREE.MeshStandardMaterial({color,roughness,map:surface?surfaceTexture(surface):null,bumpMap:surface?surfaceTexture(surface):null,bumpScale:surface ? 0.035 : 0}));
    return mats.get(key);
  };
  const box=(x,y,z,w,h,d,color,opts={})=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,opts.roughness,opts.surface));
    mesh.position.set(x,y,z);
    mesh.castShadow=opts.shadow!==false;
    mesh.receiveShadow=true;
    scene.add(mesh);
    return mesh;
  };
  const cylinder=(x,y,z,r,h,color)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),mat(color));
    mesh.position.set(x,y,z); mesh.castShadow=true; scene.add(mesh); return mesh;
  };
  const targets=[];
  const target=(name,description,x,z,kind="inspect")=>{
    targets.push({name,description,position:new THREE.Vector3(x,0,z),kind});
  };

  // A clear transition from the existing park into a surrounding street ring.
  const asphalt=0xffffff, paving=0xffffff, curb=0x777a78;
  box(0,-.20,-48,118,.22,8,asphalt,{shadow:false,surface:"asphalt"});
  box(0,-.20,48,118,.22,8,asphalt,{shadow:false});
  box(-48,-.20,0,8,.22,88,asphalt,{shadow:false,surface:"asphalt"});
  box(48,-.20,0,8,.22,88,asphalt,{shadow:false});
  box(0,-.08,-42,112,.16,2.1,paving,{shadow:false,surface:"paving"});
  box(0,-.08,42,112,.16,2.1,paving,{shadow:false});
  box(-42,-.08,0,2.1,.16,84,paving,{shadow:false,surface:"paving"});
  box(42,-.08,0,2.1,.16,84,paving,{shadow:false});
  for(let x=-54;x<=54;x+=4){
    box(x,-.075,-48,.11,.025,3.8,0xe1d8c6,{shadow:false});
    box(x,-.075,48,.11,.025,3.8,0xe1d8c6,{shadow:false});
  }
  for(let z=-40;z<=40;z+=4){
    box(-48,-.075,z,3.8,.025,.11,0xe1d8c6,{shadow:false});
    box(48,-.075,z,3.8,.025,.11,0xe1d8c6,{shadow:false});
  }

  // Landmark gateway at the park's northern exit, visible from the spawn point.
  box(-7,3.5,-43,.8,7,1.1,0x8e8172);
  box(7,3.5,-43,.8,7,1.1,0x8e8172);
  box(0,6.8,-43,14.8,.9,1.4,0x6f6256);
  box(0,6.55,-42.2,8.2,.22,.12,0xd7c8ad,{shadow:false});
  box(-7,7.6,-43,.9,.22,1.3,0x4a4b4a);
  box(7,7.6,-43,.9,.22,1.3,0x4a4b4a);
  target("Вход в квартал","Главный вход из парка в новые кварталы Китай-города.",0,-42.5,"gate");

  const facade=[0xb7aa99,0x9b9b93,0xc0b7a8,0x8e9697,0xa99c8c,0xaaaeb0];
  const trim=0x55595b, glass=0x829eae;
  function building(x,z,w,d,colorIndex,front) {
    const floors=3+(colorIndex%2), h=floors*3.35, color=facade[colorIndex%facade.length];
    box(x,h/2,z,w,h,d,color,{surface:"plaster"});
    box(x,.65,z,w+.25,1.3,d+.25,0x77736c);
    box(x,h-.22,z,w+.5,.35,d+.5,trim);
    let frontZ=z, frontX=x;
    if(front==="south") frontZ=z+d/2+.055;
    if(front==="north") frontZ=z-d/2-.055;
    if(front==="east") frontX=x+w/2+.055;
    if(front==="west") frontX=x-w/2-.055;
    const cols=Math.max(2,Math.floor((front==="east"||front==="west"?d:w)/2.5));
    for(let floor=0;floor<floors;floor++){
      for(let col=0;col<cols;col++){
        const along=-(cols-1)*1.25+col*2.5;
        const wx=front==="east"||front==="west"?frontX:x+along;
        const wz=front==="east"||front==="west"?z+along:frontZ;
        const wy=1.85+floor*3.35;
        const horizontal=front==="east"||front==="west";
        box(wx,wy,wz,horizontal? .09:.98,1.38,horizontal? .98:.09,0x303b43,{shadow:false});
        box(wx+(horizontal?-.055:0),wy,wz+(horizontal?0:.055),horizontal?.035:.78,1.12,horizontal?.78:.035,glass,{shadow:false});
        box(wx,wy-.59,wz,horizontal?.04:.84,.055,horizontal?.84:.04,trim,{shadow:false});
      }
    }
    // Ground-floor shop window and sign face the inner street.
    const sx=front==="east"||front==="west"?frontX:x;
    const sz=front==="east"||front==="west"?z:frontZ+.08;
    box(sx,.72,sz,front==="east"||front==="west"?.14:w*.48,1.1,front==="east"||front==="west"?d*.42:.14,0x263e49,{shadow:false});
    box(sx,1.55,sz,front==="east"||front==="west"?.18:w*.52, .22,front==="east"||front==="west"?d*.44:.18,0xd9c7a6,{shadow:false});
  }

  // Four real blocks beyond the park edge, with facades facing the street.
  const northX=[-34,-12,12,34];
  northX.forEach((x,i)=>building(x,-66,18,14,i,"south"));
  const southX=[-34,-12,12,34];
  southX.forEach((x,i)=>building(x,66,18,14,(i+2)%facade.length,"north"));
  [-28,0,28].forEach((z,i)=>building(-66,z,14,18,(i+1)%facade.length,"east"));
  [-28,0,28].forEach((z,i)=>building(66,z,14,18,(i+3)%facade.length,"west"));

  // Small plaza and a pocket courtyard on the north side.
  box(0,-.09,-56,24,.16,12,0xffffff,{shadow:false,surface:"paving"});
  box(-23,-.08,-62,13,.14,13,0xffffff,{shadow:false,surface:"paving"});
  box(-29,1.8,-62,.5,3.6,4.2,0x8c8173);
  box(-17,1.8,-62,.5,3.6,4.2,0x8c8173);
  box(-23,3.55,-62,12.5,.5,4.2,0x756b60);
  // Courtyard paving and details visible after entering through the arch.
  box(-23,.01,-62,12,.12,11,0xffffff,{shadow:false,surface:"tile"});
  box(-23,1.55,-67.3,11.8,3.1,.25,0x8c8173);
  box(-28.8,1.55,-62,.25,3.1,10.5,0x8c8173);
  box(-17.2,1.55,-62,.25,3.1,10.5,0x8c8173);
  box(-23,.65,-63.8,2.2,.16,.65,0x80563b);
  box(-23,1.02,-63.55,2.2,.62,.12,0x80563b);
  for(const x of [-26,-20]){cylinder(x,.35,-60,.65,.7,0x777b72);const crown=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),mat(0x365b3c));crown.position.set(x,1.35,-60);crown.scale.set(.8,1,.8);scene.add(crown);}
  target("Старый двор","Войти во внутренний дворик.",-23,-57,"courtyard");

  // Walk-in coffee shop: floor, side/rear walls and roof leave the south doorway open.
  box(23,.02,-57,6,.16,5,0xffffff,{shadow:false,surface:"tile"});
  box(20,1.65,-57,.18,3.3,5,0x71675d);
  box(26,1.65,-57,.18,3.3,5,0x71675d);
  box(23,1.65,-59.5,6,3.3,.18,0x71675d);
  box(23,3.32,-57,6.2,.22,5.2,0x343a40);
  box(21.3,1.45,-54.55,2.5,1.5,.14,0x263e49);
  box(24.8,1.45,-54.55,2.3,1.5,.14,0x263e49);
  box(23,2.85,-54.42,5.2,.42,.14,0xd8c6a5);
  // Interior counter, menu board, stools and warm lighting.
  box(23,1.05,-58.2,3.6,.18,.75,0x594638);
  box(23,1.42,-58.2,3.6,.58,.12,0x8c7157);
  box(24.8,2.35,-59.35,1.45,.9,.08,0x25313a);
  for(const x of [21.5,23,24.5]){cylinder(x,.48,-56.9,.18,.8,0x343a40);cylinder(x,.9,-56.9,.32,.12,0x8c7157);}
  target("Кофейня","Войти в кофейню и осмотреть интерьер.",23,-53.8,"cafe");

  // Information board near the gateway.
  box(0,1.55,-51.8,2.8,3.1,.3,0x394b55);
  box(0,3.15,-51.58,3,.2,.4,0xd7c8ad);
  target("Карта района","Информационный стенд у входа в квартал.",0,-50.5,"map");

  // Street trees, benches and lamps around the new blocks.
  // Street trees removed: keep all sidewalk surfaces clear.
  for(const [x,z] of [[-36,-52],[36,-52],[-36,52],[36,52],[-52,-25],[52,25]]){
    box(x,.62,z,2,.15,.55,0xffffff,{surface:"wood"});
    box(x,1.02,z+.22,2,.72,.12,0xffffff,{surface:"wood"});
    for(const dx of [-.72,.72]) box(x+dx,.32,z,.12,.6,.12,0x343a40);
    target("Скамейка","Скамейка на тротуаре нового квартала.",x,z);
  }
  for(const [x,z] of [[-43,-35],[-43,0],[-43,35],[43,-35],[43,0],[43,35],[-20,-53],[20,-53]]){
    cylinder(x,2.1,z,.07,4.2,0x343a40);
    box(x,4.15,z,.55,.18,.55,0x30363b);
    const bulb=new THREE.PointLight(0xffdca0,.24,10);
    bulb.position.set(x,3.95,z); scene.add(bulb);
  }
  return targets;
}
