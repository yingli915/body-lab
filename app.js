import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const STORAGE_KEY = 'bodylab_v2_state';
const DB_NAME = 'bodylab_photos_db';
const STORE_NAME = 'photos';
const GLB_KEY = '__user_scan_glb__';

// 10 Anatomical Muscle Groups mapped to Ying's 2026-12-30 Static + Dynamic Assessment
const MUSCLE_DATA = [
  {
    id: 'mid-traps',
    name: '中下斜方肌 & 菱形肌',
    state: 'warn',
    color: 0xF0A830,
    badge: '🟡 重点强化唤醒',
    cam: 'back',
    dayId: 'dayA',
    basis: '体测依据：你的背面 W 字下拉截图中，双肘偏外、肩胛骨向脊柱后下方夹紧幅度偏弱；与侧面轻度圆肩完全对应。',
    rx: '处方（Day A）：俯卧 Y-T-W 激活 + 弹力带面拉 + 俯身划船（先沉肩再夹背，顶峰停顿 2 秒）。'
  },
  {
    id: 'pecs',
    name: '胸大肌 / 胸小肌',
    state: 'tight',
    color: 0xE05252,
    badge: '🔴 过紧需放松拉伸',
    cam: 'front',
    dayId: 'dayA',
    basis: '体测依据：侧面自然站姿显示肩峰略微前扣、手背偏向前方，属于长期看电脑引起的胸前肌群紧张缩短。',
    rx: '处方（Day A）：门框胸肌拉伸 40 秒×2 组 + 靠墙天使打开胸廓，把肩头自然拉回中立位。'
  },
  {
    id: 'neck',
    name: '胸锁乳突肌 / 颈前',
    state: 'tight',
    color: 0xE05252,
    badge: '🔴 过紧需放松回正',
    cam: 'side',
    dayId: 'dayA',
    basis: '体测依据：右侧面铅垂力线显示耳垂略在肩峰前方（轻度头前引），久坐看屏幕时颈前过紧、深层颈屈肌偏弱。',
    rx: '处方（Day A）：每天靠墙收下巴（Chin Tuck）15 次 + 拉伸斜角肌，侧面颈部线条立变修长。'
  },
  {
    id: 'rear-delts',
    name: '三角肌后束',
    state: 'warn',
    color: 0xF0A830,
    badge: '🟡 重点强化开肩',
    cam: 'back',
    dayId: 'dayA',
    basis: '体测依据：你天生肩宽舒展、没明显斜方肌代偿耸肩，但肩后束薄弱导致肩头轻微前扣。',
    rx: '处方（Day A）：弹力带面拉（拉向眉心并外旋），3–4 周就能雕出立体直角肩和薄背感。'
  },
  {
    id: 'upper-glutes',
    name: '臀大肌上部 & 臀中肌',
    state: 'warn',
    color: 0xF0A830,
    badge: '🟡 重点强化提臀',
    cam: 'back',
    dayId: 'dayB',
    basis: '体测依据：臀围 92cm 底子很好，但背面看臀上缘和外侧饱满度还有很大空间，抬高臀线视觉重心最显腿长。',
    rx: '处方（Day B）：蚌式开合 + 负重臀桥（顶峰停顿 2 秒）+ 提臀版保加利亚蹲 + 罗马尼亚硬拉。'
  },
  {
    id: 'core',
    name: '深层腹横肌（核心）',
    state: 'warn',
    color: 0xF0A830,
    badge: '🟡 重点强化收腰',
    cam: 'front',
    dayId: 'dayC',
    basis: '体测依据：腹部已很平整无假性小腹，但想在不节食掉体重的前提下把腰围从 69 收紧到 65–66cm，需强化深层“天然束腰”腹横肌。',
    rx: '处方（Day C）：死虫式（下背贴垫）+ 沉肩平板支撑 + 侧平板支撑雕腰线。'
  },
  {
    id: 'lower-back',
    name: '竖脊肌 / 腰椎稳定',
    state: 'good',
    color: 0x36B37E,
    badge: '🟢 状态优秀',
    cam: 'side',
    dayId: 'dayC',
    basis: '体测依据：侧面站姿无骨盆前倾、无塌腰；深蹲底部腰椎控制稳健，无明显屁股眨眼。',
    rx: '维持建议：用鸟狗式 + 胸椎旋转保持灵活与稳定即可，避免过度仰卧起坐伤腰。'
  },
  {
    id: 'quads',
    name: '股四头肌（大腿前侧）',
    state: 'good',
    color: 0x36B37E,
    badge: '🟢 状态优秀',
    cam: 'front',
    dayId: 'dayB',
    basis: '体测依据：正面站姿双腿笔直对称、无 X/O 型腿，大腿前侧线条紧实不粗壮。',
    rx: '维持建议：练臀时脚跟发力、身体微前倾，避免代偿把股四头肌练粗。'
  },
  {
    id: 'hamstrings',
    name: '腘绳肌（大腿后侧）',
    state: 'good',
    color: 0x36B37E,
    badge: '🟢 状态优秀',
    cam: 'back',
    dayId: 'dayB',
    basis: '体测依据：全蹲动作柔韧性很好，大腿后侧线条流畅紧致。',
    rx: '提升建议：配合罗马尼亚硬拉强化臀腿交界线，让下臀线更清晰上翘。'
  },
  {
    id: 'calves',
    name: '小腿三头肌 & 踝关节',
    state: 'good',
    color: 0x36B37E,
    badge: '🟢 状态优秀',
    cam: 'side',
    dayId: 'dayB',
    basis: '体测依据：深蹲全脚掌贴地、脚跟完全不离地，踝背屈活动度远超一般久坐人群，且小腿修长笔直。',
    rx: '维持建议：正式训练时赤脚或穿平底鞋（别穿拖鞋），继续保持优秀发力链！'
  }
];

