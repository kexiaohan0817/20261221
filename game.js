import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

const STATIONS = [
  {
    id: 1, key: 'archivist', name: '林老師', role: '提問者 1・檔案管理員', place: '檔案室・事件的起點',
    pos: new THREE.Vector3(-7.2, 0, -3.6), color: 0xe5b85c,
    lines: [
      {who:'npc', text:'……小恩？這麼晚了，檔案室早就關門了。妳手上那張紙條，是從哪裡來的？'},
      {who:'player', text:'我在校門口的石碑前撿到的。上面寫著：「當人們不敢說話，霧就會變濃。」'},
      {choice:[
        {label:'「老師，這句話是什麼意思？」', response:'意思就是——有些事，大家明明知道，卻幾十年都不敢開口。1947 年，就是這樣開始的。'},
        {label:'「我只是想把燈點回來。」', response:'呵，好大的口氣。那就先證明妳看得懂檔案，而不是只會背年份。'}
      ]},
      {who:'npc', text:'我守著這些檔案很多年了。歷史不是一句口號；先把 1947 年發生了什麼，一件一件看清楚。'}
    ],
    intro: '先把 1947 年發生了什麼，一件一件看清楚。',
    done: '你已經把事件的起點看清楚了。記住：導火線背後，還有累積已久的民怨。',
    correct: '對。把日期、人物和證據對起來，霧就退一點。',
    wrong: '先別急著下結論。看看解說，再把線索重新排一次。'
  },
  {
    id: 2, key: 'teacher', name: '陳老師', role: '提問者 2・歷史教師', place: '二樓教室・鎮壓與白色恐怖',
    pos: new THREE.Vector3(67.2, 0, -4.4), color: 0xb9c4c9,
    lines: [
      {who:'npc', text:'小恩，妳聽見了嗎？這間教室，晚上總是特別安靜。安靜得……不像沒有人。'},
      {who:'player', text:'老師，我在檔案室看見了 1947 年的紀錄。可是後來，為什麼大家都不說了？'},
      {choice:[
        {label:'「是因為害怕嗎？」', response:'害怕會傳染。當說話可能讓你消失，沉默就變成全家人一起學會的功課。'},
        {label:'「是因為大家忘記了嗎？」', response:'不是忘記，是不敢記得。戒嚴的幾十年裡，連回憶都要先看四周有沒有人。'}
      ]},
      {who:'npc', text:'這一站比較沉重。鎮壓之後，許多人不敢說話；戒嚴與白色恐怖，讓沉默持續了很久。'}
    ],
    intro: '這一站比較沉重。鎮壓之後，許多人不敢說話；戒嚴與白色恐怖，讓沉默持續了很久。',
    done: '你理解了噤聲如何形成。知道恐懼從哪裡來，才知道自由為什麼需要守護。',
    correct: '答得好。歷史的重量，要靠證據承接，不能靠猜測。',
    wrong: '這題很容易被簡化。讀完解說，想想制度如何影響普通人的生活。'
  },
  {
    id: 3, key: 'aunt', name: '王阿姨', role: '提問者 3・受難者家屬後代（虛構綜合形象）', place: '禮堂前・平反與轉型正義',
    pos: new THREE.Vector3(116.6, 0, -10.2), color: 0xd98c7a,
    lines: [
      {who:'npc', text:'孩子，妳也在等天亮嗎？我年輕的時候，每天都在等一個人回家。'},
      {who:'player', text:'阿姨……您等的人，後來回來了嗎？'},
      {choice:[
        {label:'「對不起，我不該問的。」', response:'不用道歉。以前是沒人敢問，現在有人願意問，我反而高興。'},
        {label:'「我想聽您說他的故事。」', response:'好。那妳要聽完，也要記得——我們等的從來不只是人，還有一個真相。'}
      ]},
      {who:'npc', text:'我們家等一個答案，等了大半輩子。紀念不是把傷口翻出來炫耀，而是讓真相有地方安放。'}
    ],
    intro: '我們家等一個答案，等了大半輩子。紀念不是把傷口翻出來炫耀，而是讓真相有地方安放。',
    done: '謝謝你願意聽。把記憶傳下去，燈就不會只亮在紀念日那一天。',
    correct: '是啊。記得，是為了讓同樣的事不要再發生。',
    wrong: '沒關係，慢慢來。重要的是願意查證，也願意聽家屬說話。'
  }
];

const CHARACTER_IMAGES={};
for(const key of ['player','archivist','teacher','aunt','dove']){
  const img=new Image(); img.src=`assets/${key}.png`; CHARACTER_IMAGES[key]=img;
}
const PLAYER = { key:'player', name:'林小恩', role:'高二學生・主角', place:'' };
const state = {
  scene: 'opening', score: 0, correct: 0, hints: 0, answered: 0,
  questions: [], stationQuestions: new Map(), usedIds: new Set(),
  completed: new Set(), currentStation: null, currentQueue: [], currentQuestion: null,
  dialogueMode: 'idle', hintUsedForQuestion: false, nearTarget: null, gateUnlocked: false,
  missed: [], startedAt: null, dialogueQueue: []
};

let renderer, scene, camera, clock, player, dove, gate, gateLight, particles, rain;
let stationObjects = [];
let characterMeshes = [];
let flickerWindows = [], fogSheets = [], puddleRipples = [], lampGlows = [];
let colliders = [];
const walls = [];
let objectivePillar = null, playerShadow = null, muted = false, rainNode = null, stepTimer = 0, facing = 1;
let typeTimer = null, typeFullText = '';
let keys = new Set();
let joy = { x: 0, y: 0, active: false };
let audioCtx = null;
let doveTarget = null;

init();

async function init() {
  buildWorld();
  bindUI();
  try {
    state.questions = await loadQuestions();
    prepareQuestions();
  } catch (err) {
    console.error(err);
    toast('題庫載入失敗，請確認 data/questions.csv 存在，並透過網頁伺服器或 GitHub Pages 開啟。');
  }
  animate();
  if (new URLSearchParams(location.search).has('autostart')) startGame();
  initChapterSystem(); window.__fogGame = { state, startGame, openStation, answerCurrentForTest, chapter:CH, interactPoint, saveGame, loadGame, clearSave, useItemOn, setPlayerPos:(x,z)=>player.position.set(x,1.28,z), patrol:()=>patrol, playerPos:()=>({x:player.position.x,y:player.position.y,z:player.position.z}) };
}

async function loadQuestions() {
  const res = await fetch('data/questions.csv', { cache: 'no-store' });
  if (!res.ok) throw new Error(`questions.csv ${res.status}`);
  const rows = parseCSV(await res.text());
  return rows.map(r => ({
    id: r.id, station: Number(r.station), category: r.category, question: r.question,
    options: [r.option_a, r.option_b, r.option_c, r.option_d],
    answer: 'ABCD'.indexOf(r.answer.trim().toUpperCase()),
    hint: r.hint, explanation: r.explanation, source: r.source
  })).filter(q => q.id && q.options.every(Boolean) && q.answer >= 0);
}

function parseCSV(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (quoted) {
      if (c === '"' && n === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter(r => r.some(Boolean)).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || '').trim()])));
}

function prepareQuestions() {
  state.usedIds.clear(); state.stationQuestions.clear();
  for (const s of STATIONS) {
    const picked = shuffle(state.questions.filter(q => q.station === s.id)).slice(0, 2);
    state.stationQuestions.set(s.id, picked);
    picked.forEach(q => state.usedIds.add(q.id));
  }
}

function buildWorld() {
  const canvas = $('gameCanvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth<760?1.5:2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c2a3d);
  scene.fog = new THREE.FogExp2(0x27394e, 0.02);
  camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 120);
  camera.position.set(0, 10, 18);
  clock = new THREE.Clock();

  scene.add(new THREE.HemisphereLight(0xdbe7f2, 0x3a3126, 2.1));
  const moon = new THREE.DirectionalLight(0xdde8ff, 2.0);
  moon.position.set(-10, 18, 8); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  scene.add(moon);

  addGround(); addArchitecture(); addSchoolProps(); addTreesAndBenches(); addGate(); addParticles(); addRain(); addAtmosphere();

  player = makeSprite('player', 2.05, 2.56);
  player.position.set(1.7, 1.28, 8.9);
  scene.add(player);
  playerShadow = makeBlobShadow(1.35);
  playerShadow.position.set(1.7, 0.025, 9.02);
  scene.add(playerShadow);
  objectivePillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 1.25, 7.5, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  objectivePillar.position.set(STATIONS[0].pos.x, 3.5, STATIONS[0].pos.z);
  scene.add(objectivePillar);

  dove = makeSprite('dove', 1.1, 1.4);
  dove.position.set(2.4, 3.2, 6.5); dove.visible = false;
  scene.add(dove);

  for (const s of STATIONS) {
    const sprite = makeSprite(s.key, 2.15, 2.69);
    sprite.position.copy(s.pos).add(new THREE.Vector3(0, 1.35, 0));
    scene.add(sprite);
    const label = makeLabel(s.place, '#f3ead9');
    label.position.copy(s.pos).add(new THREE.Vector3(0, 3.7, 0)); label.scale.multiplyScalar(.88);
    scene.add(label);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.22, 48),
      new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.copy(s.pos).add(new THREE.Vector3(0, 0.03, 0));
    scene.add(ring);
    const lamp = addLamp(s.pos.clone().add(new THREE.Vector3(1.55, 0, 0.65)), s.color, 0.65);
    const bubble = makeBubble('!');
    bubble.position.copy(s.pos).add(new THREE.Vector3(1.05, 3.0, 0.4));
    scene.add(bubble);
    const shadow = makeBlobShadow(1.5);
    shadow.position.copy(s.pos).add(new THREE.Vector3(0, 0.025, 0.12));
    scene.add(shadow);
    stationObjects.push({ ...s, sprite, label, ring, lamp, bubble });
  }
  addEventListener('resize', onResize);
}

function groundTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#46505a'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    x.fillStyle = (i + j) % 2 ? '#4b555f' : '#414b55';
    x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
    x.fillStyle = 'rgba(255,255,255,.035)';
    for (let k = 0; k < 18; k++) x.fillRect(i * 64 + Math.random() * 60, j * 64 + Math.random() * 60, 2, 2);
  }
  x.strokeStyle = 'rgba(20,28,38,.55)'; x.lineWidth = 3;
  for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 1024); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(1024, i * 64); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(2.4,2.4); return t;
}

function addGround() {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(19, 72),
    new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 0.42, metalness: 0.18 })
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 27),
    new THREE.MeshStandardMaterial({ map: pathTexture(), roughness: 0.5, metalness: 0.12 })
  );
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.015, -3.5); path.receiveShadow = true; scene.add(path);

  const outer = new THREE.Mesh(new THREE.CircleGeometry(55, 48), new THREE.MeshStandardMaterial({ color: 0x16222c, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.04; scene.add(outer);
  // Rain puddles with expanding ripple rings.
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x46657f, roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.5 });
  for (const [x, z, sx, sz] of [[-3.6,5.6,1.7,1.0],[4.1,3.4,2.0,1.1],[-5.8,-2.2,1.6,0.95],[5.9,-6.4,1.8,1.05],[0.9,-8.6,1.5,0.9],[-1.8,0.6,1.35,0.8]]) {
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 36), puddleMat);
    puddle.rotation.x = -Math.PI / 2; puddle.position.set(x, 0.02, z); puddle.scale.set(sx, sz, 1);
    scene.add(puddle);
    for (let i = 0; i < 2; i++) {
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.47, 36),
        new THREE.MeshBasicMaterial({ color: 0xcfe0ee, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.set(x + (Math.random() - .5) * sx, 0.035, z + (Math.random() - .5) * sz);
      ripple.userData.phase = Math.random();
      scene.add(ripple); puddleRipples.push(ripple);
    }
  }
}

function pathTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#5d5648'; x.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 12; i++) {
    const shade = 88 + Math.floor(Math.random() * 22);
    x.fillStyle = `rgb(${shade + 14},${shade + 2},${shade - 16})`;
    x.fillRect(10, i * 86 + 6, 236, 74);
    x.fillStyle = 'rgba(255,255,255,.06)';
    for (let k = 0; k < 26; k++) x.fillRect(14 + Math.random() * 228, i * 86 + 10 + Math.random() * 66, 3, 2);
    x.fillStyle = 'rgba(20,26,34,.35)';
    for (let k = 0; k < 10; k++) x.fillRect(14 + Math.random() * 228, i * 86 + 10 + Math.random() * 66, 5, 3);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,232,175,.95)'); g.addColorStop(0.35, 'rgba(255,205,110,.38)'); g.addColorStop(1, 'rgba(255,205,110,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeBlobShadow(size) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(size / 2, 28),
    new THREE.MeshBasicMaterial({ color: 0x060a10, transparent: true, opacity: 0.42, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2; m.scale.set(1, 0.42, 1); return m;
}

function makeBubble(text) {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(247,239,221,.96)';
  x.beginPath(); x.arc(80, 68, 52, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.moveTo(62, 112); x.lineTo(80, 146); x.lineTo(96, 110); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(90,70,40,.4)'; x.lineWidth = 4;
  x.beginPath(); x.arc(80, 68, 52, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#a83a32'; x.font = '900 74px "Noto Serif TC",serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 80, 72);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(0.85, 0.85, 1); return sp;
}

function addAtmosphere() {
  // Moon + halo high behind the school building.
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xdfe9f5, transparent: true, opacity: 0.9, depthWrite: false }));
  moon.scale.set(11, 11, 1); moon.position.set(-17, 17, -34); scene.add(moon);
  const moonCore = new THREE.Mesh(new THREE.CircleGeometry(1.7, 36), new THREE.MeshBasicMaterial({ color: 0xe9eef2, fog: false }));
  moonCore.position.set(-17, 17, -34.5); scene.add(moonCore);
  // Drifting fog sheets at ankle and waist height.
  const fogTex = glowTexture();
  for (let i = 0; i < 14; i++) {
    const sheet = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, color: 0xaFC2d4, transparent: true, opacity: 0.1 + Math.random() * 0.1, depthWrite: false }));
    sheet.scale.set(9 + Math.random() * 10, 2.2 + Math.random() * 1.8, 1);
    sheet.position.set((Math.random() - .5) * 30, 0.7 + Math.random() * 2.2, -14 + Math.random() * 24);
    sheet.userData.speed = 0.12 + Math.random() * 0.25;
    scene.add(sheet); fogSheets.push(sheet);
  }
  // Vines creeping down the school facade.
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x1f3d31, roughness: 1 });
  for (const vx of [-11.5, -8.2, 6.8, 10.6, 12.4]) {
    const len = 2.5 + Math.random() * 3;
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 - i * 0.02, 0), vineMat);
      leaf.position.set(vx + Math.sin(i * 1.7) * 0.35, 8.6 - (len / 7) * i, -18.72);
      leaf.scale.set(1.3, 0.8, 0.35); scene.add(leaf);
    }
  }
}

