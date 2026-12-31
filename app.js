import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const STORAGE_KEY = 'bodylab_v6_state';
const DB_NAME = 'bodylab_photos_db';
const STORE_NAME = 'photos';
const GLB_KEY = '__user_scan_glb__';
const ECORCHE_URL = './ecorche.meshopt.glb';
const USER_SCAN_URL = './ying-body-clean.glb';

// Ying's 10 Evaluated Muscle Groups mapped directly to exact Charleeh/ecorche anatomical mesh names!
const MUSCLE_GROUPS = [
  {
    id: 'mid-traps',
    name: '中下斜方肌 & 菱形肌',
    en: 'Transverse/Ascending Trapezius & Rhomboid Major/Minor',
    state: 'warn', color: 0xF0A830, badge: '🟡 重点强化唤醒',
    cam: 'shoulder', dayId: 'dayA', needsDeep: true,
    pattern: /ascending part of .*trapezius|transverse part of .*trapezius|rhomboid/i,
    basis: '体测依据：你的背面 W 字下拉截图中，双肘偏外、肩胛骨向脊柱后下方夹紧幅度偏弱；与侧面轻度圆肩完全对应。（点上方关闭「浅层肌肉」即可直接看深层菱形肌！）',
    rx: '处方（Day A）：俯卧 Y-T-W 激活 + 弹力带面拉 + 俯身划船（先沉肩再夹背，顶峰停顿 2 秒）。'
  },
  {
    id: 'rotator-cuff',
    name: '冈下肌 / 小圆肌 / 冈上肌（肩袖）',
    en: 'Infraspinatus, Teres Minor & Supraspinatus',
    state: 'warn', color: 0xF0A830, badge: '🟡 外旋稳定强化',
    cam: 'shoulder', dayId: 'dayA', needsDeep: false,
    pattern: /infraspinatus|supraspinatus|teres minor/i,
    basis: '体测依据：与你发的康复解剖图一致——冈下肌与小圆肌负责肩关节外旋，把前扣的肩头自然“旋开”，对改善久坐圆肩非常关键。',
    rx: '处方（Day A）：弹力带面拉外旋 + 靠墙天使，感受肩胛骨后侧深层微酸。'
  },
  {
    id: 'pecs',
    name: '胸大肌 & 胸小肌',
    en: 'Pectoralis Major & Pectoralis Minor',
    state: 'tight', color: 0xE05252, badge: '🔴 过紧需放松拉伸',
    cam: 'frontUpper', dayId: 'dayA', needsDeep: false,
    pattern: /pectoralis major|pectoralis minor/i,
    basis: '体测依据：侧面自然站姿显示肩峰略前扣、手背偏朝前，属于长期看电脑引起的胸大肌与深层胸小肌紧张缩短。',
    rx: '处方（Day A）：门框胸肌拉伸 40 秒×2 组 + 靠墙天使打开胸廓。'
  },
  {
    id: 'neck',
    name: '胸锁乳突肌 & 上斜方肌',
    en: 'Sternocleidomastoid & Descending Trapezius',
    state: 'tight', color: 0xE05252, badge: '🔴 过紧需放松回正',
    cam: 'sideUpper', dayId: 'dayA', needsDeep: false,
    pattern: /sternocleidomastoid|descending part of .*trapezius|levator scapulae/i,
    basis: '体测依据：右侧面显示耳垂略在肩峰前方（轻度头前引），久坐看屏幕时胸锁乳突肌与肩胛提肌容易代偿紧张。',
    rx: '处方（Day A）：每天靠墙收下巴（Chin Tuck）15 次 + 轻柔拉伸颈侧。'
  },
  {
    id: 'rear-delts',
    name: '三角肌后束',
    en: 'Spinal Part of Deltoid',
    state: 'warn', color: 0xF0A830, badge: '🟡 重点强化开肩',
    cam: 'shoulder', dayId: 'dayA', needsDeep: false,
    pattern: /spinal part of .*deltoid/i,
    basis: '体测依据：你天生肩宽舒展、Y 字上举无耸肩代偿，强化三角肌后束能快速雕出立体直角肩和薄背感。',
    rx: '处方（Day A）：弹力带面拉（拉向眉心并外旋）4 组 × 15 次。'
  },
  {
    id: 'upper-glutes',
    name: '臀中肌 & 臀大肌',
    en: 'Gluteus Medius & Gluteus Maximus',
    state: 'warn', color: 0xF0A830, badge: '🟡 重点强化提臀',
    cam: 'glutes', dayId: 'dayB', needsDeep: false,
    pattern: /gluteus medius|gluteus maximus|gluteus minimus/i,
    basis: '体测依据：臀围 92cm 底子很好，重点雕刻臀中肌和臀大肌上缘可拉高臀线重心，视觉腿长再升级。',
    rx: '处方（Day B）：蚌式开合 + 顶峰停顿臀桥 + 提臀版保加利亚分腿蹲 + 罗马尼亚硬拉。'
  },
  {
    id: 'core',
    name: '深层腹横肌 & 腹直肌',
    en: 'Transversus Abdominis, Rectus Abdominis & Obliques',
    state: 'warn', color: 0xF0A830, badge: '🟡 重点强化收腰',
    cam: 'frontCore', dayId: 'dayC', needsDeep: true,
    pattern: /transversus abdominis|rectus abdominis|external oblique|internal oblique/i,
    basis: '体测依据：腹部已很平整无假性小腹，不靠节食减重、通过深层腹横肌把腰围（67–69cm）进一步收紧出沙漏线条。（关掉「浅层肌肉」可见深层腹横肌！）',
    rx: '处方（Day C）：死虫式（下背贴垫）+ 沉肩平板支撑 + 侧平板支撑。'
  },
  {
    id: 'lower-back',
    name: '竖脊肌（腰椎稳定）',
    en: 'Erector Spinae (Iliocostalis / Longissimus)',
    state: 'good', color: 0x36B37E, badge: '🟢 状态优秀',
    cam: 'back', dayId: 'dayC', needsDeep: false,
    pattern: /iliocostalis|longissimus|spinalis|multifidus/i,
    basis: '体测依据：侧面站姿无骨盆前倾、无塌腰；深蹲底部腰椎控制稳健，无明显屁股眨眼。',
    rx: '维持建议：鸟狗式 + 胸椎旋转保持稳定与灵活即可。'
  },
  {
    id: 'quads',
    name: '股四头肌（大腿前侧）',
    en: 'Rectus Femoris & Vastus Lateralis/Medialis',
    state: 'good', color: 0x36B37E, badge: '🟢 状态优秀',
    cam: 'frontLegs', dayId: 'dayB', needsDeep: false,
    pattern: /rectus femoris|vastus lateralis|vastus medialis|vastus intermedius/i,
    basis: '体测依据：正面双腿笔直对称、无 X/O 腿，线条紧实不粗壮。',
    rx: '维持建议：练臀时脚跟发力、上身微前倾，避免股四头肌过度代偿。'
  },
  {
    id: 'hamstrings-calves',
    name: '腘绳肌 & 小腿三头肌',
    en: 'Biceps Femoris, Semitendinosus, Gastrocnemius & Soleus',
    state: 'good', color: 0x36B37E, badge: '🟢 状态优秀',
    cam: 'backLegs', dayId: 'dayB', needsDeep: false,
    pattern: /biceps femoris|semitendinosus|semimembranosus|gastrocnemius|soleus/i,
    basis: '体测依据：深蹲全脚掌稳贴地、脚跟完全不离地，髋踝柔韧度极佳且小腿修长笔直。',
    rx: '提升建议：配合罗马尼亚硬拉强化臀腿交界线，正式训练穿平底鞋或赤脚。'
  }
];

