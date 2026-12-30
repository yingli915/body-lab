import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { renderAnatomySvg } from './anatomy-svg.js';

const STORAGE_KEY = 'bodylab_v5_state';
const DB_NAME = 'bodylab_photos_db';
const STORE_NAME = 'photos';
const GLB_KEY = '__user_scan_glb__';
const DEFAULT_GLB_URL = './ying-body-clean.glb';

const MUSCLE_DATA = [
  {
    id: 'mid-traps', name: '中下斜方肌 & 菱形肌', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化唤醒', aview: 'back', cam: 'back', dayId: 'dayA',
    match: (yf, x, z) => yf >= 0.67 && yf <= 0.83 && z < -0.01 && Math.abs(x) < 0.14,
    basis: '体测依据：你的背面 W 字下拉截图中，双肘偏外、肩胛骨向脊柱后下方夹紧幅度偏弱；与侧面轻度圆肩完全对应。',
    rx: '处方（Day A）：俯卧 Y-T-W 激活 + 弹力带面拉 + 俯身划船（先沉肩再夹背，顶峰停顿 2 秒）。'
  },
  {
    id: 'pecs', name: '胸大肌 / 胸小肌', state: 'tight', color: 0xE05252,
    badge: '🔴 过紧需放松拉伸', aview: 'front', cam: 'front', dayId: 'dayA',
    match: (yf, x, z) => yf >= 0.70 && yf <= 0.82 && z >= 0.01 && Math.abs(x) < 0.16,
    basis: '体测依据：侧面自然站姿显示肩峰略微前扣、手背偏向前方，属于长期看电脑引起的胸前肌群紧张缩短。',
    rx: '处方（Day A）：门框胸肌拉伸 40 秒×2 组 + 靠墙天使打开胸廓，把肩头自然拉回中立位。'
  },
  {
    id: 'neck', name: '胸锁乳突肌 / 颈前', state: 'tight', color: 0xE05252,
    badge: '🔴 过紧需放松回正', aview: 'side', cam: 'side', dayId: 'dayA',
    match: (yf, x) => yf > 0.83 && yf <= 0.91 && Math.abs(x) < 0.09,
    basis: '体测依据：右侧面铅垂力线显示耳垂略在肩峰前方（轻度头前引），久坐看屏幕时颈前过紧、深层颈屈肌偏弱。',
    rx: '处方（Day A）：每天靠墙收下巴（Chin Tuck）15 次 + 拉伸斜角肌，侧面颈部线条立变修长。'
  },
  {
    id: 'rear-delts', name: '三角肌后束', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化开肩', aview: 'back', cam: 'back', dayId: 'dayA',
    match: (yf, x, z) => yf >= 0.72 && yf <= 0.84 && Math.abs(x) >= 0.14 && Math.abs(x) < 0.28 && z <= 0.02,
    basis: '体测依据：你天生肩宽舒展、没明显斜方肌代偿耸肩，但肩后束薄弱导致肩头轻微前扣。',
    rx: '处方（Day A）：弹力带面拉（拉向眉心并外旋），3–4 周就能雕出立体直角肩和薄背感。'
  },
  {
    id: 'upper-glutes', name: '臀大肌上部 & 臀中肌', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化提臀', aview: 'back', cam: 'back', dayId: 'dayB',
    match: (yf, x, z) => yf >= 0.46 && yf <= 0.60 && z < 0.01 && Math.abs(x) < 0.22,
    basis: '体测依据：臀围 92cm 底子很好，但背面看臀上缘和外侧饱满度还有很大空间，抬高臀线视觉重心最显腿长。',
    rx: '处方（Day B）：蚌式开合 + 负重臀桥（顶峰停顿 2 秒）+ 提臀版保加利亚蹲 + 罗马尼亚硬拉。'
  },
  {
    id: 'core', name: '深层腹横肌（核心）', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化收腰', aview: 'front', cam: 'front', dayId: 'dayC',
    match: (yf, x, z) => yf >= 0.58 && yf < 0.70 && z >= 0.0 && Math.abs(x) < 0.17,
    basis: '体测依据：腹部已很平整无假性小腹，但想在不节食掉体重的前提下把腰围从 69 收紧到 65–66cm，需强化深层腹横肌。',
    rx: '处方（Day C）：死虫式（下背贴垫）+ 沉肩平板支撑 + 侧平板支撑雕腰线。'
  },
  {
    id: 'lower-back', name: '竖脊肌 / 腰椎稳定', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', aview: 'back', cam: 'side', dayId: 'dayC',
    match: (yf, x, z) => yf > 0.60 && yf < 0.67 && z < 0.0 && Math.abs(x) < 0.16,
    basis: '体测依据：侧面站姿无骨盆前倾、无塌腰；深蹲底部腰椎控制稳健，无明显屁股眨眼。',
    rx: '维持建议：用鸟狗式 + 胸椎旋转保持灵活与稳定即可。'
  },
  {
    id: 'quads', name: '股四头肌（大腿前侧）', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', aview: 'front', cam: 'front', dayId: 'dayB',
    match: (yf, x, z) => yf >= 0.28 && yf < 0.48 && z >= 0.0,
    basis: '体测依据：正面站姿双腿笔直对称、无 X/O 型腿，大腿前侧线条紧实不粗壮。',
    rx: '维持建议：练臀时脚跟发力、身体微前倾，避免代偿把股四头肌练粗。'
  },
  {
    id: 'hamstrings', name: '腘绳肌（大腿后侧）', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', aview: 'back', cam: 'back', dayId: 'dayB',
    match: (yf, x, z) => yf >= 0.28 && yf < 0.46 && z < 0.0,
    basis: '体测依据：全蹲动作柔韧性很好，大腿后侧线条流畅紧致。',
    rx: '提升建议：配合罗马尼亚硬拉强化臀腿交界线，让下臀线更清晰上翘。'
  },
  {
    id: 'calves', name: '小腿三头肌 & 踝关节', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', aview: 'side', cam: 'side', dayId: 'dayB',
    match: (yf) => yf >= 0.04 && yf < 0.28,
    basis: '体测依据：深蹲全脚掌贴地、脚跟完全不离地，踝背屈活动度远超一般久坐人群，且小腿修长笔直。',
    rx: '维持建议：正式训练时赤脚或穿平底鞋（别穿拖鞋），继续保持优秀发力链！'
  }
];
const MUSCLE_MAP = Object.fromEntries(MUSCLE_DATA.map(m => [m.id, m]));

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
  profile: { height: '163', weight: '50', waist: '68', hip: '92', shoulder: '', thigh: '' },
  snapshots: [{ date: '2026-12-30', weight: '50', waist: '68', hip: '92' }],
  activeDay: 'dayA',
  yawDeg: 0,
  heatOpacity: 0.45,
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
let displayMode = 'atlas'; // 'atlas' | 'scan3d'
let atlasView = 'back';    // default back since mid-traps is selected!
let sidePoseTarget = false;
let selectedMuscleId = 'mid-traps';

