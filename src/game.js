import * as THREE from "three";

const root = document.getElementById("game");
const start = document.getElementById("start");
const play = document.getElementById("play");
const joy = document.getElementById("joy");
const stick = document.getElementById("stick");
const near = document.getElementById("near");
const talk = document.getElementById("talk");
const line = document.getElementById("line");
const choices = document.getElementById("choices");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8999a8);
scene.fog = new THREE.Fog(0x8999a8, 24, 95);

const camera = new THREE.PerspectiveCamera(
  75, innerWidth / innerHeight, 0.1, 150
);
camera.position.set(0, 1.7, 9);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdceaff, 0x53604a, 2));

const sun = new THREE.DirectionalLight(0xffe6c2, 2.2);
sun.position.set(-15, 25, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

function material(color, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function box(x, y, z, w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material(color)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// Земля и дорожки
box(0, -0.3, 0, 70, 0.5, 70, 0x52634b);
box(0, -0.03, 0, 5, 0.08, 45, 0xaaa49a);
box(0, 0, 0, 30, 0.08, 4, 0xb5afa3);

// Бордюры
box(-2.7, 0.04, 0, 0.15, 0.12, 45, 0x777777);
box(2.7, 0.04, 0, 0.15, 0.12, 45, 0x777777);

// Здания вокруг парка
for (let i = 0; i < 7; i++) {
  const x = i % 2 === 0 ? -19 : 19;
  const z = -24 + Math.floor(i / 2) * 15;
  const h = 9 + (i % 3) * 3;

  box(x, h / 2 - 0.2, z, 8, h, 9, 0x777b80);

  for (let y = 2; y < h - 1; y += 2.3) {
    for (let j = -2; j <= 2; j++) {
      box(x + j * 1.3, y, z + 4.56, 0.65, 1, 0.08, 0x9db5c4);
    }
  }
}

// Деревья
function tree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.25 * scale, 2.5 * scale, 8),
    material(0x55402d)
  );
  trunk.position.set(x, 1.1 * scale, z);
  scene.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(1.5 * scale, 9, 7),
    material(0x36583c)
  );
  crown.position.set(x, 3 * scale, z);
  crown.castShadow = true;
  scene.add(crown);
}

for (let i = 0; i < 24; i++) {
  const x = (i % 2 === 0 ? -1 : 1) * (5 + Math.random() * 8);
  const z = -19 + Math.floor(i / 2) * 3.2;
  tree(x, z, 0.8 + Math.random() * 0.35);
}

// Скамейки
function bench(x, z) {
  box(x, 0.65, z, 2, 0.15, 0.65, 0x76513a);
  box(x, 1.1, z + 0.28, 2, 0.9, 0.12, 0x76513a);
  for (const dx of [-0.75, 0.75]) {
    box(x + dx, 0.3, z, 0.12, 0.6, 0.12, 0x333333);
  }
}
bench(-6, -2);
bench(6, 4);
bench(-6, 12);

// Фонари
function lamp(x, z) {
  box(x, 2, z, 0.12, 4, 0.12, 0x30343a);
  box(x, 4.1, z, 0.6, 0.15, 0.6, 0xffe5a0);
}
lamp(-3.4, -8);
lamp(3.4, 8);
lamp(-3.4, 18);

// Настя
const nastya = new THREE.Group();
nastya.position.set(-5.2, 0, -1.5);
scene.add(nastya);

function personPart(geometry, color, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  nastya.add(mesh);
  return mesh;
}

personPart(new THREE.CylinderGeometry(0.24, 0.3, 1, 12),
  0x282c38, 0, 0.85, 0);
personPart(new THREE.SphereGeometry(0.23, 16, 12),
  0xf0c7a8, 0, 1.55, 0);
personPart(new THREE.CylinderGeometry(0.25, 0.24, 0.16, 12),
  0x382a25, 0, 1.78, 0);
personPart(new THREE.CylinderGeometry(0.09, 0.11, 0.7, 8),
  0x282c38, -0.34, 0.9, 0);
personPart(new THREE.CylinderGeometry(0.09, 0.11, 0.7, 8),
  0x282c38, 0.34, 0.9, 0);

for (const x of [-0.13, 0.13]) {
  personPart(new THREE.CylinderGeometry(0.09, 0.1, 0.75, 8),
    0x252631, x, 0.28, 0);
}