const WORKOUT_DAYS = [
  {
    id: 'dayA', short: 'Day A', name: '开肩薄背 + 挺拔',
    exercises: [
      { id: 'a1', title: '靠墙天使（Wall Angels）', meta: '3 组 × 12 次 · 休息 30s', cue: '后脑勺、上背、臀贴墙，打开过紧的胸小肌，绝不耸肩。' },
      { id: 'a2', title: '俯卧 Y-T-W 肩胛激活', meta: '3 组 × 每字母 8 次 · 休息 45s', cue: '针对你的 W 字下拉：先沉肩再把肩胛骨向后下方夹紧停顿 2 秒！' },
      { id: 'a3', title: '弹力带 / 徒手面拉（Face Pull）', meta: '4 组 × 15 次 · 休息 45s', cue: '拉向眉心两侧并外旋，同时练三角肌后束 + 冈下肌/小圆肌！' },
      { id: 'a4', title: '俯身哑铃 / 弹力带划船', meta: '4 组 × 12 次 · 休息 45s', cue: '手肘贴身向髋部拉，顶峰夹背 1 秒。' },
      { id: 'a5', title: '门框胸肌拉伸 + 靠墙收下巴', meta: '2 组 × 40 秒', cue: '放松胸前与胸锁乳突肌，回正轻度头前引。' }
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

// ================= THREE.JS MEDICAL ECORCHE + SCAN VIEWER =================
let scene, camera, renderer, controls;
let ecorcheGroup = null;
let plumbGroup = null;
let scanGroup = null;
let scanLoaded = false;
let currentSource = 'ecorche';
let colorMode = 'focus'; // 'focus' (ghosted surrounding muscles + solid selected muscle & skeleton) | 'natural'
let selectedGroupId = 'mid-traps';
let layerVisible = { superficial: true, deep: true, skeleton: true };
let postureMorph = 1.0; // 1.0 = Ying's current forward-head + rounded-shoulders posture, 0.0 = ideal aligned target
let showPlumb = true;

// Map each mesh in ecorche -> { mesh, name, layer, group, origMat, basePos, scaleX, scaleY, scaleZ, offX, offY, offZ }
const ecorcheEntries = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function matchGroupForMeshName(name) {
  for (const g of MUSCLE_GROUPS) {
    if (g.pattern.test(name)) return g;
  }
  return null;
}

function detectLayer(obj) {
  let cur = obj;
  while (cur) {
    const n = (cur.name || '').toLowerCase();
    if (n.includes('superficial')) return 'superficial';
    if (n.includes('deep')) return 'deep';
    if (n.includes('skeleton')) return 'skeleton';
    cur = cur.parent;
  }
  return 'skeleton';
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Continuous C2 biomechanical deformation field applied in lockstep to all 634 bones & muscles:
// - Calibrates female waist (68cm) & hip (92cm) silhouette
// - Applies Ying's measured forward-head & rounded-shoulders posture at t=1.0, smoothly aligning to t=0.0!
const _v = new THREE.Vector3();

function applyPostureDeformation(t) {
  for (const entry of ecorcheEntries) {
    const base = entry.basePos;
    if (!base) continue;
    const posAttr = entry.mesh.geometry.attributes.position;
    const arr = posAttr.array;
    const { mWorld, mWorldInv } = entry;

    for (let i = 0; i < base.length; i += 3) {
      // Exact mesh-local -> true world meters (y in [0..1.63m], +Z front)
      _v.set(base[i], base[i + 1], base[i + 2]).applyMatrix4(mWorld);
      let wx = _v.x, wy = _v.y, wz = _v.z;

      // 1) Female anthropometric waist/hip taper (68cm waist / 92cm hip)
      const waistBell = Math.exp(-Math.pow((wy - 1.03) / 0.11, 2));
      const hipBell   = Math.exp(-Math.pow((wy - 0.85) / 0.12, 2));
      const waistScale = 1.0 - 0.11 * waistBell - (1 - t) * 0.03 * waistBell;
      const hipScaleX  = 1.0 + 0.09 * hipBell;
      wx *= waistScale * hipScaleX;
      wz *= waistScale;
      if (wz < 0) {
        wz -= (0.012 + (1 - t) * 0.016) * hipBell;
      }

      // 2) Realistic Mild Forward Head Posture (+2.5cm anterior shift matching side photo)
      const neckWeight = smoothstep(1.22, 1.48, wy);
      wz += t * 0.025 * neckWeight;

      // 3) Realistic Mild Rounded Shoulders (+2.0cm)
      const shBand = Math.exp(-Math.pow((wy - 1.27) / 0.15, 2));
      const lateralWeight = smoothstep(0.08, 0.20, Math.abs(wx));
      wz += t * 0.020 * shBand * lateralWeight;
      wy -= t * 0.005 * shBand * lateralWeight;
      if (wz < 0 && Math.abs(wx) < 0.14) {
        wz -= t * 0.007 * shBand * (1 - lateralWeight);
      }

      // Transform back to exact mesh-local space
      _v.set(wx, wy, wz).applyMatrix4(mWorldInv);
      arr[i]     = _v.x;
      arr[i + 1] = _v.y;
      arr[i + 2] = _v.z;
    }
    posAttr.needsUpdate = true;
    entry.mesh.geometry.computeBoundingSphere();
  }
  updatePlumbLine(t);
}

function updatePlumbLine(t) {
  if (plumbGroup) scene.remove(plumbGroup);
  plumbGroup = new THREE.Group();
  const px = 0.30;
  // Ideal vertical cyan plumb line
  plumbGroup.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(px, 0.02, 0), new THREE.Vector3(px, 1.63, 0)]),
    new THREE.LineBasicMaterial({ color: 0x4CC9B0, transparent: true, opacity: 0.8 })
  ));
  // 5 actual anatomical landmarks (Ear, Shoulder, Hip, Knee, Ankle)
  const pts = [
    new THREE.Vector3(px, 1.51, t * 0.025),
    new THREE.Vector3(px, 1.31 - t * 0.005, t * 0.020),
    new THREE.Vector3(px, 0.86, 0),
    new THREE.Vector3(px, 0.45, 0),
    new THREE.Vector3(px, 0.07, 0)
  ];
  plumbGroup.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: t > 0.2 ? 0xF0A830 : 0x36B37E })
  ));
  pts.forEach((p, idx) => {
    const isShifted = t > 0.2 && idx < 2;
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 12, 10),
      new THREE.MeshBasicMaterial({ color: isShifted ? 0xE05252 : 0x36B37E })
    );
    dot.position.copy(p);
    plumbGroup.add(dot);
  });
  plumbGroup.visible = currentSource === 'ecorche' && showPlumb;
  scene.add(plumbGroup);
}