function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }

function openDb() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE_NAME)) req.result.createObjectStore(STORE_NAME); };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
async function dbPut(k, v) { const db = await openDb(); return new Promise((r, j) => { const tx = db.transaction(STORE_NAME, 'readwrite'); tx.objectStore(STORE_NAME).put(v, k); tx.oncomplete = r; tx.onerror = () => j(tx.error); }); }
async function dbGet(k) { const db = await openDb(); return new Promise((r, j) => { const tx = db.transaction(STORE_NAME, 'readonly'); const q = tx.objectStore(STORE_NAME).get(k); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }); }

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

// ================= MODE A: HIGH-CRAFT ANATOMY SVG =================
function renderAtlas() {
  const stage = document.getElementById('atlasStage');
  stage.innerHTML = renderAnatomySvg(atlasView, MUSCLE_MAP, selectedMuscleId, sidePoseTarget);
  stage.querySelectorAll('.muscle-hit').forEach(g => {
    g.addEventListener('click', () => selectMuscle(g.dataset.mid, false));
  });
  document.querySelectorAll('[data-aview]').forEach(b => {
    b.classList.toggle('active-cam', b.dataset.aview === atlasView);
  });
  document.getElementById('sidePoseRow').style.display = atlasView === 'side' ? 'flex' : 'none';
}