function box(w, h, d, color, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
}

function addArchitecture() {
  // Memorial monolith: abstract, not a copy of a specific real monument.
  const stone = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.82 });
  const monolith = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.25, 7.6, 7), stone);
  monolith.position.set(0, 3.8, -15.8); monolith.castShadow = true; scene.add(monolith);
  const slit = box(0.16, 5.8, 0.08, 0xe5b85c, 0, 3.7, -14.72);
  slit.material = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  box(4.8, 0.55, 2.4, 0x6d767d, 0, 0.28, -15.8);
  box(3.6, 0.42, 1.8, 0x7d868d, 0, 0.72, -15.8);

  // Archive-like buildings and colonnades framing the plaza.
  for (const side of [-1, 1]) {
    box(7.5, 5.4, 2.2, side < 0 ? 0x334154 : 0x3a3f4a, side * 13.5, 2.7, -8.5, side * -0.18);
    box(8.1, 0.45, 2.7, 0x1f2937, side * 13.5, 5.65, -8.5, side * -0.18);
    for (let i = 0; i < 5; i++) {
      const win = box(0.72, 1.05, 0.06, 0xf2cf87, side * (11.1 + i * 1.15), 2.8 + (i % 2) * 1.25, -7.32 + Math.abs(i - 2) * 0.08, side * -0.18);
      win.material = new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8fa5b5 : 0xf2cf87 });
    }
    for (let i = 0; i < 4; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 4.6, 14), stone);
      col.position.set(side * (9.8 + i * 0.15), 2.3, 1.5 - i * 3.1); col.castShadow = true; scene.add(col);
      colliders.push({x:col.position.x,z:col.position.z,r:0.55});
    }
  }
  // Low memorial wall with abstract name-plate blocks (no real names invented).
  box(11, 1.25, 0.45, 0x59636c, 0, 0.62, -13.4);
  for(let i=0;i<9;i++) colliders.push({x:-5+i*1.25,z:-13.4,r:0.75});
  colliders.push({x:0,z:-15.8,r:1.7});
  for (let i = 0; i < 18; i++) box(0.42, 0.68, 0.05, i % 4 ? 0xb8bec2 : 0xd9c48f, -4.8 + i * 0.56, 0.66, -13.15);
}

function addSchoolProps(){
  box(26,9,1.2,0x3d4149,0,4.5,-19.5);
  box(27,0.7,1.8,0x22262e,0,9.3,-19.5);
  for(let r=0;r<2;r++) for(let i=0;i<9;i++){
    const lit=(i*3+r*5)%7===0;
    const win=box(1.7,2.1,0.08,lit?0xf2cf87:0x1c2733,-10.4+i*2.6,3.1+r*3.6,-18.86);
    win.material=new THREE.MeshBasicMaterial({color:lit?0xf2cf87:0x24313f}); if(lit)flickerWindows.push(win.material);
    box(1.78,0.09,0.1,0x151a21,-10.4+i*2.6,3.1+r*3.6,-18.84);
    box(0.09,2.18,0.1,0x151a21,-10.4+i*2.6,3.1+r*3.6,-18.84);
  }
  const clockFace=new THREE.Mesh(new THREE.CylinderGeometry(0.85,0.85,0.12,32),new THREE.MeshBasicMaterial({color:0xe8dfca}));
  clockFace.rotation.x=Math.PI/2; clockFace.position.set(0,8,-18.8); scene.add(clockFace);
  box(0.07,0.62,0.06,0x22262e,0,8.18,-18.7); box(0.5,0.07,0.06,0x22262e,0.2,8,-18.7);
  const board=box(4.6,2.2,0.12,0x24352e,-12.6,2.2,-6.2,0.5);
  board.material=new THREE.MeshStandardMaterial({color:0x24352e,roughness:0.95});
  for(const [x,z,ry,txt] of [[12.6,-6.2,-0.5,'記憶'],[-12.4,2.5,0.9,'自由'],[12.4,2.5,-0.9,'真相']]){
    const poster=makeLabel(txt,'#e8dfca'); poster.scale.set(1.7,0.42,1); poster.position.set(x,2.7,z); scene.add(poster);
    box(1.5,2.1,0.08,0xcfc4a8,x,2.1,z,ry);
  }
  for(const [x,z,ry] of [[-5.6,1.8,0.15],[-5.6,-0.6,-0.1],[5.6,1.8,-0.15],[5.6,-0.6,0.1],[-3.4,-6.8,0.05],[3.4,-6.8,-0.05]]){
    colliders.push({x,z,r:0.95});
    box(1.25,0.09,0.75,0x7a6248,x,0.78,z,ry);
    box(1.1,0.5,0.6,0x5d4a36,x,0.48,z,ry);
    box(0.75,0.08,0.45,0x6b563e,x,0.45,z+0.75,ry);
    box(0.75,0.65,0.07,0x6b563e,x,0.8,z+0.98,ry);
  }
}
function addRain(){
  const count=700, pos=new Float32Array(count*6);
  for(let i=0;i<count;i++){
    const x=(Math.random()-0.5)*42, y=Math.random()*16, z=(Math.random()-0.5)*42-3;
    pos.set([x,y,z,x+0.12,y-0.55,z],i*6);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  rain=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xaec6d8,transparent:true,opacity:0.32}));
  scene.add(rain);
}

function addTreesAndBenches() {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3527, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x24453c, roughness: 1 });
  const positions = [[-11,3],[-9,-9],[10,2],[10.5,-10],[-5,7],[5.5,7],[-13,-2],[13,-3]];
  for (const [x,z] of positions) {
    colliders.push({x,z,r:0.55});
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.28,2.2,10), trunkMat);
    trunk.position.set(x,1.1,z); trunk.castShadow=true; scene.add(trunk);
    for (let i=0;i<3;i++) {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15-i*0.18,1), leafMat);
      crown.position.set(x+(i-1)*0.45,2.7+i*0.55,z+(i%2)*0.3); crown.castShadow=true; scene.add(crown);
    }
  }
  for (const [x,z,ry] of [[-4.5,4.8,.3],[4.5,4.8,-.3],[-4.8,-7.5,.15],[4.8,-7.5,-.15]]) {
    colliders.push({x,z,r:1.0});
    box(2.2,.16,.55,0x6b4b35,x,.55,z,ry); box(2.2,.14,.45,0x7a563d,x,.95,z-.22,ry);
    box(.14,.55,.5,0x333a42,x-.85,.28,z,ry); box(.14,.55,.5,0x333a42,x+.85,.28,z,ry);
  }
  [[-3,6],[3,6],[-9,-1],[9,-1],[-3,-8],[3,-8]].forEach(([x,z]) => addLamp(new THREE.Vector3(x,0,z), 0xffd98a, 0.28));
}

function addLamp(pos, color, intensity) {
  colliders.push({x:pos.x,z:pos.z,r:0.32});
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.09,2.5,10), new THREE.MeshStandardMaterial({color:0x222b36,roughness:.7}));
  pole.position.copy(pos).add(new THREE.Vector3(0,1.25,0)); pole.castShadow=true; scene.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24,20,16), new THREE.MeshBasicMaterial({color}));
  bulb.position.copy(pos).add(new THREE.Vector3(0,2.62,0)); scene.add(bulb);
  const light = new THREE.PointLight(color, intensity * 18, 9, 1.8);
  light.position.copy(bulb.position); scene.add(light);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(2.6, 2.6, 1); glow.position.copy(bulb.position); scene.add(glow);
  lampGlows.push(glow);
  return { bulb, light, glow, base: intensity };
}

function addGate() {
  gate = new THREE.Group(); gate.position.set(120,0,-12.35);
  const mat = new THREE.MeshStandardMaterial({color:0x8b959c,roughness:.75});
  for (const x of [-1.65,1.65]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(.48,4.4,.48), mat);
    pillar.position.set(x,2.2,0); pillar.castShadow=true; gate.add(pillar);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.65,.18,12,40,Math.PI), mat);
  arch.position.y=4.35; gate.add(arch);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2.9,3.9), new THREE.MeshBasicMaterial({color:0xb9c4c9,transparent:true,opacity:.2,side:THREE.DoubleSide}));
  veil.position.y=2.1; veil.name='veil'; gate.add(veil);
  gateLight = new THREE.PointLight(0xffd98a, 4, 10, 1.7); gateLight.position.set(0,2.8,1); gate.add(gateLight);
  scene.add(gate);
  const label = makeLabel('記憶之門・完成三站後開啟', '#f3ead9');
  label.position.set(120,5.55,-12.35); scene.add(label);
}

function addParticles() {
  const count = 260, pos = new Float32Array(count*3);
  for (let i=0;i<count;i++) {
    const r = Math.sqrt(Math.random())*17, a = Math.random()*Math.PI*2;
    pos[i*3]=Math.cos(a)*r; pos[i*3+1]=0.4+Math.random()*5.2; pos[i*3+2]=Math.sin(a)*r-3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  particles = new THREE.Points(geo, new THREE.PointsMaterial({color:0xffdf9e,size:.075,transparent:true,opacity:.72,depthWrite:false}));
  scene.add(particles);
}

function makeLabel(text, color) {
  const c=document.createElement('canvas'); c.width=768; c.height=128;
  const x=c.getContext('2d');
  x.fillStyle='rgba(18,27,39,.78)'; roundRect(x,54,22,660,82,41); x.fill();
  x.strokeStyle='rgba(243,234,217,.55)'; x.lineWidth=3; roundRect(x,54,22,660,82,41); x.stroke();
  x.fillStyle=color; x.font='700 42px "Noto Sans TC",sans-serif'; x.textAlign='center'; x.textBaseline='middle';
  x.fillText(text,384,65);
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sp.scale.set(4.4,.73,1); return sp;
}
function roundRect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}

function makeSprite(type,w,h){
  if(CHARACTER_IMAGES[type]){
    // 2.5D relief: sprite texture on a subdivided plane displaced by a
    // depth map derived from the silhouette, so the character has volume.
    const loader=new THREE.TextureLoader();
    const tex=loader.load(`assets/${type}.png`); tex.colorSpace=THREE.SRGBColorSpace;
    const depth=loader.load(`assets/${type}-depth.png`);
    const ASPECT={player:0.681,archivist:0.489,teacher:0.543,aunt:0.538,dove:0.784};
    const geo=new THREE.PlaneGeometry(h*(ASPECT[type]||0.6),h,56,72);
    const mat=new THREE.MeshStandardMaterial({
      map:tex, displacementMap:depth, displacementScale:0.1, displacementBias:-0.02,
      transparent:true, alphaTest:0.42, side:THREE.DoubleSide, roughness:0.85, metalness:0,
      emissive:0xffffff, emissiveMap:tex, emissiveIntensity:0.62
    });
    const mesh=new THREE.Mesh(geo,mat); mesh.castShadow=true;
    const group=new THREE.Group(); group.add(mesh); group.userData.isCharacter=true;
    characterMeshes.push(group); return group;
  }
  const c=document.createElement('canvas'); c.width=320; c.height=400;
  drawCharacter(c.getContext('2d'),320,400,type);
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sp.scale.set(w,h,1); return sp;
}


function drawBow(x,cx,cy,s,color){
  x.fillStyle=color;
  x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx-s,cy-s*.62); x.lineTo(cx-s,cy+s*.62); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+s,cy-s*.62); x.lineTo(cx+s,cy+s*.62); x.closePath(); x.fill();
  x.beginPath(); x.arc(cx,cy,s*.3,0,Math.PI*2); x.fill();
  x.strokeStyle='rgba(23,21,26,.25)'; x.lineWidth=2;
  x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx-s,cy-s*.62); x.moveTo(cx,cy); x.lineTo(cx+s,cy-s*.62); x.stroke();
}