function applyEcorcheStyling() {
  for (const entry of ecorcheEntries) {
    entry.mesh.visible = Boolean(layerVisible[entry.layer]);
    if (entry.layer === 'skeleton') {
      entry.mesh.material = entry.origMat;
      entry.mesh.renderOrder = 1;
      continue;
    }
    if (colorMode === 'natural') {
      entry.mesh.material = entry.origMat;
      entry.mesh.renderOrder = 1;
      continue;
    }
    // Focus Ghost Mode:
    // Solid ivory skeleton + 70% translucent crimson/white-tendon target muscle + airy ghosted surrounding muscles!
    const isSelected = Boolean(entry.group && entry.group.id === selectedGroupId);
    if (isSelected) {
      if (!entry.focusMat) {
        entry.focusMat = entry.origMat.clone();
        entry.focusMat.color.setHex(0xffffff);
        entry.focusMat.transparent = true;
        entry.focusMat.opacity = 0.82;
        entry.focusMat.depthWrite = true;
        entry.focusMat.needsUpdate = true;
      }
      entry.focusMat.emissive.setHex(0x9e2216);
      entry.focusMat.emissiveIntensity = 0.34;
      entry.mesh.material = entry.focusMat;
      entry.mesh.renderOrder = 2;
    } else {
      if (!entry.ghostMat) {
        entry.ghostMat = entry.origMat.clone();
        entry.ghostMat.color.setHex(0xe8c8be);
        entry.ghostMat.emissive.setHex(0x000000);
        entry.ghostMat.emissiveIntensity = 0;
        entry.ghostMat.transparent = true;
        entry.ghostMat.opacity = 0.18;
        entry.ghostMat.depthWrite = false;
        entry.ghostMat.needsUpdate = true;
      }
      entry.mesh.material = entry.ghostMat;
      entry.mesh.renderOrder = 3;
    }
  }
}