const WORKOUT_DAYS = [
  {
    id: 'dayA', short: 'Day A', name: '开肩薄背 + 挺拔',
    exercises: [
      { id: 'a1', title: '靠墙天使（Wall Angels）', meta: '3 组 × 12 次 · 休息 30s', cue: '后脑勺、上背、臀贴墙，打开过紧的胸小肌，绝不耸肩。' },
      { id: 'a2', title: '俯卧 Y-T-W 肩胛激活', meta: '3 组 × 每字母 8 次 · 休息 45s', cue: '针对你的 W 字下拉：先沉肩再把肩胛骨向后下方夹紧停顿 2 秒！' },
      { id: 'a3', title: '弹力带 / 徒手面拉（Face Pull）', meta: '4 组 × 15 次 · 休息 45s', cue: '拉向眉心两侧并外旋，精准雕刻三角肌后束与中上背。' },
      { id: 'a4', title: '俯身哑铃 / 弹力带划船', meta: '4 组 × 12 次 · 休息 45s', cue: '手肘贴身向髋部拉，顶峰夹背 1 秒。' },
      { id: 'a5', title: '门框胸肌拉伸 + 靠墙收下巴', meta: '2 组 × 40 秒', cue: '放松胸前与颈前，回正轻度头前引。' }
    ]
  },
  {
    id: 'dayB', short: 'Day B', name: '提臀上缘 + 腿部线条',
    exercises: [
      { id: 'b1', title: '蚌式开合（可加翘臀圈）', meta: '3 组 × 每侧 15 次 · 休息 30s', cue: '骨盆稳住不后翻，专注激活臀中肌上缘。' },
      { id: 'b2', title: '负重 / 徒手臀桥（顶峰停顿）', meta: '4 组 × 15 次 · 休息 45s', cue: '脚跟发力不顶腰，顶峰夹臀停顿 2 秒。' },
      { id: 'b3', title: '保加利亚分腿蹲（提臀版）', meta: '3 组 × 每侧 10 次 · 休息 60s', cue: '上身前倾 15°、重心放前脚脚跟，精准拉长臀大肌！' },
      { id: 'b4', title: '罗马尼亚硬拉（小哑铃/水瓶）', meta: '4 组 × 12 次 · 休息 45s', cue: '微屈膝、髋部后推，雕刻下臀线与腘绳肌。' },
      { id: 'b5', title: '跪姿后抬腿 + 侧抬腿', meta: '3 组 × 每侧 15 次 · 休息 30s', cue: '收紧核心不塌腰，把臀上缘练到微灼热感。' }
    ]
  },
  {
    id: 'dayC', short: 'Day C', name: '深层核心 + 沙漏收腰',
    exercises: [
      { id: 'c1', title: '死虫式（Dead Bug）', meta: '3 组 × 12 次 · 休息 30s', cue: '下背全程死贴瑜伽垫，精准激活深层腹横肌收腰。' },
      { id: 'c2', title: '平板支撑（沉肩夹臀版）', meta: '3 组 × 45 秒 · 休息 45s', cue: '肋骨向肚脐收紧，保持均匀呼吸。' },
      { id: 'c3', title: '侧平板支撑（雕腰线）', meta: '3 组 × 每侧 30 秒 · 休息 30s', cue: '收紧下侧腰腹，改善腰臀比。' },
      { id: 'c4', title: '鸟狗式（Bird-Dog）', meta: '3 组 × 每侧 10 次 · 休息 30s', cue: '慢速伸展对侧手脚，强化竖脊肌与背臀联动。' },
      { id: 'c5', title: '四足跪姿胸椎旋转', meta: '2 组 × 每侧 8 次', cue: '改善深蹲底部胸椎微前倾。' }
    ]
  }
];

