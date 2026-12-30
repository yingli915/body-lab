// High-craft Anatomical Female Muscle Atlas (calibrated to 163cm / 50kg / Shoulder 39 / Waist 69 / Hip 92)
// Supports Front, Back, and Right-Side (with Posture Plumb Line) interactive SVG views.

const STATE_FILL = {
  tight: { base: '#E05252', stroke: '#FF8A8A' },
  warn:  { base: '#F0A830', stroke: '#FFD27A' },
  good:  { base: '#36B37E', stroke: '#7DE5B7' }
};

function defsBlock() {
  return `
    <defs>
      <linearGradient id="bodySkin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#353E45"/>
        <stop offset="100%" stop-color="#242B30"/>
      </linearGradient>
      <pattern id="fibersDiag" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
      </pattern>
      <pattern id="fibersVert" width="5" height="5" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="5" stroke="rgba(255,255,255,0.20)" stroke-width="1.1"/>
      </pattern>
      <filter id="glowSel" x="-25%" y="-25%" width="150%" height="150%">
        <feGaussianBlur stdDeviation="4" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
  `;
}

function mPath(id, state, d, selectedId, fiber = 'fibersDiag') {
  const c = STATE_FILL[state] || STATE_FILL.good;
  const isSel = id === selectedId;
  const opacity = isSel ? 0.96 : 0.72;
  const sw = isSel ? 2.2 : 1.0;
  const flt = isSel ? 'filter="url(#glowSel)"' : '';
  return `
    <g class="muscle-hit" data-mid="${id}" style="cursor:pointer" ${flt}>
      <path d="${d}" fill="${c.base}" fill-opacity="${opacity}" stroke="${c.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <path d="${d}" fill="url(#${fiber})" fill-opacity="0.85" pointer-events="none"/>
    </g>
  `;
}

