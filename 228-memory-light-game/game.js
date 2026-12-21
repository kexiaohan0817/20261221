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
    pos: new THREE.Vector3(7.2, 0, -4.4), color: 0xb9c4c9,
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
    pos: new THREE.Vector3(-3.4, 0, -10.2), color: 0xd98c7a,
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
  window.__fogGame = { state, startGame, openStation, answerCurrentForTest };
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
  player.position.set(0, 1.28, 8.6);
  scene.add(player);
  playerShadow = makeBlobShadow(1.35);
  playerShadow.position.set(0, 0.025, 8.72);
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
    label.position.copy(s.pos).add(new THREE.Vector3(0, 3.25, 0));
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
  gate = new THREE.Group(); gate.position.set(0,0,-12.35);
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
  label.position.set(0,5.55,-12.35); scene.add(label);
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
  $('talkBtn').addEventListener('click', interact);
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
    updateHUD(); toast('雨霧裡的校園……先去左側檔案室，找林老師談談。');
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
      $('objective').textContent='前往中央記憶之門';
      toast('三盞燈都亮了，中央的「記憶之門」已經開啟。'); playTone([523.25,659.25,783.99,1046.5],.3,'sine',.07); burstLight(); flash('good');
    } else {
      const next=STATIONS.find(s=>!state.completed.has(s.id));
      $('objective').textContent=`走向${next.place.split('・')[0]}`;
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
    const labelTarget = (state.completed.has(o.id) || isNext || distToPlayer<7) ? 1 : 0.12;
    o.label.material.opacity += (labelTarget-o.label.material.opacity)*.05;
    if(isNext) o.bubble.position.y = 3.0 + Math.abs(Math.sin(t*3.2))*.22;
  });
  if(objectivePillar){
    const target = state.completed.size===3 ? new THREE.Vector3(0,0,-11.6)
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
  const desired=new THREE.Vector3(player.position.x*.72,9.2,player.position.z+11.5);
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
    const r=Math.hypot(player.position.x,player.position.z+2);
    if(r>16.4){const s=16.4/r;player.position.x*=s;player.position.z=-2+(player.position.z+2)*s;}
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
  const gateDist=player.position.distanceTo(new THREE.Vector3(0,0,-11.2));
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