const DEFAULT_STATE = {
  profile: { height: '163', weight: '50', waist: '69', hip: '92', shoulder: '39', thigh: '' },
  snapshots: [{ date: '2026-12-30', weight: '50', waist: '69', hip: '92' }],
  activeDay: 'dayA',
  workoutChecks: {},
  completedSessions: []
};

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const p = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE), ...p,
      profile: { ...DEFAULT_STATE.profile, ...(p.profile || {}) },
      workoutChecks: p.workoutChecks || {},
      completedSessions: p.completedSessions || [],
      snapshots: p.snapshots || DEFAULT_STATE.snapshots
    };
  } catch { return structuredClone(DEFAULT_STATE); }
}

let state = loadState();
let photoUrls = {};
function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }

// IndexedDB
function openDb() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
async function dbPut(k, v) { const db = await openDb(); return new Promise((r, j) => { const tx = db.transaction(STORE_NAME, 'readwrite'); tx.objectStore(STORE_NAME).put(v, k); tx.oncomplete = r; tx.onerror = () => j(tx.error); }); }
async function dbGet(k) { const db = await openDb(); return new Promise((r, j) => { const tx = db.transaction(STORE_NAME, 'readonly'); const q = tx.objectStore(STORE_NAME).get(k); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }); }
async function dbDelete(k) { const db = await openDb(); return new Promise((r, j) => { const tx = db.transaction(STORE_NAME, 'readwrite'); tx.objectStore(STORE_NAME).delete(k); tx.oncomplete = r; tx.onerror = () => j(tx.error); }); }
async function dbClear() { const db = await openDb(); return new Promise((r, j) => { const tx = db.transaction(STORE_NAME, 'readwrite'); tx.objectStore(STORE_NAME).clear(); tx.oncomplete = r; tx.onerror = () => j(tx.error); }); }

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