function drawCharacter(x,w,h,type){
  x.clearRect(0,0,w,h); x.save(); x.translate(w/2,h/2); x.scale(w/320,h/400);
  x.fillStyle='rgba(0,0,0,.24)'; x.beginPath(); x.ellipse(0,172,74,17,0,0,Math.PI*2); x.fill();
  if(type==='dove'){
    x.fillStyle='#f7f1e3'; x.beginPath(); x.ellipse(0,28,76,52,-.25,0,Math.PI*2); x.fill();
    x.beginPath(); x.ellipse(62,-28,38,34,0,0,Math.PI*2); x.fill();
    x.fillStyle='#e7dcc4'; x.beginPath(); x.moveTo(-18,8); x.quadraticCurveTo(-112,-74,-128,18); x.quadraticCurveTo(-70,42,-18,48); x.fill();
    x.fillStyle='#d9c9a8'; x.beginPath(); x.moveTo(-62,48); x.lineTo(-138,92); x.lineTo(-42,84); x.fill();
    x.fillStyle='#e5a33c'; x.beginPath(); x.moveTo(96,-30); x.lineTo(132,-18); x.lineTo(96,-8); x.fill();
    x.fillStyle='#263444'; x.beginPath(); x.arc(70,-38,6,0,Math.PI*2); x.fill();
    x.strokeStyle='#8a641d'; x.lineWidth=5; x.beginPath(); x.arc(8,88,34,0,Math.PI*2); x.stroke();
    const glow=x.createRadialGradient(8,88,2,8,88,48); glow.addColorStop(0,'rgba(255,223,158,.95)'); glow.addColorStop(1,'rgba(255,223,158,0)');
    x.fillStyle=glow; x.beginPath(); x.arc(8,88,48,0,Math.PI*2); x.fill();
    x.fillStyle='#ffcf70'; x.beginPath(); x.ellipse(8,88,11,20,0,0,Math.PI*2); x.fill();
    x.restore(); return;
  }
  // Chibi style after the reference image: huge head, giant black eyes,
  // long hair, tiny body, black-and-white palette with a muted red accent.
  const P={
    player:{hair:'#17151a',hairHi:'#3a3542',skin:'#fff1e6',top:'#f4f1ea',bottom:'#23202a',accent:'#17151a',ribbon:'#ffffff'},
    archivist:{hair:'#4a3a30',hairHi:'#6d5747',skin:'#ffe9d6',top:'#c9b491',bottom:'#3a332c',accent:'#a83a32',ribbon:'#e5b85c'},
    teacher:{hair:'#1d1d22',hairHi:'#3c3c46',skin:'#ffe3c8',top:'#2c313c',bottom:'#1e222b',accent:'#b9c4c9',ribbon:'#a83a32'},
    aunt:{hair:'#c9c9c9',hairHi:'#e6e6e6',skin:'#ffe9d6',top:'#5d3a3e',bottom:'#40383b',accent:'#d98c7a',ribbon:'#d98c7a'}
  }[type];
  P.top = type==='archivist' ? '#c9b491' : P.top;
  const longHair = type==='player' || type==='aunt';
  // back hair mass
  x.fillStyle=P.hair;
  x.beginPath();
  x.moveTo(-88,-118);
  x.quadraticCurveTo(-104,30,-78,150);
  x.quadraticCurveTo(-52,118,-46,60);
  x.lineTo(46,60);
  x.quadraticCurveTo(52,118,78,150);
  x.quadraticCurveTo(104,30,88,-118);
  x.quadraticCurveTo(0,-188,-88,-118);
  x.closePath(); x.fill();
  if(type==='teacher'||type==='archivist'){
    // shorter hair: cover lower back-hair with background-independent trim
    x.save(); x.globalCompositeOperation='destination-out';
    x.beginPath(); x.ellipse(0,168,92,86,0,0,Math.PI*2); x.fill(); x.restore();
    x.fillStyle='rgba(0,0,0,.20)'; x.beginPath(); x.ellipse(0,176,66,14,0,0,Math.PI*2); x.fill();
  }
  // tiny body: school uniform / outfit
  x.fillStyle=P.bottom;
  x.beginPath(); x.moveTo(-40,92); x.lineTo(40,92); x.lineTo(52,148); x.lineTo(-52,148); x.closePath(); x.fill(); // skirt / trousers block
  x.fillStyle=P.skin; roundRect(x,-30,146,20,26,8); x.fill(); roundRect(x,11,146,20,26,8); x.fill();
  x.fillStyle='#17151a'; x.beginPath(); x.ellipse(-20,176,19,8,0,0,Math.PI*2); x.ellipse(21,176,19,8,0,0,Math.PI*2); x.fill();
  x.fillStyle=P.top;
  x.beginPath(); x.moveTo(-44,38); x.quadraticCurveTo(0,24,44,38); x.lineTo(40,96); x.quadraticCurveTo(0,106,-40,96); x.closePath(); x.fill();
  // arms
  x.strokeStyle=P.top; x.lineWidth=21; x.lineCap='round';
  x.beginPath(); x.moveTo(-40,48); x.quadraticCurveTo(-64,78,-56,108); x.stroke();
  x.beginPath(); x.moveTo(40,48); x.quadraticCurveTo(64,74,56,104); x.stroke();
  x.fillStyle=P.skin; x.beginPath(); x.arc(-55,113,11,0,Math.PI*2); x.arc(55,109,11,0,Math.PI*2); x.fill();
  if(type==='player'){
    // sailor collar + chest ribbon
    x.fillStyle='#23202a'; x.beginPath(); x.moveTo(-34,34); x.lineTo(0,66); x.lineTo(34,34); x.lineTo(40,52); x.lineTo(0,84); x.lineTo(-40,52); x.closePath(); x.fill();
    drawBow(x,0,72,17,'#ffffff');
    x.strokeStyle='#c9c2b4'; x.lineWidth=3; x.beginPath(); x.moveTo(-46,140); x.lineTo(46,140); x.stroke();
  } else if(type==='archivist'){
    x.fillStyle='#f4ead2'; roundRect(x,30,78,46,58,4); x.fill();
    x.strokeStyle='#a83a32'; x.lineWidth=4; x.strokeRect(38,88,30,38);
    x.fillStyle='#263444'; x.font='700 22px serif'; x.textAlign='center'; x.fillText('檔',53,115);
    drawBow(x,0,58,13,P.ribbon);
  } else if(type==='teacher'){
    x.fillStyle='#f4f1ea'; x.beginPath(); x.moveTo(-14,34); x.lineTo(0,58); x.lineTo(14,34); x.lineTo(18,92); x.lineTo(-18,92); x.closePath(); x.fill();
    x.fillStyle=P.ribbon; x.beginPath(); x.moveTo(0,44); x.lineTo(8,58); x.lineTo(4,88); x.lineTo(-4,88); x.lineTo(-8,58); x.closePath(); x.fill();
    x.fillStyle='#7a2e2a'; roundRect(x,-84,82,50,38,4); x.fill();
    x.fillStyle='#f4ead2'; roundRect(x,-79,87,40,28,2); x.fill();
  } else {
    x.strokeStyle=P.accent; x.lineWidth=11; x.beginPath(); x.moveTo(-26,40); x.quadraticCurveTo(0,60,26,40); x.stroke();
    drawBow(x,0,62,14,P.ribbon);
    x.strokeStyle='#5b4232'; x.lineWidth=6; x.beginPath(); x.moveTo(58,96); x.lineTo(68,172); x.stroke();
  }
  // giant head
  x.fillStyle=P.skin;
  x.beginPath(); x.ellipse(0,-52,86,78,0,0,Math.PI*2); x.fill();
  // bangs
  x.fillStyle=P.hair;
  x.beginPath();
  x.moveTo(-88,-66);
  x.quadraticCurveTo(-92,-150,0,-156);
  x.quadraticCurveTo(92,-150,88,-66);
  x.lineTo(70,-66); x.lineTo(66,-104); x.lineTo(52,-66);
  x.lineTo(38,-66); x.lineTo(34,-108); x.lineTo(20,-66);
  x.lineTo(6,-66); x.lineTo(2,-110); x.lineTo(-12,-66);
  x.lineTo(-26,-66); x.lineTo(-30,-106); x.lineTo(-44,-66);
  x.lineTo(-58,-66); x.lineTo(-62,-100); x.lineTo(-74,-66);
  x.closePath(); x.fill();
  // hair shine
  x.strokeStyle=P.hairHi; x.lineWidth=7; x.lineCap='round'; x.globalAlpha=.75;
  x.beginPath(); x.arc(-24,-104,58,Math.PI*1.12,Math.PI*1.48); x.stroke();
  x.beginPath(); x.arc(30,-104,54,Math.PI*1.55,Math.PI*1.86); x.stroke();
  x.globalAlpha=1;
  // side hair strands over shoulders
  x.fillStyle=P.hair;
  x.beginPath(); x.moveTo(-88,-70); x.quadraticCurveTo(-96,40,-72,longHair?128:66); x.quadraticCurveTo(-58,40,-62,-58); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(88,-70); x.quadraticCurveTo(96,40,72,longHair?128:66); x.quadraticCurveTo(58,40,62,-58); x.closePath(); x.fill();
  if(type==='aunt'||type==='archivist'){
    x.beginPath(); x.arc(0,-152,27,0,Math.PI*2); x.fill(); // bun
  }
  if(type==='player'){
    drawBow(x,76,-112,26,'#ffffff');
    // bunny hairpin
    x.fillStyle='#ffffff';
    x.beginPath(); x.ellipse(82,-58,15,13,0,0,Math.PI*2); x.fill();
    x.beginPath(); x.ellipse(74,-76,5,11,-.2,0,Math.PI*2); x.ellipse(90,-76,5,11,.2,0,Math.PI*2); x.fill();
    x.fillStyle='#17151a'; x.beginPath(); x.arc(77,-59,2.2,0,Math.PI*2); x.arc(87,-59,2.2,0,Math.PI*2); x.fill();
    x.strokeStyle='#ffffff'; x.lineWidth=4;
    x.beginPath(); x.moveTo(58,-84); x.lineTo(84,-74); x.moveTo(58,-72); x.lineTo(84,-64); x.stroke();
  }
  // giant black eyes with white highlights
  for(const ex of [-40,40]){
    x.fillStyle='#100e13';
    x.beginPath(); x.ellipse(ex,-26,25,32,0,0,Math.PI*2); x.fill();
    x.fillStyle='#ffffff';
    x.beginPath(); x.arc(ex-6,-40,11,0,Math.PI*2); x.fill();
    x.globalAlpha=.85; x.beginPath(); x.arc(ex+9,-12,5,0,Math.PI*2); x.fill(); x.globalAlpha=1;
    x.strokeStyle='#100e13'; x.lineWidth=7; x.lineCap='round';
    x.beginPath(); x.arc(ex,-34,27,Math.PI*1.08,Math.PI*1.92); x.stroke();
  }
  if(type==='teacher'||type==='archivist'){
    x.strokeStyle='#2b2b33'; x.lineWidth=4.5;
    x.beginPath(); x.arc(-40,-26,31,0,Math.PI*2); x.arc(40,-26,31,0,Math.PI*2); x.moveTo(-9,-30); x.lineTo(9,-30); x.stroke();
  }
  // blush + tiny mouth
  x.fillStyle='rgba(244,150,160,.5)';
  x.beginPath(); x.ellipse(-62,4,15,9,0,0,Math.PI*2); x.ellipse(62,4,15,9,0,0,Math.PI*2); x.fill();
  x.strokeStyle='#9a4a4a'; x.lineWidth=4; x.lineCap='round';
  x.beginPath(); x.moveTo(-6,16); x.lineTo(0,11); x.lineTo(6,16); x.stroke();
  x.restore();
}

function drawPortrait(type){
  const c=$('portrait'), x=c.getContext('2d');
  const img=CHARACTER_IMAGES[type];
  if(img && img.complete && img.naturalWidth){
    x.clearRect(0,0,c.width,c.height);
    const scale=Math.min(c.width/img.naturalWidth,c.height/img.naturalHeight);
    const w=img.naturalWidth*scale, h=img.naturalHeight*scale;
    x.drawImage(img,(c.width-w)/2,c.height-h,w,h);
    return;
  }
  if(img && !img.complete){ img.onload=()=>drawPortrait(type); }
  drawCharacter(x,c.width,c.height,type);
}

function bindUI(){
  $('startBtn').addEventListener('click', startGame);
  $('howBtn').addEventListener('click',()=>$('howPanel').classList.remove('hidden'));
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).classList.add('hidden')));
  $('talkBtn').addEventListener('click', ()=>interact());
  $('hintBtn').addEventListener('click', useHint);
  $('nextBtn').addEventListener('click', ()=>{ if(skipType()) return; playPage(); nextDialogue(); });
  $('restartBtn').addEventListener('click',()=>location.reload());
  $('fontBtn').addEventListener('click',()=>{
    document.body.classList.toggle('large-text');
    $('fontBtn').setAttribute('aria-pressed',document.body.classList.contains('large-text'));
  });
  $('rainBtn').addEventListener('click',()=>{
    if(rain) rain.visible=!rain.visible;
    $('rainBtn').textContent=rain&&rain.visible?'🌧️':'☁️';
    $('rainBtn').setAttribute('aria-pressed',rain&&!rain.visible);
  });
  $('muteBtn').addEventListener('click',()=>{
    muted=!muted;
    $('muteBtn').textContent=muted?'🔇':'🔊';
    $('muteBtn').setAttribute('aria-label',muted?'開啟聲音':'靜音');
    if(rainNode) rainNode.gain.gain.value=muted?0:.05;
    if(!muted) ensureAudio();
  });
  addEventListener('keydown',e=>{
    keys.add(e.key.toLowerCase());
    if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault();
    if(e.key.toLowerCase()==='e' && state.scene==='explore') interact();
    if((state.dialogueMode==='question'||state.dialogueMode==='choice') && ['1','2','3','4'].includes(e.key)) {
      const btn=document.querySelectorAll('.option')[Number(e.key)-1]; if(btn) btn.click();
    }
    if(e.key==='Enter' && !$('nextBtn').classList.contains('hidden')){ if(!skipType()) nextDialogue(); }
  });
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  bindJoystick();
}

function bindJoystick(){
  const joyEl=$('joystick'), stick=$('stick'); let id=null;
  const set=(e)=>{
    const r=joyEl.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
    let dx=e.clientX-cx, dy=e.clientY-cy; const len=Math.hypot(dx,dy), max=38;
    if(len>max){dx=dx/len*max;dy=dy/len*max;}
    stick.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
    joy.x=dx/max; joy.y=dy/max;
  };
  joyEl.addEventListener('pointerdown',e=>{id=e.pointerId;joy.active=true;joyEl.setPointerCapture(id);set(e);});
  joyEl.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e);});
  const end=e=>{if(e.pointerId!==id)return;id=null;joy={x:0,y:0,active:false};stick.style.transform='translate(-50%,-50%)';};
  joyEl.addEventListener('pointerup',end); joyEl.addEventListener('pointercancel',end);
}

