(() => {
  const STORAGE_KEY = 'bodylab_profile_v1';
  const DB_NAME = 'bodylab_photos_db';
  const STORE_NAME = 'photos';

  const GOAL_OPTIONS = [
    '体态挺拔（圆肩/探颈）',
    '紧致马甲线/收小腹',
    '提臀塑形/蜜桃臀',
    '薄背/直角肩线条',
    '大腿线条紧致',
    '提升核心与体能'
  ];

  const ENV_OPTIONS = [
    '居家徒手 / 瑜伽垫',
    '居家哑铃 / 弹力带',
    '健身房器械'
  ];

  const PHOTO_SLOTS = [
    {
      id: 'front',
      title: '1. 正面自然站姿',
      required: true,
      purpose: '评估：高低肩、肩臀比例、肋骨外翻、腿型（直/X/O）',
      cues: [
        '双脚与髋同宽，脚尖自然朝前',
        '双臂自然垂于体侧，看前方不低头',
        '从头顶到脚底完整入镜'
      ],
      svg: `<svg viewBox="0 0 60 110" fill="none" stroke="#8F948F" stroke-width="2" stroke-linecap="round"><circle cx="30" cy="14" r="7"/><path d="M16 30 Q30 24 44 30 L42 56 L18 56 Z"/><path d="M16 30 L11 60 M44 30 L49 60"/><path d="M22 56 L20 102 M38 56 L40 102"/><line x1="30" y1="4" x2="30" y2="106" stroke="#C96A50" stroke-dasharray="3 3" stroke-width="1.2"/></svg>`
    },
    {
      id: 'side',
      title: '2. 右侧面自然站姿',
      required: true,
      purpose: '评估：头前引/探颈、圆肩驼背、骨盆前倾、小腹与膝超伸',
      cues: [
        '头发扎高露出耳垂和颈部线条',
        '自然呼吸放松站立，千万别刻意收腹挺胸',
        '身体与镜头保持 90° 正侧面'
      ],
      svg: `<svg viewBox="0 0 60 110" fill="none" stroke="#8F948F" stroke-width="2" stroke-linecap="round"><circle cx="31" cy="14" r="7"/><path d="M27 25 C34 28 35 45 33 56 C27 56 24 46 25 32 Z"/><path d="M30 56 L29 102 M33 56 L34 102"/><line x1="30" y1="4" x2="30" y2="106" stroke="#C96A50" stroke-dasharray="3 3" stroke-width="1.2"/></svg>`
    },
    {
      id: 'back',
      title: '3. 背面自然站姿',
      required: true,
      purpose: '评估：斜方肌厚薄、翼状肩胛、脊柱中线、臀线对称度',
      cues: [
        '背对镜头，双脚与髋同宽自然站立',
        '穿露肩胛骨的运动背心最清晰',
        '同样保持头顶到脚底完整入镜'
      ],
      svg: `<svg viewBox="0 0 60 110" fill="none" stroke="#8F948F" stroke-width="2" stroke-linecap="round"><circle cx="30" cy="14" r="7"/><path d="M16 30 Q30 25 44 30 L42 56 L18 56 Z"/><path d="M24 34 L26 44 M36 34 L34 44" stroke-width="1.5"/><path d="M22 56 L20 102 M38 56 L40 102"/><line x1="30" y1="4" x2="30" y2="106" stroke="#C96A50" stroke-dasharray="3 3" stroke-width="1.2"/></svg>`
    },
    {
      id: 'overhead',
      title: '4. 侧面双臂上举（贴耳）',
      required: false,
      purpose: '评估：肩关节活动度、是否代偿塌腰或肋骨外翻',
      cues: [
        '侧面站立，双臂伸直向上举到你能举的最高处',
        '保持正常站姿，不要刻意顶腰',
        '能看出肩背紧不紧、练背前需不需要先开肩'
      ],
      svg: `<svg viewBox="0 0 60 110" fill="none" stroke="#8F948F" stroke-width="2" stroke-linecap="round"><circle cx="31" cy="22" r="6"/><path d="M30 28 L30 6 M27 32 C34 35 35 50 33 60 C27 60 25 50 26 36 Z"/><path d="M30 60 L29 104 M33 60 L34 104"/></svg>`
    }
  ];

  const VIDEO_GUIDES = [
    {
      id: 'vid-squat',
      title: '侧面徒手深蹲 3 次（10–15 秒）',
      purpose: '评估：踝关节活动度、是否塌腰/屁股眨眼、核心稳定',
      cues: '双脚略宽于肩，双手前平举，按自然速度缓慢蹲到底再站起，重复 3 次。'
    },
    {
      id: 'vid-back',
      title: '背面双臂上举 + W 字下拉 3 次（10 秒）',
      purpose: '评估：肩胛骨下沉与夹背能力、是否斜方肌代偿耸肩',
      cues: '背对镜头，双臂举高成 Y 字再向两侧下拉夹背成 W 字，缓慢做 3 次。'
    }
  ];

  const DEFAULT_PROFILE = {
    height: '163',
    weight: '50',
    waist: '69',
    hip: '92',
    shoulder: '',
    bust: '',
    arm: '',
    thigh: '',
    calf: '',
    bodyfat: '',
    goals: ['体态挺拔（圆肩/探颈）', '紧致马甲线/收小腹', '提臀塑形/蜜桃臀'],
    envs: ['居家徒手 / 瑜伽垫'],
    freq: '每周 3–4 次',
    duration: '每次 30–45 分钟',
    notes: '',
    videos: {}
  };

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_PROFILE);
      return { ...structuredClone(DEFAULT_PROFILE), ...JSON.parse(raw) };
    } catch {
      return structuredClone(DEFAULT_PROFILE);
    }
  }

  let profile = loadProfile();
  let photoBlobs = {}; // { slotId: { blob, url, updatedAt } }
  let activeUploadSlot = null;
  let lastCollageDataUrl = null;

  function saveProfile() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      showToast('本地保存失败');
    }
    updateHeroMetrics();
  }

  // IndexedDB helpers for private local photos
  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbPutPhoto(slotId, blob) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ blob, updatedAt: Date.now() }, slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbDeletePhoto(slotId) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbClearPhotos() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbLoadAllPhotos() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAllKeys();
      req.onsuccess = async () => {
        const keys = req.result || [];
        const map = {};
        await Promise.all(keys.map(k => new Promise(res => {
          const g = store.get(k);
          g.onsuccess = () => {
            if (g.result?.blob) {
              map[k] = {
                blob: g.result.blob,
                url: URL.createObjectURL(g.result.blob),
                updatedAt: g.result.updatedAt
              };
            }
            res();
          };
          g.onerror = () => res();
        })));
        resolve(map);
      };
      req.onerror = () => reject(req.error);
    });
  }

  // Toast
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  // Metrics Calculation
  function computeMetrics() {
    const h = parseFloat(profile.height);
    const w = parseFloat(profile.weight);
    const waist = parseFloat(profile.waist);
    const hip = parseFloat(profile.hip);

    let bmi = '--';
    let bmiTag = '待填身高体重';
    if (h > 0 && w > 0) {
      const val = w / ((h / 100) ** 2);
      bmi = val.toFixed(1);
      bmiTag = val < 18.5 ? '偏瘦' : val < 21 ? '纤细标准' : val < 24 ? '标准健康' : '偏高';
    }

    let whr = '--';
    let whrTag = '待填腰臀';
    if (waist > 0 && hip > 0) {
      const val = waist / hip;
      whr = val.toFixed(2);
      whrTag = val <= 0.72 ? '沙漏曲线' : val <= 0.78 ? '曲线匀称' : '可加强腰臀差';
    }

    // Progress: 4 core fields (40%) + 3 required photos (60%)
    const coreDone = ['height', 'weight', 'waist', 'hip'].filter(k => parseFloat(profile[k]) > 0).length;
    const reqPhotosDone = ['front', 'side', 'back'].filter(id => Boolean(photoBlobs[id])).length;
    const pct = Math.round((coreDone / 4) * 40 + (reqPhotosDone / 3) * 60);
    const progressTag = pct === 100 ? '可导出分析 ✨' : reqPhotosDone === 0 ? '待拍体态照' : `已拍 ${reqPhotosDone}/3 张`;

    return { bmi, bmiTag, whr, whrTag, pct, progressTag };
  }

  function updateHeroMetrics() {
    const m = computeMetrics();
    document.getElementById('metricBmi').textContent = m.bmi;
    document.getElementById('metricBmiTag').textContent = m.bmiTag;
    document.getElementById('metricWhr').textContent = m.whr;
    document.getElementById('metricWhrTag').textContent = m.whrTag;
    document.getElementById('metricProgress').textContent = `${m.pct}%`;
    document.getElementById('metricProgressTag').textContent = m.progressTag;
  }

  // Render Profile Tab
  function renderProfile() {
    ['height', 'weight', 'waist', 'hip', 'shoulder', 'bust', 'arm', 'thigh', 'calf', 'bodyfat'].forEach(k => {
      const el = document.getElementById(`f-${k}`);
      if (el) el.value = profile[k] || '';
    });
    document.getElementById('f-freq').value = profile.freq;
    document.getElementById('f-duration').value = profile.duration;
    document.getElementById('f-notes').value = profile.notes || '';

    const goalWrap = document.getElementById('goalChips');
    goalWrap.innerHTML = '';
    GOAL_OPTIONS.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${profile.goals.includes(opt) ? ' selected' : ''}`;
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (profile.goals.includes(opt)) {
          profile.goals = profile.goals.filter(g => g !== opt);
        } else {
          profile.goals.push(opt);
        }
        saveProfile();
        renderProfile();
      });
      goalWrap.appendChild(btn);
    });

    const envWrap = document.getElementById('envChips');
    envWrap.innerHTML = '';
    ENV_OPTIONS.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${profile.envs.includes(opt) ? ' selected' : ''}`;
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (profile.envs.includes(opt)) {
          profile.envs = profile.envs.filter(e => e !== opt);
        } else {
          profile.envs.push(opt);
        }
        saveProfile();
        renderProfile();
      });
      envWrap.appendChild(btn);
    });

    updateHeroMetrics();
  }

  // Render Capture Tab
  function renderCapture() {
    const photoWrap = document.getElementById('photoSlotsContainer');
    photoWrap.innerHTML = '';

    PHOTO_SLOTS.forEach(slot => {
      const hasPhoto = Boolean(photoBlobs[slot.id]);
      const card = document.createElement('div');
      card.className = `slot-card${hasPhoto ? ' done' : ''}`;
      card.innerHTML = `
        <div class="slot-top">
          <div class="slot-thumb" data-upload="${slot.id}">
            ${hasPhoto
              ? `<img src="${photoBlobs[slot.id].url}" alt="${slot.title}">`
              : `${slot.svg}<span class="thumb-hint">点击上传</span>`
            }
          </div>
          <div class="slot-info">
            <div class="slot-header">
              <span class="slot-title">${slot.title}</span>
              ${hasPhoto
                ? `<span class="slot-badge ok">✓ 已采集</span>`
                : `<span class="slot-badge ${slot.required ? 'req' : 'opt'}">${slot.required ? '必拍' : '强烈建议'}</span>`
              }
            </div>
            <p class="slot-purpose">${slot.purpose}</p>
            <ul class="slot-cues">${slot.cues.map(c => `<li>${c}</li>`).join('')}</ul>
          </div>
        </div>
        <div class="slot-actions">
          <button type="button" class="slot-btn primary" data-upload="${slot.id}">${hasPhoto ? '重新拍照 / 换图' : '拍照 / 从相册选择'}</button>
          ${hasPhoto ? `<button type="button" class="slot-btn remove" data-remove="${slot.id}">删除</button>` : ''}
        </div>
      `;

      card.querySelectorAll('[data-upload]').forEach(el => {
        el.addEventListener('click', () => {
          activeUploadSlot = slot.id;
          const input = document.getElementById('photoFileInput');
          input.value = '';
          input.click();
        });
      });

      const rem = card.querySelector('[data-remove]');
      if (rem) {
        rem.addEventListener('click', async () => {
          if (photoBlobs[slot.id]?.url) URL.revokeObjectURL(photoBlobs[slot.id].url);
          delete photoBlobs[slot.id];
          await dbDeletePhoto(slot.id);
          lastCollageDataUrl = null;
          updateHeroMetrics();
          renderCapture();
          showToast('已删除该照片');
        });
      }

      photoWrap.appendChild(card);
    });

    const vidWrap = document.getElementById('videoGuideContainer');
    vidWrap.innerHTML = '';
    VIDEO_GUIDES.forEach(v => {
      const done = Boolean(profile.videos[v.id]);
      const card = document.createElement('div');
      card.className = `slot-card${done ? ' done' : ''}`;
      card.innerHTML = `
        <div class="video-row">
          <div class="check-box">${done ? '✓' : ''}</div>
          <div class="slot-info">
            <div class="slot-header">
              <span class="slot-title">${v.title}</span>
              <span class="slot-badge ${done ? 'ok' : 'opt'}">${done ? '已拍好' : '选拍'}</span>
            </div>
            <p class="slot-purpose">${v.purpose}</p>
            <p class="hint-text" style="margin:5px 0 0">${v.cues}</p>
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        profile.videos[v.id] = !profile.videos[v.id];
        saveProfile();
        renderCapture();
      });
      vidWrap.appendChild(card);
    });
  }

  // Build Summary Text for Karen
  function buildSummaryText() {
    const m = computeMetrics();
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const lines = [
      `【形语 BodyLab · 身材与体态建模数据卡】（${dateStr}）`,
      `• 基础数据：身高 ${profile.height || '未填'} cm | 体重 ${profile.weight || '未填'} kg | BMI ${m.bmi}（${m.bmiTag}）`,
      `• 核心围度：腰围 ${profile.waist || '未填'} cm | 臀围 ${profile.hip || '未填'} cm | 腰臀比 ${m.whr}（${m.whrTag}）`
    ];

    const extras = [
      ['肩宽', profile.shoulder, 'cm'],
      ['胸围', profile.bust, 'cm'],
      ['大臂围', profile.arm, 'cm'],
      ['大腿根围', profile.thigh, 'cm'],
      ['小腿围', profile.calf, 'cm'],
      ['体脂率', profile.bodyfat, '%']
    ].filter(([, val]) => String(val || '').trim() !== '');

    if (extras.length) {
      lines.push(`• 精细围度：${extras.map(([k, v, u]) => `${k} ${v}${u}`).join(' | ')}`);
    }

    lines.push(
      `• 健身目标：${profile.goals.length ? profile.goals.join('、') : '未选择'}`,
      `• 场地器械：${profile.envs.length ? profile.envs.join('、') : '未选择'}`,
      `• 训练节奏：${profile.freq}，${profile.duration}`
    );

    if (profile.notes.trim()) {
      lines.push(`• 身体/旧伤备注：${profile.notes.trim()}`);
    }

    const capturedPhotos = PHOTO_SLOTS.filter(s => Boolean(photoBlobs[s.id])).map(s => s.title.replace(/^\d+\.\s*/, ''));
    const capturedVideos = VIDEO_GUIDES.filter(v => Boolean(profile.videos[v.id])).map(v => v.title);
    lines.push(`• 已采集体态照：${capturedPhotos.length ? capturedPhotos.join('、') : '暂未上传'}`);
    if (capturedVideos.length) {
      lines.push(`• 已拍动态视频：${capturedVideos.join('、')}`);
    }
    lines.push('请 Karen 帮我做体态比例分析，并定制专属健身计划！');
    return lines.join('\n');
  }

  // Generate 3-View Posture Alignment Collage locally via Canvas
  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = err => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  async function generateCollage() {
    const slots = [
      { id: 'front', label: 'FRONT · 正面' },
      { id: 'side', label: 'SIDE · 侧面' },
      { id: 'back', label: 'BACK · 背面' }
    ];
    const available = slots.filter(s => Boolean(photoBlobs[s.id]));
    const emptyEl = document.getElementById('collageEmpty');
    const previewEl = document.getElementById('collagePreview');
    const dlBtn = document.getElementById('downloadCollageBtn');

    if (available.length === 0) {
      emptyEl.classList.remove('hidden');
      previewEl.classList.add('hidden');
      dlBtn.disabled = true;
      lastCollageDataUrl = null;
      return;
    }

    const showGrid = document.getElementById('gridOverlayToggle').checked;
    const panelW = 540;
    const panelH = 920;
    const pad = 24;
    const headerH = 88;
    const count = available.length;
    const canvasW = pad * (count + 1) + panelW * count;
    const canvasH = headerH + panelH + pad * 2;

    const canvas = document.getElementById('collageCanvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#1C1F1D';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Header text
    const m = computeMetrics();
    ctx.fillStyle = '#FAF8F5';
    ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('形语 BodyLab · 体态建模三视图', pad, 46);
    ctx.fillStyle = '#C9A89A';
    ctx.font = '20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(
      `${profile.height || '--'}cm · ${profile.weight || '--'}kg · 腰${profile.waist || '--'} / 臀${profile.hip || '--'} · WHR ${m.whr}`,
      pad,
      74
    );

    // Panels
    for (let i = 0; i < count; i++) {
      const s = available[i];
      const x = pad + i * (panelW + pad);
      const y = headerH + pad / 2;

      ctx.fillStyle = '#282C2A';
      ctx.fillRect(x, y, panelW, panelH);

      const img = await loadImageFromBlob(photoBlobs[s.id].blob);
      // Contain full body without cropping head or feet
      const scale = Math.min(panelW / img.width, (panelH - 42) / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = x + (panelW - drawW) / 2;
      const dy = y + 42 + ((panelH - 42) - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      // Panel label bar
      ctx.fillStyle = 'rgba(28, 31, 29, 0.88)';
      ctx.fillRect(x, y, panelW, 42);
      ctx.fillStyle = '#FAF8F5';
      ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(s.label, x + 16, y + 28);

      // Reference alignment grid
      if (showGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(116, 224, 198, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        // Vertical plumb line
        const cx = x + panelW / 2;
        ctx.beginPath();
        ctx.moveTo(cx, y + 42);
        ctx.lineTo(cx, y + panelH);
        ctx.stroke();

        // Horizontal alignment lines (shoulder / waist / hip / knee approx ratios)
        ctx.strokeStyle = 'rgba(235, 190, 165, 0.36)';
        ctx.lineWidth = 1.5;
        [0.24, 0.44, 0.56, 0.76].forEach(ratio => {
          const ly = y + 42 + (panelH - 42) * ratio;
          ctx.beginPath();
          ctx.moveTo(x, ly);
          ctx.lineTo(x + panelW, ly);
          ctx.stroke();
        });
        ctx.restore();
      }
    }

    lastCollageDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    previewEl.src = lastCollageDataUrl;
    emptyEl.classList.add('hidden');
    previewEl.classList.remove('hidden');
    dlBtn.disabled = false;
  }

  function renderExport() {
    document.getElementById('summaryPreview').textContent = buildSummaryText();
    generateCollage().catch(() => {});
  }

  function switchTab(tab) {
    document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${tab}`).classList.add('active');
    document.querySelectorAll('.tab-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'profile') renderProfile();
    if (tab === 'capture') renderCapture();
    if (tab === 'export') renderExport();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // Bindings
  document.querySelectorAll('.tab-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-field]').forEach(inp => {
    inp.addEventListener('input', e => {
      profile[e.target.dataset.field] = e.target.value;
      saveProfile();
    });
  });

  document.getElementById('f-freq').addEventListener('change', e => {
    profile.freq = e.target.value;
    saveProfile();
  });

  document.getElementById('f-duration').addEventListener('change', e => {
    profile.duration = e.target.value;
    saveProfile();
  });

  document.getElementById('f-notes').addEventListener('input', e => {
    profile.notes = e.target.value;
    saveProfile();
  });

  document.getElementById('toggleGuideBtn').addEventListener('click', () => {
    const box = document.getElementById('measureGuide');
    box.classList.toggle('hidden');
  });

  document.getElementById('goCaptureBtn').addEventListener('click', () => switchTab('capture'));
  document.getElementById('goExportBtn').addEventListener('click', () => switchTab('export'));

  document.getElementById('photoFileInput').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file || !activeUploadSlot) return;
    try {
      await dbPutPhoto(activeUploadSlot, file);
      if (photoBlobs[activeUploadSlot]?.url) URL.revokeObjectURL(photoBlobs[activeUploadSlot].url);
      photoBlobs[activeUploadSlot] = {
        blob: file,
        url: URL.createObjectURL(file),
        updatedAt: Date.now()
      };
      lastCollageDataUrl = null;
      updateHeroMetrics();
      renderCapture();
      showToast('✓ 已保存到本机');
    } catch {
      showToast('照片保存失败，请重试');
    }
  });

  document.getElementById('gridOverlayToggle').addEventListener('change', () => {
    generateCollage().catch(() => {});
  });

  document.getElementById('buildCollageBtn').addEventListener('click', async () => {
    await generateCollage();
    if (lastCollageDataUrl) showToast('✨ 三视图拼图已生成');
  });

  document.getElementById('downloadCollageBtn').addEventListener('click', () => {
    if (!lastCollageDataUrl) return;
    const a = document.createElement('a');
    a.href = lastCollageDataUrl;
    a.download = `bodylab-posture-${new Date().toISOString().slice(0, 10)}.jpg`;
    a.click();
    showToast('正在下载，也可长按预览图存到相册');
  });

  document.getElementById('copySummaryBtn').addEventListener('click', async () => {
    const text = buildSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      showToast('✅ 数据卡已复制，去 Teams 粘贴给 Karen 吧');
    } catch {
      showToast('请长按上方文字手动复制');
    }
  });

  document.getElementById('clearAllBtn').addEventListener('click', async () => {
    if (!confirm('确定彻底清空本机保存的所有照片和围度数据吗？')) return;
    Object.values(photoBlobs).forEach(p => p?.url && URL.revokeObjectURL(p.url));
    photoBlobs = {};
    await dbClearPhotos();
    localStorage.removeItem(STORAGE_KEY);
    profile = structuredClone(DEFAULT_PROFILE);
    lastCollageDataUrl = null;
    renderExport();
    updateHeroMetrics();
    showToast('已彻底清空本机数据');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Boot
  dbLoadAllPhotos()
    .then(map => {
      photoBlobs = map;
      renderProfile();
    })
    .catch(() => {
      renderProfile();
    });
})();