// ================= THREE.JS ANATOMICAL MUSCLE MODEL =================
let scene, camera, renderer, controls;
let muscleRoot = null;
let plumbGroup = null;
let scanGroup = null;
let muscleMeshes = []; // [{ mesh, muscleId, baseColor }]
let selectedMuscleId = 'mid-traps';
let currentSource = 'muscle';
let currentPose = 'current';
let showPlumb = true;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function initThree() {
  const stage = document.getElementById('threeStage');
  const w = stage.clientWidth || 360;
  const h = stage.clientHeight || 390;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 50);
  camera.position.set(1.25, 1.15, 2.35);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  stage.insertBefore(renderer.domElement, stage.firstChild);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.88, 0);
  controls.minDistance = 0.85;
  controls.maxDistance = 5.0;

  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x262d33, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.45);
  key.position.set(2.5, 3.8, 3.0);
  scene.add(key);
  const backRim = new THREE.DirectionalLight(0x8bc2d9, 0.95);
  backRim.position.set(-2.5, 2.5, -2.8);
  scene.add(backRim);

  // Pedestal
  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.02, 48),
    new THREE.MeshStandardMaterial({ color: 0x22292d, roughness: 0.75, metalness: 0.15 })
  );
  disk.position.y = -0.01;
  scene.add(disk);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.43, 0.455, 48),
    new THREE.MeshBasicMaterial({ color: 0x4cc9b0, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.002;
  scene.add(ring);

  buildAnatomicalModel();

  // Tap-to-select muscle (distinguish tap vs drag)
  renderer.domElement.addEventListener('pointerdown', e => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  renderer.domElement.addEventListener('pointerup', e => {
    if (currentSource !== 'muscle') return;
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(muscleMeshes.map(m => m.mesh), false);
    if (hits.length > 0) {
      const mId = hits[0].object.userData.muscleId;
      if (mId) selectMuscle(mId, false);
    }
  });

  window.addEventListener('resize', () => {
    const nw = stage.clientWidth, nh = stage.clientHeight;
    if (nw > 0 && nh > 0) {
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }
  });

  const clock = new THREE.Clock();
  (function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    // Subtle breathing pulse on selected muscle
    for (const item of muscleMeshes) {
      if (item.muscleId === selectedMuscleId) {
        item.mesh.material.emissiveIntensity = 0.45 + 0.25 * Math.sin(t * 4.0);
      } else {
        item.mesh.material.emissiveIntensity = 0.14;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  })();
}

function buildAnatomicalModel() {
  if (muscleRoot) { scene.remove(muscleRoot); muscleRoot = null; }
  if (plumbGroup) { scene.remove(plumbGroup); plumbGroup = null; }
  muscleMeshes = [];
  muscleRoot = new THREE.Group();
  plumbGroup = new THREE.Group();

  const H = (parseFloat(state.profile.height) || 163) / 100;
  const waistCm = parseFloat(state.profile.waist) || 69;
  const hipCm = parseFloat(state.profile.hip) || 92;
  const shoulderCm = parseFloat(state.profile.shoulder) || 39;
  const isTarget = currentPose === 'target';

  const effWaist = (isTarget ? Math.max(62, waistCm - 3) : waistCm) / 100;
  const effHip = (isTarget ? hipCm + 1.5 : hipCm) / 100;
  const headFwd = isTarget ? 0.004 : 0.036;
  const shFwd = isTarget ? -0.004 : 0.022;
  const gluteBoost = isTarget ? 0.022 : 0.0;

  const waistRx = effWaist / (2 * Math.PI) * 1.15;
  const waistRz = effWaist / (2 * Math.PI) * 0.85;
  const hipRx = effHip / (2 * Math.PI) * 1.16;
  const hipRz = effHip / (2 * Math.PI) * 0.86;
  const shRx = shoulderCm / 200;

  // Translucent anatomical body shell (so muscles pop clearly inside/on surface!)
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x9eb2bf, roughness: 0.45, metalness: 0.05,
    transparent: true, opacity: 0.22, depthWrite: false
  });
  const spineMat = new THREE.MeshStandardMaterial({ color: 0xd8e0e6, roughness: 0.6, transparent: true, opacity: 0.45 });

  function makeLoft(slices, segs, mat) {
    const pos = [], idx = [];
    for (let i = 0; i < slices.length; i++) {
      const [yf, rx, rz, zOff] = slices[i];
      const y = yf * H;
      for (let j = 0; j < segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        pos.push(Math.cos(a) * rx, y, Math.sin(a) * rz + zOff);
      }
    }
    for (let i = 0; i < slices.length - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = i * segs + j, b = i * segs + jn, c = (i + 1) * segs + j, d = (i + 1) * segs + jn;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }

  // Body shell (torso + head + limbs)
  const shellSlices = [
    [0.48, hipRx * 0.90, hipRz * 0.88, -0.004],
    [0.52, hipRx,        hipRz + gluteBoost * 0.4, -0.014 - gluteBoost * 0.4],
    [0.58, hipRx * 0.92, hipRz * 0.90 + gluteBoost * 0.5, -0.010 - gluteBoost * 0.5],
    [0.65, waistRx,      waistRz, 0.002],
    [0.73, waistRx * 1.15, waistRz * 1.10, 0.010],
    [0.80, shRx * 0.88,  0.090, shFwd * 0.5],
    [0.84, 0.052,        0.052, headFwd * 0.6]
  ];
  muscleRoot.add(makeLoft(shellSlices, 32, shellMat));

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.084, 24, 20), shellMat);
  head.scale.set(0.86, 1.12, 0.96);
  head.position.set(0, H * 0.935, headFwd);
  muscleRoot.add(head);

  const neckShell = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, H * 0.06, 20), shellMat);
  neckShell.position.set(0, H * 0.865, headFwd * 0.78);
  neckShell.rotation.x = headFwd * 3.8;
  muscleRoot.add(neckShell);

  // Subtle spine column inside torso
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, H * 0.34, 12), spineMat);
  spine.position.set(0, H * 0.68, -0.042);
  muscleRoot.add(spine);

  [-1, 1].forEach(side => {
    const lx = side * hipRx * 0.46;
    const thighS = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, H * 0.19, 10, 16), shellMat);
    thighS.position.set(lx, H * 0.38, 0);
    muscleRoot.add(thighS);
    const shinS = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, H * 0.21, 10, 16), shellMat);
    shinS.position.set(lx * 0.96, H * 0.145, -0.004);
    muscleRoot.add(shinS);
    const armU = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, H * 0.15, 8, 14), shellMat);
    armU.position.set(side * shRx * 0.96, H * 0.72, shFwd);
    armU.rotation.z = side * 0.16;
    muscleRoot.add(armU);
    const armF = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, H * 0.15, 8, 14), shellMat);
    armF.position.set(side * shRx * 1.14, H * 0.56, shFwd + 0.015);
    armF.rotation.z = side * 0.10;
    muscleRoot.add(armF);
  });

  // Helper to add sculpted anatomical muscle belly
  function addMuscle(muscleId, geo, pos, scale = [1,1,1], rot = [0,0,0]) {
    const info = MUSCLE_DATA.find(m => m.id === muscleId);
    // In target mode, warn/tight muscles subtly shift toward healthier tone
    const col = isTarget && info.state !== 'good' ? 0x52C99A : info.color;
    const mat = new THREE.MeshStandardMaterial({
      color: col, emissive: col, emissiveIntensity: 0.14,
      roughness: 0.36, metalness: 0.08
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rot);
    mesh.userData.muscleId = muscleId;
    muscleRoot.add(mesh);
    muscleMeshes.push({ mesh, muscleId, baseColor: col });
  }

  // 1) Pectoralis Major / Minor (paired chest fans - TIGHT RED)
  [-1, 1].forEach(s => {
    addMuscle('pecs', new THREE.SphereGeometry(0.068, 20, 16),
      [s * 0.072, H * 0.768, 0.068 + shFwd * 0.5], [1.18, 0.76, 0.42], [0.1, -s * 0.28, s * 0.12]);
  });

  // 2) Sternocleidomastoid / Anterior Neck (paired - TIGHT RED)
  [-1, 1].forEach(s => {
    addMuscle('neck', new THREE.CapsuleGeometry(0.014, H * 0.055, 8, 12),
      [s * 0.026, H * 0.865, 0.018 + headFwd * 0.85], [1, 1, 0.85], [headFwd * 4.5, 0, -s * 0.18]);
  });

  // 3) Mid & Lower Trapezius + Rhomboids (diamond upper-mid back - WARN AMBER)
  [-1, 1].forEach(s => {
    addMuscle('mid-traps', new THREE.SphereGeometry(0.058, 20, 16),
      [s * 0.055, H * 0.765, -0.062 + shFwd * 0.2], [1.05, 1.38, 0.36], [-0.08, s * 0.22, -s * 0.18]);
    // Lower trap V-taper
    addMuscle('mid-traps', new THREE.CapsuleGeometry(0.022, H * 0.07, 8, 12),
      [s * 0.032, H * 0.705, -0.056], [1.1, 1, 0.55], [0, 0, s * 0.26]);
  });

  // 4) Rear Deltoids (paired back of shoulders - WARN AMBER)
  [-1, 1].forEach(s => {
    addMuscle('rear-delts', new THREE.SphereGeometry(0.044, 18, 14),
      [s * (shRx * 0.88), H * 0.785, -0.026 + shFwd], [0.95, 1.05, 0.85], [0, 0, s * 0.2]);
  });

  // 5) Deep Core / Transverse Abdominis & Rectus band (WARN AMBER)
  [-1, 1].forEach(s => {
    for (let r = 0; r < 3; r++) {
      addMuscle('core', new THREE.SphereGeometry(0.032, 16, 12),
        [s * 0.030, H * (0.615 + r * 0.038), waistRz * 0.82], [0.95, 0.78, 0.45]);
    }
    // Side obliques / TVA wrap
    addMuscle('core', new THREE.CapsuleGeometry(0.022, H * 0.085, 8, 12),
      [s * (waistRx * 0.84), H * 0.648, 0.012], [0.65, 1.0, 1.15], [0, 0, -s * 0.08]);
  });

  // 6) Upper Glutes & Glute Medius (paired sculpted glute bellies - WARN AMBER)
  [-1, 1].forEach(s => {
    addMuscle('upper-glutes', new THREE.SphereGeometry(0.076, 22, 18),
      [s * hipRx * 0.46, H * 0.545, -hipRz * 0.72 - gluteBoost * 0.9], [1.05, 1.08, 0.72 + gluteBoost * 4]);
    addMuscle('upper-glutes', new THREE.SphereGeometry(0.052, 18, 14),
      [s * hipRx * 0.76, H * 0.568, -hipRz * 0.32 - gluteBoost * 0.4], [0.75, 0.92, 0.82]);
  });

  // 7) Erector Spinae / Lower Back (paired columns - GOOD GREEN)
  [-1, 1].forEach(s => {
    addMuscle('lower-back', new THREE.CapsuleGeometry(0.022, H * 0.09, 8, 12),
      [s * 0.030, H * 0.635, -waistRz * 0.76], [1.0, 1.0, 0.65]);
  });

  // 8) Quadriceps (paired front thighs - GOOD GREEN)
  [-1, 1].forEach(s => {
    const lx = s * hipRx * 0.46;
    addMuscle('quads', new THREE.CapsuleGeometry(0.038, H * 0.16, 10, 14),
      [lx, H * 0.385, 0.022], [1.05, 1.0, 0.85]);
  });

  // 9) Hamstrings (paired back thighs - GOOD GREEN)
  [-1, 1].forEach(s => {
    const lx = s * hipRx * 0.46;
    addMuscle('hamstrings', new THREE.CapsuleGeometry(0.035, H * 0.155, 10, 14),
      [lx, H * 0.385, -0.024], [1.0, 1.0, 0.82]);
  });

  // 10) Calves / Gastrocnemius (paired back lower legs - GOOD GREEN)
  [-1, 1].forEach(s => {
    const lx = s * hipRx * 0.44;
    addMuscle('calves', new THREE.SphereGeometry(0.036, 16, 14),
      [lx, H * 0.195, -0.022], [0.92, 1.75, 0.85]);
  });

  // ===== 3D SIDE POSTURE PLUMB LINE (Ear -> Shoulder -> Hip -> Knee -> Ankle) =====
  const px = shRx + 0.11;
  // Ideal vertical cyan dashed plumb line
  const idealPts = [new THREE.Vector3(px, 0.02, 0), new THREE.Vector3(px, H * 0.99, 0)];
  const idealGeo = new THREE.BufferGeometry().setFromPoints(idealPts);
  const idealLine = new THREE.Line(idealGeo, new THREE.LineBasicMaterial({ color: 0x4CC9B0, transparent: true, opacity: 0.7 }));
  plumbGroup.add(idealLine);

  // Actual 5 anatomical landmarks in Z (side profile)
  const landmarks = [
    new THREE.Vector3(px, H * 0.925, headFwd),    // Ear
    new THREE.Vector3(px, H * 0.805, shFwd),      // Shoulder acromion
    new THREE.Vector3(px, H * 0.525, 0.0),        // Hip trochanter
    new THREE.Vector3(px, H * 0.275, 0.002),      // Knee
    new THREE.Vector3(px, H * 0.045, 0.0)         // Ankle malleolus
  ];
  const actualLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(landmarks),
    new THREE.LineBasicMaterial({ color: isTarget ? 0x36B37E : 0xF0A830 })
  );
  plumbGroup.add(actualLine);

  landmarks.forEach((pt, idx) => {
    const isShifted = !isTarget && (idx === 0 || idx === 1);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 14, 12),
      new THREE.MeshBasicMaterial({ color: isShifted ? 0xE05252 : 0x36B37E })
    );
    dot.position.copy(pt);
    plumbGroup.add(dot);
  });

  muscleRoot.visible = currentSource === 'muscle';
  plumbGroup.visible = currentSource === 'muscle' && showPlumb;
  scene.add(muscleRoot);
  scene.add(plumbGroup);
}

