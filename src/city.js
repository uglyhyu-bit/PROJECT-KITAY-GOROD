// Expanded outer district around the existing Gorka park.
// Original stylized geometry; not a surveyed 1:1 reconstruction.
export function buildCity(scene, THREE) {
  const mats = new Map();
  const mat = (color, roughness=.88) => {
    const key=color+":"+roughness;
    if(!mats.has(key)) mats.set(key,new THREE.MeshStandardMaterial({color,roughness}));
    return mats.get(key);
  };
  const box=(x,y,z,w,h,d,color,opts={})=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,opts.roughness));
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
  const asphalt=0x343b40, paving=0xbab4a8, curb=0x777a78;
  box(0,-.20,-48,118,.22,8,asphalt,{shadow:false});
  box(0,-.20,48,118,.22,8,asphalt,{shadow:false});
  box(-48,-.20,0,8,.22,88,asphalt,{shadow:false});
  box(48,-.20,0,8,.22,88,asphalt,{shadow:false});
  box(0,-.08,-42,112,.16,2.1,paving,{shadow:false});
  box(0,-.08,42,112,.16,2.1,paving,{shadow:false});
  box(-42,-.08,0,2.1,.16,84,paving,{shadow:false});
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
    box(x,h/2,z,w,h,d,color);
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
  box(0,-.09,-56,24,.16,12,0xaaa69c,{shadow:false});
  box(-23,-.08,-62,13,.14,13,0x9e998f,{shadow:false});
  box(-29,1.8,-62,.5,3.6,4.2,0x8c8173);
  box(-17,1.8,-62,.5,3.6,4.2,0x8c8173);
  box(-23,3.55,-62,12.5,.5,4.2,0x756b60);
  target("Старый двор","Вход в небольшой внутренний дворик нового квартала.",-23,-57,"courtyard");

  // Visible coffee kiosk facing the plaza.
  box(23,1.65,-57,6,3.3,5,0x71675d);
  box(23,3.35,-57,6.3,.22,5.3,0x343a40);
  box(23,1.55,-54.42,4.5,1.9,.12,0x263e49);
  box(23,2.85,-54.3,5.2,.42,.14,0xd8c6a5);
  target("Кофейня","Небольшая кофейня на площади нового квартала.",23,-53.8,"cafe");

  // Information board near the gateway.
  box(0,1.55,-51.8,2.8,3.1,.3,0x394b55);
  box(0,3.15,-51.58,3,.2,.4,0xd7c8ad);
  target("Карта района","Информационный стенд у входа в квартал.",0,-50.5,"map");

  // Street trees, benches and lamps around the new blocks.
  for(const [x,z] of [[-39,-57],[-7,-57],[7,-57],[39,-57],[-39,57],[39,57],[-57,-35],[-57,35],[57,-35],[57,35]]){
    cylinder(x,.18,z,.72,.36,0x777b72);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),mat(0x365b3c));
    crown.position.set(x,1.65,z); crown.scale.set(1.05,1.25,1.05); crown.castShadow=true; scene.add(crown);
  }
  for(const [x,z] of [[-36,-52],[36,-52],[-36,52],[36,52],[-52,-25],[52,25]]){
    box(x,.62,z,2,.15,.55,0x80563b);
    box(x,1.02,z+.22,2,.72,.12,0x80563b);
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
