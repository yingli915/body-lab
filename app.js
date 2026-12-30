import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const STORAGE_KEY = 'bodylab_v4_state';
const DB_NAME = 'bodylab_photos_db';
const STORE_NAME = 'photos';
const GLB_KEY = '__user_scan_glb__';
const DEFAULT_GLB_URL = './ying-body-clean.glb';

// 10 Anatomical Muscle Zones mapped onto Ying's real 163cm 3D body coordinates
// Normalized height yFrac = y / 1.63; z > 0 = front, z < 0 = back (after yaw alignment)
const MUSCLE_DATA = [
  {
    id: 'mid-traps', name: '中下斜方肌 & 菱形肌', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化唤醒', cam: 'back', dayId: 'dayA',
    match: (yf, x, z) => yf >= 0.67 && yf <= 0.83 && z < -0.01 && Math.abs(x) < 0.14,
    basis: '体测依据：你的背面 W 字下拉截图中，双肘偏外、肩胛骨向脊柱后下方夹紧幅度偏弱；与侧面轻度圆肩完全对应。',
    rx: '处方（Day A）：俯卧 Y-T-W 激活 + 弹力带面拉 + 俯身划船（先沉肩再夹背，顶峰停顿 2 秒）。'
  },
  {
    id: 'pecs', name: '胸大肌 / 胸小肌', state: 'tight', color: 0xE05252,
    badge: '🔴 过紧需放松拉伸', cam: 'front', dayId: 'dayA',
    match: (yf, x, z) => yf >= 0.70 && yf <= 0.82 && z >= 0.01 && Math.abs(x) < 0.16,
    basis: '体测依据：侧面自然站姿显示肩峰略微前扣、手背偏向前方，属于长期看电脑引起的胸前肌群紧张缩短。',
    rx: '处方（Day A）：门框胸肌拉伸 40 秒×2 组 + 靠墙天使打开胸廓，把肩头自然拉回中立位。'
  },
  {
    id: 'neck', name: '胸锁乳突肌 / 颈前', state: 'tight', color: 0xE05252,
    badge: '🔴 过紧需放松回正', cam: 'side', dayId: 'dayA',
    match: (yf, x, z) => yf > 0.83 && yf <= 0.91 && Math.abs(x) < 0.09,
    basis: '体测依据：右侧面铅垂力线显示耳垂略在肩峰前方（轻度头前引），久坐看屏幕时颈前过紧、深层颈屈肌偏弱。',
    rx: '处方（Day A）：每天靠墙收下巴（Chin Tuck）15 次 + 拉伸斜角肌，侧面颈部线条立变修长。'
  },
  {
    id: 'rear-delts', name: '三角肌后束', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化开肩', cam: 'back', dayId: 'dayA',
    match: (yf, x, z) => yf >= 0.72 && yf <= 0.84 && Math.abs(x) >= 0.14 && Math.abs(x) < 0.28 && z <= 0.02,
    basis: '体测依据：你天生肩宽舒展、没明显斜方肌代偿耸肩，但肩后束薄弱导致肩头轻微前扣。',
    rx: '处方（Day A）：弹力带面拉（拉向眉心并外旋），3–4 周就能雕出立体直角肩和薄背感。'
  },
  {
    id: 'upper-glutes', name: '臀大肌上部 & 臀中肌', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化提臀', cam: 'back', dayId: 'dayB',
    match: (yf, x, z) => yf >= 0.46 && yf <= 0.60 && z < 0.01 && Math.abs(x) < 0.22,
    basis: '体测依据：臀围 92cm 底子很好，但背面看臀上缘和外侧饱满度还有很大空间，抬高臀线视觉重心最显腿长。',
    rx: '处方（Day B）：蚌式开合 + 负重臀桥（顶峰停顿 2 秒）+ 提臀版保加利亚蹲 + 罗马尼亚硬拉。'
  },
  {
    id: 'core', name: '深层腹横肌（核心）', state: 'warn', color: 0xF0A830,
    badge: '🟡 重点强化收腰', cam: 'front', dayId: 'dayC',
    match: (yf, x, z) => yf >= 0.58 && yf < 0.70 && z >= 0.0 && Math.abs(x) < 0.17,
    basis: '体测依据：腹部已很平整无假性小腹，但想在不节食掉体重的前提下把腰围从 69 收紧到 65–66cm，需强化深层腹横肌。',
    rx: '处方（Day C）：死虫式（下背贴垫）+ 沉肩平板支撑 + 侧平板支撑雕腰线。'
  },
  {
    id: 'lower-back', name: '竖脊肌 / 腰椎稳定', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', cam: 'side', dayId: 'dayC',
    match: (yf, x, z) => yf > 0.60 && yf < 0.67 && z < 0.0 && Math.abs(x) < 0.16,
    basis: '体测依据：侧面站姿无骨盆前倾、无塌腰；深蹲底部腰椎控制稳健，无明显屁股眨眼。',
    rx: '维持建议：用鸟狗式 + 胸椎旋转保持灵活与稳定即可。'
  },
  {
    id: 'quads', name: '股四头肌（大腿前侧）', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', cam: 'front', dayId: 'dayB',
    match: (yf, x, z) => yf >= 0.28 && yf < 0.48 && z >= 0.0,
    basis: '体测依据：正面站姿双腿笔直对称、无 X/O 型腿，大腿前侧线条紧实不粗壮。',
    rx: '维持建议：练臀时脚跟发力、身体微前倾，避免代偿把股四头肌练粗。'
  },
  {
    id: 'hamstrings', name: '腘绳肌（大腿后侧）', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', cam: 'back', dayId: 'dayB',
    match: (yf, x, z) => yf >= 0.28 && yf < 0.46 && z < 0.0,
    basis: '体测依据：全蹲动作柔韧性很好，大腿后侧线条流畅紧致。',
    rx: '提升建议：配合罗马尼亚硬拉强化臀腿交界线，让下臀线更清晰上翘。'
  },
  {
    id: 'calves', name: '小腿三头肌 & 踝关节', state: 'good', color: 0x36B37E,
    badge: '🟢 状态优秀', cam: 'side', dayId: 'dayB',
    match: (yf) => yf >= 0.04 && yf < 0.28,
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
  yawDeg: 0,
  heatOpacity: 0.55,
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

// ================= THREE.JS REAL 3D BODY + SURFACE MUSCLE HEATMAP =================
let scene, camera, renderer, controls;
let bodyPivot = null;      // rotated by yawDeg
let realBodyMesh = null;   // Ying's textured real scan
let heatmapMesh = null;    // Cloned real mesh with per-vertex muscle heatmap colors!
let plumbGroup = null;
let selectedMuscleId = 'mid-traps';
let viewMode = 'heatmap';  // 'heatmap' | 'real'
let showPlumb = true;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function classifyPointToMuscle(yf, x, z) {
  for (const m of MUSCLE_DATA) {
    if (m.match(yf, x, z)) return m;
  }
  return null;
}

function paintHeatmapColors() {
  if (!heatmapMesh) return;
  const geom = heatmapMesh.geometry;
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const yawRad = (state.yawDeg || 0) * Math.PI / 180;
  const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
  const H = 1.63;
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    // Apply yaw rotation so front/back classification aligns with user's yaw slider
    const wx = lx * cosY + lz * sinY;
    const wz = -lx * sinY + lz * cosY;
    const yf = ly / H;
    const m = classifyPointToMuscle(yf, wx, wz);
    if (m) {
      tmpCol.setHex(m.color);
      if (m.id === selectedMuscleId) {
        // Brighten selected muscle zone on her real 3D body!
        tmpCol.lerp(new THREE.Color(0xffffff), 0.35);
      }
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    } else {
      // Neutral subtle slate on head/arms/unclassified areas
      colors[i * 3] = 0.25;
      colors[i * 3 + 1] = 0.30;
      colors[i * 3 + 2] = 0.34;
    }
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.attributes.color.needsUpdate = true;
}

function buildPlumbLine() {
  if (plumbGroup) scene.remove(plumbGroup);
  plumbGroup = new THREE.Group();
  const H = 1.63;
  const px = 0.34;
  // Ideal vertical cyan plumb line
  plumbGroup.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(px, 0.02, 0), new THREE.Vector3(px, H, 0)]),
    new THREE.LineBasicMaterial({ color: 0x4CC9B0, transparent: true, opacity: 0.78 })
  ));
  // 5 Anatomical reference dots (Ear, Shoulder, Hip, Knee, Ankle)
  const pts = [
    new THREE.Vector3(px, H * 0.92, 0.032),
    new THREE.Vector3(px, H * 0.80, 0.018),
    new THREE.Vector3(px, H * 0.52, 0.0),
    new THREE.Vector3(px, H * 0.27, 0.0),
    new THREE.Vector3(px, H * 0.04, 0.0)
  ];
  plumbGroup.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xF0A830 })
  ));
  pts.forEach((p, idx) => {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 14, 12),
      new THREE.MeshBasicMaterial({ color: idx < 2 ? 0xE05252 : 0x36B37E })
    );
    dot.position.copy(p);
    plumbGroup.add(dot);
  });
  plumbGroup.visible = showPlumb;
  scene.add(plumbGroup);
}