async function transition(fn){
  $('fade').classList.add('on'); await wait(560); fn(); await wait(80); $('fade').classList.remove('on');
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

function startGame(){
  if(!state.questions.length){toast('題庫還在載入，請稍等一下。');return;}
  ensureAudio(); playTone([392,523.25],.16,'sine',.05);
  transition(()=>{
    state.scene='explore'; state.startedAt=Date.now();
    $('opening').classList.add('hidden'); $('hud').classList.remove('hidden');
    if(matchMedia('(pointer:coarse)').matches) $('joystick').classList.remove('hidden');
    updateHUD(); $('inventory').classList.remove('hidden'); showChapter(0);
  });
}

function interact(){
  if(!state.nearTarget) return;
  if(state.nearTarget==='gate') openGate(); else openStation(state.nearTarget);
}

function openStation(id){
  const station=stationObjects.find(s=>s.id===id);
  if(!station || state.completed.has(id)) return;
  state.currentStation=station;
  state.currentQueue=[...state.stationQuestions.get(id)];
  startDialogueSequence(station, station.lines);
}

function openGate(){
  if(!state.gateUnlocked){toast('記憶之門還被霧封著，先完成三位提問者的問題。');return;}
  const remaining=shuffle(state.questions.filter(q=>!state.usedIds.has(q.id))).slice(0,4);
  remaining.forEach(q=>state.usedIds.add(q.id));
  state.currentStation={id:'gate',key:'dove',name:'小燈',role:'提示角色・記憶之門守望者',place:'記憶之門',
    intro:'三盞燈都亮了。最後四題，不只是考記憶，也考你能不能分辨證據、理解紀念與轉型正義。',
    lines:[
      {who:'npc', text:'小恩，妳走到了這裡。檔案室、教室、禮堂……三盞燈都亮了。'},
      {who:'player', text:'可是霧還沒有散。門後面，到底還有什麼？'},
      {choice:[
        {label:'「我準備好面對真相了。」', response:'很好。真相不會因為被看見就消失，它只會變得更清楚。'},
        {label:'「我有點害怕……」', response:'害怕很正常。帶著害怕往前走，才是勇敢。'}
      ]},
      {who:'npc', text:'最後四題，不只是考記憶，也考你能不能分辨證據、理解紀念與轉型正義。'}
    ],
    done:'門開了。',correct:'燈光穩住了。',wrong:'霧又靠近了一點，但解說會幫你找到方向。'};
  state.currentQueue=remaining;
  dove.visible=true; doveTarget=player.position.clone().add(new THREE.Vector3(1.5,2.1,-1));
  startDialogueSequence(state.currentStation, state.currentStation.lines);
}


function startDialogueSequence(speaker, lines){
  state.currentStation = speaker;
  state.dialogueQueue = [...lines];
  showNextLine();
}
function showNextLine(){
  const line = state.dialogueQueue[0];
  if(!line){ showQuestion(); return; }
  if(line.choice){
    state.scene='dialogue'; state.dialogueMode='choice';
    $('dialogue').classList.remove('hidden'); $('nearPrompt').classList.add('hidden'); $('talkBtn').classList.add('hidden');
    $('speakerRole').textContent=PLAYER.role; $('speakerName').textContent=PLAYER.name; drawPortrait('player');
    $('questionMeta').textContent=state.currentStation.place||'';
    typeText('（我該怎麼回答……）');
    $('hintBox').classList.add('hidden'); $('feedback').className='feedback hidden';
    $('hintBtn').classList.add('hidden'); $('nextBtn').classList.add('hidden');
    $('options').innerHTML='';
    line.choice.forEach((c,i)=>{
      const b=document.createElement('button'); b.type='button'; b.className='option';
      b.innerHTML=`<b>${i+1}</b>${escapeHtml(c.label)}`;
      b.addEventListener('click',()=>{
        playTone([523.25,659.25],.12,'sine',.04);
        state.dialogueQueue = [{who:'player',text:c.label},{who:'npc',text:c.response},...state.dialogueQueue.slice(1)];
        showNextLine();
      });
      $('options').appendChild(b);
    });
    return;
  }
  const speaker = line.who==='player' ? PLAYER : state.currentStation;
  const last = state.dialogueQueue.length===1;
  showDialogue(speaker,'line',line.text,last?'開始回答':'繼續');
  $('questionMeta').textContent=state.currentStation.place||'';
}

function typeText(text){
  clearInterval(typeTimer); typeFullText=text;
  const el=$('dialogueText'); el.textContent='';
  let i=0;
  typeTimer=setInterval(()=>{
    i++; el.textContent=text.slice(0,i);
    if(i>=text.length) clearInterval(typeTimer);
  },24);
}
function skipType(){
  if($('dialogueText').textContent.length<typeFullText.length){
    clearInterval(typeTimer); $('dialogueText').textContent=typeFullText; return true;
  }
  return false;
}
function showDialogue(speaker,mode,text,nextLabel='繼續'){
  state.scene='dialogue'; state.dialogueMode=mode;
  $('dialogue').classList.remove('hidden'); $('nearPrompt').classList.add('hidden'); $('talkBtn').classList.add('hidden');
  $('speakerRole').textContent=speaker.role; $('speakerName').textContent=speaker.name;
  typeText(text); $('questionMeta').textContent=speaker.place||'';
  $('options').innerHTML=''; $('feedback').className='feedback hidden'; $('hintBox').classList.add('hidden');
  $('hintBtn').classList.add('hidden'); $('nextBtn').textContent=nextLabel; $('nextBtn').classList.remove('hidden');
  drawPortrait(speaker.key);
}

function showQuestion(){
  const q=state.currentQueue[0]; state.currentQuestion=q; state.dialogueMode='question'; state.hintUsedForQuestion=false;
  const s=state.currentStation;
  $('speakerRole').textContent=s.role; $('speakerName').textContent=s.name; drawPortrait(s.key);
  $('questionMeta').textContent=`第 ${state.answered+1} / 10 題・${q.category}`;
  typeText(q.question);
  $('hintBox').classList.add('hidden'); $('feedback').className='feedback hidden';
  $('hintBtn').classList.remove('hidden'); $('hintBtn').disabled=false; $('nextBtn').classList.add('hidden');
  const opts=shuffle(q.options.map((text,i)=>({text,correct:i===q.answer})));
  $('options').innerHTML='';
  opts.forEach((opt,i)=>{
    const b=document.createElement('button'); b.type='button'; b.className='option'; b.dataset.correct=opt.correct;
    b.innerHTML=`<b>${i+1}</b>${escapeHtml(opt.text)}`;
    b.addEventListener('click',()=>answer(opt.correct,b));
    $('options').appendChild(b);
  });
}

function answer(correct,btn){
  if(state.dialogueMode!=='question') return;
  state.dialogueMode='feedback'; state.answered++;
  const q=state.currentQuestion, s=state.currentStation;
  document.querySelectorAll('.option').forEach(b=>{b.disabled=true;if(b.dataset.correct==='true')b.classList.add('correct');});
  if(!correct) btn.classList.add('wrong');
  $('hintBtn').disabled=true;
  if(correct){
    state.correct++; state.score+=10; flash('good'); playTone([659.25,783.99,1046.5],.18,'sine',.07);
    burstLight();
  }else{
    state.score=Math.max(0,state.score-5); state.missed.push(q); flash('bad'); playTone([220,174.61],.28,'triangle',.07);
  }
  scene.fog.density=clamp(0.026-state.completed.size*0.003-state.score*0.0001+(correct?0:0.003),0.01,0.036);
  const fb=$('feedback'); fb.className=`feedback ${correct?'good':'bad'}`;
  fb.innerHTML=`<b>${correct?'答對了，記憶之光 +10。':'答錯了，記憶之光 −5，霧變濃了。'}</b><br>${escapeHtml(correct?s.correct:s.wrong)}<br>${escapeHtml(q.explanation)}<br><small>資料來源：${sourceLink(q.source)}</small>`;
  $('nextBtn').textContent=state.currentQueue.length>1?'下一題':'完成這一站';
  $('nextBtn').classList.remove('hidden'); updateHUD();
}

function answerCurrentForTest(correct=true){
  const btn=[...document.querySelectorAll('.option')].find(b=>(b.dataset.correct==='true')===correct);
  if(btn) btn.click(); return !!btn;
}

function useHint(){
  if(state.dialogueMode!=='question'||state.hintUsedForQuestion)return;
  state.hintUsedForQuestion=true; state.hints++; state.score=Math.max(0,state.score-2);
  $('hintText').textContent=state.currentQuestion.hint;
  $('hintBox').classList.remove('hidden'); $('hintBtn').disabled=true;
  drawPortrait('dove'); $('speakerName').textContent='小燈'; $('speakerRole').textContent='提示角色・白鴿提燈者';
  dove.visible=true; doveTarget=player.position.clone().add(new THREE.Vector3(1.6,2.2,-.8));
  playTone([880,1174.66],.14,'sine',.045); updateHUD();
}

function nextDialogue(){
  if(state.dialogueMode==='line'){state.dialogueQueue.shift();showNextLine();return;}
  if(state.dialogueMode==='intro'){showQuestion();return;}
  if(state.dialogueMode==='feedback'){
    state.currentQueue.shift();
    if(state.currentQueue.length){showQuestion();return;}
    const s=state.currentStation;
    if(s.id==='gate'){finishGame();return;}
    state.completed.add(s.id);
    const obj=stationObjects.find(o=>o.id===s.id);
    obj.ring.material.opacity=.95; obj.lamp.light.intensity=34; obj.lamp.bulb.material.color.set(0xffe2a0);
    showDialogue(s,'stationDone',s.done,'回到校園'); updateHUD(); return;
  }
  if(state.dialogueMode==='stationDone'){
    $('dialogue').classList.add('hidden'); state.scene='explore'; state.dialogueMode='idle';
    if(state.completed.size===3 && !state.gateUnlocked){
      state.gateUnlocked=true; gate.getObjectByName('veil').material.opacity=.05; gateLight.intensity=28;
      $('objective').textContent='第四章：前往中央記憶之門'; advanceChapter();
      toast('三盞燈都亮了，中央的「記憶之門」已經開啟。'); playTone([523.25,659.25,783.99,1046.5],.3,'sine',.07); burstLight(); flash('good');
    } else {
      const next=STATIONS.find(s=>!state.completed.has(s.id));
      $('objective').textContent=`走向${next.place.split('・')[0]}`;
      advanceChapter();
    }
  }
}

function finishGame(){
  const success=state.score>=60;
  transition(()=>{
    $('dialogue').classList.add('hidden'); $('hud').classList.add('hidden'); $('joystick').classList.add('hidden');
    state.scene='ending';
    scene.background.set(success?0x8fa8b8:0x141d29);
    scene.fog.color.set(success?0xa9bcc2:0x1b2735); scene.fog.density=success?0.008:0.042;
    stationObjects.forEach(o=>{o.lamp.light.intensity=success?42:8;});
    gateLight.intensity=success?45:5;
    $('endingEyebrow').textContent=success?'成功結局・霧散之後':'失敗結局・霧還沒有散';
    $('endingTitle').textContent=success?'燈，亮回來了':'還需要再聽一次';
    $('endingText').textContent=success
      ?'晨光落在紀念牆上。小恩把紙條放回石碑前，背面多了一行字：「我會記得，也會查證；我會聽見，也會守護。」三位提問者站在燈下，沒有消失——因為被記得的故事，會繼續陪下一個人走過校園。'
      :'霧重新蓋住校園，紙條上的字變得模糊。林老師的聲音從遠處傳來：「沒關係，歷史本來就不能只靠猜。回去看看錯過的概念，再走一次。」失敗不是結束，而是提醒你：理解需要證據，也需要耐心。';
    $('finalScore').textContent=state.score;
    $('finalCorrect').textContent=`${state.correct} / 10`;
    $('finalHints').textContent=state.hints;
    $('endingQuote').textContent=success?'「記得，不是為了仇恨；是為了讓民主與人權不再被霧遮住。」':'「當人們願意查證與傾聽，霧就開始退了。」';
    const review=$('reviewBox');
    const summary=`<h3>這一趟的學習重點</h3><ul>
      <li><b>事件的起點</b>：1947 年的衝突有導火線，也有長期累積的民怨；理解歷史要看證據與脈絡。</li>
      <li><b>噤聲的形成</b>：鎮壓、戒嚴與白色恐怖讓恐懼進入日常，沉默因此持續數十年。</li>
      <li><b>平反與轉型正義</b>：解嚴後，紀念、檔案開放與平反讓真相有地方安放，也守護民主與人權。</li></ul>`;
    if(state.missed.length){
      review.innerHTML=summary+`<h3>這次還沒看清的概念</h3><ul>${state.missed.map(q=>`<li><b>${escapeHtml(q.category)}</b>：${escapeHtml(q.explanation)}</li>`).join('')}</ul>`;
    }else review.innerHTML=summary+'<h3>十題全數答對</h3><p>你不只記得日期，也理解了證據、噤聲與轉型正義之間的關係。</p>';
    $('ending').classList.remove('hidden');
    playTone(success?[523.25,659.25,783.99,1046.5]:[329.63,261.63,196],.3,'sine',.06);
  });
}

function updateHUD(){
  $('score').textContent=state.score; $('progress').textContent=`${state.answered} / 10`;
  STATIONS.forEach(s=>$(`stamp${s.id}`).classList.toggle('done',state.completed.has(s.id)));
}

function flash(kind){const f=$('flash');f.className='';void f.offsetWidth;f.className=`${kind} show`;}
function burstLight(){particles.material.opacity=1;particles.material.size=.13;setTimeout(()=>{particles.material.opacity=.72;particles.material.size=.075;},650);}
let toastTimer;
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),4200);}
function sourceLink(source){
  const links=[
    [/二二八|紀念館/,'http://228memorialmuseum.gov.taipei/cp.aspx?n=5FD2DBAFF988BC0B'],
    [/總統府/,'https://www.president.gov.tw/News/39851'],
    [/轉型正義|法規|條例/,'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=A0030296']
  ];
  for(const [re,url] of links) if(re.test(source)) return `<a href="${url}" target="_blank" rel="noopener">${escapeHtml(source)}</a>`;
  return escapeHtml(source);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function ensureAudio(){
  if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')audioCtx.resume();
  if(!rainNode && !muted) startRain();
}
function startRain(){
  try{
    const len=audioCtx.sampleRate*2, buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
    const data=buf.getChannelData(0); let last=0;
    for(let i=0;i<len;i++){ const white=Math.random()*2-1; last=(last+.02*white)/1.02; data[i]=last*3.2; }
    const src=audioCtx.createBufferSource(); src.buffer=buf; src.loop=true;
    const filter=audioCtx.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=900;
    const gain=audioCtx.createGain(); gain.gain.value=muted?0:.05;
    src.connect(filter).connect(gain).connect(audioCtx.destination); src.start();
    rainNode={src,gain};
  }catch(e){/* ambience is enhancement only */}
}
function playStep(){
  if(muted) return;
  try{ensureAudio();const now=audioCtx.currentTime;
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(120,now); o.frequency.exponentialRampToValueAtTime(58,now+.09);
    g.gain.setValueAtTime(.028,now); g.gain.exponentialRampToValueAtTime(.0001,now+.1);
    o.connect(g).connect(audioCtx.destination); o.start(now); o.stop(now+.11);
  }catch(e){}
}
function playPage(){
  if(muted) return;
  try{ensureAudio();const now=audioCtx.currentTime;
    const len=audioCtx.sampleRate*.12, buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
    const src=audioCtx.createBufferSource(); src.buffer=buf;
    const f=audioCtx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1800;
    const g=audioCtx.createGain(); g.gain.value=.05;
    src.connect(f).connect(g).connect(audioCtx.destination); src.start(now);
  }catch(e){}
}
function playTone(freqs,dur=.18,type='sine',vol=.05){
  if(muted) return;
  try{ensureAudio();const now=audioCtx.currentTime;
    freqs.forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=f;
      g.gain.setValueAtTime(0,now+i*dur*.72);g.gain.linearRampToValueAtTime(vol,now+i*dur*.72+.025);
      g.gain.exponentialRampToValueAtTime(.0001,now+i*dur*.72+dur);o.connect(g).connect(audioCtx.destination);
      o.start(now+i*dur*.72);o.stop(now+i*dur*.72+dur+.03);});
  }catch(e){/* audio is enhancement only */}
}

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05), t=clock.elapsedTime;
  if(state.scene==='explore') updatePlayer(dt);
  const nextStation = STATIONS.find(s=>!state.completed.has(s.id));
  stationObjects.forEach((o,i)=>{
    o.sprite.position.y=1.35+Math.sin(t*1.7+i*1.8)*.055;
    const breathe=1+Math.sin(t*2+i*1.8)*.012;
    o.sprite.scale.set(breathe,breathe,1);
    o.ring.scale.setScalar(1+Math.sin(t*2.4+i)*.045);
    o.ring.material.opacity=state.completed.has(o.id)?.95:.42+Math.sin(t*2.4+i)*.16;
    const isNext = nextStation && o.id===nextStation.id && state.scene==='explore';
    o.bubble.visible = !!isNext;
    const distToPlayer = Math.hypot(player.position.x-o.pos.x, player.position.z-o.pos.z);
    const labelTarget = state.scene!=='explore' ? 0 : (state.completed.has(o.id) || isNext || distToPlayer<7) ? 1 : 0.12;
    o.label.material.opacity += (labelTarget-o.label.material.opacity)*.05;
    if(isNext) o.bubble.position.y = 3.0 + Math.abs(Math.sin(t*3.2))*.22;
  });
  if(objectivePillar){
    const target = state.completed.size===3 ? new THREE.Vector3(120,0,-11.6)
      : nextStation ? nextStation.pos : null;
    objectivePillar.visible = !!target && state.scene==='explore';
    if(target){
      objectivePillar.position.x += (target.x-objectivePillar.position.x)*.06;
      objectivePillar.position.z += (target.z-objectivePillar.position.z)*.06;
      objectivePillar.material.opacity = .16+Math.sin(t*2.6)*.06;
      objectivePillar.rotation.y = t*.7;
    }
  }
  fogSheets.forEach((sheet,i)=>{
    sheet.position.x += sheet.userData.speed*dt;
    if(sheet.position.x>20) sheet.position.x=-20;
    sheet.material.opacity = .1+Math.sin(t*.4+i*1.3)*.045;
  });
  puddleRipples.forEach(r=>{
    const ph=((t*.55)+r.userData.phase)%1;
    r.scale.setScalar(.5+ph*2.4);
    r.material.opacity=.34*(1-ph);
  });
  flickerWindows.forEach((m,i)=>{
    const v=.86+Math.sin(t*7+i*2.4)*.05+Math.sin(t*23+i)*.04;
    m.color.setRGB(.95*v,.81*v,.53*v);
  });
  lampGlows.forEach((g,i)=>{ const s=2.6+Math.sin(t*5+i*1.7)*.14; g.scale.set(s,s,1); });
  const walking = state.scene==='explore'&&isMoving();
  player.position.y=1.28+(walking?Math.abs(Math.sin(t*9))*.1:Math.sin(t*1.8)*.025);
  player.rotation.z = walking ? Math.sin(t*9)*.045 : player.rotation.z*.9;
  const squash = walking ? 1+Math.sin(t*18)*.02 : 1;
  player.scale.set(facing,squash,1);
  if(playerShadow){
    playerShadow.position.x=player.position.x;
    playerShadow.position.z=player.position.z+.12;
    const sh=1-(player.position.y-1.28)*.7;
    playerShadow.scale.set(sh,sh*.42,1);
  }
  if(walking){
    stepTimer-=dt;
    if(stepTimer<=0){ stepTimer=.34; playStep(); }
  }
  if(dove.visible&&doveTarget)dove.position.lerp(doveTarget,.045);
  dove.position.y+=Math.sin(t*3)*.0018;
  particles.rotation.y=t*.018; if(rain){rain.position.y=-(t*7%16); rain.position.x=Math.sin(t*.7)*.4;} particles.position.y=Math.sin(t*.45)*.12;
  const target=player.position.clone(); target.y=1.15;
  const desired=new THREE.Vector3(player.position.x,9,player.position.z+9);
  if(state.scene==='opening'||state.scene==='ending')desired.set(Math.sin(t*.08)*3,7.8,15.5);
  camera.position.lerp(desired,.045); camera.lookAt(target.x,1.15,target.z-2.2);
  for(const m of characterMeshes){
    m.rotation.y=Math.atan2(camera.position.x-m.position.x,camera.position.z-m.position.z);
  }
  renderer.render(scene,camera);
}

