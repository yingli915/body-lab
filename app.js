import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const STORAGE_KEY = 'bodylab_v2_state';
const DB_NAME = 'bodylab_photos_db';
const STORE_NAME = 'photos';
const GLB_KEY = '__user_scan_glb__';

const WORKOUT_DAYS = [
  {
    id: 'dayA',
    short: 'Day A',
    name: '开肩薄背 + 挺拔',
    focus: '改善轻度头前引与圆肩 · 唤醒中下斜方与菱形肌',
    exercises: [
      { id: 'a1', title: '靠墙天使（Wall Angels）', meta: '3 组 × 12 次 · 休息 30s', cue: '后脑勺、上背、臀部贴墙，小臂贴墙缓慢上下滑动，打开胸前、绝不耸肩。' },
      { id: 'a2', title: '俯卧 Y-T-W 肩胛激活', meta: '3 组 × 每字母 8 次 · 休息 45s', cue: '针对你的 W 字下拉：先沉肩再把肩胛骨向脊柱后下方夹紧停顿 2 秒！' },
      { id: 'a3', title: '弹力带 / 徒手面拉（Face Pull）', meta: '4 组 × 15 次 · 休息 45s', cue: '双手向眉心两侧拉并外旋，重点感受肩后束与中上背酸胀。' },
      { id: 'a4', title: '俯身哑铃 / 弹力带划船', meta: '4 组 × 12 次 · 休息 45s', cue: '脊柱中立，手肘贴着身体向髋部方向拉，顶峰夹背 1 秒。' },
      { id: 'a5', title: '猫牛式 + 门框胸肌拉伸', meta: '2 组 × 40 秒', cue: '放松胸小肌，巩固训练后的挺拔体态。' }
    ]
  },
  {
    id: 'dayB',
    short: 'Day B',
    name: '提臀上缘 + 腿部线条',
    focus: '提升臀大肌上部与臀中肌饱满度 · 拉高臀线',
    exercises: [
      { id: 'b1', title: '蚌式开合（可加翘臀圈）', meta: '3 组 × 每侧 15 次 · 休息 30s', cue: '侧卧骨盆稳住不向后翻，专注激活臀中肌上缘。' },
      { id: 'b2', title: '负重 / 徒手臀桥（顶峰停顿）', meta: '4 组 × 15 次 · 休息 45s', cue: '脚跟发力、下巴微收不顶腰，顶峰用力夹臀停顿 2 秒。' },
      { id: 'b3', title: '保加利亚分腿蹲（提臀版）', meta: '3 组 × 每侧 10 次 · 休息 60s', cue: '上半身微前倾 15°、重心放前脚脚跟，精准拉长刺激臀大肌！' },
      { id: 'b4', title: '罗马尼亚硬拉（小哑铃/水瓶）', meta: '4 组 × 12 次 · 休息 45s', cue: '微屈膝、髋部水平向后推，感受臀部与大腿后侧强拉伸感再夹臀站起。' },
      { id: 'b5', title: '跪姿后抬腿 + 侧抬腿', meta: '3 组 × 每侧 15 次 · 休息 30s', cue: '收紧核心不塌腰，把臀部上缘练到微灼热感。' }
    ]
  },
  {
    id: 'dayC',
    short: 'Day C',
    name: '深层核心 + 沙漏收腰',
    focus: '腹横肌收紧腰围（69→66cm）+ 胸椎灵活度',
    exercises: [
      { id: 'c1', title: '死虫式（Dead Bug）', meta: '3 组 × 12 次 · 休息 30s', cue: '下背全程死死贴紧瑜伽垫，吐气伸展对侧手脚，精准练深层腹横肌。' },
      { id: 'c2', title: '平板支撑（沉肩夹臀版）', meta: '3 组 × 45 秒 · 休息 45s', cue: '不塌腰不耸肩，想象肋骨向肚脐收紧，保持均匀呼吸。' },
      { id: 'c3', title: '侧平板支撑（雕腰线）', meta: '3 组 × 每侧 30 秒 · 休息 30s', cue: '收紧下侧腰腹，改善左右侧核心对称性。' },
      { id: 'c4', title: '鸟狗式（Bird-Dog）', meta: '3 组 × 每侧 10 次 · 休息 30s', cue: '慢速伸展对侧手臂与腿，强化脊柱深层稳定与背臀联动。' },
      { id: 'c5', title: '四足跪姿胸椎旋转（穿针引线）', meta: '2 组 × 每侧 8 次', cue: '改善深蹲底部胸椎微前倾，让站姿和运动更舒展。' }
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
      ...structuredClone(DEFAULT_STATE),
      ...p,
      profile: { ...DEFAULT_STATE.profile, ...(p.profile || {}) },
      workoutChecks: p.workoutChecks || {},
      completedSessions: p.completedSessions || [],
      snapshots: p.snapshots || DEFAULT_STATE.snapshots
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();
let photoUrls = {};
let userScanBlob = null;

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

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

async function dbPut(key, val) {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(val, key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

async function dbGet(key) {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function dbDelete(key) {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

async function dbClear() {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

// ================= THREE.JS 3D DIGITAL TWIN =================
let scene, camera, renderer, controls;
let parametricGroup = null;
let scanGroup = null;
let muscleHighlights = [];
let currentSource = 'parametric';
let currentPose = 'current';
let showMuscles = false;

function initThree() {
  const stage = document.getElementById('threeStage');
  const w = stage.clientWidth || 360;
  const h = stage.clientHeight || 370;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 50);
  camera.position.set(1.25, 1.15, 2.35);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  stage.insertBefore(renderer.domElement, stage.firstChild);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.88, 0);
  controls.minDistance = 0.8;
  controls.maxDistance = 5.5;

  scene.add(new THREE.HemisphereLight(0xfaf6f0, 0x38423c, 1.05));
  const keyLight = new THREE.DirectionalLight(0xfff6eb, 1.45);
  keyLight.position.set(2.4, 3.6, 2.8);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x88b4a0, 0.85);
  rimLight.position.set(-2.5, 2.2, -2.6);
  scene.add(rimLight);

  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.02, 48),
    new THREE.MeshStandardMaterial({ color: 0x2c332f, roughness: 0.75, metalness: 0.1 })
  );
  disk.position.y = -0.01;
  scene.add(disk);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.44, 0.46, 48),
    new THREE.MeshBasicMaterial({ color: 0xc96a50, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.002;
  scene.add(ring);

  buildParametricModel();

  window.addEventListener('resize', () => {
    const nw = stage.clientWidth;
    const nh = stage.clientHeight;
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

function buildParametricModel() {
  if (parametricGroup) {
    scene.remove(parametricGroup);
    parametricGroup = null;
  }
  muscleHighlights = [];
  parametricGroup = new THREE.Group();

  const H = (parseFloat(state.profile.height) || 163) / 100;
  const waistCm = parseFloat(state.profile.waist) || 69;
  const hipCm = parseFloat(state.profile.hip) || 92;
  const isTarget = currentPose === 'target';

  const effWaist = (isTarget ? Math.max(62, waistCm - 3) : waistCm) / 100;
  const effHip = (isTarget ? hipCm + 1.5 : hipCm) / 100;
  const headFwd = isTarget ? 0.003 : 0.028;
  const shoulderFwd = isTarget ? -0.005 : 0.018;
  const gluteBoost = isTarget ? 0.024 : 0.0;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6dcd0, roughness: 0.42, metalness: 0.06 });
  const outfitTopMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.65, metalness: 0.02 });
  const outfitBotMat = new THREE.MeshStandardMaterial({ color: 0x454952, roughness: 0.72, metalness: 0.04 });
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xd96146, emissive: 0x8f2d18, emissiveIntensity: 0.55,
    roughness: 0.35, transparent: true, opacity: 0.78
  });

  const waistRx = effWaist / (2 * Math.PI) * 1.15;
  const waistRz = effWaist / (2 * Math.PI) * 0.85;
  const hipRx = effHip / (2 * Math.PI) * 1.16;
  const hipRz = effHip / (2 * Math.PI) * 0.86;
  const shoulderRx = (parseFloat(state.profile.shoulder) || 39) / 200;

  const torsoSlices = [
    [0.48, hipRx * 0.90, hipRz * 0.88, -0.005],
    [0.52, hipRx,        hipRz + gluteBoost * 0.5, -0.016 - gluteBoost * 0.5],
    [0.57, hipRx * 0.94, hipRz * 0.92 + gluteBoost * 0.7, -0.012 - gluteBoost * 0.6],
    [0.64, waistRx,      waistRz, 0.002],
    [0.71, waistRx * 1.12, waistRz * 1.06, 0.008],
    [0.76, waistRx * 1.24, waistRz * 1.18, 0.014],
    [0.81, shoulderRx * 0.86, 0.088, shoulderFwd * 0.5],
    [0.84, 0.056, 0.056, headFwd * 0.6]
  ];

  function createLoftedMesh(slices, segs, mat) {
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
        const a = i * segs + j, b = i * segs + jn;
        const c = (i + 1) * segs + j, d = (i + 1) * segs + jn;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  parametricGroup.add(createLoftedMesh(torsoSlices.slice(0, 4), 32, outfitBotMat));
  parametricGroup.add(createLoftedMesh(torsoSlices.slice(3, 6), 32, skinMat));
  parametricGroup.add(createLoftedMesh(torsoSlices.slice(5, 8), 32, outfitTopMat));

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.050, H * 0.055, 24), skinMat);
  neck.position.set(0, H * 0.865, headFwd * 0.8);
  neck.rotation.x = headFwd * 4.0;
  parametricGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.088, 28, 24), skinMat);
  head.scale.set(0.88, 1.12, 0.96);
  head.position.set(0, H * 0.935, headFwd);
  parametricGroup.add(head);

  [-1, 1].forEach(side => {
    const legX = side * (hipRx * 0.46);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, H * 0.20, 12, 20), outfitBotMat);
    thigh.position.set(legX, H * 0.38, 0);
    parametricGroup.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.041, H * 0.22, 12, 20), skinMat);
    shin.position.set(legX * 0.96, H * 0.145, -0.004);
    parametricGroup.add(shin);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 8, 14), skinMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(legX * 0.96, 0.028, 0.035);
    parametricGroup.add(foot);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, H * 0.155, 10, 16), skinMat);
    upperArm.position.set(side * (shoulderRx * 0.96), H * 0.72, shoulderFwd);
    upperArm.rotation.z = side * 0.16;
    parametricGroup.add(upperArm);

    const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.027, H * 0.15, 10, 16), skinMat);
    foreArm.position.set(side * (shoulderRx * 1.14), H * 0.56, shoulderFwd + 0.015);
    foreArm.rotation.z = side * 0.10;
    parametricGroup.add(foreArm);
  });

  const backHl = new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 16), hlMat);
  backHl.scale.set(1.35, 1.0, 0.35);
  backHl.position.set(0, H * 0.755, -0.072);
  parametricGroup.add(backHl);
  muscleHighlights.push(backHl);

  [-1, 1].forEach(side => {
    const gluteHl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 16), hlMat);
    gluteHl.scale.set(1.05, 0.85, 0.55);
    gluteHl.position.set(side * hipRx * 0.45, H * 0.555, -hipRz * 0.88 - gluteBoost);
    parametricGroup.add(gluteHl);
    muscleHighlights.push(gluteHl);
  });

  const coreHl = new THREE.Mesh(new THREE.CylinderGeometry(waistRx * 1.03, waistRx * 1.03, H * 0.085, 28, 1, true), hlMat);
  coreHl.scale.set(1, 1, waistRz / waistRx);
  coreHl.position.set(0, H * 0.64, 0.004);
  parametricGroup.add(coreHl);
  muscleHighlights.push(coreHl);

  muscleHighlights.forEach(m => { m.visible = showMuscles; });
  parametricGroup.visible = currentSource === 'parametric';
  scene.add(parametricGroup);
}