// ================= MODE B: SMOOTHED 3D SCAN (LAZY INIT) =================
let threeReady = false;
let scene, camera, renderer, controls, bodyPivot, realBodyMesh, heatmapMesh;
const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function classifyPoint(yf, x, z) {
  for (const m of MUSCLE_DATA) if (m.match(yf, x, z)) return m;
  return null;
}

function paintHeatmap() {
  if (!heatmapMesh) return;
  const geom = heatmapMesh.geometry;
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const yaw = (state.yawDeg || 0) * Math.PI / 180;
  const cY = Math.cos(yaw), sY = Math.sin(yaw);
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    const wx = lx * cY + lz * sY, wz = -lx * sY + lz * cY;
    const m = classifyPoint(ly / 1.63, wx, wz);
    if (m) {
      col.setHex(m.color);
      if (m.id === selectedMuscleId) col.lerp(new THREE.Color(0xffffff), 0.35);
      colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
    } else {
      colors[i * 3] = 0.25; colors[i * 3 + 1] = 0.30; colors[i * 3 + 2] = 0.34;
    }
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.attributes.color.needsUpdate = true;
}

function mountGltf(gltf) {
  if (bodyPivot) scene.remove(bodyPivot);
  bodyPivot = new THREE.Group();
  const root = gltf.scene;
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3(), center = new THREE.Vector3();
  box.getSize(size); box.getCenter(center);
  const scale = size.y > 0.05 ? (1.63 / size.y) : 1;
  root.scale.setScalar(scale);
  root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  root.updateMatrixWorld(true);

  realBodyMesh = null;
  root.traverse(o => { if (o.isMesh && !realBodyMesh) { realBodyMesh = o; if (o.material) { o.material.roughness = 0.72; o.material.metalness = 0.02; } } });
  bodyPivot.add(root);

  if (realBodyMesh) {
    const g = realBodyMesh.geometry.clone();
    g.applyMatrix4(realBodyMesh.matrixWorld);
    g.computeVertexNormals();
    const pos = g.attributes.position, nrm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nrm.getX(i) * 0.004, pos.getY(i) + nrm.getY(i) * 0.004, pos.getZ(i) + nrm.getZ(i) * 0.004);
    heatmapMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.45, transparent: true, opacity: state.heatOpacity, depthWrite: false
    }));
    bodyPivot.add(heatmapMesh);
    paintHeatmap();
  }
  bodyPivot.rotation.y = (state.yawDeg || 0) * Math.PI / 180;
  scene.add(bodyPivot);
  document.getElementById('stageHint').textContent = 'Taubin 去噪平滑 + 正面校准 · 拖动 360° 查看';
}

async function ensureThreeInit() {
  if (threeReady) return;
  threeReady = true;
  const stage = document.getElementById('threeStage');
  const w = stage.clientWidth || 350, h = stage.clientHeight || 390;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 50);
  camera.position.set(1.15, 1.12, 2.35);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  stage.insertBefore(renderer.domElement, stage.firstChild);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.86, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x444b52, 1.35));
  const k = new THREE.DirectionalLight(0xffffff, 1.25); k.position.set(2.5, 3.5, 3.0); scene.add(k);
  const f = new THREE.DirectionalLight(0xdceeff, 0.85); f.position.set(-2.5, 2.0, -2.5); scene.add(f);

  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.02, 48), new THREE.MeshStandardMaterial({ color: 0x22292d, roughness: 0.75 }));
  disk.position.y = -0.01; scene.add(disk);

  renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!bodyPivot || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects([realBodyMesh, heatmapMesh].filter(Boolean), false);
    if (hits.length > 0) {
      const m = classifyPoint(hits[0].point.y / 1.63, hits[0].point.x, hits[0].point.z);
      if (m) selectMuscle(m.id, false);
    }
  });

  (function animate() { requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); })();

  try {
    const custom = await dbGet(GLB_KEY);
    const buf = custom?.blob ? await custom.blob.arrayBuffer() : await (await fetch(DEFAULT_GLB_URL)).arrayBuffer();
    new GLTFLoader().parse(buf, '', mountGltf);
  } catch {
    document.getElementById('stageHint').textContent = '3D 模型加载失败，请刷新重试';
  }
}