function isMoving(){return keys.size>0||Math.hypot(joy.x,joy.y)>.18;}
function updatePlayer(dt){
  let x=0,z=0;
  if(keys.has('a')||keys.has('arrowleft'))x-=1;
  if(keys.has('d')||keys.has('arrowright'))x+=1;
  if(keys.has('w')||keys.has('arrowup'))z-=1;
  if(keys.has('s')||keys.has('arrowdown'))z+=1;
  x+=joy.x; z+=joy.y;
  const len=Math.hypot(x,z);
  if(len>.12){
    const speed=5.4*dt/Math.max(1,len);
    player.position.x+=x*speed; player.position.z+=z*speed;
    const cx=Math.round(player.position.x/60)*60, P=player.position;
    P.x=clamp(P.x,cx-21,cx+21); P.z=clamp(P.z,-19,13);
    for(const w of walls){const dx=P.x-w.x,dz=P.z-w.z,ox=w.w/2+.4-Math.abs(dx),oz=w.d/2+.4-Math.abs(dz);
      if(ox>0&&oz>0){if(ox<oz)P.x+=Math.sign(dx)*ox;else P.z+=Math.sign(dz)*oz;}}
    for(const c of colliders){
      const dx=player.position.x-c.x, dz=player.position.z-c.z;
      const d=Math.hypot(dx,dz), min=c.r+0.42;
      if(d>0.001 && d<min){
        player.position.x=c.x+dx/d*min;
        player.position.z=c.z+dz/d*min;
      }
    }
    if(Math.abs(x)>.25) facing = x<0 ? -1 : 1;
  }
  let near=null,best=3.25;
  for(const o of stationObjects){
    if(state.completed.has(o.id))continue;
    const d=player.position.distanceTo(o.pos); if(d<best){best=d;near=o.id;}
  }
  const gateDist=player.position.distanceTo(new THREE.Vector3(120,0,-11.2));
  if(state.completed.size===3&&gateDist<3.1)near='gate';
  if(near!==state.nearTarget){
    state.nearTarget=near;
    $('nearPrompt').classList.toggle('hidden',!near);
    $('talkBtn').classList.toggle('hidden',!near);
    if(near==='gate')$('nearPrompt').innerHTML='按 <b>E</b> 或點「進入記憶之門」';
    else if(near)$('nearPrompt').innerHTML='按 <b>E</b> 或點「交談」';
    $('talkBtn').textContent=near==='gate'?'進入記憶之門':'交談';
  }
}

function onResize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
}

/* ===== 第五版：返校式章節架構（原創內容） =====
   探索骨幹＋定點點擊調查＋道具欄＋輕量潛行＋章節敘事解謎。
   威脅為原創象徵「霧影巡查」，不把受難者做成怪物，無血腥、無戰鬥。 */
const ITEMS={
  note:{icon:'✉️',name:'無名紙條',desc:'「當人們不敢說話，霧就會變濃。請替我們把燈，一盞一盞點回來。」'},
  key:{icon:'🗝️',name:'檔案室黃銅鑰匙',desc:'在檔案桌抽屜裡找到的鑰匙，齒紋磨得發亮。'},
  archiveNote:{icon:'🗒️',name:'推演筆記・起點',desc:'1947/2/27 緝菸衝突（導火線）← 專賣壟斷、貪腐、物價糧食、軍紀問題累積民怨。查證看日期、人物、證據，不只背年份。'},
  riceCake:{icon:'🍙',name:'供桌米糕',desc:'紀念桌上溫熱的米糕。霧影似乎會被食物的香氣引開。'},
  songNote:{icon:'🎵',name:'推演筆記・噤聲',desc:'1949/5/20 戒嚴至 1987/7/15，約 38 年：言論、結社、出版受限，連歌都可能被禁。歌詞卡背面：「起點那年的後兩位，唱兩遍；小數點後，是那個月份。」'},
  mirrorShard:{icon:'🪞',name:'推演筆記・平反',desc:'解嚴後：民間平反運動、和平紀念日、開放政治檔案、平復司法不法、保存不義遺址。轉型正義是真相、修復與防止再發生，不是報復。'}
};
const CHAPTERS=[
  {eyebrow:'序章',title:'校門口的紙條',text:'雨夜，校鐘停在午夜。這一夜，小恩要推演一件事：1947 年的衝突，如何一步步變成幾十年的噤聲？先調查校門石碑拿起紙條；旁邊的紀念桌可以存檔。',vig:'52%',vigA:.52,fog:.02},
  {eyebrow:'第一章',title:'檔案室・事件的起點',text:'推演第一層——起點與民怨：1947 年 2 月 27 日緝菸衝突是導火線，背後是專賣、貪腐、物價與軍紀累積的民怨。調查檔案桌取得鑰匙與筆記，用鑰匙開檔案櫃，林老師才會現身。',vig:'48%',vigA:.58,fog:.023},
  {eyebrow:'第二章',title:'二樓教室・噤聲的走廊',text:'推演第二、三層——鎮壓清鄉到戒嚴噤聲：3 月 8 日增援部隊抵臺鎮壓，其後清鄉逮捕；1949 年起戒嚴約 38 年，說話本身變得危險。霧影巡查就是那種「不敢出聲」的壓迫——屏息通過，或用供桌米糕引開它，再找陳老師。',vig:'34%',vigA:.78,fog:.032},
  {eyebrow:'第三章',title:'禮堂・神龕與收音機',text:'推演第四層——平反與轉型正義：1987 年解除戒嚴後，民間平反運動、紀念日、開放政治檔案，讓真相慢慢有地方安放。神龕擲筊是家屬的等待，收音機藏著被禁的聲音，霧鏡表裡是被噤聲壓住的記憶；三件事完成，王阿姨會等你。',vig:'42%',vigA:.66,fog:.026},
  {eyebrow:'第四章',title:'記憶之門',text:'推演完成前最後一問：從導火線、民怨、改革訴求、鎮壓、噤聲到平反——你能把因果排好，並分辨證據嗎？帶著記憶拼圖走進記憶之門，做最後選擇與四道綜合題。',vig:'56%',vigA:.45,fog:.016}
];
const CH={chapter:0,inventory:[],selected:null,flags:{},alert:0,breath:100,holdingBreath:false,luredUntil:0,caught:0,innerWorld:false,jiaobeiTries:0};
const POINTS=[
  {id:'bag',label:'舊書包',pos:new THREE.Vector3(-12,0,-7.5),color:0x9fd8a0},
  {id:'diary',label:'抽屜裡的日記',pos:new THREE.Vector3(48,0,-1),color:0x9fd8a0},
  {id:'letter',label:'未寄出的信',pos:new THREE.Vector3(128,0,-14),color:0x9fd8a0},
  {id:'stone',label:'校門石碑',pos:new THREE.Vector3(0,0,6.2),color:0xe5b85c},
  {id:'saveTable',label:'紀念桌（存檔）',pos:new THREE.Vector3(2.9,0,7.4),color:0xd98c7a},
  {id:'desk',label:'檔案桌',pos:new THREE.Vector3(-9.2,0,-1.4),color:0xe5b85c},
  {id:'cabinet',label:'檔案櫃',pos:new THREE.Vector3(-7.2,0,-6.1),color:0xb9c4c9},
  {id:'offering',label:'供桌',pos:new THREE.Vector3(64.6,0,-0.6),color:0xd98c7a},
  {id:'shrine',label:'神龕',pos:new THREE.Vector3(114.2,0,-8.6),color:0xa83a32},
  {id:'radio',label:'舊收音機',pos:new THREE.Vector3(125.2,0,-8.2),color:0xe5b85c},
  {id:'mirror',label:'霧鏡',pos:new THREE.Vector3(120.8,0,-9.6),color:0x9fc6d8}
];
let pointMeshes=[], patrol=null, patrolT=0;
const PATROL_PATH=[new THREE.Vector3(63.4,0,-4.4),new THREE.Vector3(67.2,0,-6.4),new THREE.Vector3(70.4,0,-4.4),new THREE.Vector3(67.2,0,-2.2)];