function setCameraPreset(preset) {
  const map = {
    front:      { pos: [0, 0.95, 2.35],    tgt: [0, 0.86, 0] },
    side:       { pos: [2.35, 0.95, 0],    tgt: [0, 0.86, 0] },
    back:       { pos: [0, 0.95, -2.35],   tgt: [0, 0.86, 0] },
    iso:        { pos: [1.15, 1.10, 2.25], tgt: [0, 0.86, 0] },
    shoulder:   { pos: [-0.35, 1.32, -1.05], tgt: [0, 1.24, -0.05] },
    frontUpper: { pos: [0.22, 1.30, 1.15], tgt: [0, 1.22, 0.04] },
    sideUpper:  { pos: [1.10, 1.36, 0.25], tgt: [0, 1.34, 0.02] },
    frontCore:  { pos: [0.18, 1.05, 1.25], tgt: [0, 1.02, 0.04] },
    glutes:     { pos: [0.35, 0.90, -1.25], tgt: [0, 0.86, -0.04] },
    frontLegs:  { pos: [0.20, 0.62, 1.55], tgt: [0, 0.56, 0] },
    backLegs:   { pos: [0.20, 0.55, -1.55], tgt: [0, 0.50, 0] }
  };
  const cfg = map[preset] || map.iso;
  camera.position.set(...cfg.pos);
  controls.target.set(...cfg.tgt);
  controls.update();
}