function selectMuscle(muscleId, moveCamera = true) {
  selectedMuscleId = muscleId;
  const info = MUSCLE_DATA.find(m => m.id === muscleId) || MUSCLE_DATA[0];

  const card = document.getElementById('muscleInspector');
  card.className = `card inspector-card state-${info.state}`;
  const badge = document.getElementById('insBadge');
  badge.className = `status-pill ${info.state}`;
  badge.textContent = info.badge;
  document.getElementById('insTitle').textContent = info.name;
  document.getElementById('insBasis').textContent = info.basis;
  document.getElementById('insRx').textContent = info.rx;
  document.getElementById('insTrainBtn').onclick = () => {
    state.activeDay = info.dayId;
    saveState();
    switchTab('workout');
  };

  document.querySelectorAll('#muscleDirectory .m-pill').forEach(p => {
    p.classList.toggle('selected', p.dataset.mid === muscleId);
  });

  if (moveCamera && info.cam) setCameraView(info.cam);
}

function renderMuscleDirectory() {
  const wrap = document.getElementById('muscleDirectory');
  wrap.innerHTML = '';
  MUSCLE_DATA.forEach(m => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.mid = m.id;
    btn.className = `m-pill${m.id === selectedMuscleId ? ' selected' : ''}`;
    const hex = '#' + m.color.toString(16).padStart(6, '0');
    btn.innerHTML = `<i style="background:${hex}"></i>${m.name.split('（')[0].split(' / ')[0]}`;
    btn.addEventListener('click', () => selectMuscle(m.id, true));
    wrap.appendChild(btn);
  });
}

