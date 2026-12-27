// Procedural neighborhood extension for PROJECT: КИТАЙ-ГОРОД.
// Stylized architecture is original geometry, not a surveyed 1:1 reconstruction.
export function buildCity(scene, THREE) {
  const materials = new Map();
  const material = (color, roughness=.86) => {
    const key=color+":"+roughness;
    if(!materials.has(key)) materials.set(key,new THREE.MeshStandardMaterial({color,roughness}));
    return materials.get(key);
  };
  const box=(x,y,z,w,h,d,color,opts={})=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color,opts.roughness));
    mesh.position.set(x,y,z); mesh.castShadow=opts.shadow!==false; mesh.receiveShadow=true; scene.add(mesh); return mesh;
  };
  const cyl=(x,y,z,r,h,color)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),material(color));
    mesh.position.set(x,y,z); mesh.castShadow=true; scene.add(mesh); return mesh;
  };
  const interactables=[];
  const addTarget=(name,description,x,z,kind="inspect")=>{
    interactables.push({name,description,position:new THREE.Vector3(x,0,z),kind});
  };

  // Outer streets and sidewalks frame the existing Горка park.
  box(0,-.22,-39,112,.18,7.5,0x343b40,{shadow:false});
  box(0,-.22,39,112,.18,7.5,0x343b40,{shadow:false});
  box(-34,-.21,0,7.5,.18,78,0x343b40,{shadow:false});
  box(34,-.21,0,7.5,.18,78,0x343b40,{shadow:false});
  for(let x=-52;x<=52;x+=4){
    box(x,-.115,-39,.12,.025,3.8,0xd7d0bd,{shadow:false});
    box(x,-.115,39,.12,.025,3.8,0xd7d0bd,{shadow:false});
  }
  for(const z of [-31,-23,-15,-7,1,9,17,25,33]){
    box(-34,-.08,z,3.6,.12,.16,0xaaa69c,{shadow:false});
    box(34,-.08,z,3.6,.12,.16,0xaaa69c,{shadow:false});
  }

  const facades=[0xb7aa99,0x9b9b93,0xc0b7a8,0x8e9697,0xa99c8c,0xaaaeb0];
  const buildings=[
    [-45,-27,15,19,0],[-45,0,14,22,1],[-45,27,17,19,2],
    [45,-27,17,20,3],[45,0,14,22,4],[45,27,16,19,5],
    [-17,-52,23,13,2],[17,-52,22,13,0],[-17,52,22,13,4],[17,52,23,13,1]
  ];
  for(const [x,z,w,d,c] of buildings){
    const floors=3+(c%3), h=floors*3.35;
    box(x,h/2-.15,z,w,h,d,facades[c]);
    box(x,.65,z,w+.2,1.3,d+.2,0x77736c);
    box(x,h-.22,z,w+.45,.35,d+.45,0x55595b);
    // Recessed windows and lintels on the street-facing side.
    const frontZ=z+Math.sign(z||1)*(d/2+.055);
    for(let floor=0;floor<floors;floor++){
      for(let col=0;col<Math.max(2,Math.floor(w/2.6));col++){
        const wx=x-w/2+1.35+col*2.6;
        const wy=1.85+floor*3.35;
        box(wx,wy,frontZ,.95,1.35,.09,0x303b43,{shadow:false});
        box(wx,wy,frontZ+.055,.76,1.12,.035,0x91a9b5,{shadow:false});
        box(wx,wy-.57,frontZ+.08,.82,.055,.04,0x555b5d,{shadow:false});
      }
    }
    // Ground-floor shop fronts on several blocks.
    if(c%2===0){
      box(x,.45,frontZ+.08,w*.48,.78,.13,0x283b45,{shadow:false});
      box(x,1.12,frontZ+.16,w*.48,.13,.12,0xd9c7a6,{shadow:false});
    }
  }

  // Small pedestrian square, planted beds and street trees.
  box(0,-.11,-30,25,.12,5,0xaaa69c,{shadow:false});
  for(const [x,z] of [[-28,-31],[-28,31],[28,-31],[28,31],[-18,-46],[18,-46],[-18,46],[18,46]]){
    cyl(x,.18,z,.72,.36,0x777b72);
    cyl(x,.72,z,.48,.8,0x426b43);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),material(0x365b3c));
    crown.position.set(x,1.55,z); crown.scale.set(1.05,1.25,1.05); crown.castShadow=true; scene.add(crown);
  }

  // A courtyard arch and a small coffee pavilion are usable landmarks.
  box(-25,2.1,0,.65,4.2,5.8,0x8c8173);
  box(-21.8,2.1,0,.65,4.2,5.8,0x8c8173);
  box(-23.4,4.15,0,4.5,.55,5.8,0x756b60);
  box(-23.4,1.1,0,3.5,2.2,4.5,0x293943);
  addTarget("Вход во двор","Ты осмотрел арку старого московского двора. За ней пока нет отдельной интерьерной зоны.",-23.4,3,"courtyard");

  box(23,1.65,-27,5.2,3.3,4.2,0x71675d);
  box(23,3.35,-27,5.5,.22,4.5,0x343a40);
  box(23,1.55,-24.82,3.8,1.9,.12,0x263e49);
  box(23,2.85,-24.72,4.8,.42,.14,0xd8c6a5);
  addTarget("Кофейня","Небольшая кофейня у сквера. Здесь можно сделать паузу и осмотреть вывеску.",23,-24.2,"cafe");

  box(0,1.05,-29,2.5,2.1,.35,0x394b55);
  box(0,2.2,-29,2.7,.22,.48,0xd7c8ad);
  addTarget("Карта района","На схеме отмечены парк, дворы и ближайшие улицы.",0,-28.3,"map");

  // Benches on the new pedestrian edge.
  for(const [x,z] of [[-29,-12],[29,13],[-12,-46],[12,46]]){
    box(x,.62,z,2,.15,.55,0x80563b);
    box(x,1.02,z+.22,2,.72,.12,0x80563b);
    for(const dx of [-.72,.72]) box(x+dx,.32,z,.12,.6,.12,0x343a40);
    addTarget("Скамейка","Ты присел бы здесь отдохнуть. Пока это декоративное место.",x,z);
  }

  // Street lamps with warm point lights.
  for(const [x,z] of [[-31,-25],[-31,0],[-31,25],[31,-25],[31,0],[31,25],[-20,-44],[20,44]]){
    cyl(x,2.1,z,.07,4.2,0x343a40);
    box(x,4.15,z,.55,.18,.55,0x30363b);
    const bulb=new THREE.PointLight(0xffdca0,.22,9); bulb.position.set(x,3.95,z); scene.add(bulb);
  }
  return interactables;
}