async function loadUserScanGlb(blob, fileName = 'ying.glb') {
  if (scanGroup) {
    scene.remove(scanGroup);
    scanGroup = null;
  }
  const buf = await blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(buf, '', gltf => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const H = (parseFloat(state.profile.height) || 163) / 100;
      const scale = size.y > 0.05 ? (H / size.y) : 1;
      root.scale.setScalar(scale);
      root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

      scanGroup = new THREE.Group();
      scanGroup.add(root);
      scanGroup.visible = currentSource === 'scan';
      scene.add(scanGroup);

      userScanBlob = blob;
      document.getElementById('scanEmptyOverlay').classList.add('hidden');
      document.getElementById('scanFileMeta').textContent = `已在本机加载：${fileName}（${(blob.size / 1024 / 1024).toFixed(1)} MB · 仅存本机）`;
      resolve();
    }, reject);
  });
}

function setModelSource(src) {
  currentSource = src;
  document.querySelectorAll('#modelSourceSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.src === src));
  document.getElementById('parametricControls').classList.toggle('hidden', src !== 'parametric');
  document.getElementById('scanControls').classList.toggle('hidden', src !== 'scan');
  if (parametricGroup) parametricGroup.visible = src === 'parametric';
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
let timerInterval = null;
let timerLeft = 45;

function updateTimerDisplay() {
  const mm = String(Math.floor(timerLeft / 60)).padStart(2, '0');
  const ss = String(timerLeft % 60).padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${mm}:${ss}`;
}

function startRestTimer(sec) {
  clearInterval(timerInterval);
  timerLeft = sec;
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timerLeft -= 1;
    updateTimerDisplay();
    if (timerLeft <= 0) {
      clearInterval(timerInterval);
      showToast('⏰ 组间休息结束，开始下一组！');
    }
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
    btn.addEventListener('click', () => {
      state.activeDay = d.id;
      saveState();
      renderWorkout();
    });
    pillsWrap.appendChild(btn);
  });

  const day = WORKOUT_DAYS.find(d => d.id === state.activeDay) || WORKOUT_DAYS[0];
  const listEl = document.getElementById('exerciseList');
  listEl.innerHTML = '';
  let doneCount = 0;

  day.exercises.forEach(ex => {
    const ck = `${today}::${day.id}::${ex.id}`;
    const done = Boolean(state.workoutChecks[ck]);
    if (done) doneCount += 1;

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
      </div>
    `;
    card.addEventListener('click', () => {
      state.workoutChecks[ck] = !state.workoutChecks[ck];
      saveState();
      renderWorkout();
    });
    listEl.appendChild(card);
  });

  const pct = Math.round((doneCount / day.exercises.length) * 100);
  document.getElementById('wkDoneCount').textContent = String(state.completedSessions.length);
  document.getElementById('wkTodayPct').textContent = `${pct}%`;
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

  const h = parseFloat(p.height) || 163;
  const w = parseFloat(p.weight) || 50;
  const waist = parseFloat(p.waist) || 69;
  const hip = parseFloat(p.hip) || 92;
  const bmi = (w / ((h / 100) ** 2)).toFixed(1);
  const whr = (waist / hip).toFixed(2);
  document.getElementById('profileMetricsMini').textContent = `BMI ${bmi} · WHR ${whr}`;

  const hist = document.getElementById('snapshotHistory');
  hist.innerHTML = (state.snapshots || []).slice(-6).reverse().map(s =>
    `<div class="snap-row"><span>${s.date}</span><span>${s.weight}kg · 腰${s.waist} / 臀${s.hip}</span></div>`
  ).join('');

  const slots = [
    { id: 'front', label: '正面' },
    { id: 'side', label: '侧面' },
    { id: 'back', label: '背面' }
  ];
  const grid = document.getElementById('photoSlotsMini');
  grid.innerHTML = '';
  slots.forEach(s => {
    const div = document.createElement('div');
    div.className = 'mini-photo';
    div.innerHTML = photoUrls[s.id]
      ? `<img src="${photoUrls[s.id]}" alt="${s.label}">`
      : `<span>+ ${s.label}</span>`;
    div.addEventListener('click', () => {
      activePhotoSlot = s.id;
      const inp = document.getElementById('photoFileInput');
      inp.value = '';
      inp.click();
    });
    grid.appendChild(div);
  });
}