function selectGroup(groupId, moveCam = true) {
  selectedGroupId = groupId;
  const g = MUSCLE_GROUPS.find(x => x.id === groupId) || MUSCLE_GROUPS[0];

  const card = document.getElementById('muscleInspector');
  card.className = `card inspector-card state-${g.state}`;
  const badge = document.getElementById('insBadge');
  badge.className = `status-pill ${g.state}`;
  badge.textContent = g.badge;
  document.getElementById('insTitle').textContent = g.name;
  document.getElementById('insEn').textContent = g.en;
  document.getElementById('insBasis').textContent = g.basis;
  document.getElementById('insRx').textContent = g.rx;
  document.getElementById('insTrainBtn').onclick = () => { state.activeDay = g.dayId; saveState(); switchTab('workout'); };

  document.querySelectorAll('#muscleDirectory .m-pill').forEach(p => p.classList.toggle('selected', p.dataset.gid === groupId));

  // If muscle is deep (e.g. rhomboids / transversus abdominis), ensure deep layer is ON
  if (g.needsDeep && !layerVisible.deep) {
    layerVisible.deep = true;
    document.querySelector('[data-layer="deep"]').classList.add('active');
  }

  applyEcorcheStyling();
  if (moveCam && g.cam) setCameraPreset(g.cam);
}

function showRawStructureInfo(meshName, layer) {
  const card = document.getElementById('muscleInspector');
  card.className = 'card inspector-card state-good';
  const badge = document.getElementById('insBadge');
  badge.className = 'status-pill good';
  badge.textContent = layer === 'skeleton' ? '🦴 骨骼结构' : layer === 'deep' ? '🧬 深层肌肉' : '🧬 浅层肌肉';
  document.getElementById('insTitle').textContent = meshName;
  document.getElementById('insEn').textContent = `Anatomy Layer: ${layer}`;
  document.getElementById('insBasis').textContent = '这是完整医学解剖模型中的独立结构。点击上方红/黄/绿高亮肌群，或下方 10 大评估标签查看你的体测诊断与训练处方。';
  document.getElementById('insRx').textContent = '小技巧：点「浅层肌肉」按钮可剥开表层，直接看深层肩袖、菱形肌和骨骼附着点！';
}