async function loadUserScanGlb(blob, fileName = 'ying.glb') {
  if (scanGroup) { scene.remove(scanGroup); scanGroup = null; }
  const buf = await blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(buf, '', gltf => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(), center = new THREE.Vector3();
      box.getSize(size); box.getCenter(center);
      const H = (parseFloat(state.profile.height) || 163) / 100;
      const scale = size.y > 0.05 ? (H / size.y) : 1;
      root.scale.setScalar(scale);
      root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      scanGroup = new THREE.Group();
      scanGroup.add(root);
      scanGroup.visible = currentSource === 'scan';
      scene.add(scanGroup);
      document.getElementById('scanEmptyOverlay').classList.add('hidden');
      document.getElementById('scanFileMeta').textContent = `已加载：${fileName}（${(blob.size / 1024 / 1024).toFixed(1)} MB · 仅存本机）`;
      resolve();
    }, reject);
  });
}

function setModelSource(src) {
  currentSource = src;
  document.querySelectorAll('#modelSourceSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.src === src));
  document.getElementById('muscleControls').classList.toggle('hidden', src !== 'muscle');
  document.getElementById('muscleLegend').classList.toggle('hidden', src !== 'muscle');
  document.getElementById('scanControls').classList.toggle('hidden', src !== 'scan');
  if (muscleRoot) muscleRoot.visible = src === 'muscle';
  if (plumbGroup) plumbGroup.visible = src === 'muscle' && showPlumb;
  if (scanGroup) scanGroup.visible = src === 'scan';
  document.getElementById('scanEmptyOverlay').classList.toggle('hidden', !(src === 'scan' && !scanGroup));
}

function setCameraView(view) {
  const presets = {
    front: [0, 0.95, 2.55],
    side:  [2.55, 0.95, 0],
    back:  [0, 0.95, -2.55],
    iso:   [1.25, 1.15, 2.35]
  };
  const p = presets[view] || presets.iso;
  camera.position.set(...p);
  controls.target.set(0, 0.88, 0);
  controls.update();
}

// ================= WORKOUT TAB =================
let timerInterval = null, timerLeft = 45;
function updateTimerDisplay() {
  document.getElementById('timerDisplay').textContent =
    `${String(Math.floor(timerLeft / 60)).padStart(2, '0')}:${String(timerLeft % 60).padStart(2, '0')}`;
}
function startRestTimer(sec) {
  clearInterval(timerInterval);
  timerLeft = sec; updateTimerDisplay();
  timerInterval = setInterval(() => {
    timerLeft -= 1; updateTimerDisplay();
    if (timerLeft <= 0) { clearInterval(timerInterval); showToast('⏰ 休息结束，开始下一组！'); }
  }, 1000);
}

function renderWorkout() {
  const today = todayKey();
  const pillsWrap = document.getElementById('workoutDayPills');
  pillsWrap.innerHTML = '';
  WORKOUT_DAYS.forEach(d => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `day-pill${state.activeDay === d.id ? ' active' : ''}`;
    btn.innerHTML = `<span class="dp-top">${d.short}</span><span class="dp-main">${d.name.split(' ')[0]}</span>`;
    btn.addEventListener('click', () => { state.activeDay = d.id; saveState(); renderWorkout(); });
    pillsWrap.appendChild(btn);
  });

  const day = WORKOUT_DAYS.find(d => d.id === state.activeDay) || WORKOUT_DAYS[0];
  const listEl = document.getElementById('exerciseList');
  listEl.innerHTML = '';
  let doneCount = 0;

  day.exercises.forEach(ex => {
    const ck = `${today}::${day.id}::${ex.id}`;
    const done = Boolean(state.workoutChecks[ck]);
    if (done) doneCount++;
    const card = document.createElement('div');
    card.className = `ex-card${done ? ' done' : ''}`;
    card.innerHTML = `
      <div class="ex-top">
        <div class="check-box">${done ? '✓' : ''}</div>
        <div>
          <div class="ex-title">${ex.title}</div>
          <div class="ex-meta">${ex.meta}</div>
          <div class="ex-cue">${ex.cue}</div>
        </div>
      </div>`;
    card.addEventListener('click', () => { state.workoutChecks[ck] = !state.workoutChecks[ck]; saveState(); renderWorkout(); });
    listEl.appendChild(card);
  });

  document.getElementById('wkDoneCount').textContent = String(state.completedSessions.length);
  document.getElementById('wkTodayPct').textContent = `${Math.round((doneCount / day.exercises.length) * 100)}%`;
  document.getElementById('wkTodayFrac').textContent = `${doneCount}/${day.exercises.length} 动作`;
}