function mountLoadedGltf(gltf) {
  if (bodyPivot) { scene.remove(bodyPivot); bodyPivot = null; }
  bodyPivot = new THREE.Group();

  const root = gltf.scene;
  // Normalize to 1.63m standing on y=0
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3(), center = new THREE.Vector3();
  box.getSize(size); box.getCenter(center);
  const scale = size.y > 0.05 ? (1.63 / size.y) : 1;
  root.scale.setScalar(scale);
  root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  root.updateMatrixWorld(true);

  realBodyMesh = null;
  root.traverse(obj => {
    if (obj.isMesh && !realBodyMesh) {
      realBodyMesh = obj;
      if (obj.material) {
        obj.material.roughness = 0.72;
        obj.material.metalness = 0.02;
      }
    }
  });
  bodyPivot.add(root);

  // Build direct surface muscle-heatmap overlay cloned from HER REAL 3D BODY geometry!
  if (realBodyMesh) {
    const overlayGeo = realBodyMesh.geometry.clone();
    overlayGeo.applyMatrix4(realBodyMesh.matrixWorld);
    overlayGeo.computeVertexNormals();
    // Offset slightly outward along normals (4mm) so heatmap hugs her real body without z-fighting
    const pos = overlayGeo.attributes.position;
    const norm = overlayGeo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, pos.getX(i) + norm.getX(i) * 0.004, pos.getY(i) + norm.getY(i) * 0.004, pos.getZ(i) + norm.getZ(i) * 0.004);
    }
    const overlayMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.05,
      transparent: true,
      opacity: state.heatOpacity,
      depthWrite: false
    });
    heatmapMesh = new THREE.Mesh(overlayGeo, overlayMat);
    heatmapMesh.visible = viewMode === 'heatmap';
    bodyPivot.add(heatmapMesh);
    paintHeatmapColors();
  }

  bodyPivot.rotation.y = (state.yawDeg || 0) * Math.PI / 180;
  scene.add(bodyPivot);
  document.getElementById('stageHint').textContent = '直接点你的 3D 身体任意部位看肌肉诊断 · 单指拖动旋转';
}