function initThree() {
  const stage = document.getElementById('threeStage');
  const w = stage.clientWidth || 355, h = stage.clientHeight || 400;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 50);
  camera.position.set(1.15, 1.10, 2.25);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  stage.insertBefore(renderer.domElement, stage.firstChild);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.86, 0);
  controls.minDistance = 0.45;
  controls.maxDistance = 4.8;

  // Bright studio medical lighting
  scene.add(new THREE.HemisphereLight(0xfffaf5, 0x3b444d, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.45);
  key.position.set(2.5, 3.6, 3.0);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd8ecff, 0.95);
  rim.position.set(-2.5, 2.4, -2.8);
  scene.add(rim);

  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.016, 48),
    new THREE.MeshStandardMaterial({ color: 0xdedad0, roughness: 0.85 })
  );
  disk.position.y = -0.01;
  scene.add(disk);

  // Tap any of the 634 real anatomical structures!
  renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (currentSource !== 'ecorche' || !ecorcheGroup) return;
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const visibleMeshes = ecorcheEntries.filter(en => en.mesh.visible).map(en => en.mesh);
    const hits = raycaster.intersectObjects(visibleMeshes, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object;
      const entry = ecorcheEntries.find(en => en.mesh === hitMesh);
      if (entry?.group) {
        selectGroup(entry.group.id, false);
      } else if (entry) {
        showRawStructureInfo(entry.name, entry.layer);
      }
    }
  });

  window.addEventListener('resize', () => {
    const nw = stage.clientWidth, nh = stage.clientHeight;
    if (nw > 0 && nh > 0) { camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh); }
  });

  (function animate() { requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); })();

  // Load 634-mesh medical ecorche.meshopt.glb!
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    ECORCHE_URL,
    gltf => {
      ecorcheGroup = new THREE.Group();
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(), center = new THREE.Vector3();
      box.getSize(size); box.getCenter(center);
      // Scale to Ying's real 163cm / 50kg slender female proportions!
      const scaleY = size.y > 0.1 ? (1.63 / size.y) : 1;
      const scaleX = scaleY * 0.89;
      const scaleZ = scaleY * 0.87;
      const ox = -center.x * scaleX;
      const oy = -box.min.y * scaleY;
      const oz = -center.z * scaleZ;
      root.scale.set(scaleX, scaleY, scaleZ);
      root.position.set(ox, oy, oz);
      root.updateMatrixWorld(true);

      root.traverse(obj => {
        if (!obj.isMesh) return;
        const pAttr = obj.geometry.attributes.position;
        const floatPos = new Float32Array(pAttr.count * 3);
        for (let i = 0; i < pAttr.count; i++) {
          floatPos[i * 3]     = pAttr.getX(i);
          floatPos[i * 3 + 1] = pAttr.getY(i);
          floatPos[i * 3 + 2] = pAttr.getZ(i);
        }
        obj.geometry.setAttribute('position', new THREE.BufferAttribute(floatPos, 3));
        const basePos = new Float32Array(floatPos);
        const mWorld = obj.matrixWorld.clone();
        const mWorldInv = mWorld.clone().invert();

        const rawName = obj.name || obj.parent?.name || '';
        const name = rawName.replace(/_/g, ' ');
        const layer = detectLayer(obj);
        const group = layer === 'skeleton' ? null : matchGroupForMeshName(name);
        ecorcheEntries.push({
          mesh: obj, name, layer, group, origMat: obj.material,
          basePos, mWorld, mWorldInv
        });
      });

      ecorcheGroup.add(root);
      ecorcheGroup.visible = currentSource === 'ecorche';
      scene.add(ecorcheGroup);
      applyPostureDeformation(postureMorph);
      selectGroup('mid-traps', false);
      setCameraPreset('side');
      document.getElementById('stageHint').textContent = '已按你侧面照还原头前伸+圆肩 · 拖动「体态校准」对比回正';
    },
    xhr => {
      if (xhr.total) {
        const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
        document.getElementById('stageHint').textContent = `加载医学 3D 肌肉骨骼中 ${pct}%…`;
      }
    },
    () => {
      document.getElementById('stageHint').textContent = '医学 3D 模型加载失败，请刷新重试';
    }
  );
}

async function ensureUserScanLoaded(customBuf = null) {
  if (scanLoaded && !customBuf) return;
  scanLoaded = true;
  try {
    let buf = customBuf;
    if (!buf) {
      const saved = await dbGet(GLB_KEY);
      buf = saved?.blob ? await saved.blob.arrayBuffer() : await (await fetch(USER_SCAN_URL)).arrayBuffer();
    }
    new GLTFLoader().parse(buf, '', gltf => {
      if (scanGroup) scene.remove(scanGroup);
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(), center = new THREE.Vector3();
      box.getSize(size); box.getCenter(center);
      const scale = size.y > 0.05 ? (1.63 / size.y) : 1;
      root.scale.setScalar(scale);
      root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      scanGroup = new THREE.Group();
      scanGroup.add(root);
      scanGroup.visible = currentSource === 'scan';
      scene.add(scanGroup);
    });
  } catch {
    showToast('真人扫描加载失败');
  }
}