// ================= PROFILE TAB =================
let activePhotoSlot = null;
function renderProfile() {
  const p = state.profile;
  ['height', 'weight', 'waist', 'hip', 'shoulder', 'thigh'].forEach(k => {
    const el = document.getElementById(`f-${k}`);
    if (el) el.value = p[k] || '';
  });
  const h = parseFloat(p.height) || 163, w = parseFloat(p.weight) || 50;
  const waist = parseFloat(p.waist) || 69, hip = parseFloat(p.hip) || 92;
  document.getElementById('profileMetricsMini').textContent =
    `BMI ${(w / ((h / 100) ** 2)).toFixed(1)} · WHR ${(waist / hip).toFixed(2)}`;

  document.getElementById('snapshotHistory').innerHTML = (state.snapshots || []).slice(-6).reverse().map(s =>
    `<div class="snap-row"><span>${s.date}</span><span>${s.weight}kg · 腰${s.waist} / 臀${s.hip}</span></div>`
  ).join('');

  const grid = document.getElementById('photoSlotsMini');
  grid.innerHTML = '';
  [{ id: 'front', label: '正面' }, { id: 'side', label: '侧面' }, { id: 'back', label: '背面' }].forEach(s => {
    const div = document.createElement('div');
    div.className = 'mini-photo';
    div.innerHTML = photoUrls[s.id] ? `<img src="${photoUrls[s.id]}" alt="${s.label}">` : `<span>+ ${s.label}</span>`;
    div.addEventListener('click', () => { activePhotoSlot = s.id; const inp = document.getElementById('photoFileInput'); inp.value = ''; inp.click(); });
    grid.appendChild(div);
  });
}

