/* 에코 제로 공성전 v3 — 규칙 계산(sim) 전용 (2026-12-10)
   대표 12-10: 「브롤스타즈 같은 짧은 실시간 대결(A안)」 → 「모드·캐릭터 다 넣고, 맵도 업그레이드, 더 재밌는 요소도」.
   장르 방식만 참고, 이름·그림·캐릭터·기술은 전부 에코제로 본 게임(heroes.js) 것.
   모드 2: 「음표 쟁탈전」(음표 10개 들고 10초 버티기) · 「스피커 부수기」(상대 큰 스피커 먼저 끄기)
   맵 3: 톱니 광장 · 꽃덤불 미로 · 상자 창고 — 나무 상자(필살기로 부서짐) · 황동 블록(안 부서짐) · 꽃덤불(숨기) · 톱니 점프대 · 에너지 캔 · 황금 음표
   캐릭터 13: 본 게임 주인공 전원, 자기 기본 소리 + 큰 소리(필살기)
   그림과 따로: 같은 시드 + 같은 입력 = 같은 결과. + − × ÷ sqrt 만(삼각함수 X, 방향은 고정 표), 난수는 TG.sr 만.
   전체이용가: 쓰러짐 = 「퐁!」, 피 X. PVP 원칙(12-07): 한 방 X · 멈칫 ≤ 0.8초. 수치는 시험판 [추정] */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const BS = (TG.BRAWL = {});
  BS.V = 5; // 5: 로건 통통 공 20→22 · 모쉬 푸슝 빔 18→19(봇 승률 39%·42% 로 낮아서) / 4: // 12-11 검토2: 멈칫이 이어 붙어 0.8초를 넘던 것 막음(멈칫이 끝나고 0.5초 동안은 다시 안 걸림)
  const DT = (BS.DT = 1 / 30);
  const W = 44, H = 26, HX = 22, HZ = 13;
  BS.MAP = { W, H, HX, HZ, SPAWN: 20.5, SPK: 17 };

  // ── 맵: 왼쪽 위 1/4(22 × 13)만 그림 → 위아래 거울 → 점대칭으로 오른쪽 ──
  // . 길 · # 나무 상자(필살기로 부서짐) · X 황동 블록 · * 꽃덤불 · a→A 톱니 점프대(출발→착지) · c 에너지 캔
  BS.MAPS = {
    plaza: { name: '톱니 광장', rows: [
      '......................',
      '.....................c',
      '..****.......##.......',
      '..****.......##..****.',
      '...a......A...X..****.',
      '......##..............',
      '......##.....*****....',
      '..........X..*****....',
      '..........X...........',
      '...##............##...',
      '...##....****....##...',
      '.........****.........',
      '......................'] },
    maze: { name: '꽃덤불 미로', rows: [
      '......................',
      '..***......***.......c',
      '..***..X...***..XX....',
      '.......X........X.....',
      '...........****.......',
      '..##.......****..***..',
      '..##..***........***..',
      '......***...XX........',
      '..a.........XX...**...',
      '........**.......**.A.',
      '..***...**...#........',
      '..***........#..****..',
      '................****..'] },
    depot: { name: '상자 창고', rows: [
      '......................',
      '.....##........##....c',
      '.....##........##.....',
      '..**......XX..........',
      '..**......XX....###...',
      '......##........###...',
      '......##...**.........',
      '...a.......**...##....',
      '..........A.....##....',
      '....##..##............',
      '....##..##..####......',
      '..........**####..**..',
      '..........**......**..'] },
  };
  BS.MAPIDS = Object.keys(BS.MAPS);
  for (const id of BS.MAPIDS) {
    const m = BS.MAPS[id], g = new Uint8Array(W * H), src = [], dst = [], cans = [];
    const put = (c, r, ch) => {
      g[r * W + c] = ch === '#' ? 1 : ch === '*' ? 2 : ch === 'X' ? 3 : ch === 'a' ? 4 : 0;
      if (ch === 'a') src.push([c, r]); if (ch === 'A') dst.push([c, r]); if (ch === 'c') cans.push([c - HX + 0.5, r - HZ + 0.5]);
    };
    for (let r = 0; r < 13; r++) { if (m.rows[r].length !== 22) throw new Error('맵 줄 길이 ' + id + ' ' + r); for (let c = 0; c < 22; c++) { const ch = m.rows[r][c]; for (const rr of [r, 25 - r]) { put(c, rr, ch); put(W - 1 - c, H - 1 - rr, ch); } } }
    m.grid = g;
    m.pads = src.map(([c, r]) => { let b = null, bd = 1e9; for (const [c2, r2] of dst) { const d = (c2 - c) * (c2 - c) + (r2 - r) * (r2 - r); if (d < bd) { bd = d; b = [c2, r2]; } } return { c, r, x: c - HX + 0.5, z: r - HZ + 0.5, tx: b[0] - HX + 0.5, tz: b[1] - HZ + 0.5 }; });
    m.cans = []; for (const [x, z] of cans) { const o = m.cans.find((p) => Math.abs(p.x - x) < 2.5 && Math.abs(p.z - z) < 2.5); if (o) { o.x = (o.x + x) / 2; o.z = (o.z + z) / 2; } else m.cans.push({ x, z }); }
  }

  // ── 캐릭터 13명: 본 게임(heroes.js · wave.js · heroes4.js · heroes5.js)의 평타·필살기를 그대로 가져옴 ──
  //   세기만 PVP 원칙(heroes5.js H5.PVP: 한 방 X · 멈춤 ≤ 0.8초 · 편 바꾸기 X)에 맞춰 줄임. 수치 [추정]
  // atk.t: arc 퍼지는 파형(본 게임 wave — 벽은 못 넘고 여럿 맞음) · arc+first 고함(처음 맞은 하나에서 멈춤+둘레 멈칫) · shot 한 발 · note 따라가는 음표 · drum 몸 둘레 박자 북 · lob 포물선
  const ARC = (range, half, cosH, dmg, o) => Object.assign({ t: 'arc', spd: 17, range, half, cosH, dmg }, o || {});
  const BEAT = (BS.BEAT = 60 / 122); // 킬라톤 박자(본 게임과 같은 122 BPM, 게임 시간 기준)
  BS.HERO = {
    sefo: { hp: 100, spd: 6.2, reload: 1.15, cd: 0.3, role: '퍼지는 소리', atkN: '소리 방울', ultN: '세포체조!', atk: ARC(8.2, 0.5, 0.87758, 20), ult: { t: 'dance', r: 7.5, dmg: 26, stun: 0.8 } },
    woad: { hp: 90, spd: 6.7, reload: 1.2, cd: 0.3, role: '5번째 「잔향!」', atkN: '잔향 파동', ultN: '드롭 더 라이드!', atk: ARC(8.6, 0.5, 0.87758, 18, { echo: 5 }), ult: { t: 'ride', range: 4.5, air: 0.3, r: 3.2, dmg: 12, n: 3, gap: 0.4, wave: { spd: 16, range: 7, dmg: 9, r: 0.5 } } },
    gunner: { hp: 125, spd: 5.9, reload: 1.25, cd: 0.4, role: '맞으면 멈칫', atkN: '올려놔!', ultN: '좌우로 밀착!', atk: ARC(7.8, 0.5, 0.87758, 19, { first: true, stun: 0.3, splash: 2.0 }), ult: { t: 'push', r: 6, dmg: 22, kb: 5, brk: 3 } },
    moshee: { hp: 88, spd: 6.2, reload: 0.8, cd: 0.22, role: '푸슝푸슝 빠른 빔', atkN: '푸슝 빔', ultN: '픽셀 빔!', atk: { t: 'shot', spd: 30, range: 11.5, dmg: 19, r: 0.42 }, ult: { t: 'sweep', n: 4, range: 9, dur: 1.6, dmg: 10 } },
    berri: { hp: 85, spd: 6.4, reload: 1.1, cd: 0.3, role: '우리 편 회복', atkN: '베리 방울', ultN: '꽃 피었다!', atk: ARC(8.2, 0.5, 0.87758, 19), ult: { t: 'flower', r: 6, dmg: 18, heal: 28, shield: 1.2 } },
    sseni: { hp: 85, spd: 6.6, reload: 1.1, cd: 0.3, role: '물감 구역', atkN: '퍼플팝', ultN: '퍼플팡팡!', atk: ARC(8.4, 0.5, 0.87758, 20), ult: { t: 'zone', kind: 'paint', at: 'self', r: 6, dur: 3, dmg: 5, slow: 0.7, endDmg: 18 } },
    poy: { hp: 90, spd: 6.3, reload: 1.05, cd: 0.3, role: '따라가는 음표', atkN: '딸깍 음표', ultN: '딱 좋게 믹스!', atk: { t: 'note', n: 2, spd: 13, range: 9, dmg: 10, r: 0.35, turn: 0.45 }, ult: { t: 'dance', kind: 'mix', r: 8, dmg: 22, stun: 0.5 } },
    loki: { hp: 110, spd: 6.3, reload: 1.2, cd: 0.4, role: '맞으면 깜짝', atkN: '말풍선 퐁!', ultN: '다 같이 뛰어!', atk: ARC(7.8, 0.5, 0.87758, 18, { first: true, stun: 0.3, splash: 2.0 }), ult: { t: 'push', r: 6.5, dmg: 20, kb: 6, brk: 3 } },
    killaton: { hp: 115, spd: 5.9, reload: 1.1, cd: 0.35, role: '박자 맞춰 「딱!」', atkN: '둥둥 박자 북', ultN: '둥! 떼창!', atk: { t: 'drum', range: 4.6, dmg: 17, rK: 1.3, dK: 1.5, win: 0.16 }, ult: { t: 'drums', dur: 6, reach: 7, dmg: 5, endR: 4, endDmg: 14, brk: 3 } },
    rogun: { hp: 95, spd: 6.5, reload: 1.2, cd: 0.35, role: '하나·둘·셋! 큰 공', atkN: '통통 공', ultN: '알록달록 낙하산!', atk: { t: 'shot', spd: 13, range: 9.5, dmg: 22, r: 0.6, pierce: true, third: { r: 0.95, k: 1.6 } }, ult: { t: 'rings', rs: [7, 7, 7], gap: 0.5, dmg: 12, brk: 3 } },
    annaconda: { hp: 88, spd: 6.6, reload: 1.15, cd: 0.35, role: '갔다가 휙 돌아와요', atkN: '콘다 쪼르르!', ultN: '콘다 별 그리기!', atk: { t: 'shot', spd: 22, range: 7, dmg: 16, r: 0.55, pierce: true, boom: true }, ult: { t: 'lobbig', kind: 'star', range: 5, air: 0.8, r: 5, dmg: 30, slow: 0, brk: 0 } },
    haena: { hp: 105, spd: 6.3, reload: 1.15, cd: 0.3, role: '짧고 넓은 바람', atkN: '햇살 바람', ultN: '쨍쨍 햇님!', atk: ARC(7.2, 0.75, 0.73169, 22), ult: { t: 'sunny', n: 4, gap: 0.6, dmg: 5 } },
    deta: { hp: 90, spd: 6.4, reload: 1.3, cd: 0.4, role: '멀리 던질수록 크게', atkN: '몰래 물풍선', ultN: '깜짝 물통!', atk: { t: 'lob', range: 10, air: 0.5, splash: 1.4, far: [[2, 1.4], [6, 1.8], [99, 2.3]], dmg: 20 }, ult: { t: 'prank', ring: 4, r: 2.5, dur: 6, dmg: 9, uses: 3, rest: 0.8 } },
  };
  BS.IDS = Object.keys(BS.HERO);
  for (const id of BS.IDS) { const P = BS.HERO[id]; P.id = id; P.r = 0.6; P.ammo = 3; }
  BS.ECHO = { k: 1.2, kb: 1.5 };
  BS.ULTK = 0.72;           // 맞힌 피해 1 마다 필살기 충전 %
  BS.REGEN = { wait: 3, perSec: 0.14 };
  BS.RESPAWN = 3;
  BS.SAFE = 1.5;
  BS.NOTE = { first: 4, every: 6, cap: 28, r: 0.85, win: 10, hold: 10, goldEvery: 5, gold: 3 };
  BS.SPK = { hp: 600, hp3: 1000, r: 1.5 };
  BS.CAN = { first: 12, every: 16, t: 6, spd: 1.25, r: 0.9 };
  BS.PAD = { air: 0.6, cd: 1.0 };
  BS.SLOW = 0.6;
  BS.TIME = 150;
  BS.SEE = 3.6;
  BS.REVEAL = 1.0;

  const len = (x, z) => Math.sqrt(x * x + z * z);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const COS = [1, 0.98007, 0.92106, 0.82534], SIN = [0, 0.19867, 0.38942, 0.56464]; // 0·0.2·0.4·0.6 rad
  function rot(x, z, k) { const a = Math.abs(k), c = COS[a], s = (k < 0 ? -1 : 1) * SIN[a]; return [x * c - z * s, x * s + z * c]; }
  const S2 = Math.sqrt(0.5), DIR8 = [[1, 0], [S2, S2], [0, 1], [-S2, S2], [-1, 0], [-S2, -S2], [0, -1], [S2, -S2]];
  const C16 = 0.92388, S16 = 0.38268; // 22.5°
  const DIR16 = []; for (let i = 0; i < 8; i++) { const [x, z] = DIR8[i]; DIR16.push([x, z], [x * C16 - z * S16, x * S16 + z * C16]); }
  BS.DIR16 = DIR16;
  const spawnX = (team) => (team === 0 ? -BS.MAP.SPAWN : BS.MAP.SPAWN);

  // 멈칫 걸기: 한 번 걸리면 그 멈칫이 끝나고 0.5초 뒤까지는 새 멈칫이 안 걸림(PVP 원칙: 멈칫 ≤ 0.8초, 이어 붙이기 X)
  function stun(e, t) { if (e.stunImm > 0) return false; e.stunT = Math.min(0.8, t); e.stunImm = e.stunT + 0.5; return true; }
  BS.create = function (o) {
    TG.simSeed((o.seed >>> 0) || 1);
    const mapId = BS.MAPS[o.map] ? o.map : 'plaza', MP = BS.MAPS[mapId], mode = o.mode === 'spk' ? 'spk' : 'notes';
    const S = { v: BS.V, seed: o.seed, mode, mapId, grid: MP.grid.slice(), pads: MP.pads, t: 0, step: 0, nid: 1, over: false, win: -1, why: '', noteT: BS.NOTE.first, noteN: 0,
      heroes: [], byTeam: [[], []], shots: [], notes: [], zones: [], lobs: [], spk: [], cans: MP.cans.map((c) => ({ x: c.x, z: c.z, on: false, t: BS.CAN.first })), ev: [], hold: [-1, 0], score: [0, 0] };
    const n = o.heroes.length;
    for (let i = 0; i < n; i++) {
      const team = i % 2, id = BS.HERO[o.heroes[i]] ? o.heroes[i] : 'sefo', P = BS.HERO[id], slot = i >> 1, sz = (slot === 0 ? 0 : slot === 1 ? -4 : 4) * (team === 0 ? 1 : -1);
      const h = { eid: S.nid++, team, slot, id, P, sx: spawnX(team), sz, x: spawnX(team), z: sz, fx: team === 0 ? 1 : -1, fz: 0, hp: P.hp, k: (o.k && o.k[i]) || 1,
        alive: true, respawnT: 0, shotN: 0, ammo: P.ammo, reloadT: 0, cd: 0, ult: 0, stunT: 0, stunImm: 0, slowT: 0, hasteT: 0, invT: 0, safeT: 0, padT: 0, kbx: 0, kbz: 0, calmT: 0, revealT: 0, notes: 0, moving: false,
        air: null, danceT: 0, inBush: false, q: [], sweep: null, star: null, drums: null };
      S.heroes.push(h); S.byTeam[team].push(h);
    }
    if (mode === 'spk') for (const team of [0, 1]) { const max = n > 2 ? BS.SPK.hp3 : BS.SPK.hp; S.spk.push({ team, x: team === 0 ? -BS.MAP.SPK : BS.MAP.SPK, z: 0, r: BS.SPK.r, hp: max, max, P: { spd: 0, r: BS.SPK.r }, moving: false, fx: 0, fz: 0 }); const c = (team === 0 ? -BS.MAP.SPK : BS.MAP.SPK) + HX; for (const cc of [c - 1, c]) for (const rr of [HZ - 1, HZ]) S.grid[rr * W + cc] = 5; }   // 5 = 스피커 받침(못 지나감)
    return S;
  };

  const cell = (S, x, z) => { const c = Math.floor(x + HX), r = Math.floor(z + HZ); if (c < 0 || r < 0 || c >= W || r >= H) return 3; return S.grid[r * W + c]; };
  const solid = (S, x, z) => { const v = cell(S, x, z); return v === 1 || v === 3 || v === 5; };
  BS.cell = cell; BS.solid = solid;
  function pushOut(S, h) {
    const r = h.P.r;
    h.x = clamp(h.x, -HX + r, HX - r); h.z = clamp(h.z, -HZ + r, HZ - r);
    const c0 = Math.floor(h.x + HX - r), c1 = Math.floor(h.x + HX + r), r0 = Math.floor(h.z + HZ - r), r1 = Math.floor(h.z + HZ + r);
    for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
      if (cc < 0 || rr < 0 || cc >= W || rr >= H) continue; const g = S.grid[rr * W + cc]; if (g !== 1 && g !== 3 && g !== 5) continue;
      const bx0 = cc - HX, bz0 = rr - HZ, px = clamp(h.x, bx0, bx0 + 1), pz = clamp(h.z, bz0, bz0 + 1), dx = h.x - px, dz = h.z - pz, d = len(dx, dz);
      if (d < r) {
        if (d > 1e-6) { h.x = px + (dx / d) * r; h.z = pz + (dz / d) * r; }
        else { const ex = h.x - (bx0 + 0.5), ez = h.z - (bz0 + 0.5); if (Math.abs(ex) > Math.abs(ez)) h.x = ex > 0 ? bx0 + 1 + r : bx0 - r; else h.z = ez > 0 ? bz0 + 1 + r : bz0 - r; }
      }
    }
  }
  function los(S, x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, d = len(dx, dz), n = Math.ceil(d / 0.4);
    for (let i = 1; i < n; i++) if (solid(S, x0 + (dx * i) / n, z0 + (dz * i) / n)) return false;
    return true;
  }
  BS.los = los;
  function visibleTo(S, h, team) {
    if (!h.alive) return false;
    if (h.team === team || !h.inBush || h.revealT > 0 || h.air) return true;
    for (const e of S.byTeam[team]) if (e.alive && len(e.x - h.x, e.z - h.z) < BS.SEE) return true;
    return false;
  }
  BS.visibleTo = visibleTo;
  const byEid = (S, eid) => { for (const h of S.heroes) if (h.eid === eid) return h; return null; };

  // ── 피해 ──
  function hurt(S, h, amt, src, noCharge) {
    if (!h.alive || amt <= 0 || h.air) return false;
    if (h.safeT > 0 || h.invT > 0) { S.ev.push({ k: 'safe', eid: h.eid, x: h.x, z: h.z }); return false; }
    h.hp -= amt; h.calmT = 0; h.revealT = BS.REVEAL;
    if (src && !noCharge) src.ult = Math.min(100, src.ult + amt * BS.ULTK);
    S.ev.push({ k: 'hit', eid: h.eid, amt: Math.round(amt), x: h.x, z: h.z, by: src ? src.eid : 0 });
    if (h.hp <= 0) pop(S, h, src);
    return true;
  }
  function hurtSpk(S, sp, amt, src, noCharge) {
    if (sp.hp <= 0 || S.over) return;
    sp.hp = Math.max(0, sp.hp - amt); if (src && !noCharge) src.ult = Math.min(100, src.ult + amt * BS.ULTK * 0.5);
    S.ev.push({ k: 'hitS', team: sp.team, amt: Math.round(amt), x: sp.x, z: sp.z, by: src ? src.eid : 0 });
  }
  function pop(S, h, src) {
    h.alive = false; h.hp = 0; h.respawnT = BS.RESPAWN; h.air = null; h.q.length = 0; h.sweep = null; h.star = null; h.drums = null; h.stunT = 0; h.stunImm = 0; h.danceT = 0; h.slowT = 0; h.hasteT = 0;
    S.score[1 - h.team]++;
    const drop = h.notes; h.notes = 0;
    for (let i = 0; i < drop; i++) dropNote(S, h.x, h.z, 1.0 + TG.sr() * 1.6, 1);
    S.ev.push({ k: 'pop', eid: h.eid, team: h.team, x: h.x, z: h.z, drop, by: src ? src.eid : 0 });
  }
  function dropNote(S, x, z, d, v) {
    const dx = TG.sr() * 2 - 1, dz = TG.sr() * 2 - 1, l = len(dx, dz) || 1;
    let nx = clamp(x + (dx / l) * d, -HX + 0.8, HX - 0.8), nz = clamp(z + (dz / l) * d, -HZ + 0.8, HZ - 0.8);
    if (solid(S, nx, nz)) { nx = x; nz = z; }
    const n = { eid: S.nid++, x: nx, z: nz, fx: x, fz: z, age: 0, v };
    S.notes.push(n); S.ev.push({ k: 'note', eid: n.eid, x: nx, z: nz, fx: x, fz: z, v });
  }
  function knock(e, dx, dz, d) { if (e.safeT > 0 || e.invT > 0 || e.air) return; const l = len(dx, dz) || 1; e.kbx += (dx / l) * d * 6; e.kbz += (dz / l) * d * 6; }
  // 둥근 범위 피해(상대 캐릭터 + 스피커). 벽은 무시(필살기·던지기)
  function blast(S, team, x, z, r, dmg, src, o) {
    o = o || {};
    for (const e of S.byTeam[1 - team]) {
      if (!e.alive) continue; const dx = e.x - x, dz = e.z - z, d = len(dx, dz); if (d > r + e.P.r * 0.5) continue;
      if (hurt(S, e, dmg, src, o.noCharge) && e.alive) { if (o.kb) knock(e, dx, dz, o.kb); if (o.slow) e.slowT = Math.max(e.slowT, o.slow); if (o.stun && stun(e, o.stun) && o.dance) e.danceT = o.stun; }
    }
    for (const sp of S.spk) if (sp.team !== team && len(sp.x - x, sp.z - z) < r + sp.r) hurtSpk(S, sp, dmg * (o.spkK || 1), src, o.noCharge);
  }
  // 나무 상자 부수기
  function breakAt(S, x, z, r) {
    const out = []; const c0 = Math.floor(x + HX - r), c1 = Math.floor(x + HX + r), r0 = Math.floor(z + HZ - r), r1 = Math.floor(z + HZ + r);
    for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
      if (cc < 0 || rr < 0 || cc >= W || rr >= H || S.grid[rr * W + cc] !== 1) continue;
      if (len(cc - HX + 0.5 - x, rr - HZ + 0.5 - z) <= r) { S.grid[rr * W + cc] = 0; out.push([cc, rr]); }
    }
    if (out.length) S.ev.push({ k: 'break', cells: out });
  }

  // ── 조준 ──
  function autoAim(S, h, range) {
    let best = null, bd = range + 1.5;
    for (const e of S.byTeam[1 - h.team]) { if (!visibleTo(S, e, h.team) || e.air) continue; const d = len(e.x - h.x, e.z - h.z); if (d < bd) { bd = d; best = e; } }
    if (!best) for (const sp of S.spk) { if (sp.team === h.team || sp.hp <= 0) continue; const d = len(sp.x - h.x, sp.z - h.z) - sp.r; if (d < bd) { bd = d; best = sp; } }
    if (!best) return [h.fx, h.fz, 1];
    const dx = best.x - h.x, dz = best.z - h.z, l = len(dx, dz) || 1; return [dx / l, dz / l, clamp(l / range, 0.15, 1)];
  }
  BS.autoAim = autoAim;
  function aimOf(S, h, inp, range) {
    let ax = inp.ax || 0, az = inp.az || 0, ad = inp.ad == null ? 1 : inp.ad;
    if (!(ax || az)) [ax, az, ad] = autoAim(S, h, range);
    const l = len(ax, az) || 1; return [ax / l, az / l, clamp(ad, 0.15, 1)];
  }
  function mkShot(S, h, dx, dz, A, o) {
    S.shots.push(Object.assign({ eid: S.nid++, team: h.team, src: h.eid, hero: h.id, x: h.x + dx * 0.7, z: h.z + dz * 0.7, dx, dz, spd: A.spd, left: A.range, r: A.r, dmg: A.dmg, pierce: !!A.pierce, bounce: A.bounce || 0, homing: !!A.homing, boom: !!A.boom, kb: 0, hit: [] }, o || {}));
  }
  function landSpot(S, h, dx, dz, dist) { // 벽 안이면 뒤로 물러난 자리
    for (let d = dist; d > 0.4; d -= 0.5) { const x = clamp(h.x + dx * d, -HX + 0.8, HX - 0.8), z = clamp(h.z + dz * d, -HZ + 0.8, HZ - 0.8); if (!solid(S, x, z)) return [x, z]; }
    return [h.x, h.z];
  }

  function fire(S, h, inp) {
    const A = h.P.atk; const [ax, az, ad] = aimOf(S, h, inp, A.range);
    h.fx = ax; h.fz = az; h.safeT = 0; h.ammo -= 1; h.cd = h.P.cd; h.calmT = 0; h.revealT = BS.REVEAL; if (h.reloadT <= 0) h.reloadT = h.P.reload;
    h.shotN++; let strong = false;
    let good = false;
    if (A.t === 'arc') { // 본 게임 파형: 부채꼴 앞줄이 퍼져 나감
      strong = !!A.echo && h.shotN % A.echo === 0;
      S.shots.push({ eid: S.nid++, arc: true, team: h.team, src: h.eid, hero: h.id, ox: h.x, oz: h.z, x: h.x, z: h.z, dx: ax, dz: az, spd: A.spd, rad: 0.4, range: A.range, cosH: A.cosH, dmg: A.dmg * (strong ? BS.ECHO.k : 1), kb: strong ? BS.ECHO.kb : 0, strong, first: !!A.first, stun: A.stun || 0, splash: A.splash || 0, hit: [] });
    }
    else if (A.t === 'shot') { const big = !!A.third && h.shotN % 3 === 0; strong = big; mkShot(S, h, ax, az, A, big ? { r: A.third.r, dmg: A.dmg * A.third.k, strong: true } : null); }
    else if (A.t === 'note') { for (let i = 0; i < A.n; i++) { const [dx, dz] = rot(ax, az, i ? 2 : -2); mkShot(S, h, dx, dz, A, { homing: true, turn: A.turn, left: A.range * 1.4 }); } }
    else if (A.t === 'drum') { // 몸 둘레 북: 박자 바로 앞(0.16초 안)에 누르면 「딱!」
      const ph = S.t - Math.floor(S.t / BEAT) * BEAT; good = BEAT - ph <= A.win || ph <= 0.04; strong = good;
      const r = A.range * (good ? A.rK : 1); blast(S, h.team, h.x, h.z, r, A.dmg * (good ? A.dK : 1), h, { spkK: 0.5 }); S.ev.push({ k: 'drum', eid: h.eid, x: h.x, z: h.z, r, good });
    } else if (A.t === 'lob') {
      const d = A.range * ad, tx = clamp(h.x + ax * d, -HX + 0.5, HX - 0.5), tz = clamp(h.z + az * d, -HZ + 0.5, HZ - 0.5);
      let sp = A.splash; if (A.far) for (const [lim, r] of A.far) if (d <= lim) { sp = r; break; }
      S.lobs.push({ eid: S.nid++, team: h.team, src: h.eid, hero: h.id, x0: h.x, z0: h.z, tx, tz, t: 0, air: A.air, r: sp, dmg: A.dmg, slow: A.slow || 0, brk: 0, big: false });
    }
    S.ev.push({ k: 'shot', eid: h.eid, x: h.x, z: h.z, dx: ax, dz: az, strong, t: A.t, range: A.range, half: A.half || 0, spd: A.spd || 0 });
  }

  function doUlt(S, h, inp) {
    const U = h.P.ult; h.ult = 0; h.revealT = BS.REVEAL; h.safeT = 0; h.calmT = 0;
    const [ax, az, ad] = aimOf(S, h, inp, U.range || 8);
    const ev = { k: 'ult', eid: h.eid, ult: U.t, kind: U.kind, x: h.x, z: h.z, dx: ax, dz: az, r: U.r || 0 };
    switch (U.t) {
      case 'dance': h.danceT = 1.0; blast(S, h.team, h.x, h.z, U.r, U.dmg, h, { noCharge: true, stun: U.stun, dance: true }); break;
      case 'flower': blast(S, h.team, h.x, h.z, U.r, U.dmg, h, { noCharge: true }); // 꽃잎 원 + 우리 편 회복 + 꽃잎 보호막
        for (const m of S.byTeam[h.team]) if (m.alive && len(m.x - h.x, m.z - h.z) < U.r) { if (m.hp < m.P.hp) { m.hp = Math.min(m.P.hp, m.hp + U.heal); S.ev.push({ k: 'heal', eid: m.eid, x: m.x, z: m.z, amt: U.heal }); } m.safeT = Math.max(m.safeT, U.shield); } break;
      case 'drums': h.drums = { t: 0, n: 0 }; break; // 북 친구 4마리가 6초 따라다님
      case 'sunny': for (let i = 0; i < U.n; i++) h.q.push({ t: U.gap * i, k: 'sun', i }); break; // 맵 전체 햇살
      case 'prank': for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const [x, z] = landSpot(S, h, dx, dz, U.ring); S.zones.push({ eid: S.nid++, team: h.team, src: h.eid, kind: 'bucket', x, z, r: U.r, left: U.dur, tick: 9, dmg: U.dmg, heal: 0, uses: U.uses, cd: 0.3, rest: U.rest }); } break;
      case 'push': blast(S, h.team, h.x, h.z, U.r, U.dmg, h, { noCharge: true, kb: U.kb }); breakAt(S, h.x, h.z, U.brk);
        if (U.haste) for (const m of S.byTeam[h.team]) if (m.alive && len(m.x - h.x, m.z - h.z) < U.r) m.hasteT = Math.max(m.hasteT, U.haste); break;
      case 'ride': case 'leap': { h.fx = ax; h.fz = az; const [tx, tz] = landSpot(S, h, ax, az, U.t === 'leap' ? U.range * ad : U.range); h.air = { x0: h.x, z0: h.z, tx, tz, t: 0, dur: U.air, land: U.t }; ev.tx = tx; ev.tz = tz; break; }
      case 'sweep': h.sweep = { t: 0, hit: {} }; break;
      case 'zone': { let x = h.x, z = h.z; if (U.at === 'aim') { x = clamp(h.x + ax * U.range * ad, -HX + 1, HX - 1); z = clamp(h.z + az * U.range * ad, -HZ + 1, HZ - 1); }
        S.zones.push({ eid: S.nid++, team: h.team, src: h.eid, kind: U.kind, x, z, r: U.r, left: U.dur, tick: 0, dmg: U.dmg || 0, heal: U.heal || 0, slow: U.slow || 0, endDmg: U.endDmg || 0 }); ev.x = x; ev.z = z; ev.zone = S.nid - 1; ev.dur = U.dur; break; }
      case 'paint': { h.fx = ax; h.fz = az;
        for (const e of S.byTeam[1 - h.team]) { if (!e.alive) continue; const dx = e.x - h.x, dz = e.z - h.z, d = len(dx, dz); if (d > U.range + e.P.r || (d > 1.2 && (dx * ax + dz * az) / d < 0.76)) continue; if (hurt(S, e, U.dmg, h, true) && e.alive) e.slowT = Math.max(e.slowT, U.slow); }
        for (const sp of S.spk) { if (sp.team === h.team) continue; const dx = sp.x - h.x, dz = sp.z - h.z, d = len(dx, dz); if (d < U.range + sp.r && (dx * ax + dz * az) / d > 0.7) hurtSpk(S, sp, U.dmg, h, true); } ev.range = U.range; break; }
      case 'rings': for (let i = 0; i < U.rs.length; i++) h.q.push({ t: U.gap * i, k: 'ring', i }); break;
      case 'star': h.invT = U.inv; h.star = { t: 0, n: 0 }; break;
      case 'lobbig': { const d = U.range * ad, tx = clamp(h.x + ax * d, -HX + 0.5, HX - 0.5), tz = clamp(h.z + az * d, -HZ + 0.5, HZ - 0.5);
        S.lobs.push({ eid: S.nid++, team: h.team, src: h.eid, hero: h.id, x0: h.x, z0: h.z, tx, tz, t: 0, air: U.air, r: U.r, dmg: U.dmg, slow: U.slow, brk: U.brk, big: true, noCharge: true, kind: U.kind || '' }); ev.tx = tx; ev.tz = tz; break; }
    }
    S.ev.push(ev);
  }

  function stepHero(S, h, inp) {
    if (!h.alive) {
      h.respawnT -= DT;
      if (h.respawnT <= 0) { h.alive = true; h.hp = h.P.hp; h.x = h.sx; h.z = h.sz; h.ammo = h.P.ammo; h.revealT = 0; h.safeT = BS.SAFE; h.kbx = h.kbz = 0; S.ev.push({ k: 'up', eid: h.eid, x: h.x, z: h.z }); }
      return;
    }
    h.safeT = Math.max(0, h.safeT - DT); h.cd = Math.max(0, h.cd - DT); h.stunT = Math.max(0, h.stunT - DT); h.stunImm = Math.max(0, h.stunImm - DT); h.revealT = Math.max(0, h.revealT - DT); h.danceT = Math.max(0, h.danceT - DT);
    h.slowT = Math.max(0, h.slowT - DT); h.hasteT = Math.max(0, h.hasteT - DT); h.invT = Math.max(0, h.invT - DT); h.padT = Math.max(0, h.padT - DT);
    if (h.ammo < h.P.ammo) { h.reloadT -= DT * (h.hasteT > 0 ? 2 : 1); if (h.reloadT <= 0) { h.ammo++; h.reloadT = h.ammo < h.P.ammo ? h.P.reload : 0; } }
    h.calmT += DT; if (h.calmT > BS.REGEN.wait && h.hp < h.P.hp) h.hp = Math.min(h.P.hp, h.hp + h.P.hp * BS.REGEN.perSec * DT);
    // 예약된 것(연달아 쏘기·북 고리·잔향)
    for (let i = 0; i < h.q.length; i++) h.q[i].t -= DT;
    while (h.q.length && h.q[0].t <= 0) {
      const e = h.q.shift();
      if (e.k === 'shot') { mkShot(S, h, e.ax, e.az, h.P.atk); S.ev.push({ k: 'shot', eid: h.eid, x: h.x, z: h.z, dx: e.ax, dz: e.az, t: 'shot' }); }
      else if (e.k === 'ring') { const U = h.P.ult, r = U.rs[e.i]; blast(S, h.team, h.x, h.z, r, U.dmg, h, { noCharge: true, kb: 0.6 }); if (e.i === 0) breakAt(S, h.x, h.z, U.brk); S.ev.push({ k: 'ring', eid: h.eid, x: h.x, z: h.z, r, i: e.i }); }
      else if (e.k === 'sun') { const U = h.P.ult; for (const f of S.byTeam[1 - h.team]) if (f.alive && hurt(S, f, U.dmg, h, true) && f.alive) f.revealT = Math.max(f.revealT, 2); for (const sp of S.spk) if (sp.team !== h.team) hurtSpk(S, sp, U.dmg, h, true); S.ev.push({ k: 'sun', eid: h.eid, i: e.i }); }
      else if (e.k === 'wave') { const Wv = h.P.ult.wave; for (const [dx, dz] of DIR8) mkShot(S, h, dx, dz, Wv, { pierce: true, strong: true, kb: 0.8, ride: true, noCharge: true }); S.ev.push({ k: 'ride', eid: h.eid, x: h.x, z: h.z, i: e.i }); }
    }
    // 공중(점프대·돌진·낙하산): 못 맞고 못 움직임
    if (h.air) {
      const a = h.air; a.t += DT; const k = Math.min(1, a.t / a.dur); h.x = a.x0 + (a.tx - a.x0) * k; h.z = a.z0 + (a.tz - a.z0) * k; h.moving = true;
      if (k >= 1) {
        h.air = null; pushOut(S, h); const U = h.P.ult;
        if (a.land === 'ride') { blast(S, h.team, h.x, h.z, U.r, U.dmg, h, { noCharge: true, kb: 1.6 }); breakAt(S, h.x, h.z, U.r); for (let i = 0; i < U.n; i++) h.q.push({ t: U.gap * i, k: 'wave', i }); S.ev.push({ k: 'land', eid: h.eid, x: h.x, z: h.z, r: U.r }); }
        else if (a.land === 'leap') { blast(S, h.team, h.x, h.z, U.r, U.dmg, h, { noCharge: true, kb: 1.8 }); breakAt(S, h.x, h.z, U.r); S.ev.push({ k: 'land', eid: h.eid, x: h.x, z: h.z, r: U.r }); }
        else S.ev.push({ k: 'padLand', eid: h.eid, x: h.x, z: h.z });
      }
      return;
    }
    // 빙글 빔(모쉬·포이): 4줄이 돎
    if (h.sweep) {
      const U = h.P.ult, sw = h.sweep; sw.t += DT; const idx = Math.floor((sw.t / U.dur) * 32) % 16;
      for (const e of S.byTeam[1 - h.team]) {
        if (!e.alive) continue; const dx = e.x - h.x, dz = e.z - h.z, d = len(dx, dz); if (d > U.range + e.P.r || d < 0.01 || (sw.hit[e.eid] || 0) > S.t) continue;
        for (let b = 0; b < U.n; b++) { const [bx, bz] = DIR16[(idx + b * 4) % 16]; if ((dx * bx + dz * bz) / d > 0.94) { sw.hit[e.eid] = S.t + 0.3; hurt(S, e, U.dmg, h, true); break; } }
      }
      for (const sp of S.spk) if (sp.team !== h.team && len(sp.x - h.x, sp.z - h.z) < U.range + sp.r && (sw.hit['s' + sp.team] || 0) <= S.t) { sw.hit['s' + sp.team] = S.t + 0.3; hurtSpk(S, sp, U.dmg, h, true); }
      if (sw.t >= U.dur) h.sweep = null;
    }
    if (h.drums) { const U = h.P.ult, d = h.drums; d.t += DT;
      if (Math.floor(d.t / BEAT) > d.n) { d.n++; let b = null, bd = U.reach; for (const e of S.byTeam[1 - h.team]) { if (!visibleTo(S, e, h.team) || e.air) continue; const dd = len(e.x - h.x, e.z - h.z); if (dd < bd) { bd = dd; b = e; } }
        if (b) { hurt(S, b, U.dmg, h, true); S.ev.push({ k: 'drumHit', eid: h.eid, x: h.x, z: h.z, tx: b.x, tz: b.z }); } else for (const sp of S.spk) if (sp.team !== h.team && len(sp.x - h.x, sp.z - h.z) < U.reach) { hurtSpk(S, sp, U.dmg, h, true); S.ev.push({ k: 'drumHit', eid: h.eid, x: h.x, z: h.z, tx: sp.x, tz: sp.z }); } }
      if (d.t >= U.dur) { h.drums = null; blast(S, h.team, h.x, h.z, U.endR, U.endDmg, h, { noCharge: true, kb: 0.8 }); breakAt(S, h.x, h.z, U.brk); S.ev.push({ k: 'ring', eid: h.eid, x: h.x, z: h.z, r: U.endR, i: 2 }); } }
    // 별 그리기(옛 갈래): 잠깐 안 맞고 둘레에 별 세 번
    if (h.star) { const U = h.P.ult, st = h.star; st.t += DT; if (st.t >= 0.3 + st.n * 0.6 && st.n < 3) { st.n++; blast(S, h.team, h.x, h.z, U.r, U.dmg, h, { noCharge: true }); S.ev.push({ k: 'starHit', eid: h.eid, x: h.x, z: h.z, r: U.r, i: st.n }); } if (st.t >= U.inv) h.star = null; }
    // 밀림
    if (h.kbx || h.kbz) { h.x += h.kbx * DT; h.z += h.kbz * DT; h.kbx *= 0.82; h.kbz *= 0.82; if (Math.abs(h.kbx) + Math.abs(h.kbz) < 0.05) h.kbx = h.kbz = 0; }
    let mx = inp ? inp.mx : 0, mz = inp ? inp.mz : 0;
    if (h.stunT > 0) mx = mz = 0;
    const ml = len(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    h.moving = ml > 0.1;
    const sp = h.P.spd * (h.k < 1 ? 0.92 : 1) * (h.slowT > 0 ? BS.SLOW : 1) * (h.hasteT > 0 ? BS.CAN.spd : 1) * (h.star ? 1.3 : 1);
    h.x += mx * sp * DT; h.z += mz * sp * DT; pushOut(S, h);
    if (h.moving && h.cd <= 0) { const l = len(mx, mz) || 1; h.fx = mx / l; h.fz = mz / l; }
    const g = cell(S, h.x, h.z); h.inBush = g === 2;
    // 톱니 점프대
    if (g === 4 && h.padT <= 0 && h.stunT <= 0) { const c = Math.floor(h.x + HX), r = Math.floor(h.z + HZ); for (const p of S.pads) if (p.c === c && p.r === r) { h.air = { x0: h.x, z0: h.z, tx: p.tx, tz: p.tz, t: 0, dur: BS.PAD.air, land: 'pad' }; h.padT = BS.PAD.cd + BS.PAD.air; S.ev.push({ k: 'pad', eid: h.eid, x: h.x, z: h.z, tx: p.tx, tz: p.tz }); return; } }
    if (h.stunT > 0 || !inp) return;
    if (inp.ult && h.ult >= 100) { doUlt(S, h, inp); return; }
    if (inp.fire && h.ammo >= 1 && h.cd <= 0) fire(S, h, inp);
  }

  function hitShot(S, s, e, isSpk) {
    const src = byEid(S, s.src);
    if (isSpk) hurtSpk(S, e, s.dmg, src, s.noCharge); else if (hurt(S, e, s.dmg, src, s.noCharge) && e.alive && s.kb) knock(e, s.dx, s.dz, s.kb);
    S.ev.push({ k: 'boom', x: s.x, z: s.z, hero: s.hero, strong: s.strong });
  }
  function stepShots(S) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i], st = s.spd * DT;
      if (s.arc) { // 퍼지는 파형: 앞줄이 닿는 순간 한 번씩. 벽 뒤는 안 맞음
        s.rad += st; const src = byEid(S, s.src); let end = s.rad >= s.range;
        for (const e of S.byTeam[1 - s.team]) {
          if (!e.alive || e.air || s.hit.indexOf(e.eid) >= 0) continue; const dx = e.x - s.ox, dz = e.z - s.oz, d = len(dx, dz);
          if (d > s.rad + 0.3 || d < s.rad - 1.6 || (d > 0.9 && (dx * s.dx + dz * s.dz) / d < s.cosH) || !los(S, s.ox, s.oz, e.x, e.z)) continue;
          s.hit.push(e.eid);
          if (hurt(S, e, s.dmg, src) && e.alive) { if (s.kb) knock(e, dx, dz, s.kb); if (s.stun) stun(e, s.stun); }
          S.ev.push({ k: 'boom', x: e.x, z: e.z, hero: s.hero, strong: s.strong });
          if (s.first) { for (const o of S.byTeam[1 - s.team]) if (o !== e && o.alive && !o.air && o.safeT <= 0 && o.invT <= 0 && len(o.x - e.x, o.z - e.z) < s.splash) stun(o, s.stun); end = true; break; }
        }
        if (!end || !s.first) for (const sp of S.spk) { if (sp.team === s.team || sp.hp <= 0 || s.hit.indexOf('s') >= 0) continue; const dx = sp.x - s.ox, dz = sp.z - s.oz, d = len(dx, dz); if (d - sp.r > s.rad || (dx * s.dx + dz * s.dz) / d < s.cosH - 0.12) continue; s.hit.push('s'); hurtSpk(S, sp, s.dmg, src); S.ev.push({ k: 'boom', x: sp.x - (dx / d) * sp.r, z: sp.z - (dz / d) * sp.r, hero: s.hero, strong: s.strong }); if (s.first) end = true; }
        if (end) S.shots.splice(i, 1); continue;
      }
      if (s.back) { // 콘다가 휙 돌아옴(벽 무시, 어깨로 쏙)
        const o = byEid(S, s.src), dx = o ? o.x - s.x : 0, dz = o ? o.z - s.z : 0, d = len(dx, dz); s.backT += DT;
        if (!o || !o.alive || d < 0.9 || s.backT > 1.5) { S.shots.splice(i, 1); continue; }
        s.dx = dx / d; s.dz = dz / d; s.x += s.dx * st; s.z += s.dz * st;
        for (const e of S.byTeam[1 - s.team]) { if (!e.alive || e.air || s.hit.indexOf(e.eid) >= 0) continue; if (len(e.x - s.x, e.z - s.z) < s.r + e.P.r + 0.15) { s.hit.push(e.eid); hitShot(S, s, e, false); } }
        for (const sp of S.spk) { if (sp.team === s.team || sp.hp <= 0 || s.hit.indexOf('s') >= 0) continue; if (len(sp.x - s.x, sp.z - s.z) < s.r + sp.r) { s.hit.push('s'); hitShot(S, s, sp, true); } }
        continue;
      }
      if (s.homing) { let b = null, bd = 6; for (const e of S.byTeam[1 - s.team]) { if (!visibleTo(S, e, s.team) || e.air) continue; const d = len(e.x - s.x, e.z - s.z); if (d < bd) { bd = d; b = e; } } if (!b) for (const sp of S.spk) { if (sp.team === s.team || sp.hp <= 0) continue; const d = len(sp.x - s.x, sp.z - s.z); if (d < bd + 2) { bd = d; b = sp; } }
        if (b && bd > 0.01) { s.dx += ((b.x - s.x) / bd) * (s.turn || 0.16); s.dz += ((b.z - s.z) / bd) * (s.turn || 0.16); const l = len(s.dx, s.dz) || 1; s.dx /= l; s.dz /= l; } }
      let nx = s.x + s.dx * st, nz = s.z + s.dz * st; s.left -= st;
      let gone = s.left <= 0;
      if (s.boom && (gone || solid(S, nx, nz))) { s.back = true; s.backT = 0; s.hit.length = 0; S.ev.push({ k: 'bounce', x: s.x, z: s.z }); continue; }
      if (!gone && solid(S, nx, nz)) {
        if (s.bounce > 0) { s.bounce--; const bxs = solid(S, nx, s.z), bzs = solid(S, s.x, nz); if (bxs || !bzs) s.dx = -s.dx; if (bzs || !bxs) s.dz = -s.dz; nx = s.x; nz = s.z; s.hit.length = 0; S.ev.push({ k: 'bounce', x: s.x, z: s.z }); }
        else { gone = true; S.ev.push({ k: 'boom', x: nx, z: nz, hero: s.hero, wall: true }); }
      }
      s.x = nx; s.z = nz;
      if (!gone) for (const e of S.byTeam[1 - s.team]) {
        if (!e.alive || e.air || s.hit.indexOf(e.eid) >= 0) continue;
        if (len(e.x - s.x, e.z - s.z) < s.r + e.P.r + 0.15) { s.hit.push(e.eid); hitShot(S, s, e, false); if (!s.pierce) { gone = true; break; } }
      }
      if (!gone) for (const sp of S.spk) { if (sp.team === s.team || sp.hp <= 0 || s.hit.indexOf('s') >= 0) continue; if (len(sp.x - s.x, sp.z - s.z) < s.r + sp.r) { s.hit.push('s'); hitShot(S, s, sp, true); if (!s.pierce) { gone = true; break; } } }
      if (gone) S.shots.splice(i, 1);
    }
    for (let i = S.lobs.length - 1; i >= 0; i--) {
      const b = S.lobs[i]; b.t += DT; if (b.t < b.air) continue;
      blast(S, b.team, b.tx, b.tz, b.r, b.dmg, byEid(S, b.src), { noCharge: b.noCharge, slow: b.slow, kb: b.big ? 1.2 : 0 }); if (b.brk) breakAt(S, b.tx, b.tz, b.brk);
      S.ev.push({ k: 'splash', x: b.tx, z: b.tz, r: b.r, hero: b.hero, big: b.big, kind: b.kind || '' }); S.lobs.splice(i, 1);
    }
    for (let i = S.zones.length - 1; i >= 0; i--) {
      const z = S.zones[i], src = byEid(S, z.src); z.left -= DT;
      if (z.kind === 'bucket') { // 깜짝 물통: 상대가 가까이 오면 꽃 물뿌리개(통마다 3번), 끝나면 남은 통 깜짝
        z.cd -= DT; let near = false; for (const e of S.byTeam[1 - z.team]) if (e.alive && !e.air && len(e.x - z.x, e.z - z.z) < z.r) { near = true; break; }
        if (near && z.cd <= 0) { z.cd = z.rest; z.uses--; blast(S, z.team, z.x, z.z, z.r + 0.5, z.dmg, src, { noCharge: true, slow: 0.5 }); S.ev.push({ k: 'sprinkle', x: z.x, z: z.z, r: z.r + 0.5 }); }
        if (z.uses <= 0 || z.left <= 0) { if (z.uses > 0) { blast(S, z.team, z.x, z.z, z.r + 1, z.dmg, src, { noCharge: true }); S.ev.push({ k: 'sprinkle', x: z.x, z: z.z, r: z.r + 1, end: true }); } S.zones.splice(i, 1); }
        continue;
      }
      z.tick -= DT;
      if (z.tick <= 0) { z.tick = 0.5;
        if (z.dmg) blast(S, z.team, z.x, z.z, z.r, z.dmg, src, { noCharge: true, slow: z.slow });
        if (z.heal) for (const m of S.byTeam[z.team]) if (m.alive && m.hp < m.P.hp && len(m.x - z.x, m.z - z.z) < z.r) { m.hp = Math.min(m.P.hp, m.hp + z.heal); S.ev.push({ k: 'heal', eid: m.eid, x: m.x, z: m.z, amt: z.heal }); } }
      if (z.left <= 0) { if (z.endDmg) { blast(S, z.team, z.x, z.z, z.r, z.endDmg, src, { noCharge: true }); S.ev.push({ k: 'zoneEnd', x: z.x, z: z.z, r: z.r, kind: z.kind }); } S.zones.splice(i, 1); }
    }
  }

  function stepItems(S) {
    if (S.mode === 'notes') {
      S.noteT -= DT;
      if (S.noteT <= 0 && S.notes.length < BS.NOTE.cap) { S.noteT = BS.NOTE.every; S.noteN++; const gold = S.noteN % BS.NOTE.goldEvery === 0; dropNote(S, 0, 0, 1.4 + TG.sr() * 1.4, gold ? BS.NOTE.gold : 1); S.ev.push({ k: 'mine', gold }); }
      for (let i = S.notes.length - 1; i >= 0; i--) {
        const n = S.notes[i]; n.age += DT; if (n.age < 0.45) continue;
        for (const h of S.heroes) { if (!h.alive || h.air || len(h.x - n.x, h.z - n.z) > BS.NOTE.r + h.P.r) continue; h.notes += n.v; S.notes.splice(i, 1); S.ev.push({ k: 'pick', eid: h.eid, note: n.eid, team: h.team, v: n.v }); break; }
      }
    }
    for (const c of S.cans) {
      if (!c.on) { c.t -= DT; if (c.t <= 0) { c.on = true; S.ev.push({ k: 'can', x: c.x, z: c.z }); } continue; }
      for (const h of S.heroes) { if (!h.alive || h.air || len(h.x - c.x, h.z - c.z) > BS.CAN.r + h.P.r) continue; c.on = false; c.t = BS.CAN.every; h.hasteT = BS.CAN.t; h.ammo = h.P.ammo; S.ev.push({ k: 'canPick', eid: h.eid, x: c.x, z: c.z }); break; }
    }
  }
  BS.teamNotes = (S, t) => { let n = 0; for (const h of S.byTeam[t]) n += h.notes; return n; };

  function stepWin(S) {
    if (S.mode === 'notes') {
      const a = BS.teamNotes(S, 0), b = BS.teamNotes(S, 1), lead = a >= BS.NOTE.win && a > b ? 0 : b >= BS.NOTE.win && b > a ? 1 : -1;
      if (lead !== S.hold[0]) { S.hold = [lead, lead < 0 ? 0 : BS.NOTE.hold]; S.ev.push({ k: 'hold', team: lead }); }
      else if (lead >= 0) { S.hold[1] -= DT; if (S.hold[1] <= 0) { S.over = true; S.win = lead; S.why = 'notes'; } }
      if (!S.over && S.t >= BS.TIME) { S.over = true; S.win = a > b ? 0 : b > a ? 1 : -1; S.why = 'time'; }
    } else {
      const a = S.spk[0].hp, b = S.spk[1].hp;
      if (a <= 0 || b <= 0) { S.over = true; S.win = a <= 0 && b <= 0 ? -1 : a <= 0 ? 1 : 0; S.why = 'spk'; }
      else if (S.t >= BS.TIME) { const pa = a / S.spk[0].max, pb = b / S.spk[1].max; S.over = true; S.win = pa > pb ? 0 : pb > pa ? 1 : S.score[0] > S.score[1] ? 0 : S.score[1] > S.score[0] ? 1 : -1; S.why = 'time'; }
    }
    if (S.over) S.ev.push({ k: 'over', win: S.win, why: S.why });
  }

  BS.step = function (S, inputs) {
    if (S.over) return;
    S.step++; S.t += DT;
    for (let i = 0; i < S.heroes.length; i++) stepHero(S, S.heroes[i], inputs[i]);
    stepShots(S); stepItems(S); stepWin(S);
  };

  BS.hash = function (S) {
    let x = 2166136261 >>> 0;
    const add = (v) => { x = Math.imul(x ^ (Math.round(v * 1000) | 0), 16777619) >>> 0; };
    add(S.step); for (const e of S.heroes) { add(e.x); add(e.z); add(e.hp); add(e.ult); add(e.notes); } add(S.notes.length); add(S.score[0]); add(S.score[1]); for (const sp of S.spk) add(sp.hp);
    return x.toString(16);
  };

  // ───────── 컴퓨터 친구(봇) ─────────
  // 벽 너머로 안 쏨 · 탄 없으면 벽 뒤 · 수풀에서 기다림 · 음표 많이 든 상대부터 · 음표 든 우리 편 지키기 · 상대가 버티면 다 같이 막기 · 스피커 지키기/치기
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const dist = new Int16Array(W * H), queue = new Int16Array(W * H);
  const wall = (S, i) => S.grid[i] === 1 || S.grid[i] === 3 || S.grid[i] === 5;
  function flow(S, gx, gz) {
    dist.fill(-1); let c = clamp(Math.floor(gx + HX), 0, W - 1), r = clamp(Math.floor(gz + HZ), 0, H - 1);
    if (wall(S, r * W + c)) { for (const [dx, dz] of DIRS) { const cc = c + dx, rr = r + dz; if (cc >= 0 && rr >= 0 && cc < W && rr < H && !wall(S, rr * W + cc)) { c = cc; r = rr; break; } } }
    let qh = 0, qt = 0; dist[r * W + c] = 0; queue[qt++] = r * W + c;
    while (qh < qt) {
      const id = queue[qh++], cc = id % W, rr = (id / W) | 0, d = dist[id];
      for (let k = 0; k < 4; k++) { const nc = cc + DIRS[k][0], nr = rr + DIRS[k][1]; if (nc < 0 || nr < 0 || nc >= W || nr >= H) continue; const ni = nr * W + nc; if (wall(S, ni) || dist[ni] >= 0) continue; dist[ni] = d + 1; queue[qt++] = ni; }
    }
  }
  function steer(S, h, gx, gz) {
    if (len(gx - h.x, gz - h.z) < 1.2) { const dx = gx - h.x, dz = gz - h.z, l = len(dx, dz) || 1; return l < 0.25 ? [0, 0] : [dx / l, dz / l]; }
    flow(S, gx, gz);
    const c = clamp(Math.floor(h.x + HX), 0, W - 1), r = clamp(Math.floor(h.z + HZ), 0, H - 1), here = dist[r * W + c];
    let best = null, bd = here < 0 ? 9999 : here;
    for (const [dx, dz] of DIRS) {
      const nc = c + dx, nr = r + dz; if (nc < 0 || nr < 0 || nc >= W || nr >= H) continue;
      const d = dist[nr * W + nc]; if (d < 0) continue;
      if (dx && dz && (wall(S, r * W + nc) || wall(S, nr * W + c))) continue;
      const sc = d + (dx && dz ? 0.4 : 0); if (sc < bd) { bd = sc; best = [nc - HX + 0.5 - h.x, nr - HZ + 0.5 - h.z]; }
    }
    if (!best) { const dx = gx - h.x, dz = gz - h.z, l = len(dx, dz) || 1; return [dx / l, dz / l]; }
    const l = len(best[0], best[1]) || 1; return [best[0] / l, best[1] / l];
  }
  function findCell(S, h, rad, ok) {
    const c0 = Math.floor(h.x + HX), r0 = Math.floor(h.z + HZ); let best = null, bd = 99;
    for (let r = r0 - rad; r <= r0 + rad; r++) for (let c = c0 - rad; c <= c0 + rad; c++) {
      if (c < 1 || r < 1 || c >= W - 1 || r >= H - 1 || wall(S, r * W + c)) continue;
      const x = c - HX + 0.5, z = r - HZ + 0.5; if (!ok(x, z, S.grid[r * W + c])) continue;
      const d = len(x - h.x, z - h.z); if (d < bd) { bd = d; best = [x, z]; }
    }
    return best;
  }
  BS.botK = (diff) => [0.9, 1, 1][diff] || 1;
  const BOT = [
    { err: 0.42, react: 0.55, fireP: 0.45, lead: 0, retreatHp: 0, cover: false, bush: false, team: false, probe: false },
    { err: 0.2, react: 0.3, fireP: 0.8, lead: 0.5, retreatHp: 0.3, cover: true, bush: true, team: true, probe: false },
    { err: 0.07, react: 0.15, fireP: 1, lead: 1, retreatHp: 0.38, cover: true, bush: true, team: true, probe: true },
  ];
  const KEEP = { arc: 0.6, shot: 0.75, note: 0.7, drum: 0.45, lob: 0.8 };
  BS.bot = function (S, h, diff) {
    const C = BOT[diff] || BOT[1];
    const B = h.bt || (h.bt = { next: 0, inp: { mx: 0, mz: 0, ax: 0, az: 0, ad: 1, fire: false, ult: false }, strafe: 1, strafeT: 0, seenT: 0, lastX: 0, lastZ: 0, lastT: -9, probeT: 0 });
    const inp = B.inp; inp.fire = false; inp.ult = false; inp.ad = 1;
    if (!h.alive) { inp.mx = inp.mz = 0; return inp; }
    B.strafeT -= DT; if (B.strafeT <= 0) { B.strafe = TG.sr() < 0.5 ? -1 : 1; B.strafeT = 0.5 + TG.sr() * 0.9; }
    const A = h.P.atk, U = h.P.ult, R = A.range, lobA = A.t === 'lob' || A.t === 'drum', foes = S.byTeam[1 - h.team], mates = S.byTeam[h.team];
    const mine = BS.teamNotes(S, h.team), theirs = BS.teamNotes(S, 1 - h.team);
    const eSpk = S.spk.length ? S.spk[1 - h.team] : null, mSpk = S.spk.length ? S.spk[h.team] : null;
    let foe = null, fs = -99, fd = 99, near = null, nd = 99;
    for (const e of foes) {
      if (!visibleTo(S, e, h.team) || e.air) continue;
      const d = len(e.x - h.x, e.z - h.z); if (d < nd) { nd = d; near = e; }
      if (d > R + 0.5 || e.safeT > 0 || e.invT > 0 || (!lobA && !los(S, h.x, h.z, e.x, e.z))) continue;
      const sc = -d + (C.team ? e.notes * 1.2 : 0) + (1 - e.hp / e.P.hp) * 4; if (sc > fs) { fs = sc; foe = e; fd = d; }
    }
    // 스피커 부수기: 쏠 캐릭터가 없으면 상대 스피커
    let tgt = foe, td = fd, tSpk = false;
    if (!tgt && eSpk && eSpk.hp > 0) {
      const dc = len(eSpk.x - h.x, eSpk.z - h.z), d = dc - eSpk.r, ux = (eSpk.x - h.x) / dc, uz = (eSpk.z - h.z) / dc;
      if (d < R && (lobA || los(S, h.x, h.z, eSpk.x - ux * (eSpk.r + 0.3), eSpk.z - uz * (eSpk.r + 0.3)))) { tgt = eSpk; td = dc; tSpk = true; }
    }
    if (near) { B.lastX = near.x; B.lastZ = near.z; B.lastT = S.t; B.lastBush = near.inBush; }
    if (tgt) B.seenT += DT; else B.seenT = 0;
    if (tgt && B.seenT > (tSpk ? 0.1 : C.react) && h.ammo >= 1 && h.cd <= 0 && TG.sr() < C.fireP * 0.5) {
      const spd = A.spd || 14, t = tSpk ? 0 : (lobA ? A.air : td / spd) * C.lead; let ax = tgt.x + (tgt.moving ? tgt.fx * tgt.P.spd * t : 0) - h.x, az = tgt.z + (tgt.moving ? tgt.fz * tgt.P.spd * t : 0) - h.z;
      const l = len(ax, az) || 1; ax /= l; az /= l; const e = (TG.sr() * 2 - 1) * C.err * (tSpk ? 0.2 : 1); inp.ax = ax - az * e; inp.az = az + ax * e; inp.ad = clamp(l / R, 0.15, 1); inp.fire = true;
    } else if (C.probe && !near && h.ammo >= 3 && h.cd <= 0 && S.t - B.lastT < 1.6 && B.lastBush && S.t > B.probeT) {
      const dx = B.lastX - h.x, dz = B.lastZ - h.z, d = len(dx, dz);
      if (d < R && d > 0.5 && (lobA || los(S, h.x, h.z, B.lastX, B.lastZ))) { inp.ax = dx / d; inp.az = dz / d; inp.ad = clamp(d / R, 0.15, 1); inp.fire = true; B.probeT = S.t + 1.2; }
    }
    // 필살기
    if (h.ult >= 100) {
      const cnt = (r) => { let n = 0; for (const e of foes) if (e.alive && !e.air && len(e.x - h.x, e.z - h.z) < r) n++; return n; };
      const need = foes.length > 1 && C.team ? 2 : 1, hurry = h.hp < h.P.hp * 0.5 || theirs >= BS.NOTE.win;
      const spkC = eSpk && eSpk.hp > 0 ? len(eSpk.x - h.x, eSpk.z - h.z) : 99, spkNear = spkC - (eSpk ? eSpk.r : 0);
      const aimAt = (o, d, range) => { inp.ult = true; inp.ax = (o.x - h.x) / (d || 1); inp.az = (o.z - h.z) / (d || 1); inp.ad = clamp(d / range, 0.15, 1); };
      switch (U.t) {
        case 'dance': case 'push': case 'star': case 'flower': { const n = cnt(U.r - 1); if (n >= need || (n >= 1 && hurry) || spkNear < U.r - 1) inp.ult = true; break; }
        case 'drums': { const n = cnt(U.reach - 1); if (n >= 1 || spkNear < U.reach - 1) inp.ult = true; break; }
        case 'sunny': { let n = 0; for (const e of foes) if (e.alive) n++; if (n >= need || (n >= 1 && (hurry || eSpk))) inp.ult = true; break; }
        case 'prank': { const n = cnt(U.ring + U.r); if (n >= 1 || spkNear < U.ring) inp.ult = true; break; }
        case 'rings': { const n = cnt(U.rs[2] - 1); if (n >= need || (n >= 1 && hurry) || spkNear < U.rs[1]) inp.ult = true; break; }
        case 'sweep': { const n = cnt(U.range - 1); if (n >= need || (n >= 1 && hurry) || spkNear < U.range - 1) inp.ult = true; break; }
        case 'zone': if (U.at === 'self') { let low = h.hp < h.P.hp * 0.55; for (const m of mates) if (m !== h && m.alive && m.hp < m.P.hp * 0.5 && len(m.x - h.x, m.z - h.z) < U.r) low = true; if (low) inp.ult = true; }
          else if (near && nd < U.range) aimAt(near, nd, U.range); else if (spkC < U.range) aimAt(eSpk, spkC, U.range); break;
        case 'paint': if (foe && fd < U.range - 1) aimAt(foe, fd, U.range); else if (spkNear < U.range - 2) aimAt(eSpk, spkC, U.range); break;
        case 'ride': if (foe && fd < U.range + 3) aimAt(foe, fd, U.range); else if (spkNear < U.range + 1) aimAt(eSpk, spkC, U.range); break;
        case 'leap': if (near && nd < U.range && nd > 2) aimAt(near, nd, U.range); else if (spkNear < U.range && spkNear > 1.5) aimAt(eSpk, spkNear - 0.5, U.range); break;
        case 'lobbig': if (near && nd < U.range + U.r * 0.6 && nd > 1) aimAt(near, Math.min(nd, U.range), U.range); else if (spkC < U.range) aimAt(eSpk, spkC, U.range); break;
      }
    }
    if (B.next > S.t) return inp;
    B.next = S.t + 0.2;
    // ── 어디로 갈까 ──
    const home = h.sx, lowHp = h.hp < h.P.hp * C.retreatHp, side = h.team === 0 ? -1 : 1, keep = KEEP[A.t] || 0.7;
    let carrier = null, cn = 0; for (const m of mates) if (m.alive && m.notes > cn) { cn = m.notes; carrier = m; }
    let thief = null, tn = 0; for (const e of foes) if (e.alive && e.notes > tn) { tn = e.notes; thief = e; }
    const weHold = S.hold[0] === h.team, theyHold = S.hold[0] === 1 - h.team;
    let gx = 0, gz = 0, mode = 'mid';
    const threat = near && nd < near.P.atk.range + 1 && los(S, h.x, h.z, near.x, near.z);
    const strafeTo = (o, d) => { const want = R * keep, dx = h.x - o.x, dz = h.z - o.z, l = d || 1, ux = dx / l, uz = dz / l, k = (want - d) * 0.9; gx = h.x + ux * k - uz * B.strafe * 2.4; gz = h.z + uz * k + ux * B.strafe * 2.4; };
    let can = null; if (!threat) for (const c of S.cans) if (c.on && len(c.x - h.x, c.z - h.z) < 7) can = c;   // 가까운 에너지 캔
    if ((weHold && h.notes >= 3) || (lowHp && (h.notes > 0 || threat)) || (C.team && h.notes >= 6 && mine > theirs && !theyHold)) {
      mode = 'back'; gx = home * 0.8; gz = h.sz;
      if (C.cover && threat) { const cv = findCell(S, h, 4, (x, z) => !los(S, x, z, near.x, near.z) && (x - h.x) * side > -1.5); if (cv) { gx = cv[0]; gz = cv[1]; } }
    } else if (C.team && theyHold && thief) {
      mode = 'hunt'; if (visibleTo(S, thief, h.team)) { gx = thief.x; gz = thief.z; } else if (S.t - B.lastT < 3) { gx = B.lastX; gz = B.lastZ; } else { gx = -home * 0.75; gz = (h.slot === 1 ? 5 : h.slot === 2 ? -5 : 0) * side; }
      if (foe && fd < R * keep) strafeTo(foe, fd);
    } else if (C.cover && h.ammo < 1 && threat) {
      mode = 'cover'; const cv = findCell(S, h, 4, (x, z) => !los(S, x, z, near.x, near.z)); if (cv) { gx = cv[0]; gz = cv[1]; } else { gx = h.x + (h.x - near.x); gz = h.z + (h.z - near.z); }
    } else if (foe && !(S.mode === 'spk' && S.t > 40 && !lowHp && fd > 3.5 && h.slot !== 2 && len(foe.x - mSpk.x, foe.z - mSpk.z) > 9)) { mode = 'fight'; strafeTo(foe, fd); }
    else if (can) { mode = 'can'; gx = can.x; gz = can.z; }
    else if (S.mode === 'spk') {
      // 상대가 우리 스피커에 붙었으면(내가 지킴이거나 가까우면) 지키러, 아니면 상대 스피커 치러
      let raider = null, rd = 99; for (const e of foes) { if (!e.alive) continue; const d = len(e.x - mSpk.x, e.z - mSpk.z); if (d < rd) { rd = d; raider = e; } }
      const guard = h.slot === 2 || (mates.length === 1 && rd < 7) || len(h.x - mSpk.x, h.z - mSpk.z) < 9;
      if (raider && rd < 9 && guard) { mode = 'defend'; gx = raider.x; gz = raider.z; }
      else if (near && nd < R + 4) { mode = 'push'; gx = near.x; gz = near.z; }
      else if (tSpk) { mode = 'siege'; gx = h.x; gz = h.z + B.strafe * 1.5; }
      else { mode = 'siege'; const off = R * 0.7 + eSpk.r; gx = eSpk.x + side * off * 0.9; gz = eSpk.z + (h.slot === 1 ? 1 : h.slot === 2 ? -1 : 0) * side * off * 0.5; }
    } else {
      let note = null, bn = 99;
      for (const n of S.notes) {
        const d = len(n.x - h.x, n.z - h.z); let skip = false;
        if (C.team) for (const m of mates) if (m !== h && m.alive && len(n.x - m.x, n.z - m.z) < d - 1) { skip = true; break; }
        if (skip) continue; const sc = d + Math.abs(n.x - home) * 0.12 - (n.v > 1 ? 4 : 0); if (sc < bn) { bn = sc; note = n; }
      }
      if (note) { mode = 'note'; gx = note.x; gz = note.z; }
      else if (C.team && weHold && carrier && carrier !== h) { mode = 'guard'; gx = carrier.x - side * 3.5; gz = carrier.z + (h.slot === 1 ? 2.5 : -2.5) * side; }
      else if (near && nd < R + 5) { mode = 'push'; gx = near.x; gz = near.z; }
      else {
        gx = side * (2.5 + h.slot * 2.2); gz = (h.slot === 1 ? -4.5 : h.slot === 2 ? 4.5 : 0) * -side;
        if (C.bush) { const bu = findCell(S, { x: gx, z: gz }, 5, (x, z, g) => g === 2 && x * side > 0.5); if (bu) { mode = 'bush'; gx = bu[0]; gz = bu[1]; } }
      }
    }
    B.mode = mode;
    gx = clamp(gx, -HX + 1, HX - 1); gz = clamp(gz, -HZ + 1, HZ - 1);
    const [mx, mz] = steer(S, h, gx, gz); inp.mx = Math.round(mx * 100) / 100; inp.mz = Math.round(mz * 100) / 100;
    return inp;
  };

  // 봇끼리 한 판 (밸런스 측정)
  BS.simulate = function (o) {
    const d1 = o.diff == null ? 1 : o.diff, d0 = o.diff0 == null ? 1 : o.diff0;
    const S = BS.create({ seed: o.seed, heroes: o.heroes, map: o.map, mode: o.mode, k: o.heroes.map((_, i) => (i % 2 ? BS.botK(d1) : 1)) });
    let n = 0; while (!S.over && n < (BS.TIME + 5) / DT) { const ins = S.heroes.map((h, i) => BS.bot(S, h, i % 2 ? d1 : d0)); BS.step(S, ins); S.ev.length = 0; n++; }
    return { win: S.win, why: S.why, t: Math.round(S.t), score: S.score.slice(), notes: [BS.teamNotes(S, 0), BS.teamNotes(S, 1)], spk: S.spk.map((s) => Math.round(s.hp)), hash: BS.hash(S) };
  };

  // 12-11 순위 대전 1단계: 기록으로 다시 돌리기(서버 검산 · 기기 자체 확인). 0번 = 사람(기록), 나머지 = 봇. 화면 쪽(brawl.js frame)과 순서가 똑같아야 함
  //   o = { seed, heroes, map, mode, diff, in: [[step, mx, mz, ax, az, fire, ult, ad], …] }  기록이 없는 틱 = 앞 기록의 이동 그대로 + 공격 X
  BS.replay = function (o) {
    const d = o.diff === 0 || o.diff === 2 ? o.diff : 1, L = Array.isArray(o.in) ? o.in : [], max = Math.ceil((BS.TIME + 5) / DT);
    if (!Array.isArray(o.heroes) || o.heroes.length < 2 || o.heroes.length % 2 || o.heroes.some((id) => !BS.HERO[id])) return { ok: false, bad: 'heroes' };
    if (L.length > max) return { ok: false, bad: 'long' };
    let prev = -1; for (const e of L) { // 기록 모양 검사: 틱 순서 · 이동/조준 크기 ≤ 1 · 거리 0~1
      if (!Array.isArray(e) || e.length < 8 || e[0] !== (e[0] | 0) || e[0] <= prev) return { ok: false, bad: 'order' }; prev = e[0];
      for (let i = 1; i < 8; i++) if (typeof e[i] !== 'number' || e[i] !== e[i]) return { ok: false, bad: 'num' };
      if (e[1] * e[1] + e[2] * e[2] > 1.05 || e[3] * e[3] + e[4] * e[4] > 1.05 || e[7] < 0 || e[7] > 1) return { ok: false, bad: 'range' };
    }
    const S = BS.create({ seed: o.seed, heroes: o.heroes, map: o.map, mode: o.mode || 'notes', k: o.heroes.map((_, i) => (i % 2 ? BS.botK(d) : 1)) });
    let j = 0, mx = 0, mz = 0, n = 0;
    while (!S.over && n < max) {
      let a = { mx, mz, ax: 0, az: 0, ad: 1, fire: false, ult: false };
      if (j < L.length && L[j][0] === S.step) { const e = L[j++]; mx = e[1]; mz = e[2]; a = { mx, mz, ax: e[3], az: e[4], ad: e[7], fire: !!e[5], ult: !!e[6] }; }
      else if (j < L.length && L[j][0] < S.step) return { ok: false, bad: 'step' };
      const ins = [a]; for (let i = 1; i < S.heroes.length; i++) ins.push(BS.bot(S, S.heroes[i], i % 2 ? d : 1));
      BS.step(S, ins); S.ev.length = 0; n++;
    }
    return { ok: S.over, bad: S.over ? '' : 'notOver', win: S.win, why: S.why, steps: S.step, t: Math.round(S.t), score: S.score.slice(), notes: [BS.teamNotes(S, 0), BS.teamNotes(S, 1)], hash: BS.hash(S), v: BS.V };
  };
})();