function initChapterSystem(){
  // 調查點標記：發光小燈＋標籤，可點擊
  for(const pt of POINTS){
    const g=new THREE.Group();
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.17,18,14),new THREE.MeshBasicMaterial({color:pt.color}));
    orb.position.y=1.15; orb.userData.pointId=pt.id; g.add(orb);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.42,.55,36),new THREE.MeshBasicMaterial({color:pt.color,transparent:true,opacity:.75,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2; ring.position.y=.04; ring.userData.pointId=pt.id; g.add(ring);
    const label=makeLabel(pt.label,'#f3ead9'); label.position.y=2.3; label.scale.multiplyScalar(.72); g.add(label);
    g.position.copy(pt.pos); scene.add(g);
    pointMeshes.push({pt,g,orb,ring,label});
    // 簡單道具形體，讓調查點在場景中有實體
    const base=box(.9,.75,.55,pt.id==='shrine'?0x6e2a26:0x4a4238,pt.pos.x,.38,pt.pos.z);
    base.userData.pointId=pt.id;
  }
  // 霧影巡查：半透明霧影＋警戒光圈（原創象徵，非怪物）
  patrol=new THREE.Group();
  const body=new THREE.Mesh(new THREE.ConeGeometry(.85,2.5,24),new THREE.MeshStandardMaterial({color:0x141a24,transparent:true,opacity:.72,roughness:1}));
  body.position.y=1.25; patrol.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.42,20,16),new THREE.MeshStandardMaterial({color:0x1c2534,transparent:true,opacity:.8}));
  head.position.y=2.65; patrol.add(head);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),new THREE.MeshBasicMaterial({color:0xd98c7a}));
  eye.position.set(0,2.7,.4); patrol.add(eye);
  const aura=new THREE.Mesh(new THREE.RingGeometry(2.2,2.45,48),new THREE.MeshBasicMaterial({color:0xa83a32,transparent:true,opacity:.28,side:THREE.DoubleSide}));
  aura.rotation.x=-Math.PI/2; aura.position.y=.05; patrol.add(aura);
  const pl=makeLabel('霧影巡查','#e8b4a8'); pl.position.y=3.55; pl.scale.multiplyScalar(.8); patrol.add(pl);
  patrol.position.copy(PATROL_PATH[0]); patrol.visible=false; scene.add(patrol);

  // 點擊調查（定點點擊互動）
  const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
  $('gameCanvas').addEventListener('pointerdown',e=>{
    if(state.scene!=='explore')return;
    ndc.set((e.clientX/innerWidth)*2-1,-(e.clientY/innerHeight)*2+1);
    ray.setFromCamera(ndc,camera);
    const hits=ray.intersectObjects(pointMeshes.flatMap(m=>[m.orb,m.ring]),false);
    if(hits.length) interactPoint(hits[0].object.userData.pointId);
  });
  // 拖曳道具到畫面：對最近的調查點使用
  $('gameCanvas').addEventListener('dragover',e=>e.preventDefault());
  $('gameCanvas').addEventListener('drop',e=>{
    e.preventDefault(); const id=e.dataTransfer.getData('text/plain');
    const near=nearestPoint(4.2); if(id&&near) useItemOn(id,near.id);
    else if(id) toast('附近沒有可以使用的調查點，走近一點再試。');
  });
  // 屏息：Shift 或按鈕（手機）
  addEventListener('keydown',e=>{if(e.key==='Shift')CH.holdingBreath=true;});
  addEventListener('keyup',e=>{if(e.key==='Shift')CH.holdingBreath=false;});
  const bb=$('breathBtn');
  bb.addEventListener('pointerdown',e=>{e.preventDefault();CH.holdingBreath=true;});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>bb.addEventListener(ev,()=>CH.holdingBreath=false));
  $('chapterBtn').addEventListener('click',()=>{if($('chapterCard').classList.contains('hidden'))return;$('chapterCard').classList.add('hidden');state.scene='explore';updateObjective();});
  $('saveBtn').addEventListener('click',saveGame);
  $('loadBtn').addEventListener('click',loadGame);
  $('clearSaveBtn').addEventListener('click',clearSave);
  renderInventory(); updateSaveInfo();
  setInterval(chapterTick,50);
}
function nearestPoint(maxD=3.4){
  let best=null,bd=maxD;
  for(const pt of POINTS){const d=Math.hypot(player.position.x-pt.pos.x,player.position.z-pt.pos.z);if(d<bd){bd=d;best=pt;}}
  return best;
}
function chapterTick(){
  const t=performance.now()/1000;
  for(const m of pointMeshes){
    m.orb.position.y=1.15+Math.sin(t*2.6+m.pt.pos.x)*.12;
    const d=Math.hypot(player.position.x-m.pt.pos.x,player.position.z-m.pt.pos.z);
    m.label.visible=state.scene==='explore'; m.label.material.opacity+=(((d<8)?1:.15)-m.label.material.opacity)*.08;
  }
  const stealthActive=CH.chapter===2&&!state.completed.has(2)&&state.scene==='explore';
  patrol.visible=CH.chapter===2&&!state.completed.has(2);
  $('alertWrap').classList.toggle('hidden',!patrol.visible||state.scene!=='explore');
  $('breathBtn').classList.toggle('hidden',!patrol.visible||state.scene!=='explore');
  $('breathWrap').classList.toggle('hidden',!patrol.visible||state.scene!=='explore');
  if(patrol.visible){
    patrolT+=.05*(Date.now()<CH.luredUntil?0:1);
    const seg=Math.floor(patrolT/6)%PATROL_PATH.length, f=(patrolT%6)/6;
    const a=PATROL_PATH[seg], b=PATROL_PATH[(seg+1)%PATROL_PATH.length];
    if(Date.now()<CH.luredUntil){ patrol.position.lerp(new THREE.Vector3(64.6,0,-0.6),.03); }
    else patrol.position.lerpVectors(a,b,f*f*(3-2*f));
    patrol.position.y=Math.sin(t*1.6)*.08;
    patrol.rotation.y=Math.atan2(camera.position.x-patrol.position.x,camera.position.z-patrol.position.z);
  }
  if(stealthActive){
    if(CH.holdingBreath&&CH.breath>0){CH.breath=Math.max(0,CH.breath-1.6); if(Math.random()<.06)playHeartbeat();}
    else CH.breath=Math.min(100,CH.breath+1.1);
    const d=Math.hypot(player.position.x-patrol.position.x,player.position.z-patrol.position.z);
    const radius=(CH.holdingBreath&&CH.breath>0)?2.0:4.6;
    if(Date.now()<CH.luredUntil) CH.alert=Math.max(0,CH.alert-2.5);
    else if(d<radius) CH.alert=Math.min(100,CH.alert+(radius-d)*2.6);
    else CH.alert=Math.max(0,CH.alert-1.8);
    if(CH.alert>=100) caughtByPatrol();
  } else { CH.alert=Math.max(0,CH.alert-3); CH.breath=Math.min(100,CH.breath+2); }
  const inv=$('inventory'); if(inv&&state.scene!=='opening')inv.classList.toggle('hidden',state.scene!=='explore');
  $('alertBar').style.width=CH.alert+'%';
  $('breathBar').style.width=CH.breath+'%';
}
function caughtByPatrol(){
  CH.alert=0; CH.caught++; state.score=Math.max(0,state.score-3); updateHUD();
  flash('bad'); playTone([196,164.81],.35,'triangle',.08);
  transition(()=>{ player.position.set(60,1.28,5.2); toast('霧影發現了你——你退回走廊入口，記憶之光 −3。屏住呼吸，或用供桌米糕引開它再試一次。'); });
}
function playHeartbeat(){ playTone([58,58],.12,'sine',.16); }
function playBell(){ playTone([1174.66,880],.5,'sine',.05); }
function playRadioNoise(){
  try{ensureAudio();const len=audioCtx.sampleRate*.7,buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*.25;
  const src=audioCtx.createBufferSource();src.buffer=buf;
  const f=audioCtx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;
  const g=audioCtx.createGain();g.gain.value=muted?0:.12;
  src.connect(f).connect(g).connect(audioCtx.destination);src.start();}catch(e){}
}
function showChapter(n){
  CH.chapter=n; const c=CHAPTERS[n];
  document.documentElement.style.setProperty('--vig',c.vig);
  document.documentElement.style.setProperty('--vigA',c.vigA);
  if(scene&&scene.fog)scene.fog.density=c.fog;
  $('chapterEyebrow').textContent=c.eyebrow; $('chapterTitle').textContent=c.title; $('chapterText').textContent=c.text;
  state.scene='chapter'; $('chapterCard').classList.remove('hidden'); playBell();
  updateObjective();
}
function advanceChapter(){
  const n=Math.min(4,state.completed.size+1);
  if(n>CH.chapter) showChapter(n); else updateObjective();
}
function updateObjective(){
  const o=$('objective'); if(!o)return;
  if(state.completed.size===3){o.textContent='第四章：前往中央記憶之門';return;}
  if(!CH.flags.note)o.textContent='序章：調查校門石碑';
  else if(!state.completed.has(1))o.textContent=CH.flags.cabinet?'第一章：與林老師對話':(CH.inventory.includes('key')?'第一章：用鑰匙開檔案櫃':'第一章：調查檔案桌找鑰匙');
  else if(!state.completed.has(2))o.textContent='第二章：避開霧影巡查，找陳老師';
  else if(!state.completed.has(3)){
    const left=[!CH.flags.shrine&&'神龕擲筊',!CH.flags.radio&&'收音機調頻',!CH.flags.mirror&&'霧鏡表裡'].filter(Boolean);
    o.textContent=left.length?`第三章：${left.join('、')}`:'第三章：與王阿姨對話';
  }
}
function addItem(id){
  if(!CH.inventory.includes(id)){CH.inventory.push(id);toast(`取得道具：${ITEMS[id].icon} ${ITEMS[id].name}`);playTone([783.99,1046.5],.15,'sine',.05);}
  renderInventory(); updateObjective();
}
function removeItem(id){CH.inventory=CH.inventory.filter(x=>x!==id);if(CH.selected===id)CH.selected=null;renderInventory();}
function renderInventory(){
  const wrap=$('invItems'); if(!wrap)return; wrap.innerHTML='';
  if(!CH.inventory.length){wrap.innerHTML='<span class="inv-empty">（尚無道具）</span>';return;}
  for(const id of CH.inventory){
    const b=document.createElement('button');b.type='button';
    b.className='inv-item'+(CH.selected===id?' selected':'');
    b.textContent=`${ITEMS[id].icon} ${ITEMS[id].name}`; b.draggable=true; b.title=ITEMS[id].desc;
    b.addEventListener('click',()=>{
      if(CH.selected===id){showPuzzle(ITEMS[id].name,`<p>${escapeHtml(ITEMS[id].desc)}</p>`,'道具');CH.selected=null;}
      else{CH.selected=id;toast(`已選取「${ITEMS[id].name}」，再點場景中的發光調查點使用。`);}
      renderInventory();
    });
    b.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',id));
    wrap.appendChild(b);
  }
}
function showPuzzle(title,bodyHtml,eyebrow='調查'){
  $('puzzleEyebrow').textContent=eyebrow; $('puzzleTitle').textContent=title;
  $('puzzleBody').innerHTML=bodyHtml; $('puzzlePanel').classList.remove('hidden');
}
function closePuzzle(){$('puzzlePanel').classList.add('hidden');}
function interactPoint(id){
  const pt=POINTS.find(p=>p.id===id); if(!pt)return false;
  const d=Math.hypot(player.position.x-pt.pos.x,player.position.z-pt.pos.z);
  if(d>3.6){toast(`「${pt.label}」還太遠，走近一點再調查。`);return false;}
  if(CH.selected){const item=CH.selected;CH.selected=null;renderInventory();return useItemOn(item,id);}
  return investigate(id);
}
function investigate(id){
  playPage();
  if(id==='stone'){
    if(!CH.flags.note){CH.flags.note=true;addItem('note');
      showPuzzle('校門石碑','<p>石碑前壓著一張沒有署名的紙條，字跡被雨打濕，卻還讀得清：</p><blockquote>「當人們不敢說話，霧就會變濃。請替我們把燈，一盞一盞點回來。」</blockquote><p>紙條背面有一行小字：<b>先去檔案室，看證據，不要只背年份。</b></p>','序章・調查');
      if(CH.chapter===0)setTimeout(()=>{if(state.scene==='explore')showChapter(1);},400);
    } else showPuzzle('校門石碑','<p>石碑上的名字被霧遮著。等燈一盞一盞亮回來，也許就能看清了。</p>','序章・調查');
    return true;
  }
  if(id==='saveTable'){
    updateSaveInfo(); $('savePanel').classList.remove('hidden'); return true;
  }
  if(id==='desk'){
    if(!CH.inventory.includes('key')&&!CH.flags.cabinet){addItem('key');addItem('archiveNote');
      showPuzzle('檔案桌','<p>抽屜半開著，裡面有一把<b>黃銅鑰匙</b>和一本<b>檔案筆記</b>。</p><p>筆記第一頁寫著：「查證要看日期、人物與證據。1947 年 2 月 27 日的緝菸衝突是導火線，背後還有累積已久的民怨。」</p><p>用鑰匙打開旁邊的<b>檔案櫃</b>吧（點選道具欄的鑰匙，再點檔案櫃的發光點）。</p>','第一章・調查');
    } else showPuzzle('檔案桌','<p>桌上只剩泛黃的索引卡。檔案櫃就在林老師身後。</p>','第一章・調查');
    return true;
  }
  if(id==='cabinet'){
    if(CH.flags.cabinet)showPuzzle('檔案櫃','<p>櫃門開著，一盞小燈在檔案之間亮著。去和林老師對話吧。</p>','第一章・調查');
    else if(CH.inventory.includes('key'))return useItemOn('key','cabinet');
    else{showPuzzle('檔案櫃','<p>櫃門鎖著，鎖孔是舊式的黃銅形狀。</p><p>小燈在霧裡晃了晃：<b>先調查檔案桌，鑰匙應該在附近。</b></p>','第一章・調查');}
    return true;
  }
  if(id==='offering'){
    if(!CH.inventory.includes('riceCake')&&!CH.flags.lured){addItem('riceCake');
      showPuzzle('供桌','<p>供桌上放著一顆溫熱的<b>米糕</b>，旁邊壓著字條：「給還沒回家的人，也給趕路的人。」</p><p>霧影巡查似乎會被食物香氣引開。在教室走廊<b>點選米糕，再點供桌方向的發光點</b>，或直接在走廊使用它。</p>','第二章・調查');
    } else showPuzzle('供桌','<p>香爐裡的灰還溫著。謝謝留下食物的人。</p>','第二章・調查');
    return true;
  }
  if(id==='shrine')return shrinePuzzle();
  if(id==='radio')return radioPuzzle();
  if(id==='mirror')return mirrorPuzzle();
  return false;
}
function useItemOn(item,pointId){
  if(item==='key'&&pointId==='cabinet'){
    CH.flags.cabinet=true; removeItem('key'); playBell(); flash('good'); burstLight();
    showPuzzle('檔案櫃打開了','<p>鑰匙轉動，櫃門裡亮起一盞小燈，檔案一排排站好，像等了很久的人。</p><p>林老師的聲音從霧裡傳來：「……小恩？這麼晚了，檔案室早就關門了。」</p><p><b>現在可以去和林老師對話了。</b></p>','第一章・解謎完成');
    updateObjective(); return true;
  }
  if(item==='riceCake'&&(pointId==='offering'||CH.chapter===2)){
    removeItem('riceCake'); CH.flags.lured=true; CH.luredUntil=Date.now()+14000; CH.alert=0;
    playTone([523.25,659.25],.2,'sine',.05);
    toast('你把米糕放在走廊邊，霧影巡查被香氣引開了——趁現在通過！（約 14 秒）');
    updateObjective(); return true;
  }
  if(item==='note')showPuzzle(ITEMS.note.name,`<p>${escapeHtml(ITEMS.note.desc)}</p>`,'道具');
  else if(ITEMS[item])toast(`「${ITEMS[item].name}」在這裡用不上。${ITEMS[item].desc}`);
  return false;
}
function shrinePuzzle(){
  if(CH.flags.shrine){showPuzzle('神龕','<p>神龕前的燈穩穩亮著。擲筊的答案已經給過了：願意記得的人，可以往前走。</p>','第三章・調查');return true;}
  showPuzzle('神龕・擲筊',`<p>禮堂前的神龕供著一盞紅燈，桌上有兩枚筊杯。老一輩說，擲筊是把問題交給神明，也把心安下來。</p>
    <p>小恩合掌默念：「請讓我看清真相，也讓等不到的人，能被記得。」</p>
    <div class="puzzle-actions"><button id="jiaobeiBtn" class="primary" type="button">擲筊</button></div>
    <p id="jiaobeiResult" aria-live="polite"></p>`,'第三章・解謎');
  $('jiaobeiBtn').addEventListener('click',()=>{
    CH.jiaobeiTries++; playTone([392,329.63],.14,'triangle',.06);
    const ok=CH.jiaobeiTries>=3||Math.random()<.55;
    if(ok){CH.flags.shrine=true;playBell();flash('good');
      $('jiaobeiResult').innerHTML='<b>聖筊。</b>一正一反，神龕的紅燈輕輕晃了一下，像點頭。收音機那邊，好像傳來雜訊聲……';
      $('jiaobeiBtn').disabled=true; updateObjective();
    }else $('jiaobeiResult').textContent=CH.jiaobeiTries===1?'笑筊。神明在笑——也許問題要問得更誠心一點，再擲一次。':'陰筊。霧又濃了一點，深呼吸，再擲一次（不會卡關）。';
  });
  return true;
}
function radioPuzzle(){
  if(CH.flags.radio){showPuzzle('舊收音機','<p>收音機停在 94.7，雜訊裡有一段很輕的旋律，像有人在哼一首曾經不能唱的歌。</p>','第三章・調查');return true;}
  if(!CH.inventory.includes('songNote'))addItem('songNote');
  showPuzzle('舊收音機・調頻',`<p>收音機旁壓著一張<b>禁歌歌詞卡</b>，角落抄著記號：<b>94.7</b>。戒嚴時期，有些歌被禁唱，旋律只能藏在雜訊裡。</p>
    <p class="radio-freq"><span id="freqVal">88.0</span> MHz</p>
    <input id="freqRange" type="range" min="88" max="108" step="0.1" value="88" aria-label="收音機頻率">
    <div class="puzzle-actions"><button id="freqBtn" class="primary" type="button">確認頻率</button></div>
    <p id="freqResult" aria-live="polite">拖動滑桿，把頻率調到歌詞卡上的記號。</p>`,'第三章・解謎');
  const range=$('freqRange');
  range.addEventListener('input',()=>{$('freqVal').textContent=Number(range.value).toFixed(1);if(Math.random()<.4)playRadioNoise();});
  $('freqBtn').addEventListener('click',()=>{
    const v=Number(range.value);
    if(Math.abs(v-94.7)<=0.3){CH.flags.radio=true;playRadioNoise();setTimeout(()=>playTone([440,523.25,659.25],.35,'sine',.045),500);flash('good');
      $('freqResult').innerHTML='<b>雜訊散開了。</b>一段原創的輕旋律從收音機裡流出來——不是任何一首老歌，而是「還能唱歌」這件事本身。霧鏡那邊亮了一下。';
      $('freqBtn').disabled=true; updateObjective();
    }else{playRadioNoise();$('freqResult').textContent=v<94.7?'只有雜訊。頻率再往上調一點，記號是 94.7。':'雜訊變尖了。頻率調低一點，記號是 94.7。';}
  });
  return true;
}
function mirrorPuzzle(){
  if(CH.flags.mirror){showPuzzle('霧鏡','<p>鏡中的校園燈火通明，現實的霧也薄了。去和王阿姨說話吧。</p>','第三章・調查');return true;}
  showPuzzle('霧鏡・表裡之間',`<p>霧鏡裡的校園和現實一模一樣，只差一件事：<b>鏡子裡的燈，多亮了一盞</b>，就在禮堂前。</p>
    <p>切換到「裡側」看看，再切回來——記住兩邊的差別，就是記憶拼圖的最後一塊。</p>
    <div class="puzzle-actions"><button id="mirrorBtn" class="primary" type="button">切換表／裡</button></div>
    <p id="mirrorResult" aria-live="polite"></p>`,'第三章・解謎');
  let inner=false,seenInner=false;
  $('mirrorBtn').addEventListener('click',()=>{
    inner=!inner; CH.innerWorld=inner; playTone(inner?[329.63,261.63]:[261.63,329.63],.3,'sine',.05);
    if(inner){seenInner=true;scene.background.set(0x2a1a22);scene.fog.color.set(0x3a2430);scene.fog.density=.03;
      document.documentElement.style.setProperty('--vig','30%');document.documentElement.style.setProperty('--vigA',.82);
      $('mirrorResult').textContent='裡側：紅色的霧、停擺的鐘、和一盞不該存在的燈。那是被噤聲壓住的記憶。再切回表側。';
    }else{scene.background.set(0x1c2a3d);scene.fog.color.set(0x27394e);
      const c=CHAPTERS[CH.chapter];scene.fog.density=c.fog;
      document.documentElement.style.setProperty('--vig',c.vig);document.documentElement.style.setProperty('--vigA',c.vigA);
      if(seenInner){CH.flags.mirror=true;addItem('mirrorShard');playBell();flash('good');
        $('mirrorResult').innerHTML='<b>表側的霧薄了。</b>你帶回一塊鏡面碎片——記得裡側看見的，表側才不會再被霧遮住。王阿姨在禮堂前等你。';
        $('mirrorBtn').disabled=true;updateObjective();
      }
    }
  });
  return true;
}
/* 存檔（localStorage） */
const SAVE_KEY='wulidedeng-save-v6';
function updateSaveInfo(){
  const el=$('saveInfo'); if(!el)return;
  try{const raw=localStorage.getItem(SAVE_KEY);
    el.textContent=raw?`已有存檔：${JSON.parse(raw).savedAt}（第 ${JSON.parse(raw).chapter} 章進度，記憶之光 ${JSON.parse(raw).score}）`:'尚未存檔。在紀念桌前存檔，下次可以從章節進度繼續。';
  }catch(e){el.textContent='此瀏覽器無法使用存檔（localStorage 不可用）。';}
}
function saveGame(){
  const data={savedAt:new Date().toLocaleString('zh-TW'),chapter:CH.chapter,inventory:CH.inventory,flags:CH.flags,
    score:state.score,correct:state.correct,hints:state.hints,answered:state.answered,
    completed:[...state.completed],gateUnlocked:state.gateUnlocked,
    stationQ:[...state.stationQuestions.entries()].map(([k,v])=>[k,v.map(q=>q.id)]),
    usedIds:[...state.usedIds],missed:state.missed.map(q=>q.id),
    pos:{x:player.position.x,z:player.position.z}};
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(data));toast('已在紀念桌前存檔。');playBell();}catch(e){toast('存檔失敗：瀏覽器不允許 localStorage。');}
  updateSaveInfo();
}
function loadGame(){
  let data; try{data=JSON.parse(localStorage.getItem(SAVE_KEY));}catch(e){}
  if(!data){toast('還沒有存檔，先在紀念桌存一次吧。');return;}
  CH.chapter=data.chapter;CH.inventory=data.inventory||[];CH.flags=data.flags||{};CH.selected=null;CH.alert=0;
  state.score=data.score;state.correct=data.correct;state.hints=data.hints;state.answered=data.answered;
  state.completed=new Set(data.completed);state.gateUnlocked=data.gateUnlocked;
  const byId=id=>state.questions.find(q=>q.id===id);
  state.stationQuestions=new Map(data.stationQ.map(([k,ids])=>[k,ids.map(byId).filter(Boolean)]));
  state.usedIds=new Set(data.usedIds);state.missed=(data.missed||[]).map(byId).filter(Boolean);
  player.position.set(data.pos.x,1.28,data.pos.z);
  if(state.gateUnlocked){gate.getObjectByName('veil').material.opacity=.05;gateLight.intensity=28;}
  stationObjects.forEach(o=>{if(state.completed.has(o.id)){o.ring.material.opacity=.95;o.lamp.light.intensity=34;}});
  $('savePanel').classList.add('hidden');$('opening').classList.add('hidden');
  $('hud').classList.remove('hidden');$('inventory').classList.remove('hidden');
  if(matchMedia('(pointer:coarse)').matches)$('joystick').classList.remove('hidden');
  state.scene='explore';renderInventory();updateHUD();
  const c=CHAPTERS[CH.chapter];
  document.documentElement.style.setProperty('--vig',c.vig);document.documentElement.style.setProperty('--vigA',c.vigA);
  scene.fog.density=c.fog;updateObjective();
  toast(`已讀檔：回到${c.eyebrow}・${c.title}，記憶之光 ${state.score}。`);
}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}updateSaveInfo();toast('存檔已清除。');}
/* 攔截既有互動：調查點優先、章節解謎未完成時擋下提問者 */
const _origInteract=interact;
interact=function(){
  const near=nearestPoint(3.4);
  if(state.nearTarget==='gate'&&!CH.selected){_origInteract();return;}
  if(near&&(near.id==='saveTable'||!state.nearTarget||CH.selected)){interactPoint(near.id);return;}
  if(near&&near.id!=='stone'&&state.nearTarget&&typeof state.nearTarget==='number'){
    // 站在提問者旁但調查點更近時先調查
    const st=stationObjects.find(s=>s.id===state.nearTarget);
    const dSt=st?Math.hypot(player.position.x-st.pos.x,player.position.z-st.pos.z):99;
    const dPt=Math.hypot(player.position.x-near.pos.x,player.position.z-near.pos.z);
    if(dPt<dSt){interactPoint(near.id);return;}
  }
  _origInteract();
};
const _origOpenStation=openStation;
openStation=function(id){
  if(id===2&&!state.completed.has(1)){toast('霧太濃了，陳老師的身影還看不清。先完成第一章——在檔案室看清事件的起點，再上二樓。');return;}
  if(id===3&&!state.completed.has(2)){toast('禮堂的霧還沒散。先完成第二章，理解噤聲如何形成，再來找王阿姨。');return;}
  if(id===1&&!CH.flags.cabinet){toast('檔案櫃還鎖著。先調查檔案桌拿鑰匙，再用鑰匙開櫃，林老師才會現身。');return;}
  if(id===3&&!(CH.flags.shrine&&CH.flags.radio&&CH.flags.mirror)){
    const left=[!CH.flags.shrine&&'神龕擲筊',!CH.flags.radio&&'收音機調頻',!CH.flags.mirror&&'霧鏡表裡'].filter(Boolean);
    toast(`王阿姨還在霧裡等。先完成：${left.join('、')}。`);return;
  }
  _origOpenStation(id);
};