// ================= NAVIGATION & EVENTS =================
function switchTab(tab) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${tab}`).classList.add('active');
  document.querySelectorAll('.tab-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'workout') renderWorkout();
  if (tab === 'profile') renderProfile();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

document.querySelectorAll('.tab-item').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.querySelectorAll('#modelSourceSeg .seg-btn').forEach(btn => {
  btn.addEventListener('click', () => setModelSource(btn.dataset.src));
});

document.querySelectorAll('[data-pose]').forEach(btn => {
  btn.addEventListener('click', () => {
    currentPose = btn.dataset.pose;
    document.querySelectorAll('[data-pose]').forEach(b => b.classList.toggle('active', b.dataset.pose === currentPose));
    buildParametricModel();
    showToast(currentPose === 'target' ? '✨ 已切换到 4 周目标体态' : '已切换到当前体态');
  });
});

document.getElementById('toggleMusclesBtn').addEventListener('click', e => {
  showMuscles = !showMuscles;
  e.target.classList.toggle('active', showMuscles);
  muscleHighlights.forEach(m => { m.visible = showMuscles; });
});

document.querySelectorAll('[data-cam]').forEach(btn => {
  btn.addEventListener('click', () => setCameraView(btn.dataset.cam));
});
document.getElementById('resetCamBtn').addEventListener('click', () => setCameraView('iso'));

const triggerGlbPick = () => {
  const inp = document.getElementById('glbFileInput');
  inp.value = '';
  inp.click();
};
document.getElementById('importGlbBtn').addEventListener('click', triggerGlbPick);
document.getElementById('importGlbBtnOverlay').addEventListener('click', triggerGlbPick);

document.getElementById('glbFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    showToast('正在本机加载 3D 扫描模型…');
    await dbPut(GLB_KEY, { blob: file, name: file.name, updatedAt: Date.now() });
    await loadUserScanGlb(file, file.name);
    setModelSource('scan');
    showToast('✅ 真人 3D 模型已保存在本机！');
  } catch {
    showToast('GLB 加载失败，请确认文件完整');
  }
});

document.getElementById('removeGlbBtn').addEventListener('click', async () => {
  if (!scanGroup) return;
  scene.remove(scanGroup);
  scanGroup = null;
  userScanBlob = null;
  await dbDelete(GLB_KEY);
  document.getElementById('scanEmptyOverlay').classList.remove('hidden');
  document.getElementById('scanFileMeta').textContent = '支持 Polycam 导出的 .glb 文件（仅存在本机 IndexedDB）';
  showToast('已从本机移除 3D 扫描');
});

document.querySelectorAll('.t-btn[data-sec]').forEach(btn => {
  btn.addEventListener('click', () => startRestTimer(Number(btn.dataset.sec)));
});
document.getElementById('timerStopBtn').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerLeft = 45;
  updateTimerDisplay();
});

document.getElementById('completeWorkoutBtn').addEventListener('click', () => {
  const key = `${todayKey()}::${state.activeDay}`;
  if (!state.completedSessions.includes(key)) {
    state.completedSessions.push(key);
    saveState();
    renderWorkout();
    showToast('🎉 太棒了！今日训练已打卡完成！');
  } else {
    showToast('今天这一套已经打过卡啦 ✓');
  }
});

document.querySelectorAll('[data-field]').forEach(inp => {
  inp.addEventListener('input', e => {
    state.profile[e.target.dataset.field] = e.target.value;
    saveState();
    buildParametricModel();
    renderProfile();
  });
});

document.getElementById('saveSnapshotBtn').addEventListener('click', () => {
  const p = state.profile;
  state.snapshots.push({ date: todayKey(), weight: p.weight, waist: p.waist, hip: p.hip });
  saveState();
  renderProfile();
  showToast('✓ 已记录今日围度快照');
});

document.getElementById('copySummaryBtn').addEventListener('click', async () => {
  const p = state.profile;
  const txt = `【形语 BodyLab 进度】身高 ${p.height}cm | 体重 ${p.weight}kg | 腰 ${p.waist}cm | 臀 ${p.hip}cm | 已完成训练 ${state.completedSessions.length} 次`;
  try {
    await navigator.clipboard.writeText(txt);
    showToast('✅ 已复制到剪贴板');
  } catch {
    showToast('请手动复制');
  }
});

document.getElementById('photoFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  if (!file || !activePhotoSlot) return;
  await dbPut(activePhotoSlot, { blob: file, updatedAt: Date.now() });
  if (photoUrls[activePhotoSlot]) URL.revokeObjectURL(photoUrls[activePhotoSlot]);
  photoUrls[activePhotoSlot] = URL.createObjectURL(file);
  renderProfile();
  showToast('✓ 照片已存本机');
});

document.getElementById('clearAllBtn').addEventListener('click', async () => {
  if (!confirm('确定清空本机保存的所有照片和 GLB 扫描文件吗？')) return;
  await dbClear();
  Object.values(photoUrls).forEach(u => URL.revokeObjectURL(u));
  photoUrls = {};
  if (scanGroup) { scene.remove(scanGroup); scanGroup = null; }
  renderProfile();
  showToast('已清空本机照片与扫描');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

initThree();
renderWorkout();
(async () => {
  try {
    for (const id of ['front', 'side', 'back']) {
      const rec = await dbGet(id);
      if (rec?.blob) photoUrls[id] = URL.createObjectURL(rec.blob);
    }
    const glbRec = await dbGet(GLB_KEY);
    if (glbRec?.blob) {
      await loadUserScanGlb(glbRec.blob, glbRec.name || 'ying.glb');
    }
  } catch {}
})();
