/* 같이 깨는 보스전 시험판(2026-12-15) — js/brawl.js(공성전 화면)를 복사해 보스전 화면으로 바꾼 것. coop.html 만 읽음. 바꾼 곳은 「보스전」 주석. */
/* 에코 제로 공성전 v3 「음표 쟁탈전 · 스피커 부수기」 — 화면·조작·HUD (2026-12-10)
   v3(대표 「모드·캐릭터 다, 맵 업그레이드, 더 재밌는 요소, 디자인·효과」): 캐릭터 13명 · 맵 3 · 점프대 · 부서지는 상자 · 에너지 캔 · 황금 음표 · 필살기 컷인 · 퐁 알림 · 이번 판 으뜸
   규칙은 js/brawl_sim.js(TG.BRAWL). 여기는 그리기만. 대표 12-10 A안: 브롤스타즈처럼 짧은 실시간 대결(방식만 참고).
   그림: 세포·오드 3D 모델 + 톱니골 소품(상자·스피커·가로등·집) + 바닥 그림.
   전체이용가: 쓰러짐 = 「퐁!」, 피·붉은 연출 없음. */
(function () {
  'use strict';
  const TG = window.TG, T = THREE, BS = TG.BRAWL, R = () => TG.R;
  const q = new URLSearchParams(location.search);
  const TEAM = [{ c: 0x46c8ff, light: 0x9fe6ff, css: '#46c8ff', name: '우리 편' }, { c: 0xff5a6e, light: 0xffb3c0, css: '#ff5a6e', name: '상대' }];
  const HN = (id) => (TG.HEROES[id] ? TG.HEROES[id].name : id);
  const $ = (id) => document.getElementById(id);
  const M = BS.MAP;

  let S = null, scene = null, cam = null, running = false;
  const pick = { rank: '0', me: BS.HERO[q.get('me')] ? q.get('me') : 'sefo', bot: BS.HERO[q.get('bot')] ? q.get('bot') : 'rand', diff: q.has('diff') ? +q.get('diff') : 1, mode: q.get('mode') === '2' ? 2 : 1, game: 'boss', /* 보스전 */ game0: q.has('dev') && q.get('game') === 'spk' ? 'spk' : 'notes', /* 12-10 대표: 스피커 부수기는 뺌(코드만 남김, ?dev&game=spk 로만) */ map: 'bossroom' };
  const AUTO_ME = q.get('auto') === '1';
  const heroV = [];
  const castleV = [null, null]; // (옛 음악 코드 호환)

  // ───────── 소리(아주 짧은 합성음, 파일 0) ─────────
  let AC = null, OUT = null;
  function out() { // 12-14 빌드업: 삑 소리·음악·효과음이 겹쳐도 갑자기 커지지 않게 마지막에 한 번 눌러 줌
    if (!OUT && AC) { try { OUT = AC.createDynamicsCompressor(); OUT.threshold.value = -6; OUT.knee.value = 4; OUT.ratio.value = 12; OUT.attack.value = 0.003; OUT.release.value = 0.12; const og = AC.createGain(); og.gain.value = 0.74; OUT.connect(og); og.connect(AC.destination); /* 5차 검토: 누름 장치가 저절로 키우는 만큼(약 +2.6dB) 되돌림 */ } catch (e) { OUT = null; } }
    return OUT || AC.destination;
  }
  let sndMute = 0; // 보스전: 1 = 옛 삑 끔, 2 = 옛 삑·파동 샘플 둘 다 끔(일반 모드 소리가 대신 남)
  const gsynG = {};
  function gsyn(name, o, vol) { // 일반 모드 합성 소리(js/audio.js TG.A.SYN — heroes4/5 가 더한 것 포함)를 이 화면 소리 길로
    const SY = TG.A && TG.A.SYN; if (!SY || !SY[name] || !AC || TG.Q.mute) return false; if (!smpInit.done) smpInit(); if (!sfxG) return false;
    const k = vol >= 0.6 ? 'me' : 'ally'; if (!gsynG[k]) { gsynG[k] = AC.createGain(); gsynG[k].gain.value = k === 'me' ? 1 : 0.3; gsynG[k].connect(sfxG); }
    const now = performance.now(); gsyn.at = gsyn.at || {}; if (k === 'ally' && now - (gsyn.at[name] || 0) < 120) return true; gsyn.at[name] = now;
    try { SY[name](AC, gsynG[k], AC.currentTime + ((o && o.delay) || 0), o || {}); } catch (e) { return false; } return true;
  }
  function shotSnd(h, e, mine) { // wave.js fire · heroes4.js · heroes5.js 의 평타 소리와 같은 값
    const v = mine ? 1 : 0.3, g = (x) => x * (mine ? 1 : 0.3), st = ST(h.id), j = (TG.fr() - 0.5) * 0.1, lv = e.strong ? 2 : 0, gap = mine ? 0.03 : 0.2, bg = mine ? 0 : 1;
    switch (h.id) {
      case 'moshee': smp('sfx_pick', 2.3, g(0.3), gap, bg); smp('sfx_wave', 2.0, g(0.22), gap, bg); break;
      case 'berri': smp('sfx_pop', 1.5 + j, g(0.4), gap, bg); smp('sfx_wave', 1.2, g(0.4), gap, bg); break;
      case 'gunner': smp('sfx_wave', 0.95, g(0.5), gap, bg); smp('sfx_bonk', 1.6, g(0.25), gap, bg); break;
      case 'sseni': smp('sfx_pick', 1.5 + j, g(0.3), gap, bg); smp('sfx_wave', 1.45, g(0.35), gap, bg); break;
      case 'poy': gsyn('h5click', { level: lv }, v); break;
      case 'loki': smp('sfx_wave', 0.95, g(0.5), gap, bg); smp('sfx_bonk', 1.6, g(0.25), gap, bg); break; // 본 게임 공개판: 허조교와 같은 고함
      case 'annaconda': gsyn('h4slide', { level: lv }, v); break;
      case 'haena': smp('sfx_wave', 1.15, g(0.4), gap, bg); smp('sfx_pick', 1.25 + j, g(0.18), gap, bg); break;
      case 'rogun': gsyn('h4roll', { level: lv, big: !!e.strong }, v); break;
      case 'deta': gsyn('h4toss', { level: lv }, v); break;
      case 'woad': gsyn('wave', { level: lv }, v); smp('sfx_wave', 1 + j * 0.8, g(0.55), gap, bg); gsyn('h4skate', { level: lv }, v); if (e.strong) gsyn('h4echo', {}, v); break;
      default: gsyn('wave', { level: lv }, v); smp('sfx_wave', 1 + j * 0.8, g(0.55 + lv * 0.12), gap, bg); if (h.id === 'sefo') gsyn('shout', { level: lv }, v);
    }
  }
  function beep(f, d, type, v, slide) { if (sndMute) return;
    if (!AC || TG.Q.mute) return;
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out()); o.start(t); o.stop(t + d + 0.02);
  }

  // 12-14 대표 「일반 공격·필살기가 일반 모드보다 덜 느껴진다」 → 본 게임 효과음(녹음 소리)·둔탁한 「퍽」·진동·음악 줄이기를 공성전에도. 그림·소리만(판 규칙 X)
  const SB = {}, smpAt = {}; let sfxG = null;
  function smpInit() {
    if (!AC || smpInit.done || TG.Q.mute || !window.TG_AUDIO || !TG.b64ToBuf) return; smpInit.done = true;
    sfxG = AC.createGain(); sfxG.gain.value = 0.65; const cp = AC.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 6; sfxG.connect(cp); cp.connect(out()); // 4차 검토: 아이 귀 — 0.85 → 0.65. 5차 검토: 주석이 뒤 코드를 삼켜 효과음이 안 이어져 있던 것 고침
    Object.keys(window.TG_AUDIO).forEach((n) => { try { const p = AC.decodeAudioData(TG.b64ToBuf(window.TG_AUDIO[n]), (b) => { SB[n] = b; }, () => {}); if (p && p.catch) p.catch(() => {}); } catch (e) {} });
  }
  function smp(n, rate, gain, gap, bg) { if (sndMute === 2 && n === 'sfx_wave' && !smp.pass) return false; // bg = 남끼리 싸우는 작은 소리: 간격을 따로 셈(내 타격음을 막지 않게) // 녹음 효과음 한 번. 같은 소리는 gap 초 안에 다시 안 냄(여러 명이 한꺼번에 맞아도 시끄럽지 않게)
    if (!AC || TG.Q.mute) return false; if (!smpInit.done) smpInit(); const b = SB[n]; if (!b || !sfxG) return false;
    const t = AC.currentTime, k = bg ? n + '_bg' : n; if (smpAt[k] && t - smpAt[k] < (gap || 0.05)) return true; smpAt[k] = t;
    const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = gain == null ? 1 : gain; s.connect(g); g.connect(sfxG); s.start(t); return true;
  }
  function thud(k) { // 「퍽」: 낮게 떨어지는 쿵 + 둔탁한 잡음 한 점(본 게임 타격감과 같은 생각)
    if (!AC || TG.Q.mute) return; if (!smpInit.done) smpInit(); const dst = sfxG || out(), t = AC.currentTime; if (smpAt._th && t - smpAt._th < 0.05) return; smpAt._th = t;
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.07);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.38 * (k || 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g); g.connect(dst); o.start(t); o.stop(t + 0.14);
  }
  function duck(amt, dur) { if (!MU || !AC) return; const g = MU.master.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.55 * amt, t + 0.05); g.linearRampToValueAtTime(0.55, t + 0.05 + dur); }
  try { if (window.GZHaptics && GZHaptics.init) GZHaptics.init({ key: 'tg_haptics', maxSeg: 150, maxTotal: 420, minGap: 50 }); } catch (e) {} // 본 게임과 같은 진동 설정(켜기/끄기 저장도 같이 씀)
  let vibAt = 0; function vib(name, pat) { try { /* 12-14 대표: 소리가 꺼져도 진동은 울림(본 게임과 같음) */ const now = performance.now(); if (now - vibAt < 60) return; vibAt = now; if (window.GZHaptics && GZHaptics.play) GZHaptics.play(name, pat, 1); else if (navigator.vibrate) navigator.vibrate(pat); } catch (e) {} }
  function ultSay(text, css, hi) { const el = $('ultSay'); if (!el) return; el.classList.toggle('hi', !!hi); el.textContent = text; el.style.setProperty('--uc', css); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); document.body.classList.add('ulting'); clearTimeout(ultSay.t); ultSay.t = setTimeout(() => { el.classList.remove('on'); document.body.classList.remove('ulting'); }, 1300); }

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
    const master = AC.createGain(); master.gain.value = 0.55; master.connect(out());
    const nb = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = TG.fr() * 2 - 1;
    const bus = [0, 1].map((t) => { const g = AC.createGain(), f = AC.createBiquadFilter(), p = AC.createStereoPanner ? AC.createStereoPanner() : null; f.type = 'lowpass'; f.frequency.value = 16000; g.gain.value = 0;
      g.connect(f); if (p) { p.pan.value = 0; f.connect(p); p.connect(master); } else f.connect(master); return { g, f }; });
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
    if (MU.next < AC.currentTime) MU.next = AC.currentTime + 0.05;
    while (MU.next < AC.currentTime + 0.15) { playStep(MU.next, MU.step, 0, SONG[S.heroes[0].id] || (BS.IDS.indexOf(S.heroes[0].id) % 2 ? SONG.woad : SONG.sefo)); MU.next += SIX; MU.step++; }
  }
  function musicMix() {
    if (!MU || !S) return;
    const a = S.boss ? 10 - (S.boss.hp / S.boss.max) * 8 : 5, b = 5; // 보스전: 보스 체력이 줄수록 우리 노래가 커짐
    MU.full[0] = TG.clamp(0.5 + (a - b) * 0.05 + (S.hold[0] === 0 ? 0.4 : 0), 0, 1);
    MU.bus[0].g.gain.setTargetAtTime(running ? 0.85 : 0.25, AC.currentTime, 0.3);
    MU.bus[0].f.frequency.setTargetAtTime(S.hold[0] === 1 ? 1400 : 16000, AC.currentTime, 0.3); // 상대가 버티는 중엔 먹먹
  }

  function toon(color, o) { return R().toon(Object.assign({ color, rim: 0.45, spec: 0.25, gain: 1.05 }, o || {})); }
  function mesh(geo, mat, ol) { const m = new T.Mesh(geo, mat); m.castShadow = true; m.userData.ol = ol === false ? 0 : (ol || 1.12); return m; }
  function outlineAll(root) { const L = []; root.traverse((o) => { if (o.isMesh && o.userData.ol) L.push(o); }); L.forEach((o) => { R().addOutline(o, o.userData.ol); o.userData.ol = 0; }); }
  // 캐릭터: 진짜 3D 모델(같은 캐릭터가 양쪽이어도 따로 풂)
  const poseQ = new T.Quaternion(), poseAx = new T.Vector3(), poseF = new T.Vector3(), poseR = new T.Vector3(), MEGA_POSE = [-1.6, -0.2, 1.3];
  function rotW(b, ax, ang) { if (!b || !ang) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(poseQ); poseAx.copy(ax).applyQuaternion(poseQ.invert()).normalize(); b.quaternion.premultiply(poseQ.setFromAxisAngle(poseAx, ang)); }
  function shotPose(v, id, dt) { // 본 게임 js/player.js shotPose 와 같은 숫자
    const B = v.bones; if (!B) return; if (!(v.recoil >= 0)) return; const r = v.recoil; v.recoil += dt; if (v.recoil > 0.5) v.recoil = -1;
    const yaw = v.body.rotation.y, fwd = poseF.set(Math.sin(yaw), 0, Math.cos(yaw)), right = poseR.set(Math.cos(yaw), 0, -Math.sin(yaw)), H = TG.HEROES[id] || {};
    if (id === 'gunner') { const wind = r < 0.06 ? r / 0.06 : 0, hit = r < 0.06 ? 0 : r < 0.14 ? (r - 0.06) / 0.08 : r < 0.36 ? 1 - (r - 0.14) / 0.22 : 0, k = Math.max(wind, hit);
      rotW(B.Head, right, -0.5 * wind - 0.9 * hit); rotW(B.Spine01, right, 0.3 * hit); rotW(B.Spine02, right, -0.2 * wind - 0.15 * hit); rotW(B.RightArm, right, -2.2 * k); rotW(B.RightForeArm, right, -1.8 * k); rotW(B.RightArm, fwd, 0.6 * k); rotW(B.LeftArm, right, -2.2 * k); rotW(B.LeftArm, fwd, -0.3 * k); }
    else if (id === 'sefo' || H.shotPose === 'mega') { const up = r < 0.07 ? r / 0.07 : r < 0.3 ? 1 : r < 0.45 ? 1 - (r - 0.3) / 0.15 : 0, push = r < 0.07 ? 0 : r < 0.16 ? (r - 0.07) / 0.09 : r < 0.36 ? 1 - (r - 0.16) / 0.2 : 0, MP = MEGA_POSE;
      rotW(B.RightArm, right, MP[0] * up); rotW(B.RightForeArm, right, MP[1] * up + 0.3 * push); rotW(B.RightArm, fwd, MP[2] * up); rotW(B.Head, right, -0.28 * up - 0.12 * push); rotW(B.Spine01, right, 0.22 * push); rotW(B.LeftArm, right, -0.6 * push); }
    else if (id === 'moshee') { const back = r < 0.07 ? r / 0.07 : 0, out = r < 0.07 ? 0 : r < 0.17 ? (TG.easeOutBack ? TG.easeOutBack((r - 0.07) / 0.1) : (r - 0.07) / 0.1) : r < 0.36 ? 1 - (r - 0.17) / 0.19 : 0, off = -0.22 * back + 0.5 * out;
      if (B.Head && v.headP0 && off) { B.Head.parent.updateWorldMatrix(true, false); B.Head.parent.getWorldQuaternion(poseQ); B.Head.parent.getWorldScale(poseAx); const sc = poseAx.x || 1; poseAx.copy(fwd).applyQuaternion(poseQ.invert()).multiplyScalar(off / sc); B.Head.position.add(poseAx); }
      rotW(B.Head, right, -0.3 * back + 0.25 * out); }
  }
  function heroView(h) {
    const v = { root: new T.Group(), body: new T.Group(), model: null, mixer: null, act: {}, w: 0, flash: 0, label: null, yaw: h.team === 0 ? Math.PI / 2 : -Math.PI / 2, spin: 0 };
    v.root.add(v.body); scene.add(v.root);
    const ring = new T.Mesh(new T.RingGeometry(1.16, 1.38, 44), new T.MeshBasicMaterial({ color: TEAM[h.team].c, transparent: true, opacity: 0.85, depthWrite: false }));
    for (const [r0, r1, col, op] of [[0.4, 0.62, HC(h.id), 0.85], [0.62, 0.74, 0xffffff, 0.85], [0.74, 1.04, HC(h.id), 0.8], [1.04, 1.16, 0xffffff, 0.7]]) { const m = new T.Mesh(new T.RingGeometry(r0, r1, 40), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.position.z = -0.004; ring.add(m); }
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
      v.body.add(model); v.model = model; v.mixer = mixer; v.meshes = meshes; v.bones = {}; model.traverse((o) => { if (o.isBone) v.bones[o.name] = o; }); v.headP0 = v.bones.Head ? v.bones.Head.position.clone() : null; v.recoil = -1;
    }).catch((e) => {
      console.warn('모델 못 받음', e && e.message);
      const cap = mesh(new T.CapsuleGeometry(0.6, 1.4, 6, 12), toon(H.color)); cap.position.y = 1.3; v.body.add(cap); outlineAll(v.body);
    });
    v.label = document.createElement('div'); v.label.className = 'lab lt' + h.team;
    const isMe = h.eid === S.heroes[0].eid;
    v.label.innerHTML = '<b class="nt"></b><span>' + HN(h.id) + (isMe ? ' (나)' : h.team === 0 ? ' (우리 편)' : ' (상대)') + '</span><div class="g"><i style="background:' + TEAM[h.team].css + '"></i></div>' + (isMe ? '<div class="am"><i></i><i></i><i></i></div><div class="hid">수풀 속 🌿</div>' : '');
    $('hud').appendChild(v.label); v.gi = v.label.querySelector('.g i'); v.nt = v.label.querySelector('.nt');
    if (isMe) { v.am = v.label.querySelectorAll('.am i'); v.hid = v.label.querySelector('.hid'); v.label.classList.add('me'); }
    return v;
  }

  // ───────── 끝나고 무대 잔치 (12-11 대표: 이긴 팀은 무대 위에서 디제잉, 진 팀은 아래에서 같이 놀기 · 카메라 확대) ─────────
  const FEST = [-1, 1].map((sd) => { const yaw = -sd * Math.PI / 4, cx = sd * 32.5, cz = -3, sn = Math.sin(yaw), cs = Math.cos(yaw), st = { sd, yaw, cx, cz, fx: sn, fz: cs, mesh: null, deck: 0 };
    st.at = (lx, lz, onDeck) => { const x = cx + lx * cs + lz * sn, z = cz - lx * sn + lz * cs; let y = 0;
      if (onDeck && st.mesh) { const rc = new T.Raycaster(new T.Vector3(x, 3.4, z), new T.Vector3(0, -1, 0), 0, 3.4), hit = rc.intersectObject(st.mesh, false)[0]; y = hit ? hit.point.y : st.deck; }
      return [x, y, z]; };
    return st; });
  let party = null; const lampV = [];
  function startParty(win) {
    const st = FEST[win], W = [], L = []; S.heroes.forEach((h, i) => (h.team === win ? W : L).push(i));
    let best = W[0], bs = -1; for (const i of W) { const q = stat[i], sc = q.dmg + q.pops * 40 + q.notes * 15; if (sc > bs) { bs = sc; best = i; } } W.splice(W.indexOf(best), 1); W.unshift(best); // 으뜸이 가운데 부스
    const slot = {}; W.forEach((i, k) => { const p = st.at(k === 0 ? 0 : k === 1 ? -2.9 : 2.9, k === 0 ? 0.7 : 1.5, 1); slot[i] = { p, lx: k === 0 ? 0 : k === 1 ? -2.9 : 2.9, lz: k === 0 ? 0.7 : 1.5, deck: !!st.mesh, yaw: st.yaw + (k === 0 ? 0 : k === 1 ? 0.25 : -0.25), win: 1, dj: k === 0, ph: k * 0.5 }; });
    L.forEach((i, k) => { const p = st.at(L.length === 1 ? 0 : (k - 1) * 3.1, 8.2 + (k % 2) * 1.5, 0); slot[i] = { p, yaw: st.yaw + Math.PI, win: 0, ph: 0.25 + k * 0.33 }; });
    party = { st, win, slot, t: 0, beat: 0, lights: partyLights(st), c0: cam.position.clone(), l0: new T.Vector3(camT.x, 0, camT.z - 0.6) };
    document.body.classList.add('party');
    banner(win === 0 ? '우리 팀 무대! 다 같이 놀자 🎉' : '상대 팀 무대예요. 같이 놀아요! 🎶', win === 0 ? '#ffe066' : '#ffd0d8'); bannerT = 2;
    for (const [eid, v] of noteV) { v.s.visible = false; v.sh.visible = false; }
    { const c = st.at(0, 8.6, 0); for (const l of lampV) if (Math.abs(l.position.x - c[0]) < 7 && Math.abs(l.position.z - c[2]) < 7) l.visible = false; if (arena) arena.traverse((o) => { if (o.userData.decor && Math.abs(o.position.x - c[0]) < 6.5 && Math.abs(o.position.z - c[2]) < 6.5) { o.visible = false; if (o.userData.outline) o.userData.outline.visible = false; } }); } // 진 팀 서는 자리의 꾸밈 소품은 잠깐 치움(새 판에서 맵을 다시 지으니 되돌릴 것 없음)
  }
  // 폭죽: 무대 뒤에서 올라가 하늘에서 둥글게 터짐(번쩍임은 약하게, 깜빡이는 조명은 안 씀)
  function firework(x, z, top, cols) {
    const r = new T.Sprite(new T.SpriteMaterial({ map: shapeTex('glow'), color: cols[0], transparent: true, depthWrite: false })); r.scale.setScalar(0.9); scene.add(r); let done = false;
    fx.push({ m: r, t: 0, dur: 0.55, up: (k) => { r.position.set(x, 2 + (top - 2) * (1 - (1 - k) * (1 - k)), z); r.material.opacity = 1 - k * 0.4; if (k >= 1 && !done) { done = true;
      flash(x, top, z, cols[0], 7, 0.35, 'glow'); const n = 34, tex = shapeTex(TG.fr() < 0.5 ? 'star' : 'sparkle'), sp = 5 + TG.fr() * 2.5;
      for (let i = 0; i < n; i++) { const u = TG.fr() * 2 - 1, a = TG.fr() * 6.283, q = Math.sqrt(1 - u * u), vx = Math.cos(a) * q * sp, vy = u * sp, vz = Math.sin(a) * q * sp, sz = 0.5 + TG.fr() * 0.45;
        const m = new T.Sprite(new T.SpriteMaterial({ map: tex, color: cols[i % cols.length], transparent: true, depthWrite: false })); m.position.set(x, top, z); scene.add(m);
        fx.push({ m, t: 0, dur: 1 + TG.fr() * 0.5, up: (j) => { const d = 1 - (1 - j) * (1 - j); m.position.set(x + vx * d, top + vy * d - 2.2 * j * j, z + vz * d); m.scale.setScalar(sz * (j < 0.15 ? j / 0.15 : 1 - (j - 0.15) * 0.6)); m.material.opacity = j < 0.6 ? 1 : (1 - j) / 0.4; m.material.rotation = j * 2; } }); } } } });
  }
  function partyLights(st) { // 무대 위에서 내려와 천천히 휘젓는 색 조명 6개 + 바닥 색 동그라미
    const g = new T.Group(), cols = [0xff5fa2, 0xffd23f, 0x46c8ff, 0x7dffb0, 0xa46bff, 0xff8a3d], L = [];
    for (let i = 0; i < 6; i++) { const geo = new T.ConeGeometry(1.5, 12, 18, 1, true); geo.translate(0, -6, 0);
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide })); m.position.set((i - 2.5) * 2.1, 8.4, 0.6); m.renderOrder = 3; g.add(m);
      const d = new T.Mesh(new T.CircleGeometry(1.5, 24), new T.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.4, depthWrite: false })); d.rotation.x = -Math.PI / 2; g.add(d); L.push({ m, d, ph: i * 1.05, sp: 0.9 + (i % 3) * 0.25 }); }
    g.position.set(st.cx, 0, st.cz); g.rotation.y = st.yaw; scene.add(g); return { g, L };
  }
  function partyOff() { for (const l of lampV) l.visible = true; if (party && party.lights) { scene.remove(party.lights.g); party.lights.L.forEach((l) => { l.m.geometry.dispose(); l.m.material.dispose(); l.d.geometry.dispose(); l.d.material.dispose(); }); } party = null; document.body.classList.remove('party'); }
  function partyHero(i, h, v, dt, now) {
    const q = party.slot[i]; if (!q) return;
    if (q.win && !q.deck && party.st.mesh) { q.deck = true; q.p = party.st.at(q.lx, q.lz, 1); } // 무대 모델이 늦게 오면 그때 무대 높이로
    const k = Math.min(1, party.t / 0.5), bt = now * Math.PI / BS.BEAT + q.ph * Math.PI;
    v.root.visible = true; v.root.position.set(q.p[0], q.p[1], q.p[2]); v.yaw = q.yaw; v.spin = 0;
    v.body.rotation.y = q.yaw + (q.win ? 0 : Math.sin(bt * 0.5) * 0.35); v.body.position.y = Math.abs(Math.sin(bt)) * (q.win ? (q.dj ? 0.22 : 0.5) : 0.3); v.body.scale.setScalar(k);
    for (const n of ['beam', 'drumG', 'chute', 'shield', 'beatR', 'beatI']) if (v[n]) v[n].visible = false;
    if (v.mixer) { const want = q.win ? (v.act.victory || v.act.cheer) : (v.act.cheer || v.act.victory); if (want && v.pAct !== want) { v.pAct = want; want.setLoop(T.LoopRepeat, Infinity); want.reset().setEffectiveWeight(1).play(); } if (want) { if (v.act.idle) v.act.idle.setEffectiveWeight(0); if (v.act.run) v.act.run.setEffectiveWeight(0); } }
    v.ring.material.color.set(TEAM[h.team].c); v.ring.material.opacity = 0.85; v.ring.scale.setScalar(1);
    if (v.ghost && v.meshes) { v.ghost = false; v.meshes.forEach((o) => { o.material.transparent = false; o.material.opacity = 1; o.material.needsUpdate = true; if (o.userData.outline) o.userData.outline.visible = true; }); }
  }
  function partyCam(dt, now) {
    const P = party, st = P.st; P.t += dt;
    const e = Math.min(1, P.t / 1.7), k = e * e * (3 - 2 * e), small = R().h <= 520, rx = st.fz, rz = -st.fx; // 화면 오른쪽 방향
    const off = small ? 4.2 : 3.4, lx = st.cx + st.fx * 3.6 + rx * off, lz = st.cz + st.fz * 3.6 + rz * off, ly = 2.6;
    const px = st.cx + st.fx * 20 + rx * off, pz = st.cz + st.fz * 20 + rz * off, py = 9.5 + Math.sin(now * 0.8) * 0.25;
    cam.position.set(P.c0.x + (px - P.c0.x) * k, P.c0.y + (py - P.c0.y) * k, P.c0.z + (pz - P.c0.z) * k);
    cam.lookAt(P.l0.x + (lx - P.l0.x) * k, ly * k, P.l0.z + (lz - P.l0.z) * k);
    if (Math.abs(cam.fov - 40) > 0.05) { cam.fov = 40; cam.updateProjectionMatrix(); }
    R().followShadow(st.cx + st.fx * 4 * k + camT.x * (1 - k), st.cz + st.fz * 4 * k + camT.z * (1 - k));
    if (P.lights) { const a = Math.min(1, P.t / 1.2); for (const l of P.lights.L) { const sw = Math.sin(now * l.sp + l.ph) * 0.62, tl = 0.42 + 0.22 * Math.sin(now * l.sp * 0.7 + l.ph * 2);
      l.m.rotation.set(tl, 0, sw); l.m.material.opacity = 0.3 * a; const h = l.m.position.y, dz = Math.tan(tl) * h, dx = -Math.tan(sw) * h / Math.cos(tl); l.d.position.set(l.m.position.x + dx, 0.09, l.m.position.z + dz); l.d.material.opacity = 0.5 * a; l.d.visible = dz > 2.6; } }
    const b = Math.floor(now / BS.BEAT); if (b !== P.beat && P.t > 0.6) { P.beat = b; curCell = 'star'; // 박자마다 색종이·빛기둥
      const tc = TEAM[P.win], a = (b % 2 ? -1 : 1) * 5.2, c = st.at(a, 1.2, 0), d = st.at((TG.fr() - 0.5) * 9, 1 + TG.fr() * 7, 0);
      if (b % 2 === 0) pillar(c[0], c[2], tc.light, 0.9, 9, 0.5); burst(d[0], 5 + TG.fr() * 3, d[2], CONF, 12, 6, 0.2);
      if (b % 2 === 1 || b % 4 === 0) { const sdF = b % 2 ? 1 : -1, f = st.at(sdF * (7.5 + TG.fr() * 5.5), -1 + TG.fr() * 4, 0), c0 = CONF[b % CONF.length]; firework(f[0], f[2], 6 + TG.fr() * 4, [c0, 0xffffff, CONF[(b + 2) % CONF.length]]); beep(520 + (b % 5) * 90, 0.12, 'triangle', 0.03, 1400); }
      { const q = st.at((b % 2 ? 1 : -1) * 5.6, 3.2, 0); burst(q[0], 1.2, q[2], CONF, 16, 9, 0.24); sparks(q[0], 1.4, q[2], CONF, 8, 5, 0.7, b % 2 ? 'star' : 'heart'); } // 무대 앞 양쪽 색종이 대포
      if (b % 4 === 0) { const m = st.at(0, 0.7, 0); ring(m[0], m[2], tc.c, 0.8, 7, 0.6, 0.3, 0.8); } }
  }

  // ───────── 연출 ─────────
  const fx = [];

  // ───────── 그림 받기 ─────────
  const TX = {};
  function texLoad() {
    const L = new T.TextureLoader(); $('ldp').textContent = '톱니골 꾸미는 중…';
    const list = [['cobble', 'img/fest/tg_cobble.webp'], ['checker', 'img/fest/tg_checker.webp'], ['emblem', 'img/fest/tg_emblem.webp'], ['note', 'assets/cards/fx_note.webp'], ['star', 'assets/cards/fx_star.webp']];
    return Promise.all(list.map(([n, u]) => new Promise((ok) => L.load(u, (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; TX[n] = t; ok(); }, undefined, () => ok()))));
  }

  // 여러 모양을 한 덩어리로(그리기 횟수 줄이기)
  function merge(list) {
    const attrs = Object.keys(list[0].attributes), out = new T.BufferGeometry(); let vn = 0, idx = [];
    const total = list.reduce((a, g) => a + g.attributes.position.count, 0);
    for (const k of attrs) { const sz = list[0].attributes[k].itemSize; out.setAttribute(k, new T.BufferAttribute(new Float32Array(total * sz), sz)); }
    for (const g of list) {
      for (const k of attrs) out.attributes[k].array.set(g.attributes[k].array, vn * g.attributes[k].itemSize);
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.array[i] + vn); else for (let i = 0; i < g.attributes.position.count; i++) idx.push(i + vn);
      vn += g.attributes.position.count;
    }
    out.setIndex(idx); out.computeBoundingSphere(); return out;
  }
  const cellC = (c, r) => [c - M.HX + 0.5, r - M.HZ + 0.5];
  const HC = (id) => (TG.HEROES[id] && TG.HEROES[id].color) || 0xffd23f, HCSS = (id) => (TG.HEROES[id] && TG.HEROES[id].colorCss) || '#ffd23f';
  const ST = (id) => (TG.HEROES[id] && TG.HEROES[id].style) || { in: 0xffffff, out: 0xffd23f };
  let bushMat = null, arena = null, crateM = null, mineRing = null, labs = [];
  const padV = [], canV = [], spkV = [];
  // 보스전 졸개 그림: 본 게임 안개 방울·뭉치·메아리 모양(js/looks.js) + 눈. 모양·재질은 한 벌만 만들어 같이 씀
  const mobV = new Map(); let mobKit = null;
  const MOBL = { bubble: { c: 0x9c98b8, y: 0.95, ey: 0.15, ez: 0.6, ex: 0.22, es: 0.15 }, clump: { c: 0x8c88ac, y: 0.12, ey: 0.95, ez: 0.86, ex: 0.3, es: 0.19 }, echo: { c: 0x6f94e4, y: 0.95, ey: 0.15, ez: 0.62, ex: 0.22, es: 0.15 } };
  function mobMake(m) {
    if (!mobKit) { mobKit = { geo: {}, mat: {}, eye: new T.SphereGeometry(1, 10, 8), wm: new T.MeshBasicMaterial({ color: 0xffffff }), km: new T.MeshBasicMaterial({ color: 0x2b2550 }), sh: new T.CircleGeometry(1, 20), shm: new T.MeshBasicMaterial({ color: 0x3a2a55, transparent: true, opacity: 0.22, depthWrite: false }), bub: new T.SphereGeometry(1.15, 16, 12), bubm: new T.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.35, depthWrite: false }) };
      for (const k in MOBL) { mobKit.geo[k] = TG.LOOKS.build('pipe', k); mobKit.mat[k] = toon(MOBL[k].c, { rim: 0.3, spec: k === 'echo' ? 0.35 : 0 }); } }
    const L = MOBL[m.kind], g = new T.Group(), body = new T.Group(), mesh = new T.Mesh(mobKit.geo[m.kind], mobKit.mat[m.kind]); mesh.castShadow = true; body.add(mesh); R().addOutline(mesh, 1.05);
    for (const sx of [-1, 1]) { const w = new T.Mesh(mobKit.eye, mobKit.wm); w.scale.setScalar(L.es); w.position.set(sx * L.ex, L.ey, L.ez); body.add(w); const k = new T.Mesh(mobKit.eye, mobKit.km); k.scale.setScalar(L.es * 0.55); k.position.set(sx * L.ex, L.ey - 0.01, L.ez + L.es * 0.62); body.add(k); }
    let bub = null; if (m.kind === 'echo') { bub = new T.Mesh(mobKit.bub, mobKit.bubm); bub.position.y = 0.1; body.add(bub); }
    const sh = new T.Mesh(mobKit.sh, mobKit.shm); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.05; sh.scale.setScalar(m.r * 0.9); g.add(sh);
    body.position.y = L.y; g.add(body); g.position.set(m.x, 0, m.z); scene.add(g);
    const v = { g, body, bub, L, yaw: 0, ph: (m.eid * 1.7) % 6.28, age: 0, wob: 0, seen: 0 }; mobV.set(m.eid, v); return v;
  }
  // 12-16 대표 「화질도 기본게임처럼」: 본 게임 안개 그리기(js/fogs.js — 3D 모델·표정·깜빡임·접지 그림자)를 그대로 씀. 규칙은 안 씀(F.list·F.boss 에 그림용 값만 넣고 F.draw 만 부름). 안 되면 위의 도형 그림으로
  const FG = { ok: false, u: new Map(), boss: null, m4: new T.Matrix4(), v3: new T.Vector3(), P: { root: { visible: false }, rx: 0, rz: 0, ry: 0 } };
  function fogInit() { try { const F = TG.F; if (!F || !F.init || !TG.M || !TG.M.fog3 || !TG.M.fog3.pipe || !TG.M.fog3.pipe.bubble || !TG.M.tick) return; F.init(scene); F.setLook('pipe'); F.reset(); FG.ok = true; } catch (e) { console.warn('FOG', e && e.message); FG.ok = false; } }
  function fogReset() { FG.u.clear(); FG.boss = null; if (FG.ok) TG.F.reset(); }
  function fogDraw(dt, now) {
    const F = TG.F, list = F.list; list.length = 0; fogDraw.n = (fogDraw.n || 0) + 1;
    for (const m of S.spk) { if (!m.mob || m.hp <= 0) continue; let u = FG.u.get(m.eid);
      if (!u) { u = { id: m.eid, kind: m.kind, x: m.x, z: m.z, y: 0, spawnT: 0, scale: m.kind === 'echo' ? 1.12 : 1, hp: 1, maxHp: 1, sqT: 0, sqD: 0, sqA: 1, flash: 0, ph: (m.eid * 1.7) % 6.28, yaw: 0, state: 'live', dieT: 0, shield: false, walk: 'float' }; FG.u.set(m.eid, u); }
      u.seen = fogDraw.n; u.spawnT += dt; u.x += (m.x - u.x) * Math.min(1, dt * 16); u.z += (m.z - u.z) * Math.min(1, dt * 16); u.hp = m.hp; u.maxHp = m.max; u.shield = !!m.shield;
      u.yaw += TG.angDiff(u.yaw, Math.atan2(m.fx, m.fz)) * Math.min(1, dt * 8); u.flash = Math.max(0, u.flash - dt * 9); u.sqT = Math.max(0, u.sqT - dt);
      u.y = (m.kind === 'clump' ? 0.12 : 0.95) + (m.stunT > 0 ? -0.1 : (m.kind === 'clump' ? 0.06 : 0.16) * Math.abs(Math.sin(now * (m.kind === 'clump' ? 3 : 5) + u.ph))); }
    FG.u.forEach((u, eid) => { if (u.seen !== fogDraw.n) { if (u.state !== 'dying') { u.state = 'dying'; u.dieT = 0; } u.dieT += dt; if (u.dieT > 0.12) { FG.u.delete(eid); return; } } u.px = u.x; u.pz = u.z; u.py = u.y; list.push(u); });
    const b = S.boss, v = spkV.find((q2) => q2.body); let fb = FG.boss;
    if (b && v) { if (!fb) fb = FG.boss = { popped: false, friend: false, sq: 0, sqD: 0, x: b.x, y: 0, z: b.z, floatY: 0, scale: 0.01, sqY: 1, roll: 0, wob: 0, variant: 'def', state: 'fight', t: 9, pat: null, flash: 0, inv: 0, phase: 0 };
      fb.x = v.g.position.x; fb.z = v.g.position.z; fb.px = fb.x; fb.pz = fb.z; fb.py = fb.y = b.stunT > 0 ? -0.35 : 0; fb.scale += ((b.hp > 0 ? 1.12 : 0.01) - fb.scale) * Math.min(1, dt * 8); fb.phase = b.phase; fb.inv = 0; fb.state = b.hp <= 0 ? 'dying' : 'fight';
      fb.flash = Math.max(0, fb.flash - dt * 3); if (v.wob > 0.2) { fb.flash = 0.6; if (fb.sq <= 0) { fb.sq = fb.sqD = 0.3; } } fb.sq = Math.max(0, fb.sq - dt); fb.wob = b.stunT > 0 ? Math.sin(now * 9) * 0.16 : 0; fb.popped = b.hp <= 0 && fb.scale < 0.05; F.boss = fb; F.bossObj.group.visible = !fb.popped; }
    else F.boss = null;
    const me = S.heroes[0]; FG.P.rx = me.x; FG.P.rz = me.z;
    F.draw(dt, now, FG.P, 1);
    if (fb && v) { const o = F.bossObj; o.group.rotation.y = v.yaw; o.group.rotation.x = 0; o.group.updateMatrixWorld(true); // 방울 속 음표 자리도 돌린 몸에 다시 맞춤(11차 검토1)
      let nn = F.notes.length; for (let i = 0; i < 3; i++) { if (o.bubS[i] < 0.05) continue;
        o.shells.getMatrixAt(i, FG.m4); FG.v3.setFromMatrixPosition(FG.m4).applyMatrix4(o.group.matrixWorld); o.cap[i].copy(FG.v3);
        F.noteMesh.getMatrixAt(nn, FG.m4); FG.m4.setPosition(FG.v3); F.noteMesh.setMatrixAt(nn++, FG.m4); }
      F.noteMesh.instanceMatrix.needsUpdate = true; } // 등 뒤 ★ 약점이 있어 몸이 실제 보는 쪽으로 돎(본 게임은 늘 주인공 쪽)
  }
  function mobClear() { mobV.forEach((v) => scene.remove(v.g)); mobV.clear(); fogReset(); }
  function mobDraw(dt, now) {
    if (!S || !S.boss) return; if (FG.ok) { try { fogDraw(dt, now); return; } catch (e) { console.warn('FOG', e && e.message); FG.ok = false; FG.u.clear(); FG.boss = null;
      try { const F = TG.F; F.reset(); [F.bubbleMesh, F.clumpMesh, F.echoMesh, F.tickMesh, F.tickKey, F.noteMesh, F.shadowMesh].forEach((m) => { if (m) { m.count = 0; if (m.userData.outline) m.userData.outline.count = 0; } }); } catch (e2) { /* 그림 없음 */ }
      const bv = spkV.find((q2) => q2.body); if (bv) bv.body.children.forEach((c) => { c.visible = true; if (c.userData.outline) c.userData.outline.visible = true; }); } } mobDraw.n = (mobDraw.n || 0) + 1;
    for (const m of S.spk) { if (!m.mob || m.hp <= 0) continue; const v = mobV.get(m.eid) || mobMake(m); v.seen = mobDraw.n; v.age += dt; v.wob = Math.max(0, v.wob - dt);
      v.g.position.x += (m.x - v.g.position.x) * Math.min(1, dt * 16); v.g.position.z += (m.z - v.g.position.z) * Math.min(1, dt * 16);
      const want = Math.atan2(m.fx, m.fz); v.yaw += TG.angDiff(v.yaw, want) * Math.min(1, dt * 8); v.body.rotation.y = v.yaw;
      const st = m.stunT > 0, grow = Math.min(1, v.age / 0.5), k = grow * (2 - grow); // 뿅 하고 커지며 나옴
      v.body.position.y = v.L.y + (st ? -0.15 : (m.kind === 'clump' ? 0.08 : 0.18) * Math.abs(Math.sin(now * (m.kind === 'clump' ? 3 : 5) + v.ph)));
      v.body.rotation.z = st ? Math.sin(now * 14) * 0.18 : 0; const sq = v.wob * 2.2; v.body.scale.set(k * (1 + sq), k * (1 - sq * 0.6), k * (1 + sq));
      if (v.bub) { v.bub.visible = m.shield; v.bub.material.opacity = 0.28 + 0.1 * Math.sin(now * 6); } }
    mobV.forEach((v, eid) => { if (v.seen !== mobDraw.n) { scene.remove(v.g); mobV.delete(eid); } });
  }
  const plateV = [], warnV = [], downV = []; // 보스전: 발판·바닥 예고·쓰러진 자리
  function warnDrop(w) { scene.remove(w.g); for (const m of w.own) { m.geometry.dispose(); m.material.dispose(); } }

  // ───────── 톱니골 마을(한 번만): 하늘·울타리·집·가로등 ─────────
  function buildWorld() {
    scene.background = R().canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4aa8f0'); gr.addColorStop(0.5, '#8fd0fa'); gr.addColorStop(0.85, '#d6f0ff'); gr.addColorStop(1, '#f2fbff'); /* 12-11 대표: 노을빛 → 파란 낮 하늘(밝은 낮 페스티벌) */ g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    scene.fog.color.set(0xcfeafc); R().renderer.setClearColor(0xcfeafc);
    R().hemi.color.set(0xeaf6ff).multiplyScalar(0.92); R().hemi.groundColor.set(0xd8c4a8).multiplyScalar(0.8); R().sun.color.set(0xfff4dc);
    const TM = TG.M || {};
    const metal = toon(0xe0ad48, { spec: 0.7, gain: 1.08 }), fence = new T.Group();
    const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), m = mesh(new T.CylinderGeometry(0.07, 0.07, l, 6), metal, false); m.rotation.z = Math.PI / 2; m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.position.set((x0 + x1) / 2, 0.6, (z0 + z1) / 2); fence.add(m); };
    const e = 0.6; rail(-M.HX - e, -M.HZ - e, M.HX + e, -M.HZ - e); rail(-M.HX - e, M.HZ + e, M.HX + e, M.HZ + e);
    const rz = (x) => { const m = mesh(new T.CylinderGeometry(0.07, 0.07, 2 * M.HZ + 2 * e, 6), metal, false); m.rotation.x = Math.PI / 2; m.position.set(x, 0.6, 0); fence.add(m); }; rz(-M.HX - e); rz(M.HX + e);
    for (let x = -M.HX; x <= M.HX; x += 4) for (const z of [-M.HZ - e, M.HZ + e]) { const p = mesh(new T.CylinderGeometry(0.09, 0.09, 0.8, 6), metal, false); p.position.set(x, 0.4, z); fence.add(p); }
    scene.add(fence);
    const put3 = (P, x, z, yaw, k) => { if (!P || !P.geo) return null; const m = new T.Mesh(P.geo, P.mat); m.position.set(x, 0, z); m.rotation.y = yaw || 0; if (k) m.scale.setScalar(k); m.castShadow = true; scene.add(m); return m; };
    const i3 = (x, z) => (x > 0) !== (z > 0);
    for (let i = 0, x = -44; x <= 44; x += 11, i++) put3(i % 2 ? TM.shop : TM.house, x + (i % 3) * 0.7, -M.HZ - 7.5 - (i % 2), (i % 2 ? -0.2 : 0.2), 0.62);
    // 12-11 대표: 양쪽 진영 뒤에 우리가 만든 무대 + 스피커(3D 모델, 옛 공성전 것). 정면 말고 45도 틀어서 반쯤 보이게. 늦게 받아져도 판은 그대로 시작
    if (T.GLTFLoader) { const GL = new T.GLTFLoader(), festPut = (file, size, byW, x, z, yaw, red, done) => GL.load('models/fest/' + file + '.glb', (g) => {
        g.scene.updateMatrixWorld(true); let ms = null; g.scene.traverse((o) => { if (o.isMesh && !ms) ms = o; }); if (!ms) return;
        const geo = ms.geometry.clone(); geo.applyMatrix4(ms.matrixWorld); geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
        const k = size / (byW ? b.max.x - b.min.x : b.max.y - b.min.y); geo.scale(k, k, k); geo.computeVertexNormals();
        let map = ms.material.map || null;
        if (map && red && map.image) { try { // 상대 무대: 보라 → 빨강(편 색). 파란 기가 더 센 점만 빨강 쪽으로 바꿈(주황·노랑 장식은 그대로)
          const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
          for (let i = 0; i < a.length; i += 4) { const r = a[i], b = a[i + 2]; if (b > r * 1.08 && b > a[i + 1]) { a[i] = Math.min(255, b * 1.05); a[i + 1] = a[i + 1] * 0.8; a[i + 2] = r * 0.55; } } g.putImageData(d, 0, 0);
          const t = new T.CanvasTexture(c); t.flipY = map.flipY; t.wrapS = map.wrapS; t.wrapT = map.wrapT; map = t; } catch (e) {} }
        if (map) { map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; }
        const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map, color: 0xffffff, emissive: 0x2a2030, emissiveIntensity: 0.35 })); m.position.set(x, 0, z); m.rotation.y = yaw; m.castShadow = true; scene.add(m); if (done) done(m);
      }, undefined, () => {});
      for (const sd of [-1, 1]) { const yaw = -sd * Math.PI / 4, cx = sd * 32.5, cz = -3, ax = 0.7071 * 8.6;
        festPut(sd < 0 ? '01_stage_blue' : '02_stage_purple', 12.5, true, cx, cz, yaw, sd > 0, (m) => { const st = FEST[sd < 0 ? 0 : 1]; st.mesh = m; m.updateMatrixWorld(true); st.deck = st.at(0, 0.6, 1)[1]; const bp = st.at(0, 2.3, 1); festPut('04_booth', 3.4, true, bp[0], bp[2], yaw, false, (b) => { b.position.y = bp[1]; }); });
        festPut('03_speaker', 5.6, false, cx - sd * ax, cz - ax, yaw); festPut('03_speaker', 5.6, false, cx + sd * ax, cz + ax, yaw); }
    } else for (const x of [-30, 30]) for (const z of [-6, 6]) put3(i3(x, z) ? TM.house : TM.shop, x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0.55);
    if (TM.lamp) { for (let x = -M.HX; x <= M.HX; x += 11) put3(TM.lamp, x, -M.HZ - 1.6, 0, 0.55); for (const x of [-M.HX - 1.6, M.HX + 1.6]) for (const z of [-8, 0, 8]) { const l = put3(TM.lamp, x, z, 0, 0.55); if (l) lampV.push(l); } }
    if (TM.speaker) for (const x of [-M.HX - 3, M.HX + 3]) for (const z of [-M.HZ - 2, M.HZ - 1]) put3(TM.speaker, x, z, x < 0 ? 0.6 : -0.6, 0.9);
    if (TM.crate) for (const [x, z] of [[-26, 12], [27, -11], [-27, -10], [26, 13]]) put3(TM.crate, x, z, 0.5, 0.8);
  }

  // 나무 상자(부서지면 다시 한 덩어리로 묶음)
  let crateBase = null;
  // 맵마다 색 한 벌(본 게임 층 바닥처럼: 연한 큰 타일 + 줄 색 하나). 소품도 같은 색을 따름
  const THEME = {
    plaza: { f1: '#ecdcb6', f2: '#dfca9c', line: '#e8553f', stripe: 0xe5352b, cap: 0xff8a5b, bush: [0x58c874, 0x45b663, 0x72d88a] },
    maze: { f1: '#c6e2bb', f2: '#b0d4a6', line: '#3fae6a', stripe: 0x3fae6a, cap: 0x7fd3a0, bush: [0x4fc47a, 0x3db06a, 0x69d48e] },
    depot: { f1: '#c6d6f2', f2: '#afc4ea', line: '#3d7bff', stripe: 0x3d7bff, cap: 0x8fb4ff, bush: [0x58c874, 0x45b663, 0x72d88a] },
  };
  const TH = () => THEME[S.mapId] || THEME.plaza;
  function buildCrates() { // 부서지는 벽 = 줄무늬 매트 더미(본 게임 체조 매트 느낌)
    if (crateM) { arena.remove(crateM); if (crateM.userData.outline) arena.remove(crateM.userData.outline); crateM.geometry.dispose(); if (crateM.userData.stripe) crateM.userData.stripe.geometry.dispose(); crateM = null; }
    const G = S.grid, A = [], B = [];
    for (let r = 0; r < M.H; r++) for (let c = 0; c < M.W; c++) if (G[r * M.W + c] === 1) { const [x, z] = cellC(c, r), o = ((c * 5 + r * 3) % 3 - 1) * 0.03;
      for (let k = 0; k < 3; k++) { const g = new T.BoxGeometry(0.94, 0.32, 0.94); g.translate(x + (k === 1 ? o : 0), 0.16 + k * 0.38, z + (k === 2 ? o : 0)); A.push(g); }
      for (let k = 0; k < 3; k++) { const g = new T.BoxGeometry(0.975, 0.12, 0.975); g.translate(x + (k === 1 ? o : 0), 0.16 + k * 0.38, z + (k === 2 ? o : 0)); B.push(g); }
      for (const d of [-0.24, 0.24]) { const g = new T.BoxGeometry(0.95, 0.03, 0.16); g.translate(x, 1.085, z + d + o); B.push(g); } }
    if (!A.length) return;
    crateM = new T.Mesh(merge(A), toon(0xf6efe2)); A.forEach((g) => g.dispose());
    crateM.castShadow = true; crateM.receiveShadow = true; arena.add(crateM); R().addOutline(crateM, 1.03);
    const st = new T.Mesh(merge(B), toon(TH().stripe)); B.forEach((g) => g.dispose()); crateM.add(st); crateM.userData.stripe = st;
  }

  // ───────── 경기장(판마다): 바닥·상자·황동 블록·꽃덤불·점프대·에너지 캔·스피커 ─────────
  function buildArena() {
    if (arena) { scene.remove(arena); arena.traverse((o) => { if (o.userData.own && o.geometry) o.geometry.dispose(); if (o.userData.ownTex) { o.material.map.dispose(); o.material.dispose(); } }); if (crateM) { crateM.geometry.dispose(); const st = crateM.userData.stripe; if (st) st.geometry.dispose(); } }
    labs.forEach((l) => l.remove()); labs = []; downV.forEach((m) => { if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }); downV.length = 0; padV.length = 0; canV.length = 0; spkV.length = 0; mobClear(); crateM = null; mineRing = null;
    arena = new T.Group(); scene.add(arena);
    const G = S.grid, TM = TG.M || {}, own = (m) => { m.userData.own = true; return m; }, spkMode = S.mode !== 'notes';
    const flat = (geo, color, op, y) => { const m = own(new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }))); m.rotation.x = -Math.PI / 2; m.position.y = y || 0.04; return m; };
    // 바닥: 120 × 80 (경기장 44 × 26 이 가운데)
    const GW = 120, GH = 80, PX = 2048 / GW;
    const tex = R().canvasTex(2048, Math.round(GH * PX), (g, w, h) => {
      const X = (x) => (x + GW / 2) * PX, Z = (z) => (z + GH / 2) * PX;
      g.fillStyle = '#c98a62'; g.fillRect(0, 0, w, h);
      const ci = TX.cobble && TX.cobble.image; if (ci) { for (let x = 0; x < w; x += 140) for (let y = 0; y < h; y += 140) g.drawImage(ci, x, y, 140, 140); g.fillStyle = 'rgba(240,230,216,0.74)'; g.fillRect(0, 0, w, h); }
      const ax0 = X(-M.HX), ax1 = X(M.HX), az0 = Z(-M.HZ), az1 = Z(M.HZ);
      const th = TH(), ts = 4 * PX; // 큰 타일(4칸) 두 톤 + 옅은 줄눈
      g.save(); g.beginPath(); g.rect(ax0, az0, ax1 - ax0, az1 - az0); g.clip(); g.fillStyle = th.f1; g.fillRect(ax0, az0, ax1 - ax0, az1 - az0);
      g.fillStyle = th.f2; for (let i = 0, x = ax0; x < ax1; x += ts, i++) for (let j = 0, y = az0 - ts / 4; y < az1; y += ts, j++) if ((i + j) % 2) g.fillRect(x, y, ts, ts);
      g.strokeStyle = 'rgba(120,100,90,0.16)'; g.lineWidth = 2; for (let x = ax0; x < ax1; x += ts) { g.beginPath(); g.moveTo(x, az0); g.lineTo(x, az1); g.stroke(); } for (let y = az0 - ts / 4; y < az1; y += ts) { g.beginPath(); g.moveTo(ax0, y); g.lineTo(ax1, y); g.stroke(); }
      g.strokeStyle = th.line; g.globalAlpha = 0.75; g.lineWidth = 6; g.beginPath(); g.arc(X(0), Z(0), 5.2 * PX, 0, 6.29); g.stroke(); g.beginPath(); g.moveTo(X(0), az0); g.lineTo(X(0), az1); g.stroke(); g.strokeRect(ax0 + 1.2 * PX, az0 + 1.2 * PX, ax1 - ax0 - 2.4 * PX, az1 - az0 - 2.4 * PX); g.globalAlpha = 1; g.restore();
      g.fillStyle = 'rgba(70,200,255,0.16)'; g.fillRect(ax0, az0, 6 * PX, az1 - az0); g.fillStyle = 'rgba(255,90,110,0.15)'; g.fillRect(ax1 - 6 * PX, az0, 6 * PX, az1 - az0);
      g.fillStyle = 'rgba(120,190,140,0.4)';
      for (let r = 0; r < M.H; r++) for (let c = 0; c < M.W; c++) if (G[r * M.W + c] === 2) { const [x, z] = cellC(c, r); g.fillRect(X(x - 0.55), Z(z - 0.55), 1.1 * PX, 1.1 * PX); }
      if (!spkMode) { const ei = TX.emblem && TX.emblem.image; if (ei) { const es = 7 * PX; g.globalAlpha = 0.5; g.drawImage(ei, X(0) - es / 2, Z(0) - es / 2, es, es); g.globalAlpha = 1; } }
      // 점프대: 날아갈 길(점선) + 내릴 자리
      for (const p of S.pads) {
        g.setLineDash([8, 9]); g.lineWidth = 4; g.strokeStyle = 'rgba(40,190,200,0.75)'; g.beginPath(); g.moveTo(X(p.x), Z(p.z)); g.lineTo(X(p.tx), Z(p.tz)); g.stroke(); g.setLineDash([]);
        g.lineWidth = 4; g.strokeStyle = 'rgba(40,190,200,0.9)'; g.beginPath(); g.arc(X(p.tx), Z(p.tz), 0.6 * PX, 0, 6.29); g.stroke(); g.fillStyle = 'rgba(40,190,200,0.25)'; g.fill();
      }
      for (const c of S.cans) { g.fillStyle = 'rgba(125,255,176,0.35)'; g.beginPath(); g.arc(X(c.x), Z(c.z), 0.9 * PX, 0, 6.29); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(30,120,70,0.8)'; g.stroke(); }
      const bw = 0.55 * PX; g.lineWidth = bw; g.strokeStyle = '#d9a034'; g.strokeRect(ax0 - bw / 2, az0 - bw / 2, ax1 - ax0 + bw, az1 - az0 + bw);
      g.lineWidth = 2; g.strokeStyle = '#6e4614'; g.strokeRect(ax0 - bw, az0 - bw, ax1 - ax0 + 2 * bw, az1 - az0 + 2 * bw); g.strokeRect(ax0, az0, ax1 - ax0, az1 - az0);
      g.fillStyle = '#fff1b8'; for (let x = ax0; x < ax1; x += 2 * PX) { g.beginPath(); g.arc(x, az0 - bw / 2, 3, 0, 6.29); g.fill(); g.beginPath(); g.arc(x, az1 + bw / 2, 3, 0, 6.29); g.fill(); }
    });
    const ground = own(new T.Mesh(new T.PlaneGeometry(GW, GH), new T.MeshLambertMaterial({ map: tex }))); ground.userData.ownTex = true;
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; arena.add(ground);
    buildCrates();
    // 황동 블록(안 부서짐)
    const brass = [], caps = []; for (let r = 0; r < M.H; r++) for (let c = 0; c < M.W; c++) if (G[r * M.W + c] === 3) { const [x, z] = cellC(c, r), g = new T.BoxGeometry(0.96, 1.5, 0.96); g.translate(x, 0.75, z); brass.push(g); const cap = new T.BoxGeometry(1.06, 0.18, 1.06); cap.translate(x, 1.5, z); caps.push(cap); const ft = new T.BoxGeometry(1.04, 0.14, 1.04); ft.translate(x, 0.07, z); caps.push(ft); }
    if (brass.length) { const m = own(new T.Mesh(merge(brass), toon(0xfbf7ef, { gain: 1.05 }))); brass.forEach((g) => g.dispose()); m.castShadow = true; arena.add(m); R().addOutline(m, 1.03); const cm = own(new T.Mesh(merge(caps), toon(TH().cap))); caps.forEach((g) => g.dispose()); arena.add(cm); }
    // 꽃덤불
    const blobs = [], col = new T.Color(), ico = new T.IcosahedronGeometry(1, 1);
    const addBlob = (x, y, z, s, hex) => { const g = ico.clone(); g.scale(s, s * 0.85, s); g.translate(x, y, z); col.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); blobs.push(g); };
    const GREENS = TH().bush, FLOW = [0xff7fb6, 0xffffff, 0xffd23f, 0xff9ac8];
    for (let r = 0; r < M.H; r++) for (let c = 0; c < M.W; c++) if (G[r * M.W + c] === 2) {
      const [x, z] = cellC(c, r), h = (c * 7 + r * 13) % 5;
      addBlob(x - 0.2 + (h % 2) * 0.3, 0.55, z - 0.15, 0.62, GREENS[h % 3]); addBlob(x + 0.22, 0.75, z + 0.2 - (h % 3) * 0.1, 0.55, GREENS[(h + 1) % 3]);
      addBlob(x, 0.32, z, 0.7, 0x2f9a55); addBlob(x + (h - 2) * 0.12, 1.25, z + 0.1, 0.15, FLOW[h % 4]); if (h % 2) addBlob(x - 0.35, 0.95, z + 0.3, 0.11, FLOW[(h + 2) % 4]);
    }
    if (!bushMat) { bushMat = R().toon({ color: 0xffffff, rim: 0.45, spec: 0.2, gain: 1.05 }); bushMat.vertexColors = true; bushMat.transparent = true; }
    if (blobs.length) { const bush = own(new T.Mesh(merge(blobs), bushMat)); blobs.forEach((g) => g.dispose()); bush.castShadow = true; arena.add(bush); bush.renderOrder = 2; }
    // 톱니 점프대
    const teal = toon(0x2fc4c9, { spec: 0.6 }), gold = toon(0xffd23f, { spec: 0.7 });
    for (const p of S.pads) {
      const L = [new T.CylinderGeometry(0.62, 0.62, 0.16, 16)]; for (let i = 0; i < 8; i++) { const t = new T.BoxGeometry(0.26, 0.16, 0.22); t.translate(0.7, 0, 0); t.rotateY((i / 8) * 6.283); L.push(t); }
      const gear = own(new T.Mesh(merge(L), teal)); L.forEach((g) => g.dispose()); gear.position.set(p.x, 0.1, p.z); arena.add(gear); R().addOutline(gear, 1.06);
      const hub = own(new T.Mesh(new T.ConeGeometry(0.28, 0.4, 4), gold)); hub.position.set(p.x, 0.36, p.z); arena.add(hub);
      const glow = flat(new T.RingGeometry(0.8, 1.0, 32), 0x2fc4c9, 0.7); glow.position.set(p.x, 0.05, p.z); arena.add(glow);
      padV.push({ gear, hub, glow, p });
    }
    // 에너지 캔
    for (const c of S.cans) {
      const g = new T.Group(), body = own(new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.75, 14), toon(0x39d98a, { spec: 0.6 }))), band = own(new T.Mesh(new T.CylinderGeometry(0.31, 0.31, 0.22, 14), new T.MeshBasicMaterial({ color: 0xffe066 }))), top = own(new T.Mesh(new T.CylinderGeometry(0.24, 0.3, 0.1, 14), toon(0xdfe6ee, { spec: 0.9 })));
      top.position.y = 0.42; g.add(body); g.add(band); g.add(top); g.position.set(c.x, 1.1, c.z); g.rotation.z = 0.25; arena.add(g); R().addOutline(body, 1.1);
      canV.push({ g, c });
    }
    // 꾸밈 소품(경기장 밖 — 부딪히지 않음, 자리 고정): 맵마다 한 벌. 광장 = 체조 공·고깔·깃발·시상대 / 미로 = 화분·시계판·버섯 / 창고 = 통·상자 더미·고깔
    { const th = TH(), W = 0xfbf7ef, put = (m, x, y, z, ol) => { m.position.set(x, y, z); m.castShadow = true; m.userData.decor = true; arena.add(m); if (ol !== false) R().addOutline(m, 1.04); return m; };
      const cyl = (r0, r1, h, c, n) => own(new T.Mesh(new T.CylinderGeometry(r0, r1, h, n || 16), toon(c))), box = (w, h, d, c) => own(new T.Mesh(new T.BoxGeometry(w, h, d), toon(c))), sph = (r, c) => own(new T.Mesh(new T.SphereGeometry(r, 16, 12), toon(c)));
      const K = {
        ball: (x, z, r, c) => { put(sph(r, W), x, r, z); put(cyl(r * 0.97, r * 0.97, r * 0.5, c || th.stripe, 20), x, r, z, false); put(sph(r * 0.3, c || th.stripe), x, r * 1.78, z, false); },
        cone: (x, z) => { put(box(0.7, 0.1, 0.7, W), x, 0.05, z); put(own(new T.Mesh(new T.ConeGeometry(0.3, 0.85, 14), toon(0xff8a3d))), x, 0.52, z); put(cyl(0.2, 0.24, 0.16, W), x, 0.5, z, false); },
        flag: (x, z, c) => { put(cyl(0.07, 0.07, 3.4, W, 8), x, 1.7, z); const f = own(new T.Mesh(new T.ConeGeometry(0.5, 1.0, 3), toon(c || th.stripe))); f.scale.set(1, 1, 0.15); f.rotation.z = -Math.PI / 2; put(f, x + 0.55, 3.0, z, false); put(sph(0.14, 0xffd23f), x, 3.45, z, false); },
        podium: (x, z) => { put(box(1.1, 1.0, 1.1, W), x, 0.5, z); put(box(1.1, 0.65, 1.1, W), x - 1.1, 0.325, z); put(box(1.1, 0.4, 1.1, W), x + 1.1, 0.2, z); put(box(1.14, 0.1, 1.14, th.stripe), x, 1.0, z, false); put(box(1.14, 0.1, 1.14, th.cap), x - 1.1, 0.65, z, false); put(box(1.14, 0.1, 1.14, 0xffd23f), x + 1.1, 0.4, z, false); },
        pot: (x, z, c) => { put(cyl(0.48, 0.34, 0.6, c || th.cap), x, 0.3, z); put(sph(0.55, 0x45b663), x, 0.95, z); put(sph(0.16, 0xff7fb6), x + 0.3, 1.3, z + 0.2, false); put(sph(0.14, 0xffd23f), x - 0.28, 1.25, z + 0.25, false); put(sph(0.13, 0xffffff), x, 1.45, z, false); },
        dial: (x, z, r) => { const d = put(cyl(r, r, 0.6, W, 28), x, 0.3, z); put(cyl(r * 1.04, r * 1.04, 0.22, th.stripe, 28), x, 0.3, z, false); const h1 = box(0.1, 0.06, r * 0.7, 0x1b1424); put(h1, x, 0.63, z - r * 0.3, false); const h2 = box(r * 0.5, 0.06, 0.1, th.stripe); put(h2, x + r * 0.22, 0.63, z, false); put(cyl(0.12, 0.12, 0.1, 0xffd23f), x, 0.66, z, false); },
        shroom: (x, z, c) => { put(cyl(0.2, 0.26, 0.7, W), x, 0.35, z); const cap = own(new T.Mesh(new T.SphereGeometry(0.6, 16, 10, 0, 6.3, 0, 1.6), toon(c || 0xff7fb6))); put(cap, x, 0.62, z); put(sph(0.1, 0xffffff), x + 0.25, 1.02, z + 0.2, false); put(sph(0.09, 0xffffff), x - 0.2, 1.08, z + 0.1, false); },
        barrel: (x, z, c) => { put(cyl(0.55, 0.55, 1.2, c || th.cap), x, 0.6, z); put(cyl(0.57, 0.57, 0.12, W), x, 0.95, z, false); put(cyl(0.57, 0.57, 0.12, W), x, 0.25, z, false); },
        boxes: (x, z) => { put(box(1.3, 0.9, 1.1, 0xe9d9bd), x, 0.45, z); put(box(1.0, 0.8, 1.0, 0xf3e6cf), x + 0.1, 1.3, z); put(box(1.0, 0.8, 0.9, 0xe9d9bd), x + 1.25, 0.4, z + 0.1); put(box(1.32, 0.14, 0.3, th.stripe), x, 0.5, z + 0.42, false); put(box(1.02, 0.14, 0.3, th.stripe), x + 0.1, 1.35, z + 0.37, false); },
      };
      const SET = {
        plaza: [['ball', -19, -15.4, 0.9], ['cone', -16.6, -15], ['flag', -13, -15.6, 0x46c8ff], ['podium', -6.5, -15.8], ['flag', 0, -15.6, 0xffd23f], ['ball', 6.5, -15.6, 0.7, 0x46c8ff], ['cone', 8.4, -15], ['flag', 13, -15.6, 0xff5a6e], ['ball', 19, -15.4, 0.9], ['ball', -24.6, -8, 0.8, 0x46c8ff], ['cone', -24.4, -3], ['cone', -24.4, 3], ['ball', -24.6, 8, 0.7], ['ball', 24.6, -8, 0.8], ['cone', 24.4, -3], ['cone', 24.4, 3], ['ball', 24.6, 8, 0.7, 0xff5a6e], ['cone', -14, 15], ['cone', 14, 15]],
        maze: [['pot', -19, -15.4], ['shroom', -16.5, -15, 0xff7fb6], ['dial', -11, -15.8, 1.3], ['pot', -6, -15.4, 0xffc2dd], ['shroom', -2, -15.2, 0xffd23f], ['shroom', 2.2, -15.4, 0xff7fb6], ['pot', 6, -15.4], ['dial', 11, -15.8, 1.3], ['shroom', 16.5, -15, 0xa46bff], ['pot', 19, -15.4, 0xffc2dd], ['pot', -24.5, -8], ['shroom', -24.4, -3, 0xffd23f], ['dial', -25, 3, 1.0], ['pot', -24.5, 9], ['pot', 24.5, -8], ['shroom', 24.4, -3, 0xff7fb6], ['dial', 25, 3, 1.0], ['pot', 24.5, 9], ['shroom', -14, 15, 0xff7fb6], ['shroom', 14, 15, 0xffd23f]],
        depot: [['boxes', -19.5, -15.6], ['barrel', -15.5, -15.3], ['barrel', -14.2, -15.9, 0xffd23f], ['cone', -11, -15], ['boxes', -6, -15.7], ['barrel', 0, -15.6, 0xff8a5b], ['boxes', 5, -15.7], ['cone', 10, -15], ['barrel', 14.2, -15.5], ['barrel', 15.6, -15.9, 0xffd23f], ['boxes', 18.5, -15.6], ['barrel', -24.6, -8], ['boxes', -25.4, -2], ['cone', -24.4, 4], ['barrel', -24.6, 9, 0xffd23f], ['barrel', 24.6, -8], ['boxes', 24.4, -2], ['cone', 24.4, 4], ['barrel', 24.6, 9, 0xff8a5b], ['cone', -14, 15], ['cone', 14, 15]],
      };
      for (const d of SET[S.mapId] || SET.plaza) K[d[0]](d[1], d[2], d[3], d[4]);
    }
    // 가운데 노래 상자(음표 쟁탈전) / 양쪽 큰 스피커(스피커 부수기)
    if (!spkMode) {
      if (TM.speaker) { const sp = new T.Mesh(TM.speaker.geo, TM.speaker.mat); sp.scale.setScalar(0.75); arena.add(sp); R().addOutline(sp, 1.04); }
      mineRing = flat(new T.RingGeometry(1.5, 1.85, 48), 0xffd23f, 0.6); arena.add(mineRing);
    } else for (const sp of S.spk) {
      const g = new T.Group(); g.position.set(sp.x, 0, sp.z); arena.add(g);
      if (sp.boss) { // 보스전: 「큰 침묵 안개」 — 뭉게뭉게 보라 구름 몸 + 큰 눈 + 등 뒤 ★ 약점 + 방패 방울
        const body = new T.Group(); g.add(body); const bm = toon(0x8a7bb8, { gain: 1.05 }), dm = toon(0x6b5a9a), wm = new T.MeshBasicMaterial({ color: 0xffffff }), km = new T.MeshBasicMaterial({ color: 0x2b2550 });
        const sp1 = (r, x, y, z, m) => { const q = own(new T.Mesh(new T.SphereGeometry(r, 20, 14), m)); q.position.set(x, y, z); q.castShadow = true; body.add(q); return q; };
        R().addOutline(sp1(2.1, 0, 2.2, 0, bm), 1.03); for (const [r, x, y, z] of [[1.2, -1.5, 1.5, 0.3], [1.2, 1.5, 1.5, 0.3], [1.0, -0.9, 3.6, -0.2], [1.0, 0.9, 3.6, -0.2], [1.1, 0, 1.3, -1.5], [0.9, 0, 3.9, 0.5]]) sp1(r, x, y, z, dm);
        for (const sx of [-0.75, 0.75]) { sp1(0.55, sx, 2.7, 1.75, wm); sp1(0.28, sx, 2.62, 2.2, km); }
        const mouth = own(new T.Mesh(new T.TorusGeometry(0.42, 0.12, 8, 16, Math.PI), km)); mouth.position.set(0, 1.75, 2.0); mouth.rotation.z = Math.PI; body.add(mouth);
        const starG = (r0, r1) => { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 + Math.PI / 2, r = i % 2 ? r1 : r0; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); return new T.ShapeGeometry(sh); };
        const weak = new T.Group(); { const w0 = own(new T.Mesh(starG(1.5, 0.68), new T.MeshBasicMaterial({ color: 0x7a3b00, side: T.DoubleSide }))), w1 = own(new T.Mesh(starG(1.22, 0.55), new T.MeshBasicMaterial({ color: 0xffc400, side: T.DoubleSide }))); w1.position.z = -0.03; weak.add(w0); weak.add(w1); } weak.position.set(0, 2.6, -2.75); body.add(weak);
        { const fl = own(new T.Mesh(starG(1.3, 0.58), new T.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide }))); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.07, -3.9); weak.userData.floor = fl; body.add(fl); }
        const weak2 = own(new T.Mesh(new T.RingGeometry(1.15, 1.4, 28), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, transparent: true, opacity: 0.9 }))); weak2.position.set(0, 2.6, -2.8); weak2.scale.setScalar(1.25); body.add(weak2);
        const shield = own(new T.Mesh(new T.SphereGeometry(3.3, 28, 18), new T.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: 0.32, depthWrite: false }))); shield.position.y = 2.3; shield.visible = false; g.add(shield);
        const base = flat(new T.RingGeometry(2.4, 2.8, 44), 0xff5a6e, 0.7); g.add(base);
        const lab = document.createElement('div'); lab.className = 'lab spk'; lab.innerHTML = '<span>큰 침묵 안개</span><div class="g" style="width:120px"><i style="background:#b48cff"></i></div>'; $('hud').appendChild(lab); labs.push(lab);
        if (FG.ok) body.children.forEach((c) => { if (c !== weak && c !== weak2 && c !== weak.userData.floor) { c.visible = false; if (c.userData.outline) c.userData.outline.visible = false; } });
        spkV.push({ g, base, lab, gi: lab.querySelector('.g i'), sp, wob: 0, dead: false, body, weak, weak2, shield, yaw: Math.atan2(sp.fx, sp.fz) }); continue;
      }
      if (TM.speaker) { if (!TM.speaker.geo.boundingBox) TM.speaker.geo.computeBoundingBox(); const b = TM.speaker.geo.boundingBox, k = 4.2 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z); const m = new T.Mesh(TM.speaker.geo, TM.speaker.mat); m.scale.setScalar(k); m.rotation.y = sp.team === 0 ? Math.PI / 2 : -Math.PI / 2; m.castShadow = true; g.add(m); R().addOutline(m, 1.03); }
      else { const m = own(mesh(new T.BoxGeometry(2, 3, 2), toon(0x3b2a5a))); m.position.y = 1.5; g.add(m); outlineAll(g); }
      const base = flat(new T.RingGeometry(1.7, 2.15, 40), TEAM[sp.team].c, 0.8); g.add(base);
      const lab = document.createElement('div'); lab.className = 'lab spk'; lab.innerHTML = '<span>' + (sp.team === 0 ? '우리 스피커' : '상대 스피커') + '</span><div class="g"><i style="background:' + TEAM[sp.team].css + '"></i></div>'; $('hud').appendChild(lab); labs.push(lab);
      spkV.push({ g, base, lab, gi: lab.querySelector('.g i'), sp, wob: 0, dead: false });
    }
    for (const t of [0, 1]) for (const sz of [0, -4, 4]) { const p = flat(new T.RingGeometry(0.9, 1.2, 36), TEAM[t].c, 0.55, 0.035); p.position.x = t ? M.SPAWN : -M.SPAWN; p.position.z = sz; arena.add(p); }
  }

  // ───────── 연출 ─────────
  const SHP = {}; let curCell = 'sparkle';
  let fxMute = false; const CX = () => (TG.CFX && TG.CFX.ok ? TG.CFX : null); // 보스전: 일반 모드 그림(js/coop_fx.js)이 켜져 있으면 공성전의 납작한 그림은 끔
  const CELL = (id) => ST(id).cell || 'sparkle';
  const CELLK = { sprinkle: 'drop', zoneEnd: 'star', starHit: 'star', pop: 'star', mine: 'note', pick: 'note', break: 'box', padLand: 'dot', pad: 'sparkle', sun: 'sparkle', canPick: 'sparkle', over: 'star' };
  function shapeTex(kind) { // 모양 조각: 음표·꽃·별·하트·반짝·물방울·점·빛
    if (SHP[kind]) return SHP[kind];
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(40,24,50,0.55)'; g.lineWidth = 3; g.lineJoin = 'round';
    const poly = (n, r0, r1) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.283 - 1.5708, r = i % 2 ? r1 : r0; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.stroke(); g.fill(); };
    if (kind === 'glow') { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-32, -32, 64, 64); }
    else if (kind === 'star') poly(5, 27, 12);
    else if (kind === 'sparkle') poly(4, 29, 7);
    else if (kind === 'heart') { g.beginPath(); g.moveTo(0, 24); g.bezierCurveTo(-34, 0, -20, -28, 0, -10); g.bezierCurveTo(20, -28, 34, 0, 0, 24); g.stroke(); g.fill(); }
    else if (kind === 'flower') { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.57; g.beginPath(); g.arc(Math.cos(a) * 14, Math.sin(a) * 14, 11, 0, 6.3); g.stroke(); } for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.57; g.beginPath(); g.arc(Math.cos(a) * 14, Math.sin(a) * 14, 11, 0, 6.3); g.fill(); } g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(0, 0, 8, 0, 6.3); g.fill(); }
    else if (kind === 'drop') { g.beginPath(); g.moveTo(0, -27); g.bezierCurveTo(22, 0, 20, 24, 0, 24); g.bezierCurveTo(-20, 24, -22, 0, 0, -27); g.stroke(); g.fill(); }
    else if (kind === 'note') { g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('♪', 0, 3); g.fillText('♪', 0, 3); }
    else { g.beginPath(); g.arc(0, 0, 20, 0, 6.3); g.stroke(); g.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return (SHP[kind] = t);
  }
  function sparks(x, y, z, color, n, spd, size, shape) { if (fxMute) return; // 모양 조각이 톡톡 튀어 오름
    const tex = shapeTex(shape);
    for (let i = 0; i < n; i++) {
      const a = TG.fr() * 6.283, v = spd * (0.4 + TG.fr() * 0.8), vx = Math.cos(a) * v, vz = Math.sin(a) * v, vy = 2 + TG.fr() * 4, sz = size * (0.7 + TG.fr() * 0.7), rs = (TG.fr() - 0.5) * 6;
      const m = new T.Sprite(new T.SpriteMaterial({ map: tex, color: Array.isArray(color) ? color[i % color.length] : color, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(sz * 0.5); scene.add(m);
      fx.push({ m, t: 0, dur: 0.45 + TG.fr() * 0.35, up: (k) => { const t = k * 0.6; m.position.set(x + vx * t, Math.max(0.2, y + vy * t - 9 * t * t), z + vz * t); m.material.rotation = rs * k; m.scale.setScalar(sz * (k < 0.2 ? 0.5 + k * 2.5 : 1 - (k - 0.2) * 0.8)); m.material.opacity = k < 0.7 ? 1 : (1 - k) / 0.3; } });
    }
  }
  function flash(x, y, z, color, size, dur, shape) { if (fxMute) return; // 번쩍(맞는 순간)
    const m = new T.Sprite(new T.SpriteMaterial({ map: shapeTex(shape || 'sparkle'), color, transparent: true, depthWrite: false })); m.position.set(x, y, z); scene.add(m);
    fx.push({ m, t: 0, dur: dur || 0.18, up: (k) => { m.scale.setScalar(size * (0.35 + 0.65 * Math.min(1, k * 3))); m.material.rotation = k * 0.8; m.material.opacity = 1 - k * k; } });
  }
  function pillar(x, z, color, r, h, dur) { if (fxMute) return; // 빛 기둥(필살기)
    const m = new T.Mesh(new T.CylinderGeometry(r, r * 0.7, h, 24, 1, true), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide })); m.position.set(x, h / 2, z); scene.add(m);
    fx.push({ m, t: 0, dur, up: (k) => { m.scale.set(1 + k * 0.7, 1, 1 + k * 0.7); m.material.opacity = 0.42 * (1 - k); } });
  }
  const dark = (c) => new T.Color(c).multiplyScalar(0.5);
  function ring(x, z, color, r0, r1, dur, y, op) { if (fxMute) return;
    const o = op || 0.85, mk = (i0, i1, col, k0) => { const m = new T.Mesh(new T.RingGeometry(i0, i1, 56), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: o * k0, depthWrite: false, side: T.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, (y || 0.15) + (k0 < 1 ? -0.01 : 0), z); scene.add(m);
      fx.push({ m, t: 0, dur, up: (k) => { const s = r0 + (r1 - r0) * (1 - (1 - k) * (1 - k)); m.scale.setScalar(s); m.material.opacity = o * k0 * (1 - k * k); } }); };
    mk(0.99, 1.03, dark(color), 0.6); mk(0.8, 1, color, 1);
  }
  function disc(x, z, color, r, dur, op) { if (fxMute) return; // 바닥에 번지는 둥근 자국
    const m = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color, transparent: true, opacity: op || 0.5, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z); scene.add(m);
    fx.push({ m, t: 0, dur, up: (k) => { m.scale.setScalar(r * (0.6 + 0.4 * Math.min(1, k * 4))); m.material.opacity = (op || 0.5) * (1 - k * k); } });
  }
  function wedge(x, z, dx, dz, range, half, color, dur) { if (fxMute) return; // 부채꼴 번쩍(고함·물감)
    const m = new T.Mesh(new T.CircleGeometry(1, 20, -half, half * 2), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide }));
    m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.rotation.y = -Math.atan2(dz, dx); m.position.set(x, 0.5, z); scene.add(m);
    fx.push({ m, t: 0, dur: dur || 0.28, up: (k) => { m.scale.setScalar(range * (0.35 + 0.65 * Math.min(1, k * 3))); m.material.opacity = 0.7 * (1 - k); } });
  }
  function arcFx(x, z, dx, dz, range, half, spd, cin, cout, strong, cell) { if (fxMute) return; // 본 게임 파형: 부채꼴 띠가 퍼져 나감(캐릭터 색 + 잔상 + 모양 조각)
    const base = Math.atan2(dz, dx), dur = range / spd;
    const mk = (geo, color, op, y, lag) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.rotation.y = -base; m.position.set(x, y, z); scene.add(m);
      fx.push({ m, t: 0, dur, up: (k) => { m.scale.setScalar(0.4 + (range - 0.4) * Math.max(0, k - lag)); m.material.opacity = op * (k < 0.7 ? 1 : (1 - k) / 0.3); } }); return m; };
    const arc = (r0, r1) => new T.RingGeometry(r0, r1, 32, 1, -half, half * 2);
    mk(new T.CircleGeometry(1, 24, -half, half * 2), cin, 0.22, 0.08, 0);
    mk(arc(0.8, 1), cout, 0.3, 0.86, 0.2); mk(arc(0.8, 1), cout, 0.5, 0.88, 0.1);
    mk(arc(0.99, 1.035), dark(cout), 0.7, 0.9, 0);
    const band = mk(arc(strong ? 0.7 : 0.78, 1), cout, 0.97, 0.91, 0); mk(arc(0.86, 0.95), cin, 0.95, 0.92, 0); mk(arc(0.9, 0.94), 0xffffff, 0.95, 0.93, 0);
    fx.push({ m: new T.Object3D(), t: 0, dur, up: (k) => { if (TG.fr() < (strong ? 0.8 : 0.5)) { const th = base + (TG.fr() * 2 - 1) * half, rr = 0.4 + (range - 0.4) * k; sparks(x + Math.cos(th) * rr, 0.9, z + Math.sin(th) * rr, [cin, cout, 0xffffff], 1, 0.9, strong ? 0.6 : 0.45, cell || 'sparkle'); } } });
  }
  function streak(x, z, dx, dz, color, dist, dur) { if (fxMute) return;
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
    const v = new T.Vector3(x + (TG.fr() - 0.5) * 1.2, y + 1.7, z).project(cam);
    if (v.z > 1) return;
    const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; d.style.left = ((v.x + 1) / 2) * R().w + 'px'; d.style.top = ((1 - v.y) / 2) * R().h + 'px';
    if (color) d.style.color = color; if (size) d.style.fontSize = size + 'px';
    $('hud').appendChild(d); setTimeout(() => d.remove(), 950);
  }
  let bannerT = 0;
  function banner(text, color) { const b = $('banner'); b.textContent = text; b.style.color = color || '#fff'; b.style.opacity = 1; bannerT = 1.6; }
  // 필살기 컷인: 캐릭터 카드가 옆에서 쓱
  function cutIn(h) {
    const c = $('cut'); if (!c) return; c.className = 'cut t' + h.team; c.style.background = 'linear-gradient(' + (h.team ? 270 : 90) + 'deg,' + HCSS(h.id) + ',#fff8)'; c.style.backgroundColor = HCSS(h.id); c.innerHTML = '<img src="assets/cards/ch_' + h.id + '_0_0.webp" alt=""><div><small>' + HN(h.id) + '</small><b>' + h.P.ultN + '</b></div>';
    void c.offsetWidth; c.classList.add('on'); clearTimeout(cutIn.t); cutIn.t = setTimeout(() => c.classList.remove('on'), 1100);
  }
  // 퐁 알림 줄(오른쪽 위)
  function feed(by, who) {
    const f = $('feed'); if (!f) return; const d = document.createElement('div'); d.className = 'fd t' + (by ? by.team : 1 - who.team);
    d.innerHTML = (by ? '<img src="assets/cards/ch_' + by.id + '_0_0.webp" alt="">' : '') + '<b>퐁!</b><img src="assets/cards/ch_' + who.id + '_0_0.webp" alt="">';
    f.appendChild(d); while (f.children.length > 3) f.firstChild.remove(); setTimeout(() => d.remove(), 3500);
  }

  // 음표(주울 것) — 황금 음표는 크고 반짝
  const noteV = new Map(); const noteTex = {};
  function noteView(n) {
    const gold = n.v > 1, key = gold ? 'g' : 'n';
    if (!noteTex[key]) noteTex[key] = R().canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(52, 44, 6, 64, 64, 58); if (gold) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#ffb3d9'); gr.addColorStop(1, '#ff5fa2'); } else { gr.addColorStop(0, '#fff6b0'); gr.addColorStop(0.55, '#ffd23f'); gr.addColorStop(1, '#e09a00'); }
      g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 56, 0, 6.29); g.fill(); g.lineWidth = 8; g.strokeStyle = '#1b1424'; g.stroke();
      g.font = '900 ' + (gold ? 56 : 78) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#1b1424'; const tx = gold ? '♪×' + n.v : '♪'; g.strokeText(tx, 62, 70); g.fillStyle = '#ffffff'; g.fillText(tx, 62, 70);
    });
    const mat = new T.SpriteMaterial({ map: noteTex[key], depthWrite: false, toneMapped: false });
    const s = new T.Sprite(mat), k = gold ? 2.0 : 1.25; s.scale.set(k, k, 1); s.renderOrder = 4; s.position.set(n.fx, 1, n.fz); scene.add(s);
    const sh = new T.Mesh(new T.CircleGeometry(gold ? 0.85 : 0.55, 18), new T.MeshBasicMaterial({ color: gold ? 0xff7fb6 : 0xffd23f, transparent: true, opacity: 0.45, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(n.x, 0.03, n.z); scene.add(sh);
    return { s, sh, t: 0, ph: TG.fr() * 6, fx: n.fx, fz: n.fz, gold };
  }
  // 조준(바닥): 줄 5개(부채꼴까지) + 동그라미
  let aimV = null;
  function aimMake() {
    const g = new T.PlaneGeometry(1, 1); g.translate(0.5, 0, 0); g.rotateX(-Math.PI / 2);
    const mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false });
    const lines = []; for (let i = 0; i < 5; i++) { const m = new T.Mesh(g, mat); m.position.y = 0.06; m.renderOrder = 3; m.visible = false; scene.add(m); lines.push(m); }
    const circ = new T.Mesh(new T.RingGeometry(0.93, 1, 48), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7, depthWrite: false })); circ.rotation.x = -Math.PI / 2; circ.position.y = 0.06; circ.visible = false; scene.add(circ);
    const fill = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.16, depthWrite: false })); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.055; fill.visible = false; scene.add(fill);
    aimV = { lines, circ, fill, mat };
  }

  // ───────── 손맛: 멈칫 · 화면 흔들림 · 파편 · 느리게 · 당겨 보기 ─────────
  const feel = { freeze: 0, slow: 0, shake: 0, zoom: 0 };
  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); // 동작 줄이기 설정: 흔들림 작게·확대 없음
  function shake(a) { feel.shake = Math.max(feel.shake, RM ? a * 0.35 : a); }
  function burst(x, y, z, color, n, spd, size, shape) { if (fxMute) return;
    shape = shape || curCell; if (shape !== 'box') return sparks(x, y, z, color, n, spd, (size || 0.16) * 4.4, shape);
    for (let i = 0; i < n; i++) {
      const a = TG.fr() * 6.283, v = spd * (0.5 + TG.fr() * 0.7), vx = Math.cos(a) * v, vz = Math.sin(a) * v, vy = 3 + TG.fr() * 4, sz = (size || 0.16) * (0.7 + TG.fr() * 0.6);
      const m = new T.Mesh(new T.BoxGeometry(sz, sz, sz), new T.MeshBasicMaterial({ color: Array.isArray(color) ? color[i % color.length] : color, transparent: true }));
      m.position.set(x, y, z); scene.add(m);
      fx.push({ m, t: 0, dur: 0.5 + TG.fr() * 0.25, up: (k) => { const t = k * 0.6; m.position.set(x + vx * t, Math.max(0.08, y + vy * t - 14 * t * t), z + vz * t); m.rotation.x += 0.3; m.rotation.y += 0.2; m.material.opacity = 1 - k * k; } });
    }
  }
  function flashDom(cls, ms) { const f = $('flash'); if (!f) return; f.className = cls; clearTimeout(flashDom.t); flashDom.t = setTimeout(() => { f.className = ''; }, ms || 250); }
  function bump(id) { const e = $(id); if (!e) return; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  const CONF = [0xff5fa2, 0xffd23f, 0x46c8ff, 0x7dffb0, 0xa46bff, 0xff8a3d];
  const SND = { fan: [700, 'square', 1000], arc: [640, 'square', 960], shot: [520, 'sawtooth', 820], cone: [200, 'square', 110], lob: [420, 'sine', 820], note: [988, 'sine', 1480] };
  const STREAK = ['', '', '2연속 퐁!', '3연속 퐁!!', '멈출 수 없어!!!'];
  // 12-14 빌드업: 캐릭터마다 공격 소리가 다르게. r = 쏘는 소리 높낮이, f/w/sl = 삑 소리(높이·모양·끝 높이), hit = 맞힐 때 소리 높낮이, mot = 필살기 짧은 가락(반음), mw = 가락 소리 모양
  const HSND = {
    sefo: { r: 1.05, f: 700, w: 'square', sl: 1000, hit: 1.25, mot: [0, 4, 7], mw: 'triangle' },
    woad: { r: 0.9, f: 520, w: 'sawtooth', sl: 300, hit: 1.1, mot: [0, 3, 10], mw: 'sawtooth' },
    gunner: { r: 0.7, f: 200, w: 'square', sl: 110, hit: 0.85, mot: [0, 0, 5], mw: 'square' },
    moshee: { r: 1.55, f: 1200, w: 'sawtooth', sl: 500, hit: 1.55, mot: [12, 7, 12], mw: 'square' },
    berri: { r: 1.3, f: 880, w: 'sine', sl: 1320, hit: 1.4, mot: [0, 4, 9], mw: 'sine' },
    sseni: { r: 1.2, f: 780, w: 'triangle', sl: 1170, hit: 1.35, mot: [0, 5, 9], mw: 'triangle' },
    poy: { r: 1.42, f: 988, w: 'sine', sl: 1480, hit: 1.45, mot: [7, 4, 12], mw: 'sine' },
    loki: { r: 0.8, f: 260, w: 'square', sl: 390, hit: 0.95, mot: [0, 7, 7], mw: 'square' },
    killaton: { r: 0.75, f: 150, w: 'sine', sl: 75, hit: 0.8, mot: [0, 0, 0], mw: 'sine' },
    rogun: { r: 0.85, f: 330, w: 'triangle', sl: 660, hit: 1.0, mot: [0, 2, 4], mw: 'triangle' },
    annaconda: { r: 1.15, f: 620, w: 'sawtooth', sl: 1240, hit: 1.2, mot: [0, 7, 12], mw: 'sawtooth' },
    haena: { r: 0.98, f: 440, w: 'sine', sl: 880, hit: 1.15, mot: [4, 7, 12], mw: 'sine' },
    deta: { r: 1.1, f: 380, w: 'sine', sl: 760, hit: 1.3, mot: [0, -5, 7], mw: 'triangle' },
  };
  const HS = (id) => HSND[id] || HSND.sefo;
  let stat = [], firstPop = false;

  const CFXEV = { shot: 1, boom: 1, ride: 1, ring: 1, splash: 1, drum: 1, drumHit: 1, sun: 1, sprinkle: 1, zoneEnd: 1, ult: 1, hitS: 1 };
  function onEvent(e) { // 보스전: 공격 그림은 일반 모드 것으로(소리·글·흔들림은 아래 그대로)
    const hi = (eid) => { for (let i = 0; i < S.heroes.length; i++) if (S.heroes[i].eid === eid) return i; return -1; };
    const me1 = (q) => (q && q.eid === S.heroes[0].eid ? 1 : 0.3); sndMute = 0;
    const C = CX(); fxMute = !!(C && CFXEV[e.k] && !(e.k === 'boom' && e.wall));
    if (fxMute) try { const h = e.eid != null && hi(e.eid) >= 0 ? S.heroes[hi(e.eid)] : null;
      switch (e.k) {
        case 'shot': if (h) { const hx = hi(e.eid), hv = heroV[hx]; if (hv) hv.recoil = 0; if (e.t !== 'drum') { C.muzzle(h, e.dx, e.dz, e.strong); if (TG.A && TG.A.SYN) { smp.pass = 1; shotSnd(h, e, hx === 0); smp.pass = 0; sndMute = 2; } } } break;
        case 'boom': C.boom(e); break;
        case 'ride': C.pulse(e.x, e.z, 3.2, 'woad'); if (gsyn('h4echo', { n: e.i }, me1(h))) sndMute = 1; break;
        case 'ring': C.pulse(e.x, e.z, e.r, h ? h.id : 'sefo'); if (h && h.id === 'rogun') gsyn('h4xylo', { n: e.i }, me1(h)); else if (h && h.id === 'killaton') { gsyn('h5drum', { good: true, level: 2 }, me1(h)); gsyn('h5choir', {}, me1(h)); } break;
        case 'splash': C.splash(e); if (gsyn(e.kind === 'star' ? 'h4tamb' : e.hero === 'deta' ? 'h4splash' : 'pop', { big: e.r > 2 }, e.hero === S.heroes[0].id ? 1 : 0.3)) sndMute = 1; break;
        case 'sprinkle': C.sprinkle(e); if (gsyn('h4boing', {}, 0.3)) { gsyn('h4splash', { small: 1, delay: 0.08 }, 0.3); sndMute = 1; } break;
        case 'drum': C.drum(e); if (gsyn('h5drum', { good: e.good, level: 0 }, me1(h))) sndMute = 1; break;
        case 'drumHit': C.hit(e.tx, 1.8, e.tz, 'killaton', false, false); break;
        case 'sun': for (const sp of S.spk) if (sp.hp > 0) C.sunBeat(sp.x, sp.z); if (gsyn('h4bell', { n: e.i }, me1(h))) sndMute = 1; break;
        case 'zoneEnd': C.splash({ x: e.x, z: e.z, r: e.r, hero: 'sseni', kind: 'star' }); break;
        case 'ult': if (h) { C.ult(e, h, h.P.ult); const U = h.P.ult, m = me1(h);
          if (U.t === 'dance' && U.kind === 'mix') gsyn('h5mix', {}, m); else if (U.t === 'push') gsyn(h.id === 'loki' ? 'h5jump' : 'countBeep', { hi: true, good: true }, m); else if (U.t === 'drums') gsyn('h5drum', { good: true, level: 3 }, m); else if (U.t === 'sunny') gsyn('h4bell', { chord: 1 }, m); else if (U.t === 'rings') { gsyn('h4clap', {}, m); gsyn('h4clap', { delay: 0.16 }, m); } else if (U.t === 'ride') gsyn('h4land', {}, m); else if (U.t === 'prank') { gsyn('h4giggle', {}, m); gsyn('h4boing', { delay: 0.1 }, m); } else if (U.t === 'zone') gsyn('rescue', {}, m); else if (U.t === 'lobbig') gsyn('h4slide', { level: 3 }, m); else gsyn('boom', {}, m); } break;
        case 'hitS': { const b = hi(e.by), by = b >= 0 ? S.heroes[b] : null, sp = S.spk.find((q) => q.team === e.team); let dx = 0, dz = 1; if (by && sp) { dx = by.x - sp.x; dz = by.z - sp.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; } const rr = sp ? sp.r * 0.85 : 1; C.hit(e.x + dx * rr + (TG.fr() - 0.5) * 0.8, 1.6 + TG.fr() * 1.6, e.z + dz * rr + (TG.fr() - 0.5) * 0.8, by ? by.id : 'sefo', !!e.weak, b === 0); break; }
      } } catch (err) { console.warn('CFX', err && err.message); }
    try { onEvent0(e); } finally { fxMute = false; sndMute = 0; }
  }
  function onEvent0(e) {
    const hi = (eid) => { for (let i = 0; i < S.heroes.length; i++) if (S.heroes[i].eid === eid) return i; return -1; };
    curCell = CELLK[e.k] || (e.wall ? 'box' : e.kind === 'star' ? 'star' : e.hero ? CELL(e.hero) : e.eid != null && hi(e.eid) >= 0 ? CELL(S.heroes[hi(e.eid)].id) : 'sparkle');
    switch (e.k) {
      case 'shot': { const i = hi(e.eid), h = S.heroes[i], v = heroV[i], c = ST(h.id); if (v) v.kick = 0.12; if (i === 0) shake(0.06);
        if (e.t === 'arc') arcFx(e.x, e.z, e.dx, e.dz, e.range, e.half, e.spd, c.in, c.out, e.strong, c.cell); else if (e.t !== 'drum') { ring(e.x + e.dx * 0.9, e.z + e.dz * 0.9, c.out, 0.2, 1.1, 0.16, 1.2, 0.9); flash(e.x + e.dx * 1.0, 1.3, e.z + e.dz * 1.0, c.in, 1.8, 0.12, 'glow'); burst(e.x + e.dx, 1.2, e.z + e.dz, [c.in, c.out], 2, 2, 0.11); }
        if (e.strong && h.id === 'woad') popText(e.x, 4.2, e.z, '잔향!', '#ffb36b', 18); else if (e.strong && h.id === 'rogun') popText(e.x, 4.2, e.z, '셋!', '#b8d0ff', 20);
        const s = HS(h.id); if (e.t !== 'drum') { beep(s.f + (i % 3) * 18, e.strong ? 0.12 : 0.08, s.w, i === 0 ? 0.035 : 0.012, s.sl); if (i === 0) smp('sfx_wave', s.r * (e.strong ? 0.86 : 1) + (TG.fr() - 0.5) * 0.04, e.strong ? 0.7 : 0.5, 0.04); else smp('sfx_wave', s.r * 1.15, 0.1, 0.25, 1); } break; }
      case 'boom': ring(e.x, e.z, e.strong ? 0xff9a3d : ST(e.hero).out, 0.2, e.wall ? 0.9 : e.strong ? 2.4 : 1.5, 0.25, 1.0); if (e.wall) { burst(e.x, 1.0, e.z, [0xc98a4a, 0xe0ad48], 4, 3, 0.13); beep(180, 0.05, 'square', 0.012, 120); } else { burst(e.x, 1.2, e.z, [ST(e.hero).in, ST(e.hero).out, 0xffffff], e.strong ? 9 : 6, 4.5, 0.15); flash(e.x, 1.5, e.z, 0xffffff, e.strong ? 3.6 : 2.4, 0.16); flash(e.x, 1.5, e.z, ST(e.hero).out, e.strong ? 2.6 : 1.7, 0.22, 'glow'); } break;
      case 'bounce': ring(e.x, e.z, 0xffffff, 0.2, 1.1, 0.2, 1.0, 0.9); beep(520, 0.06, 'sine', 0.025, 780); break;
      case 'safe': ring(e.x, e.z, 0xffffff, 1.0, 1.5, 0.2, 1.2, 0.7); break;
      case 'ride': shake(0.2); ring(e.x, e.z, 0xff7a2e, 0.6, 5, 0.4, 0.2, 0.9); ring(e.x, e.z, 0xffdcbc, 0.4, 3.6, 0.3, 0.5, 0.8); burst(e.x, 1, e.z, [0xff7a2e, 0xffdcbc, 0xffffff], 8, 6, 0.15); beep(260 + e.i * 90, 0.18, 'square', 0.05, 520 + e.i * 120); break;
      case 'hit': { const i = hi(e.eid), by = hi(e.by); if (heroV[i]) { heroV[i].flash = 0.14; heroV[i].white = 0.1; } const h = S.heroes[i]; if (by >= 0) stat[by].dmg += e.amt;
        popText(e.x + (TG.fr() - 0.5), 3.6, e.z, '-' + e.amt, h.team === 0 ? '#ffd0e8' : by === 0 ? '#ffe066' : '#ffffff', by === 0 ? (e.amt >= 25 ? 30 : 24) : 15);
        if (i === 0 || by === 0) { const c = by >= 0 ? ST(S.heroes[by].id) : ST(h.id); if (heroV[i]) { heroV[i].flash = 0.2; heroV[i].white = 0.14; heroV[i].sq = 1; } ring(e.x, e.z, 0xffffff, 0.2, 1.7, 0.18, 1.2, 0.9); ring(e.x, e.z, c.out, 0.3, 2.3, 0.26, 1.0, 0.7); burst(e.x, 1.4, e.z, [c.in, c.out, 0xffffff], e.amt >= 25 ? 9 : 6, 5, 0.15); if (by === 0) burst(e.x, 1.9, e.z, [c.in, 0xffffff], e.amt >= 25 ? 5 : 3, 3.4, 0.24, c.cell || 'sparkle'); flash(e.x, 1.5, e.z, 0xffffff, 2.4, 0.1); }
        if (i === 0) { beep(220, 0.08, 'triangle', 0.05, 160); smp('sfx_bonk', 0.7, 0.7); thud(0.9); shake(0.26); if (!flashDom.hurtAt || performance.now() - flashDom.hurtAt > 350) { flashDom.hurtAt = performance.now(); flashDom('hurt', 180); } /* 5차 검토: 연달아 맞아도 테두리 빛은 1초 3번 안쪽 */ feel.freeze = Math.max(feel.freeze, 0.05); vib('hurt', [35]); }
        else if (by === 0) { const hs = HS(S.heroes[0].id); beep(Math.min(1500, hs.f * 1.8), 0.05, hs.f > 1000 ? 'triangle' : hs.w, 0.03, Math.min(2000, hs.f * 2.5)); smp('sfx_bonk', hs.hit + (TG.fr() - 0.5) * 0.16, e.amt >= 25 ? 0.85 : 0.6); thud(e.amt >= 25 ? 1.2 : 0.8); shake(e.amt >= 25 ? 0.24 : 0.16); feel.freeze = Math.max(feel.freeze, e.amt >= 25 ? 0.09 : 0.065); feel.zoom = Math.max(feel.zoom, 0.12); if (!vib.hitAt || performance.now() - vib.hitAt > 150) { vib.hitAt = performance.now(); vib('hit', [e.amt >= 25 ? 28 : 16]); } }
        else smp('sfx_bonk', 1.5, 0.12, 0.3, 1);
        break; }
      case 'hitS': { const v = spkV.find((q2) => q2.sp.team === e.team), by = hi(e.by); if (v) v.wob = 0.25; if (by >= 0) stat[by].dmg += e.amt;
        popText(e.x + (TG.fr() - 0.5) * 3, 5.2 + TG.fr(), e.z, (e.weak === 1 ? '★ ' : '') + '-' + e.amt, e.weak ? '#ffe066' : by === 0 ? '#ffffff' : '#d8ccff', by === 0 ? (e.weak ? 30 : 22) : e.weak ? 19 : 14); burst(e.x, 2.6, e.z, e.weak ? [0xffe066, 0xffffff] : [0x8a7bb8, 0xffffff], e.weak ? 6 : 3, 5, 0.15, e.weak ? 'star' : undefined);
        if (by === 0) { const hs = HS(S.heroes[0].id); smp('sfx_bonk', hs.hit * (e.weak ? 1.15 : 1) + (TG.fr() - 0.5) * 0.16, e.weak ? 0.85 : 0.55); thud(e.weak ? 1.2 : 0.7); feel.freeze = Math.max(feel.freeze, e.weak ? 0.08 : 0.045); if (e.weak) { feel.zoom = Math.max(feel.zoom, 0.14); if (!onEvent.weakAt || S.t - onEvent.weakAt > 4) { onEvent.weakAt = S.t; popText(e.x, 7, e.z, e.weak === 1 ? '약점! 2배!' : '기절! 지금이야!', '#ffe066', 26); } } if (!vib.hitAt || performance.now() - vib.hitAt > 150) { vib.hitAt = performance.now(); vib('hit', [e.weak ? 28 : 16]); } }
        if (by === 0) { shake(e.weak ? 0.2 : 0.12); bump('n1'); } else if (e.team === 0 && !S.boss) { bump('n0'); if (!onEvent.warnT || S.t > onEvent.warnT) { onEvent.warnT = S.t + 6; banner('우리 스피커가 맞고 있어요!', '#ffd0e8'); beep(330, 0.2, 'triangle', 0.05, 250); } }
        break; }
      case 'hitM': { const by = hi(e.by), v = mobV.get(e.eid); if (v) v.wob = 0.14; { const u = FG.u.get(e.eid); if (u) { u.flash = 1; u.sqT = u.sqD = 0.3; u.sqA = 1; } } if (by >= 0) stat[by].dmg += e.amt;
        burst(e.x, 1.2, e.z, [0xc9c4e6, 0xffffff], 2, 4, 0.12);
        if (by === 0) { const hs = HS(S.heroes[0].id); smp('sfx_bonk', hs.hit * 1.15 + (TG.fr() - 0.5) * 0.2, 0.4); feel.freeze = Math.max(feel.freeze, 0.02); }
        break; }
      case 'mpop': { const by = hi(e.by), big = e.kind === 'clump'; if (by >= 0) stat[by].mobs = (stat[by].mobs || 0) + 1;
        if (CX()) CX().pop(e.x, big ? 1.4 : 1.1, e.z, big ? 1.3 : 0.8); else burst(e.x, 1.2, e.z, [0xffffff, 0xffe066, 0x9fe6ff], big ? 12 : 7, 6, 0.18, 'star');
        ring(e.x, e.z, 0xffffff, 0.3, big ? 2.4 : 1.6, 0.3, 0.2, 0.7);
        if (by === 0) { smp('sfx_pick', (big ? 0.85 : 1.2) + (TG.fr() - 0.5) * 0.2, big ? 0.6 : 0.4); thud(big ? 0.9 : 0.4); shake(big ? 0.16 : 0.07); if (big) popText(e.x, 3, e.z, '뭉치 퐁!', '#ffe066', 22); if (!vib.hitAt || performance.now() - vib.hitAt > 150) { vib.hitAt = performance.now(); vib('hit', [12]); } }
        else smp('sfx_pick', 1.4, 0.1, 0.3, 1);
        break; }
      case 'mshield': { ring(e.x, e.z, 0x9fe6ff, 0.4, 1.8, 0.3, 0.9, 0.9); burst(e.x, 1.4, e.z, [0x9fe6ff, 0xffffff], 5, 5, 0.14); if (!onEvent.mshAt || S.t - onEvent.mshAt > 0.15) { onEvent.mshAt = S.t; beep(1200, 0.06, 'triangle', 0.03, 1700); } if (!onEvent.mshTip) { onEvent.mshTip = 1; popText(e.x, 3, e.z, '방울 톡! 한 번 더!', '#9fe6ff', 20); } break; }
      case 'mwave': { pillar(e.x, e.z, 0xb48cff, 1.6, 7, 0.7); ring(e.x, e.z, 0xb48cff, 0.5, 4, 0.6, 0.2, 0.8); beep(260, 0.18, 'triangle', 0.04, 420); if (!onEvent.mwTip || S.t - onEvent.mwTip > 30) { onEvent.mwTip = S.t; banner('안개 방울 떼가 몰려와요!', '#d8ccff'); } break; }
      case 'pop': { hype(); if (CX()) CX().pop(e.x, 1.6, e.z, 1.4);
        const i = hi(e.eid), by = hi(e.by), h = S.heroes[i]; ring(e.x, e.z, TEAM[e.team].light, 0.4, 3.4, 0.45, 0.6); ring(e.x, e.z, 0xffffff, 0.3, 2.2, 0.3, 1.4, 0.9); popText(e.x, 4, e.z, '퐁!', '#ffe066', 38); burst(e.x, 1.6, e.z, CONF, 20, 7, 0.2); flash(e.x, 1.8, e.z, 0xffffff, 5, 0.22); flash(e.x, 1.8, e.z, 0xffe066, 4, 0.35, 'glow'); pillar(e.x, e.z, TEAM[e.team].light, 0.9, 7, 0.45); star(e.x, e.z, h.sx, e.team);
        feed(by >= 0 ? S.heroes[by] : null, h); stat[i].streak = 0; if (by >= 0) { stat[by].pops++; stat[by].streak++; }
        shake(i === 0 || by === 0 ? 0.5 : 0.2); if (i === 0 || by === 0) { feel.freeze = 0.13; feel.slow = 0.4; feel.zoom = Math.max(feel.zoom, 0.45); smp('sfx_pop', by === 0 ? 1 : 0.8, 1, 0.1); smp('sfx_big', by === 0 ? 1.3 : 0.9, 0.5, 0.1); thud(1.3); vib('pop', by === 0 ? (stat[0].streak >= 2 ? [25, 30, 25, 30, 60] : [30, 40, 60]) : [70]); duck(0.5, 0.5); } else smp('sfx_pop', 1.15, 0.3, 0.2, 1); if (by === 0) { flashDom('good', 300); bump('n0'); }
        const drop = e.drop ? ' 음표 ' + e.drop + '개를 떨어뜨렸어요' : '';
        if (i === 0) { /* 대기 글이 같은 말을 함(7차 검토2: 두 번 나옴) */ } else if (h.team === 0) banner(HN(h.id) + ' 쓰러짐! 곁에 가서 도와줘요!', '#9dffb8');
        else if (by === 0 && stat[0].streak >= 2) { const sk = Math.min(4, stat[0].streak); { const s0 = S, wait = Math.max(0, (ultSay.keep || 0) - performance.now()); clearTimeout(ultSay.pend); if (wait > 0) ultSay.pend = setTimeout(() => { if (S === s0 && !S.over) ultSay(STREAK[sk], '#ff9a1f', 1); }, wait); else ultSay(STREAK[sk], '#ff9a1f', 1); } smp('sfx_pick', 0.9 + sk * 0.15, 0.9, 0.1); feel.zoom = Math.max(feel.zoom, 0.6); burst(e.x, 2.4, e.z, CONF, 10 + sk * 4, 8, 0.22, 'star'); beep(1046, 0.25, 'triangle', 0.07, 1568); }
        else if (!firstPop && h.team === 1) banner('첫 퐁!' + (drop ? ' 상대가' + drop + '!' : ''), '#ffe066');
        else if (h.team === 1) banner(drop ? '퐁! 상대가' + drop + '!' : '퐁!', '#ffe066');
        firstPop = true;
        beep(i === 0 ? 420 : 880, 0.35, 'triangle', 0.07, i === 0 ? 180 : 1600); break; }
      case 'up': { const i = hi(e.eid); ring(e.x, e.z, TEAM[S.heroes[i].team].c, 0.5, 3, 0.5); if (i === 0) banner(e.helped ? '친구 덕분에 일어났어요!' : '다시 일어났어요!'); else if (e.helped) popText(e.x, 3.6, e.z, '고마워!', '#9dffb8', 22); break; }
      case 'note': { const v = noteView(e); noteV.set(e.eid, v); break; }
      case 'mine': burst(0, 1.6, 0, e.gold ? [0xff7fb6, 0xffffff, 0xffd23f] : [0xffd23f, 0xfff6b0], e.gold ? 14 : 5, e.gold ? 5 : 3, 0.12); ring(0, 0, e.gold ? 0xff7fb6 : 0xffd23f, 1.2, e.gold ? 6 : 3.6, 0.5, 0.3); if (mineRing) mineRing.scale.setScalar(1.35);
        if (e.gold) { banner('황금 음표가 나왔어요! ♪×' + BS.NOTE.gold, '#ffb3d9'); beep(1046, 0.1, 'sine', 0.05, 1568); setTimeout(() => beep(1568, 0.2, 'sine', 0.05, 2093), 110); } else beep(1046, 0.12, 'sine', 0.03, 1568); break;
      case 'pick': { const v = noteV.get(e.note); bump(e.team === 0 ? 'n0' : 'n1'); if (v) { ring(v.s.position.x, v.s.position.z, v.gold ? 0xff7fb6 : 0xffd23f, 0.3, v.gold ? 2.6 : 1.6, 0.3, 0.5); burst(v.s.position.x, 1.2, v.s.position.z, [0xffd23f, 0xffffff], v.gold ? 12 : 5, 3, 0.11); scene.remove(v.s); scene.remove(v.sh); v.s.material.dispose(); v.sh.geometry.dispose(); v.sh.material.dispose(); noteV.delete(e.note); }
        const i = hi(e.eid); stat[i].notes += e.v; if (i === 0) { popText(S.heroes[0].x, 4.2, S.heroes[0].z, '♪ +' + e.v, e.v > 1 ? '#ffb3d9' : '#ffe066', e.v > 1 ? 28 : 20); beep(988, 0.08, 'sine', 0.05, 1480); smp('sfx_pick', e.v > 1 ? 1.2 : 1, 0.6, 0.05); } break; }
      case 'hold': {
        if (e.team === 0) { banner('음표 ' + BS.NOTE.win + '개! ' + BS.NOTE.hold + '초만 버티면 승리!', '#9fe6ff'); beep(660, 0.3, 'triangle', 0.06, 990); }
        else if (e.team === 1) { banner('상대가 음표 ' + BS.NOTE.win + '개! 퐁 해서 빼앗자!', '#ffc2cb'); beep(440, 0.3, 'triangle', 0.06, 330); }
        else banner('버티기 멈춤!', '#ffffff');
        break; }
      case 'ult': { hype();
        const i = hi(e.eid), h = S.heroes[i], c = ST(h.id), U = h.P.ult; cutIn(h); shake(0.35); if (i === 0) { feel.freeze = Math.max(feel.freeze, 0.1); feel.slow = 0.6; feel.zoom = 0.85; flashDom('ult', 450); clearTimeout(ultSay.pend); ultSay(U ? h.P.ultN : '', HCSS(h.id)); ultSay.keep = performance.now() + 800; vib('ult', [40, 30, 90]); }
        if (!smp('ult_' + h.id, 1, i === 0 ? 1 : 0.45, 0.3)) smp('sfx_big', i === 0 ? 0.75 : 0.95, i === 0 ? 1 : 0.4, 0.2); thud(i === 0 ? 1.5 : 0.7); { const vb = SB['ult_' + h.id]; duck(i === 0 ? 0.3 : 0.6, vb ? Math.min(2.6, vb.duration * 0.9) : i === 0 ? 0.9 : 0.5); } // 목소리가 있으면 그 길이만큼 음악을 줄임
        burst(e.x, 2, e.z, U.t === 'dance' && U.kind !== 'mix' ? CONF : [c.in, c.out, 0xffffff], 22, 7, 0.2); pillar(e.x, e.z, c.out, 1.5, 10, 0.7); pillar(e.x, e.z, 0xffffff, 0.8, 12, 0.45); flash(e.x, 2.2, e.z, 0xffffff, 6, 0.25); ring(e.x, e.z, c.out, 0.4, 3.2, 0.35, 0.12, 0.95); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; sparks(e.x + Math.cos(a) * 1.6, 0.4, e.z + Math.sin(a) * 1.6, [c.in, c.out], 1, 0.4, 0.7, c.cell || 'sparkle'); }
        if (heroV[i] && heroV[i].act.big) heroV[i].act.big.reset().play();
        { const hs = HS(h.id), nf = (k) => 523.25 * Math.pow(2, hs.mot[k] / 12), nv = (i === 0 ? 0.07 : 0.04) * (hs.mw === 'square' || hs.mw === 'sawtooth' ? 0.6 : 1); beep(nf(0), 0.15, hs.mw, nv); setTimeout(() => beep(nf(1), 0.15, hs.mw, nv), 150); setTimeout(() => beep(nf(2), 0.28, hs.mw, nv), 300); }
        if (U.t === 'dance') { ring(e.x, e.z, U.kind === 'mix' ? c.out : 0xff8a5b, 1, U.r, 0.7, 0.2, 0.9); ring(e.x, e.z, U.kind === 'mix' ? c.in : 0xffd966, 1, U.r, 0.9, 0.3, 0.6); if (U.kind === 'mix') disc(e.x, e.z, c.out, U.r, 0.7, 0.3); }
        else if (U.t === 'flower') { ring(e.x, e.z, 0xff7fb6, 0.6, U.r, 0.6, 0.3, 0.95); ring(e.x, e.z, 0xffffff, 0.4, U.r * 0.85, 0.45, 0.8, 0.8); disc(e.x, e.z, 0xffc2dd, U.r, 0.9, 0.4); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; burst(e.x + Math.cos(a) * U.r * 0.7, 0.6, e.z + Math.sin(a) * U.r * 0.7, [0xff7fb6, 0xffffff, 0xffd23f, 0x7dffb0], 4, 2.5, 0.2); } }
        else if (U.t === 'drums') { ring(e.x, e.z, c.out, 0.6, U.reach, 0.6, 0.3, 0.8); ring(e.x, e.z, 0x9ff5c0, 0.4, U.reach * 0.7, 0.45, 0.6, 0.8); disc(e.x, e.z, c.in, U.reach, 0.6, 0.3); }
        else if (U.t === 'sunny') { ring(e.x, e.z, 0xffd23f, 0.8, 14, 0.9, 0.3, 0.8); ring(e.x, e.z, 0xff9a3d, 0.5, 9, 0.7, 0.5, 0.7); flash(e.x, 7, e.z, 0xffe066, 9, 0.6, 'glow'); flash(e.x, 7, e.z, 0xffffff, 6, 0.5); burst(e.x, 5, e.z, [0xffe066, 0xff9a3d, 0xffffff], 20, 8, 0.22); }
        else if (U.t === 'prank') { ring(e.x, e.z, c.out, 0.6, U.ring + U.r, 0.5, 0.3, 0.9); for (const [qx, qz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { burst(e.x + qx * U.ring, 0.8, e.z + qz * U.ring, [0x8fe8ff, c.out, 0xffffff], 6, 3, 0.16, 'drop'); ring(e.x + qx * U.ring, e.z + qz * U.ring, 0x8fe8ff, 0.3, U.r, 0.4, 0.2, 0.9); } }
        else if (U.t === 'push') { ring(e.x, e.z, c.in, 0.8, U.r, 0.45, 0.3, 0.95); ring(e.x, e.z, 0xffffff, 0.5, U.r * 0.8, 0.35, 1.0, 0.8); disc(e.x, e.z, c.out, U.r, 0.5, 0.35); shake(0.5); }
        else if (U.t === 'ride') { streak(e.x, e.z, e.dx, e.dz, 0xff9a3d, U.range, 0.35); beep(200, 0.3, 'sawtooth', 0.05, 90); }
        else if (U.t === 'leap') { ring(e.x, e.z, c.in, 0.5, 2.5, 0.4, 0.3); ring(e.tx, e.tz, 0xffffff, U.r, U.r * 0.9, U.air, 0.08, 0.9); beep(300, U.air, 'sine', 0.05, 900); }
        else if (U.t === 'paint') { wedge(e.x, e.z, e.dx, e.dz, U.range, 0.72, c.in, 0.5); wedge(e.x, e.z, e.dx, e.dz, U.range * 0.8, 0.5, 0xffffff, 0.3); for (let k = 1; k <= 4; k++) burst(e.x + e.dx * U.range * k / 4.5, 1.2, e.z + e.dz * U.range * k / 4.5, [c.in, c.out, 0xffd23f], 6, 5, 0.2); }
        else if (U.t === 'zone') { ring(e.x, e.z, U.kind === 'sun' ? 0xffb347 : 0xff7fb6, 0.5, U.r, 0.5, 0.3, 0.95); }
        else if (U.t === 'star' || U.t === 'sweep') ring(e.x, e.z, c.in, 0.6, U.r || U.range, 0.5, 0.3, 0.8);
        break; }
      case 'ring': burst(e.x, 1.5, e.z, CONF, 10, e.r * 0.9, 0.18); disc(e.x, e.z, ST(S.heroes[hi(e.eid)].id).in, e.r, 0.4, 0.25); shake(0.3 + e.i * 0.08); ring(e.x, e.z, ST(S.heroes[hi(e.eid)].id).in, Math.max(0.5, e.r - 2), e.r, 0.4, 0.25, 0.95); ring(e.x, e.z, 0xffffff, Math.max(0.3, e.r - 2.5), e.r * 0.95, 0.3, 0.8, 0.6); beep(110 - e.i * 12, 0.25, 'sine', 0.09, 50); break;
      case 'starHit': { ring(e.x, e.z, 0xffe066, 0.8, e.r, 0.4, 0.3, 0.95); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + e.i; burst(e.x + Math.cos(a) * e.r * 0.8, 1.2, e.z + Math.sin(a) * e.r * 0.8, [0xffe066, 0x7dffb0], 3, 3, 0.18); } shake(0.2); beep(880 + e.i * 180, 0.12, 'triangle', 0.05, 1320 + e.i * 180); break; }
      case 'splash': { const c = e.kind === 'star' ? { in: 0xffe066, out: 0xffd23f } : ST(e.hero); if (e.kind === 'star') popText(e.x, 4.4, e.z, '별 팡!', '#ffe066', 28); disc(e.x, e.z, c.in, e.r, e.big ? 0.8 : 0.45, 0.5); ring(e.x, e.z, 0xffffff, 0.4, e.r, 0.35, 0.3, 0.9); ring(e.x, e.z, c.out || c.in, 0.3, e.r * 1.1, 0.45, 0.15, 0.9); flash(e.x, 1.2, e.z, 0xffffff, e.r * 1.6, 0.2); if (e.big) pillar(e.x, e.z, c.in, e.r * 0.5, 8, 0.5); burst(e.x, 0.6, e.z, [c.in, c.out, 0xffffff], e.big ? 18 : 8, e.big ? 7 : 5, e.big ? 0.22 : 0.16); shake(e.big ? 0.5 : 0.15); beep(e.big ? 140 : 260, e.big ? 0.3 : 0.12, 'triangle', e.big ? 0.08 : 0.04, e.big ? 60 : 130); break; }
      case 'drum': { const i = hi(e.eid), c = ST(S.heroes[i].id); ring(e.x, e.z, c.out, 0.6, e.r, 0.3, 0.3, 0.95); disc(e.x, e.z, c.out, e.r, 0.35, e.good ? 0.42 : 0.26); ring(e.x, e.z, 0x9ff5c0, 0.3, e.r * 0.7, 0.25, 0.2, 0.8);
        for (let k = 0; k < (e.good ? 10 : 6); k++) { const a = (k / (e.good ? 10 : 6)) * 6.283 + e.r; sparks(e.x + Math.cos(a) * e.r * 0.85, 0.8, e.z + Math.sin(a) * e.r * 0.85, [c.out, c.in, 0x9ff5c0], 1, 0.6, e.good ? 0.7 : 0.5, 'note'); }
        if (e.good) { ring(e.x, e.z, 0xffffff, 0.4, e.r, 0.22, 0.9, 0.9); flash(e.x, 1.5, e.z, 0xffe066, 4.5, 0.2); popText(e.x, 4.4, e.z, '딱!', '#d6dcff', 26); if (i === 0) shake(0.25); beep(98, 0.22, 'sine', i === 0 ? 0.12 : 0.04, 49); beep(1200, 0.04, 'square', i === 0 ? 0.04 : 0.01); } else { if (i === 0) shake(0.12); beep(123, 0.18, 'sine', i === 0 ? 0.09 : 0.03, 62); } break; }
      case 'drumHit': { const dx = e.tx - e.x, dz = e.tz - e.z, l = Math.hypot(dx, dz) || 1; streak(e.x, e.z, dx / l, dz / l, 0x9ff5c0, l, 0.18); ring(e.tx, e.tz, 0x8999e8, 0.3, 1.4, 0.25, 1.0, 0.9); burst(e.tx, 1.4, e.tz, [0x8999e8, 0x9ff5c0, 0xffffff], 4, 3, 0.14, 'note'); flash(e.tx, 1.5, e.tz, 0xffffff, 2, 0.14); beep(147, 0.12, 'sine', 0.05, 73); break; }
      case 'sun': { const hs = S.heroes[hi(e.eid)]; flashDom('sun', 380); for (const f of S.byTeam[1 - hs.team]) if (f.alive) { ring(f.x, f.z, 0xffd23f, 0.4, 2.2, 0.4, 0.3, 0.9); pillar(f.x, f.z, 0xffe066, 0.8, 9, 0.4); flash(f.x, 3, f.z, 0xffffff, 3, 0.2); burst(f.x, 3.2, f.z, [0xffe066, 0xff9a3d], 4, 2, 0.14); } beep(660 + e.i * 110, 0.3, 'sine', 0.05, 990 + e.i * 110); break; }
      case 'sprinkle': disc(e.x, e.z, 0x8fe8ff, e.r, e.end ? 0.6 : 0.4, 0.45); ring(e.x, e.z, 0xb8f23a, 0.4, e.r, 0.3, 0.3, 0.95); burst(e.x, 1.2, e.z, [0x8fe8ff, 0xffffff, 0xff7fb6, 0xffd23f], e.end ? 14 : 9, 5, 0.15); popText(e.x, 3.4, e.z, e.end ? '깜짝!' : '쪼르륵!', '#d4ff7a', 18); beep(900, 0.16, 'sine', 0.04, 1500); break;
      case 'zoneEnd': ring(e.x, e.z, 0xffffff, 0.6, e.r, 0.35, 0.4, 0.95); ring(e.x, e.z, 0xa46bff, 0.4, e.r * 1.1, 0.5, 0.25, 0.9); burst(e.x, 1.2, e.z, [0xa46bff, 0xe4d2ff, 0xffd23f], 18, 7, 0.2); popText(e.x, 4.2, e.z, '팡!', '#e4d2ff', 30); shake(0.4); beep(220, 0.25, 'triangle', 0.08, 880); break;
      case 'heal': popText(e.x + (TG.fr() - 0.5), 3.8, e.z, '+' + e.amt, '#9dffb8', 17); break;
      case 'break': { buildCrates(); for (const [c, r] of e.cells) { const [x, z] = cellC(c, r); burst(x, 0.8, z, [0xc98a4a, 0xa8682e, 0xe6c08a], 7, 5, 0.26); } shake(0.35); beep(150, 0.18, 'square', 0.06, 70); if (!onEvent.brk) { onEvent.brk = true; banner('상자가 부서졌어요! 길이 열렸어요', '#ffe9a0'); } break; }
      case 'pad': { const i = hi(e.eid); ring(e.x, e.z, 0x2fc4c9, 0.5, 2.4, 0.35, 0.2, 0.95); burst(e.x, 0.5, e.z, [0x2fc4c9, 0xffffff], 6, 4, 0.14); if (i === 0) { popText(e.x, 4, e.z, '슝~!', '#aef5f7', 24); beep(300, 0.5, 'sine', 0.06, 1200); } else beep(300, 0.3, 'sine', 0.015, 900); break; }
      case 'padLand': ring(e.x, e.z, 0x2fc4c9, 0.4, 1.8, 0.3, 0.2, 0.9); burst(e.x, 0.3, e.z, [0xffffff, 0xc98a62], 5, 3, 0.12); if (hi(e.eid) === 0) shake(0.15); break;
      case 'can': ring(e.x, e.z, 0x7dffb0, 0.4, 2.2, 0.5, 0.2, 0.9); beep(784, 0.1, 'sine', 0.025, 1175); break;
      case 'canPick': { const i = hi(e.eid); ring(e.x, e.z, 0x7dffb0, 0.5, 3, 0.4, 0.4, 0.95); burst(e.x, 1.2, e.z, [0x7dffb0, 0xffe066, 0xffffff], 10, 5, 0.16); popText(e.x, 4.2, e.z, '⚡ 빨라졌다!', '#9dffb8', 20); if (i === 0) { banner('에너지 캔! 6초 동안 빠르게 ⚡', '#9dffb8'); flashDom('good', 250); beep(659, 0.1, 'square', 0.05, 1318); setTimeout(() => beep(988, 0.15, 'square', 0.05, 1976), 100); } break; }
      case 'land': flash(e.x, 1.2, e.z, 0xffffff, 5, 0.2); pillar(e.x, e.z, 0xff9a3d, 1.2, 6, 0.4); shake(0.45); burst(e.x, 0.6, e.z, [0xff9a3d, 0xc98a62], 10, 6, 0.16); ring(e.x, e.z, 0xff7a2e, 0.6, e.r, 0.45, 0.2, 0.9); disc(e.x, e.z, 0xffd966, e.r, 0.4, 0.4); beep(160, 0.2, 'square', 0.05, 90); break;
      case 'bwarn': { // 보스전: 바닥 예고(테두리 + 안에서 차오르는 색). 다 차면 터짐
        const w = { t: 0, dur: e.dur, g: new T.Group() }; const mk = (geo, op) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xff7a2e, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; return m; };
        if (e.t === 'l') { const L = e.len, Wd = e.w; const o = mk(new T.PlaneGeometry(Wd, L), 0.22), f = mk(new T.PlaneGeometry(Wd, L), 0.3); f.geometry.translate(0, L / 2, 0); o.geometry.translate(0, L / 2, 0); const piv = new T.Group(); piv.add(o); piv.add(f); piv.rotation.y = Math.atan2(e.dx, e.dz) + Math.PI; w.g.add(piv); w.fill = f; w.g.position.set(e.x, 0.06, e.z); f.scale.set(1, 0.02, 1); w.fill = { scale: { setScalar: (k) => f.scale.set(1, k, 1) }, material: f.material }; w.own = [o, f]; }
        else { const o = mk(new T.RingGeometry(e.r - 0.18, e.r, 48), 0.95), bg = mk(new T.CircleGeometry(e.r, 48), 0.16), f = mk(new T.CircleGeometry(e.r, 48), 0.3); w.g.add(bg); w.g.add(o); w.g.add(f); w.fill = f; w.g.position.set(e.x, 0.06, e.z); w.own = [o, bg, f]; }
        scene.add(w.g); warnV.push(w); if (!onEvent.warnSay) { onEvent.warnSay = true; banner('주황색 바닥은 피해요!', '#ffd0a0'); } beep(520, 0.12, 'triangle', 0.03, 380); break; }
      case 'bfire': { ring(e.x, e.z, 0xff7a2e, 0.4, e.r, 0.3, 0.3, 0.95); ring(e.x, e.z, 0xffffff, 0.3, e.r * 0.8, 0.22, 0.6, 0.8); burst(e.x, 0.8, e.z, [0x8a7bb8, 0xffffff, 0xff9a3d], e.t === 'o' ? 16 : 9, 6, 0.2); disc(e.x, e.z, 0x8a7bb8, e.r, 0.5, 0.3); shake(e.n ? 0.4 : 0.22); thud(e.n ? 1.3 : 0.8); beep(120, 0.2, 'sine', 0.06, 55); break; }
      case 'bdash': streak(e.x, e.z, e.dx, e.dz, 0xb48cff, e.len, 0.4); shake(0.4); smp('sfx_wave', 0.6, 0.6, 0.1); beep(180, 0.35, 'sawtooth', 0.04, 80); break;
      case 'bstop': ring(e.x, e.z, 0xb48cff, 0.6, 4, 0.35, 0.3, 0.9); shake(0.3); thud(1); break;
      case 'bsafe': popText(e.x + (TG.fr() - 0.5) * 2, 6, e.z, '방패!', '#9fe6ff', 20); beep(900, 0.06, 'sine', 0.03, 1200); break;
      case 'bshield': { hype(); for (const [x, z] of e.plates) { const m = new T.Mesh(new T.RingGeometry(1.0, 1.5, 40), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.08, z); scene.add(m); plateV.push(m); pillar(x, z, 0xffd23f, 1.2, 9, 0.9); ring(x, z, 0xffffff, 0.5, 3, 0.6, 0.3, 0.9); }
        ultSay('방패!', '#2aa9d8'); banner('노란 발판 두 곳을 둘이 함께 밟아요! (한 곳은 내가!)', '#ffe066'); smp('sfx_big', 0.8, 0.8, 0.2); shake(0.4); duck(0.4, 0.8); vib('shield', [40, 40, 40]); break; }
      case 'bbreak': { hype(); plateV.forEach((m) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); plateV.length = 0; warnV.forEach((w) => warnDrop(w)); warnV.length = 0;
        ultSay('방패 깨짐! 지금이야!', '#ff9a1f'); banner('보스가 기절했어요! 다 같이 쳐요!', '#ffe066'); burst(e.x, 3, e.z, [0x7fe9ff, 0xffffff, 0xffe066], 30, 10, 0.26, 'star'); ring(e.x, e.z, 0x7fe9ff, 1, 9, 0.6, 0.4, 0.95); flashDom('good', 320); feel.freeze = 0.12; feel.zoom = 0.7; smp('sfx_pop', 0.8, 1, 0.1); smp('sfx_big', 1.2, 0.8, 0.1); thud(1.4); shake(0.5); duck(0.4, 0.8); vib('break', [30, 30, 30, 30, 90]); break; }
      case 'bwake': banner('보스가 다시 일어났어요!', '#ffd0d8'); ring(e.x, e.z, 0xb48cff, 0.6, 6, 0.5, 0.3, 0.9); break;
      case 'over': running = false; feel.slow = 0;
        if (e.win === 0 || e.win === 1) { const w = e.win === 0; flashDom(w ? 'good' : 'hurt', w ? 420 : 260); clearTimeout(ultSay.pend); ultSay(w ? '다 같이 깼다!' : '아쉬워요!', w ? '#ff9a1f' : '#5b6ea8'); smp('sfx_big', w ? 1.15 : 0.7, 0.9, 0.2); if (w) smp('sfx_pop', 1, 0.8, 0.1); thud(1.4); duck(0.35, 1.0); vib('over', w ? [40, 40, 40, 40, 120] : [90]); }
        if (e.why === 'spk') for (const v of spkV) if (v.sp.hp <= 0) { for (let k = 0; k < 3; k++) setTimeout(() => burst(v.sp.x, 2, v.sp.z, CONF, 18, 8, 0.26), k * 160); ring(v.sp.x, v.sp.z, 0xffffff, 1, 9, 0.8, 0.5, 0.9); shake(0.8); beep(90, 0.6, 'sawtooth', 0.09, 40); }
        if (e.win === 0) { for (let k = 0; k < 4; k++) setTimeout(() => burst(S.heroes[0].x + (TG.fr() - 0.5) * 8, 3, S.heroes[0].z + (TG.fr() - 0.5) * 5, CONF, 16, 7, 0.22), k * 220); beep(523, 0.15, 'triangle', 0.07); setTimeout(() => beep(659, 0.15, 'triangle', 0.07), 150); setTimeout(() => beep(784, 0.15, 'triangle', 0.07), 300); setTimeout(() => beep(1046, 0.4, 'triangle', 0.08), 450); } if (e.win === 0 && S.boss) { const b = S.boss; for (let k = 0; k < 4; k++) setTimeout(() => burst(b.x + (TG.fr() - 0.5) * 3, 2.5, b.z + (TG.fr() - 0.5) * 3, CONF, 22, 9, 0.26, 'star'), k * 150); ring(b.x, b.z, 0xffffff, 1, 10, 0.8, 0.5, 0.9); }
        if (e.win === 0) { startParty(e.win); const s0 = S; setTimeout(() => { if (S === s0) showEnd(); }, 4200); } else { const s0 = S; setTimeout(() => { if (S === s0) showEnd(); }, 1800); } if (netRun) netSubmit(); break;
    }
  }
  let hypeT = 0; function hype() { hypeT = 1.5; }

  // ───────── 조작 ─────────
  // PC: WASD 이동 · 마우스 조준 + 왼쪽 클릭 공격(누르고 있으면 계속) · 스페이스/J 자동 조준 공격 · 오른쪽 클릭/E/K 필살기
  // 터치: 왼쪽 화면 끌어 이동 · 공격 버튼 톡(자동 조준) 또는 끌어서 조준 후 놓기(멀리 끌수록 멀리 던짐) · 필살기 버튼도 같음
  const keys = {}; let joy = { on: false, x: 0, y: 0 };
  const ctl = { mouse: false, mx: 0, my: 0, down: false, fireQ: null, ultQ: null, aiming: null };
  const ultRange = () => (S ? S.heroes[0].P.ult.range || 8 : 8);
  addEventListener('keydown', (e) => { keys[e.code] = true; if ((e.code === 'KeyK' || e.code === 'KeyE') && running) ctl.ultQ = mouseAim(ultRange()) || [0, 0, 1]; if (e.code === 'Space' && running) e.preventDefault(); });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ctl.mouse = true; ctl.mx = e.clientX; ctl.my = e.clientY; } });
  function onCanvasDown(e) { if (e.pointerType !== 'mouse' || !running) return; ctl.mouse = true; ctl.mx = e.clientX; ctl.my = e.clientY; if (e.button === 2) ctl.ultQ = mouseAim(ultRange()) || [0, 0, 1]; else ctl.down = true; }
  addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && e.button !== 2) ctl.down = false; });
  addEventListener('contextmenu', (e) => { if (running) e.preventDefault(); });
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(), ndc = new T.Vector2();
  function mouseAim(range) {
    if (!ctl.mouse || !S || !cam) return null;
    ndc.set((ctl.mx / R().w) * 2 - 1, -(ctl.my / R().h) * 2 + 1); ray.setFromCamera(ndc, cam);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    const me = S.heroes[0], dx = hit.x - me.x, dz = hit.z - me.z, l = Math.sqrt(dx * dx + dz * dz); if (l < 0.3) return null; return [dx / l, dz / l, TG.clamp(l / (range || 8), 0.15, 1)];
  }
  function stick(btn, kind) {
    let pid = null, ox = 0, oy = 0, moved = false;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!running) return; pid = e.pointerId; ox = e.clientX; oy = e.clientY; moved = false; btn.setPointerCapture(pid); ctl.aiming = { kind, dx: 0, dz: 0, ad: 1 }; if (kind === 'fire') ctl.hold = true; });
    btn.addEventListener('pointermove', (e) => { if (e.pointerId !== pid || !ctl.aiming) return; const dx = e.clientX - ox, dy = e.clientY - oy, l = Math.sqrt(dx * dx + dy * dy); if (l > 16) { moved = true; ctl.aiming.dx = dx / l; ctl.aiming.dz = dy / l; ctl.aiming.ad = TG.clamp((l - 10) / 75, 0.15, 1); if (kind === 'fire') ctl.hold = false; } });
    const up = (e) => { if (e.pointerId !== pid) return; pid = null; const a = ctl.aiming; ctl.aiming = null; ctl.hold = false;
      const dir = moved && a ? [a.dx, a.dz, a.ad] : [0, 0, 1]; if (kind === 'fire') ctl.fireQ = dir; else ctl.ultQ = dir; };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
  }
  stick($('bAtk'), 'fire'); stick($('bUlt'), 'ult');
  { // 왼쪽 끌기 = 이동 (터치)
    const J = $('joy'), K = $('knob'); let ox = 0, oy = 0, pid = null;
    if (TG.isTouch) J.style.display = 'block';
    J.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { onCanvasDown(e); return; } pid = e.pointerId; ox = e.clientX; oy = e.clientY; joy.on = true; joy.x = joy.y = 0; K.style.display = 'block'; K.style.left = ox + 'px'; K.style.top = oy + 'px'; J.setPointerCapture(pid); });
    J.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.sqrt(dx * dx + dy * dy), m = 55; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = dy / m; K.style.left = ox + dx + 'px'; K.style.top = oy + dy + 'px'; });
    const end = (e) => { if (e.pointerId !== pid) return; joy.on = false; joy.x = joy.y = 0; K.style.display = 'none'; pid = null; };
    J.addEventListener('pointerup', end); J.addEventListener('pointercancel', end);
  }
  const qz = (v) => Math.round(v * 100) / 100;
  function myInput() {
    let mx = 0, mz = 0;
    if (keys.ArrowLeft || keys.KeyA) mx -= 1; if (keys.ArrowRight || keys.KeyD) mx += 1;
    if (keys.ArrowUp || keys.KeyW) mz -= 1; if (keys.ArrowDown || keys.KeyS) mz += 1;
    if (joy.on && (Math.abs(joy.x) > 0.15 || Math.abs(joy.y) > 0.15)) { mx = joy.x; mz = joy.y; }
    const l = Math.sqrt(mx * mx + mz * mz); if (l > 1) { mx /= l; mz /= l; }
    const inp = { mx: qz(mx), mz: qz(mz), ax: 0, az: 0, ad: 1, fire: false, ult: false }, me = S.heroes[0];
    if (ctl.ultQ) { inp.ult = true; inp.ax = qz(ctl.ultQ[0]); inp.az = qz(ctl.ultQ[1]); inp.ad = qz(ctl.ultQ[2] == null ? 1 : ctl.ultQ[2]); ctl.ultQ = null; if (me.alive && me.ult < 100 && !myInput.dryU) { myInput.dryU = true; bump('bUlt'); setTimeout(() => { myInput.dryU = false; }, 350); } return inp; }
    let f = ctl.fireQ; ctl.fireQ = null;
    if (!f && ctl.down) f = mouseAim(me.P.atk.range) || [0, 0, 1];
    if (!f && (keys.Space || keys.KeyJ || ctl.hold)) f = [0, 0, 1];
    if (f) { inp.fire = true; inp.ax = qz(f[0]); inp.az = qz(f[1]); inp.ad = qz(f[2] == null ? 1 : f[2]); if (me.alive && me.ammo < 1 && !myInput.dry) { myInput.dry = true; bump('bAtk'); beep(140, 0.05, 'square', 0.03); setTimeout(() => { myInput.dry = false; }, 350); } }
    return inp;
  }

  // ───────── 판 ─────────
  const rec = [];
  function drop(m) { scene.remove(m); m.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  function clearViews() {
    const wipe = (m) => { scene.remove(m); m.traverse((o) => { if (o.skeleton && o.skeleton.dispose) o.skeleton.dispose(); if (o.geometry) o.geometry.dispose(); const ms = o.material && !o.userData.isOutline ? (Array.isArray(o.material) ? o.material : [o.material]) : []; /* 외곽선 재질은 앱 전체가 같이 씀 → 안 지움 */ for (const k of ms) { if (k.map && k.map.dispose) k.map.dispose(); } }); }; // 재질 자체는 안 지움: 지우면 같은 셰이더를 판마다 다시 만들어 폰에서 버벅임
    for (const v of heroV) if (v) { if (v.mixer) { v.mixer.stopAllAction(); if (v.model) v.mixer.uncacheRoot(v.model); } wipe(v.root); v.label.remove(); } heroV.length = 0;
    for (const v of noteV.values()) { scene.remove(v.s); scene.remove(v.sh); if (v.s.material) v.s.material.dispose(); if (v.sh.geometry) v.sh.geometry.dispose(); if (v.sh.material) v.sh.material.dispose(); } noteV.clear();
    for (const k of ['shots', 'lobs', 'zones']) if (sync[k]) { for (const m of sync[k].values()) drop(m); sync[k].clear(); }
    const f = $('feed'); if (f) f.innerHTML = '';
  }
  // ───────── 순위 대전 1단계(12-11 설계: 공성전_온라인랭킹_설계.md) — 봇과 하되 서버 시드로 시작 → 기록 제출 → 맥미니 검산 → 음표 점수 ─────────
  //   서버 주소(js/net_config.js)가 비어 있으면 단추도 안 보이고 아무 일도 안 함(지금 = 꺼짐). 로그인은 광장 순위판에서(같은 기기 저장 토큰을 같이 씀)
  const NET = null; /* 보스전: 순위 서버로 아무것도 안 보냄(7차 검토1) */ let netRun = null, runDiff = 1;
  const rankOK = () => !!(NET && NET.active() && !AUTO_ME);
  function netLine(t, cls) { const el = $('endNet'); if (!el) return; el.textContent = t || ''; el.className = cls || ''; el.style.display = t ? 'block' : 'none'; }
  function netShow(r) { // 서버 답: { status: ok|rejected|pending, pvp: { delta, score, place, capped } }
    if (!r || r.status === 'pending') return netLine('기록 확인 중… 조금만 기다려요', 'wait');
    if (r.status === 'rejected') return netLine('이 판은 순위에 올릴 수 없었어요.', 'bad');
    const p = r.pvp || {}; netLine('음표 점수 ' + (p.delta > 0 ? '+' : '') + (p.delta | 0) + (p.score != null ? ' → ' + p.score + '점' : '') + (p.place ? ' · ' + p.place + '위' : '') + (p.capped ? ' (오늘 봇 대전 점수는 다 받았어요)' : ''), p.delta > 0 ? 'good' : 'wait');
  }
  function netPoll(id, n) { if (n >= 7) return; setTimeout(async () => { if (!netRun || netRun.id !== id) return; try { const j = await NET.call('GET', '/api/ez/runs/status?ids=' + encodeURIComponent(id)), r = (j.runs || []).find((x) => x.id === id); if (r && r.status !== 'pending') return netShow(r); } catch (e) { /* 다음에 */ } netPoll(id, n + 1); }, Math.min(40000, 4000 * Math.pow(2, n))); }
  async function netSubmit() { // 판 끝: 내 입력 기록 + 결과(서버는 결과를 안 믿고 기록을 다시 돌려 확정)
    const run = netRun; if (!run || run.sent || !S || S.seed !== run.seed) return; run.sent = true; netLine('기록 보내는 중…', 'wait');
    const body = { runId: run.id, rec: { kind: 'pvp_bot', v: BS.V, seed: run.seed, heroes: run.heroes, map: run.map, mode: 'notes', diff: run.diff, in: rec.slice() }, result: { win: S.win, why: S.why, steps: S.step, hash: BS.hash(S), notes: [BS.teamNotes(S, 0), BS.teamNotes(S, 1)], score: S.score.slice() } };
    for (let k = 0; k < 3; k++) { try { const j = await NET.call('POST', '/api/ez/runs', body); if (netRun !== run) return; netShow(j && j.status ? j : { status: 'pending' }); if (!j || !j.status || j.status === 'pending') netPoll(run.id, 0); return; }
      catch (e) { if (netRun !== run) return; if (e.status === 401) return netLine('로그인이 풀렸어요. 광장 순위판에서 다시 로그인해 주세요.', 'bad'); if (e.status === 409) { netShow({ status: 'pending' }); netPoll(run.id, 0); return; } if (e.status && e.status < 500) return netShow({ status: 'rejected' }); await new Promise((ok) => setTimeout(ok, 2500 * (k + 1))); } }
    if (netRun === run) netLine('보내지 못했어요. 이 판은 점수에 안 들어가요.', 'bad');
  }
  async function netStart() { // 서버가 시드·맵·캐릭터·세기를 정해 줌(기기가 고르면 쉬운 판만 골라 올릴 수 있으니)
    const j = await Promise.race([NET.call('POST', '/api/ez/runs/start', { mode: 'pvp_bot', size: pick.mode === 2 ? 3 : 1, me: pick.me, v: BS.V }), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 8000))]); // 답이 없으면 8초 뒤 연습 판으로
    if (!j || !j.runId || j.v !== BS.V || !Array.isArray(j.heroes) || j.heroes.length !== (pick.mode === 2 ? 6 : 2) || j.heroes[0] !== pick.me || j.heroes.some((id) => !BS.HERO[id]) || !BS.MAPS[j.map]) throw new Error('bad_run');
    return { id: j.runId, seed: j.seed >>> 0, heroes: j.heroes.slice(), map: j.map, diff: j.diff === 0 || j.diff === 2 ? j.diff : 1, left: j.left };
  }
  function start() {
    if (start.busy) return;
    $('start').style.display = 'none'; $('end').style.display = 'none'; netRun = null; netLine('');
    if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } smpInit(); // 누른 순간에 만들어야 소리가 남(순위 대전 갈래 포함)
    if (pick.rank === '1' && rankOK()) { // 순위 대전: 서버 표를 받아 그 판으로. 못 받으면 연습 판으로(알림)
      start.busy = true; $('loading').style.display = 'flex'; $('ldp').textContent = '순위 대전 준비 중…';
      netStart().then((run) => Promise.all(run.heroes.filter((v, i, a) => a.indexOf(v) === i).map((id) => TG.M.ensure(TG.HEROES[id].model).catch(() => 0))).then(() => { start.busy = false; $('loading').style.display = 'none'; netRun = run; pick.game = 'notes'; begin(run.seed, run.heroes, run.map); banner('순위 대전! 음표 점수가 걸렸어요 ♪', '#ffe066'); }))
        .catch(() => { start.busy = false; netRun = null; pick.rank = '0'; paintRank(); banner('순위 대전에 연결하지 못했어요. 연습 판으로 해요!', '#ffd0d8'); start(); });
      return;
    }
    if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    const seed = TG.Q.seed || ((Date.now() % 1000000) + 1);
    const rnd = (ex) => { const L = BS.IDS.filter((i) => ex.indexOf(i) < 0); return L[Math.floor(TG.fr() * L.length) % L.length]; };
    const bot = pick.bot === 'rand' ? rnd([pick.me]) : pick.bot;
    let hs = [pick.me, bot]; { const used = [pick.me, bot]; hs.push(rnd(used)); } // 보스전: 나 + 동료 둘
    if (0) { const used = [pick.me, bot], nx = () => { const c = rnd(used); used.push(c); return c; }, m1 = nx(), f1 = nx(), m2 = nx(), f2 = nx(); hs = [pick.me, bot, m1, f1, m2, f2]; } // 12-11 검토2: 여섯 명 모두 다른 캐릭터
    const tq = q.get('team'); if (tq) { const L = tq.split(',').filter((i) => BS.HERO[i]); if (L.length === 3) hs = L; }
    const map = 'bossroom';
    start.busy = true; $('loading').style.display = 'flex'; $('ldp').textContent = '캐릭터 부르는 중…';
    Promise.all(hs.filter((v, i, a) => a.indexOf(v) === i).map((id) => TG.M.ensure(TG.HEROES[id].model).catch(() => 0))).then(() => { start.busy = false; $('loading').style.display = 'none'; begin(seed, hs, map); });
  }
  function begin(seed, hs, map) {
    partyOff(); clearViews(); prevOff();
    runDiff = netRun ? netRun.diff : pick.diff;
    S = BS.create({ seed, heroes: hs, map, mode: 'boss' }); if (CX()) CX().reset(); plateV.forEach((m) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); plateV.length = 0; warnV.forEach((w) => warnDrop(w)); warnV.length = 0;
    rec.length = 0; rec.seed = seed; rec.heroes = hs; rec.map = map; rec.mode = pick.game;
    stat = hs.map(() => ({ dmg: 0, pops: 0, notes: 0, streak: 0 })); firstPop = false; onEvent.brk = false; onEvent.warnT = 0; onEvent.mshTip = 0; onEvent.mwTip = 0;
    buildArena();
    for (let i = 0; i < S.heroes.length; i++) heroV[i] = heroView(S.heroes[i]);
    const spk = S.mode === 'spk', me = S.heroes[0];
    $('proto').textContent = '시험판 · 같이 깨는 보스전';
    $('bAtk').style.background = 'radial-gradient(circle at 50% 35%,#ffffffaa,' + HCSS(me.id) + ' 70%)'; $('ultFill').style.background = 'linear-gradient(0deg,' + HCSS(me.id) + ',#fff6b0)'; $('mename').style.color = HCSS(me.id);
    $('meFace').style.background = HCSS(me.id) + " url('assets/cards/ch_" + me.id + "_0_0.webp') 50% 10% / 215% auto no-repeat";
    $('mename').textContent = HN(me.id); $('ultName').textContent = me.P.ultN; $('atkName').textContent = me.P.atkN;
    $('goal').textContent = '다 같이 「큰 침묵 안개」를 깨자!';
    document.querySelectorAll('#top .nc').forEach((n, i) => { n.textContent = i ? '☁' : '🙂'; }); $('mynote').style.display = 'none';
    camT.set(me.x, 0, 0);
    feel.freeze = feel.slow = feel.shake = feel.zoom = 0; // 5차 검토: 지난 판 끝의 확대·흔들림이 새 판으로 넘어오지 않게
    running = true; acc = 0; musicInit(); if (MU) MU.step = 0;
    banner('보스가 보는 친구가 끌고, 나머지는 등 뒤 ★ 약점을 쳐요!', '#ffe066');
    window.BRAWL.S = S;
  }
  function showEnd() {
    const w = S.win, spk = true, me = stat[0];
    $('endT').textContent = w === 0 ? '다 같이 깼다! 🎉' : '아쉬워요! 다시 해 볼까요?';
    const a = BS.teamNotes(S, 0), b = BS.teamNotes(S, 1);
    const why = S.boss ? (S.why === 'boss' ? '셋이 힘을 모아 「큰 침묵 안개」를 깼어요!' : S.why === 'down' ? '모두 쓰러졌어요. 쓰러진 친구 곁에 가면 빨리 일어나요!' : '시간이 다 됐어요. 등 뒤 ★ 약점을 노려 봐요!') : S.why === 'notes' ? (w === 0 ? '음표 ' + BS.NOTE.win + '개를 들고 끝까지 버텼어요!' : '상대가 음표를 들고 끝까지 버텼어요.') : S.why === 'spk' ? (w === 0 ? '상대 스피커를 껐어요!' : w === 1 ? '우리 스피커가 꺼졌어요.' : '두 스피커가 같이 꺼졌어요!') : spk ? '시간 끝! 스피커가 더 많이 남은 쪽이 이겨요.' : w < 0 ? '시간 끝! 음표 수가 똑같아요.' : '시간 끝! 음표를 많이 가진 쪽이 이겨요.';
    // 이번 판 으뜸(MVP): 피해 + 퐁 × 40 + 음표 × 15
    let mvp = -1, ms = -1; stat.forEach((s, i) => { if (w >= 0 && S.heroes[i].team !== w) return; const sc = s.dmg + s.pops * 40 + s.notes * 15; if (sc > ms) { ms = sc; mvp = i; } });
    const mh = mvp >= 0 ? S.heroes[mvp] : null;
    $('endD').innerHTML = why + '<br>' + '보스 체력 ' + Math.ceil((100 * S.boss.hp) / S.boss.max) + '% · 쓰러진 횟수 ' + S.score[1] + ' · ' + TG.fmtTime(S.t) +
      (mh ? '<span class="mvp"><img src="assets/cards/ch_' + mh.id + '_0_0.webp" alt=""><span><small>이번 판 으뜸</small><b>' + HN(mh.id) + (mvp === 0 ? ' (나!)' : mh.team === 0 ? ' (우리 편)' : ' (상대)') + '</b></span></span>' : '') +
      '<span class="my">내 기록 — 맞힌 소리 ' + me.dmg + ' · 퐁 터뜨린 안개 ' + (me.mobs || 0) + '</span>' +
      (q.has('dev') ? '<br><small style="color:#aaa">v' + BS.V + ' · 판 지문 ' + BS.hash(S) + '</small>' : '');
    $('end').classList.toggle('party', !!party); $('end').style.display = 'flex';
    if (netRun) netSubmit();
    if (0) { const rp = BS.replay({ seed: rec.seed, heroes: rec.heroes, map: rec.map, mode: rec.mode, diff: runDiff, in: rec.slice() }), same = rp.ok && rp.hash === BS.hash(S) && rp.win === S.win; window.BRAWL.replayCheck = { same, rp, hash: BS.hash(S), n: rec.length }; $('endD').insertAdjacentHTML('beforeend', '<br><small style="color:' + (same ? '#9dffb8' : '#ff9aa8') + '">다시 돌리기 ' + (same ? '일치' : '불일치 ' + (rp.bad || '')) + ' · 기록 ' + rec.length + '줄</small>'); }
    const v = heroV[0]; if (v && w === 0 && !party && (v.act.victory || v.act.cheer)) (v.act.victory || v.act.cheer).reset().play();
  }

  // ───────── 그리기 맞추기 ─────────
  const camT = new T.Vector3(), tv = new T.Vector3();
  // 화면 거리: 가까이(기본) · 보통 · 멀리 — 오른쪽 돋보기 버튼 / PC 는 마우스 휠
  const ZOOMS = [0.88, 1.06, 1.3], ZNAME = ['가까이', '보통', '멀리']; let zoomI = 0, zoomK = 1;
  try { const z = +localStorage.getItem('tg_pvp_zoom'); if (z >= 0 && z < 3) zoomI = z | 0; } catch (e) {}
  function setZoom(i) { zoomI = TG.clamp(i, 0, 2); const b = $('zoomBtn'); if (b) b.innerHTML = '🔍<small>' + ZNAME[zoomI] + '</small>'; try { localStorage.setItem('tg_pvp_zoom', zoomI); } catch (e) {} }
  addEventListener('wheel', (e) => { if (running) setZoom(zoomI + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
  function place(el, x, y, z) {
    tv.set(x, y, z).project(cam);
    if (tv.z > 1 || tv.x < -1.2 || tv.x > 1.2) { el.style.display = 'none'; return; }
    el.style.display = ''; el.style.left = ((tv.x + 1) / 2) * R().w + 'px'; el.style.top = ((1 - tv.y) / 2) * R().h + 'px';
  }
  function sweepSet(map, live, make, upd) { // sim 목록 ↔ 화면 물체 맞추기
    const seen = new Set();
    for (const o of live) { seen.add(o.eid); let m = map.get(o.eid); if (!m) { m = make(o); scene.add(m); map.set(o.eid, m); } upd(o, m); }
    for (const [eid, m] of map) if (!seen.has(eid)) { drop(m); map.delete(eid); }
  }
  function sync(dt) {
    curCell = 'sparkle';
    const now = performance.now() / 1000, me = S.heroes[0];
    if (!sync.shots) { sync.shots = new Map(); sync.lobs = new Map(); sync.zones = new Map(); }
    // 날아가는 소리(캐릭터마다 모양이 다름)
    sweepSet(sync.shots, CX() ? [] : S.shots.filter((s) => !s.arc), (s) => {
      const st = ST(s.hero), wv = !!s.ride, fast = s.spd >= 30, col = s.ride ? 0xff7a2e : s.strong ? st.out : st.in;
      const geo = wv ? new T.SphereGeometry(s.strong ? 0.6 : 0.42, 14, 10) : fast ? new T.BoxGeometry(1.5, 0.2, 0.2) : new T.SphereGeometry(Math.max(0.26, s.r * 0.9), 12, 8);
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col }));
      const halo = new T.Mesh(new T.RingGeometry(0.45, 0.7, 24), new T.MeshBasicMaterial({ color: s.strong ? 0xff9a3d : s.team === 0 ? 0x9fe6ff : 0xffb3c0, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false }));
      halo.rotation.x = -Math.PI / 2; if (wv) halo.scale.set(2.2, 1.2, 1); else halo.scale.setScalar(Math.max(0.8, s.r * 2.6)); halo.material.color.set(wv ? 0xff9a3d : st.out); m.add(halo); m.userData.wv = wv || fast; m.userData.tw = s.homing ? 0.3 : s.bounce ? 0.24 : wv ? 0.26 : 0.17;
      return m;
    }, (s, m) => {
      m.userData.tr = (m.userData.tr || 0) + dt; if (m.userData.tr > 0.035) { m.userData.tr = 0; const d = new T.Mesh(new T.SphereGeometry(m.userData.tw, 6, 5), new T.MeshBasicMaterial({ color: m.material.color, transparent: true, opacity: 0.55, depthWrite: false })); d.position.copy(m.position); scene.add(d); fx.push({ m: d, t: 0, dur: s.homing ? 0.4 : 0.22, up: (k) => { d.material.opacity = 0.55 * (1 - k); d.scale.setScalar(1 - k * 0.6); } }); }
      if (TG.fr() < 0.55) { const st = ST(s.hero); sparks(s.x - s.dx * 0.5, s.ride ? 0.7 : 1.1, s.z - s.dz * 0.5, [st.in, st.out], 1, 0.5, s.strong ? 0.6 : 0.4, s.ride ? 'note' : st.cell || 'sparkle'); }
      m.position.set(s.x, s.homing ? 0.9 + Math.sin(now * 18) * 0.25 : s.hero === 'rogun' ? 0.7 + Math.abs(Math.sin(now * 9)) * 0.8 : s.hero === 'annaconda' ? 1.0 + Math.sin(now * 22) * 0.2 : 1.3, s.z);
      if (m.userData.wv) m.rotation.y = -Math.atan2(s.dz, s.dx) + (s.ride ? Math.PI / 2 : 0); else m.children[0].rotation.z += dt * 10;
    });
    // 던진 것(북·물풍선·물통): 포물선 + 떨어질 자리
    sweepSet(sync.lobs, S.lobs, (b) => {
      const star = b.kind === 'star', c = star ? { in: 0xffe066 } : ST(b.hero), g = new T.Group(), ball = new T.Mesh(star ? new T.OctahedronGeometry(0.6) : new T.SphereGeometry(b.big ? 0.75 : 0.42, 12, 10), new T.MeshBasicMaterial({ color: c.in }));
      const tg = new T.Mesh(new T.RingGeometry(0.9, 1, 40), new T.MeshBasicMaterial({ color: star ? 0xffd23f : b.team === 0 ? 0xffffff : 0xff9ac2, transparent: true, opacity: 0.85, depthWrite: false })); tg.rotation.x = -Math.PI / 2; tg.position.set(b.tx, 0.07, b.tz); tg.scale.setScalar(b.r);
      const fl = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: b.team === 0 ? 0xffffff : 0xff9ac2, transparent: true, opacity: 0.18, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(b.tx, 0.065, b.tz);
      g.add(ball); g.add(tg); g.add(fl); g.userData = { ball, tg, fl, star }; if (CX() && (star || (b.hero === 'deta' && !b.big))) ball.visible = false; return g;
    }, (b, g) => { const k = Math.min(1, b.t / b.air), u = g.userData; if (u.star) { const a = k * 6.283 * 2.4; u.ball.position.set(b.tx + Math.cos(a) * b.r * 0.9, 0.8, b.tz + Math.sin(a) * b.r * 0.9); if (TG.fr() < 0.6) burst(u.ball.position.x, 0.6, u.ball.position.z, [0xffe066, 0xf2459b], 1, 1, 0.14); } else u.ball.position.set(b.x0 + (b.tx - b.x0) * k, 1.2 + Math.sin(k * Math.PI) * (b.big ? 7 : 4.5), b.z0 + (b.tz - b.z0) * k); u.fl.scale.setScalar(b.r * k); u.tg.material.opacity = 0.55 + 0.35 * Math.sin(now * 22); });
    // 바닥에 남는 것(꽃밭·햇님)
    sweepSet(sync.zones, S.zones, (z) => {
      const sun = z.kind === 'sun', bucket = z.kind === 'bucket', col = sun ? 0xffb347 : z.kind === 'paint' ? 0xa46bff : bucket ? 0xb8f23a : 0xff8fc2, g = new T.Group();
      const d = new T.Mesh(new T.CircleGeometry(z.r, 40), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.position.y = 0.06;
      const r = new T.Mesh(new T.RingGeometry(z.r * 0.94, z.r, 48), new T.MeshBasicMaterial({ color: sun ? 0xffe066 : 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.07;
      g.add(d); g.add(r); if (bucket) { const b = new T.Mesh(new T.CylinderGeometry(0.45, 0.32, 0.7, 12), new T.MeshBasicMaterial({ color: 0x4fc3f7 })), rim = new T.Mesh(new T.CylinderGeometry(0.48, 0.48, 0.1, 12), new T.MeshBasicMaterial({ color: 0xb8f23a })); b.position.y = 0.45; rim.position.y = 0.82; g.add(b); g.add(rim); g.userData.noPt = true; d.material.opacity = 0.14; } if (sun) { const s = new T.Mesh(new T.SphereGeometry(0.9, 16, 12), new T.MeshBasicMaterial({ color: 0xffe066 })); s.position.y = 5; g.add(s); g.userData.sun = s; }
      g.position.set(z.x, 0, z.z); g.userData.d = d; g.userData.pt = 0; if (CX() && (bucket || z.kind === 'paint')) { g.children.forEach((c) => { c.visible = false; }); g.userData.noPt = true; } return g;
    }, (z, g) => { const u = g.userData; if (u.noPt) return; u.d.material.opacity = 0.22 + 0.12 * Math.sin(now * 6); if (u.sun) { u.sun.position.y = 4.6 + Math.sin(now * 3) * 0.3; u.sun.scale.setScalar(1 + 0.12 * Math.sin(now * 10)); }
      u.pt -= dt; if (u.pt <= 0) { u.pt = 0.12; const a = TG.fr() * 6.283, rr = Math.sqrt(TG.fr()) * z.r; burst(z.x + Math.cos(a) * rr, u.sun ? 3.5 : 0.3, z.z + Math.sin(a) * rr, u.sun ? [0xffe066, 0xffb347] : z.kind === 'paint' ? [0xa46bff, 0xe4d2ff, 0xffd23f] : [0xff7fb6, 0xffffff, 0xffd23f, 0x7dffb0], 1, 1.2, 0.16); } });
    // 음표
    for (const [eid, v] of noteV) {
      v.t += dt; const n = S.notes.find((o) => o.eid === eid); if (!n) continue;
      const k = Math.min(1, v.t / 0.45), x = v.fx + (n.x - v.fx) * k, z = v.fz + (n.z - v.fz) * k;
      v.s.position.set(x, 1 + Math.sin(k * Math.PI) * 2.2 + (k >= 1 ? Math.sin(now * 3 + v.ph) * 0.18 : 0), z); v.sh.position.set(x, 0.03, z);
      v.s.material.rotation = Math.sin(now * 2 + v.ph) * 0.2; if (v.gold) { const s = 2.0 + 0.2 * Math.sin(now * 8); v.s.scale.set(s, s, 1); }
    }
    // 점프대·에너지 캔·스피커
    for (const p of padV) { p.gear.rotation.y += dt * 2.5; if (p.gear.userData.outline) p.gear.userData.outline.rotation.y = p.gear.rotation.y; p.hub.rotation.y -= dt * 4; p.hub.position.y = 0.36 + 0.08 * Math.sin(now * 5); p.glow.material.opacity = 0.45 + 0.3 * Math.sin(now * 5); }
    for (const c of canV) { c.g.visible = c.c.on; if (c.c.on) { c.g.rotation.y += dt * 2.2; c.g.position.y = 1.1 + 0.2 * Math.sin(now * 3.2); } }
    mobDraw(dt, now);
    for (const v of spkV) {
      v.wob = Math.max(0, v.wob - dt); const k = v.wob * 4; v.g.rotation.z = Math.sin(now * 60) * 0.05 * k; v.g.scale.setScalar(1 + 0.04 * Math.sin(now * 8) + 0.1 * k);
      if (v.body) { const b = v.sp, want = Math.atan2(b.fx, b.fz); let d = want - v.yaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; v.yaw += d * Math.min(1, dt * 10);
        v.g.position.x += (b.x - v.g.position.x) * Math.min(1, dt * 14); v.g.position.z += (b.z - v.g.position.z) * Math.min(1, dt * 14); v.body.rotation.y = v.yaw;
        const st = b.stunT > 0; v.body.rotation.z = st ? Math.sin(now * 9) * 0.16 : 0; v.body.position.y = st ? -0.5 : Math.sin(now * 2.2) * 0.12; v.body.scale.setScalar(1 + (v.wob > 0 ? v.wob * 0.25 : 0) + (b.warn.length ? 0.04 * Math.sin(now * 18) : 0)); v.wob = Math.max(0, v.wob - dt);
        v.shield.visible = b.shield; if (b.shield) v.shield.material.opacity = 0.26 + 0.1 * Math.sin(now * 5); v.weak.rotation.z = Math.sin(now * 2.5) * 0.25; v.weak.scale.setScalar(1 + 0.1 * Math.sin(now * 6)); v.weak2.scale.setScalar(1.25 * (1 + 0.12 * Math.sin(now * 6))); v.weak.visible = v.weak2.visible = !b.shield && b.hp > 0; if (v.weak.userData.floor) { v.weak.userData.floor.visible = v.weak.visible; v.weak.userData.floor.position.y = 0.07 - v.body.position.y; }
        v.base.material.opacity = 0.5 + 0.3 * Math.sin(now * 4); v.gi.style.width = Math.max(0, (b.hp / b.max) * 100) + '%'; place(v.lab, v.g.position.x, 6.6, v.g.position.z);
        for (let i = 0; i < plateV.length; i++) { const p = S.plates[i], m = plateV[i]; if (!p) { m.visible = false; continue; } m.visible = true; m.material.color.setHex(p.on ? 0x7dffb0 : 0xffd23f); m.material.opacity = 0.6 + 0.3 * Math.sin(now * 6); m.scale.setScalar(p.on ? 1.15 : 1 + 0.08 * Math.sin(now * 5)); }
        for (let i = warnV.length - 1; i >= 0; i--) { const w = warnV[i]; w.t += dt; const k = Math.min(1, w.t / w.dur); w.fill.scale.setScalar(Math.max(0.02, k)); w.fill.material.opacity = 0.25 + 0.35 * k; if (w.t >= w.dur + 0.05) { warnDrop(w); warnV.splice(i, 1); } }
        for (let i = 0; i < S.heroes.length; i++) { const h = S.heroes[i]; let m = downV[i]; if (!h.alive && !S.over) { if (!m) { m = downV[i] = new T.Mesh(new T.RingGeometry(1.5, 2.3, 40), new T.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.7, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); } m.visible = true; m.position.set(h.x, 0.07, h.z); m.material.opacity = h.helped ? 0.95 : 0.45 + 0.3 * Math.sin(now * 5); m.scale.setScalar(h.helped ? 0.8 + 0.2 * Math.sin(now * 14) : 1);
            if (!m.sayAt || now - m.sayAt > 1.6) { m.sayAt = now; if (i !== 0) popText(h.x, 3, h.z, h.helped ? '일어나는 중!' : '도와줘!', '#9dffb8', 20); } } else if (m) m.visible = false; }
        if (b.hp <= 0 && !v.dead) { v.dead = true; v.g.visible = false; v.lab.style.visibility = 'hidden'; } continue; }
      v.base.material.opacity = 0.55 + 0.3 * Math.sin(now * 4); v.gi.style.width = Math.max(0, (v.sp.hp / v.sp.max) * 100) + '%'; place(v.lab, v.sp.x, 5.4, v.sp.z);
      if (v.sp.hp <= 0 && !v.dead) { v.dead = true; v.g.visible = false; v.lab.style.visibility = 'hidden'; }
    }
    // 캐릭터
    let meBush = false;
    for (let i = 0; i < S.heroes.length; i++) {
      const h = S.heroes[i], v = heroV[i]; if (!v) continue;
      const seen = BS.visibleTo(S, h, 0);
      v.root.visible = h.alive && seen;
      const fast = h.air ? 40 : 20; v.root.position.x += (h.x - v.root.position.x) * Math.min(1, dt * fast); v.root.position.z += (h.z - v.root.position.z) * Math.min(1, dt * fast);
      if (!h.alive) v.root.position.set(h.x, 0, h.z);
      const want = Math.atan2(h.fx, h.fz); v.yaw += TG.angDiff(v.yaw, want) * Math.min(1, dt * 16);
      if (h.danceT > 0 || h.star || (h.air && h.air.land === 'pad')) v.spin += dt * 16; else v.spin = 0;
      v.body.rotation.y = v.yaw + v.spin;
      // 공중: 점프대 · 돌진 · 낙하산
      const ak = h.air ? Math.min(1, h.air.t / h.air.dur) : 0, ah = h.air ? (h.air.land === 'pad' ? 3.4 : h.air.land === 'leap' ? 6 : 1.1) : 0; v.body.position.y = Math.sin(ak * Math.PI) * ah;
      if (h.air && h.air.land === 'leap' && !v.chute && !CX()) { const cols = [0xff5fa2, 0xffd23f, 0x46c8ff, 0x7dffb0], g = new T.Group(); for (let k = 0; k < 4; k++) { const s = new T.Mesh(new T.SphereGeometry(1.5, 8, 6, (k / 4) * 6.283, 6.283 / 4, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: cols[k], side: T.DoubleSide })); g.add(s); } g.position.y = 3.6; v.body.add(g); v.chute = g; }
      if (v.chute) v.chute.visible = !!(h.air && h.air.land === 'leap');
      // 빙글 빔
      if (h.sweep && !v.beam && !CX()) { const U = h.P.ult, g = new T.Group(), mat = new T.MeshBasicMaterial({ color: ST(h.id).out, transparent: true, opacity: 0.85, depthWrite: false }), core = new T.MeshBasicMaterial({ color: ST(h.id).in });
        for (let k = 0; k < 2; k++) { const b = new T.Mesh(new T.BoxGeometry(U.range * 2, 0.3, 0.55), mat), c2 = new T.Mesh(new T.BoxGeometry(U.range * 2, 0.34, 0.16), core); b.rotation.y = c2.rotation.y = k * Math.PI / 2; g.add(b); g.add(c2); } g.position.y = 1.2; v.root.add(g); v.beam = g; }
      if (v.beam) { v.beam.visible = !!h.sweep; if (h.sweep) v.beam.rotation.y = -(h.sweep.t / h.P.ult.dur) * 4 * Math.PI; }
      if (h.drums && !v.drumG && !CX()) { const g = new T.Group(); for (let k = 0; k < 4; k++) { const d = new T.Mesh(new T.CylinderGeometry(0.4, 0.34, 0.45, 12), new T.MeshBasicMaterial({ color: k % 2 ? 0x9ff5c0 : 0x8999e8 })), t = new T.Mesh(new T.CylinderGeometry(0.41, 0.41, 0.07, 12), new T.MeshBasicMaterial({ color: 0xfff6e0 })); t.position.y = 0.25; d.add(t); const a = (k / 4) * 6.283; d.position.set(Math.cos(a) * 2.2, 1.0, Math.sin(a) * 2.2); g.add(d); } v.root.add(g); v.drumG = g; }
      if (v.drumG) { v.drumG.visible = !!h.drums; if (h.drums) { v.drumG.rotation.y += dt * 2.4; const ph = (h.drums.t / BS.BEAT) % 1; v.drumG.position.y = 0.35 * Math.max(0, 1 - ph * 4); } }
      if (i === 0 && h.P.atk.t === 'drum' && !CX()) { // 박자 고리: 줄어들어 딱 맞을 때 누르면 「딱!」
        if (!v.beatR) { v.beatR = new T.Mesh(new T.RingGeometry(0.95, 1, 48), new T.MeshBasicMaterial({ color: 0xd6dcff, transparent: true, opacity: 0.8, depthWrite: false })); v.beatR.rotation.x = -Math.PI / 2; v.beatR.position.y = 0.07; v.root.add(v.beatR); v.beatI = new T.Mesh(new T.RingGeometry(0.96, 1, 48), new T.MeshBasicMaterial({ color: 0x8999e8, transparent: true, opacity: 0.55, depthWrite: false })); v.beatI.rotation.x = -Math.PI / 2; v.beatI.position.y = 0.065; v.beatI.scale.setScalar(h.P.atk.range); v.root.add(v.beatI); }
        const ph = (S.t / BS.BEAT) % 1, left = (1 - ph) * BS.BEAT, hot = left <= h.P.atk.win || ph < 0.08; v.beatR.scale.setScalar(h.P.atk.range * (1 + 0.55 * (1 - ph))); v.beatR.material.color.set(hot ? 0xffe066 : 0xd6dcff); v.beatR.material.opacity = hot ? 1 : 0.35 + 0.4 * ph;
      }
      if (v.mixer) {
        const target = h.moving && h.stunT <= 0 && !h.air ? 1 : 0; v.w += (target - v.w) * Math.min(1, dt * 10);
        if (v.act.run) v.act.run.setEffectiveWeight(v.w); if (v.act.idle) v.act.idle.setEffectiveWeight(1 - v.w);
        if (v.ovl) for (const o of v.ovl) o.b.quaternion.copy(o.q); if (v.headP0 && v.bones.Head) v.bones.Head.position.copy(v.headP0); // 덧칠이 쌓이지 않게 되돌린 뒤 동작을 돌림(본 게임과 같은 방법)
        v.mixer.update(dt);
        if (v.bones && CX() && !party) { if (!v.ovl) v.ovl = ['Head', 'Spine01', 'Spine02', 'RightArm', 'RightForeArm', 'LeftArm'].filter((n) => v.bones[n]).map((n) => ({ b: v.bones[n], q: new T.Quaternion() })); for (const o of v.ovl) o.q.copy(o.b.quaternion); shotPose(v, h.id, dt); }
      }
      v.flash = Math.max(0, v.flash - dt); v.kick = Math.max(0, (v.kick || 0) - dt);
      v.sq = Math.max(0, (v.sq || 0) - dt * 6); const sq = (v.kick > 0 ? 1.07 : 1) + v.sq * 0.16; v.body.scale.set(sq, (v.flash > 0 ? 0.9 : 1) - v.sq * 0.2, sq);
      v.white = Math.max(0, (v.white || 0) - dt); if (v.model && v.wOn !== (v.white > 0)) { v.wOn = v.white > 0; v.model.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material && o.material.userData && o.material.userData.flash) o.material.userData.flash.value = v.wOn ? 0.7 : 0; }); }
      if (!v.shield) { v.shield = new T.Mesh(new T.SphereGeometry(1.5, 20, 14), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false })); v.shield.position.y = 1.5; v.root.add(v.shield); }
      const prot = h.safeT > 0 || h.invT > 0; v.shield.visible = prot; if (prot) { v.shield.material.opacity = 0.18 + 0.12 * Math.sin(now * 14); v.shield.material.color.set(h.invT > 0 ? 0xffe066 : 0xffffff); }
      v.ring.material.color.set(h.slowT > 0 ? 0x5a7dff : h.hasteT > 0 ? 0x7dffb0 : TEAM[h.team].c);
      v.ring.material.opacity = h.stunT > 0 ? 0.4 + 0.4 * Math.abs(Math.sin(now * 20)) : 0.85; v.ring.scale.setScalar(h.hasteT > 0 ? 1 + 0.12 * Math.sin(now * 16) : 1);
      if (h.hasteT > 0 && h.moving && v.root.visible) { v.spk = (v.spk || 0) - dt; if (v.spk <= 0) { v.spk = 0.07; burst(h.x, 0.4, h.z, [0x7dffb0, 0xffe066], 1, 1.5, 0.13); } }
      v.gi.style.width = Math.max(0, (h.hp / h.P.hp) * 100) + '%';
      v.nt.textContent = h.notes ? '♪' + h.notes : ''; v.nt.style.display = h.notes ? '' : 'none';
      if (i === 0) { for (let k = 0; k < 3; k++) v.am[k].className = h.ammo >= k + 1 ? 'on' : h.ammo > k ? 'part' : ''; v.hid.style.display = h.inBush && h.alive ? '' : 'none'; meBush = h.inBush && h.alive; }
      v.body.visible = true;
      { const ghost = h.team === 0 && h.inBush && h.alive && !h.air; if (v.ghost !== ghost && v.meshes) { v.ghost = ghost; v.meshes.forEach((o) => { o.material.transparent = ghost; o.material.opacity = ghost ? 0.45 : 1; o.material.needsUpdate = true; if (o.userData.outline) o.userData.outline.visible = !ghost; }); } }
      if (party) partyHero(i, h, v, dt, now);
      v.label.style.display = v.root.visible && !(party && i !== 0 && party.slot[i] && !party.slot[i].win) ? '' : 'none';
      if (v.root.visible && v.label.style.display !== 'none') { place(v.label, v.root.position.x, (TG.HEROES[h.id].height || 2.8) * 1.15 + 0.5 + v.body.position.y + v.root.position.y, v.root.position.z); if (party && R().h <= 520 && parseFloat(v.label.style.top) < 64) v.label.style.top = '64px'; }
    }
    if (bushMat) { const want = meBush ? 0.5 : 1; bushMat.opacity += (want - bushMat.opacity) * Math.min(1, dt * 8); bushMat.depthWrite = bushMat.opacity > 0.95; }
    if (mineRing) { mineRing.scale.setScalar(1 + (mineRing.scale.x - 1) * 0.9); mineRing.material.opacity = 0.45 + 0.25 * Math.sin(now * 4); }
    // 조준
    if (aimV) {
      let aim = null, kind = 'fire'; const A = me.P.atk, U = me.P.ult, selfU = U.t === 'dance' || U.t === 'push' || U.t === 'star' || U.t === 'rings' || U.t === 'sweep' || U.t === 'flower' || U.t === 'drums' || U.t === 'sunny' || U.t === 'prank' || (U.t === 'zone' && U.at === 'self');
      if (ctl.aiming) { kind = ctl.aiming.kind; if (ctl.aiming.dx || ctl.aiming.dz) aim = [ctl.aiming.dx, ctl.aiming.dz, ctl.aiming.ad]; else if (kind === 'ult' && selfU) aim = [1, 0, 1]; }
      else if (ctl.mouse && !TG.isTouch) aim = mouseAim(A.range);
      for (const m of aimV.lines) m.visible = false; aimV.circ.visible = aimV.fill.visible = false;
      if (aim && me.alive && !me.air && running) {
        const ang = -Math.atan2(aim[1], aim[0]), ad = aim[2] == null ? 1 : aim[2];
        const line = (j, a, len, w) => { const m = aimV.lines[j]; m.visible = true; m.position.set(me.x, 0.06, me.z); m.rotation.y = ang + a; m.scale.set(len, 1, w); };
        const circ = (x, z, r) => { aimV.circ.visible = aimV.fill.visible = true; aimV.circ.position.set(x, 0.06, z); aimV.fill.position.set(x, 0.055, z); aimV.circ.scale.setScalar(r); aimV.fill.scale.setScalar(r); };
        aimV.mat.color.set(kind === 'ult' ? 0xffb347 : me.ammo >= 1 ? TG.HEROES[me.id].aim || 0xffffff : 0x8a8aa0); aimV.mat.opacity = kind === 'ult' ? 0.3 : 0.4;
        if (kind === 'fire') {
          if (A.t === 'arc' || A.t === 'sun') { const n = 5, w = (A.range * A.half * 2) / n * 0.72; for (let j = 0; j < n; j++) line(j, (j - 2) * (A.half * 2 / n), A.range, w); }
          else if (A.t === 'drum') circ(me.x, me.z, A.range);
          else if (A.t === 'bub') { line(0, -0.4, A.range, 0.4); line(1, 0, A.range, 0.4); line(2, 0.4, A.range, 0.4); }
          else if (A.t === 'note') { line(0, -0.4, A.range * 0.6, 0.3); line(1, 0.4, A.range * 0.6, 0.3); line(2, 0, A.range, 0.16); }
          else if (A.t === 'lob') { line(0, 0, A.range * ad, 0.16); let sp = A.splash; if (A.far) for (const [lim, r] of A.far) if (A.range * ad <= lim) { sp = r; break; } circ(me.x + aim[0] * A.range * ad, me.z + aim[1] * A.range * ad, sp); }
          else line(0, 0, A.range, Math.max(0.5, A.r * 2));
        } else if (selfU) circ(me.x, me.z, U.t === 'rings' ? U.rs[2] : U.t === 'sweep' ? U.range : U.t === 'drums' ? U.reach : U.t === 'prank' ? U.ring + U.r : U.t === 'sunny' ? 3 : U.r);
        else if (U.t === 'ride') { line(0, 0, U.range, 1.4); circ(me.x + aim[0] * U.range, me.z + aim[1] * U.range, U.r); }
        else if (U.t === 'paint') [-0.6, -0.3, 0, 0.3, 0.6].forEach((a, j) => line(j, a, U.range, 1.6));
        else { line(0, 0, U.range * ad, 0.16); circ(me.x + aim[0] * U.range * ad, me.z + aim[1] * U.range * ad, U.r); }
      }
    }
    // 연출
    if (CX()) CX().draw(S, dt, now, heroV);
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); f.up(k); if (k >= 1) { scene.remove(f.m); if (f.m.isMesh) f.m.geometry.dispose(); if (f.m.material) f.m.material.dispose(); fx.splice(i, 1); } }
    // HUD
    if (S.boss) { let up = 0; for (const h of S.heroes) if (h.alive) up++; $('n0').textContent = up + '명'; $('n1').textContent = Math.ceil((100 * S.boss.hp) / S.boss.max) + '%'; }
    else { $('n0').textContent = BS.teamNotes(S, 0); $('n1').textContent = BS.teamNotes(S, 1); }
    $('time').textContent = TG.fmtTime(Math.max(0, BS.BOSS.time - S.t)); $('time').classList.toggle('hurry', BS.BOSS.time - S.t < 20 && !S.over);
    if (S.hold[0] >= 0 && !S.over) { const sec = Math.ceil(S.hold[1]); if (sec !== sync.tick) { sync.tick = sec; beep(S.hold[0] === 0 ? 880 : 520, 0.07, 'square', sec <= 3 ? 0.06 : 0.035); bump('hold'); } } else sync.tick = -1;
    const H = $('hold'); if (S.hold[0] >= 0 && !S.over) { H.style.display = ''; H.textContent = (S.hold[0] === 0 ? '승리까지 ' : '상대 승리까지 ') + Math.ceil(S.hold[1]); H.className = S.hold[0] === 0 ? 'h0' : 'h1'; } else H.style.display = 'none';
    const hn = Math.round(me.P.hp / 10), hs = $('hearts').children; for (let i = 0; i < hs.length; i++) { hs[i].style.display = i < hn ? '' : 'none'; const f = TG.clamp((me.hp - i * 10) / 10, 0, 1); hs[i].firstChild.style.width = f * 100 + '%'; }
    $('mynote').textContent = '내 음표 ♪ ' + me.notes; $('me').classList.toggle('low', me.alive && me.hp < me.P.hp * 0.3);
    $('ultFill').style.height = me.ult + '%'; $('bUlt').classList.toggle('ready', me.ult >= 100 && me.alive);
    const am = $('ammo').children; for (let k = 0; k < 3; k++) am[k].className = me.ammo >= k + 1 ? 'on' : '';
    const Wt = $('wait'); if (!me.alive && !S.over) { Wt.style.display = 'flex'; Wt.innerHTML = me.helped ? '친구가 왔어요! 일어나는 중…' : '쓰러졌어요! 친구가 곁에 오면 빨리 일어나요 · ' + Math.ceil(me.respawnT) + '초'; } else Wt.style.display = 'none';
    bannerT -= dt; if (bannerT <= 0) $('banner').style.opacity = 0;
    // 카메라
    if (party) { partyCam(dt, now); return; }
    const tx = me.alive ? me.x : camT.x, tz = me.alive ? me.z : camT.z; // 퐁 당하면 그 자리에서 지켜봄
    zoomK += (ZOOMS[zoomI] - zoomK) * Math.min(1, dt * 8); const zf = (zoomK - 1) / 0.34, cx = 15 - zf * 5, cz = 8 - zf * 3.5;
    camT.x += (TG.clamp(tx, -cx, cx) - camT.x) * Math.min(1, dt * 5); camT.z += (TG.clamp(tz, -cz, cz - 1) - camT.z) * Math.min(1, dt * 5);
    feel.shake = Math.max(0, feel.shake - dt * 1.6); const sk = feel.shake * feel.shake * 4, sx = (TG.fr() - 0.5) * sk, sz = (TG.fr() - 0.5) * sk;
    feel.zoom = Math.max(0, feel.zoom - dt); const zk = RM ? 0 : Math.min(1, feel.zoom / 0.25), fov = 40 - 5 * zk * zk; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix(); }
    cam.position.set(camT.x + sx, 20.5 * zoomK, camT.z + 14.5 * zoomK + sz); cam.lookAt(camT.x + sx, 0, camT.z - 0.6 + sz);
    R().followShadow(camT.x, camT.z);
  }

  // ───────── 돌리기 ─────────
  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!S) { R().render(dt); return; }
    if (running) {
      if (feel.freeze > 0) feel.freeze -= dt; else { feel.slow = Math.max(0, feel.slow - dt); acc += dt * (feel.slow > 0 ? 0.4 : 1); }
      let n = 0;
      while (acc >= BS.DT && n < 6) {
        const a = AUTO_ME ? BS.ally(S, S.heroes[0]) : myInput();
        const ins = [Object.assign({}, a)]; for (let i = 1; i < S.heroes.length; i++) ins.push(Object.assign({}, BS.ally(S, S.heroes[i])));
        if (!AUTO_ME) { const l = rec.length ? rec[rec.length - 1] : null; if (!l || l[1] !== a.mx || l[2] !== a.mz || a.fire || a.ult) rec.push([S.step, a.mx, a.mz, a.ax, a.az, a.fire ? 1 : 0, a.ult ? 1 : 0, a.ad]); }
        BS.step(S, ins);
        for (const e of S.ev) onEvent(e); S.ev.length = 0;
        acc -= BS.DT; n++;
        if (!running) break;
      }
    }
    sync(dt); musicMix();
    R().trackFrame(dt); R().render(dt);
  }

  // ───────── 시작 화면 ─────────
  function paintRank() { const row = $('pickRank'); if (!row) return; row.style.display = NET ? '' : 'none'; const ok = rankOK(), b = row.querySelector('[data-r="1"]'); if (!ok) pick.rank = '0'; b.classList.toggle('off', !ok); b.innerHTML = ok ? '순위 대전' : '순위 대전<small>광장 순위판에서 로그인</small>'; row.querySelectorAll('.pick').forEach((p) => p.classList.toggle('sel', p.dataset.r === pick.rank)); const dr = $('pickDiff'); if (dr) dr.style.visibility = pick.rank === '1' ? 'hidden' : ''; }
  function bindPick(id, key, attr) {
    const row = $(id);
    row.querySelectorAll('.pick').forEach((p) => {
      if (String(p.dataset[attr]) === String(pick[key])) { row.querySelectorAll('.pick').forEach((x) => x.classList.remove('sel')); p.classList.add('sel'); }
      p.addEventListener('click', () => { row.querySelectorAll('.pick').forEach((x) => x.classList.remove('sel')); p.classList.add('sel'); pick[key] = attr === 'd' || attr === 'm' ? +p.dataset[attr] : p.dataset[attr]; if (key === 'rank') paintRank(); paintStart(); });
    });
  }
  const card = (id) => 'assets/cards/ch_' + id + '_0_0.webp';
  // 12-11 대표: 고르기 화면 큰 카드 안에서 캐릭터가 움직이게 — 작은 3D 화면을 카드에 따로 띄움(못 띄우면 그림 그대로)
  const PV = { r: null, sc: null, cam: null, id: null, model: null, mixer: null, act: {}, t: 0, next: 3, last: 0, fail: false };
  function prevDrop() { if (!PV.model) return; if (PV.mixer) { PV.mixer.stopAllAction(); PV.mixer.uncacheRoot(PV.model); } PV.sc.remove(PV.model); PV.model.traverse((o) => { if (o.skeleton && o.skeleton.dispose) o.skeleton.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); PV.model = null; PV.mixer = null; PV.act = {}; }
  function prevOff() { if (!PV.r) return; prevDrop(); PV.id = PV.mid = null; PV.r.domElement.style.opacity = 0; const im = $('mePrev') && $('mePrev').querySelector('img'); if (im) im.style.opacity = 1; } // 판 중엔 카드용 모델을 메모리에서 뺌
  function prevShow(id) {
    const box = $('mePrev'); if (PV.fail || !box || !TG.M || !TG.M.ensure || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return; // 동작 줄이기 설정이면 그림 그대로
    if (!PV.r) { try { PV.r = new T.WebGLRenderer({ alpha: true, antialias: true }); } catch (e) { PV.fail = true; return; }
      PV.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); PV.r.setClearColor(0x000000, 0); PV.sc = new T.Scene(); PV.cam = new T.PerspectiveCamera(30, 0.77, 0.1, 60);
      PV.sc.add(new T.HemisphereLight(0xffffff, 0xcdb8a8, 1.5)); const d = new T.DirectionalLight(0xfff4dc, 1.3); d.position.set(-3, 6, 5); PV.sc.add(d); PV.r.domElement.className = 'pv'; PV.r.domElement.addEventListener('webglcontextlost', () => { PV.fail = true; PV.r.domElement.remove(); const i0 = $('mePrev') && $('mePrev').querySelector('img'); if (i0) i0.style.opacity = 1; }); requestAnimationFrame(prevTick); }
    box.appendChild(PV.r.domElement); PV.r.domElement.style.opacity = PV.mid === id && PV.model ? 1 : 0; // 3차 검토: 「다 올라간 모델」(mid)과 비교 — 받는 중에 다시 그려도 앞 캐릭터가 안 나오게 // paintStart 가 카드를 다시 그릴 때마다 화면을 다시 끼움
    if (PV.id === id) { if (PV.model && PV.mid === id) { const im = box.querySelector('img'); if (im) im.style.opacity = 0; } return; }
    PV.id = id; const H = TG.HEROES[id];
    TG.M.ensure(H.model).then(() => TG.M.parse(H.model)).then((gltf) => {
      if (PV.id !== id) return; prevDrop();
      const m = gltf.scene, hh = H.height || 2.8; m.scale.setScalar(hh);
      m.traverse((o) => { if (o.isMesh) { const map = o.material.map || null; if (map) map.colorSpace = T.SRGBColorSpace; o.material = new T.MeshLambertMaterial({ map, color: 0xffffff }); o.frustumCulled = false; } });
      if (H.headScale && H.headScale !== 1) m.traverse((o) => { if (o.isBone && /Head$/.test(o.name)) o.scale.multiplyScalar(H.headScale); });
      PV.mixer = new T.AnimationMixer(m); gltf.animations.forEach((c) => { c.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const a = tr.values, x0 = a[0], z0 = a[2]; for (let i = 0; i < a.length; i += 3) { a[i] = x0; a[i + 2] = z0; } } }); if (['idle', 'cheer', 'victory'].indexOf(c.name) >= 0) PV.act[c.name] = PV.mixer.clipAction(c); });
      if (PV.act.idle) PV.act.idle.play(); for (const n of ['cheer', 'victory']) if (PV.act[n]) { PV.act[n].setLoop(T.LoopOnce, 1); PV.act[n].clampWhenFinished = false; }
      PV.mixer.addEventListener('finished', () => { if (PV.act.idle) PV.act.idle.reset().fadeIn(0.25).play(); });
      PV.sc.add(m); PV.model = m; PV.mid = id; PV.hh = hh; PV.t = 0; PV.next = 0.4; // 고르자마자 한 번 인사
      PV.cam.position.set(0, hh * 0.6, hh * 3.12); PV.cam.lookAt(0, hh * 0.5, 0);
      const cv = PV.r.domElement; cv.style.opacity = 1; const im = $('mePrev').querySelector('img'); if (im) im.style.opacity = 0;
    }).catch(() => { if (PV.id === id) PV.id = null; PV.err = (PV.err || 0) + 1; if (PV.err >= 3) PV.fail = true; });
  }
  function prevTick(now) {
    requestAnimationFrame(prevTick); const dt = Math.min(0.1, (now - PV.last) / 1000 || 0); PV.last = now;
    if ($('start').style.display === 'none') return;
    if (!PV.model) { if (!PV.id && !PV.fail) prevShow(pick.me); return; } if (!PV.r.domElement.isConnected) return;
    const cv = PV.r.domElement, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (PV.w !== w || PV.h !== h) { PV.w = w; PV.h = h; PV.r.setSize(w, h, false); PV.cam.aspect = w / h; PV.cam.updateProjectionMatrix(); }
    PV.t += dt; PV.model.rotation.y = Math.sin(PV.t * 0.9) * 0.4; PV.model.position.y = Math.abs(Math.sin(PV.t * Math.PI / BS.BEAT / 2)) * 0.05 * PV.hh;
    PV.next -= dt; if (PV.next <= 0) { PV.next = 4.5; const a = PV.act[PV.flip ? 'victory' : 'cheer'] || PV.act.cheer || PV.act.victory; PV.flip = !PV.flip; if (a) { if (PV.act.idle) PV.act.idle.fadeOut(0.2); a.reset().fadeIn(0.2).play(); } }
    PV.mixer.update(dt); PV.r.render(PV.sc, PV.cam);
  }
  function paintStart() {
    const P = BS.HERO[pick.me];
    $('mePrev').style.background = 'linear-gradient(#ffffff55,' + HCSS(pick.me) + ' 55%)'; $('mePrev').style.backgroundColor = HCSS(pick.me);
    $('mePrev').innerHTML = '<img src="' + card(pick.me) + '" alt=""><b class="ol">' + HN(pick.me) + '</b>'; prevShow(pick.me);
    $('meInfo').innerHTML = '<em>' + P.role + '</em><span>기본 <b>' + P.atkN + '</b></span><span>필살기 <b>' + P.ultN + '</b></span><i class="bars">체력 <u style="width:' + Math.round((P.hp / 125) * 46) + 'px"></u> 빠르기 <u style="width:' + Math.round(((P.spd - 5.4) / 1.3) * 46) + 'px"></u></i>';
    document.querySelectorAll('#pickMe .th').forEach((t) => t.classList.toggle('sel', t.dataset.h === pick.me));
    $('botShow').innerHTML = pick.bot === 'rand' ? '<span class="q">?</span><b>아무나</b>' : '<img src="' + card(pick.bot) + '" alt=""><b>' + HN(pick.bot) + '</b>';
    $('mapShow').textContent = '맵: ' + (pick.map === 'rand' ? '아무 곳' : BS.MAPS[pick.map].name);
    $('rule').innerHTML = 1 ? '셋이 함께 <em>큰 침묵 안개</em>를 깨요! 보스가 보는 친구가 끌고, 나머지는 <em>등 뒤 ★</em>를 쳐요. <em>방패</em>가 생기면 노란 발판 두 곳을 함께 밟아요.' : pick.game === 'spk' ? '상대 진영의 <em>큰 스피커</em>를 먼저 끄면 승리! 우리 스피커도 지켜야 해요.' : '가운데서 나오는 <em>음표 10개</em>를 모아 <em>10초</em> 버티면 승리! 퐁 당하면 음표를 떨어뜨려요.';
  }
  function boot() {
    for (let i = 0; i < 13; i++) { const d = document.createElement('div'); d.className = 'ht'; d.appendChild(document.createElement('i')); $('hearts').appendChild(d); }
    const grid = $('pickMe'); for (const id of BS.IDS) { const t = document.createElement('div'); t.className = 'th'; t.dataset.h = id; t.style.background = 'linear-gradient(#ffffff40,' + HCSS(id) + ' 60%)'; t.style.backgroundColor = HCSS(id); t.innerHTML = '<img src="' + card(id) + '" alt="" loading="lazy"><span>' + HN(id) + '</span>'; t.addEventListener('click', () => { pick.me = id; paintStart(); if (AC) beep(880, 0.05, 'sine', 0.03); }); grid.appendChild(t); }
    const cyc = (key, list, d) => { const i = list.indexOf(pick[key]); pick[key] = list[(i + d + list.length) % list.length]; paintStart(); };
    const bots = ['rand'].concat(BS.IDS), maps = ['rand'].concat(BS.MAPIDS);
    $('botPrev').addEventListener('click', () => cyc('bot', bots, -1)); $('botNext').addEventListener('click', () => cyc('bot', bots, 1)); $('botShow').addEventListener('click', () => cyc('bot', bots, 1));
    $('mapShow').addEventListener('click', () => cyc('map', maps, 1));
    bindPick('pickDiff', 'diff', 'd'); bindPick('pickMode', 'mode', 'm'); bindPick('pickGame', 'game', 'g'); bindPick('pickRank', 'rank', 'r'); paintRank(); if (NET) setTimeout(paintRank, 1500); paintStart();
    const zb = $('zoomBtn'); if (zb) { zb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setZoom((zoomI + 1) % 3); }); setZoom(zoomI); }
    $('goBtn').addEventListener('click', start); $('againBtn').addEventListener('click', () => { $('end').style.display = 'none'; $('start').style.display = 'flex'; });
    R().init($('c'));
    $('c').addEventListener('pointerdown', onCanvasDown);
    scene = R().scene; if (TG.CFX) TG.CFX.init(scene); cam = R().camera; cam.fov = 40; cam.far = 220; cam.updateProjectionMatrix();
    scene.fog.near = 80; scene.fog.far = 240; R().hemi.intensity = 1.55;
    TG.M.load((p) => { $('ldp').textContent = Math.round(p * 100) + '%'; }).then(texLoad).then(() => {
      fogInit(); buildWorld(); aimMake();
      cam.position.set(-8, 27, 19); cam.lookAt(-8, 0, -1.2);
      $('loading').style.display = 'none';
      if (q.get('go') === '1') start();
    }).catch((e) => { $('ldp').textContent = '불러오기 실패: ' + (e && e.message); console.error(e); });
    requestAnimationFrame(frame);
  }
  window.BRAWL = { BS, start, rec, pick, get S() { return S; }, set S(v) { S = v; }, get stat() { return stat; } };
  boot();
})();