export function renderAnatomySvg(view, muscleMap, selectedId, isTargetPose = false) {
  if (view === 'front') {
    const sil = `
      <!-- Sculpted female front silhouette (163cm, balanced shoulder 39 / waist 69 / hip 92) -->
      <path d="
        M 160 22
        C 178 22, 189 37, 188 57
        C 187 72, 179 84, 172 88
        L 174 104
        C 192 108, 214 114, 224 128
        C 232 140, 236 178, 240 218
        C 243 248, 249 282, 253 310
        C 254 322, 246 326, 239 321
        C 233 292, 226 254, 220 222
        L 211 168
        C 206 188, 200 208, 195 230
        C 192 246, 199 266, 208 292
        C 215 316, 215 344, 208 378
        C 203 404, 196 436, 194 468
        C 197 492, 196 520, 189 552
        L 193 582 C 194 590, 184 594, 175 591 L 171 558
        C 168 518, 165 480, 166 446
        C 167 412, 164 374, 160 342
        C 156 374, 153 412, 154 446
        C 155 480, 152 518, 149 558
        L 145 591 C 136 594, 126 590, 127 582 L 131 552
        C 124 520, 123 492, 126 468
        C 124 436, 117 404, 112 378
        C 105 344, 105 316, 112 292
        C 121 266, 128 246, 125 230
        C 120 208, 114 188, 109 168
        L 100 222
        C 94 254, 87 292, 81 321
        C 74 326, 66 322, 67 310
        C 71 282, 77 248, 80 218
        C 84 178, 88 140, 96 128
        C 106 114, 128 108, 146 104
        L 148 88
        C 141 84, 133 72, 132 57
        C 131 37, 142 22, 160 22 Z
      " fill="url(#bodySkin)" stroke="rgba(255,255,255,0.18)" stroke-width="1.4"/>
    `;

    const neck = mPath('neck', muscleMap['neck'].state,
      'M 148 86 L 154 114 L 160 118 L 166 114 L 172 86 C 166 92, 154 92, 148 86 Z',
      selectedId, 'fibersVert');

    const pecs = mPath('pecs', muscleMap['pecs'].state,
      'M 116 126 C 132 118, 152 121, 158 134 L 158 166 C 144 172, 122 167, 114 152 Z ' +
      'M 204 126 C 188 118, 168 121, 162 134 L 162 166 C 176 172, 198 167, 206 152 Z',
      selectedId, 'fibersDiag');

    const core = mPath('core', muscleMap['core'].state,
      // Rectus abdominis 6-pack contour + lateral TVA/obliques
      'M 142 178 L 158 178 L 158 206 L 143 206 Z M 162 178 L 178 178 L 177 206 L 162 206 Z ' +
      'M 143 211 L 158 211 L 158 238 L 144 238 Z M 162 211 L 177 211 L 176 238 L 162 238 Z ' +
      'M 144 243 L 158 243 L 158 282 L 149 282 Z M 162 243 L 176 243 L 171 282 L 162 282 Z ' +
      'M 124 186 C 129 212, 128 244, 134 274 L 142 272 C 138 244, 139 212, 136 184 Z ' +
      'M 196 186 C 191 212, 192 244, 186 274 L 178 272 C 182 244, 181 212, 184 184 Z',
      selectedId, 'fibersVert');

    const quads = mPath('quads', muscleMap['quads'].state,
      'M 116 320 C 126 308, 146 312, 154 334 C 155 376, 152 414, 145 442 C 134 446, 124 438, 120 416 C 114 384, 111 350, 116 320 Z ' +
      'M 204 320 C 194 308, 174 312, 166 334 C 165 376, 168 414, 175 442 C 186 446, 196 438, 200 416 C 206 384, 209 350, 204 320 Z',
      selectedId, 'fibersVert');

    const calves = mPath('calves', muscleMap['calves'].state,
      'M 128 468 C 136 462, 148 466, 151 482 C 152 508, 148 534, 143 552 C 135 552, 130 532, 127 506 Z ' +
      'M 192 468 C 184 462, 172 466, 169 482 C 168 508, 172 534, 177 552 C 185 552, 190 532, 193 506 Z',
      selectedId, 'fibersVert');

    return `<svg viewBox="0 0 320 612" class="anatomy-svg">${defsBlock()}${sil}${neck}${pecs}${core}${quads}${calves}
      <text x="160" y="608" text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="11">FRONT · 正面解剖（点击任意肌群看诊断）</text>
    </svg>`;
  }

  if (view === 'back') {
    const sil = `
      <path d="
        M 160 22
        C 178 22, 189 37, 188 57
        C 187 72, 179 84, 172 88
        L 174 104
        C 192 108, 214 114, 224 128
        C 232 140, 236 178, 240 218
        C 243 248, 249 282, 253 310
        C 254 322, 246 326, 239 321
        C 233 292, 226 254, 220 222
        L 211 168
        C 206 188, 200 208, 195 230
        C 192 246, 201 268, 210 296
        C 217 320, 216 346, 208 378
        C 203 404, 196 436, 194 468
        C 197 492, 196 520, 189 552
        L 193 582 C 194 590, 184 594, 175 591 L 171 558
        C 168 518, 165 480, 166 446
        C 167 412, 164 374, 160 344
        C 156 374, 153 412, 154 446
        C 155 480, 152 518, 149 558
        L 145 591 C 136 594, 126 590, 127 582 L 131 552
        C 124 520, 123 492, 126 468
        C 124 436, 117 404, 112 378
        C 104 346, 103 320, 110 296
        C 119 268, 128 246, 125 230
        C 120 208, 114 188, 109 168
        L 100 222
        C 94 254, 87 292, 81 321
        C 74 326, 66 322, 67 310
        C 71 282, 77 248, 80 218
        C 84 178, 88 140, 96 128
        C 106 114, 128 108, 146 104
        L 148 88
        C 141 84, 133 72, 132 57
        C 131 37, 142 22, 160 22 Z
      " fill="url(#bodySkin)" stroke="rgba(255,255,255,0.18)" stroke-width="1.4"/>
      <line x1="160" y1="100" x2="160" y2="290" stroke="rgba(255,255,255,0.18)" stroke-dasharray="3 4" stroke-width="1.5"/>
    `;

    const rearDelts = mPath('rear-delts', muscleMap['rear-delts'].state,
      'M 95 128 C 102 116, 118 115, 124 128 C 122 146, 114 158, 102 162 C 94 154, 92 140, 95 128 Z ' +
      'M 225 128 C 218 116, 202 115, 196 128 C 198 146, 206 158, 218 162 C 226 154, 228 140, 225 128 Z',
      selectedId, 'fibersDiag');

    const midTraps = mPath('mid-traps', muscleMap['mid-traps'].state,
      // Classic diamond trapezius + rhomboids
      'M 160 100 L 194 122 L 192 162 L 160 218 L 128 162 L 126 122 Z',
      selectedId, 'fibersDiag');

    const lowerBack = mPath('lower-back', muscleMap['lower-back'].state,
      'M 140 212 C 148 214, 155 218, 157 224 L 157 278 C 148 278, 140 272, 138 262 Z ' +
      'M 180 212 C 172 214, 165 218, 163 224 L 163 278 C 172 278, 180 272, 182 262 Z',
      selectedId, 'fibersVert');

    const upperGlutes = mPath('upper-glutes', muscleMap['upper-glutes'].state,
      // Bilateral glute medius + maximus upper/full contour
      'M 112 296 C 120 274, 146 274, 158 290 L 158 348 C 142 356, 118 352, 110 330 C 107 318, 108 306, 112 296 Z ' +
      'M 208 296 C 200 274, 174 274, 162 290 L 162 348 C 178 356, 202 352, 210 330 C 213 318, 212 306, 208 296 Z',
      selectedId, 'fibersDiag');

    const hamstrings = mPath('hamstrings', muscleMap['hamstrings'].state,
      'M 115 356 C 128 358, 146 356, 154 352 C 155 390, 152 426, 146 448 C 134 450, 124 440, 120 416 Z ' +
      'M 205 356 C 192 358, 174 356, 166 352 C 165 390, 168 426, 174 448 C 186 450, 196 440, 200 416 Z',
      selectedId, 'fibersVert');

    const calves = mPath('calves', muscleMap['calves'].state,
      'M 127 466 C 136 458, 149 462, 152 480 C 152 508, 147 532, 142 548 C 134 548, 128 526, 125 498 Z ' +
      'M 193 466 C 184 458, 171 462, 168 480 C 168 508, 173 532, 178 548 C 186 548, 192 526, 195 498 Z',
      selectedId, 'fibersVert');

    return `<svg viewBox="0 0 320 612" class="anatomy-svg">${defsBlock()}${sil}${rearDelts}${midTraps}${lowerBack}${upperGlutes}${hamstrings}${calves}
      <text x="160" y="608" text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="11">BACK · 背面解剖（点击任意肌群看诊断）</text>
    </svg>`;
  }

  // RIGHT SIDE PROFILE + POSTURE PLUMB LINE
  const headShift = isTargetPose ? 2 : 16;   // px forward shift of ear in current vs target
  const shShift   = isTargetPose ? 0 : 10;   // px forward shift of shoulder
  const gluteOut  = isTargetPose ? 10 : 0;   // fuller upper glute in target
  const plumbX = 158;

  const sil = `
    <path d="
      M ${156 + headShift} 24
      C ${175 + headShift} 24, ${186 + headShift} 38, ${184 + headShift} 58
      C ${183 + headShift} 74, ${175 + headShift} 84, ${168 + headShift} 88
      L ${166 + shShift * 0.6} 108
      C ${182 + shShift} 118, ${192 + shShift} 142, ${190 + shShift * 0.6} 168
      C ${186} 192, ${180} 218, ${180} 244
      C ${181} 266, ${188} 290, ${186} 322
      C ${183} 364, ${178} 410, ${175} 454
      C ${173} 494, ${170} 534, ${172} 568
      L 202 582 C 206 588, 198 594, 182 594 L 146 594
      C 140 594, 138 584, 143 570
      C 145 538, 138 504, 140 468
      C 142 430, 136 392, 133 356
      C ${122 - gluteOut} 336, ${116 - gluteOut} 302, ${126 - gluteOut * 0.5} 274
      C 136 250, 139 224, 135 194
      C 130 162, ${132 + shShift * 0.4} 130, ${142 + headShift * 0.5} 104
      L ${143 + headShift * 0.8} 84
      C ${134 + headShift} 72, ${134 + headShift} 40, ${156 + headShift} 24 Z
    " fill="url(#bodySkin)" stroke="rgba(255,255,255,0.18)" stroke-width="1.4"/>
  `;

  const neck = mPath('neck', muscleMap['neck'].state,
    `M ${154 + headShift * 0.9} 84 L ${166 + headShift * 0.7} 86 L ${168 + shShift * 0.6} 112 L ${152 + shShift * 0.5} 112 Z`,
    selectedId, 'fibersVert');
  const pecs = mPath('pecs', muscleMap['pecs'].state,
    `M ${166 + shShift} 122 C ${184 + shShift} 128, ${192 + shShift} 148, ${188 + shShift * 0.6} 166 L ${166 + shShift * 0.5} 164 Z`,
    selectedId, 'fibersDiag');
  const midTraps = mPath('mid-traps', muscleMap['mid-traps'].state,
    `M ${138 + shShift * 0.4} 114 C ${148 + shShift * 0.4} 114, ${152} 146, ${149} 192 L ${136} 188 C ${132} 158, ${133} 132, ${138 + shShift * 0.4} 114 Z`,
    selectedId, 'fibersDiag');
  const core = mPath('core', muscleMap['core'].state,
    `M 164 186 L 181 188 C 180 218, 179 248, 182 276 L 164 276 Z`,
    selectedId, 'fibersVert');
  const lowerBack = mPath('lower-back', muscleMap['lower-back'].state,
    `M 139 206 L 152 208 L 151 268 L 136 266 Z`,
    selectedId, 'fibersVert');
  const upperGlutes = mPath('upper-glutes', muscleMap['upper-glutes'].state,
    `M ${126 - gluteOut * 0.5} 276 C ${142} 274, ${154} 288, ${154} 336 C ${138 - gluteOut * 0.4} 346, ${122 - gluteOut} 338, ${120 - gluteOut} 310 Z`,
    selectedId, 'fibersDiag');
  const quads = mPath('quads', muscleMap['quads'].state,
    `M 160 332 L 184 334 C 181 376, 177 414, 172 444 L 158 442 Z`,
    selectedId, 'fibersVert');
  const hamstrings = mPath('hamstrings', muscleMap['hamstrings'].state,
    `M 136 350 L 155 352 L 154 442 L 140 440 Z`,
    selectedId, 'fibersVert');
  const calves = mPath('calves', muscleMap['calves'].state,
    `M 142 466 C 154 464, 160 476, 159 510 L 152 554 L 143 552 C 139 522, 138 490, 142 466 Z`,
    selectedId, 'fibersVert');

  const pts = [
    { x: plumbX + headShift, y: 60,  label: isTargetPose ? '耳垂(回正)' : '耳垂(+轻微前引)', bad: !isTargetPose },
    { x: plumbX + shShift,   y: 126, label: isTargetPose ? '肩峰(打开)' : '肩峰(+轻微圆肩)', bad: !isTargetPose },
    { x: plumbX,             y: 306, label: '髋关节(中立 ✓)', bad: false },
    { x: plumbX + 2,         y: 452, label: '膝关节(无超伸 ✓)', bad: false },
    { x: plumbX,             y: 572, label: '外踝(基准)', bad: false }
  ];
  const polyPts = pts.map(p => `${p.x},${p.y}`).join(' ');
  const plumbSvg = `
    <line x1="${plumbX}" y1="16" x2="${plumbX}" y2="594" stroke="#4CC9B0" stroke-width="1.6" stroke-dasharray="5 5" opacity="0.85"/>
    <polyline points="${polyPts}" fill="none" stroke="${isTargetPose ? '#36B37E' : '#F0A830'}" stroke-width="2.2"/>
    ${pts.map(p => `
      <circle cx="${p.x}" cy="${p.y}" r="5" fill="${p.bad ? '#E05252' : '#36B37E'}" stroke="#FFF" stroke-width="1.5"/>
      <text x="${p.x + 12}" y="${p.y + 4}" fill="${p.bad ? '#FF9B9B' : '#A9E8CE'}" font-size="11" font-weight="600">${p.label}</text>
    `).join('')}
  `;

  return `<svg viewBox="0 0 320 612" class="anatomy-svg">${defsBlock()}${sil}${neck}${pecs}${midTraps}${core}${lowerBack}${upperGlutes}${quads}${hamstrings}${calves}${plumbSvg}
    <text x="160" y="608" text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="11">SIDE · 右侧面体态力线（耳-肩-髋-膝-踝）</text>
  </svg>`;
}