function switchTab(tab) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${tab}`).classList.add('active');
  document.querySelectorAll('.tab-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'workout') renderWorkout();
  if (tab === 'profile') renderProfile();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// Bindings
document.querySelectorAll('.tab-item').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
document.querySelectorAll('#modelSourceSeg .seg-btn').forEach(b => b.addEventListener('click', () => setModelSource(b.dataset.src)));
document.querySelectorAll('[data-pose]').forEach(btn => {
  btn.addEventListener('click', () => {
    currentPose = btn.dataset.pose;
    document.querySelectorAll('[data-pose]').forEach(b => b.classList.toggle('active', b.dataset.pose === currentPose));
    buildAnatomicalModel();
    showToast(currentPose === 'target' ? '✨ 已对比 4 周目标体态与力线' : '已切换到当前体态评估');
  });
});
document.getElementById('togglePlumbBtn').addEventListener('click', e => {
  showPlumb = !showPlumb;
  e.target.classList.toggle('active', showPlumb);
  if (plumbGroup) plumbGroup.visible = currentSource === 'muscle' && showPlumb;
});
document.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => setCameraView(b.dataset.cam)));
document.getElementById('resetCamBtn').addEventListener('click', () => setCameraView('iso'));

const triggerGlb = () => { const i = document.getElementById('glbFileInput'); i.value = ''; i.click(); };
document.getElementById('importGlbBtn').addEventListener('click', triggerGlb);
document.getElementById('importGlbBtnOverlay').addEventListener('click', triggerGlb);
document.getElementById('glbFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    showToast('正在加载 GLB 扫描…');
    await dbPut(GLB_KEY, { blob: file, name: file.name, updatedAt: Date.now() });
    await loadUserScanGlb(file, file.name);
    setModelSource('scan');
    showToast('✅ 已保存在本机');
  } catch { showToast('GLB 加载失败'); }
});
document.getElementById('removeGlbBtn').addEventListener('click', async () => {
  if (!scanGroup) return;
  scene.remove(scanGroup); scanGroup = null;
  await dbDelete(GLB_KEY);
  document.getElementById('scanEmptyOverlay').classList.remove('hidden');
  showToast('已清除本机扫描');
});

document.querySelectorAll('.t-btn[data-sec]').forEach(b => b.addEventListener('click', () => startRestTimer(Number(b.dataset.sec))));
document.getElementById('timerStopBtn').addEventListener('click', () => { clearInterval(timerInterval); timerLeft = 45; updateTimerDisplay(); });
document.getElementById('completeWorkoutBtn').addEventListener('click', () => {
  const k = `${todayKey()}::${state.activeDay}`;
  if (!state.completedSessions.includes(k)) { state.completedSessions.push(k); saveState(); renderWorkout(); showToast('🎉 今日训练打卡完成！'); }
  else showToast('今天这套已打卡 ✓');
});

document.querySelectorAll('[data-field]').forEach(inp => {
  inp.addEventListener('input', e => {
    state.profile[e.target.dataset.field] = e.target.value;
    saveState(); buildAnatomicalModel(); renderProfile();
  });
});
document.getElementById('saveSnapshotBtn').addEventListener('click', () => {
  const p = state.profile;
  state.snapshots.push({ date: todayKey(), weight: p.weight, waist: p.waist, hip: p.hip });
  saveState(); renderProfile(); showToast('✓ 已保存围度快照');
});
document.getElementById('copySummaryBtn').addEventListener('click', async () => {
  const p = state.profile;
  try {
    await navigator.clipboard.writeText(`【形语 BodyLab】${p.height}cm/${p.weight}kg · 腰${p.waist}/臀${p.hip} · 已打卡 ${state.completedSessions.length} 次`);
    showToast('✅ 已复制进度');
  } catch { showToast('请手动复制'); }
});
document.getElementById('photoFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  if (!file || !activePhotoSlot) return;
  await dbPut(activePhotoSlot, { blob: file, updatedAt: Date.now() });
  if (photoUrls[activePhotoSlot]) URL.revokeObjectURL(photoUrls[activePhotoSlot]);
  photoUrls[activePhotoSlot] = URL.createObjectURL(file);
  renderProfile(); showToast('✓ 照片已存本机');
});
document.getElementById('clearAllBtn').addEventListener('click', async () => {
  if (!confirm('确定清空本机照片和扫描文件？')) return;
  await dbClear();
  Object.values(photoUrls).forEach(u => URL.revokeObjectURL(u));
  photoUrls = {};
  if (scanGroup) { scene.remove(scanGroup); scanGroup = null; }
  renderProfile(); showToast('已清空本机数据');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

// Boot
initThree();
renderMuscleDirectory();
selectMuscle('mid-traps', false);
renderWorkout();
(async () => {
  try {
    for (const id of ['front', 'side', 'back']) {
      const rec = await dbGet(id);
      if (rec?.blob) photoUrls[id] = URL.createObjectURL(rec.blob);
    }
    const glbRec = await dbGet(GLB_KEY);
    if (glbRec?.blob) await loadUserScanGlb(glbRec.blob, glbRec.name || 'ying.glb');
  } catch {}
})();
