/* 에코 제로 공성전 PVP 시제품 — 규칙 계산(sim) 전용 (2026-12-07, PVP시제품_20261207)
   그림과 따로: 같은 시드 + 같은 입력 = 같은 결과(나중에 방 서버 lockstep·검산에 그대로 씀).
   규칙: + − × ÷ · sqrt 만(삼각함수 X), 난수는 TG.sr(시드 고정)만, 반복은 배열 순서(id 순) 그대로.
   PVP 원칙(12-07 개편 회의 H5.PVP): 상대 캐릭터 한 방 X · 기절 ≤ 0.8초 · 편 바꾸기 X. 성은 상태이상 무시, 피해만.
   수치는 전부 시제품 [추정] — PVP_V 1 */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const PS = (TG.PVPS = {});
  PS.V = 2; // 2: 2:2 팀전(캐릭터 4명, i%2 = 팀)
  const DT = (PS.DT = 1 / 30);

  // ── 맵: 왼쪽(팀 0) ↔ 오른쪽(팀 1) 1줄 길 ──
  const MAP = (PS.MAP = { L: 46, ZW: 8.5, CX: 38, CR: 4.4, FRONT: 32.5, HOME: 11 });
  const HIT = MAP.CX - MAP.CR - 5.5; // 여기 서면 상대 성이 사거리 안
  // ── 캐릭터 PVP 수치 ──
  const HP = (PS.HP = {
    sefo: { hp: 100, spd: 7.0, range: 8.5, cd: 0.5, dM: 1, dH: 7, dC: 7, ult: 'dance' },
    woad: { hp: 100, spd: 7.0 * 1.08, range: 8.5, cd: 0.5, dM: 1, dH: 6.5, dC: 7, ult: 'ride', echo: 5 },
  });
  PS.SHOT = { spd: 24, r: 0.75, rHero: 1.0, splash: 1.3 };
  PS.MIN = {
    small: { hp: 4, spd: 3.2, r: 0.7, dmg: 2, dmgC: 9, cd: 1.0, reach: 1.7 },
    big: { hp: 12, spd: 2.7, r: 1.05, dmg: 4, dmgC: 24, cd: 1.2, reach: 2.1 },
  };
  PS.WAVE = { first: 3, every: 18, n: 3, grow: 120, bigEvery: 3, bigEveryLate: 2, cap: 40 };
  PS.LATE = { t: 240, spd: 1.3, dmgC: 1.5 }; // 4분부터 「막판 웨이브」: 안개 친구 빠르기·성 피해 ↑
  PS.CASTLE = 600;
  PS.TEAM2 = { castleK: 1.0, laneZ: 2.5 }; // 2:2: 무대 기운 그대로(×1.5는 너무 안 깎임 — 봇끼리 측정), 두 캐릭터가 길 위·아래로 갈라 시작
  PS.ESCORT = { r: 11, k: 0.3 }; // 성 지키개: 내 편 안개 친구가 상대 성 r 안에 없으면 캐릭터가 성에 주는 피해 ×k(혼자 뛰어가 성만 치기 막기)
  PS.RESPAWN = 10;
  PS.POPC = { amt: 45, t: 1.4 }; // 퐁 당한 쪽 성 기운 쏙(대표 12-07 「상대 퐁 성기운 빠지기 좋다」) — 별이 성에 닿는 1.4초 뒤. 성 지키개와 무관
  PS.REGEN = 8;            // 내 성 둘레(HOME) 기운 회복 / 초
  PS.TIME = 6 * 60;         // 시간 끝 → 성 기운 많은 쪽
  PS.ULT = { hitM: 1, hitH: 3, perSec: 0.8, full: 100 };
  PS.DANCE = { r: 10, t: 1.2, stun: 0.8, dH: 14, dBig: 8, dC: 30 };
  PS.RIDE = { r: 9, gap: 0.4, n: 3, dM: 3, dH: 6, dC: 15, kb: 1.5 };
  PS.ECHO = { k: 1.2, kb: 1.5 };
  const S2 = Math.sqrt(0.5);
  const DIR8 = [[1, 0], [S2, S2], [0, 1], [-S2, S2], [-1, 0], [-S2, -S2], [0, -1], [S2, -S2]];

  const sgn = (team) => (team === 0 ? 1 : -1);          // 팀 0 은 +x 로 밂
  const castleX = (team) => -sgn(team) * MAP.CX;
  PS.castleX = castleX; PS.sgn = sgn;
  const len = (x, z) => Math.sqrt(x * x + z * z);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  PS.create = function (o) {
    TG.simSeed((o.seed >>> 0) || 1);
    const S = { v: PS.V, seed: o.seed, t: 0, step: 0, nid: 1, over: false, win: -1, why: '', waveT: PS.WAVE.first, waveN: 0,
      heroes: [], byTeam: [[], []], minions: [], shots: [], pend: [], castles: [], score: [0, 0], ev: [],
      stat: [{ dmgH: 0, dmgC: 0, pops: 0, ults: 0 }, { dmgH: 0, dmgC: 0, pops: 0, ults: 0 }] };
    const n = o.heroes.length; // 2 = 1:1, 4 = 2:2 (0·2 = 팀 0, 1·3 = 팀 1 — 0·1 은 각 팀 대표: 무대 DJ·노래·웨이브 모양)
    S.cmax = PS.CASTLE * (n > 2 ? PS.TEAM2.castleK : 1); S.castles = [{ hp: S.cmax }, { hp: S.cmax }];
    for (let i = 0; i < n; i++) {
      const team = i % 2, id = o.heroes[i], P = HP[id], lz = n > 2 ? (i < 2 ? -PS.TEAM2.laneZ : PS.TEAM2.laneZ) : 0;
      const h = { eid: S.nid++, team, slot: i >> 1, lz, id, P, x: castleX(team) + sgn(team) * (MAP.CR + 2.5), z: lz, vx: 0, vz: 0, fx: sgn(team), fz: 0,
        hp: P.hp, k: (o.k && o.k[i]) || 1, alive: true, respawnT: 0, cd: 0, shotN: 0, ult: 0, stunT: 0, kbx: 0, kbz: 0, rideQ: [], moving: false, shotFlash: 0 };
      S.heroes.push(h); S.byTeam[team].push(h);
    }
    return S;
  };

  function spawnWave(S) {
    S.waveN++;
    const W = PS.WAVE;
    for (let team = 0; team < 2; team++) {
      const kinds = [];
      const n = W.n + Math.floor(S.t / W.grow), be = S.t >= PS.LATE.t ? W.bigEveryLate : W.bigEvery;
      for (let i = 0; i < n; i++) kinds.push('small');
      if (S.waveN % be === 0) kinds.push('big');
      kinds.forEach((k, i) => {
        if (S.minions.length >= W.cap) return;
        const M = PS.MIN[k];
        const z = (i - (kinds.length - 1) / 2) * 1.9;
        S.minions.push({ eid: S.nid++, team, kind: k, M, x: sgn(team) * -MAP.FRONT - sgn(team) * (i % 2) * 0.8, z, hp: M.hp, cd: 0.3 + i * 0.1, danceT: 0, danceBy: -1, kbx: 0, kbz: 0, atk: 0 });
      });
    }
    S.ev.push({ k: 'wave', n: S.waveN, late: S.t >= PS.LATE.t });
  }

  function chargeUlt(h, a) { if (h) h.ult = Math.min(PS.ULT.full, h.ult + a); }

  function hurtHero(S, h, amt, src) {
    if (!h.alive || S.over) return;
    h.hp -= amt;
    if (src && src.P) { S.stat[src.team].dmgH += amt; chargeUlt(src, PS.ULT.hitH); }
    S.ev.push({ k: 'hitH', eid: h.eid, amt });
    if (h.hp <= 0) {
      h.hp = 0; h.alive = false; h.respawnT = PS.RESPAWN; h.stunT = 0; h.rideQ.length = 0; h.kbx = h.kbz = 0;
      const ot = 1 - h.team; S.score[ot]++; S.stat[ot].pops++;
      S.ev.push({ k: 'down', eid: h.eid, team: h.team, x: h.x, z: h.z, by: src && src.P ? 'hero' : 'minion' });
      S.pend.push({ t: PS.POPC.t, team: h.team, amt: PS.POPC.amt });
    }
  }
  function hurtMinion(S, m, amt, src) {
    if (m.hp <= 0) return;
    m.hp -= amt;
    if (src && src.P) chargeUlt(src, PS.ULT.hitM);
    S.ev.push({ k: 'hitM', eid: m.eid });
  }
  function escorted(S, team) { // team 의 성 가까이에 상대(=공격하는 쪽) 안개 친구가 있나
    const cx = castleX(team);
    for (const m of S.minions) if (m.team !== team && m.hp > 0 && len(m.x - cx, m.z) < PS.ESCORT.r + MAP.CR) return true;
    return false;
  }
  PS.escorted = escorted;
  function hurtCastle(S, team, amt, src) {
    if (S.over) return;
    if (src && src.P && !escorted(S, team)) { amt *= PS.ESCORT.k; S.ev.push({ k: 'shield', team }); }
    const c = S.castles[team];
    c.hp = Math.max(0, c.hp - amt);
    S.stat[1 - team].dmgC += amt;
    if (src && src.P) chargeUlt(src, PS.ULT.hitM);
    S.ev.push({ k: 'hitC', team, amt });
  }
  function knock(e, dx, dz, d) { const l = len(dx, dz) || 1; e.kbx += (dx / l) * d * 6; e.kbz += (dz / l) * d * 6; } // 0.17초쯤에 d 만큼 밀림

  // 가까운 적 고르기(캐릭터는 2칸 가깝게 쳐 줌 — 상대가 옆에 있으면 상대를 먼저)
  function pickTarget(S, h) {
    const ot = 1 - h.team, R = h.P.range;
    let best = null, bd = 1e9;
    for (const e of S.byTeam[ot]) if (e.alive) { const d = len(e.x - h.x, e.z - h.z); if (d <= R && d - 2 < bd) { bd = d - 2; best = { k: 'h', e, x: e.x, z: e.z }; } }
    for (const m of S.minions) {
      if (m.team !== ot || m.hp <= 0) continue;
      const d = len(m.x - h.x, m.z - h.z) - m.M.r * 0.5;
      if (d <= R && d < bd) { bd = d; best = { k: 'm', e: m, x: m.x, z: m.z }; }
    }
    const cx = castleX(ot), dc = len(cx - h.x, h.z) - MAP.CR;
    if (dc <= R && dc < bd) { best = { k: 'c', x: cx - sgn(ot) * MAP.CR * 0.6, z: clamp(h.z, -2.5, 2.5) }; }
    return best;
  }

  function fire(S, h) {
    const tg = pickTarget(S, h);
    if (!tg) return false;
    let tx = tg.x, tz = tg.z;
    if (tg.k === 'h') { // 앞질러 겨눔(움직이는 방향) — 방향을 바꾸면 피할 수 있음
      const d = len(tx - h.x, tz - h.z), t = d / PS.SHOT.spd;
      tx += tg.e.vx * t; tz += tg.e.vz * t;
    }
    const dx = tx - h.x, dz = tz - h.z, l = len(dx, dz) || 1;
    h.shotN++;
    const strong = !!(h.P.echo && h.shotN % h.P.echo === 0);
    h.fx = dx / l; h.fz = dz / l; h.shotFlash = 0.25;
    S.shots.push({ eid: S.nid++, team: h.team, by: h, x: h.x + h.fx * 0.8, z: h.z + h.fz * 0.8, dx: h.fx, dz: h.fz, life: (h.P.range + 2.5) / PS.SHOT.spd, strong, hero: h.id });
    S.ev.push({ k: 'shot', eid: h.eid, strong });
    return true;
  }

  function doUlt(S, h) {
    h.ult = 0; S.stat[h.team].ults++;
    const ot = 1 - h.team;
    if (h.P.ult === 'dance') {
      const D = PS.DANCE;
      for (const m of S.minions) if (m.team === ot && m.hp > 0 && len(m.x - h.x, m.z - h.z) <= D.r) { m.danceT = D.t; m.danceBy = h.team; }
      for (const e of S.byTeam[ot]) if (e.alive && len(e.x - h.x, e.z - h.z) <= D.r) { e.stunT = Math.max(e.stunT, D.stun); e.danceT = D.stun; hurtHero(S, e, D.dH * h.k, h); }
      if (len(castleX(ot) - h.x, h.z) - MAP.CR <= D.r) hurtCastle(S, ot, D.dC * h.k, h);
      S.ev.push({ k: 'ult', eid: h.eid, ult: 'dance', x: h.x, z: h.z, r: D.r });
    } else if (h.P.ult === 'ride') {
      h.rideQ = []; for (let i = 0; i < PS.RIDE.n; i++) h.rideQ.push(i * PS.RIDE.gap);
      S.ev.push({ k: 'ult', eid: h.eid, ult: 'ride', x: h.x, z: h.z, r: PS.RIDE.r });
    }
  }
  function rideBurst(S, h, i) {
    const R = PS.RIDE, ot = 1 - h.team;
    for (const m of S.minions) if (m.team === ot && m.hp > 0) { const dx = m.x - h.x, dz = m.z - h.z; if (len(dx, dz) <= R.r) { hurtMinion(S, m, R.dM, h); knock(m, dx, dz, R.kb); } }
    for (const e of S.byTeam[ot]) if (e.alive) { const dx = e.x - h.x, dz = e.z - h.z; if (len(dx, dz) <= R.r) { hurtHero(S, e, R.dH * h.k, h); knock(e, dx, dz, R.kb); } }
    if (len(castleX(ot) - h.x, h.z) - MAP.CR <= R.r) hurtCastle(S, ot, R.dC * h.k, h);
    S.ev.push({ k: 'ride', eid: h.eid, x: h.x, z: h.z, i, r: R.r });
  }

  function bound(e, r) {
    e.x = clamp(e.x, -MAP.L, MAP.L); e.z = clamp(e.z, -MAP.ZW, MAP.ZW);
    for (let t = 0; t < 2; t++) { // 성은 단단함
      const cx = castleX(t), dx = e.x - cx, dz = e.z, d = len(dx, dz), m = MAP.CR + r;
      if (d < m) { if (d < 1e-6) { e.x = cx + sgn(t) * m; } else { e.x = cx + (dx / d) * m; e.z = (dz / d) * m; } }
    }
  }

  function stepHero(S, h, inp) {
    h.shotFlash = Math.max(0, h.shotFlash - DT);
    if (!h.alive) {
      h.respawnT -= DT;
      if (h.respawnT <= 0) {
        h.alive = true; h.hp = h.P.hp; h.x = castleX(h.team) + sgn(h.team) * (MAP.CR + 2.0); h.z = h.lz; h.vx = h.vz = 0; h.cd = 0.3; h.stunT = 0;
        S.ev.push({ k: 'up', eid: h.eid, team: h.team });
      }
      return;
    }
    if (h.danceT > 0) h.danceT = Math.max(0, h.danceT - DT);
    let mx = 0, mz = 0;
    if (h.stunT > 0) h.stunT = Math.max(0, h.stunT - DT);
    else if (inp) { mx = inp.mx || 0; mz = inp.mz || 0; const l = len(mx, mz); if (l > 1) { mx /= l; mz /= l; } }
    const ox = h.x, oz = h.z;
    h.x += mx * h.P.spd * DT + h.kbx * DT; h.z += mz * h.P.spd * DT + h.kbz * DT;
    h.kbx *= 0.82; h.kbz *= 0.82; if (Math.abs(h.kbx) < 0.01) h.kbx = 0; if (Math.abs(h.kbz) < 0.01) h.kbz = 0;
    bound(h, 0.6);
    h.vx = (h.x - ox) / DT; h.vz = (h.z - oz) / DT;
    h.moving = len(mx, mz) > 0.1;
    if (h.moving && h.shotFlash <= 0) { const l = len(mx, mz); h.fx = mx / l; h.fz = mz / l; }
    // 내 성 둘레에서 기운 회복
    if (len(h.x - castleX(h.team), h.z) < MAP.HOME && h.hp < h.P.hp) h.hp = Math.min(h.P.hp, h.hp + PS.REGEN * DT);
    chargeUlt(h, PS.ULT.perSec * DT);
    // 필살기
    if (h.rideQ.length) { for (let i = 0; i < h.rideQ.length; i++) h.rideQ[i] -= DT; while (h.rideQ.length && h.rideQ[0] <= 0) { h.rideQ.shift(); rideBurst(S, h, PS.RIDE.n - h.rideQ.length - 1); } }
    if (h.stunT <= 0 && inp && inp.ult && h.ult >= PS.ULT.full) doUlt(S, h);
    // 평타
    h.cd -= DT;
    if (h.stunT <= 0 && inp && inp.atk && h.cd <= 0) { if (fire(S, h)) h.cd = h.P.cd; }
  }

  function stepShots(S) {
    const out = [];
    for (const s of S.shots) {
      s.x += s.dx * PS.SHOT.spd * DT; s.z += s.dz * PS.SHOT.spd * DT; s.life -= DT;
      const ot = 1 - s.team, h = s.by, k = (s.strong ? PS.ECHO.k : 1) * h.k;
      let hit = false;
      for (const e of S.byTeam[ot]) if (!hit && e.alive && len(e.x - s.x, e.z - s.z) <= PS.SHOT.rHero) {
        hurtHero(S, e, h.P.dH * k, h); if (s.strong) knock(e, s.dx, s.dz, PS.ECHO.kb); hit = true;
      }
      if (!hit) for (const m of S.minions) {
        if (m.team !== ot || m.hp <= 0) continue;
        if (len(m.x - s.x, m.z - s.z) <= PS.SHOT.r + m.M.r) {
          hurtMinion(S, m, h.P.dM * k, h); if (s.strong) knock(m, s.dx, s.dz, PS.ECHO.kb);
          for (const m2 of S.minions) if (m2 !== m && m2.team === ot && m2.hp > 0 && len(m2.x - s.x, m2.z - s.z) <= PS.SHOT.splash + m2.M.r) hurtMinion(S, m2, h.P.dM * 0.5 * k, null); // 소리 방울 둘레 톡
          hit = true; break;
        }
      }
      if (!hit) { const cx = castleX(ot); if (len(cx - s.x, s.z) <= MAP.CR + PS.SHOT.r) { hurtCastle(S, ot, h.P.dC * k, h); hit = true; } }
      if (hit) S.ev.push({ k: 'boom', x: s.x, z: s.z, team: s.team, strong: s.strong, hero: s.hero });
      if (!hit && s.life > 0) out.push(s);
    }
    S.shots = out;
  }

  function stepMinions(S) {
    for (const m of S.minions) {
      if (m.hp <= 0) continue;
      const M = m.M, ot = 1 - m.team, dir = sgn(m.team), late = S.t >= PS.LATE.t, spd = late ? M.spd * PS.LATE.spd : M.spd;
      if (m.danceT > 0) { m.danceT -= DT; if (m.danceT <= 0) { m.danceT = 0; if (m.kind === 'big') hurtMinion(S, m, PS.DANCE.dBig, null); else m.hp = 0; S.ev.push({ k: 'dancePop', eid: m.eid, x: m.x, z: m.z }); } continue; }
      m.x += m.kbx * DT; m.z += m.kbz * DT; m.kbx *= 0.82; m.kbz *= 0.82;
      m.cd -= DT; m.atk = Math.max(0, m.atk - DT);
      // 목표: 가까운 적 웨이브 → 적 캐릭터 → 적 성
      let tg = null, bd = 3.2;
      for (const o of S.minions) { if (o.team !== ot || o.hp <= 0) continue; const d = len(o.x - m.x, o.z - m.z); if (d < bd) { bd = d; tg = o; } }
      if (!tg) for (const e of S.byTeam[ot]) if (e.alive) { const d = len(e.x - m.x, e.z - m.z); if (d < 3.0 && d < bd) { tg = e; bd = d; } }
      const cx = castleX(ot), dcs = len(cx - m.x, m.z) - MAP.CR;
      if (tg) {
        const reach = M.reach + (tg.M ? tg.M.r * 0.5 : 0.3);
        if (bd > reach) { const l = bd || 1; m.x += ((tg.x - m.x) / l) * spd * DT; m.z += ((tg.z - m.z) / l) * spd * DT; }
        else if (m.cd <= 0) { m.cd = M.cd; m.atk = 0.3; if (tg.M) hurtMinion(S, tg, M.dmg, null); else hurtHero(S, tg, M.dmg, m); }
      } else if (dcs <= M.reach) {
        if (m.cd <= 0) { m.cd = M.cd; m.atk = 0.3; hurtCastle(S, ot, late ? M.dmgC * PS.LATE.dmgC : M.dmgC, null); }
      } else {
        m.x += dir * spd * DT;
        m.z += (0 - m.z) * 0.25 * DT; // 길 가운데로 천천히
      }
      bound(m, M.r);
    }
    // 같은 편끼리 겹치지 않게(id 순)
    const A = S.minions;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j]; if (a.hp <= 0 || b.hp <= 0) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = len(dx, dz), m = (a.M.r + b.M.r) * 0.9;
      if (d < m && d > 1e-6) { const p = (m - d) * 0.5; a.x -= (dx / d) * p; a.z -= (dz / d) * p; b.x += (dx / d) * p; b.z += (dz / d) * p; }
      else if (d <= 1e-6) { b.z += 0.05; }
    }
    const live = [];
    for (const m of S.minions) { if (m.hp > 0) live.push(m); else S.ev.push({ k: 'pop', eid: m.eid, x: m.x, z: m.z, team: m.team, big: m.kind === 'big' }); }
    S.minions = live;
  }

  PS.step = function (S, inputs) {
    if (S.over) return;
    S.t += DT; S.step++;
    S.waveT -= DT;
    if (S.waveT <= 0) { S.waveT += PS.WAVE.every; spawnWave(S); }
    if (S.pend.length) { const keep = []; for (const p of S.pend) { p.t -= DT; if (p.t <= 0) { hurtCastle(S, p.team, p.amt, null); S.ev.push({ k: 'popC', team: p.team, amt: p.amt }); } else keep.push(p); } S.pend = keep; }
    for (let i = 0; i < S.heroes.length; i++) stepHero(S, S.heroes[i], inputs[i]);
    stepShots(S);
    stepMinions(S);
    for (let t = 0; t < 2; t++) if (S.castles[t].hp <= 0) { S.over = true; S.win = 1 - t; S.why = 'castle'; }
    if (!S.over && S.t >= PS.TIME) {
      S.over = true; S.why = 'time';
      const a = S.castles[0].hp, b = S.castles[1].hp; S.win = a > b ? 0 : b > a ? 1 : -1;
    }
    if (S.over) S.ev.push({ k: 'over', win: S.win, why: S.why });
  };

  // 결과 지문(두 기기 같은 결과 확인용)
  PS.hash = function (S) {
    let h = 2166136261 >>> 0;
    const add = (v) => { const n = Math.round(v * 1000) | 0; h ^= n & 0xff; h = Math.imul(h, 16777619); h ^= (n >>> 8) & 0xff; h = Math.imul(h, 16777619); h ^= (n >>> 16) & 0xffff; h = Math.imul(h, 16777619); };
    add(S.step); add(S.castles[0].hp); add(S.castles[1].hp); add(S.score[0]); add(S.score[1]);
    for (const e of S.heroes) { add(e.x); add(e.z); add(e.hp); add(e.ult); }
    for (const m of S.minions) { add(m.eid); add(m.x); add(m.z); add(m.hp); }
    return (h >>> 0).toString(16);
  };

  // ── 봇 (규칙 계산 안에서 돎 → 결정적. diff 0 쉬움 · 1 보통 · 2 어려움) ──
  PS.bot = function (S, h, diff) {
    const B = h.bt || (h.bt = { next: 0, inp: { mx: 0, mz: 0, atk: true, ult: false }, mode: 'lane', sz: 1, szT: 0, ultWait: 0 });
    if (S.t < B.next) return B.inp;
    B.next = S.t + [0.45, 0.25, 0.12][diff];
    const inp = B.inp; inp.atk = true; inp.ult = false;
    if (!h.alive) { inp.mx = inp.mz = 0; return inp; }
    const dir = sgn(h.team), ot = 1 - h.team, home = castleX(h.team), duo = S.heroes.length > 2;
    let e = S.byTeam[ot][0], ed = 1e9; for (const o of S.byTeam[ot]) if (o.alive) { const d = len(o.x - h.x, o.z - h.z); if (d < ed) { ed = d; e = o; } } // 가장 가까운 살아 있는 상대(다 쓰러졌으면 !e.alive)
    const CK = S.cmax / PS.CASTLE;
    const lowAt = [0.12, 0.22, 0.28][diff], okAt = [0.6, 0.8, 0.85][diff];
    const danger = e.alive && len(e.x - h.x, e.z - h.z) < 18;
    if (h.hp < h.P.hp * lowAt && (danger || h.hp < h.P.hp * 0.1)) B.mode = 'home';
    if (B.mode === 'home' && (h.hp >= h.P.hp * okAt || (diff > 0 && !e.alive && h.hp > h.P.hp * 0.25))) B.mode = 'lane'; // 상대가 쓰러지면 회복 멈추고 밀러 감
    let gx, gz = h.lz; // 2:2 는 길 위·아래로 갈라 섬
    if (B.mode === 'home') { gx = home + dir * (MAP.CR + 3); gz = 0; }
    else {
      // 내 웨이브 맨 앞 조금 뒤
      let front = -MAP.FRONT;
      for (const m of S.minions) if (m.team === h.team) front = Math.max(front, m.x * dir);
      let want = Math.min(front - 2.5, HIT - 1.5);
      // 상대가 쓰러졌거나 내 웨이브가 성에 붙었으면 성 치러
      const eFar = diff > 0 && e.alive && len(e.x - h.x, e.z - h.z) > 20; // 쉬움은 상대가 멀어도 밀러 가지 않음
      if (!e.alive || front > HIT + 1 || eFar) want = Math.min(Math.max(want, HIT - 2), HIT + 1);
      gx = want * dir;
      // 내 성 지키기: 상대 캐릭터·안개 친구가 성 가까이 오면 돌아가 막음(쉬움은 더 가까이 와야 반응)
      const guard = [11, 14, 17][diff] + (duo ? (h.slot ? 3 : -2) : 0); // 2:2: 둘째가 더 잘 지키고 대표가 더 밀음
      let threat = null;
      if (e.alive && (e.x - home) * dir < guard) threat = e;
      if (!threat) { let bd = 1e9; for (const m of S.minions) if (m.team === ot) { const dd = (m.x - home) * dir; if (dd < guard - 4 && dd < bd) { bd = dd; threat = m; } } }
      // 성 치기 경주: 내가 상대 성 앞이고 내 성이 더 튼튼하면 되돌아가지 않음(보통·어려움)
      const race = diff > 0 && h.x * dir > HIT - 8 && S.castles[h.team].hp >= S.castles[ot].hp * [9, 1.0, 0.85][diff] && (!threat || threat === e || S.castles[h.team].hp > 250 * CK);
      if (race) threat = null;
      if (threat && !(threat === e && h.hp < e.hp * 0.5 && diff > 0)) {
        const keep = threat === e ? 6 : 4, dx = threat.x - h.x, dz = threat.z - h.z, l = len(dx, dz) || 1;
        gx = threat.x - (dx / l) * keep; gz = threat.z - (dz / l) * keep;
        if (threat === e && diff > 0) { B.szT -= 1; if (B.szT <= 0) { B.szT = 4 + ((TG.sr() * 6) | 0); B.sz = TG.sr() < 0.5 ? -1 : 1; } gz += B.sz * 3; }
      } else
      // 상대 캐릭터와 싸울지
      if (e.alive) {
        const d = len(e.x - h.x, e.z - h.z);
        const brave = h.hp >= e.hp * [1.2, 0.8, 0.7][diff];
        if (d < 12 && brave) {
          const keep = 6.5, l = d || 1;
          gx = e.x - ((e.x - h.x) / l) * keep; gz = e.z - ((e.z - h.z) / l) * keep;
          if (diff > 0) { B.szT -= 1; if (B.szT <= 0) { B.szT = 4 + ((TG.sr() * 6) | 0); B.sz = TG.sr() < 0.5 ? -1 : 1; } gz += B.sz * 3; } // 옆걸음(피하기)
        } else if (d < 9 && !brave) { gx = h.x - dir * 6; gz = h.z; }
      }
    }
    let mx = gx - h.x, mz = gz - h.z; const l = len(mx, mz);
    if (l < 0.6) { mx = mz = 0; } else { mx /= l; mz /= l; }
    inp.mx = mx; inp.mz = mz;
    // 필살기
    if (h.ult >= PS.ULT.full) {
      const R = h.P.ult === 'dance' ? PS.DANCE.r - 1 : PS.RIDE.r - 1.5;
      let n = 0; for (const m of S.minions) if (m.team === ot && len(m.x - h.x, m.z - h.z) <= R) n++;
      let eNear = false; for (const o of S.byTeam[ot]) if (o.alive && len(o.x - h.x, o.z - h.z) <= R) eNear = true;
      const nearC = len(castleX(ot) - h.x, h.z) - MAP.CR <= R;
      if (eNear || n >= 3 || nearC) {
        if (diff === 0) { B.ultWait += 1; if (B.ultWait > 3) { inp.ult = true; B.ultWait = 0; } }
        else inp.ult = true;
      }
    }
    return inp;
  };

  PS.botK = (diff) => (diff === 0 ? 0.7 : 1); // 쉬움 봇은 세기 70%
  // 화면 없이 한 판 끝까지(밸런스 측정용) — 둘 다 봇
  PS.simulate = function (o) {
    const d0 = o.diff || [1, 1], d = o.heroes.map((_, i) => d0.length === o.heroes.length ? d0[i] : d0[i % 2]);
    const S = PS.create({ seed: o.seed, heroes: o.heroes, k: d.map(PS.botK) });
    while (!S.over) { S.ev.length = 0; PS.step(S, S.heroes.map((h, i) => PS.bot(S, h, d[i]))); }
    return { win: S.win, why: S.why, t: Math.round(S.t), castles: [Math.round(S.castles[0].hp), Math.round(S.castles[1].hp)], score: S.score.slice(), stat: S.stat, hash: PS.hash(S) };
  };
})();