/* ===== RPG 介面與場景質感 ===== */
(function rpgLayer(){
  const tex=(w,h,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;};
  const brick=(x)=>{x.fillStyle='#4a302b';x.fillRect(0,0,128,128);
    for(let r=0;r<8;r++)for(let i=-1;i<4;i++){x.fillStyle=`hsl(12,34%,${30+Math.random()*13}%)`;x.fillRect(i*40+(r%2)*20+1,r*16+1,38,14);}};
  const wood=(x)=>{x.fillStyle='#8a6040';x.fillRect(0,0,128,128);
    for(let i=0;i<60;i++){x.fillStyle=`rgba(45,24,10,${Math.random()*.35})`;x.fillRect(0,Math.random()*128,128,1+Math.random()*2);}};
  const leaf=tex(128,128,x=>{for(let i=0;i<150;i++){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*54;
    x.fillStyle=`hsl(${135+Math.random()*30},32%,${18+Math.random()*24}%)`;x.beginPath();
    x.ellipse(64+Math.cos(a)*d,64+Math.sin(a)*d,9,4,Math.random()*3,0,6.28);x.fill();}});
  const leafMat=new THREE.SpriteMaterial({map:leaf,alphaTest:.4});
  const crowns=[];
  scene.traverse(o=>{
    if(!o.isMesh||!o.geometry.parameters)return;
    const g=o.geometry.type,p=o.geometry.parameters;
    if(g==='IcosahedronGeometry'&&p.radius>.7)crowns.push(o);
    if(g==='BoxGeometry'&&o.material.isMeshStandardMaterial){
      if(p.height>=2.5&&p.width>=2){o.material=new THREE.MeshStandardMaterial({map:tex(128,128,brick,p.width/2,p.height/2),roughness:.95});}
      else if(p.width<2.6&&p.height<1){o.material=new THREE.MeshStandardMaterial({map:tex(128,128,wood),roughness:.8});}
    }
  });
  for(const o of crowns){o.visible=false;const r=o.geometry.parameters.radius;
    for(let i=0;i<9;i++){const s=new THREE.Sprite(leafMat);
      s.position.set(o.position.x+(Math.random()-.5)*r*1.6,o.position.y+(Math.random()-.5)*r,o.position.z+(Math.random()-.5)*r*1.2);
      s.scale.setScalar(r*(.9+Math.random()*.5));scene.add(s);}}
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const lantern=new THREE.PointLight(0xffc477,14,9,1.6);scene.add(lantern);

  const ui=document.createElement('div');ui.id='rpg';ui.className='hidden';
  ui.innerHTML=`<div class="rpg-box rpg-status"><img src="assets/player.png" alt="">
    <div><b>林小恩</b> <span id="rLv"></span>
    <label>記憶經驗<i><u id="rExp"></u></i></label><label>氣息<i><u id="rBr" class="br"></u></i></label></div></div>
    <div class="rpg-side"><canvas id="rMap" width="150" height="150" aria-label="校園小地圖"></canvas>
    <div class="rpg-legend"><span><i style="background:#fff"></i>小恩</span><span><i style="background:#e5b85c"></i>調查點</span><span><i style="background:#e06a5e"></i>提問者</span><span><i style="background:#a77bd6"></i>霧影</span><span><i style="background:#8fe08f"></i>樓梯</span></div>
    <div class="rpg-box"><b>任務日誌</b><ul id="rQuest"></ul></div></div>`;
  document.body.appendChild(ui);
  const QUESTS=[['一樓：調查校門石碑',()=>CH.flags.note],['一樓：打開檔案櫃',()=>CH.flags.cabinet],['一樓：回應林老師',()=>state.completed.has(1)],
    ['二樓：避開霧影找陳老師',()=>state.completed.has(2)],['三樓：神龕擲筊',()=>CH.flags.shrine],['三樓：收音機調頻',()=>CH.flags.radio],
    ['三樓：查看霧鏡',()=>CH.flags.mirror],['三樓：回應王阿姨',()=>state.completed.has(3)],['三樓：通過記憶之門',()=>state.scene==='ending']];
  const map=document.getElementById('rMap').getContext('2d');
  const dot=(p,color,r)=>{map.fillStyle=color;map.beginPath();map.arc(75+(p.x-Math.round(player.position.x/60)*60)*3.3,75+(p.z+3)*3.3,r,0,6.28);map.fill();};
  let level=1;
  setInterval(()=>{
    ui.classList.toggle('hidden',state.scene!=='explore');
    lantern.position.set(player.position.x,2.4,player.position.z+.8);
    if(state.scene!=='explore')return;
    const done=QUESTS.filter(q=>q[1]()).length;
    const exp=done*30+(state.score||0), lv=1+Math.floor(exp/80);
    if(lv>level){toast(`小恩升到 Lv.${lv}，看得更清楚了`);playBell();}
    level=lv;lantern.distance=8+lv;
    $('rLv').textContent='Lv.'+lv;$('rExp').style.width=(exp%80)/.8+'%';$('rBr').style.width=CH.breath+'%';
    const next=QUESTS.findIndex(q=>!q[1]());
    $('rQuest').innerHTML=QUESTS.slice(Math.max(0,next-1),Math.max(0,next-1)+4)
      .map(q=>`<li class="${q[1]()?'ok':q===QUESTS[next]?'now':''}">${q[0]}</li>`).join('');
    map.clearRect(0,0,150,150);
    const fx=Math.round(player.position.x/60)*60;map.font='bold 16px sans-serif';map.textAlign='center';
    for(const [sx,t] of fx===0?[[16,'▲']]:fx===60?[[16,'▲'],[-16,'▼']]:[[-16,'▼']]){map.fillStyle='#8fe08f';map.fillText(t,75+sx*3.3,75+(9.6+3)*3.3);}
    $('rQuest').insertAdjacentHTML('beforeend',`<li>阿清的遺物 ${['bag','diary','letter'].filter(k=>CH.flags[k]).length}／3</li>`);
    for(const m of pointMeshes)dot(m.pt.pos,'#e5b85c',3);
    for(const s of stationObjects)if(!state.completed.has(s.id))dot(s.pos,'#e06a5e',4.5);
    if(patrol.visible)dot(patrol.position,'#a77bd6',5);
    dot(player.position,'#fff',4);map.strokeStyle='#17202b';map.lineWidth=1.6;map.beginPath();map.arc(75+(player.position.x-fx)*3.3,75+(player.position.z+3)*3.3,5.5,0,6.28);map.stroke();
  },120);
})();