function setCam3D(view) {
  if (!threeReady) return;
  const p = { front: [0, 0.92, 2.45], side: [2.45, 0.92, 0], back: [0, 0.92, -2.45], iso: [1.15, 1.12, 2.35] }[view] || [1.15, 1.12, 2.35];
  camera.position.set(...p); controls.target.set(0, 0.86, 0); controls.update();
}

// ================= MUSCLE SELECTION =================
function selectMuscle(muscleId, autoSwitchView = true) {
  selectedMuscleId = muscleId;
  const info = MUSCLE_MAP[muscleId] || MUSCLE_DATA[0];

  const card = document.getElementById('muscleInspector');
  card.className = `card inspector-card state-${info.state}`;
  const badge = document.getElementById('insBadge');
  badge.className = `status-pill ${info.state}`;
  badge.textContent = info.badge;
  document.getElementById('insTitle').textContent = info.name;
  document.getElementById('insBasis').textContent = info.basis;
  document.getElementById('insRx').textContent = info.rx;
  document.getElementById('insTrainBtn').onclick = () => { state.activeDay = info.dayId; saveState(); switchTab('workout'); };

  document.querySelectorAll('#muscleDirectory .m-pill').forEach(p => p.classList.toggle('selected', p.dataset.mid === muscleId));

  if (autoSwitchView && info.aview) atlasView = info.aview;
  renderAtlas();
  if (threeReady) {
    paintHeatmap();
    if (autoSwitchView && info.cam) setCam3D(info.cam);
  }
}

function renderMuscleDirectory() {
  const wrap = document.getElementById('muscleDirectory');
  wrap.innerHTML = '';
  MUSCLE_DATA.forEach(m => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.dataset.mid = m.id;
    btn.className = `m-pill${m.id === selectedMuscleId ? ' selected' : ''}`;
    const hex = '#' + m.color.toString(16).padStart(6, '0');
    btn.innerHTML = `<i style="background:${hex}"></i>${m.name.split('（')[0].split(' / ')[0]}`;
    btn.addEventListener('click', () => selectMuscle(m.id, true));
    wrap.appendChild(btn);
  });
}

// ================= WORKOUT & PROFILE =================
let timerInterval = null, timerLeft = 45;
function updateTimerDisplay() {
  document.getElementById('timerDisplay').textContent = `${String(Math.floor(timerLeft / 60)).padStart(2, '0')}:${String(timerLeft % 60).padStart(2, '0')}`;
}
function startRestTimer(sec) {
  clearInterval(timerInterval); timerLeft = sec; updateTimerDisplay();
  timerInterval = setInterval(() => { timerLeft--; updateTimerDisplay(); if (timerLeft <= 0) { clearInterval(timerInterval); showToast('⏰ 休息结束，开始下一组！'); } }, 1000);
}