async function loadGlbFromBuffer(arrayBuf) {
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(arrayBuf, '', gltf => {
      mountLoadedGltf(gltf);
      resolve();
    }, reject);
  });
}

function initThree() {
  const stage = document.getElementById('threeStage');
  const w = stage.clientWidth || 360, h = stage.clientHeight || 390;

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
  controls.minDistance = 0.7;
  controls.maxDistance = 5.0;

  // Bright, even studio lighting so real scan texture looks crisp & natural
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444b52, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.25);
  key.position.set(2.5, 3.5, 3.0);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdceeff, 0.85);
  fill.position.set(-2.5, 2.0, -2.5);
  scene.add(fill);

  // Pedestal
  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.02, 48),
    new THREE.MeshStandardMaterial({ color: 0x22292d, roughness: 0.75 })
  );
  disk.position.y = -0.01;
  scene.add(disk);

  buildPlumbLine();

  // Direct tap-on-real-body raycasting!
  renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!bodyPivot || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const targets = [realBodyMesh, heatmapMesh].filter(Boolean);
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const p = hits[0].point; // world space (already includes yaw!)
      const m = classifyPointToMuscle(p.y / 1.63, p.x, p.z);
      if (m) selectMuscle(m.id, false);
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

  (function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  })();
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
    state.activeDay = info.dayId; saveState(); switchTab('workout');
  };

  document.querySelectorAll('#muscleDirectory .m-pill').forEach(p => {
    p.classList.toggle('selected', p.dataset.mid === muscleId);
  });

  paintHeatmapColors();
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