// Диалог
const conversations = [
  {
    text: "А-а, ну тогда добро пожаловать в дурдом, ахах. Тут по выходным вообще народу куча. Я Настя, кстати.",
    options: [
      ["Приятно познакомиться", 1],
      ["А здесь всегда такая движуха?", 2],
      ["Кто ещё здесь гуляет?", 3]
    ]
  },
  {
    text: "Взаимно! Ты часто здесь бываешь или сегодня впервые?",
    options: [
      ["Сегодня впервые", 2],
      ["Я просто гуляю", 3]
    ]
  },
  {
    text: "Да, особенно вечером. Тут постоянно кто-нибудь собирается.",
    options: [
      ["А с кем можно познакомиться?", 3],
      ["Пойду осмотрюсь", 4]
    ]
  },
  {
    text: "Вон там Лера и Даня. Лера нормальная, а Даня немного странный, ахах.",
    options: [
      ["Давай познакомишь", 4],
      ["Расскажи про Даню", 2]
    ]
  },
  {
    text: "Ладно, не буду тебя задерживать. Увидимся ещё!",
    options: [
      ["Пока!", -1]
    ]
  }
];

function showDialogue(id) {
  const item = conversations[id];
  line.textContent = item.text;
  choices.innerHTML = "";
  talk.style.display = "block";
  document.getElementById("controls").style.display = "none";

  item.options.forEach(([label, next]) => {
    const button = document.createElement("button");
    button.className = "choice";
    button.textContent = label;
    button.onclick = () => {
      if (next < 0) {
        talk.style.display = "none";
        document.getElementById("controls").style.display = "flex";
      } else {
        showDialogue(next);
      }
    };
    choices.appendChild(button);
  });
}

// Управление
let moveX = 0;
let moveY = 0;
let yaw = 0;
let pitch = 0;
let started = false;
let talking = false;
let lastX = 0;
let lastY = 0;
let lookPointer = null;

play.addEventListener("click", () => {
  started = true;
  start.style.display = "none";
});

joy.addEventListener("pointerdown", e => {
  joy.setPointerCapture(e.pointerId);
  updateJoy(e);
});

joy.addEventListener("pointermove", e => {
  if (e.buttons) updateJoy(e);
});

function updateJoy(e) {
  const rect = joy.getBoundingClientRect();
  const dx = e.clientX - (rect.left + rect.width / 2);
  const dy = e.clientY - (rect.top + rect.height / 2);
  const max = 38;
  const length = Math.min(max, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);

  const x = Math.cos(angle) * length;
  const y = Math.sin(angle) * length;

  stick.style.transform = `translate(${x}px,${y}px)`;
  moveX = x / max;
  moveY = y / max;
}

function stopJoy() {
  moveX = 0;
  moveY = 0;
  stick.style.transform = "translate(0,0)";
}

joy.addEventListener("pointerup", stopJoy);
joy.addEventListener("pointercancel", stopJoy);

renderer.domElement.addEventListener("pointerdown", e => {
  if (!started || talking) return;
  lookPointer = e.pointerId;
  lastX = e.clientX;
  lastY = e.clientY;
});

renderer.domElement.addEventListener("pointermove", e => {
  if (e.pointerId !== lookPointer || !started || talking) return;

  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;

  yaw -= dx * 0.004;
  pitch -= dy * 0.003;
  pitch = THREE.MathUtils.clamp(pitch, -1.1, 1.1);

  lastX = e.clientX;
  lastY = e.clientY;
});

function stopLook(e) {
  if (e.pointerId === lookPointer) lookPointer = null;
}
renderer.domElement.addEventListener("pointerup", stopLook);
renderer.domElement.addEventListener("pointercancel", stopLook);

// Взаимодействие с Настей
renderer.domElement.addEventListener("click", () => {
  if (!started || talking) return;

  const distance = camera.position.distanceTo(nastya.position);
  if (distance < 3.5) {
    talking = true;
    showDialogue(0);
  }
});

// Озвучка
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ru-RU";
  utterance.rate = 1;
  speechSynthesis.speak(utterance);
}

const originalShow = showDialogue;
showDialogue = function(id) {
  originalShow(id);
  speak(conversations[id].text);
};

function animate() {
  requestAnimationFrame(animate);

  if (started && !talking) {
    const forward = new THREE.Vector3(
      -Math.sin(yaw), 0, -Math.cos(yaw)
    );
    const right = new THREE.Vector3(
      Math.cos(yaw), 0, -Math.sin(yaw)
    );

    const speed = 0.075;
    camera.position.addScaledVector(forward, -moveY * speed);
    camera.position.addScaledVector(right, moveX * speed);

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -14, 14);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -28, 28);

    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    const distance = camera.position.distanceTo(nastya.position);
    near.style.display = distance < 3.5 ? "block" : "none";
  }

  renderer.render(scene, camera);
}

animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