function renderWorkout() {
  const today = todayKey();
  const pills = document.getElementById('workoutDayPills'); pills.innerHTML = '';
  WORKOUT_DAYS.forEach(d => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = `day-pill${state.activeDay === d.id ? ' active' : ''}`;
    b.innerHTML = `<span class="dp-top">${d.short}</span><span class="dp-main">${d.name.split(' ')[0]}</span>`;
    b.addEventListener('click', () => { state.activeDay = d.id; saveState(); renderWorkout(); });
    pills.appendChild(b);
  });
  const day = WORKOUT_DAYS.find(d => d.id === state.activeDay) || WORKOUT_DAYS[0];
  const list = document.getElementById('exerciseList'); list.innerHTML = '';
  let doneCount = 0;
  day.exercises.forEach(ex => {
    const ck = `${today}::${day.id}::${ex.id}`, done = Boolean(state.workoutChecks[ck]);
    if (done) doneCount++;
    const c = document.createElement('div'); c.className = `ex-card${done ? ' done' : ''}`;
    c.innerHTML = `<div class="ex-top"><div class="check-box">${done ? '✓' : ''}</div><div><div class="ex-title">${ex.title}</div><div class="ex-meta">${ex.meta}</div><div class="ex-cue">${ex.cue}</div></div></div>`;
    c.addEventListener('click', () => { state.workoutChecks[ck] = !state.workoutChecks[ck]; saveState(); renderWorkout(); });
    list.appendChild(c);
  });
  document.getElementById('wkDoneCount').textContent = String(state.completedSessions.length);
  document.getElementById('wkTodayPct').textContent = `${Math.round((doneCount / day.exercises.length) * 100)}%`;
  document.getElementById('wkTodayFrac').textContent = `${doneCount}/${day.exercises.length} 动作`;
}

let activePhotoSlot = null;
function renderProfile() {
  const p = state.profile;
  ['height', 'weight', 'waist', 'hip', 'shoulder', 'thigh'].forEach(k => { const el = document.getElementById(`f-${k}`); if (el) el.value = p[k] || ''; });
  const h = parseFloat(p.height) || 163, w = parseFloat(p.weight) || 50, waist = parseFloat(p.waist) || 69, hip = parseFloat(p.hip) || 92;
  document.getElementById('profileMetricsMini').textContent = `BMI ${(w / ((h / 100) ** 2)).toFixed(1)} · WHR ${(waist / hip).toFixed(2)}`;
  document.getElementById('snapshotHistory').innerHTML = (state.snapshots || []).slice(-6).reverse().map(s => `<div class="snap-row"><span>${s.date}</span><span>${s.weight}kg · 腰${s.waist} / 臀${s.hip}</span></div>`).join('');
  const grid = document.getElementById('photoSlotsMini'); grid.innerHTML = '';
  [{ id: 'front', label: '正面' }, { id: 'side', label: '侧面' }, { id: 'back', label: '背面' }].forEach(s => {
    const d = document.createElement('div'); d.className = 'mini-photo';
    d.innerHTML = photoUrls[s.id] ? `<img src="${photoUrls[s.id]}" alt="${s.label}">` : `<span>+ ${s.label}</span>`;
    d.addEventListener('click', () => { activePhotoSlot = s.id; const i = document.getElementById('photoFileInput'); i.value = ''; i.click(); });
    grid.appendChild(d);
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

document.querySelectorAll('#displayModeSeg .seg-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    displayMode = btn.dataset.mode;
    document.querySelectorAll('#displayModeSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === displayMode));
    document.getElementById('atlasPanel').classList.toggle('hidden', displayMode !== 'atlas');
    document.getElementById('scan3dPanel').classList.toggle('hidden', displayMode !== 'scan3d');
    if (displayMode === 'scan3d') ensureThreeInit();
  });
});

document.querySelectorAll('[data-aview]').forEach(btn => {
  btn.addEventListener('click', () => { atlasView = btn.dataset.aview; renderAtlas(); });
});

document.querySelectorAll('[data-spose]').forEach(btn => {
  btn.addEventListener('click', () => {
    sidePoseTarget = btn.dataset.spose === 'target';
    document.querySelectorAll('[data-spose]').forEach(b => b.classList.toggle('active', b.dataset.spose === btn.dataset.spose));
    renderAtlas();
  });
});

const heatSlider = document.getElementById('heatOpacitySlider');
heatSlider.value = String(Math.round((state.heatOpacity ?? 0.45) * 100));
document.getElementById('heatOpacityVal').textContent = `${heatSlider.value}%`;
heatSlider.addEventListener('input', e => {
  const v = Number(e.target.value); state.heatOpacity = v / 100;
  document.getElementById('heatOpacityVal').textContent = `${v}%`;
  if (heatmapMesh) heatmapMesh.material.opacity = state.heatOpacity;
  saveState();
});

const yawSlider = document.getElementById('yawOffsetSlider');
yawSlider.value = String(state.yawDeg || 0);
document.getElementById('yawOffsetVal').textContent = `${yawSlider.value}°`;
yawSlider.addEventListener('input', e => {
  state.yawDeg = Number(e.target.value);
  document.getElementById('yawOffsetVal').textContent = `${state.yawDeg}°`;
  if (bodyPivot) bodyPivot.rotation.y = state.yawDeg * Math.PI / 180;
  paintHeatmap(); saveState();
});

document.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => setCam3D(b.dataset.cam)));
document.getElementById('importGlbBtn').addEventListener('click', () => { const i = document.getElementById('glbFileInput'); i.value = ''; i.click(); });
document.getElementById('glbFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0]; if (!file) return;
  await dbPut(GLB_KEY, { blob: file, name: file.name, updatedAt: Date.now() });
  document.querySelector('#displayModeSeg [data-mode="scan3d"]').click();
  await ensureThreeInit();
  new GLTFLoader().parse(await file.arrayBuffer(), '', mountGltf);
  showToast('✅ 已更换为最新 3D 扫描');
});