function setCameraView(view) {
  const presets = {
    front: [0, 0.92, 2.45],
    side:  [2.45, 0.92, 0],
    back:  [0, 0.92, -2.45],
    iso:   [1.15, 1.12, 2.35]
  };
  const p = presets[view] || presets.iso;
  camera.position.set(...p);
  controls.target.set(0, 0.86, 0);
  controls.update();
}

// ================= WORKOUT & PROFILE TABS =================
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

document.querySelectorAll('[data-viewmode]').forEach(btn => {
  btn.addEventListener('click', () => {
    viewMode = btn.dataset.viewmode;
    document.querySelectorAll('[data-viewmode]').forEach(b => b.classList.toggle('active', b.dataset.viewmode === viewMode));
    if (heatmapMesh) heatmapMesh.visible = viewMode === 'heatmap';
  });
});

document.getElementById('togglePlumbBtn').addEventListener('click', e => {
  showPlumb = !showPlumb;
  e.target.classList.toggle('active', showPlumb);
  if (plumbGroup) plumbGroup.visible = showPlumb;
});

const heatSlider = document.getElementById('heatOpacitySlider');
heatSlider.value = String(Math.round((state.heatOpacity ?? 0.55) * 100));
document.getElementById('heatOpacityVal').textContent = `${heatSlider.value}%`;
heatSlider.addEventListener('input', e => {
  const val = Number(e.target.value);
  state.heatOpacity = val / 100;
  document.getElementById('heatOpacityVal').textContent = `${val}%`;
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
  paintHeatmapColors();
  saveState();
});

document.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => setCameraView(b.dataset.cam)));

document.getElementById('importGlbBtn').addEventListener('click', () => {
  const i = document.getElementById('glbFileInput'); i.value = ''; i.click();
});
document.getElementById('glbFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    showToast('正在加载新扫描…');
    await dbPut(GLB_KEY, { blob: file, name: file.name, updatedAt: Date.now() });
    await loadGlbFromBuffer(await file.arrayBuffer());
    showToast('✅ 已更换为最新 3D 扫描！');
  } catch { showToast('GLB 加载失败'); }
});

document.querySelectorAll('.t-btn[data-sec]').forEach(b => b.addEventListener('click', () => startRestTimer(Number(b.dataset.sec))));
document.getElementById('timerStopBtn').addEventListener('click', () => { clearInterval(timerInterval); timerLeft = 45; updateTimerDisplay(); });
document.getElementById('completeWorkoutBtn').addEventListener('click', () => {
  const k = `${todayKey()}::${state.activeDay}`;
  if (!state.completedSessions.includes(k)) { state.completedSessions.push(k); saveState(); renderWorkout(); showToast('🎉 今日训练打卡完成！'); }
  else showToast('今天这套已打卡 ✓');
});

document.querySelectorAll('[data-field]').forEach(inp => {
  inp.addEventListener('input', e => { state.profile[e.target.dataset.field] = e.target.value; saveState(); renderProfile(); });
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

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

// Boot: load user's custom GLB from IndexedDB if present, otherwise auto-load her cleaned ying-body-clean.glb!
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
    const customGlb = await dbGet(GLB_KEY);
    if (customGlb?.blob) {
      await loadGlbFromBuffer(await customGlb.blob.arrayBuffer());
    } else {
      const resp = await fetch(DEFAULT_GLB_URL);
      if (!resp.ok) throw new Error('GLB fetch failed');
      await loadGlbFromBuffer(await resp.arrayBuffer());
    }
  } catch {
    document.getElementById('stageHint').textContent = '3D 模型加载失败，请刷新重试';
  }
})();