function renderMuscleDirectory() {
  const wrap = document.getElementById('muscleDirectory');
  wrap.innerHTML = '';
  MUSCLE_GROUPS.forEach(g => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.dataset.gid = g.id;
    btn.className = `m-pill${g.id === selectedGroupId ? ' selected' : ''}`;
    const hex = '#' + g.color.toString(16).padStart(6, '0');
    btn.innerHTML = `<i style="background:${hex}"></i>${g.name.split('（')[0]}`;
    btn.addEventListener('click', () => selectGroup(g.id, true));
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

const PHOTO_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const EX_MEDIA = {
  a1: { db: 'Dynamic_Chest_Stretch', mw: 'https://musclewiki.com/exercises/female/shoulders' },
  a2: { db: 'Superman', mw: 'https://musclewiki.com/exercises/female/traps-middle' },
  a3: { db: 'Face_Pull', mw: 'https://musclewiki.com/exercises/female/shoulders' },
  a4: { db: 'Barbell_Rear_Delt_Row', mw: 'https://musclewiki.com/exercises/female/lats' },
  a5: { db: 'Behind_Head_Chest_Stretch', mw: 'https://musclewiki.com/exercises/female/chest' },
  b1: { db: 'Pelvic_Tilt_Into_Bridge', mw: 'https://musclewiki.com/exercises/female/glutes' },
  b2: { db: 'Butt_Lift_Bridge', mw: 'https://musclewiki.com/exercises/female/glutes' },
  b3: { db: 'Split_Squat_with_Dumbbells', mw: 'https://musclewiki.com/exercises/female/glutes' },
  b4: { db: 'Romanian_Deadlift', mw: 'https://musclewiki.com/exercises/female/hamstrings' },
  b5: { db: 'Glute_Kickback', mw: 'https://musclewiki.com/exercises/female/glutes' },
  c1: { db: 'Dead_Bug', mw: 'https://musclewiki.com/exercises/female/abdominals' },
  c2: { db: 'Plank', mw: 'https://musclewiki.com/exercises/female/abdominals' },
  c3: { db: 'Side_Bridge', mw: 'https://musclewiki.com/exercises/female/obliques' },
  c4: { db: 'Superman', mw: 'https://musclewiki.com/exercises/female/lowerback' },
  c5: { db: 'Cat_Stretch', mw: 'https://musclewiki.com/exercises/female/lowerback' }
};

let photoLoopTimers = [];

function renderWorkout() {
  photoLoopTimers.forEach(t => clearInterval(t));
  photoLoopTimers = [];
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
    const cleanQ = encodeURIComponent(ex.title.replace(/（.*?）/g, '').trim() + ' 标准动作教学');
    const biliUrl = `https://search.bilibili.com/all?keyword=${cleanQ}`;
    const media = EX_MEDIA[ex.id] || { db: 'Plank', mw: 'https://musclewiki.com/' };
    const img0 = `${PHOTO_BASE}${media.db}/0.jpg`;
    const img1 = `${PHOTO_BASE}${media.db}/1.jpg`;
    const c = document.createElement('div'); c.className = `ex-card${done ? ' done' : ''}`;
    c.innerHTML = `
      <div class="ex-top">
        <div class="check-box">${done ? '✓' : ''}</div>
        <div style="flex:1">
          <div class="ex-title">${ex.title}</div>
          <div class="ex-meta">${ex.meta}</div>
          <div class="ex-cue">${ex.cue}</div>
          <div class="ex-links">
            <button type="button" class="ex-gif-btn">📸 真人动图</button>
            <a class="ex-demo-link" href="${media.mw}" target="_blank" rel="noopener">🔗 MuscleWiki</a>
            <a class="ex-demo-link" href="${biliUrl}" target="_blank" rel="noopener">▶ B站</a>
          </div>
          <div class="ex-gif-box hidden"><img src="${img0}" alt="${ex.title} 真人动作示范" loading="lazy"></div>
        </div>
      </div>`;
    const gifBtn = c.querySelector('.ex-gif-btn');
    const gifBox = c.querySelector('.ex-gif-box');
    const imgEl = gifBox.querySelector('img');
    let timer = null, phase = 0;
    gifBtn.addEventListener('click', e => {
      e.stopPropagation();
      const hidden = gifBox.classList.toggle('hidden');
      gifBtn.textContent = hidden ? '📸 真人动图' : '📸 收起示范';
      if (!hidden) {
        // Preload second frame and loop 0.jpg <-> 1.jpg smoothly
        const pre = new Image(); pre.src = img1;
        timer = setInterval(() => {
          phase = 1 - phase;
          imgEl.src = phase ? img1 : img0;
        }, 850);
        photoLoopTimers.push(timer);
      } else if (timer) {
        clearInterval(timer); timer = null;
      }
    });
    c.addEventListener('click', e => {
      if (e.target.closest('a, button')) return;
      state.workoutChecks[ck] = !state.workoutChecks[ck]; saveState(); renderWorkout();
    });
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
  const h = parseFloat(p.height) || 163, w = parseFloat(p.weight) || 50, waist = parseFloat(p.waist) || 68, hip = parseFloat(p.hip) || 92;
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

document.querySelectorAll('#modelSourceSeg .seg-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentSource = btn.dataset.src;
    document.querySelectorAll('#modelSourceSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.src === currentSource));
    document.getElementById('ecorcheControls').classList.toggle('hidden', currentSource !== 'ecorche');
    document.getElementById('muscleLegend').classList.toggle('hidden', currentSource !== 'ecorche');
    document.getElementById('scanControls').classList.toggle('hidden', currentSource !== 'scan');
    if (ecorcheGroup) ecorcheGroup.visible = currentSource === 'ecorche';
    if (plumbGroup) plumbGroup.visible = currentSource === 'ecorche' && showPlumb;
    if (scanGroup) scanGroup.visible = currentSource === 'scan';
    if (currentSource === 'scan') {
      ensureUserScanLoaded();
      setCameraPreset('iso');
    }
  });
});

document.getElementById('togglePlumbBtn').addEventListener('click', e => {
  showPlumb = !showPlumb;
  e.target.classList.toggle('active', showPlumb);
  if (plumbGroup) plumbGroup.visible = currentSource === 'ecorche' && showPlumb;
});

document.getElementById('postureMorphSlider').addEventListener('input', e => {
  const v = Number(e.target.value);
  postureMorph = v / 100;
  const lbl = v >= 85 ? '当前体态' : v <= 15 ? '标准回正 ✨' : `改善 ${100 - v}%`;
  document.getElementById('postureMorphVal').textContent = lbl;
  applyPostureDeformation(postureMorph);
});

document.querySelectorAll('[data-color]').forEach(btn => {
  btn.addEventListener('click', () => {
    colorMode = btn.dataset.color;
    document.querySelectorAll('[data-color]').forEach(b => b.classList.toggle('active', b.dataset.color === colorMode));
    applyEcorcheStyling();
  });
});

document.querySelectorAll('[data-layer]').forEach(btn => {
  btn.addEventListener('click', () => {
    const l = btn.dataset.layer;
    layerVisible[l] = !layerVisible[l];
    btn.classList.toggle('active', layerVisible[l]);
    applyEcorcheStyling();
  });
});

document.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => setCameraPreset(b.dataset.cam)));
document.getElementById('resetCamBtn').addEventListener('click', () => setCameraPreset('iso'));

document.getElementById('importGlbBtn').addEventListener('click', () => { const i = document.getElementById('glbFileInput'); i.value = ''; i.click(); });
document.getElementById('glbFileInput').addEventListener('change', async e => {
  const file = e.target.files?.[0]; if (!file) return;
  await dbPut(GLB_KEY, { blob: file, name: file.name, updatedAt: Date.now() });
  await ensureUserScanLoaded(await file.arrayBuffer());
  showToast('✅ 已更新本机 3D 扫描');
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
initThree();
renderWorkout();
(async () => {
  try { for (const id of ['front', 'side', 'back']) { const r = await dbGet(id); if (r?.blob) photoUrls[id] = URL.createObjectURL(r.blob); } } catch {}
})();
