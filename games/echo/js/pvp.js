/* 에코 제로 공성전 PVP 시제품 — 화면·조작·HUD (2026-12-07, PVP시제품_20261207)
   규칙은 js/pvp_sim.js(TG.PVPS). 여기는 그리기만: 규칙 값을 읽어 모양을 맞추고, 사건(S.ev)으로 연출.
   그림: 기존 세포·오드 3D 모델(pack_models / pack_hero_woad) + 코드 도형(성·안개 친구·길).
   전체이용가: 「피」 말·붉은 연출 없음. 쓰러짐 = 「퐁!」 별이 되어 성으로. */
(function () {
  'use strict';
  const TG = window.TG, T = THREE, PS = TG.PVPS, R = () => TG.R;
  const q = new URLSearchParams(location.search);
  const TEAM = [{ c: 0x46c8ff, light: 0x9fe6ff, css: '#46c8ff', name: '내 편' }, { c: 0xa46bff, light: 0xd2b6ff, css: '#a46bff', name: '상대' }];
  const NAMES = { sefo: '세포', woad: '오드' };
  const ULTN = { sefo: '세포체조!', woad: '드롭 더 라이드!' };
  const $ = (id) => document.getElementById(id);
  let PVPLOOK = () => '안개';

  let S = null, scene = null, cam = null, running = false, pick = { me: q.get('me') || 'sefo', bot: q.get('bot') || 'woad', diff: q.has('diff') ? +q.get('diff') : 1, mode: q.get('mode') === '2' ? 2 : 1 };
  const AUTO_ME = q.get('auto') === '1';
  const ents = new Map();          // eid → 그림
  const heroV = [];                // 캐릭터 그림(1:1 은 2명, 2:2 는 4명 — 0 나·1 상대 대표·2 우리 편 봇·3 상대 둘째)
  const CM = () => (S ? S.cmax : PS.CASTLE); // 무대 기운 최대
  let castleV = [null, null];

  // ───────── 소리(아주 짧은 합성음, 파일 0) ─────────
  let AC = null;
  function beep(f, d, type, v, slide) {
    if (!AC || TG.Q.mute) return;
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  }

  // ───────── 무대 노래 + 소리 구역 (대표 12-07: 무대마다 노래가 다르고, 이기는 쪽 노래가 들리는 구역이 상대 쪽으로 넓어짐) ─────────
  // 두 노래는 같은 128bpm·같은 화음(Am–F–C–G)에 맞춰 같이 돎 → 경계에서 섞여도 안 깨짐. 리듬·소리·멜로디로 다른 노래.
  // 그림·소리만(규칙 X). 경계 zoneX: 기운 차이 × 34, 천천히 따라감. 스피커가 떨어질수록 그 무대 노래가 먹먹·작아짐, 다 꺼지면 멈춤.
  const BPM = 128, SIX = 60 / BPM / 4, CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const _ = null, SONG = {
    sefo: { name: '콩콩 하우스', // 통통 튀는 하우스: 오프비트 베이스·열린 하이햇·밝은 사각파 멜로디·윗옥타브 아르페지오
      lead: [[76,_,76,79,_,76,_,72,_,74,_,76,_,_,72,_],[72,_,72,74,_,72,_,69,_,72,_,77,_,_,76,_],[76,_,76,79,_,81,_,79,_,76,_,72,_,_,74,_],[74,_,74,79,_,74,_,71,_,74,_,79,_,76,74,_]],
      leadW: 'square', leadV: 0.035, leadD: 0.13, bass: [_,_,1,_,_,_,1,_,_,_,1,_,_,_,1,_], bassW: 'triangle', bassO: -12, bassV: 0.16, hat: [_,_,1,_,_,_,1,_,_,_,1,_,_,_,1,_], hatLen: 0.09, shaker: true, arpW: 'sine' },
    woad: { name: '노을 일렉트로', // 노을 스케이트 일렉트로: 굴러가는 16분 톱니 베이스·엇박 톱니 리드·16분 하이햇·화음 패드
      lead: [[69,_,_,72,_,_,76,_,_,74,_,_,72,_,69,_],[65,_,_,69,_,_,72,_,_,74,_,_,72,_,69,_],[67,_,_,72,_,_,76,_,_,79,_,_,76,_,74,_],[71,_,_,74,_,_,79,_,_,74,_,_,71,_,67,_]],
      leadW: 'sawtooth', leadV: 0.028, leadD: 0.2, bass: [_,1,2,1,_,1,2,1,_,1,2,1,_,1,2,1], bassW: 'sawtooth', bassO: -24, bassV: 0.07, hat: [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1], hatLen: 0.03, shaker: false, arpW: 'sawtooth' },
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let MU = null, zoneX = 0;
  function musicInit() {
    if (!AC || TG.Q.mute || MU) return;
    const master = AC.createGain(); master.gain.value = 0.55; master.connect(AC.destination);
    const nb = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = TG.fr() * 2 - 1;
    const bus = [0, 1].map((t) => { const g = AC.createGain(), f = AC.createBiquadFilter(), p = AC.createStereoPanner ? AC.createStereoPanner() : null; f.type = 'lowpass'; f.frequency.value = 16000; g.gain.value = 0;
      g.connect(f); if (p) { p.pan.value = t ? 0.35 : -0.35; f.connect(p); p.connect(master); } else f.connect(master); return { g, f }; });
    MU = { master, nb, bus, next: AC.currentTime + 0.1, step: 0, full: [0.5, 0.5] };
    setInterval(musicPump, 25);
  }
  function musicStop() { if (MU) { MU.bus.forEach((b) => b.g.gain.setTargetAtTime(0, AC.currentTime, 0.3)); } }
  function tone(dst, t, f, d, type, v, f2, lp) {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(lp, t); fl.frequency.exponentialRampToValueAtTime(Math.max(120, lp * 0.25), t + d); o.connect(fl); fl.connect(g); } else o.connect(g);
    g.connect(dst); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(dst, t, d, v, hp, bp) {
    const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(); s.buffer = MU.nb; f.type = bp ? 'bandpass' : 'highpass'; f.frequency.value = bp || hp;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(dst); s.start(t, TG.fr() * 0.3); s.stop(t + d + 0.02);
  }
  function playStep(t, step, team, song) {
    const dst = MU.bus[team].g, i = step % 16, bar = Math.floor(step / 16) % 4, ch = CH[bar], full = MU.full[team];
    if (i % 4 === 0) tone(dst, t, 150, 0.28, 'sine', 0.55, 42);                       // 킥 4/4
    if (i === 4 || i === 12) noise(dst, t, 0.16, 0.22, 0, 1600);                      // 박수
    if (song.hat[i]) noise(dst, t, song.hatLen, song.hat === SONG.woad.hat ? (i % 2 ? 0.05 : 0.025) : 0.09, 7000);
    if (song.shaker && i % 2) noise(dst, t, 0.03, 0.025, 9000);
    const b = song.bass[i]; if (b) tone(dst, t, mtof(ch[0] + song.bassO + (b === 2 ? 12 : 0)), SIX * 0.9, song.bassW, song.bassV, 0, song.bassW === 'sawtooth' ? 900 : 0);
    if (full > 0.3) { const n = song.lead[bar][i]; if (n) tone(dst, t, mtof(n), song.leadD, song.leadW, song.leadV, 0, song.leadW === 'sawtooth' ? 3200 : 0); } // 지고 있으면 멜로디 빠짐
    if (full > 0.62) { // 이기고 있으면 노래가 넓어짐: 윗옥타브 아르페지오
      if (song.arpW === 'sine') { if (i % 2 === 0) tone(dst, t, mtof(ch[(i / 2) % 3] + 24), 0.1, 'sine', 0.03); }
      else if (i === 0 || i === 8) ch.forEach((m) => tone(dst, t, mtof(m + 12), SIX * 7, 'sawtooth', 0.012, 0, 2400));
    }
    if (full > 0.85 && i === 0 && bar === 0) noise(dst, t, 1.2, 0.05, 3000);         // 크게 이기면 4마디마다 쏴아(크래시)
  }
  function musicPump() {
    if (!MU || !S) return;
    if (MU.next < AC.currentTime) MU.next = AC.currentTime + 0.05; // 탭 숨김 뒤 밀린 건 건너뜀
    while (MU.next < AC.currentTime + 0.15) {
      for (let t = 0; t < 2; t++) if (!castleV[t] || !castleV[t].dead) playStep(MU.next, MU.step, t, SONG[S.heroes[t].id] || SONG.sefo);
      MU.next += SIX; MU.step++;
    }
  }
  // 매 프레임: 소리 구역 경계 + 듣는 자리(카메라 = 내 캐릭터)로 두 노래 섞기
  function syncZone(dt) {
    if (!S) return;
    const lean = (S.castles[0].hp - S.castles[1].hp) / CM(), M = PS.MAP;
    zoneX += (TG.clamp(lean * 34, -M.CX + 6, M.CX - 6) - zoneX) * Math.min(1, dt * 1.2);
    if (zoneV) {
      const L = M.L + 8, w0 = zoneX + L, w1 = L - zoneX;
      zoneV.a.scale.x = w0; zoneV.a.position.x = -L + w0 / 2; zoneV.b.scale.x = w1; zoneV.b.position.x = zoneX + w1 / 2;
      const pulse = 0.5 + 0.5 * Math.cos((performance.now() / 1000) * (BPM / 60) * Math.PI * 2);
      zoneV.wall.position.x = zoneX; zoneV.wall.material.opacity = 0.18 + pulse * 0.22; zoneV.wall.scale.y = 1 + pulse * 0.15;
      for (const p of zoneV.panes) { const t = p.x0 < zoneX ? 0 : 1; if (p.t !== t) { p.t = t; p.m.material = t ? zoneV.pm[1] : zoneV.pm[0]; } }
    }
    if (!MU) return;
    MU.full[0] = TG.clamp(0.5 + lean * 1.6, 0, 1); MU.full[1] = TG.clamp(0.5 - lean * 1.6, 0, 1);
    const lx = camT.x, w = TG.clamp(0.5 + (zoneX - lx) / 9, 0, 1), ws = [w * w * (3 - 2 * w), 0]; ws[1] = 1 - ws[0];
    for (let t = 0; t < 2; t++) {
      const v = castleV[t], lit = v ? v.lit / LAYERS : 1, g = v && v.dead ? 0 : ws[t] * (0.35 + 0.65 * lit);
      MU.bus[t].g.gain.setTargetAtTime(Math.max(0.06 * lit * (v && v.dead ? 0 : 1), g), AC.currentTime, 0.12); // 상대 구역에서도 아주 작게는 들림
      MU.bus[t].f.frequency.setTargetAtTime(500 + 15500 * lit * lit, AC.currentTime, 0.2);                  // 스피커 떨어질수록 먹먹
    }
  }
  let zoneV = null;

  // ───────── 장면 ─────────
  function toon(color, o) { return R().toon(Object.assign({ color, rim: 0.45, spec: 0.25, gain: 1.05 }, o || {})); }
  function mesh(geo, mat, ol) { const m = new T.Mesh(geo, mat); m.castShadow = true; m.userData.ol = ol === false ? 0 : (ol || 1.12); return m; }
  function outlineAll(root) { const L = []; root.traverse((o) => { if (o.isMesh && o.userData.ol) L.push(o); }); L.forEach((o) => { R().addOutline(o, o.userData.ol); o.userData.ol = 0; }); }

  // ───────── 그림 (대표 12-07: 맵·관객 새 그림으로, 퀄리티 올려) ─────────
  // 카메라는 옆으로만 따라가고 돌지 않음 → 카메라 쪽을 보는 그림판(2.5D).
  const FEST = {}, FA = { stage0: 1024 / 696, stage1: 1024 / 625, spk: 210 / 512, booth: 512 / 435, truss: 183 / 512, gate: 768 / 454, flag: 243 / 384, truck: 511 / 512, fan0: 177 / 256, fan1: 166 / 256, fan2: 145 / 256, fan3: 167 / 256, fan4: 193 / 256, fan5: 200 / 256 };
  const CAMQ = (() => { const c = new T.PerspectiveCamera(); c.position.set(0, 30, 25); c.lookAt(0, 0, -1.5); return c.quaternion.clone(); })();
  const CUP = new T.Vector3(0, 1, 0).applyQuaternion(CAMQ), CNR = new T.Vector3(0, 0, 1).applyQuaternion(CAMQ);
  function festLoad() {
    const L = new T.TextureLoader(); $('ldp').textContent = '무대 꾸미는 중…'; // 12-10 검토 I: 100% 에서 멈춘 것처럼 보였음
    return Promise.all(Object.keys(FA).concat(['grass', 'tg_cobble', 'tg_checker', 'tg_emblem']).map((n) => new Promise((ok) => L.load('img/fest/' + n + (n === 'grass' ? '.jpg' : '.webp'), (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; FEST[n] = t; ok(); }, undefined, () => ok()))));
  }
  // 진짜 입체 모델(GLB) — 관객 6종·조명 트러스·푸드트럭
  const MDL = {}, MDLF = { fan0: '10_fan1', fan1: '11_fan2', fan2: '12_fan3', fan3: '13_fan4', fan4: '14_fan5', fan5: '15_fan6', fan6: '16_fan7', fan7: '17_fan8', fan8: '18_fan9', arch: '19_arch', truss: '05_truss', truck: '08_truck', spk: '03_speaker', stage0: '01_stage_blue', stage1: '02_stage_purple', booth: '04_booth', gate: '06_gate', flag: '07_flag' };
  function mdlLoad() {
    const L = new T.GLTFLoader();
    return Promise.all(Object.keys(MDLF).map((n) => new Promise((ok) => L.load('models/fest/' + MDLF[n] + '.glb', (g) => {
      g.scene.updateMatrixWorld(true); let mesh = null; g.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
      if (mesh) {
        const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld); geo.computeBoundingBox();
        const b = geo.boundingBox; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); const hh = b.max.y - b.min.y; geo.scale(1 / hh, 1 / hh, 1 / hh); geo.computeVertexNormals();
        const om = mesh.material, map = om.map || null; if (map) { map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; }
        geo.computeBoundingBox(); const fl = (geo.boundingBox.max.z - geo.boundingBox.min.z) / Math.max(0.01, geo.boundingBox.max.x - geo.boundingBox.min.x) < 0.3;
        const B2 = geo.boundingBox; MDL[n] = { fl, w: B2.max.x - B2.min.x, d: B2.max.z - B2.min.z, geo, mat: new T.MeshLambertMaterial({ map, color: 0xffffff, emissive: 0x2a2030, emissiveIntensity: 0.35 }) };
      }
      ok();
    }, undefined, () => ok()))));
  }
  function mdlPut(n, h, x, z, yaw) { if (!MDL[n]) return null; const m = new T.Mesh(MDL[n].geo, MDL[n].mat); m.scale.setScalar(h); m.position.set(x, 0, z); m.rotation.y = yaw || 0; m.castShadow = true; scene.add(m); return m; }
  const festMat = (n, c) => new T.MeshBasicMaterial({ map: FEST[n] || null, alphaTest: 0.45, color: c === undefined ? 0xfff0f2 : c, toneMapped: false, side: T.DoubleSide });
  function festBoard(n, h, x, z, par, y) { // 바닥 가운데가 기준점, 높이 h
    const g = new T.PlaneGeometry(h * FA[n], h); g.translate(0, h / 2, 0);
    const m = new T.Mesh(g, festMat(n)); m.quaternion.copy(CAMQ); m.position.set(x, y || 0, z); (par || scene).add(m); return m;
  }
  function blob(x, z, r, par) { const m = new T.Mesh(new T.CircleGeometry(r, 24), new T.MeshBasicMaterial({ color: 0x3a2850, transparent: true, opacity: 0.2, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.y = 0.55; m.position.set(x, 0.035, z); (par || scene).add(m); return m; }
  const onArt = (x, z, v, n) => new T.Vector3(x, 0, z).addScaledVector(CUP, v).addScaledVector(CNR, n); // 그림판 위 높이 v, 카메라 쪽으로 n

  // ───────── 해 질 녘 뮤직 페스티벌 맵 (대표 12-07: 맵은 뮤직 페스티벌 느낌 · 성 대신 무대) ─────────
  let crowd = null;
  function buildGround() {
    const M = PS.MAP;
    // 하늘: 노을 그라데이션
    scene.background = R().canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7f86d8'); gr.addColorStop(0.45, '#e7a2c4'); gr.addColorStop(0.8, '#ffc79a'); gr.addColorStop(1, '#ffe0b0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); // 12-10 대표 「에코제로 스타일로」: 톱니골 노을
    scene.fog.color.set(0xf0b7a8); R().renderer.setClearColor(0xf0b7a8);
    R().hemi.color.set(0xffe2f0).multiplyScalar(0.9); R().hemi.groundColor.set(0xb08cc8).multiplyScalar(0.8); R().sun.color.set(0xffd2a8);
    const CONF = ['#ff5fa2', '#ffd23f', '#46c8ff', '#7dffb0', '#a46bff', '#ff8a3d'];
    const tex = R().canvasTex(2048, 1024, (g, w, h) => {
      g.fillStyle = '#e39a6e'; g.fillRect(0, 0, w, h);
      const gi = FEST.tg_cobble && FEST.tg_cobble.image; if (gi) { for (let x = 0; x < w; x += 150) for (let y = 0; y < h; y += 150) g.drawImage(gi, x, y, 150, 150); g.fillStyle = 'rgba(120,70,60,0.12)'; g.fillRect(0, 0, w, h); } // 12-10 톱니골 돌바닥(그림)
      const zy = (z) => h / 2 + (z / 45) * (h / 2);
      // 바닥 매트(관객 구역 바닥판): 연보라 판 + 줄눈
      const y0 = zy(-M.ZW - 0.8), y1 = zy(M.ZW + 0.8);
      const ci = FEST.tg_checker && FEST.tg_checker.image, cs = 176;
      if (ci) { g.save(); g.beginPath(); g.rect(0, y0, w, y1 - y0); g.clip(); for (let x = 0; x < w; x += cs) for (let y = y0; y < y1; y += cs) g.drawImage(ci, x, y, cs, cs); g.restore(); g.fillStyle = 'rgba(246,236,222,0.42)'; g.fillRect(0, y0, w, y1 - y0); } // 검토 K: 빨강 안개 친구·흰 고리가 묻혀 더 연하게 // 12-10 톱니골 체크 타일(연하게 — 안개 친구·캐릭터가 묻히지 않게)
      else { g.fillStyle = '#efe0cc'; g.fillRect(0, y0, w, y1 - y0); }
      for (const yy of [y0, y1]) { const gr = g.createLinearGradient(0, yy - 9, 0, yy + 9); gr.addColorStop(0, '#8a5a1c'); gr.addColorStop(0.35, '#ffd977'); gr.addColorStop(0.65, '#d9a034'); gr.addColorStop(1, '#6e4614'); g.fillStyle = gr; g.fillRect(0, yy - 9, w, 18); g.fillStyle = '#fff1b8'; for (let x = 18; x < w; x += 64) { g.beginPath(); g.arc(x, yy, 3.2, 0, 6.29); g.fill(); } } // 황동 테두리 + 리벳
      // 가운데 톱니 문장(그림) + 양쪽 작게
      const ei = FEST.tg_emblem && FEST.tg_emblem.image; if (ei) { const es = (y1 - y0) * 0.6; g.globalAlpha = 0.5; g.drawImage(ei, w / 2 - es / 2, h / 2 - es / 2, es, es); g.globalAlpha = 0.3; for (const ex of [0.27, 0.73]) g.drawImage(ei, w * ex - es * 0.22, h / 2 - es * 0.22, es * 0.44, es * 0.44); g.globalAlpha = 1; }
      else { g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText('ECHO ZERO', w / 2, h / 2); }
      // 꽃가루
      for (let i = 0; i < 260; i++) { g.fillStyle = CONF[i % CONF.length]; g.globalAlpha = 0.5; g.fillRect(TG.fr() * w, TG.fr() * h, 6, 4); } g.globalAlpha = 1;
    });
    const ground = new T.Mesh(new T.PlaneGeometry(170, 90), new T.MeshLambertMaterial({ map: tex }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    // 관객 펜스(쇠 울타리 + 팀 색 천)
    const metal = toon(0xe0ad48, { spec: 0.7, gain: 1.08 }), fence = new T.Group(); // 12-10 황동
    const pm = [toon(0x46c8ff, { spec: 0.2, gain: 1.0 }), toon(0xa46bff, { spec: 0.2, gain: 1.0 })], panes = [];
    for (const side of [-1, 1]) {
      const z = side * (M.ZW + 1.6);
      for (let x = -M.L + 6; x < M.L - 6; x += 2.4) {
        const pane = mesh(new T.BoxGeometry(2.3, 1.1, 0.12), x + 1.2 < 0 ? pm[0] : pm[1], false); pane.position.set(x + 1.2, 0.75, z); fence.add(pane); panes.push({ m: pane, x0: x + 1.2, t: x + 1.2 < 0 ? 0 : 1 });
        const post = mesh(new T.CylinderGeometry(0.07, 0.07, 1.4, 6), metal, false); post.position.set(x, 0.7, z); fence.add(post);
      }
      const rail = mesh(new T.CylinderGeometry(0.06, 0.06, 2 * M.L - 12, 6), metal, false); rail.rotation.z = Math.PI / 2; rail.position.set(0, 1.35, z); fence.add(rail);
    }
    scene.add(fence);
    // 소리 구역: 바닥에 팀 색 판 두 장이 경계(zoneX)에서 만남 + 경계에 박자 맞춰 일렁이는 소리 벽
    const zm = (c) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false }); // 12-10 체크 타일 색이 보이게 0.26→0.16
    const za = new T.Mesh(new T.PlaneGeometry(1, 2 * M.ZW + 1.6), zm(0x46c8ff)), zb = new T.Mesh(new T.PlaneGeometry(1, 2 * M.ZW + 1.6), zm(0xa46bff));
    [za, zb].forEach((o) => { o.rotation.x = -Math.PI / 2; o.position.y = 0.03; o.renderOrder = 1; scene.add(o); });
    const wt = R().canvasTex(64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(70,200,255,0)'); gr.addColorStop(0.45, 'rgba(70,200,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(164,107,255,0.9)'); gr.addColorStop(1, 'rgba(164,107,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, w, h); });
    const wall = new T.Mesh(new T.PlaneGeometry(2 * M.ZW + 1.6, 3.2), new T.MeshBasicMaterial({ map: wt, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    wall.geometry.translate(0, 1.6, 0); wall.rotation.y = Math.PI / 2; scene.add(wall);
    zoneV = { a: za, b: zb, wall, panes, pm };
    // 관객(팬): 몸·머리 인스턴스 — 박자에 맞춰 통통(그림만)
    const N = 150, KN = MDL.fan8 ? 9 : 6, kinds = [];
    for (let k = 0; k < KN; k++) { const n = 'fan' + k, hh = 2.4, d3 = MDL[n]; let g; if (d3) { g = d3.geo.clone(); g.scale(hh, hh, hh); } else { g = new T.PlaneGeometry(hh * FA[n], hh); g.translate(0, hh / 2, 0); } const im = new T.InstancedMesh(g, d3 ? d3.mat : festMat(n, 0xfff4f4), Math.ceil(N / KN) + 2); im.userData.d3 = !!d3; im.userData.yMax = d3 && d3.fl ? 0.2 : 0.9; im.castShadow = !!d3; im.frustumCulled = false; scene.add(im); kinds.push(im); }
    const fans = [], kc = new Array(KN).fill(0);
    for (let i = 0; i < N; i++) {
      const side = i % 2 ? 1 : -1, kk = (i >> 1) % KN, x = -M.L + 8 + TG.fr() * (2 * M.L - 16), z = side * (M.ZW + 3.2 + TG.fr() * 7);
      fans.push({ x, z, hx: x, y: 0, vy: 0, ph: TG.fr() * 6.28, hop: 0.5 + TG.fr() * 0.6, stick: TG.fr() < 0.4, loyal: 0.6 + TG.fr() * 0.8, sp: 3 + TG.fr() * 3, k: kk, j: kc[kk]++, sc: 0.85 + TG.fr() * 0.3, yw: (TG.fr() - 0.5) * 0.6 });
    }
    kinds.forEach((im, k) => { im.count = kc[k]; });
    crowd = { fans, kinds, mt: new T.Matrix4(), q: new T.Quaternion(), qz: new T.Quaternion(), qy: new T.Quaternion(), yx: new T.Vector3(0, 1, 0), pv: new T.Vector3(), sv: new T.Vector3(), zx: new T.Vector3(0, 0, 1) };
    // 조명 타워 + 풍선 + 깃발
    const zr = -(M.ZW + 12.5); // 화면 위쪽(먼 쪽)만 — 앞쪽은 카메라를 가림
    [['truss', 11, -31], ['flag', 7, -25], ['truck', 5.6, -18.5], ['spk', 7, -10], ['spk', 7, 10], ['truck', 5.6, 18.5], ['flag', 7, 25], ['truss', 11, 31]].forEach(([n, hh, x], i) => { const z = zr + (i % 2) * 1.4; if (MDL[n]) { mdlPut(n, n === 'flag' ? hh * 1.1 : hh, x, z, n === 'truck' ? -Math.sign(x) * 0.5 : n === 'flag' ? 0 : 0.3); blob(x, z, hh * (n === 'truck' ? 0.8 : 0.3)); } else { festBoard(n, hh, x, z); blob(x, z + 0.4, hh * FA[n] * 0.55); } });
    if (MDL.arch) { for (const ax of [-14.2, 14.2]) { mdlPut('arch', 7.5 / MDL.arch.w, ax, zr + 2.2, -Math.sign(ax) * 0.25); blob(ax, zr + 2.2, 3.8); } }
    if (MDL.gate) { mdlPut('gate', 15 / MDL.gate.w, 0, zr - 3, 0); blob(0, zr - 3, 7.5); } else { festBoard('gate', 9.5, 0, zr - 3); blob(0, zr - 2.6, 7); }
    // 12-10 톱니골 마을(광장과 같은 3D): 위쪽 먼 줄에 집·가게, 가운데 문 뒤 시계탑, 위 울타리 따라 가로등, 관객 사이 상자·스피커. 앞쪽(카메라 쪽)엔 높은 것 X
    const TM = TG.M || {}, put3 = (P, x, z, yaw, k) => { if (!P || !P.geo) return null; const m = new T.Mesh(P.geo, P.mat); m.position.set(x, 0, z); m.rotation.y = yaw || 0; if (k) m.scale.setScalar(k); m.castShadow = true; m.userData.ol = 1.0; scene.add(m); return m; };
    for (let i = 0, x = -64; x <= 64; x += 12.5, i++) { if (Math.abs(x) < 9) continue; put3(i % 2 ? TM.shop : TM.house, x + (i % 3) * 0.8, -(M.ZW + 11.8) - (i % 2) * 1.2, (i % 2 ? -0.25 : 0.25) * Math.sign(x), 0.6); } // 관객 뒤 가게 줄(카메라가 위에서 봐서 멀리 두면 안 보임)
    if (TM.lamp) for (let x = -M.L + 10; x <= M.L - 10; x += 11) put3(TM.lamp, x, -(M.ZW + 2.3), 0, 0.62);
    if (TM.crate) for (const [x, sd] of [[-34, -1], [-20, 1], [-6, -1], [8, 1], [22, -1], [36, 1]]) put3(TM.crate, x, sd * (M.ZW + 10.8), 0.4 * sd, 0.75);
    if (TM.speaker) for (const x of [-40, -24, 24, 40]) put3(TM.speaker, x, -(M.ZW + 9.6), 0, 0.85);
    // 하늘 빔(관객석 뒤 서치라이트) — 그림만
    sweep = [];
    for (const x of [-30, -10, 10, 30]) {
      const beam = new T.Mesh(new T.CylinderGeometry(0.4, 3.2, 40, 16, 1, true), new T.MeshBasicMaterial({ color: x < 0 ? 0x9fe6ff : 0xd2b6ff, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
      beam.geometry.translate(0, 20, 0); beam.position.set(x, 0, -(M.ZW + 20)); scene.add(beam); sweep.push(beam);
    }
  }
  let sweep = [];

  // 무대: 데크 + 트러스 + LED 화면 + DJ 부스 + 양쪽 매달린 스피커 레이어(라인 어레이) + 무빙 빔. 앞은 길 쪽(+x 로 만들고 팀 1 은 돌림)
  const LAYERS = 6;
  function buildCastle(team) {
    const M = PS.MAP, x = PS.castleX(team), root = new T.Group(), g = new T.Group(); root.position.set(x, 0, 0); root.add(g);
    g.rotation.y = team === 1 ? Math.PI + 0.55 : -0.55; // 앞(길 쪽)을 카메라 쪽으로 조금 틀어 LED 화면이 보이게
    const tc = TEAM[team].c, deckM = toon(0x2e2a44, { spec: 0.2 }), trussM = toon(0xd8dbe6, { spec: 0.7 }), boxM = toon(0x24222f, { spec: 0.35 });
    const deck = mesh(new T.BoxGeometry(7.5, 1.3, 11), deckM); deck.position.set(-1.6, 0.65, 0); g.add(deck);
    const skirt = new T.Mesh(new T.BoxGeometry(0.12, 0.5, 11), new T.MeshBasicMaterial({ color: tc })); skirt.position.set(2.18, 0.75, 0); g.add(skirt);
    const step = mesh(new T.BoxGeometry(1.2, 0.6, 3), deckM); step.position.set(2.7, 0.3, 0); g.add(step);
    // 트러스(기둥 4 + 위 빔 3)
    for (const [tx, tz] of [[-5, -5.2], [-5, 5.2], [1.8, -5.2], [1.8, 5.2]]) { const c = mesh(new T.BoxGeometry(0.45, 10, 0.45), trussM); c.position.set(tx, 5, tz); g.add(c); }
    const b1 = mesh(new T.BoxGeometry(0.5, 0.5, 10.9), trussM); b1.position.set(1.8, 10, 0); g.add(b1);
    const b2 = mesh(new T.BoxGeometry(0.5, 0.5, 10.9), trussM); b2.position.set(-5, 10, 0); g.add(b2);
    for (const tz of [-5.2, 5.2]) { const b = mesh(new T.BoxGeometry(7.3, 0.5, 0.5), trussM); b.position.set(-1.6, 10, tz); g.add(b); }
    // LED 화면(팀 색 + 캐릭터 이름) — 화면 글은 판 시작 때 setScreen
    const scrC = document.createElement('canvas'); scrC.width = 512; scrC.height = 288;
    const scrT = new T.CanvasTexture(scrC); scrT.colorSpace = T.SRGBColorSpace;
    const screen = new T.Mesh(new T.PlaneGeometry(8.6, 4.8), new T.MeshBasicMaterial({ map: scrT, toneMapped: false })); screen.rotation.y = Math.PI / 2; screen.position.set(-4.9, 5.6, 0); g.add(screen);
    const frame = mesh(new T.BoxGeometry(0.3, 5.2, 9.0), boxM); frame.position.set(-5.1, 5.6, 0); g.add(frame);
    // DJ 부스
    const booth = mesh(new T.BoxGeometry(1.5, 1.2, 3.4), boxM); booth.position.set(-0.6, 1.9, 0); g.add(booth);
    const bf = new T.Mesh(new T.PlaneGeometry(3.2, 0.9), new T.MeshBasicMaterial({ color: tc, toneMapped: false })); bf.rotation.y = Math.PI / 2; bf.position.set(0.16, 1.9, 0); g.add(bf);
    const deckTop = mesh(new T.BoxGeometry(1.1, 0.12, 3.0), toon(0x111018)); deckTop.position.set(-0.6, 2.56, 0); g.add(deckTop);
    // DJ 장비: 플레이어 2대(돌아가는 판) + 가운데 믹서(노브·페이더) + 노트북
    const cdjM = toon(0x1a1924, { spec: 0.5 }), plats = [];
    for (const tz of [-0.95, 0.95]) {
      const cdj = mesh(new T.BoxGeometry(0.9, 0.16, 0.85), cdjM); cdj.position.set(-0.6, 2.7, tz); g.add(cdj);
      const plat = new T.Group(); plat.position.set(-0.6, 2.8, tz); g.add(plat);
      const disc = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.04, 24), toon(0x2c2a3a, { spec: 0.9 })); plat.add(disc);
      const dot = new T.Mesh(new T.BoxGeometry(0.06, 0.05, 0.3), new T.MeshBasicMaterial({ color: TEAM[team].light, toneMapped: false })); dot.position.set(0, 0.02, 0.12); plat.add(dot);
      const ringL = new T.Mesh(new T.TorusGeometry(0.34, 0.025, 6, 24), new T.MeshBasicMaterial({ color: tc, toneMapped: false })); ringL.rotation.x = Math.PI / 2; ringL.position.y = 0.01; plat.add(ringL);
      plats.push(plat);
    }
    const mixer = mesh(new T.BoxGeometry(0.85, 0.2, 0.75), cdjM); mixer.position.set(-0.6, 2.72, 0); g.add(mixer);
    const knobs = [];
    for (let k = 0; k < 6; k++) { const kn = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.08, 8), new T.MeshBasicMaterial({ color: k % 2 ? 0xffd23f : TEAM[team].light, toneMapped: false })); kn.position.set(-0.85 + (k % 3) * 0.2, 2.86, -0.18 + Math.floor(k / 3) * 0.36); g.add(kn); knobs.push(kn); }
    const lap = mesh(new T.BoxGeometry(0.05, 0.5, 0.7), toon(0xc9ccd8, { spec: 0.6 })); lap.position.set(-1.05, 3.05, 0); lap.rotation.z = 0.35; g.add(lap);
    // 바닥 서브 우퍼
    for (const tz of [-3.6, 3.6]) {
      const s = mesh(new T.BoxGeometry(1.5, 1.5, 1.7), boxM); s.position.set(3.4, 0.75, tz); g.add(s);
      const cone = new T.Mesh(new T.CircleGeometry(0.55, 20), new T.MeshBasicMaterial({ color: 0x55507a })); cone.rotation.y = Math.PI / 2; cone.position.set(4.16, 0.75, tz); g.add(cone);
    }
    // 매달린 스피커 레이어(양쪽 6칸씩) — 무대 기운에 따라 아래 칸부터 「쿵」 떨어지며 꺼짐
    const spk = [];
    for (const tz of [-6.4, 6.4]) {
      for (let i = 0; i < LAYERS; i++) {
        const lg = new T.Group(), y = 9.2 - i * 0.98, tilt = -0.04 - i * 0.045;
        const box = mesh(new T.BoxGeometry(1.5, 0.9, 1.7), boxM); lg.add(box);
        const grille = new T.Mesh(new T.PlaneGeometry(1.5, 0.62), new T.MeshBasicMaterial({ color: TEAM[team].light, toneMapped: false })); grille.rotation.y = Math.PI / 2; grille.position.x = 0.77; lg.add(grille);
        lg.position.set(1.6 + i * 0.07, y, tz); lg.rotation.z = tilt; g.add(lg);
        spk.push({ lg, grille, y0: y, x0: lg.position.x, z0: tz, tilt0: tilt, i, on: true, fall: -1, vy: 0, rz: 0 });
      }
      const chain = mesh(new T.CylinderGeometry(0.05, 0.05, 0.8, 5), trussM, false); chain.position.set(1.6, 9.8, tz); g.add(chain);
    }
    // 무빙 라이트 빔 4개
    const beams = [];
    for (const tz of [-3.6, -1.2, 1.2, 3.6]) {
      const bm = new T.Mesh(new T.CylinderGeometry(0.12, 1.0, 14, 14, 1, true), new T.MeshBasicMaterial({ color: tz < 0 ? tc : TEAM[team].light, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
      bm.geometry.translate(0, 8, 0); const hold = new T.Group(); hold.position.set(1.8, 9.7, tz); hold.add(bm); g.add(hold);
      const head = mesh(new T.BoxGeometry(0.5, 0.45, 0.5), boxM); head.position.set(1.8, 9.55, tz); g.add(head);
      beams.push(hold);
    }
    // 무대 둘레 회복 원(내 무대 앞에서 기운 회복)
    const home = new T.Mesh(new T.RingGeometry(M.HOME - 0.35, M.HOME, 64), new T.MeshBasicMaterial({ color: tc, transparent: true, opacity: 0.75, depthWrite: false }));
    { const hb = new T.Mesh(new T.RingGeometry(M.HOME - 0.5, M.HOME + 0.15, 64), new T.MeshBasicMaterial({ color: 0x1b1424, transparent: true, opacity: 0.35, depthWrite: false })); hb.rotation.x = -Math.PI / 2; hb.position.y = 0.025; hb.userData.homeBack = 1; home.userData.back = hb; } // 검토 K: 체크 타일 위 구역 원 테두리
    home.rotation.x = -Math.PI / 2; home.position.y = 0.04; root.add(home); root.add(home.userData.back);
    scene.add(root); outlineAll(g);
    // 무대 그림으로 바꿈 — 코드 무대는 숨기고 무빙 빔만 남김
    g.children.forEach((o) => { if (!beams.includes(o)) o.visible = false; });
    const sz = -3.2, sh = 12.5, sw = sh * FA['stage' + team];
    const S3 = MDL['stage' + team]; let bossP = onArt(0, sz, sh * 0.2, 1.2);
    screen.removeFromParent(); screen.rotation.set(0, 0, 0); screen.visible = true; root.add(screen);
    if (S3) { // 진짜 3D 무대
      const H3 = sw * 0.92 / S3.w, D3 = H3 * S3.d, cz = sz - 1.6, st = new T.Mesh(S3.geo, S3.mat); st.scale.setScalar(H3); st.position.set(0, 0, cz); st.castShadow = st.receiveShadow = true; root.add(st);
      blob(0, cz, sw * 0.55, root);
      screen.scale.set(sw * 0.36 / 8.6, sh * 0.27 / 4.8, 1); screen.position.set(0, H3 * 0.47, cz - D3 * 0.3); screen.rotation.x = -0.2;
      const deck = H3 * 0.13; bossP = new T.Vector3(0, deck, cz - D3 * 0.08);
      const B3 = MDL.booth; if (B3) { const bh = 3.4 / B3.w, bo = new T.Mesh(B3.geo, B3.mat); bo.scale.setScalar(bh); bo.position.set(0, deck, cz + D3 * 0.16); bo.castShadow = true; root.add(bo); }
    } else {
      festBoard('stage' + team, sh, 0, sz, root); blob(0, sz + 1.2, sw * 0.52, root);
      screen.quaternion.copy(CAMQ); screen.scale.set(sw * 0.5 / 8.6, sh * 0.42 / 4.8, 1); screen.position.copy(onArt(0, sz, sh * 0.57, 0.15));
      const boothA = festBoard('booth', 2.6, 0, 0, root); boothA.position.copy(onArt(0, sz, sh * 0.15, 3.6));
    }
    const SH0 = 1.25, sg = new T.PlaneGeometry(SH0 * 2.0, SH0); sg.translate(0, SH0 / 2, 0);
    const K3 = MDL.spk, st3 = MDL['stage' + team];
    if (K3 && st3) { // 3D 스피커 탑을 가로로 6조각 — 칸마다 따로 떨어짐
      const Ht = 7.2, band = Ht / LAYERS, H3 = sw * 0.92 / st3.w, cz = sz - 1.6;
      if (!K3.bands) { const ng = K3.geo.toNonIndexed(), P0 = ng.attributes.position, keys = Object.keys(ng.attributes), parts = []; for (let b = 0; b < LAYERS; b++) parts.push(keys.reduce((o, k) => (o[k] = [], o), {}));
        // 칸 경계를 넘는 큰 삼각형은 잘게 나눠서(가는 조각 선이 안 남게) 칸에 넣음
        const thr = 0.12 / LAYERS, rd = (t, q) => keys.map((k) => { const A = ng.attributes[k], o = (t + q) * A.itemSize; return Array.from(A.array.slice(o, o + A.itemSize)); });
        const mid = (u, w) => u.map((arr, i) => arr.map((x, c) => (x + w[i][c]) / 2)), Y = (v) => v[keys.indexOf('position')][1];
        const put = (V, dep) => { const ys = V.map(Y), ext = Math.max(...ys) - Math.min(...ys);
          if (ext > thr && dep < 9) { const e = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => [Math.abs(ys[i] - ys[j]), i, j]).sort((x, y) => y[0] - x[0])[0], i = e[1], j = e[2], o = 3 - i - j, m = mid(V[i], V[j]);
            const A1 = [], A2 = []; A1[i] = V[i]; A1[j] = m; A1[o] = V[o]; A2[i] = m; A2[j] = V[j]; A2[o] = V[o]; put(A1, dep + 1); put(A2, dep + 1); return; }
          const b = Math.min(LAYERS - 1, Math.max(0, Math.floor((ys[0] + ys[1] + ys[2]) / 3 * LAYERS))); keys.forEach((k, ki) => { for (let q = 0; q < 3; q++) parts[b][k].push(...V[q][ki]); }); };
        for (let t = 0; t < P0.count; t += 3) put([rd(t, 0), rd(t, 1), rd(t, 2)], 0);
        K3.bands = parts.map((pt, b) => { const g2 = new T.BufferGeometry(); for (const k of keys) g2.setAttribute(k, new T.Float32BufferAttribute(pt[k], ng.attributes[k].itemSize)); g2.translate(0, -b / LAYERS, 0); return g2; }); }
      for (const s of spk) {
        s.lg.removeFromParent(); s.lg.children.forEach((o) => { o.visible = false; }); root.add(s.lg);
        const sd = s.z0 < 0 ? -1 : 1, b = s.i, m3 = new T.Mesh(K3.bands[b], K3.mat.clone()); m3.scale.setScalar(Ht); m3.castShadow = true; s.lg.add(m3); s.grille = m3; s.onC = 0xffffff;
        s.x0 = sd * (sw * 0.46 + Ht * K3.w * 0.5 + 0.2); s.y0 = band * b; s.z0 = cz + H3 * st3.d * 0.12; s.tilt0 = 0; s.lg.position.set(s.x0, s.y0, s.z0); s.lg.rotation.set(0, -sd * 0.3, 0);
      }
    } else for (const s of spk) {
      s.lg.removeFromParent(); s.lg.children.forEach((o) => { o.visible = false; }); root.add(s.lg);
      const sd = s.z0 < 0 ? -1 : 1, geo = sg.clone(), uv = geo.attributes.uv, v0 = 0.09 + (s.i % 4) * 0.205;
      for (let k = 0; k < uv.count; k++) uv.setY(k, v0 + uv.getY(k) * 0.205);
      const pl = new T.Mesh(geo, festMat('spk', 0xffffff)); pl.quaternion.copy(CAMQ); s.lg.add(pl); s.grille = pl; s.onC = 0xffffff;
      const P = onArt(sd * (sw * 0.5 + 1.6), sz + 0.6, SH0 * (LAYERS - 1 - s.i), 0.3);
      s.x0 = P.x; s.y0 = P.y; s.z0 = P.z; s.tilt0 = 0; s.lg.position.copy(P); s.lg.rotation.set(0, 0, 0);
    }
    const subs = []; g.children.forEach((o) => { if (o.geometry && o.geometry.type === 'BoxGeometry' && o.position.x > 3 && o.position.y < 1) subs.push(o); });
    const v = { g: root, inner: g, spk, beams, screen, scrC, scrT, plats, knobs, subs, shake: 0, flick: 0, dead: false, name: '', lit: LAYERS, boss: null, beatN: -1, bossP };
    return v;
  }
  function setScreen(v, team, name, off) {
    const g = v.scrC.getContext('2d'), w = v.scrC.width, h = v.scrC.height;
    if (off) { g.fillStyle = '#0c0b14'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.25)'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.fillText('…', w / 2, h / 2 + 14); v.scrT.needsUpdate = true; return; }
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, team === 0 ? '#1d5bd8' : '#5a1fc9'); gr.addColorStop(1, team === 0 ? '#46e0ff' : '#ff5fd0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 14; i++) g.fillRect(0, i * 22, w, 9);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('ECHO ZERO FESTIVAL', w / 2, 70);
    g.font = 'bold 96px sans-serif'; g.fillText(name, w / 2, 190); g.font = 'bold 30px sans-serif'; g.fillText(team === 0 ? '내 무대' : '상대 무대', w / 2, 250);
    v.scrT.needsUpdate = true; v.name = name;
  }
  // 무대 위 DJ = 그 캐릭터 던전의 보스(js/looks*.js 보스 모양 그대로) — 대표 12-07 아이디어
  const BOSS_TINT = { sefo_dome: 0x77729a, woad_skate: 0xff8a6a };
  function makeBossDJ(v, team, heroId) {
    if (v.boss) { v.boss.root.removeFromParent(); v.boss = null; }
    const did = DUN[heroId]; if (!did || !TG.LOOKS) return;
    const L = TG.LOOKS.get(did), tint = BOSS_TINT[did] || 0x9c98b8;
    const bg = TG.LOOKS.build(did, 'boss', tint); bg.computeBoundingBox();
    const bb = bg.boundingBox, sz = bb.getSize(new T.Vector3()), k = 3.4 / Math.max(sz.y, sz.x * 0.8, sz.z * 0.8);
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const bm = R().toon({ color: tint, rim: 0.45, spec: 0.3, gain: 1.1 }); bm.vertexColors = true;
    const boss = mesh(bg, bm, 1.06); body.add(boss);
    let parts = null;
    try { const pg = TG.LOOKS.build(did, 'parts'); const pm = R().toon({ color: 0xffffff, rim: 0.45, spec: 0.4, gain: 1.1 }); pm.vertexColors = true; parts = mesh(pg, pm, 1.06); body.add(parts); } catch (e) { parts = null; }
    // 눈(던전에서는 셰이더 얼굴 — 여기선 공 두 개)
    const stood = did === 'woad_skate'; // 오드 보드: 던전에선 45° 누운 데크(밑판 = 얼굴) → +45° 돌려 세로로 세움(얼굴이 길 쪽)
    const S2 = Math.SQRT1_2; // 데크 축 BD=(0,.71,-.71), 밑판 법선 BN=(0,.71,.71) (looks_res5.js)
    const c = stood ? [0, 2.6 + 0.1 * S2, -0.07 + 0.1 * S2] : (L.bossC || [0, bb.max.y * 0.7, bb.max.z]);
    const fz = stood ? 0 : bb.max.z, nz = stood ? [0, S2 * 0.25, S2 * 0.25] : [0, 0, 0.25]; // 눈알 → 동자 방향
    if (!minGeo.eye) { minGeo.eye = new T.SphereGeometry(0.2, 12, 10); minGeo.pup = new T.SphereGeometry(0.11, 10, 8); minMat.eye = toon(0xffffff, { spec: 0.6 }); minMat.pup = new T.MeshBasicMaterial({ color: 0x20183a }); }
    for (const sd of [-1, 1]) {
      const ez = stood ? c[2] : fz + 0.05, ey = c[1];
      const e = new T.Mesh(minGeo.eye, minMat.eye); e.position.set(c[0] + sd * 0.45, ey, ez); e.scale.setScalar(1.6); body.add(e);
      const p = new T.Mesh(minGeo.pup, minMat.pup); p.position.set(c[0] + sd * 0.45, ey + nz[1], ez + nz[2]); p.scale.setScalar(1.6); body.add(p);
    }
    // 헤드폰(세운 보드는 코 쪽 끝 = 머리)
    const hr = stood ? 1.0 : sz.x * 0.42, hy = stood ? [0, 2.25 + 2.6 * S2, -2.6 * S2] : [0, bb.max.y + 0.05, 0];
    const hp = new T.Mesh(new T.TorusGeometry(hr, 0.12, 8, 24, Math.PI), toon(0x22202e)); hp.position.set(hy[0], hy[1], hy[2]); if (stood) hp.rotation.x = -Math.PI / 4; body.add(hp);
    for (const sd of [-1, 1]) { const cup = mesh(new T.CylinderGeometry(0.35, 0.35, 0.3, 14), toon(TEAM[team].c)); cup.rotation.z = Math.PI / 2; cup.position.set(sd * hr, hy[1] - 0.3 * (stood ? S2 : 1), hy[2] + (stood ? 0.3 * S2 : 0)); body.add(cup); }
    const flat = !stood && sz.y < Math.max(sz.x, sz.z) * 0.6; // 납작한 보스는 뒤로 세워 DJ 자세
    if (flat) { body.rotation.x = -1.15; root.scale.setScalar(3.4 / Math.max(sz.x, sz.z)); }
    else if (stood) { body.rotation.x = Math.PI / 4; root.scale.setScalar(5.0 / 6.4); }
    else root.scale.setScalar(k);
    let by = -bb.min.y; if (stood) { body.updateMatrixWorld(true); const b2 = new T.Box3().setFromObject(body); by = -b2.min.y; }
    body.position.y = flat ? sz.z * 0.45 : by; root.rotation.y = 0; // 앞(+z) → 카메라 쪽(무대 그림 위)
    root.position.copy(v.bossP); v.g.add(root); outlineAll(body);
    v.boss = { root, body, parts, spin: L.spin !== false, k, flat, y0: body.position.y, rx0: body.rotation.x, name: (L.names && L.name) || '' };
  }
  function resetStage(v, team, name) {
    v.dead = false; v.lit = LAYERS; v.shake = 0;
    for (const s of v.spk) { s.on = true; s.fall = -1; s.lg.position.set(s.x0, s.y0, s.z0); s.lg.rotation.z = s.tilt0; s.grille.material.color.set(s.onC || TEAM[team].light); }
    v.beams.forEach((b) => { b.visible = true; });
    for (const s of v.spk) s.lg.visible = true;
    setScreen(v, team, name);
  }
  function syncStage(v, t, dt, now) {
    const hpk = S.castles[t].hp / CM();
    v.shake = Math.max(0, v.shake - dt); v.flick = Math.max(0, v.flick - dt);
    v.g.position.x = PS.castleX(t) + (v.shake > 0 ? Math.sin(now * 90) * 0.15 : 0);
    // 스피커 레이어: 남은 기운만큼 켜짐 — 줄면 아래 칸부터 떨어짐(양쪽 같이)
    const want = Math.ceil(hpk * LAYERS - 1e-6);
    while (v.lit > want) {
      v.lit--;
      for (const s of v.spk) if (s.i === v.lit && s.on) { s.on = false; s.fall = 0; s.vy = 0; s.grille.material.color.set(0x4a4560); }
      hype(3); ring(PS.castleX(t), 0, 0xffe066, 1, 7, 0.5, 0.3); popText(PS.castleX(t), 9, 0, '쿵! 스피커가 꺼졌어요', '#ffe066', 20); beep(110, 0.35, 'sine', 0.09, 55); v.shake = 0.4;
    }
    for (const s of v.spk) if (s.fall >= 0) {
      s.fall += dt; s.vy -= 30 * dt; s.lg.position.y = Math.max(0.45 + (s.i % 2) * 0.9 * 0, s.lg.position.y + s.vy * dt);
      s.lg.position.x = s.x0 + 1.2 + (s.i % 3) * 0.4; s.lg.rotation.z += (0.25 + s.i * 0.1 - s.lg.rotation.z) * Math.min(1, dt * 6);
      if (s.lg.position.y <= 0.45) { s.lg.position.y = 0.45; if (s.vy < -6) { s.vy = -s.vy * 0.25; } else { s.vy = 0; s.fall = -2; s.gone = 0; } }
    }
    for (const s of v.spk) if (s.fall === -2 && s.lg.visible) { s.gone += dt; if (s.gone > 1.1) { s.lg.visible = false; const wp = s.lg.getWorldPosition(tv2); ring(wp.x, wp.z, 0xffffff, 0.3, 2.2, 0.35, 0.4); popText(wp.x, 1.5, wp.z, '퐁!', '#ffffff', 16); } }
    // 화면 깜빡임·빔
    const beat = Math.abs(Math.sin(now * Math.PI * 2.13));
    if (!v.dead && hpk <= 0) { v.dead = true; setScreen(v, t, '', true); v.beams.forEach((b) => { b.visible = false; }); confetti(PS.castleX(t)); hype(6); }
    v.screen.material.color.setScalar(v.dead ? 1 : v.flick > 0 ? 0.55 + 0.45 * Math.abs(Math.sin(now * 60)) : 0.85 + 0.15 * beat);
    v.beams.forEach((b, i) => { b.rotation.z = Math.sin(now * 1.3 + i * 1.7) * 0.5 - 0.25; b.rotation.x = Math.cos(now * 1.1 + i) * 0.35; });
    // 박자(128): 켜진 스피커·우퍼 쿵쿵 + 무대 앞 소리 물결(이펙트) — 꺼진 무대는 멈춤
    const bt = now * 128 / 60, bn = Math.floor(bt), ph = bt - bn, pump = v.dead ? 0 : Math.max(0, 1 - ph * 4);
    for (const s of v.spk) if (s.on) s.lg.scale.set(1 + pump * 0.07, 1 + pump * 0.05, 1 + pump * 0.04);
    v.subs.forEach((o) => o.scale.setScalar(1 + pump * 0.08 * (v.lit / LAYERS)));
    if (!v.dead && bn !== v.beatN) {
      v.beatN = bn;
      const dir = PS.sgn(t), fx0 = PS.castleX(t) + dir * 4.5, loud = v.lit / LAYERS;
      ring(fx0, 0, bn % 4 === 0 ? 0xffffff : TEAM[t].light, 1, 4 + loud * 6, 0.45, 0.25, 0.25 + loud * 0.35);
      if (bn % 2 === 0) for (const s of v.spk) if (s.on && s.i === 0) { const wp = s.lg.getWorldPosition(tv2); ring(wp.x + dir * 1.2, wp.z, TEAM[t].light, 0.4, 2.5 * loud + 0.5, 0.35, wp.y, 0.35); }
    }
    v.plats.forEach((p, i) => { p.rotation.y += dt * (v.dead ? 0 : 3.5 + i); });
    v.knobs.forEach((kn, i) => { kn.scale.y = v.dead ? 0.3 : 0.6 + Math.abs(Math.sin(now * 3 + i)) * 0.8; });
    // 보스 DJ: 박자에 고개 까딱·몸 들썩, 부품 돌기 / 무대가 꺼지면 시무룩
    if (v.boss) {
      const B = v.boss, win = (S.castles[t].hp - S.castles[1 - t].hp) / CM();
      if (v.dead) { B.body.rotation.x += (B.rx0 + 0.35 - B.body.rotation.x) * Math.min(1, dt * 3); B.body.scale.y += (0.8 - B.body.scale.y) * Math.min(1, dt * 3); B.body.position.x = 0; }
      else {
        const k2 = 1 + Math.max(0, win) * 1.5;
        B.body.position.y = B.y0 + Math.abs(Math.sin(bt * Math.PI)) * 0.35 * k2; B.body.rotation.x = B.rx0 + Math.sin(bt * Math.PI) * 0.08 * k2;
        B.body.rotation.z = Math.sin(bt * Math.PI * 0.5) * 0.06; B.body.scale.y = 1 - pump * 0.05; B.body.position.x = Math.sin(bt * Math.PI * 0.25) * 0.4;
        if (B.parts && B.spin) B.parts.rotation.y += dt * 2;
      }
    }
  }
  function confetti(x) {
    const CONF = [0xff5fa2, 0xffd23f, 0x46c8ff, 0x7dffb0, 0xa46bff, 0xff8a3d];
    for (let i = 0; i < 60; i++) {
      const m = new T.Mesh(new T.PlaneGeometry(0.35, 0.22), new T.MeshBasicMaterial({ color: CONF[i % 6], side: T.DoubleSide }));
      const vx = (TG.fr() - 0.5) * 14, vz = (TG.fr() - 0.5) * 14, vy = 10 + TG.fr() * 10; m.position.set(x, 8, 0); scene.add(m);
      fx.push({ m, t: 0, dur: 2.6, up: (k) => { const tt = k * 2.6; m.position.set(x + vx * tt * 0.6, Math.max(0.1, 8 + vy * tt - 9 * tt * tt), vz * tt * 0.6); m.rotation.set(tt * 7, tt * 5, 0); } });
    }
    beep(660, 0.2, 'triangle', 0.06); setTimeout(() => beep(880, 0.3, 'triangle', 0.06), 160);
  }
  // 관객: 무대가 멀쩡한(더 신나는) 쪽으로 몰려감 + 사건 때 점프점프 (대표 12-07)
  let hypeT = 0, leanSaid = 0, lastT = 0;
  function hype(t) { hypeT = Math.max(hypeT, t || 2.5); }
  function syncCrowd(now) {
    if (!crowd) return;
    const dt = Math.min(0.1, lastT ? now - lastT : 0.016); lastT = now;
    const { fans, kinds, mt } = crowd, beat = now * 2.13 * Math.PI * 2;
    hypeT = Math.max(0, hypeT - dt);
    const lean = S ? (S.castles[0].hp - S.castles[1].hp) / CM() : 0; // + 면 내 무대가 더 멀쩡 → 왼쪽으로
    if (S && running) { const side = lean > 0.12 ? 1 : lean < -0.12 ? -1 : 0; if (side && side !== leanSaid) { banner('♪ ' + NAMES[S.heroes[side > 0 ? 0 : 1].id] + ' 노래가 넓어져요! 관객들이 몰려가요', side > 0 ? '#9fe6ff' : '#d2b6ff'); hype(2); } leanSaid = side; }
    const M = PS.MAP, amp = hypeT > 0 ? 2.4 : 1;
    for (let i = 0; i < fans.length; i++) {
      const f = fans[i];
      const tx = TG.clamp(f.hx - lean * 30 * f.loyal, -M.L + 7, M.L - 7);
      const d = tx - f.x, step = Math.sign(d) * Math.min(Math.abs(d), f.sp * dt); f.x += step;
      const run = Math.abs(d) > 0.5;
      // 점프: 평소 박자에 통통, 사건 때 크게 점프점프
      if (f.y <= 0 && f.vy <= 0) { f.y = 0; const want = hypeT > 0 ? 1 : (Math.sin(beat * 0.5 + f.ph) > 0.92 ? 1 : 0); if (want && !run) f.vy = (hypeT > 0 ? 6.5 + f.hop * 3 : 2.2 + f.hop * 1.5); }
      f.vy -= 22 * dt; f.y = Math.max(0, f.y + f.vy * dt);
      const y = f.y + (run ? Math.abs(Math.sin(now * 14 + f.ph)) * 0.25 : 0);
      const tilt = run ? -Math.sign(d) * 0.22 : Math.sin(beat * 0.25 * amp + f.ph) * (hypeT > 0 ? 0.14 : 0.05);
      crowd.qz.setFromAxisAngle(crowd.zx, tilt);
      if (kinds[f.k].userData.d3) { crowd.qy.setFromAxisAngle(crowd.yx, TG.clamp(run ? Math.sign(d) * 0.9 : f.yw, -kinds[f.k].userData.yMax, kinds[f.k].userData.yMax)); crowd.q.copy(crowd.qy).multiply(crowd.qz); } else crowd.q.copy(CAMQ).multiply(crowd.qz);
      crowd.pv.set(f.x, y, f.z); crowd.sv.setScalar(f.sc); mt.compose(crowd.pv, crowd.q, crowd.sv); kinds[f.k].setMatrixAt(f.j, mt);
    }
    kinds.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    sweep.forEach((b, i) => { b.rotation.z = Math.sin(now * 0.5 + i * 1.3) * 0.45; });
  }


  // 안개 친구(웨이브): 그 편 캐릭터의 던전 몬스터(js/looks*.js 모양 그대로 — 작은 = 1층 A, 큰 = 2층 B) + 눈 + 팀 색 발밑 원
  const DUN = { sefo: 'sefo_dome', woad: 'woad_skate' };
  const LBASE = { bubble: 0x9c98b8, clump: 0x8c88ac, echo: 0x6f94e4 };
  const minGeo = {}, minMat = {};
  PVPLOOK = (heroId, kind) => { const L = TG.LOOKS && TG.LOOKS.get(DUN[heroId]); return L && L.names ? L.names[kind === 'big' ? 'clump' : 'bubble'] : '안개'; };
  function lookGeo(did, slot) {
    const key = did + slot;
    if (!minGeo[key]) {
      const g = TG.LOOKS.build(did, slot); g.computeBoundingBox();
      const bb = g.boundingBox, sz = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3());
      const k = 2 / Math.max(sz.x, sz.z, sz.y * 0.8); // 폭 2(반지름 1) 기준으로 맞춤
      g.translate(-c.x, -bb.min.y, -c.z); g.scale(k, k, k); g.computeBoundingBox(); g.computeBoundingSphere();
      TG.R.addOutlineNormals(g);
      minGeo[key] = g;
    }
    return minGeo[key];
  }
  function minionView(m) {
    if (!minGeo.eye) { minGeo.eye = new T.SphereGeometry(0.2, 12, 10); minGeo.pup = new T.SphereGeometry(0.11, 10, 8); minGeo.ring = new T.RingGeometry(0.78, 1, 28); minMat.eye = toon(0xffffff, { spec: 0.6 }); minMat.pup = new T.MeshBasicMaterial({ color: 0x20183a }); }
    const did = DUN[S.heroes[m.team].id] || 'pipe', slot = m.kind === 'big' ? 'clump' : 'bubble', key = did + slot;
    if (!minMat[key]) { const mt = R().toon({ color: LBASE[slot], rim: 0.45, spec: 0.3, gain: 1.1 }); mt.vertexColors = true; minMat[key] = mt; }
    const r = m.M.r, root = new T.Group(), body = new T.Group(), face = new T.Group();
    const g = lookGeo(did, slot);
    const b = mesh(g, minMat[key], 1.08); b.scale.setScalar(r); face.add(b);
    const fz = g.boundingBox.max.z * r * 0.92, ey = g.boundingBox.max.y * r * 0.62;
    for (const sd of [-1, 1]) {
      const e = new T.Mesh(minGeo.eye, minMat.eye); e.position.set(sd * r * 0.3, ey, fz); e.scale.setScalar(Math.max(0.8, r)); face.add(e);
      const p = new T.Mesh(minGeo.pup, minMat.pup); p.position.set(sd * r * 0.3, ey, fz + 0.12 * Math.max(0.8, r)); p.scale.setScalar(Math.max(0.8, r)); face.add(p);
    }
    face.rotation.y = PS.sgn(m.team) > 0 ? Math.PI / 2 : -Math.PI / 2; // 앞(+z)이 가는 쪽을 봄
    body.add(face); root.add(body); outlineAll(body);
    const ring = new T.Mesh(minGeo.ring, new T.MeshBasicMaterial({ color: TEAM[m.team].c, transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.scale.setScalar(r * 1.25); root.add(ring);
    root.position.set(m.x, 0, m.z); scene.add(root);
    return { root, body, ph: TG.fr() * 6, flash: 0, gauge: null };
  }

  // 캐릭터: 진짜 3D 모델(같은 캐릭터가 양쪽이어도 따로 풂)
  function heroView(h) {
    const v = { root: new T.Group(), body: new T.Group(), model: null, mixer: null, act: {}, w: 0, flash: 0, label: null, yaw: PS.sgn(h.team) > 0 ? Math.PI / 2 : -Math.PI / 2, spin: 0 };
    v.root.add(v.body); scene.add(v.root);
    const ring = new T.Mesh(new T.RingGeometry(0.85, 1.12, 40), new T.MeshBasicMaterial({ color: TEAM[h.team].c, transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; v.root.add(ring); v.ring = ring;
    const H = TG.HEROES[h.id];
    TG.M.ensure(H.model).then(() => TG.M.parse(H.model)).then((gltf) => {
      const model = gltf.scene; model.scale.setScalar(H.height || 2.8);
      const meshes = []; model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) meshes.push(o); });
      meshes.forEach((o) => { const map = o.material.map || null; if (map) { map.anisotropy = R().maxAniso || 4; map.colorSpace = T.SRGBColorSpace; } o.material = R().toon({ map, gain: 1.12, gamma: 0.95, sat: 1.1, rim: 0.5, spec: 0.12 }); o.castShadow = true; o.frustumCulled = false; R().addOutline(o, 1.15).renderOrder = 1; });
      if (H.headScale && H.headScale !== 1) model.traverse((o) => { if (o.isBone && /Head$/.test(o.name)) o.scale.multiplyScalar(H.headScale); });
      const mixer = new T.AnimationMixer(model), clips = {};
      gltf.animations.forEach((c) => { c.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const a = tr.values, x0 = a[0], z0 = a[2]; for (let i = 0; i < a.length; i += 3) { a[i] = x0; a[i + 2] = z0; } } }); clips[c.name] = c; });
      ['idle', 'run', 'cheer', 'big', 'victory'].forEach((n) => { if (clips[n]) v.act[n] = mixer.clipAction(clips[n]); });
      if (v.act.idle) v.act.idle.play(); if (v.act.run) { v.act.run.play(); v.act.run.setEffectiveWeight(0); }
      if (v.act.big) { v.act.big.setLoop(T.LoopOnce, 1); v.act.big.clampWhenFinished = false; }
      v.body.add(model); v.model = model; v.mixer = mixer;
    }).catch((e) => {
      console.warn('모델 못 받음', e && e.message);
      const cap = mesh(new T.CapsuleGeometry(0.6, 1.4, 6, 12), toon(H.color)); cap.position.y = 1.3; v.body.add(cap); outlineAll(v.body);
    });
    v.label = document.createElement('div'); v.label.className = 'lab';
    v.label.innerHTML = '<span>' + NAMES[h.id] + (h.eid === S.heroes[0].eid ? '' : h.team === 0 ? ' (우리 편)' : ' (봇)') + '</span><div class="g"><i style="background:' + TEAM[h.team].css + '"></i></div>';
    $('hud').appendChild(v.label); v.gi = v.label.querySelector('i');
    return v;
  }

  // ───────── 연출 ─────────
  const fx = [];
  function ring(x, z, color, r0, r1, dur, y, op) {
    const m = new T.Mesh(new T.RingGeometry(0.86, 1, 56), new T.MeshBasicMaterial({ color, transparent: true, opacity: op || 0.85, depthWrite: false, side: T.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0.15, z); scene.add(m);
    fx.push({ m, t: 0, dur, up: (k) => { const s = r0 + (r1 - r0) * (1 - (1 - k) * (1 - k)); m.scale.setScalar(s); m.material.opacity = (op || 0.85) * (1 - k); } });
  }
  function streak(x, z, dx, dz, color, dist, dur) {
    const m = new T.Mesh(new T.BoxGeometry(1.6, 0.35, 0.5), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false }));
    m.position.set(x, 1.0, z); m.rotation.y = -Math.atan2(dz, dx); scene.add(m);
    fx.push({ m, t: 0, dur, up: (k) => { m.position.set(x + dx * dist * k, 1.0, z + dz * dist * k); m.material.opacity = 0.95 * (1 - k); m.scale.set(1 + k * 1.5, 1, 1); } });
  }
  function star(x, z, tx, team) {
    const m = new T.Mesh(new T.OctahedronGeometry(0.6), new T.MeshBasicMaterial({ color: 0xffe066 }));
    m.position.set(x, 1.5, z); scene.add(m);
    fx.push({ m, t: 0, dur: 1.4, up: (k) => { m.position.set(x + (tx - x) * k, 1.5 + Math.sin(k * Math.PI) * 9, z * (1 - k)); m.rotation.y = k * 12; m.scale.setScalar(1 - k * 0.5); } });
    ring(x, z, TEAM[team].light, 0.5, 4, 0.6);
  }
  function popText(x, y, z, text, color, size) {
    const v = new T.Vector3(x, y, z).project(cam);
    if (v.z > 1) return;
    const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; d.style.left = ((v.x + 1) / 2) * R().w + 'px'; d.style.top = ((1 - v.y) / 2) * R().h + 'px';
    if (color) d.style.color = color; if (size) d.style.fontSize = size + 'px';
    $('hud').appendChild(d); setTimeout(() => d.remove(), 950);
  }
  let bannerT = 0;
  function banner(text, color) { const b = $('banner'); b.textContent = text; b.style.color = color || '#fff'; b.style.opacity = 1; bannerT = 1.6; }

  function onEvent(e) {
    const hv = (eid) => { for (let i = 0; i < S.heroes.length; i++) if (S.heroes[i].eid === eid) return i; return -1; };
    switch (e.k) {
      case 'wave': if (e.late && !sync.lateSaid) { sync.lateSaid = true; banner('막판 웨이브! 안개 친구들이 빨라져요!', '#ffd966'); } else if (e.n > 1) banner(PVPLOOK(S.heroes[0].id, 'small') + ' 출발!'); else banner(PVPLOOK(S.heroes[0].id, 'small') + ' vs ' + PVPLOOK(S.heroes[1].id, 'small') + '!'); beep(520, 0.12, 'triangle', 0.05, 780); break;
      case 'shot': { const i = hv(e.eid); const h = S.heroes[i]; beep(e.strong ? 380 : 660 + i * 80, 0.07, 'square', i === 0 ? 0.03 : 0.015, e.strong ? 760 : 900); if (e.strong) { popText(h.x, 4.2, h.z, '잔향!', '#ffb36b', 18); } break; }
      case 'boom': ring(e.x, e.z, e.strong ? 0xff9a3d : TG.HEROES[e.hero].style.out, 0.3, e.strong ? 2.6 : 1.6, 0.3, 1.0); break;
      case 'hitH': { const i = hv(e.eid); if (heroV[i]) heroV[i].flash = 0.15; break; }
      case 'hitM': { const v = ents.get(e.eid); if (v) v.flash = 0.12; break; }
      case 'hitC': if (castleV[e.team]) { castleV[e.team].shake = 0.18; castleV[e.team].flick = 0.15; } break;
      case 'pop': { ring(e.x, e.z, TEAM[e.team].light, 0.4, e.big ? 3.4 : 2.2, 0.4, 0.6); popText(e.x, 2, e.z, '퐁!', null, e.big ? 22 : 15); beep(e.big ? 300 : 840, 0.09, 'sine', 0.04, e.big ? 140 : 1300); break; }
      case 'dancePop': popText(e.x, 2.4, e.z, '퐁!', '#ffe066', 17); break;
      case 'down': { hype(2.5);
        const i = hv(e.eid); star(e.x, e.z, PS.castleX(e.team), e.team); popText(e.x, 4, e.z, '퐁!', '#ffe066', 30);
        banner(i === 0 ? '앗, 별이 되어 무대로!' : e.team === 0 ? '우리 편 ' + NAMES[S.heroes[i].id] + '이(가) 별이 되었어요!' : '상대가 별이 되었어요!', e.team === 0 ? '#ffd0e8' : '#ffe066'); beep(i === 0 ? 420 : 880, 0.4, 'triangle', 0.07, i === 0 ? 180 : 1600); break;
      }
      case 'up': { const i = hv(e.eid); const h = S.heroes[i]; ring(h.x, h.z, TEAM[h.team].c, 0.5, 3, 0.5); if (i === 0) banner('다시 출발!'); break; }
      case 'ult': { hype(2.5);
        const i = hv(e.eid), h = S.heroes[i];
        banner(ULTN[h.id], h.team === 0 ? '#ffe066' : '#d2b6ff'); R().bloomPulse = 0.12;
        if (heroV[i] && heroV[i].act.big) { heroV[i].act.big.reset().play(); }
        if (e.ult === 'dance') { ring(e.x, e.z, 0xff8a5b, 1, e.r, 0.7, 0.2, 0.9); ring(e.x, e.z, 0xffd966, 1, e.r, 0.9, 0.3, 0.6); beep(523, 0.15, 'triangle', 0.07); setTimeout(() => beep(659, 0.15, 'triangle', 0.07), 150); setTimeout(() => beep(784, 0.25, 'triangle', 0.07), 300); }
        else { ring(e.x, e.z, 0xffffff, 0.5, 2.5, 0.3); beep(200, 0.3, 'sawtooth', 0.05, 90); }
        break;
      }
      case 'ride': {
        ring(e.x, e.z, 0xff7a2e, 0.6, e.r, 0.45, 0.2, 0.9);
        const S2 = Math.SQRT1_2; [[1, 0], [S2, S2], [0, 1], [-S2, S2], [-1, 0], [-S2, -S2], [0, -1], [S2, -S2]].forEach(([dx, dz]) => streak(e.x, e.z, dx, dz, 0xff9a3d, e.r, 0.45));
        beep(260 + e.i * 90, 0.18, 'square', 0.05, 520 + e.i * 120); break;
      }
      case 'popC': { hype(2.5);
        const c = castleV[e.team], cx = PS.castleX(e.team); if (c) { c.shake = 0.5; c.flick = 0.6; }
        ring(cx, 0, 0xffe066, 2, 9, 0.7, 0.3, 0.9); ring(cx, 0, TEAM[e.team].light, 1, 6, 0.5, 6, 0.8); R().bloomPulse = 0.1;
        popText(cx, 10, 0, '기운 쏙! −' + Math.round(e.amt / CM() * 100) + '%', e.team === 0 ? '#ffd0e8' : '#ffe066', 26);
        const bar = $('c' + e.team); bar.style.boxShadow = '0 0 14px #ffe066'; setTimeout(() => { bar.style.boxShadow = ''; }, 700);
        beep(e.team === 0 ? 300 : 990, 0.3, 'triangle', 0.07, e.team === 0 ? 150 : 1500); break;
      }
      case 'over': setTimeout(showEnd, 2400); running = false; break;
    }
  }

  // ───────── 조작 ─────────
  const keys = {}; let atkAuto = true, ultReq = false, joy = { on: false, x: 0, y: 0 };
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyK' || e.code === 'KeyE') ultReq = true;
    if (e.code === 'KeyQ') setAuto(!atkAuto);
    if (e.code === 'Space' && running) e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  function setAuto(v) { atkAuto = v; $('bAtk').classList.toggle('on', v); $('bAtk').innerHTML = v ? '자동<br>공격' : '공격<br>(J)'; }
  $('bAtk').addEventListener('pointerdown', (e) => { e.preventDefault(); setAuto(!atkAuto); });
  $('bUlt').addEventListener('pointerdown', (e) => { e.preventDefault(); ultReq = true; });
  if (TG.isTouch) {
    const J = $('joy'), K = $('knob'); J.style.display = 'block'; let ox = 0, oy = 0, pid = null;
    J.addEventListener('pointerdown', (e) => { pid = e.pointerId; ox = e.clientX; oy = e.clientY; joy.on = true; joy.x = joy.y = 0; K.style.display = 'block'; K.style.left = ox + 'px'; K.style.top = oy + 'px'; J.setPointerCapture(pid); });
    J.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.sqrt(dx * dx + dy * dy), m = 55; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = dy / m; K.style.left = ox + dx + 'px'; K.style.top = oy + dy + 'px'; });
    const end = (e) => { if (e.pointerId !== pid) return; joy.on = false; joy.x = joy.y = 0; K.style.display = 'none'; pid = null; };
    J.addEventListener('pointerup', end); J.addEventListener('pointercancel', end);
  }
  const qz = (v) => Math.round(v * 100) / 100; // 입력은 0.01 단위(나중에 주고받을 때 같은 값)
  function myInput() {
    let mx = 0, mz = 0;
    if (keys.ArrowLeft || keys.KeyA) mx -= 1; if (keys.ArrowRight || keys.KeyD) mx += 1;
    if (keys.ArrowUp || keys.KeyW) mz -= 1; if (keys.ArrowDown || keys.KeyS) mz += 1;
    if (joy.on && (Math.abs(joy.x) > 0.15 || Math.abs(joy.y) > 0.15)) { mx = joy.x; mz = joy.y; }
    const l = Math.sqrt(mx * mx + mz * mz); if (l > 1) { mx /= l; mz /= l; }
    const inp = { mx: qz(mx), mz: qz(mz), atk: atkAuto || !!keys.KeyJ || !!keys.Space, ult: ultReq };
    ultReq = false;
    return inp;
  }

  // ───────── 판 ─────────
  const rec = [];
  function start() {
    $('start').style.display = 'none'; $('end').style.display = 'none';
    if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    for (const v of ents.values()) { scene.remove(v.root); if (v.gauge) v.gauge.remove(); } ents.clear();
    for (let i = 0; i < heroV.length; i++) if (heroV[i]) { scene.remove(heroV[i].root); heroV[i].label.remove(); } heroV.length = 0;
    const seed = TG.Q.seed || ((Date.now() % 1000000) + 1);
    const other = (id) => (id === 'sefo' ? 'woad' : 'sefo'); // 2:2: 우리 편·상대 둘째는 남은 캐릭터
    const hs = pick.mode === 2 ? [pick.me, pick.bot, other(pick.me), other(pick.bot)] : [pick.me, pick.bot];
    S = PS.create({ seed, heroes: hs, k: hs.map((_, i) => (i === 0 ? 1 : i % 2 ? PS.botK(pick.diff) : 1)) });
    rec.length = 0; rec.seed = seed; sync.lateSaid = false;
    for (let i = 0; i < S.heroes.length; i++) heroV[i] = heroView(S.heroes[i]);
    $('proto').textContent = pick.mode === 2 ? '시험판 · 2:2 팀전' : '시험판 · 봇 상대 1:1';
    $('mename').textContent = NAMES[pick.me]; $('ultName').textContent = ULTN[pick.me];
    camT.set(S.heroes[0].x + 6, 0, 0); cam.position.set(camT.x, 30, 25);
    running = true; acc = 0;
    for (let t = 0; t < 2; t++) { resetStage(castleV[t], t, NAMES[S.heroes[t].id]); makeBossDJ(castleV[t], t, S.heroes[t].id); }
    for (const f of (crowd ? crowd.fans : [])) f.x = f.hx; leanSaid = 0; zoneX = 0; musicInit(); if (MU) MU.step = 0;
    banner('무대를 지켜라!');
    window.PVP.S = S;
  }
  function showEnd() {
    const w = S.win, me = S.heroes[0];
    $('endT').textContent = w === 0 ? '승리! 🎉' : w === 1 ? '아쉬워요! 다시 해 볼까요?' : '비겼어요!';
    $('endD').innerHTML = (S.why === 'castle' ? (w === 0 ? '상대 무대의 스피커가 다 꺼졌어요!' : '내 무대의 스피커가 다 꺼졌어요.') : '시간 끝! 무대 기운이 많은 쪽이 이겨요.') +
      '<br>무대 기운 ' + Math.round(S.castles[0].hp / CM() * 100) + '% : ' + Math.round(S.castles[1].hp / CM() * 100) + '% · 퐁 ' + S.score[0] + ' : ' + S.score[1] + ' · ' + TG.fmtTime(S.t) +
      (q.has('dev') ? '<br><small style="color:#aaa">시제품 v' + PS.V + ' · 판 지문 ' + PS.hash(S) + ' · ' + NAMES[me.id] + (S.heroes.length > 2 ? '·' + NAMES[S.heroes[2].id] : '') + ' vs ' + NAMES[S.heroes[1].id] + (S.heroes.length > 2 ? '·' + NAMES[S.heroes[3].id] : '') + '(봇 ' + ['쉬움', '보통', '어려움'][pick.diff] + ')</small>' : ''); // 개발용 글은 ?dev 일 때만
    $('end').style.display = 'flex';
    const v = heroV[0]; if (v && (w === 0 ? v.act.victory || v.act.cheer : null)) (v.act.victory || v.act.cheer).reset().play();
  }

  // ───────── 그리기 맞추기 ─────────
  const camT = new T.Vector3(), tv = new T.Vector3(), tv2 = new T.Vector3();
  function place(el, x, y, z) {
    tv.set(x, y, z).project(cam);
    if (tv.z > 1 || tv.x < -1.2 || tv.x > 1.2) { el.style.display = 'none'; return; }
    el.style.display = ''; el.style.left = ((tv.x + 1) / 2) * R().w + 'px'; el.style.top = ((1 - tv.y) / 2) * R().h + 'px';
  }
  function sync(dt, alpha) {
    const now = performance.now() / 1000;
    // 안개 친구
    const seen = new Set();
    for (const m of S.minions) {
      seen.add(m.eid);
      let v = ents.get(m.eid); if (!v) { v = minionView(m); ents.set(m.eid, v); }
      v.root.position.x += (m.x - v.root.position.x) * Math.min(1, dt * 18); v.root.position.z += (m.z - v.root.position.z) * Math.min(1, dt * 18);
      const bob = Math.abs(Math.sin(now * 7 + v.ph));
      if (m.danceT > 0) { v.body.rotation.y += dt * 14; v.body.position.y = Math.abs(Math.sin(now * 16)) * 0.8; }
      else { v.body.rotation.y = 0; v.body.position.y = bob * 0.25; v.body.scale.set(1 + (m.atk > 0 ? 0.18 : 0), 1 - bob * 0.08 + (m.atk > 0 ? -0.12 : 0), 1); }
      v.flash = Math.max(0, v.flash - dt); v.root.scale.setScalar(v.flash > 0 ? 1.15 : 1);
      if (m.hp < m.M.hp) {
        if (!v.gauge) { v.gauge = document.createElement('div'); v.gauge.className = 'lab'; v.gauge.innerHTML = '<div class="g" style="width:34px;height:5px"><i style="background:' + TEAM[m.team].css + '"></i></div>'; $('hud').appendChild(v.gauge); v.gi = v.gauge.querySelector('i'); }
        v.gi.style.width = Math.max(0, (m.hp / m.M.hp) * 100) + '%'; place(v.gauge, v.root.position.x, m.M.r * 2.4 + 0.4, v.root.position.z);
      }
    }
    for (const [eid, v] of ents) if (!seen.has(eid)) { scene.remove(v.root); if (v.gauge) v.gauge.remove(); ents.delete(eid); }
    // 소리 방울
    if (!sync.shots) sync.shots = new Map();
    const ss = new Set();
    for (const s of S.shots) {
      ss.add(s.eid);
      let m = sync.shots.get(s.eid);
      if (!m) {
        const col = s.strong ? 0xff9a3d : TG.HEROES[s.hero].style.in;
        m = new T.Mesh(new T.SphereGeometry(s.strong ? 0.55 : 0.36, 14, 10), new T.MeshBasicMaterial({ color: col }));
        const halo = new T.Mesh(new T.RingGeometry(0.5, 0.75, 24), new T.MeshBasicMaterial({ color: TG.HEROES[s.hero].style.out, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false }));
        halo.rotation.x = -Math.PI / 2; m.add(halo); if (s.strong) halo.scale.setScalar(1.6);
        scene.add(m); sync.shots.set(s.eid, m);
      }
      m.position.set(s.x, 1.5, s.z); m.children[0].rotation.z += dt * 10;
    }
    for (const [eid, m] of sync.shots) if (!ss.has(eid)) { scene.remove(m); sync.shots.delete(eid); }
    // 캐릭터
    for (let i = 0; i < S.heroes.length; i++) {
      const h = S.heroes[i], v = heroV[i]; if (!v) continue;
      v.root.visible = h.alive;
      v.root.position.x += (h.x - v.root.position.x) * Math.min(1, dt * 20); v.root.position.z += (h.z - v.root.position.z) * Math.min(1, dt * 20);
      if (!h.alive) { v.root.position.set(h.x, 0, h.z); }
      const want = Math.atan2(h.fx, h.fz); v.yaw += TG.angDiff(v.yaw, want) * Math.min(1, dt * 14);
      if (h.danceT > 0) v.spin += dt * 16; else v.spin = 0;
      v.body.rotation.y = v.yaw + v.spin;
      if (v.mixer) {
        const target = h.moving && h.stunT <= 0 ? 1 : 0; v.w += (target - v.w) * Math.min(1, dt * 10);
        if (v.act.run) v.act.run.setEffectiveWeight(v.w); if (v.act.idle) v.act.idle.setEffectiveWeight(1 - v.w);
        if (v.act.run) v.act.run.timeScale = h.id === 'woad' ? 1.05 : 1.0;
        v.mixer.update(dt);
      }
      v.flash = Math.max(0, v.flash - dt);
      const sq = h.shotFlash > 0.12 ? 1.06 : 1; v.body.scale.set(sq, v.flash > 0 ? 0.92 : 1, sq);
      v.ring.material.opacity = h.stunT > 0 ? 0.4 + 0.4 * Math.abs(Math.sin(now * 20)) : 0.85;
      v.gi.style.width = Math.max(0, (h.hp / h.P.hp) * 100) + '%';
      v.label.style.display = h.alive ? '' : 'none';
      if (h.alive) place(v.label, v.root.position.x, (TG.HEROES[h.id].height || 2.8) * 1.2 + 0.6, v.root.position.z);
    }
    // 무대·관객
    for (let t = 0; t < 2; t++) { syncStage(castleV[t], t, dt, now); $('c' + t).firstElementChild.style.width = (S.castles[t].hp / CM()) * 100 + '%'; }
    syncCrowd(now);
    // 연출
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); f.up(k); if (k >= 1) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); fx.splice(i, 1); } }
    // HUD
    const me = S.heroes[0];
    $('time').textContent = TG.fmtTime(PS.TIME - S.t); $('score').textContent = '퐁 ' + S.score[0] + ' : ' + S.score[1];
    const hs = $('hearts').children; for (let i = 0; i < 10; i++) { const f = TG.clamp((me.hp - i * 10) / 10, 0, 1); hs[i].firstChild.style.width = f * 100 + '%'; }
    $('ultFill').style.height = me.ult + '%'; $('bUlt').classList.toggle('ready', me.ult >= PS.ULT.full && me.alive);
    $('mewave').textContent = '다음 웨이브 ' + Math.ceil(S.waveT) + '초';
    const W = $('wait'); if (!me.alive && !S.over) { W.style.display = 'flex'; W.innerHTML = '별이 되어 무대로 돌아가는 중…<br>' + Math.ceil(me.respawnT) + '초 뒤 다시 출발!'; } else W.style.display = 'none';
    bannerT -= dt; if (bannerT <= 0) $('banner').style.opacity = 0;
    // 카메라: 내 캐릭터(쓰러지면 내 성 앞) — 상대 쪽을 조금 더 보여 줌
    const fxp = me.alive ? me.x + 5 : PS.castleX(0) + 8, fzp = me.alive ? me.z * 0.6 : 0;
    camT.x += (TG.clamp(fxp, -32, 32) - camT.x) * Math.min(1, dt * 4); camT.z += (fzp - camT.z) * Math.min(1, dt * 4);
    cam.position.set(camT.x, 30, camT.z + 25); cam.lookAt(camT.x, 0, camT.z - 1.5);
    R().followShadow(camT.x, camT.z);
  }

  // ───────── 돌리기 ─────────
  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!S) { syncCrowd(now / 1000); R().render(dt); return; }
    if (running) {
      acc += dt;
      let n = 0;
      while (acc >= PS.DT && n < 6) {
        const a = AUTO_ME ? PS.bot(S, S.heroes[0], 1) : myInput();
        const ins = [a]; for (let i = 1; i < S.heroes.length; i++) ins.push(PS.bot(S, S.heroes[i], i % 2 ? pick.diff : 1)); // 우리 편 봇은 보통
        if (!AUTO_ME) { const l = rec.length ? rec[rec.length - 1] : null; if (!l || l[1] !== a.mx || l[2] !== a.mz || l[3] !== (a.atk ? 1 : 0) || a.ult) rec.push([S.step, a.mx, a.mz, a.atk ? 1 : 0, a.ult ? 1 : 0]); }
        PS.step(S, ins);
        for (const e of S.ev) onEvent(e); S.ev.length = 0;
        acc -= PS.DT; n++;
        if (!running) break;
      }
    }
    sync(dt); syncZone(dt);
    R().trackFrame(dt); R().render(dt);
  }

  // ───────── 시작 화면 ─────────
  function bindPick(id, key, attr) {
    const row = $(id);
    row.querySelectorAll('.pick').forEach((p) => {
      if (String(p.dataset[attr]) === String(pick[key])) { row.querySelectorAll('.pick').forEach((x) => x.classList.remove('sel')); p.classList.add('sel'); }
      p.addEventListener('click', () => { row.querySelectorAll('.pick').forEach((x) => x.classList.remove('sel')); p.classList.add('sel'); pick[key] = attr === 'd' ? +p.dataset.d : attr === 'm' ? +p.dataset.m : p.dataset.h; });
    });
  }
  function boot() {
    for (let i = 0; i < 10; i++) { const d = document.createElement('div'); d.className = 'ht'; d.appendChild(document.createElement('i')); $('hearts').appendChild(d); }
    bindPick('pickMe', 'me', 'h'); bindPick('pickBot', 'bot', 'h'); bindPick('pickDiff', 'diff', 'd'); bindPick('pickMode', 'mode', 'm');
    $('goBtn').addEventListener('click', start); $('againBtn').addEventListener('click', () => { $('end').style.display = 'none'; $('start').style.display = 'flex'; });
    TG.pickHero('woad', 'none', true); // 오드 모델도 처음에 같이 받음(저장 안 함)
    R().init($('c'));
    scene = R().scene; cam = R().camera; cam.fov = 40; cam.far = 220; cam.updateProjectionMatrix();
    scene.fog.near = 90; scene.fog.far = 260; R().hemi.intensity = 1.55;
    TG.M.load((p) => { $('ldp').textContent = Math.round(p * 100) + '%'; }).then(() => TG.M.ensure('woad')).then(festLoad).then(mdlLoad).then(() => {
      buildGround(); castleV = [buildCastle(0), buildCastle(1)];
      cam.position.set(-28, 30, 25); cam.lookAt(-28, 0, -1.5);
      $('loading').style.display = 'none';
      if (q.get('go') === '1') start();
    }).catch((e) => { $('ldp').textContent = '불러오기 실패: ' + (e && e.message); console.error(e); });
    requestAnimationFrame(frame);
  }
  window.PVP = { PS, start, rec, mu: () => MU, zone: () => ({ zoneX, full: MU && MU.full.slice(), g: MU && MU.bus.map((b) => +b.g.gain.value.toFixed(3)), lp: MU && MU.bus.map((b) => Math.round(b.f.frequency.value)) }), get S() { return S; }, set S(v) { S = v; }, pick, batch: (n, heroes, diff) => { const out = []; for (let s = 1; s <= n; s++) out.push(PS.simulate({ seed: s, heroes, diff })); return out; } };
  boot();
})();
