/* 같이 깨는 보스전 시험판 — 일반 모드(본 게임) 공격 그림을 그대로 쓰는 연결 파일 (2026-12-15, 대표 「공격 이펙트는 일반 모드와 같게」)
   본 게임 파일은 한 줄도 안 고침: js/fx.js(입자·바닥 링) · js/wave.js(파동 띠·레이저·물감) · js/heroes4.js · js/heroes5.js(공·하트·물풍선·낙하산·북 친구·햇님·물통)가
   만든 그림(TG.WV.pool · boltPool · beam · mistPool · TG.H4.M · TG.H5.M)을 가져와, 보스전 규칙(js/coop_sim.js) 상태에 맞춰 자리만 잡아 줌.
   규칙(피해·범위)은 coop_sim.js 그대로 — 여기는 그림만. 난수는 TG.fr(그림용)만. */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const C = (TG.CFX = { ok: false });
  const DEF = { in: 0xff8a5b, out: 0xe5352b, edge: [0.62, 0.08, 0.08], cell: 'note', spark: [2.5, 1.2, 0.8] };
  const ST = (id) => (TG.HEROES[id] && TG.HEROES[id].style) || DEF;
  const sin = Math.sin, cos = Math.cos, fr = () => TG.fr(), fra = (a, b) => TG.fra(a, b);
  let FX = null, WV = null, M4 = null, M5 = null, scene = null;
  const arcs = new Map(), shots = new Map(), lobs = new Map(), zones = new Map();
  let used = { ball: 0, heart: 0, bub: 0, bolt: 0, balloon: 0, can: 0, mist: 0 };

  C.init = function (sc) {
    try {
      scene = sc; FX = TG.FX; WV = TG.WV;
      TG.AR = TG.AR || { W: 44, D: 26, bx: 21, bz: 12 }; // 본 게임 경기장 크기 자리(햇님 아지랑이 판)
      FX.init(sc); WV.init(sc); // WV.init 이 H4.init → H5.init 까지 부름(본 게임과 같은 순서)
      M4 = TG.H4.M; M5 = TG.H5.M; C.ok = true;
    } catch (e) { console.error('CFX init', e); C.ok = false; }
  };
  C.reset = function () {
    if (!C.ok) return; FX.clear(); C.sunT = 0; C.deckT = -1;
    for (const w of WV.pool) { w.on = false; w.g.visible = false; }
    for (const b of WV.boltPool) { b.on = false; b.g.visible = false; }
    for (const m of WV.mistPool) m.visible = false;
    WV.beam.g.visible = false;
    arcs.clear(); shots.clear(); lobs.clear(); zones.clear();
    [M4.balls, M4.balloons, M5.hearts, M5.bubs, M5.buddies].forEach((L) => L.forEach((m) => { m.visible = false; }));
    M4.cans.forEach((c) => { c.g.visible = false; }); M4.kondas.forEach((k) => { k.g.visible = false; }); M4.bigKonda.g.visible = false;
    [M4.chute, M4.sun, M4.haze, M4.deck, M4.starLine, M4.starFill, M4.coat, M5.sun, M5.runway, M5.beatRing, M5.beatCore, M5.callRing].forEach((m) => { if (m) m.visible = false; });
  };

  // ── 맞음 · 퐁 (본 게임 hitSeq / popBurst) ──
  C.hit = function (x, y, z, id, weak, mine) { if (!C.ok) return; const s = ST(id).spark; FX.hitSeq(x, y, z, weak ? 3 : mine ? 1 : 0, [s[0] * 0.6, s[1] * 0.6, s[2] * 0.6], weak ? [2.2, 1.9, 0.7] : undefined); if (weak) FX.hitSpark(x, y + 0.3, z, true); };
  C.pop = function (x, y, z, k, col) { if (!C.ok) return; FX.popBurst(x, y, z, k || 1, col); FX.hitSpark(x, y, z, true); };
  C.ring = function (x, z, o) { if (C.ok) FX.ring(x, z, o); };
  C.dust = function (x, z, k, s) { if (C.ok) FX.dust(x, z, k, s); };

  // ── 쏘는 순간(입 앞 반짝 + 주인공마다 다른 알갱이) — wave.js launch 와 같은 그림 ──
  C.muzzle = function (h, dx, dz, strong) {
    if (!C.ok) return; const st = ST(h.id), lv = strong ? 2 : 0, sk = st.shout ? 0.5 : 1, c1 = st.spark, c2 = [c1[0] * 0.96, c1[1] * 0.9, c1[2] * 0.9];
    const cell = FX.CELL[st.cell] != null ? FX.CELL[st.cell] : FX.CELL.note, mx = h.x + dx * 1.2, mz = h.z + dz * 1.2, my = 1.5;
    if (h.id === 'sefo') { for (let i = 0; i < 3; i++) FX.emit(FX.CELL.ring, h.x + dx * (0.9 + i * 0.3), 2.0, h.z + dz * (0.9 + i * 0.3), { vx: dx * 6, vz: dz * 6, life: 0.22 + i * 0.05, size: 0.5 + lv * 0.1, size1: 1.7 + i * 0.5 + lv * 0.3, color: [2.5, 0.55, 0.45], alpha: 0.95 - i * 0.2, drag: 2 }); FX.emit(FX.CELL.glow, h.x + dx * 0.9, 2.0, h.z + dz * 0.9, { life: 0.1, size: 0.9 + lv * 0.3, size1: 1.6, color: [2.5, 0.9, 0.6], alpha: 0.55 }); }
    FX.emit(FX.CELL.glow, mx, my, mz, { life: 0.12, size: (1.2 + lv * 0.4) * sk, size1: (1.8 + lv * 0.5) * sk, color: [c1[0] * 0.75, c1[1] * 0.75, c1[2] * 0.75], alpha: 0.4 });
    const a0 = Math.atan2(dx, dz);
    for (let i = 0; i < Math.round((3 + lv * 2) * sk); i++) { const a = a0 + fra(-0.6, 0.6), sp = fra(4, 8); FX.emit(i % 2 ? cell : FX.CELL.sparkle, mx, my + 0.05, mz, { vx: sin(a) * sp, vy: fra(1, 3), vz: cos(a) * sp, life: 0.4, size: 0.35 + lv * 0.06, size1: 0.1, color: i % 2 ? c2 : [2.4, 2.0, 1.4], drag: 4, rot: 0 }); }
  };

  // ── 파동 띠 「)))」(세포·오드·허조교·베리·쎄니) / 말풍선 3갈래(로키) / 햇살 원뿔(해나) ──
  function arcOn(s) {
    const st = ST(s.hero), dir = Math.atan2(s.dx, s.dz), a = { s, st, dir, t: 0, gone: 0, kind: s.vis ? 'sun' : 'wave', r: s.rad, ox: s.ox, oz: s.oz, range: s.range, strong: !!s.strong, half: s.half || 0.5 };
    if (a.kind === 'wave') {
      const w = WV.pool.find((q) => !q.on); if (!w) return null; w.on = true; a.w = w; const lv = s.strong ? 2 : 0;
      w.g.visible = true; w.g.position.set(s.ox + s.dx * 0.45, s.hero === 'sefo' ? 1.75 : 1.6 + lv * 0.12, s.oz + s.dz * 0.45); w.g.rotation.y = dir;
      w.parts.forEach((m) => { m.geometry = (st.fan && WV.geosFan ? WV.geosFan : WV.geos)[lv][0]; const U = m.material.uniforms; U.uGold.value = s.strong ? 1 : 0; U.uA.value = 0; U.uPix.value = st.pixel ? 1 : 0; U.uIn.value.set(st.in); U.uOut.value.set(st.out); U.uEdge.value.setRGB(st.edge[0], st.edge[1], st.edge[2]); });
      a.h = [1.8, 2.1, 2.5][lv];
    }
    return a;
  }
  function arcDraw(a, dt, now) {
    a.t += dt; const s = a.s, st = a.st, live = a.gone === 0; if (live) a.r = s.rad; else a.r += dt * 6;
    const fade = live ? 1 : Math.max(0, 1 - a.gone / 0.14), r = a.r;
    if (a.kind === 'wave') {
      const shout = !!st.shout, grow = 0.55 + Math.min(1, r / a.range) * 0.45;
      a.w.parts.forEach((m, k) => { const rr = Math.max(0.3, r - k * (shout ? 0.55 : 1.05)), hh = a.h * 0.58 * grow * (1 - k * 0.2) * (shout ? 0.28 : 1); m.scale.set(rr, hh, rr); m.material.uniforms.uA.value = (shout ? [1, 0.6, 0][k] : 1 - k * 0.22) * fade * (a.t < 0.04 ? a.t / 0.04 : 1); });
      if (live && fr() < 0.5) { const side = fr() < 0.5 ? -1 : 1, an = a.dir + side * a.half * 0.85, cell = st.pixel ? FX.CELL.dot : st.stars ? FX.CELL.star : st.flowers && fr() < 0.4 ? FX.CELL.flower : FX.CELL.sparkle;
        FX.emit(cell, a.ox + sin(an) * r, 1.1 + fra(-0.3, 0.3), a.oz + cos(an) * r, { life: st.stars ? 0.3 : 0.22, size: st.pixel ? 0.3 : st.stars ? 0.34 : 0.4, size1: 0, color: st.spark, rot: 0, vrot: st.stars ? 6 : 0 });
        if (st.stars && fr() < 0.6) { const a2 = a.dir + fra(-1, 1) * a.half * 0.7; FX.emit(FX.CELL.star, a.ox + sin(a2) * r, 1.0 + fra(0, 0.6), a.oz + cos(a2) * r, { vy: fra(0.5, 1.5), life: 0.35, size: 0.26, size1: 0, color: [1.6, 1.1, 2.5], rot: fra(0, 3), vrot: 4 }); }
        if (a.strong && fr() < 0.6) { const a2 = a.dir + fra(-1, 1) * a.half; FX.emit(FX.CELL.note, a.ox + sin(a2) * r, 1.3, a.oz + cos(a2) * r, { vy: 1.2, life: 0.3, size: 0.5, size1: 0.1, color: [2.6, 1.25, 0.45], rot: 0 }); } }
    } else if (a.kind === 'bub') { // 로키 말풍선 3갈래(heroes5.js M.bubs)
      for (let k = -1; k <= 1; k++) { const m = M5.bubs[used.bub++]; if (!m) break; const an = a.dir + k * 0.35, sc = live ? Math.min(1, 0.4 + a.t * 8) : Math.max(0.01, fade) * 1.3; m.visible = true; m.position.set(a.ox + sin(an) * r, 1.5, a.oz + cos(an) * r); m.scale.setScalar(sc * 1.25); m.rotation.y = an; }
      if (live && fr() < 0.4) { const an = a.dir + fra(-0.4, 0.4); FX.emit(FX.CELL.sparkle, a.ox + sin(an) * r, 1.3, a.oz + cos(an) * r, { life: 0.25, size: 0.34, size1: 0, color: fr() < 0.5 ? [2.6, 2.1, 0.6] : [0.6, 1.4, 2.6] }); }
    } else { // 해나 햇살 원뿔(heroes5.js M.sun)
      const m = M5.sun, k = Math.min(1, r / a.range); m.visible = true; m.position.set(a.ox, 0.12, a.oz); m.rotation.set(0, a.dir, 0); m.scale.set(a.range * sin(a.half) * (0.5 + 0.5 * k), 1, a.range * cos(a.half) * (0.5 + 0.5 * k) + 0.4); m.material.uniforms.uA.value = 0.75 * fade * Math.min(1, a.t / 0.06); m.material.uniforms.uT.value = now; C.sunOn = true;
      for (let q = 0; q < 2; q++) if (fr() < 0.7) { const an = a.dir + fra(-a.half, a.half), rr = fra(1, Math.max(1.2, r)); FX.emit(FX.CELL.sparkle, a.ox + sin(an) * rr, 0.6 + fr(), a.oz + cos(an) * rr, { vy: 0.8, life: 0.4, size: 0.4, size1: 0, color: [2.6, 2.0, 0.8], alpha: 0.85 }); }
    }
    if (!live) { a.gone += dt; if (a.gone > 0.14) { if (a.w) { a.w.on = false; a.w.g.visible = false; } return false; } }
    return true;
  }

  // ── 날아가는 것: 모쉬 푸슝 빔 / 로건 통통 공 / 애나 하트 / 포이 음표 / 오드 잔향 ──
  function shotDraw(v, dt, now) {
    const s = v.s, id = s.hero, live = v.gone === 0; v.t += dt; if (!live) { v.gone += dt; if (v.gone > 0.12) { if (v.b) { v.b.on = false; v.b.g.visible = false; } return false; } }
    if (live) { v.x = s.x; v.z = s.z; v.dx = s.dx; v.dz = s.dz; v.trav += s.spd * dt; }
    const x = v.x, z = v.z, dir = Math.atan2(v.dx, v.dz), fade = live ? 1 : Math.max(0.01, 1 - v.gone / 0.12);
    if (id === 'moshee' && !s.ride) {
      if (!v.b) { v.b = WV.boltPool.find((q) => !q.on); if (v.b) { v.b.on = true; v.b.g.visible = true; } } const b = v.b; if (!b) return live;
      b.g.position.set(x, 1.5, z); b.g.rotation.y = dir; const sc = Math.min(1, v.t / 0.05) * fade; b.g.scale.set(sc, sc, Math.max(0.05, Math.min(1, v.trav / 3.4)) * sc);
      const ts = (1.1 + 0.4 * sin(v.t * 45)) * (live ? 1 : 1.6); b.tip.scale.set(ts, ts, ts); b.tip.rotation.set(v.t * 9, 0, v.t * 14);
      if (live && fr() < 0.7) FX.emit(FX.CELL.glow, x, 1.5, z, { life: 0.07, size: 0.9, size1: 0.5, color: [0.8, 2.0, 2.3], alpha: 0.45 });
      if (fr() < 0.5) FX.emit(FX.CELL.dot, x - sin(dir) * fra(0.3, 1.2), 1.5 + fra(-0.15, 0.15), z - cos(dir) * fra(0.3, 1.2), { life: 0.18, size: 0.26, size1: 0, color: [0.8, 2.2, 2.5], rot: 0 });
    } else if (id === 'rogun') {
      const m = M4.balls[used.ball++]; if (!m) return live; const big = !!s.strong, vr = (big ? 0.95 : 0.6) * 0.9, hop = Math.abs(sin(v.trav * 1.5)) * 0.35 * (live ? 1 : 0);
      m.visible = true; m.material = big ? M4.ballMatBig : M4.ballMat; m.scale.setScalar(vr * fade); m.position.set(x, vr + hop, z); m.rotation.set(v.trav / Math.max(0.2, vr), dir, 0, 'YXZ');
      if (live && fr() < 0.3) FX.emit(FX.CELL.dot, x, 0.1, z, { life: 0.3, size: 0.28, size1: 0, color: big ? [2.5, 2.0, 0.8] : [0.8, 1.4, 2.6], alpha: 0.7 });
    } else if (id === 'loki') { // 로키 말풍선(heroes5.js M.bubs) — 12-15 일반 모드 규칙: 세 개가 따로 날아감
      const m = M5.bubs[used.bub++]; if (!m) return live; m.visible = true; m.position.set(x, 1.5, z); m.scale.setScalar((live ? Math.min(1, 0.4 + v.t * 8) : fade * 1.3) * 1.25); m.rotation.y = dir;
      if (live && fr() < 0.25) FX.emit(FX.CELL.sparkle, x, 1.3, z, { life: 0.25, size: 0.34, size1: 0, color: fr() < 0.5 ? [2.6, 2.1, 0.6] : [0.6, 1.4, 2.6] });
    } else if (id === 'annaconda' && !s.wig) { // 12-15 일반 모드 공개판: 콘다(heroes4.js M.kondas) — 갔다가 머리를 돌려 돌아옴
      const k = M4.kondas[used.konda++]; if (!k) return live; k.g.visible = true; k.g.position.set(x, 0.3, z); k.g.scale.setScalar(fade); const hd = dir + (s.back ? Math.PI : 0), sn = sin(hd), cs = cos(hd); // heroes4.js placeKonda 의 손그림 쪽(3D 모델 붙이기는 그 파일 안쪽 함수라 못 씀)
      if (k.g3) k.g3.visible = false; k.head.position.set(0, 0.42, 0); k.fs.position.set(0, 0.47, 0.2); k.bow.position.set(0, 0.86, -0.05); k.bow.rotation.y = hd; if (k.head.rotation) k.head.rotation.y = hd;
      k.segs.forEach((m, n) => { const bk = 0.45 + n * 0.4, wg = sin(now * 16 - n * 1.4) * 0.22; m.position.set(-sn * bk + cs * wg, 0.3 - n * 0.03, -cs * bk - sn * wg); });
      if (live && fr() < 0.5) FX.emit(FX.CELL.sparkle, x, 0.5, z, { life: 0.3, size: 0.3, size1: 0, color: [2.5, 1.4, 2.0] });
    } else if (id === 'annaconda') {
      const m = M5.hearts[used.heart++]; if (!m) return live; m.visible = true; m.position.set(x, 1.3 + sin(v.t * 20) * 0.08, z); m.scale.setScalar(0.85 * (live ? Math.min(1, 0.35 + v.t * 6) : fade)); m.rotation.set(0, dir + Math.PI, sin(v.t * 18) * 0.25);
      if (live && fr() < 0.6) FX.emit(FX.CELL.heart, x, 1.2, z, { life: 0.3, size: 0.34, size1: 0, color: [2.5, 1.0, 1.8], alpha: 0.8, rot: 0 });
    } else if (s.ride) { // 오드 「드롭 더 라이드!」 잔향 줄
      if (live && fr() < 0.85) FX.emit(v.i % 2 ? FX.CELL.note : FX.CELL.glow, x, 0.9, z, { vx: v.dx * 3, vz: v.dz * 3, vy: 0.6, life: 0.3, size: v.i % 2 ? 0.5 : 0.9, size1: 0.2, color: [2.6, 1.25, 0.45], alpha: 0.85, rot: 0 });
      if (live) FX.emit(FX.CELL.glow, x, 0.9, z, { life: 0.05, size: 0.8, size1: 0.7, color: [2.6, 1.25, 0.45], alpha: 0.6 });
    } else { // 포이 딸깍 음표(초록 음표 알갱이가 곧 몸) · 그 밖
      const st = ST(id), sp = id === 'poy' ? [1.0, 2.5, 1.4] : st.spark;
      if (live) FX.emit(id === 'poy' ? FX.CELL.note : FX.CELL.glow, x, 1.3 + sin(v.t * 18) * 0.12, z, { life: 0.05, size: 0.78, size1: 0.7, color: sp, rot: 0 });
      if (fr() < 0.7) FX.emit(FX.CELL.dot, x, 1.25, z, { life: 0.28, size: 0.28, size1: 0, color: [sp[0] * 0.8, sp[1] * 0.92, sp[2] * 0.86], alpha: 0.8 });
    }
    return live || v.gone <= 0.12;
  }

  // ── 그리기: 규칙 상태(S)를 읽어 본 게임 그림의 자리만 잡음 ──
  function sweep(map, list, make, draw, dt, now) {
    for (const o of list) if (!map.has(o.eid)) { const v = make(o); if (v) map.set(o.eid, v); }
    const live = new Set(); for (const o of list) live.add(o.eid);
    for (const [eid, v] of map) { if (!live.has(eid) && v.gone === 0) v.gone = 1e-4; if (!draw(v, dt, now)) map.delete(eid); }
  }
  C.draw = function (S, dt, now, heroV) {
    if (!C.ok) return;
    used = { ball: 0, heart: 0, bub: 0, bolt: 0, balloon: 0, can: 0, mist: 0, konda: 0 }; C.sunOn = false;
    sweep(arcs, S.shots.filter((s) => s.arc), arcOn, arcDraw, dt, now);
    let si = 0; sweep(shots, S.shots.filter((s) => !s.arc), (s) => ({ s, t: 0, gone: 0, trav: 0, x: s.x, z: s.z, dx: s.dx, dz: s.dz, i: si++ }), shotDraw, dt, now);
    // 던진 것: 데타 물풍선(라임) — 그 밖(애나 별)은 반짝이만 더함
    const lv = new Set();
    for (const b of S.lobs) { lv.add(b.eid); const k = Math.min(1, b.t / b.air), x = b.x0 + (b.tx - b.x0) * k, z = b.z0 + (b.tz - b.z0) * k;
      if (b.hero === 'deta' && !b.big) { const m = M4.balloons[used.balloon++]; if (m) { const wob = 1 + sin(now * 22 + used.balloon) * 0.08; m.visible = true; m.position.set(x, 1.6 + 6.4 * k * (1 - k), z); m.scale.set(0.42 * wob, 0.46 / wob, 0.42 * wob); } }
      else if (b.kind === 'star') { const a = k * 6.283 * 2.4, px = b.tx + cos(a) * b.r * 0.9, pz = b.tz + sin(a) * b.r * 0.9; FX.emit(FX.CELL.sparkle, px, 0.4, pz, { vy: 1.5, life: 0.5, size: 0.5, size1: 0, color: [2.6, 2.1, 0.8] }); if (fr() < 0.5) FX.emit(FX.CELL.star, b.tx + fra(-1, 1) * b.r * 0.6, 0.5, b.tz + fra(-1, 1) * b.r * 0.6, { vy: 1.5, life: 0.5, size: 0.45, size1: 0, color: [2.6, 2.2, 0.8], rot: 0, vrot: 5 }); } }
    // 바닥: 쎄니 물감(두껍게 칠한 페인트) · 데타 물통
    for (const z of S.zones) {
      if (z.kind === 'paint') { const m = WV.mistPool[used.mist++]; if (m) { const U = m.material.uniforms; let v = zones.get(z.eid); if (!v) { v = { t: 0 }; zones.set(z.eid, v); U.uSeed.value = (z.eid * 7.31) % 6.28; } v.t += dt; m.visible = true; m.position.set(z.x, 0.065, z.z); const g = Math.min(1, v.t / 0.25); m.scale.set(z.r * g, z.r * g, 1); U.uA.value = 0.92 * Math.min(1, z.left / 0.4); U.uT.value = now; U.uStain.value = 0; } }
      else if (z.kind === 'bucket') { const c = M4.cans[used.can++]; if (c) { let v = zones.get(z.eid); if (!v) { v = { t: 0, uses: z.uses, pop: 0 }; zones.set(z.eid, v); } v.t += dt; if (z.uses < v.uses) { v.uses = z.uses; v.pop = 0.6; } v.pop = Math.max(0, v.pop - dt);
          const k = TG.easeOutBack ? TG.easeOutBack(TG.clamp(v.t / 0.3, 0, 1)) : Math.min(1, v.t / 0.3); c.g.visible = true; c.g.position.set(z.x, 0, z.z); c.g.scale.setScalar(Math.max(0.01, k)); c.dots.forEach((d, j) => { d.visible = j < 3; d.material.color.setHex(j < z.uses ? 0xffffff : 0x55603a); }); c.flag.rotation.y = sin(now * 4 + used.can) * 0.4; c.fl.visible = v.pop > 0; if (v.pop > 0) { const q = 1 - v.pop / 0.6; c.fl.position.y = 0.9 + sin(Math.min(1, q * 2) * Math.PI * 0.5) * 0.5; c.fl.rotation.y = now * 3; } c.ring.scale.setScalar(z.r / 1.1); c.ring.material.opacity = 0.55 + 0.2 * sin(now * 5); } }
    }
    for (const eid of zones.keys()) if (!S.zones.some((z) => z.eid === eid)) zones.delete(eid);
    // 주인공 상태: 모쉬 픽셀 빔(머리에서 4방향 레이저) · 킬라톤 북 친구 · 로건 낙하산 · 킬라톤 박자 링
    let beam = false, bud = 0, chute = false, beat = false;
    for (let i = 0; i < S.heroes.length; i++) { const h = S.heroes[i], hv = heroV[i], px = hv ? hv.root.position.x : h.x, pz = hv ? hv.root.position.z : h.z; if (!h.alive || S.over) continue; // 판이 끝나면 규칙이 멈춰 빔·북 친구·낙하산 상태가 안 지워짐 → 그리지 않음(9차 검토2)
      if (h.sweep) { const U = h.P.ult, b = WV.beam, t = h.sweep.t, grow = Math.min(1, t / 0.12), end = U.dur - t, fade = end < 0.2 ? Math.max(0, end / 0.2) : 1, len = U.range * (1 - Math.pow(1 - grow, 3)), ang = -(t / U.dur) * 4 * Math.PI; beam = true;
        b.g.visible = true; b.g.position.set(px, 2.9, pz); b.g.rotation.y = ang; for (const arm of b.arms) arm.scale.set(fade, fade, Math.max(0.01, len));
        for (let k = 0; k < 4; k++) { const a = ang + k * Math.PI / 2; FX.emit(FX.CELL.glow, px + sin(a) * len, 2.9, pz + cos(a) * len, { life: 0.08, size: 1.3, size1: 0.8, color: [0.9, 2.2, 2.5], alpha: 0.45 }); }
        for (let k = 0; k < 3; k++) if (fr() < 0.9) { const a = ang + ((fr() * 4) | 0) * Math.PI / 2, r = fra(2, U.range); FX.emit(FX.CELL.dot, px + sin(a) * r, 2.9 + fra(-0.3, 0.4), pz + cos(a) * r, { life: 0.25, size: 0.32, size1: 0, color: [0.8, 2.3, 2.5] }); } }
      if (h.drums) { const D = h.drums, U = h.P.ult, k0 = Math.min(1, D.t / 0.25), k1 = D.t > U.dur - 0.4 ? Math.max(0, (U.dur - D.t) / 0.4) : 1, ph = (D.t / TG.BRAWL.BEAT) % 1;
        for (let k = 0; k < 4; k++) { const m = M5.buddies[bud++]; if (!m) break; const a = k * Math.PI / 2 + D.t * 1.6, bx = px + sin(a) * 2.2, bz = pz + cos(a) * 2.2, hop = ph < 0.25 && (Math.floor(D.t / TG.BRAWL.BEAT) % 4) === k ? sin(ph / 0.25 * Math.PI) * 0.35 : Math.abs(sin(now * 6 + k)) * 0.08; m.visible = true; m.position.set(bx, hop, bz); m.rotation.y = Math.atan2(px - bx, pz - bz) + Math.PI; m.scale.setScalar(Math.max(0.01, k0 * k1)); } }
      if (h.air && h.air.land === 'leap') { const k = Math.min(1, h.air.t / h.air.dur), U = M4.chute.material.uniforms; chute = true; M4.chute.visible = true; M4.chute.position.set(px, 4.2 + sin(k * Math.PI) * 5.5, pz); const R = 2.6 * Math.min(1, k * 4); M4.chute.scale.set(R, 2.0, R); M4.chute.rotation.y = now * 0.4; U.uT.value = now; U.uF.value = 0.3 + 0.3 * sin(now * 9); U.uA.value = 2.2; }
      if (i === 0 && h.P.atk.t === 'drum') { const A = h.P.atk, ph = (S.t / TG.BRAWL.BEAT) % 1, k = 1 - ph, left = k * TG.BRAWL.BEAT; beat = true; M5.beatRing.visible = M5.beatCore.visible = true; M5.beatRing.position.set(px, 0.07, pz); M5.beatCore.position.set(px, 0.065, pz); const rr = 1.0 + k * (A.range - 1.0); M5.beatRing.scale.set(rr, rr, 1); M5.beatRing.material.opacity = 0.35 + 0.45 * (1 - k); M5.beatRing.material.color.setHex(left <= A.win ? 0x9ff5c0 : 0xd6dcff); M5.beatCore.scale.set(A.range, A.range, 1); M5.beatCore.material.opacity = 0.3; }
    }
    WV.beam.g.visible = beam; M4.chute.visible = chute; if (!beat) M5.beatRing.visible = M5.beatCore.visible = false; if (!C.sunOn) M5.sun.visible = false;
    for (let i = bud; i < M5.buddies.length; i++) M5.buddies[i].visible = false;
    for (let i = used.ball; i < M4.balls.length; i++) M4.balls[i].visible = false;
    for (let i = used.heart; i < M5.hearts.length; i++) M5.hearts[i].visible = false;
    for (let i = used.konda; i < M4.kondas.length; i++) M4.kondas[i].g.visible = false;
    for (let i = used.bub; i < M5.bubs.length; i++) M5.bubs[i].visible = false;
    for (let i = used.balloon; i < M4.balloons.length; i++) M4.balloons[i].visible = false;
    for (let i = used.can; i < M4.cans.length; i++) M4.cans[i].g.visible = false;
    for (let i = used.mist; i < WV.mistPool.length; i++) WV.mistPool[i].visible = false;
    // 해나 「쨍쨍 햇님!」: 웃는 햇님 + 아지랑이
    if (C.sunT > 0) { C.sunT -= dt; const total = 3.0, t = total - C.sunT, a = TG.clamp(t / 0.4, 0, 1) * TG.clamp(C.sunT / 0.35, 0, 1), pop = TG.easeOutBack ? TG.easeOutBack(TG.clamp((t - 0.1) / 0.5, 0, 1)) : 1; M4.sun.visible = true; M4.sun.position.set(C.sunX, 7.5, C.sunZ - 1.6); M4.sun.scale.setScalar(4.6 * pop); M4.sun.material.rotation = sin(now * 1.2) * 0.08; M4.sun.material.opacity = a; M4.haze.visible = true; M4.haze.material.uniforms.uT.value = now; M4.haze.material.uniforms.uA.value = 0.3 * a;
      if (fr() < 0.5) FX.emit(FX.CELL.sparkle, fra(-21, 21), 0.2, fra(-12, 12), { vy: fra(0.8, 1.6), life: 0.8, size: 0.45, size1: 0, color: [2.6, 1.9, 0.8], alpha: 0.8 }); }
    else { M4.sun.visible = false; M4.haze.visible = false; }
    // 오드 착지 보드(킥플립 0.7초)
    if (C.deckT >= 0) { C.deckT += dt; const k = C.deckT / 0.7; if (k >= 1) { C.deckT = -1; M4.deck.visible = false; } else { M4.deck.visible = true; M4.deck.position.set(C.deckX, 0.35 + sin(Math.min(1, k * 1.6) * Math.PI) * 1.1, C.deckZ + 0.9); M4.deck.rotation.set(0, C.deckDir + Math.PI / 2, Math.min(1, k * 1.6) * Math.PI * 2); M4.deck.scale.setScalar(k > 0.75 ? Math.max(0.01, (1 - k) / 0.25) : 1); } }
    FX.update(dt, null);
  };
  C.sunT = 0; C.deckT = -1;

  // ── 큰 소리(필살기) 시작 그림 — game.js bigDance·bigPush·꽃·물감, heroes4/5 BIG 과 같은 묶음 ──
  C.ult = function (e, h, U) {
    if (!C.ok) return; const x = e.x, z = e.z, st = ST(h.id), R = U.r || U.reach || U.range || 6, bf = (TG.HEROES[h.id] && TG.HEROES[h.id].bigFx) || {};
    if (TG.R) TG.R.bloomPulse = 0.28; FX.dust(x, z, 12, 1.4);
    const notes = (col, n, spd) => { for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; FX.emit(FX.CELL.note, x + sin(a) * 2.2, 1.2, z + cos(a) * 2.2, { vx: sin(a) * spd, vy: 2, vz: cos(a) * spd, life: 0.5, size: 0.5, size1: 0.1, color: col, drag: 2, rot: 0 }); } };
    switch (U.t) {
      case 'dance': if (U.kind === 'mix') { FX.ring(x, z, { r0: 0.8, r1: R, dur: 0.6, color: 0x5fd38a, width: 0.14, hdr: 1.4 }); FX.ring(x, z, { r0: 0.8, r1: R * 0.85, dur: 0.7, color: 0xeaffef, width: 0.1, delay: 0.1, hdr: 1.3, alpha: 0.85 }); notes([1.0, 2.5, 1.4], 16, 9); }
        else { FX.ring(x, z, { r0: 0.8, r1: R, dur: 0.6, color: 0xe5352b, width: 0.12, hdr: 1.4 }); FX.ring(x, z, { r0: 0.8, r1: R * 0.85, dur: 0.7, color: 0xffd966, width: 0.1, delay: 0.1, hdr: 1.3, alpha: 0.85 }); FX.noteFlower(x, z, R); } break;
      case 'flower': FX.ring(x, z, { r0: 0.8, r1: R, dur: 0.55, color: 0xff7fb6, width: 0.14, hdr: 1.4 }); FX.ring(x, z, { wall: true, r0: 1.5, r1: R, dur: 0.6, color: 0xffc2dd, h: 1.2, alpha: 0.35, hdr: 1 }); FX.noteFlower(x, z, R);
        for (let i = 0; i < 26; i++) FX.emit(i % 3 ? FX.CELL.flower : FX.CELL.heart, x + fra(-R, R) * 0.7, 3.2 + fra(0, 2.4), z + fra(-R, R) * 0.7, { vx: fra(-0.8, 0.8), vy: fra(-1.2, -0.3), vz: fra(-0.5, 0.5), life: fra(1.2, 2.0), size: fra(0.5, 0.8), size1: 0.3, color: [[2.3, 1.0, 1.5], [2.4, 1.6, 1.9], [2.0, 1.2, 2.2]][i % 3], grav: 0.6, drag: 1.5, vrot: fra(-3, 3), rot: fra(-0.5, 0.5), pop: true }); break;
      case 'push': FX.ring(x, z, { r0: 0.8, r1: R, dur: 0.45, color: bf.c || st.out, width: 0.16, hdr: 1.4 }); FX.ring(x, z, { r0: 0.8, r1: R * 0.8, dur: 0.5, color: bf.c2 || 0xffe88a, width: 0.1, delay: 0.08, hdr: 1.3, alpha: 0.85 }); FX.ring(x, z, { wall: true, r0: 1.5, r1: R, dur: 0.5, color: bf.c3 || st.in, h: 1.4, alpha: 0.4, hdr: 1 }); notes(bf.spark || st.spark, 16, 9); break;
      case 'zone': FX.ring(x, z, { r0: 0.6, r1: R, dur: 0.5, color: st.out, width: 0.14, hdr: 1.4 }); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, sp = fra(5, 11); FX.emit(i % 2 ? FX.CELL.drop : FX.CELL.star, x, 1.6, z, { vx: sin(a) * sp, vy: fra(3, 6), vz: cos(a) * sp, life: 0.55, size: 0.5, size1: 0.15, color: i % 2 ? [1.5, 0.8, 2.6] : [2.4, 2.0, 0.9], grav: 12, drag: 1.5, rot: 0 }); } break;
      case 'sweep': FX.ring(x, z, { r0: 0.6, r1: R, dur: 0.4, color: 0x2fe0f0, width: 0.1, hdr: 1.5 }); break;
      case 'drums': FX.ring(x, z, { r0: 0.8, r1: R, dur: 0.5, color: 0x8999e8, width: 0.16, hdr: 1.3 }); FX.ring(x, z, { r0: 0.6, r1: R * 0.7, dur: 0.5, color: 0x9ff5c0, width: 0.1, delay: 0.06, hdr: 1.25, alpha: 0.8 }); break;
      case 'sunny': C.sunT = 3.0; C.sunX = x; C.sunZ = z; break;
      case 'ride': C.deckT = 0; C.deckX = x; C.deckZ = z; C.deckDir = Math.atan2(e.dx, e.dz); break;
      case 'prank': FX.ring(x, z, { r0: 0.6, r1: (U.ring || 4) + (U.r || 2), dur: 0.5, color: 0xb8f23a, width: 0.14, hdr: 1.3 }); break;
      default: FX.ring(x, z, { r0: 0.6, r1: R, dur: 0.5, color: st.out, width: 0.14, hdr: 1.4 });
    }
  };
  // 박자 북 「둥」·「딱!」(heroes5.js drumPulse) / 낙하산·북 끝 둥근 파동 / 물풍선·별 촤악 / 물뿌리개
  C.drum = function (e) { if (!C.ok) return; FX.ring(e.x, e.z, { r0: 0.8, r1: e.r, dur: 0.22, color: e.good ? 0xd6dcff : 0x8999e8, width: e.good ? 0.2 : 0.14, hdr: 1.3 }); if (e.good) FX.ring(e.x, e.z, { r0: 0.6, r1: e.r * 0.7, dur: 0.26, color: 0x9ff5c0, width: 0.1, delay: 0.04, hdr: 1.25, alpha: 0.8 }); };
  C.pulse = function (x, z, r, id) { if (!C.ok) return; const st = ST(id); FX.ring(x, z, { r0: Math.max(0.6, r - 3), r1: r, dur: 0.35, color: st.out, width: 0.18, hdr: 1.4 }); FX.ring(x, z, { wall: true, r0: 1, r1: r, dur: 0.4, color: st.in, h: 1.2, alpha: 0.35, hdr: 1 }); FX.dust(x, z, 10, 1.2); };
  C.splash = function (e) { if (!C.ok) return; const star = e.kind === 'star', col = star ? [2.6, 2.1, 0.8] : e.hero === 'deta' ? [1.5, 2.5, 0.6] : ST(e.hero).spark;
    FX.ring(e.x, e.z, { r0: 0.4, r1: e.r, dur: 0.3, color: star ? 0xffd23f : e.hero === 'deta' ? 0xb8f23a : ST(e.hero).out, width: 0.16, hdr: 1.4 });
    for (let i = 0, n = star ? 26 : 14; i < n; i++) { const a = (i / n) * 6.283 + fr() * 0.3, sp = fra(3, 7) * (e.r / 2); FX.emit(star ? FX.CELL.star : FX.CELL.drop, e.x, 0.8, e.z, { vx: sin(a) * sp, vy: fra(3, 6), vz: cos(a) * sp, life: 0.5, size: star ? 0.5 : 0.4, size1: 0.1, color: i % 3 ? col : [1.8, 2.3, 2.5], grav: 12, drag: 1.5, rot: 0, vrot: star ? 5 : 0, pop: true }); }
    FX.emit(FX.CELL.glow, e.x, 1, e.z, { life: 0.14, size: e.r * 0.8, size1: e.r * 1.4, color: [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6], alpha: 0.4 }); };
  C.sprinkle = function (e) { if (!C.ok) return; FX.ring(e.x, e.z, { r0: 0.4, r1: e.r, dur: 0.3, color: 0xb8f23a, width: 0.14, hdr: 1.3 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, sp = fra(3, 6); FX.emit(i % 4 ? FX.CELL.drop : FX.CELL.flower, e.x, 1.6, e.z, { vx: sin(a) * sp, vy: fra(3, 6), vz: cos(a) * sp, life: 0.55, size: 0.36, size1: 0.1, color: i % 4 ? [1.2, 2.2, 2.6] : [2.5, 2.1, 0.9], grav: 12, drag: 1.2, rot: 0 }); } };
  C.boom = function (e) { if (!C.ok || e.wall) return; const s = ST(e.hero).spark; FX.emit(FX.CELL.ring, e.x, 1.3, e.z, { life: 0.2, size: 0.5, size1: e.strong ? 2.6 : 1.8, color: [s[0] * 0.8, s[1] * 0.8, s[2] * 0.8], alpha: 0.6 }); };
  C.sunBeat = function (x, z) { if (!C.ok) return; FX.emit(FX.CELL.glow, x, 2.4, z, { life: 0.2, size: 2.4, size1: 3.4, color: [2.6, 2.0, 0.8], alpha: 0.4 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; FX.emit(FX.CELL.sparkle, x + sin(a) * 1.4, 2.4, z + cos(a) * 1.4, { vy: 1.5, life: 0.4, size: 0.5, size1: 0, color: [2.6, 2.0, 0.8] }); } };
})();