/* ===== 三層校園 ===== */
(function campus(){
  const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.95});
  const slab=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;};
  const wall=(x,z,w,d,c=0x8d6a5c)=>{slab(w,1.5,d,c,x,.75,z);slab(w+.1,.12,d+.1,0xd8cbb0,x,1.55,z);walls.push({x,z,w,d});};
  const sign=(t,x,z)=>{const l=makeLabel(t,'#ffe3a3');l.position.set(x,2.8,z);scene.add(l);};
  const desks=(x,z,cols,rows)=>{for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const px=x+i*2.2,pz=z+j*2;slab(1.1,.7,.7,0x8a6040,px,.35,pz);walls.push({x:px,z:pz,w:1.1,d:.7});}};
  for(const cx of [0,60,120]){
    wall(cx,-20,44,.6);wall(cx,14,44,.6);wall(cx-22,-3,.6,34);wall(cx+22,-3,.6,34);
  }
  /* 一樓：檔案室、保健室、穿堂 */
  wall(-9,-10,10,.4);wall(-14,-4.5,.4,11);wall(-9,1,10,.4);wall(-4,-7.75,.4,4.5);wall(-4,-.75,.4,3.5);
  sign('一樓・檔案室',-9,-10);
  wall(15,-6,.4,10);wall(18.5,-1,7,.4);sign('保健室',17,-8);
  /* 二樓：三間教室與長廊 */
  slab(43,.1,33,0x6d5138,60,0,-3);
  for(const x of [46,60,74]){wall(x-4.5,3,4,.4,0x6f7f78);wall(x+4.5,3,4,.4,0x6f7f78);}
  wall(53,-7,.4,20,0x6f7f78);wall(72.5,-7,.4,20,0x6f7f78);
  sign('二年甲班',46,3);sign('二年乙班・巡查中',63,3);sign('二年丙班',76,3);
  desks(42,-14,4,6);desks(75,-14,3,6);desks(56,-16,6,3);
  /* 三樓：禮堂 */
  slab(43,.1,33,0x4d3438,120,0,-3);
  slab(20,.3,6,0x6e2a26,120,.1,-16);
  for(const x of [106,134])for(let z=-12;z<=2;z+=3.5){slab(4,.5,.8,0x6b4b35,x,.25,z);walls.push({x,z,w:4,d:.8});}
  sign('三樓・禮堂',120,6);
  /* 樓梯 */
  const stairs=[];
  const addStairs=(x,z,to,tx,text)=>{for(let i=0;i<5;i++)slab(3,.18*(i+1),.45,0xa9a18f,x,.09*(i+1),z+1-i*.45);
    sign(text,x,z);stairs.push({x,z:z+1.6,to,tx});};
  addStairs(16,8,60,44,'上樓 → 二樓');
  addStairs(44,8,0,16,'下樓 → 一樓');
  addStairs(76,8,120,104,'上樓 → 三樓');
  addStairs(104,8,60,76,'下樓 → 二樓');
  let stairBlockAt=0;
  setInterval(()=>{
    const cx=Math.round(player.position.x/60)*60;
    if(rain)rain.visible=cx===0;
    particles.position.x=cx;
    if(state.scene!=='explore')return;
    const s=stairs.find(s=>Math.hypot(player.position.x-s.x,player.position.z-s.z)<1.1);
    if(s&&s.to>cx&&!state.completed.has(s.to/60)){
      player.position.z=Math.min(12.6,s.z+2.2);
      if(Date.now()-stairBlockAt>3500){stairBlockAt=Date.now();
        toast(s.to===60?'樓梯口的霧濃得化不開——先調查校門石碑、完成檔案室的第一章，再上二樓。':'三樓的霧還沒散——先在二樓避開霧影、完成陳老師的第二章，再上三樓。');}
      return;
    }
    if(s){player.position.set(s.tx,1.28,11.8);camera.position.set(s.tx,9,21);
      toast(['來到一樓・穿堂與檔案室','來到二樓・教室長廊','來到三樓・禮堂'][s.to/60]);}
  },60);
})();

/* ===== 謎題改版與阿清故事線（虛構人物） ===== */
const RELICS={
  bag:['一樓・舊書包','書包裡有一本課本，扉頁寫著「阿清」。夾著的紙條：「二月二十八日，收音機說臺北出事了。阿母叫我不要出門。」'],
  diary:['二樓・日記','「三月初，我和同學幫忙在街口維持秩序。老師說，講道理就會有人聽。」後面幾頁被撕掉了。最後一行：「聽說軍隊到了。」'],
  letter:['三樓・未寄出的信','「阿母，有人來學校問名單。如果我晚回家，飯菜不用一直熱著。」信沒有寄出。阿清後來沒有回家。']};
const _inv=investigate;
investigate=function(id){
  if(!RELICS[id])return _inv(id);
  playPage();CH.flags[id]=true;const [t,body]=RELICS[id];
  const all=Object.keys(RELICS).every(k=>CH.flags[k]);
  showPuzzle(t,`<p>${body}</p>`+(all?'<p><b>三件遺物湊齊了。</b>阿清是虛構人物，但當年有許多家庭等不到家人回來。小恩把他的名字寫在紙條背面：記得一個人，才記得那段歷史。</p>':''),'阿清的遺物（虛構）');
  return true;
};
shrinePuzzle=function(){
  CH.flags.shrine=true;playBell();updateObjective();
  showPuzzle('神龕','<p>小恩合掌：「請讓等不到的人，能被記得。」</p><p>筊杯落地，一正一反。紅燈輕輕亮起，像有人聽見了。</p>','三樓');
  return true;
};
let radioTries=0;
radioPuzzle=function(){
  if(CH.flags.radio){showPuzzle('舊收音機','<p>雜訊裡有人輕輕哼著歌。</p>','三樓');return true;}
  if(!CH.inventory.includes('songNote'))addItem('songNote');
  showPuzzle('舊收音機',`<p>歌詞卡背面：「起點那年的後兩位，唱兩遍；小數點後，是那個月份。」</p>
    <p><span id="freqVal">88.0</span> MHz</p><input id="freqRange" type="range" min="88" max="108" step="0.1" value="88" aria-label="頻率">
    <div class="puzzle-actions"><button id="freqBtn" class="primary" type="button">確認頻率</button></div><p id="freqResult" aria-live="polite"></p>`,'三樓・解謎');
  $('freqRange').oninput=e=>{$('freqVal').textContent=Number(e.target.value).toFixed(1);};
  $('freqBtn').onclick=()=>{
    if(Math.abs(Number($('freqRange').value)-94.2)<.05){CH.flags.radio=true;playBell();updateObjective();$('freqResult').textContent='雜訊散開，歌聲傳了出來。';}
    else{playRadioNoise();$('freqResult').textContent=++radioTries>=2?'小燈：事件發生在 1947 年 2 月。「唱兩遍」就是 47 加 47。':'只有雜訊。再想想歌詞卡。';}
  };
  return true;
};
mirrorPuzzle=function(){
  if(CH.flags.mirror){showPuzzle('霧鏡','<p>鏡裡鏡外的燈都亮著。</p>','三樓');return true;}
  const outer=['時鐘：走到八點','公告欄：空白','講臺：一束花','窗戶：關著','黑板：值日生名單','椅子：排整齊'];
  const inner=['時鐘：停在午夜','公告欄：貼著禁止集會','講臺：一束花','窗戶：關著','黑板：名字被擦掉','椅子：排整齊'];
  showPuzzle('霧鏡',`<p>表側的禮堂：${outer.join('、')}。</p><p>鏡子裡有 3 處不同，請點出來。</p>
    <div class="puzzle-actions">${inner.map((t,i)=>`<button type="button" data-i="${i}">${t}</button>`).join('')}</div><p id="mirrorResult" aria-live="polite"></p>`,'三樓・解謎');
  const found=new Set();let miss=0;
  document.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i;
    if(inner[i]!==outer[i]){found.add(i);b.disabled=true;$('mirrorResult').textContent=`找到 ${found.size}／3`;}
    else $('mirrorResult').textContent=++miss>=2?'小燈：看看時間，還有寫字的地方。':'這裡和表側一樣。';
    if(found.size===3){CH.flags.mirror=true;addItem('mirrorShard');playBell();updateObjective();$('mirrorResult').textContent='你帶回一塊鏡面碎片。';}
  });
  return true;
};