document.querySelectorAll('.t-btn[data-sec]').forEach(b => b.addEventListener('click', () => startRestTimer(Number(b.dataset.sec))));
document.getElementById('timerStopBtn').addEventListener('click', () => { clearInterval(timerInterval); timerLeft = 45; updateTimerDisplay(); });
document.getElementById('completeWorkoutBtn').addEventListener('click', () => {
  const k = `${todayKey()}::${state.activeDay}`;
  if (!state.completedSessions.includes(k)) { state.completedSessions.push(k); saveState(); renderWorkout(); showToast('🎉 今日训练打卡完成！'); }
  else showToast('今天这套已打卡 ✓');
});

document.querySelectorAll('[data-field]').forEach(inp => inp.addEventListener('input', e => { state.profile[e.target.dataset.field] = e.target.value; saveState(); renderProfile(); }));
document.getElementById('saveSnapshotBtn').addEventListener('click', () => { const p = state.profile; state.snapshots.push({ date: todayKey(), weight: p.weight, waist: p.waist, hip: p.hip }); saveState(); renderProfile(); showToast('✓ 已保存围度快照'); });
document.getElementById('copySummaryBtn').addEventListener('click', async () => { const p = state.profile; try { await navigator.clipboard.writeText(`【形语 BodyLab】${p.height}cm/${p.weight}kg · 腰${p.waist}/臀${p.hip} · 已打卡 ${state.completedSessions.length} 次`); showToast('✅ 已复制进度'); } catch {} });
document.getElementById('photoFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0]; if (!file || !activePhotoSlot) return;
  await dbPut(activePhotoSlot, { blob: file, updatedAt: Date.now() });
  if (photoUrls[activePhotoSlot]) URL.revokeObjectURL(photoUrls[activePhotoSlot]);
  photoUrls[activePhotoSlot] = URL.createObjectURL(file); renderProfile(); showToast('✓ 照片已存本机');
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

// Boot
renderMuscleDirectory();
selectMuscle('mid-traps', true);
renderWorkout();
(async () => {
  try { for (const id of ['front', 'side', 'back']) { const r = await dbGet(id); if (r?.blob) photoUrls[id] = URL.createObjectURL(r.blob); } } catch {}
})();
