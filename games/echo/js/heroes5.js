/* 톱니골 던전 — 12-07 캐릭터 공격 개편(TG.H5): 포이·로키·킬라톤·해나·애나콘다 새 평타·필살기
   기획 = 게임팀회의_20261207_캐릭터공격개편.md 「추천안」(대표 「추천대로」 확정). 구현 기록 = 캐릭터개편_20261207/기록.md
   · heroes4.js(TG.H4)의 갈래에 붙음: H4.stat/fire/launch/update/sim/draw/init/reset 가 맨 앞(또는 끝)에서 H5 를 한 줄로 부름. 필살기는 H4.BIG 에 칸을 더함
     → heroes.js style.h4 · big 키가 아래 것일 때만 탐(로건·데타·세포·허조교·모쉬·베리·오드 기록·해시 영향 0)
   · 규칙 쪽은 난수 0(시간·자리·id 순서만) — 기록 재생 같은 결과. 그림·소리만 TG.fr. 소리 = 코드 합성(사람 목소리 합성 X). 그림 = 코드 도형·기존 알갱이
   · 평타(style.h4)
     포이   note  「딸깍 음표」 초록 음표 2개가 가장 가까운 안개(없으면 보스)를 곡선으로 따라가 맞힘(빗나감 없음) · 사거리 9 · 간격 0.45 · 음표마다 세기 ×0.6 · 보스 ×0.8
     로키   bub   「속사포 말풍선」 짧은 말풍선 3갈래(±0.35) · 사거리 5.5 · 한 갈래 첫 안개 하나 · 간격 0.38 → 달리는 중 0.28 · 세기 ×0.75
     킬라톤 drum  「둥둥 박자 북」 몸 둘레 360° 북 파동(반지름 4.6)이 박자(122 BPM, 게임 시간)마다 둥 · 박자 직전 0.16초 안에 누르면 「딱!」 반지름 ×1.3·세기 ×1.5 · 보스 ×0.9
     해나   sun   「노곤노곤 햇살」 짧은 햇살 원뿔(사거리 6.5) 안 가까운 안개 3마리를 0.3초마다 — 같은 안개를 계속 비추면 1→2→3단(세기 ×0.6/1.0/1.6: 하품 → 쿨쿨 → 퐁), 0.5초 놓치면 다시 1단
     애나   heart 「꿈틀 하트」 콘다는 어깨에 그대로, 꼬리로 톡 친 네온 하트가 S자(폭 ±1.4·0.35초 주기)로 8칸 나아가며 지나는 안개를 톡(관통) · 간격 0.48
   · 필살기(game.js bigSound 착지 → H4.BIG[kind]) — 보스 몫 합 12×(1+0.25·모은 단계) 틀
     mix    「딱 좋게 믹스!」(포이)  둘레 8 안 안개가 5초 초록 「믹스 친구」(state 'ally' — 내 편)로 바뀌어 가까운 안개에 굴러가 부딪히면 둘 다 퐁 · 남으면 「고마워~」 퐁 · 무거운 안개(뭉치·째깍이)는 1초 멍 + 피해 3 · 친구가 보스에 부딪히면 2(합 상한 12)
     jump   「다 같이~ 뛰어!」(로키)  둘레 13 안 안개 머리 위 빈 말풍선 → 큰 소리 버튼 한 번 더(안 누르면 1초 뒤 저절로) → 「뛰어!」 말풍선 안개 퐁 · 0.55~1초 사이에 누르면 「딱 맞았어!」 무거운 안개도 퐁·보스 14(아니면 무거운 안개 피해 3·보스 12)
     drums  「둥! 떼창!」(킬라톤)   작은 북 친구 4마리가 6초 따라다니며 박자마다 가까운(7 안) 안개에 음표 톡(피해 2, 보스 0.5 합 상한 12) → 끝에 「떼창!」 둘레 4 피해 3
     runway 「깜짝 런웨이!」(애나)   겨눈 쪽 8칸 네온 런웨이를 1.2초 스르륵 걸어 지나감(그동안 안 맞음) → 지나가는 순간 양옆 3.5 안 안개 「!」 깜짝 → 어질어질 기절 → 놀란 지 0.6초 뒤 지나간 순서대로 하나씩 톡 퐁(마지막 큰 폭발 없음)
                                     무거운 안개는 2초 기절 + 피해 3 · 보스는 지나갈 때 12(×단계) · 벽에 닿으면 그 자리 멈춤
   · PVP 원칙(공성전 — 아직 코드 없음, 수치 표만 H5.PVP): 상대 캐릭터에겐 한 방 퐁 X(고정 비율 피해) · 기절·멈춤 ≤ 0.8초 · 편 바꾸기는 캐릭터에 안 걸림 */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const H4 = TG.H4; if (!H4) return;
  const H5 = (TG.H5 = {});
  const cl = (id) => (TG.C && TG.C.hlv ? TG.C.hlv(id) : 0);
  const G = () => TG.G, P = () => TG.PL, WV = () => TG.WV;
  const hy = (x, z) => TG.dm.hypot(x, z);
  const LVK = (lv) => 1 + lv * 0.25;
  const BEAT = 60 / 122; // 던전 노래 박자(게임 시간 기준 — 소리 재생과 무관하게 기록 재생 같음)
  // ── 수치(기획 [추정] → 측정으로 맞춤, 캐릭터개편_20261207/기록.md 3절) ──
  const N = H5.N = {
    note: { rangeK: 9 / 8.2, cdK: 0.45 / 0.42, n: 3, dmgK: 1.0, bossK: 0.19, spd: 15, turn: 7, life: 2.0, r: 0.35, spread: 0.55 },
    bub: { rangeK: 6.5 / 8.2, cdK: 0.34 / 0.42, runK: 0.26 / 0.34, runSpd: 0.55, spread: 0.35, dmgK: 1.0, bossK: 0.65, spd: 20, r: 0.45 },
    drum: { R: 5.8, beat: BEAT, rK: 1.3, dK: 1.5, win: 0.16, bossK: 1.4, moreK: 0.35, cdMax: 1.6, autoR: 0.75, bossReach: 2.5 }, // autoR = game.js AUTO.range(자동 모드는 사거리×0.75 안에 안개가 오면 누름) — 북 둘레만큼에서 눌리게 o.range = R/0.75
    sun: { rangeK: 7.5 / 8.2, cdK: 0.25 / 0.42, half: 0.55, n: 5, stage: [1.2, 2.0, 3.0], bossStage: [0.5, 0.85, 1.2], keep: 0.5, slow: [0.6, 0.35, 0.2] }, // slow = 데워진 안개 졸려서 느려짐(하품 0.6 · 쿨쿨 0.35 — 측정 r2: 안 밀리니 많이 닿음)
    heart: { rangeK: 9 / 8.2, cdK: 0.38 / 0.42, dmgK: 2.0, spd: 16, amp: 1.4, per: 0.35, r: 0.6, bossK: 1.25, ease: 1.5, farAdd: [0, 1, 2, 3], tailK: [1, 1.25, 1.5, 1.75] },
    mix: { R: 10, dur: 5, spd: 9, heavyStun: 1.0, heavyDmg: 3, bossHit: 2, bossCap: 12, maxAlly: 20, noHurt: 1.6 },
    jump: { R: 13, wait: 1.0, good0: 0.55, heavyDmg: 3, boss: 12, bossGood: 14, noHurt: 1.8 },
    drums: { n: 4, dur: 6, ring: 2.2, reach: 8, dmg: 3, boss: 0.5, bossCap: 12, endR: 4, endDmg: 3, follow: 6, noHurt: 1.6 },
    runway: { len: 8, walk: 1.2, side: 4.0, popDelay: 0.6, gap: 0.08, heavyStun: 2.0, heavyDmg: 3, boss: 12, noHurt: 0.6, sparkT: [0, 1.5, 2, 2.5], sparkEvery: 0.5, sparkW: 1.2, sparkBoss: 0.5, sparkBossMax: 2.5 },
  };
  // 공성전 PVP 원칙(기획 3절 공통 · 5절 — PVP_V 따로, 지금은 표만). 시험이 이 표를 읽어 원칙(한 방 X·기절 0.8초 이하·편 바꾸기 X)을 확인
  H5.PVP = {
    note: { charK: 0.5, oneShot: false },
    mix: { charAlly: false, charStun: 0.5, charK: 0.3, oneShot: false },
    bub: { charK: 0.6, oneShot: false },
    jump: { charStun: 0.6, charK: 0.4, oneShot: false },
    drum: { charK: 0.6, oneShot: false },
    drums: { charK: 0.5, oneShot: false },
    sun: { charK: 0.6, oneShot: false },
    heart: { charK: 0.6, oneShot: false },
    runway: { charStun: 0.8, charK: 0.4, oneShot: false },
    paint: { charK: 0.3, oneShot: false }, // 쎄니 「팡!」(안개엔 99) — 캐릭터엔 비율만
  };
  const KINDS = { note: 'poy', bub: 'loki', drum: 'killaton', sun: 'haena', heart: 'annaconda' };
  const heavy = (u) => u.kind === 'clump' || u.kind === 'tick';
  const live = (u) => u.state === 'live' && u.kind !== 'cocoon' && u.spawnT >= 0.3;
  const fightOn = (g) => g.phase === 'floor' || g.phase === 'boss';
  const bossOn = () => { const b = TG.F.boss; return b && b.state === 'fight' ? b : null; };
  function segHit(ax, az, bx, bz, ux, uz, rr) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-6; let k = ((ux - ax) * dx + (uz - az) * dz) / l2; k = TG.clamp(k, 0, 1); const cx = ax + dx * k - ux, cz = az + dz * k - uz; return cx * cx + cz * cz <= rr * rr; }
  // 큰 소리 몫: 퐁 나면 게이지 X(byBig), 살아남으면 원래대로(H4 와 같은 방식)
  const bigHit = (g, u, dmg, x, z, lvl, tint) => { if (u.kind === 'echo') u.shield = false; const was = u.byBig; u.byBig = true; const r = g.hitUnit(u, dmg, x, z, true, lvl, tint); if (r !== 'pop' && r !== 'convert') u.byBig = was; return r; };
  // 가장 가까운 안개(거리 같으면 id 작은 것) — 보스는 (boss=true) 가장자리 거리로 견줌. 돌려줌 = 안개 | 'boss' | null
  function nearest(x, z, range, withBoss, skip) {
    let best = null, bd = range * range;
    for (const u of TG.F.list) { if (!live(u) || u === skip) continue; const d = TG.dm.ipow(u.x - x, 2) + TG.dm.ipow(u.z - z, 2); if (d < bd - 1e-9 || (best && Math.abs(d - bd) <= 1e-9 && u.id < best.id)) { bd = d; best = u; } }
    const b = withBoss && bossOn(); if (b) { const d = TG.dm.ipow(Math.max(0, hy(b.x - x, b.z - z) - b.r * b.scale * 0.8), 2); if (d < bd - 1e-9) best = 'boss'; }
    return best;
  }

  let S = null;
  function fresh() {
    return { notes: [], bubs: [], hearts: [], bubW: 0, drumReq: null, drumBeat: -1, drumPrev: false, drumPress: -9, drumPulse: -9, drumGood: false, sunVis: 0, sunDir: 0, sunLv: 0, sunBoss: 0, sunBossT: -9,
      mix: null, jump: null, drums: null, rw: null, walkV: 0,
      n: { note: 0, noteHits: 0, noteBoss: 0, noteRetarget: 0, noteFizzle: 0, bub: 0, bubHits: 0, bubRun: 0, drum: 0, drumGood: 0, drumHits: 0, sun: 0, sunHits: 0, sunStage: [0, 0, 0], sunPops: 0, heart: 0, heartHits: 0, mix: 0, allies: 0, allyPops: 0, allyHit: 0, allyThanks: 0, mixHeavy: 0, jump: 0, jumpMarks: 0, jumpGood: 0, jumpPress: 0, jumpAuto: 0, jumpPops: 0, drums: 0, drumsNotes: 0, drumsEnd: 0, runway: 0, rwSurp: 0, rwPops: 0, rwHeavy: 0, rwWall: 0, rwSpark: 0, boss: { mix: 0, jump: 0, drums: 0, runway: 0 } } };
  }
  S = fresh();
  H5.reset = function () { S = fresh(); hideAll(); };
  H5.state = () => JSON.parse(JSON.stringify({ n: S.n, notes: S.notes.length, bubs: S.bubs.length, hearts: S.hearts.length, drumBeat: S.drumBeat, mix: !!S.mix, allies: TG.F ? TG.F.list.filter((u) => u.state === 'ally').length : 0, jump: S.jump ? { t: +S.jump.t.toFixed(3), done: S.jump.done, marks: S.jump.marks.length } : null, drums: S.drums ? { t: +S.drums.t.toFixed(2), buddies: S.drums.bud.map((b) => [+b.x.toFixed(2), +b.z.toFixed(2)]) } : null, rw: S.rw ? { t: +S.rw.t.toFixed(3), L: +S.rw.L.toFixed(2), stop: S.rw.stop, q: S.rw.q.length, seen: S.rw.seen.size } : null }));
  H5.has = (h) => !!KINDS[h];
  H5.dbg = () => S.hearts.filter((h) => !h.done).map((h) => +((h.x - h.ox) * TG.dm.cos(h.dir) - (h.z - h.oz) * TG.dm.sin(h.dir)).toFixed(3)); // 시험용: 날아가는 하트의 옆 흔들림(겨눈 줄에서 떨어진 거리)

  // ── 수치(H4.stat 맨 앞에서 — 돌려줌 true = 여기서 처리) ──
  H5.stat = function (o, B, level, m, k) {
    const h = TG.hero && TG.hero.style && TG.hero.style.h4; if (!KINDS[h]) return false;
    if (h === 'note') { const q = N.note; o.range = B.range * q.rangeK * k; o.cd *= q.cdK; o.dmg = B.dmg * q.dmgK; o.bossDmg = B.dmg * q.dmgK * q.bossK; }
    else if (h === 'bub') { const q = N.bub, p = P(); o.range = B.range * q.rangeK * k; o.cd *= q.cdK; o.run = !!(p && p.speed >= q.runSpd * p.MAXSPD); if (o.run) o.cd *= q.runK; o.dmg = B.dmg * q.dmgK; o.bossDmg = B.dmg * q.dmgK * q.bossK; o.r = q.r + m.size * 0.06; o.spd = q.spd; }
    else if (h === 'drum') { const q = N.drum; o.drumR = q.R * (B.range / WV().LV[0].range) * k; o.range = o.drumR / q.autoR; o.cd = q.beat * (o.cd / B.cd); o.bossDmg = B.dmg * q.bossK; } // range = 누르기 시작하는 거리(자동·봇), drumR = 실제 북 둘레
    else if (h === 'sun') { const q = N.sun; o.range = B.range * q.rangeK * k; o.cd *= q.cdK; o.half = Math.min(1.1, q.half * (1 + (k - 1) * 0.8)); o.bossDmg = B.dmg; const nl = cl('h_near'); if (nl) { o.nearK = TG.H4.N.fan.nearK[nl]; o.nearR = TG.H4.N.fan.nearR; } }
    else if (h === 'heart') { const q = N.heart; o.range = B.range * q.rangeK * k + q.farAdd[cl('a_far')]; o.cd *= q.cdK; o.dmg = B.dmg * q.dmgK; o.bossDmg = B.dmg * q.bossK; o.r = q.r + m.size * 0.06; o.tailK = q.tailK[cl('a_tail')]; o.spd = q.spd; }
    return true;
  };

  // ── 평타 내보내기(H4.fire 맨 앞 — 돌려줌 true = 여기서 처리) ──
  H5.fire = function (h, dir, level, n) {
    if (!KINDS[h]) return false;
    const g = G(), p = P(), FX = TG.FX;
    if (h === 'note') {
      for (let i = 0; i < n; i++) { const d0 = dir + (i / n) * Math.PI * 2; for (let j = 0; j < N.note.n; j++) WV().pending.push({ t: 0.04 + j * 0.06, dir: d0 + (j % 2 ? -1 : 1) * N.note.spread, level, h4: 'note' }); }
      FX.text('딸깍', p.x, 3.5, p.z, 'echo'); TG.A.syn('h5click', { level }); return true;
    }
    if (h === 'bub') {
      const run = WV().stat(level).run;
      for (let i = 0; i < n; i++) { const d0 = dir + (i / n) * Math.PI * 2; for (let j = -1; j <= 1; j++) WV().pending.push({ t: 0.03 + (j + 1) * 0.02, dir: d0 + j * N.bub.spread, level, h4: 'bub', w: (S.bubW + j + 1) % 3 }); }
      S.bubW = (S.bubW + 1) % 3; if (run) S.n.bubRun++;
      TG.A.syn('h5pop', { level, run }); return true;
    }
    if (h === 'drum') { S.drumReq = { level, n, t: g.time }; return true; } // 다음 박자에 둥(H5.sim)
    if (h === 'sun') { sunTick(dir, level, n, g); return true; }
    if (h === 'heart') {
      for (let i = 0; i < n; i++) WV().pending.push({ t: 0.05, dir: dir + (i / n) * Math.PI * 2, level, h4: 'heart' });
      FX.text('톡', p.x, 3.6, p.z, 'echo'); TG.A.syn('h5heart', { level }); return true;
    }
    return false;
  };

  // ── 발사(WV.update 의 pending — H4.launch 맨 앞) ──
  H5.launch = function (q) {
    if (q.h4 !== 'note' && q.h4 !== 'bub' && q.h4 !== 'heart') return false;
    const p = P(), L = WV().stat(q.level), dk = q.dmgK || 1;
    if (q.h4 === 'note') {
      const ox = p.x + TG.dm.sin(q.dir) * 0.5, oz = p.z + TG.dm.cos(q.dir) * 0.5;
      S.notes.push({ x: ox, z: oz, px: ox, pz: oz, dir: q.dir, t: 0, tgt: nearest(p.x, p.z, L.range, true), range: L.range, dmg: L.dmg * dk, bossDmg: L.bossDmg * dk, level: q.level, done: false, fade: 1 });
      S.n.note++;
    } else if (q.h4 === 'bub') {
      const ox = p.x + TG.dm.sin(q.dir) * 0.5, oz = p.z + TG.dm.cos(q.dir) * 0.5;
      S.bubs.push({ x: ox, z: oz, px: ox, pz: oz, dir: q.dir, trav: 0, range: L.range, spd: L.spd || N.bub.spd, r: L.r || N.bub.r, dmg: L.dmg * dk, bossDmg: L.bossDmg * dk, level: q.level, done: false, fade: 1, t: 0, w: q.w || 0 });
      S.n.bub++;
    } else {
      const ox = p.x + TG.dm.sin(q.dir) * 0.5, oz = p.z + TG.dm.cos(q.dir) * 0.5;
      S.hearts.push({ ox, oz, x: ox, z: oz, px: ox, pz: oz, dir: q.dir, t: 0, s: 0, range: L.range, r: L.r || N.heart.r, dmg: L.dmg * dk, tailK: L.tailK || 1, bossDmg: L.bossDmg * dk, level: q.level, hit: new Set(), boss: false, done: false, fade: 1 });
      S.n.heart++;
    }
    return true;
  };

  // 해나 햇살 한 번(0.3초 간격): 원뿔 안 가까운 3마리 — 같은 안개 계속이면 단계↑
  function sunTick(dir, level, n, g) {
    const p = P(), L = WV().stat(level), FX = TG.FX, q = N.sun;
    S.sunVis = 0.4; S.sunDir = dir; S.sunLv = level; S.n.sun++;
    for (let i = 0; i < n; i++) {
      const d0 = dir + (i / n) * Math.PI * 2, cand = [];
      for (const u of TG.F.list) { if (!live(u)) continue; const dx = u.x - p.x, dz = u.z - p.z, d = hy(dx, dz), ur = u.r * u.scale; if (d > L.range + ur) continue; if (Math.abs(TG.angDiff(d0, TG.dm.atan2(dx, dz))) > L.half + TG.dm.atan2(ur, Math.max(d, 0.5))) continue; cand.push([d, u.id, u]); }
      cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      for (let j = 0; j < Math.min(q.n, cand.length); j++) {
        const u = cand[j][2], d = cand[j][0];
        const st = u.warmT != null && g.time - u.warmT <= q.keep ? Math.min(3, (u.warm || 0) + 1) : 1;
        u.warm = st; u.warmT = g.time; S.n.sunHits++; S.n.sunStage[st - 1]++;
        const r = g.hitUnit(u, L.dmg * q.stage[st - 1] * (L.nearK && d <= L.nearR ? L.nearK : 1), p.x, p.z, st < 3, level, [2.6, 2.0, 0.8]); // 밀림은 해나 자리에서 바깥(파형과 같음) — 측정 r3·r4: 안 밀면 9단계 전 방울에 많이 닿음(5단계 0/6). 단계가 안 끊기게 놓침 허용 0.5초·느려짐(slow)로 보완
        if (r === 'pop' || r === 'convert') { S.n.sunPops++; if (st >= 2) FX.text('쿨쿨 퐁', u.x, u.y + 2.2, u.z, 'pop'); }
        else if (r) { if (st === 2 && u.warmSay !== 2) { u.warmSay = 2; FX.text('하암~', u.x, u.y + 2.0, u.z, 'echo'); } else if (st === 3 && u.warmSay !== 3) { u.warmSay = 3; FX.text('쿨쿨', u.x, u.y + 2.0, u.z, 'echo'); } u.meltT = 0.5; }
      }
      const b = bossOn();
      if (b) { const dx = b.x - p.x, dz = b.z - p.z, d = hy(dx, dz), br = b.r * b.scale; if (d - br <= L.range && Math.abs(TG.angDiff(d0, TG.dm.atan2(dx, dz))) <= L.half + TG.dm.atan2(br, Math.max(d, 0.5))) { const st = g.time - S.sunBossT <= q.keep ? Math.min(3, S.sunBoss + 1) : 1; S.sunBoss = st; S.sunBossT = g.time; g.hitBoss(L.bossDmg * q.bossStage[st - 1], b.x, b.z, false, level); } }
    }
    TG.A.syn('h5sun', { level });
  }

  // ── 규칙: 평타 움직임·판정(H4.update 앞 — 매 걸음) ──
  H5.update = function (dt, g) {
    if (!S.notes.length && !S.bubs.length && !S.hearts.length) return;
    const F = TG.F, p = P(), bs = bossOn(), FX = TG.FX;
    // 포이 딸깍 음표: 대상 쪽으로 점점 세게 꺾임(곡선) · 대상이 사라지면 그 자리에서 가장 가까운 것 · 아무것도 없으면 곧게 가다 사라짐
    for (let i = 0; i < S.notes.length; i++) {
      const q = S.notes[i]; q.t += dt;
      if (q.done) { q.fade -= dt * 8; if (q.fade <= 0) { S.notes.splice(i, 1); i--; } continue; }
      if (q.tgt === 'boss' ? !bs : (q.tgt && !live(q.tgt))) { q.tgt = nearest(q.x, q.z, q.range, true); S.n.noteRetarget++; }
      let tx = null, tz = null, tr = 0;
      if (q.tgt === 'boss') { tx = bs.x; tz = bs.z; tr = bs.r * bs.scale * 0.9; } else if (q.tgt) { tx = q.tgt.x; tz = q.tgt.z; tr = q.tgt.r * q.tgt.scale; }
      if (tx != null) { const want = TG.dm.atan2(tx - q.x, tz - q.z), turn = N.note.turn * (1 + q.t * 5) * dt; q.dir += TG.clamp(TG.angDiff(q.dir, want), -turn, turn); }
      const st = N.note.spd * (1 + q.t * 0.6) * dt; q.px = q.x; q.pz = q.z; q.x += TG.dm.sin(q.dir) * st; q.z += TG.dm.cos(q.dir) * st;
      if (q.tgt && tx != null && segHit(q.px, q.pz, q.x, q.z, tx, tz, tr + N.note.r)) {
        q.done = true;
        if (q.tgt === 'boss') { S.n.noteBoss++; g.hitBoss(q.bossDmg, tx, tz, false, q.level); }
        else { S.n.noteHits++; g.hitUnit(q.tgt, q.dmg, p.x, p.z, false, q.level, [1.0, 2.5, 1.4]); }
        FX.emit(FX.CELL.note, tx, 1.4, tz, { vy: 2.4, life: 0.35, size: 0.6, size1: 0, color: [1.0, 2.5, 1.4], rot: 0 });
        continue;
      }
      if (q.t >= N.note.life || Math.abs(q.x) > TG.AR.bx + 1 || Math.abs(q.z) > TG.AR.bz + 1) { q.done = true; S.n.noteFizzle++; }
    }
    // 로키 속사포 말풍선: 곧게 짧게 — 처음 닿은 안개 하나(또는 보스)에서 「펑」
    for (let i = 0; i < S.bubs.length; i++) {
      const b = S.bubs[i]; b.t += dt;
      if (b.done) { b.fade -= dt * 7; if (b.fade <= 0) { S.bubs.splice(i, 1); i--; } continue; }
      const st = b.spd * dt; b.px = b.x; b.pz = b.z; b.x += TG.dm.sin(b.dir) * st; b.z += TG.dm.cos(b.dir) * st; b.trav += st;
      let hitU = null, hd = 1e9;
      for (const u of F.list) { if (!live(u)) continue; if (!segHit(b.px, b.pz, b.x, b.z, u.x, u.z, u.r * u.scale + b.r)) continue; const d = TG.dm.ipow(u.x - b.px, 2) + TG.dm.ipow(u.z - b.pz, 2); if (d < hd - 1e-9 || (hitU && Math.abs(d - hd) <= 1e-9 && u.id < hitU.id)) { hd = d; hitU = u; } }
      if (hitU) { b.done = true; S.n.bubHits++; g.hitUnit(hitU, b.dmg, p.x, p.z, false, b.level, [2.5, 2.1, 0.8]); FX.text('퐁', hitU.x, hitU.y + 1.9, hitU.z, 'pop'); continue; }
      if (bs && segHit(b.px, b.pz, b.x, b.z, bs.x, bs.z, bs.r * bs.scale * 0.9 + b.r)) { b.done = true; g.hitBoss(b.bossDmg, b.x, b.z, false, b.level); continue; }
      if (b.trav >= b.range || Math.abs(b.x) > TG.AR.bx + 0.6 || Math.abs(b.z) > TG.AR.bz + 0.6) b.done = true;
    }
    // 애나 꿈틀 하트: 앞으로 + 옆으로 S자(나온 자리 둘레 1.5칸은 서서히 커짐), 지나는 안개 한 번씩(관통) · 반을 넘으면 「반짝 꼬리」 카드 세기
    for (let i = 0; i < S.hearts.length; i++) {
      const h = S.hearts[i]; h.t += dt;
      if (h.done) { h.fade -= dt * 7; if (h.fade <= 0) { S.hearts.splice(i, 1); i--; } continue; }
      h.px = h.x; h.pz = h.z; h.s = Math.min(h.range, h.s + N.heart.spd * dt);
      const lat = N.heart.amp * TG.dm.sin(h.t * 2 * Math.PI / N.heart.per) * Math.min(1, h.s / N.heart.ease), sn = TG.dm.sin(h.dir), cs = TG.dm.cos(h.dir);
      h.x = h.ox + sn * h.s + cs * lat; h.z = h.oz + cs * h.s - sn * lat;
      const dmg = h.dmg * (h.s > h.range * 0.5 ? h.tailK : 1);
      for (const u of F.list) { if (!live(u) || h.hit.has(u.id)) continue; if (!segHit(h.px, h.pz, h.x, h.z, u.x, u.z, u.r * u.scale + h.r)) continue; h.hit.add(u.id); S.n.heartHits++; g.hitUnit(u, dmg, p.x, p.z, false, h.level, [2.5, 1.0, 1.8]); }
      if (bs && !h.boss && segHit(h.px, h.pz, h.x, h.z, bs.x, bs.z, bs.r * bs.scale * 0.9 + h.r)) { h.boss = true; g.hitBoss(h.bossDmg * (h.s > h.range * 0.5 ? h.tailK : 1), h.x, h.z, false, h.level); }
      if (h.s >= h.range || Math.abs(h.x) > TG.AR.bx + 0.6 || Math.abs(h.z) > TG.AR.bz + 0.6) { h.done = true; FX.emit(FX.CELL.heart, h.x, 1.2, h.z, { vy: 2, life: 0.4, size: 0.7, size1: 0, color: [2.5, 1.0, 1.8], rot: 0 }); }
    }
  };

  // ── 킬라톤 북 파동 한 번(박자에) ──
  function drumPulse(req, good, g) {
    const p = P(), FX = TG.FX, L = WV().stat(req.level), q = N.drum;
    const cdK = TG.clamp(q.beat / Math.max(0.05, L.cd), 1, q.cdMax); // 「빠르게」 카드·톱니 간격 = 박자는 그대로, 세기로(박자 틀 유지)
    const R = L.drumR * (good ? q.rK : 1), dmg = L.dmg * cdK * (good ? q.dK : 1) * (1 + q.moreK * (req.n - 1));
    S.n.drum++; if (good) S.n.drumGood++; S.drumPulse = g.time; S.drumGood = good;
    for (const u of TG.F.list) { if (!live(u)) continue; if (hy(u.x - p.x, u.z - p.z) > R + u.r * u.scale) continue; S.n.drumHits++; g.hitUnit(u, dmg, u.x, u.z, false, req.level, [1.4, 1.6, 2.6]); } // 밀림 없음(맞은 자리 기준): 둘레가 짧아 밀려 나가면 다음 박자에 안 닿음(측정 r2 — 뭉치가 둘레 밖에서 안 죽음)
    const b = bossOn(); if (b && hy(b.x - p.x, b.z - p.z) - b.r * b.scale <= R + q.bossReach) g.hitBoss(L.bossDmg * cdK * (good ? q.dK : 1), b.x, b.z, false, req.level);
    FX.ring(p.x, p.z, { r0: 0.8, r1: R, dur: 0.22, color: good ? 0xd6dcff : 0x8999e8, width: good ? 0.2 : 0.14, hdr: 1.3 });
    if (good) { FX.ring(p.x, p.z, { r0: 0.6, r1: R * 0.7, dur: 0.26, color: 0x9ff5c0, width: 0.1, delay: 0.04, hdr: 1.25, alpha: 0.8 }); FX.text('딱!', p.x, 3.9, p.z, 'cheer'); }
    else FX.text('둥', p.x, 3.4, p.z, 'echo');
    TG.A.syn('h5drum', { good, level: req.level });
    if (good) TG.FX.shake(0.08);
  }

  // ── 큰 소리 버튼 두 번째 누름(game.js step — bigSound 보다 먼저). 돌려줌 true = 여기서 씀(로키 「뛰어!」) ──
  H5.press = function (g) {
    const j = S.jump; if (!j) return false;
    if (j.done) return true; // 검토 A 참고 2: 「뛰어!」 바로 뒤(0.6초 안) 누름은 조용히 넘김(「아직!」 흔들림 X)
    S.n.jumpPress++; jumpGo(g, j.t >= N.jump.good0); return true;
  };
  // 봇(시험)도 로키 「한 번 더」를 섞어 누름: 필살기 두 번에 한 번(0.75초쯤 = 딱 맞음) — 기록에는 보통 큰 소리 깃발로 남음
  H5.botPress = function () { const j = S.jump; return !!(j && !j.done && j.t >= 0.75 && S.n.jump % 2 === 1); };
  function jumpGo(g, good) {
    const j = S.jump; if (!j || j.done) return;
    j.done = true; j.good = good; j.goT = 0; if (good) S.n.jumpGood++;
    const FX = TG.FX, p = P(), fight = fightOn(g);
    FX.text(good ? '딱 맞았어!' : '뛰어!', p.x, 4.6, p.z, 'cheer'); if (good) FX.text('뛰어!', p.x, 4.6, p.z, 'word'); // 같은 자리 → FX.text 가 한 줄씩 쌓음(검토 B 2: 손으로 띄우면 포개짐)
    TG.A.syn('h5jump', { good }); FX.shake(good ? 0.22 : 0.15); FX.punch(0.03); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, good ? 0.22 : 0.18);
    FX.ring(p.x, p.z, { r0: 1.0, r1: j.R, dur: 0.4, color: 0xffc21c, width: 0.12, hdr: 1.3 });
    if (fight) {
      let k = 0;
      for (const u of j.marks) {
        u.jumpMark = 0; if (!live(u)) continue;
        if (heavy(u) && !good) { bigHit(g, u, N.jump.heavyDmg, p.x, p.z, 2, [2.5, 2.1, 0.8]); continue; }
        const uu = u; S.n.jumpPops++;
        g.after(2 + k++, () => { if (live(uu)) bigHit(g, uu, 99, uu.x, uu.z, 3, [2.5, 2.1, 0.8]); });
      }
      const b = bossOn(); if (b && hy(b.x - j.x, b.z - j.z) < j.R + b.r * b.scale) { const d = Math.round((good ? N.jump.bossGood : N.jump.boss) * LVK(j.lv)); S.n.boss.jump += d; g.hitBoss(d, b.x, b.z, true); }
    } else for (const u of j.marks) u.jumpMark = 0;
  }

  // ── 필살기(game.js bigSound 착지 → H4.BIG[kind]) ──
  Object.assign(H4.BIG, {
    mix(x, z, pow, lv, g) { // 포이 「딱 좋게 믹스!」
      const p = P(), FX = TG.FX, M = N.mix, R = M.R * pow, cand = [];
      for (const u of TG.F.list) { if (!live(u)) continue; const d = hy(u.x - x, u.z - z); if (d > R + u.r * u.scale) continue; cand.push([d, u.id, u]); }
      cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let na = 0; S.n.mix++;
      for (const [, , u] of cand) {
        if (heavy(u)) { S.n.mixHeavy++; u.stun = Math.max(u.stun || 0, M.heavyStun); u.stunK = 0; bigHit(g, u, M.heavyDmg, x, z, 2, [1.0, 2.5, 1.4]); FX.text('멍~', u.x, u.y + 2.0, u.z, 'echo'); continue; }
        if (na >= M.maxAlly) continue;
        na++; S.n.allies++;
        u.state = 'ally'; u.allyT = M.dur; u.byBig = true; u.vx = u.vz = 0; u.stun = 0; u.dance = 0; u.fly = null; u.leap = null; u.dash = 0; u.paint = 0;
      }
      S.mix = { lv, sum: 0, cap: Math.round(M.bossCap * LVK(lv)) };
      p.noHurt = Math.max(p.noHurt, M.noHurt);
      FX.hitstop(50); FX.punch(0.04); FX.shake(0.25); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.22);
      FX.text('딱 좋게 믹스!', x, 4.6, z, 'cheer'); if (na) FX.text('믹스 친구!', x, 4.6, z, 'word');
      FX.ring(x, z, { r0: 0.8, r1: R, dur: 0.5, color: 0x5fd38a, width: 0.14, hdr: 1.3 }); FX.ring(x, z, { r0: 0.8, r1: R * 0.8, dur: 0.55, color: 0x9ff5c0, width: 0.1, delay: 0.1, hdr: 1.25, alpha: 0.8 });
      FX.dust(x, z, 10, 1.3); TG.A.syn('h5mix'); TG.A.play('sfx_big', { gain: 0.55, rate: 1.15 });
      p.spin = { t: 0, dur: 0.5, turns: 1 }; // 다이얼 크게 돌리듯 한 바퀴(그림만)
      TG.AS.onBig(x, z, g);
      return true;
    },
    jump(x, z, pow, lv, g) { // 로키 「다 같이~ 뛰어!」
      const p = P(), FX = TG.FX, J = N.jump, R = J.R * pow, marks = [];
      for (const u of TG.F.list) { if (!live(u)) continue; if (hy(u.x - x, u.z - z) > R + u.r * u.scale) continue; u.jumpMark = 1; marks.push(u); }
      S.jump = { t: 0, x, z, R, lv, marks, done: false, good: false, goT: -1 }; S.n.jump++; S.n.jumpMarks += marks.length;
      p.noHurt = Math.max(p.noHurt, J.noHurt);
      FX.hitstop(40); FX.punch(0.03); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.18);
      FX.text('다 같이~!', x, 4.6, z, 'cheer'); FX.text('한 번 더!', x, 4.6, z, 'word');
      TG.A.syn('h5call'); TG.H.bigFire && TG.H.bigFire();
      TG.AS.onBig(x, z, g);
      return true;
    },
    drums(x, z, pow, lv, g) { // 킬라톤 「둥! 떼창!」
      const p = P(), FX = TG.FX, D = N.drums, bud = [];
      for (let i = 0; i < D.n; i++) { const a = Math.PI / 4 + i * Math.PI / 2; bud.push({ a, x: x + TG.dm.sin(a) * 0.6, z: z + TG.dm.cos(a) * 0.6, i, hop: 0 }); }
      S.drums = { t: 0, lv, pow, beat: Math.floor(g.time / BEAT + 1e-9), bud, sum: 0, cap: Math.round(D.bossCap * LVK(lv)), ended: false };
      S.n.drums++;
      p.noHurt = Math.max(p.noHurt, D.noHurt);
      FX.hitstop(50); FX.punch(0.04); FX.shake(0.3); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.22);
      FX.text('둥!', x, 4.6, z, 'cheer'); FX.ring(x, z, { r0: 0.6, r1: 3.2, dur: 0.35, color: 0x8999e8, width: 0.2, hdr: 1.3 }); FX.dust(x, z, 10, 1.3);
      TG.A.syn('h5drum', { good: true, level: 3 }); TG.A.play('sfx_bonk', { rate: 0.7, gain: 0.55 });
      TG.AS.onBig(x, z, g);
      return true;
    },
    runway(x, z, pow, lv, g) { // 애나 「깜짝 런웨이!」
      const p = P(), FX = TG.FX, Rw = N.runway, dir = g.fireOn ? g.fireDir : g.faceDir, sn = TG.dm.sin(dir), cs = TG.dm.cos(dir);
      let L = Rw.len * pow; // 맵 끝까지만(벽 0.8 안쪽)
      const ex = x + sn * L, ez = z + cs * L, bx = TG.AR.bx - 0.8, bz = TG.AR.bz - 0.8;
      if (Math.abs(ex) > bx && Math.abs(sn) > 1e-6) L = Math.min(L, Math.max(0, ((sn > 0 ? bx : -bx) - x) / sn));
      if (Math.abs(ez) > bz && Math.abs(cs) > 1e-6) L = Math.min(L, Math.max(0, ((cs > 0 ? bz : -bz) - z) / cs));
      S.rw = { x0: x, z0: z, dir, L, t: 0, lv, pow, q: [], lastAt: -9, stop: L < 0.5, seen: new Set(), boss: false, lx: x, lz: z, spark: Rw.sparkT[cl('a_spark')], sparkAcc: 0, sparkBoss: 0, ended: false };
      S.n.runway++;
      p.noHurt = Math.max(p.noHurt, Rw.walk + Rw.noHurt); p.tyaw = dir; p.faceLock = Rw.walk;
      FX.hitstop(40); FX.punch(0.03); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.2);
      FX.text('깜짝 런웨이!', x, 4.6, z, 'cheer'); TG.A.syn('h5walk');
      TG.AS.onBig(x, z, g);
      return true;
    },
  });

  // ── 믹스 친구 한 걸음(fogs.js F.update — state 'ally' 일 때만). 내 편: 주인공을 안 건드림 · 다른 안개 쪽으로 굴러가 부딪히면 둘 다 퐁 ──
  H5.allyStep = function (u, dt, g) {
    const FX = TG.FX, M = N.mix;
    u.allyT -= dt; u.yaw += dt * 6;
    const end = () => { u.state = 'live'; u.spawnT = Math.max(u.spawnT, 0.3); S.n.allyPops++; bigHit(g, u, 99, u.x, u.z, 2, [1.0, 2.5, 1.4]); };
    if (!fightOn(g) || u.allyT <= 0) { S.n.allyThanks++; FX.text('고마워~', u.x, u.y + 2.0, u.z, 'thanks'); end(); return; }
    const tg = nearest(u.x, u.z, 40, true, u), bs = bossOn();
    if (!tg) { u.vx = TG.damp(u.vx, 0, 6, dt); u.vz = TG.damp(u.vz, 0, 6, dt); u.x += u.vx * dt; u.z += u.vz * dt; return; }
    const tx = tg === 'boss' ? bs.x : tg.x, tz = tg === 'boss' ? bs.z : tg.z, tr = tg === 'boss' ? bs.r * bs.scale : tg.r * tg.scale, dx = tx - u.x, dz = tz - u.z, d = hy(dx, dz) || 1;
    u.vx = TG.damp(u.vx, dx / d * M.spd, 8, dt); u.vz = TG.damp(u.vz, dz / d * M.spd, 8, dt);
    u.x += u.vx * dt; u.z += u.vz * dt;
    u.y = TG.damp(u.y, (u.kind === 'clump' ? 0.12 : 0.95) + Math.abs(TG.dm.sin(u.allyT * 9)) * 0.3, 12, dt);
    if (hy(tx - u.x, tz - u.z) > tr + u.r * u.scale) return;
    // 부딪힘 → 짝! 둘 다 퐁(무거운 안개는 피해만, 보스는 친구당 2 · 합 상한)
    S.n.allyHit++; FX.text('짝!', u.x, u.y + 2.0, u.z, 'pop'); TG.A.syn('h5clack');
    if (tg === 'boss') { const m = S.mix, a = m ? Math.min(M.bossHit, m.cap - m.sum) : 0; if (a > 0) { m.sum += a; S.n.boss.mix += a; g.hitBoss(a, tx, tz, true); } }
    else if (heavy(tg)) bigHit(g, tg, M.heavyDmg, u.x, u.z, 2, [1.0, 2.5, 1.4]);
    else bigHit(g, tg, 99, u.x, u.z, 3, [1.0, 2.5, 1.4]);
    end();
  };

  // ── 애나 런웨이 걸음(player.js PL.sim — 걷는 동안만 true: 보통 이동 대신) ──
  H5.walkStep = function (PL, dt) {
    const r = S.rw; if (!r || r.stop || r.t >= N.runway.walk) return false;
    if (!fightOn(G())) { r.stop = true; return false; } // 검토 A·B: 걷는 중 보스 퐁 → 톱니 줍기(loot)에서 묶이지 않게(퐁 뒤 걸음 — 기록·해시 밖)
    const k = Math.min(1, r.t / N.runway.walk), sn = TG.dm.sin(r.dir), cs = TG.dm.cos(r.dir);
    const tx = r.x0 + sn * r.L * k, tz = r.z0 + cs * r.L * k, q = { x: tx, z: tz };
    TG.AR.push(q, 0.55);
    if (hy(q.x - tx, q.z - tz) > 0.05) { r.stop = true; S.n.rwWall++; } // 상자·난간에 닿으면 그 자리 멈춤
    PL.vx = (q.x - PL.x) / dt; PL.vz = (q.z - PL.z) / dt; PL.kx = PL.kz = 0;
    PL.x = q.x; PL.z = q.z; PL.tyaw = r.dir; PL.faceLock = Math.max(PL.faceLock, 0.1);
    return true;
  };

  // ── 규칙: 박자·필살기 시계(H4.sim 끝 — 매 걸음, 놀이 중) ──
  H5.sim = function (dt, p, g, input) {
    const id = TG.heroId, F = TG.F, FX = TG.FX, fight = fightOn(g), bs = bossOn();
    // 킬라톤 박자: 누름 시작(깃발 올라감) 시각 → 박자 직전 win 안이면 「딱!」
    if (id === 'killaton') {
      const on = !!(input && input.fire);
      if (on && !S.drumPrev) S.drumPress = g.time;
      S.drumPrev = on;
      const bi = Math.floor(g.time / BEAT + 1e-9);
      if (S.drumBeat < 0) S.drumBeat = bi; // 판 처음엔 박자 자리만 잡음(바로 둥 X)
      else if (bi > S.drumBeat) {
        S.drumBeat = bi;
        const rq = S.drumReq;
        if (rq && fight && g.time - rq.t <= BEAT + 1 / 60 + 1e-9) { S.drumReq = null; drumPulse(rq, g.time - S.drumPress <= N.drum.win + 1e-9, g); }
        else if (rq && g.time - rq.t > BEAT + 1 / 60 + 1e-9) S.drumReq = null;
      }
    }
    if (S.sunVis > 0) S.sunVis -= dt;
    if (id === 'haena') for (const u of F.list) { if (u.state === 'live' && u.warmT != null && g.time - u.warmT <= N.sun.keep && u.warm >= 1) u.slowK *= N.sun.slow[u.warm - 1]; } // 노곤노곤: 하품·쿨쿨 단계 안개는 느릿(cards.js 가 매 걸음 되돌린 slowK 에 곱함)
    // 로키 「다 같이~ 뛰어!」: 1초 기다림(그 안에 한 번 더 누르면 H5.press)
    const j = S.jump;
    if (j) {
      j.t += dt;
      if (!j.done && j.t >= N.jump.wait) { S.n.jumpAuto++; jumpGo(g, false); }
      if (j.done) { j.goT += dt; if (j.goT > 0.6) S.jump = null; }
    }
    // 킬라톤 북 친구 4마리: 따라다니며 박자마다 음표 톡
    const D = S.drums;
    if (D) {
      D.t += dt;
      const rot = D.t * 0.9;
      for (const b of D.bud) { const a = b.a + rot, tx = p.x + TG.dm.sin(a) * N.drums.ring * D.pow, tz = p.z + TG.dm.cos(a) * N.drums.ring * D.pow; b.x = TG.damp(b.x, tx, N.drums.follow, dt); b.z = TG.damp(b.z, tz, N.drums.follow, dt); if (b.hop > 0) b.hop -= dt; }
      const bi = Math.floor(g.time / BEAT + 1e-9);
      if (bi > D.beat && D.t < N.drums.dur) {
        D.beat = bi;
        if (fight) for (const b of D.bud) {
          const tg = nearest(b.x, b.z, N.drums.reach * D.pow, true); b.hop = 0.25; if (!tg) continue;
          S.n.drumsNotes++;
          if (tg === 'boss') { const a = Math.min(N.drums.boss, D.cap - D.sum); if (a > 0) { D.sum += a; S.n.boss.drums += a; g.hitBoss(a, bs.x, bs.z, true); } FX.emit(FX.CELL.note, b.x, 1.4, b.z, { vx: (bs.x - b.x) * 3, vy: 2, vz: (bs.z - b.z) * 3, life: 0.3, size: 0.55, size1: 0.2, color: [1.4, 1.6, 2.6], rot: 0 }); }
          else { FX.emit(FX.CELL.note, b.x, 1.4, b.z, { vx: (tg.x - b.x) * 3, vy: 2, vz: (tg.z - b.z) * 3, life: 0.3, size: 0.55, size1: 0.2, color: [1.4, 1.6, 2.6], rot: 0 }); bigHit(g, tg, N.drums.dmg, b.x, b.z, 1, [1.4, 1.6, 2.6]); }
        }
        TG.A.syn('h5drum', { good: false, level: 0, soft: 1 });
      }
      if (D.t >= N.drums.dur && !D.ended) {
        D.ended = true; S.n.drumsEnd++;
        if (fight) for (const u of F.list) { if (!live(u)) continue; if (hy(u.x - p.x, u.z - p.z) > N.drums.endR * D.pow + u.r * u.scale) continue; bigHit(g, u, N.drums.endDmg, p.x, p.z, 2, [1.4, 1.6, 2.6]); }
        FX.text('떼창!', p.x, 4.6, p.z, 'cheer'); FX.ring(p.x, p.z, { r0: 0.8, r1: N.drums.endR * D.pow, dur: 0.35, color: 0x9ff5c0, width: 0.16, hdr: 1.3 });
        TG.A.syn('h5drum', { good: true, level: 2 }); TG.A.syn('h5choir');
      }
      if (D.t >= N.drums.dur + 0.4 || !fight) S.drums = null;
    }
    // 애나 런웨이: 걷는 동안 둘레 안개 깜짝 → 0.6초 뒤 차례로 톡 퐁
    const r = S.rw;
    if (r) {
      r.t += dt; const Rw = N.runway;
      if (fight && r.t <= Rw.walk + dt * 0.5) {
        const side = Rw.side * Math.min(1.2, r.pow);
        for (const u of F.list) {
          if (!live(u) || r.seen.has(u.id)) continue;
          if (hy(u.x - p.x, u.z - p.z) > side + u.r * u.scale) continue;
          r.seen.add(u.id); S.n.rwSurp++;
          const hv = heavy(u); if (hv) S.n.rwHeavy++;
          u.stun = Math.max(u.stun || 0, hv ? Rw.heavyStun : Rw.popDelay + 0.1); u.stunK = 0; u.surpT = 0.7; u.vx *= 0.2; u.vz *= 0.2;
          const at = Math.max(g.time + Rw.popDelay, r.lastAt + Rw.gap); r.lastAt = at; // 같은 걸음에 놀라도 0.08초씩 띄워 하나씩(한꺼번에 X)
          r.q.push({ u, at, hv });
        }
        if (bs && !r.boss && hy(bs.x - p.x, bs.z - p.z) <= side + bs.r * bs.scale) { r.boss = true; const d = Math.round(Rw.boss * LVK(r.lv)); S.n.boss.runway += d; g.hitBoss(d, bs.x, bs.z, true); FX.text('깜짝!', bs.x, 5.4 * bs.scale + 0.6, bs.z, 'word'); }
        r.lx = p.x; r.lz = p.z;
      }
      while (r.q.length && r.q[0].at <= g.time + 1e-9) {
        const e = r.q.shift(); if (!fight || !live(e.u)) continue;
        if (e.hv) bigHit(g, e.u, Rw.heavyDmg, e.u.x, e.u.z, 2, [2.5, 1.0, 1.8]);
        else { S.n.rwPops++; bigHit(g, e.u, 99, e.u.x, e.u.z, 3, [2.5, 1.0, 1.8]); FX.text('톡!', e.u.x, e.u.y + 2.0, e.u.z, 'pop'); }
        TG.A.syn('h5tok', { n: S.n.rwPops });
      }
      // 「별 반짝이」 카드: 지나간 길에 금빛 반짝이(0.5초마다 1)
      const left = r.spark - (r.t - Rw.walk);
      if (r.t > Rw.walk && left > 0 && fight) {
        r.sparkAcc += dt;
        if (r.sparkAcc >= Rw.sparkEvery) {
          r.sparkAcc -= Rw.sparkEvery;
          for (const u of F.list) { if (!live(u)) continue; if (!segHit(r.x0, r.z0, r.lx, r.lz, u.x, u.z, Rw.sparkW + u.r * u.scale)) continue; S.n.rwSpark++; bigHit(g, u, 1, u.x, u.z, 0, [2.6, 2.2, 0.8]); }
          if (bs && r.sparkBoss < Rw.sparkBossMax && segHit(r.x0, r.z0, r.lx, r.lz, bs.x, bs.z, Rw.sparkW + bs.r * bs.scale)) { r.sparkBoss += Rw.sparkBoss; S.n.boss.runway += Rw.sparkBoss; g.hitBoss(Rw.sparkBoss, bs.x, bs.z, true); }
        }
      }
      if (!r.ended && r.t >= Rw.walk) { r.ended = true; FX.text('짠!', p.x, 4.2, p.z, 'word'); }
      if ((r.t >= Rw.walk && !r.q.length && left <= 0) || !fight) { for (const e of r.q) if (e.u.stun > 0 && !e.hv) e.u.stun = 0; S.rw = null; }
    }
  };

  // ════════ 그림(코드 도형) ════════
  let scene = null; const M = (H5.M = {});
  function canvasTex(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }
  function toon(c, o) { return TG.R.toon(Object.assign({ color: c, rim: 0.5, spec: 0.3, gain: 1.1 }, o || {})); }
  function bubbleTex(txt, fg) {
    return canvasTex(128, 112, (c) => { c.fillStyle = '#fff6dc'; c.strokeStyle = '#7a5a10'; c.lineWidth = 6; c.beginPath(); c.ellipse(64, 48, 56, 40, 0, 0, 6.283); c.fill(); c.stroke(); c.beginPath(); c.moveTo(44, 80); c.lineTo(36, 106); c.lineTo(62, 84); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff6dc'; c.fillRect(42, 74, 22, 10); c.fillStyle = fg || '#7a5a10'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 64, 46); });
  }
  const spritePool = (tex, n, s, ro) => { const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }); const a = []; for (let i = 0; i < n; i++) { const sp = new T.Sprite(mat); sp.scale.set(s, s * 0.875, 1); sp.visible = false; sp.renderOrder = ro || 20; scene.add(sp); a.push(sp); } return a; };
  H5.init = function (sc) {
    scene = sc;
    // 로키 말풍선(평타 3갈래): 크림 납작 공 + 꼬리
    const cream = toon(0xfff3c4, { spec: 0.4, gain: 1.15 }), sg = new T.SphereGeometry(1, 16, 10);
    M.bubs = []; for (let i = 0; i < 30; i++) { const g = new T.Group(), b = new T.Mesh(sg, cream); b.scale.set(0.42, 0.32, 0.42); b.castShadow = true; TG.R.addOutline(b, 1.1); const tl = new T.Mesh(new T.ConeGeometry(0.12, 0.26, 8), cream); tl.position.set(-0.22, -0.26, 0); tl.rotation.z = 0.6; g.add(b, tl); g.visible = false; g.frustumCulled = false; scene.add(g); M.bubs.push(g); }
    // 애나 네온 하트(납작 하트 도형)
    const hs = new T.Shape(); hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.9, 0.05, -0.45, 0.75, 0, 0.32); hs.bezierCurveTo(0.45, 0.75, 0.9, 0.05, 0, -0.5);
    const hg = new T.ExtrudeGeometry(hs, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 }); hg.center();
    const pink = toon(0xf2459b, { spec: 0.6, gain: 1.2, emissive: 0xff5ab0, ei: 0.25 });
    M.hearts = []; for (let i = 0; i < 16; i++) { const m = new T.Mesh(hg, pink); m.visible = false; m.frustumCulled = false; m.castShadow = true; TG.R.addOutline(m, 1.08); scene.add(m); M.hearts.push(m); }
    // 킬라톤 박자 링(발밑 — 박자에 맞춰 줄어듦) · 북 친구 4마리(북 몸 + 크림 북면 + 동그란 눈 + 작은 발)
    M.beatRing = new T.Mesh(new T.RingGeometry(0.92, 1.0, 48), new T.MeshBasicMaterial({ color: 0xd6dcff, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false })); M.beatRing.rotation.x = -Math.PI / 2; M.beatRing.renderOrder = 8; M.beatRing.visible = false; scene.add(M.beatRing);
    M.beatCore = new T.Mesh(new T.RingGeometry(0.9, 1.0, 48), new T.MeshBasicMaterial({ color: 0x8999e8, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false })); M.beatCore.rotation.x = -Math.PI / 2; M.beatCore.renderOrder = 8; M.beatCore.visible = false; scene.add(M.beatCore);
    const peri = toon(0x8999e8, { spec: 0.4 }), skin = toon(0xfff1d6, { spec: 0.3 }), mint = toon(0x9ff5c0), eyeW = new T.MeshBasicMaterial({ color: 0xffffff }), eyeB = new T.MeshBasicMaterial({ color: 0x1a1530 });
    M.buddies = []; for (let i = 0; i < 4; i++) {
      const g = new T.Group(), body = new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 0.62, 18), peri); body.position.y = 0.55; body.castShadow = true; TG.R.addOutline(body, 1.06);
      const top = new T.Mesh(new T.CylinderGeometry(0.43, 0.43, 0.06, 18), skin); top.position.y = 0.88; const band = new T.Mesh(new T.CylinderGeometry(0.47, 0.47, 0.08, 18), mint); band.position.y = 0.36;
      const eyes = new T.Group(); [-0.15, 0.15].forEach((x) => { const w = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), eyeW); w.position.set(x, 0.62, 0.39); const b = new T.Mesh(new T.SphereGeometry(0.055, 8, 6), eyeB); b.position.set(x, 0.62, 0.47); eyes.add(w, b); });
      const feet = []; [-0.18, 0.18].forEach((x) => { const f = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), peri); f.scale.set(1, 0.6, 1.3); f.position.set(x, 0.12, 0.08); feet.push(f); g.add(f); });
      g.add(body, top, band, eyes); g.visible = false; g.frustumCulled = false; scene.add(g); M.buddies.push(g);
    }
    // 해나 햇살 원뿔(바닥 위 금빛 부채 — 가장자리 부드럽게, 번쩍 X)
    { const seg = 24, pos = [0, 0, 0], uv = [0, 0], idx = []; for (let i = 0; i <= seg; i++) { const a = -1 + 2 * i / seg; pos.push(a, 0, 1); uv.push(a, 1); } for (let i = 1; i <= seg; i++) idx.push(0, i, i + 1);
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gg.setIndex(idx);
      M.sun = new T.Mesh(gg, new T.ShaderMaterial({ uniforms: { uA: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform float uA; uniform float uT; varying vec2 vU; void main(){ float r = vU.y, s = abs(vU.x) / max(r, 0.001); float e = (1.0 - smoothstep(0.55, 1.0, s)) * smoothstep(0.0, 0.12, r) * (1.0 - smoothstep(0.82, 1.0, r)); float w = 0.75 + 0.25 * sin(r * 14.0 - uT * 6.0); vec3 c = mix(vec3(1.0, 0.86, 0.45), vec3(1.0, 0.66, 0.28), r) * w; gl_FragColor = vec4(c * e * uA, 1.0); }',
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
      M.sun.visible = false; M.sun.renderOrder = 6; M.sun.frustumCulled = false; scene.add(M.sun); }
    // 애나 네온 런웨이(바닥 판 + 양옆 점 조명 — 박자마다 은은히, 깜빡 X)
    M.runway = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: { uA: { value: 0 }, uT: { value: 0 }, uP: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uA; uniform float uT; uniform float uP; varying vec2 vU; void main(){ if (vU.y > uP) discard; float x = abs(vU.x * 2.0 - 1.0); float edge = smoothstep(0.74, 0.86, x); float dash = step(0.55, fract(vU.y * 6.0 - uT * 1.5)) * (1.0 - smoothstep(0.06, 0.12, x)); vec3 c = mix(vec3(0.86, 0.2, 0.52), vec3(1.0, 0.86, 0.95), edge * 0.85 + dash * 0.4); float a = uA * 0.88 * (1.0 - smoothstep(0.95, 1.0, x)) * smoothstep(0.0, 0.04, vU.y); gl_FragColor = vec4(c, a); }',
      transparent: true, depthWrite: false, side: T.DoubleSide })); // 12-07 캡처 확인: 더하기 섞기는 밝은 바닥에서 안 보임 → 불투명에 가까운 핫핑크 카펫 + 흰 분홍 테·가운데 점선(번쩍 X)
    M.runway.rotation.x = -Math.PI / 2; M.runway.visible = false; M.runway.renderOrder = 5; M.runway.frustumCulled = false; scene.add(M.runway);
    M.lights = []; { const lm = new T.MeshBasicMaterial({ color: 0xffd6ea, transparent: true, opacity: 0.85, depthWrite: false }), lg = new T.SphereGeometry(0.13, 8, 6); for (let i = 0; i < 16; i++) { const m = new T.Mesh(lg, lm); m.visible = false; scene.add(m); M.lights.push(m); } }
    // 머리 위 표시: 로키 빈 말풍선 「…」 · 애나 깜짝 「!」 · 포이 믹스 친구 헤드폰
    M.dots = spritePool(bubbleTex('…'), 36, 1.1, 22);
    M.bang = spritePool(bubbleTex('!', '#d0306f'), 36, 1.3, 22);
    const phTex = canvasTex(128, 112, (c) => { c.strokeStyle = '#2e8a52'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.arc(64, 66, 40, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.fillStyle = '#5fd38a'; c.strokeStyle = '#1f5c37'; c.lineWidth = 5; [[22, 74], [106, 74]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 16, 22, 0, 0, 6.283); c.fill(); c.stroke(); }); c.fillStyle = '#eaffef'; c.beginPath(); c.arc(64, 30, 8, 0, 6.283); c.fill(); });
    M.phones = spritePool(phTex, 20, 1.25, 22); // maxAlly 와 같은 수(검토 A·B 3)
    M.allyRing = []; { const rm = new T.MeshBasicMaterial({ color: 0x5fd38a, transparent: true, opacity: 0.55, depthWrite: false }), rg = new T.RingGeometry(0.85, 1.0, 32); for (let i = 0; i < 20; i++) { const m = new T.Mesh(rg, rm); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 7; scene.add(m); M.allyRing.push(m); } }
    M.callRing = new T.Mesh(new T.RingGeometry(0.94, 1.0, 64), new T.MeshBasicMaterial({ color: 0xffc21c, transparent: true, opacity: 0.7, depthWrite: false, depthTest: false })); M.callRing.rotation.x = -Math.PI / 2; M.callRing.renderOrder = 8; M.callRing.visible = false; scene.add(M.callRing);
    hideAll();
  };
  function hideAll() {
    if (!M.bubs) return;
    [M.bubs, M.hearts, M.buddies, M.lights, M.dots, M.bang, M.phones, M.allyRing].forEach((a) => a.forEach((m) => { m.visible = false; }));
    M.beatRing.visible = M.beatCore.visible = M.sun.visible = M.runway.visible = M.callRing.visible = false;
  }
  function pool(a, i) { return i < a.length ? a[i] : null; }

  H5.draw = function (al, dt, t) {
    if (!M.bubs) return;
    const p = P(), FX = TG.FX, g = G(), id = TG.heroId, on = g.phase === 'floor' || g.phase === 'boss';
    if (!on) { hideAll(); return; } // 검토 A·B: 보스 퐁·결과·쉼터에선 진행 중이던 그림(카펫·부름 링·북 친구·말풍선)을 안 남김
    // 포이 음표(초록 음표 알갱이가 곧 몸 — 곡선 꼬리 점)
    for (const q of S.notes) { if (q.done) continue; const x = TG.lerp(q.px, q.x, al), z = TG.lerp(q.pz, q.z, al); FX.emit(FX.CELL.note, x, 1.3 + TG.dm.sin(q.t * 18) * 0.12, z, { life: 0.05, size: 0.78, size1: 0.7, color: [1.0, 2.5, 1.4], rot: 0 }); if (TG.fr() < 0.7) FX.emit(FX.CELL.dot, x, 1.25, z, { life: 0.28, size: 0.28, size1: 0, color: [0.8, 2.3, 1.2], alpha: 0.8 }); }
    // 로키 말풍선
    let i = 0;
    for (const b of S.bubs) { const m = pool(M.bubs, i++); if (!m) break; const x = TG.lerp(b.px, b.x, al), z = TG.lerp(b.pz, b.z, al), s = b.done ? Math.max(0.01, b.fade) * 1.3 : Math.min(1, 0.4 + b.t * 8); m.visible = true; m.position.set(x, 1.5 + b.level * 0.08, z); m.scale.setScalar(s * (0.9 + b.level * 0.12)); m.rotation.y = b.dir; }
    for (; i < M.bubs.length; i++) M.bubs[i].visible = false;
    if (id === 'loki' && S.n.bubRun && p.speed > N.bub.runSpd * p.MAXSPD && g.fireOn && TG.fr() < 0.5) FX.emit(TG.fr() < 0.5 ? FX.CELL.sparkle : FX.CELL.dot, p.rx + TG.fra(-0.35, 0.35), 0.12, p.rz + TG.fra(-0.35, 0.35), { vy: 0.8, life: 0.3, size: 0.32, size1: 0, color: TG.fr() < 0.5 ? [2.6, 2.1, 0.6] : [0.6, 1.4, 2.6], alpha: 0.85 }); // 달리며 쏠 때 발밑 금·파랑 스파크
    // 애나 하트
    i = 0;
    for (const h of S.hearts) { const m = pool(M.hearts, i++); if (!m) break; const x = TG.lerp(h.px, h.x, al), z = TG.lerp(h.pz, h.z, al), s = h.done ? Math.max(0.01, h.fade) : Math.min(1, 0.35 + h.t * 6); m.visible = true; m.position.set(x, 1.3 + TG.dm.sin(h.t * 20) * 0.08, z); m.scale.setScalar(0.72 * s * (1 + h.level * 0.1)); m.rotation.set(0, TG.dm.atan2(x - h.px, z - h.pz) + Math.PI, TG.dm.sin(h.t * 18) * 0.25); if (!h.done && TG.fr() < 0.6) FX.emit(FX.CELL.heart, x, 1.2, z, { life: 0.3, size: 0.34, size1: 0, color: [2.5, 1.0, 1.8], alpha: 0.8, rot: 0 }); }
    for (; i < M.hearts.length; i++) M.hearts[i].visible = false;
    // 킬라톤 박자 링(다음 박자까지 남은 만큼 줄어듦 — 다 줄었을 때 누르면 「딱!」)
    if (id === 'killaton' && on && !p.resting) {
      const ph = (g.time / BEAT) % 1, R = WV().stat(0).drumR, k = 1 - ph, pulse = g.time - S.drumPulse < 0.18;
      M.beatRing.visible = M.beatCore.visible = true; M.beatRing.position.set(p.rx, 0.07, p.rz); M.beatCore.position.set(p.rx, 0.065, p.rz);
      const rr = 1.0 + k * (R - 1.0); M.beatRing.scale.set(rr, rr, 1); M.beatRing.material.opacity = 0.35 + 0.45 * (1 - k); M.beatRing.material.color.setHex(k * BEAT <= N.drum.win ? 0x9ff5c0 : 0xd6dcff);
      M.beatCore.scale.set(pulse ? R * (S.drumGood ? N.drum.rK : 1) : 1.0, pulse ? R * (S.drumGood ? N.drum.rK : 1) : 1.0, 1); M.beatCore.material.opacity = pulse ? 0.45 : 0.3;
    } else { M.beatRing.visible = M.beatCore.visible = false; }
    // 킬라톤 북 친구
    i = 0;
    if (S.drums) { const D = S.drums, k0 = Math.min(1, D.t / 0.25), k1 = D.t > N.drums.dur ? Math.max(0, 1 - (D.t - N.drums.dur) / 0.4) : 1; for (const b of D.bud) { const m = pool(M.buddies, i++); if (!m) break; m.visible = true; const hop = b.hop > 0 ? TG.dm.sin(b.hop / 0.25 * Math.PI) * 0.35 : Math.abs(TG.dm.sin(t * 6 + b.i)) * 0.08; m.position.set(b.x, hop, b.z); m.rotation.y = TG.dm.atan2(p.rx - b.x, p.rz - b.z) + Math.PI; m.scale.setScalar(Math.max(0.01, k0 * k1) * (0.95 + (b.hop > 0 ? 0.12 : 0))); } }
    for (; i < M.buddies.length; i++) M.buddies[i].visible = false;
    // 해나 햇살 원뿔
    if (S.sunVis > 0 && id === 'haena' && on) { const L = WV().stat(S.sunLv), m = M.sun; m.visible = true; m.position.set(p.rx, 0.12, p.rz); m.rotation.set(0, S.sunDir, 0); m.scale.set(L.range * TG.dm.sin(L.half), 1, L.range * TG.dm.cos(L.half) + 0.4); m.material.uniforms.uA.value = 0.55 * Math.min(1, S.sunVis / 0.15); m.material.uniforms.uT.value = t; if (TG.fr() < 0.5) { const a = S.sunDir + TG.fra(-L.half, L.half), r = TG.fra(1, L.range); FX.emit(FX.CELL.sparkle, p.rx + TG.dm.sin(a) * r, 0.6 + TG.fr(), p.rz + TG.dm.cos(a) * r, { vy: 0.8, life: 0.4, size: 0.4, size1: 0, color: [2.6, 2.0, 0.8], alpha: 0.85 }); } }
    else M.sun.visible = false;
    // 애나 런웨이(걷는 만큼 깔림 → 끝나면 사라짐)
    const r = S.rw;
    if (r) { const Rw = N.runway, prog = r.stop ? Math.max(0.05, hy(r.lx - r.x0, r.lz - r.z0) / Math.max(0.01, r.L)) : Math.min(1, r.t / Rw.walk * 1.15 + 0.08), fade = r.t > Rw.walk ? Math.max(0, 1 - (r.t - Rw.walk) / 0.8) : 1, sn = TG.dm.sin(r.dir), cs = TG.dm.cos(r.dir);
      const m = M.runway; m.visible = fade > 0; m.position.set(r.x0 + sn * r.L * 0.5, 0.075, r.z0 + cs * r.L * 0.5); m.rotation.set(-Math.PI / 2, 0, r.dir + Math.PI); m.scale.set(2.2, Math.max(0.1, r.L), 1); const U = m.material.uniforms; U.uA.value = 0.9 * fade; U.uT.value = t; U.uP.value = prog;
      for (let k = 0; k < M.lights.length; k++) { const lt = M.lights[k], j = k >> 1, sd = k % 2 ? 1 : -1, q = (j + 0.5) / 8; lt.visible = fade > 0 && q <= prog; if (!lt.visible) continue; lt.position.set(r.x0 + sn * r.L * q + cs * sd * 1.2, 0.18, r.z0 + cs * r.L * q - sn * sd * 1.2); lt.material.opacity = 0.55 + 0.3 * TG.dm.sin(t * 6.4 + j * 0.8); }
      if (r.t < Rw.walk && TG.fr() < 0.7) FX.emit(FX.CELL.heart, p.rx + TG.fra(-0.3, 0.3), 1.2 + TG.fr(), p.rz + TG.fra(-0.3, 0.3), { vy: 0.6, life: 0.45, size: 0.38, size1: 0, color: [2.5, 1.0, 1.8], rot: 0 }); // 애나 몸 하트 반짝 꼬리
      if (r.t < Rw.walk && !r.stop && p.act && p.act.cheer && p.act.cheer.isRunning()) p.act.cheer.stop(); // 걷는 동안은 두 팔 번쩍 대신 걷기 동작
    } else { M.runway.visible = false; M.lights.forEach((m) => { m.visible = false; }); }
    // 로키 부름 링(다 줄면 「딱 맞았어!」) · 머리 위 「…」
    const j = S.jump;
    if (j && !j.done && TG.H.bigFire && (j.pulse = (j.pulse || 0) - dt) <= 0) { j.pulse = 0.5; TG.H.bigFire(); } // 「한 번 더!」 큰 소리 버튼 반짝(그림만) — 0.5초 간격 = 1초 2번(검토 B 재검토: 0.3초면 1초 3.3번, 어린이 기준 3번 넘음)
    if (j && !j.done) { const k = Math.min(1, j.t / N.jump.wait), rr = 6 - 4.8 * k; M.callRing.visible = true; M.callRing.position.set(p.rx, 0.08, p.rz); M.callRing.scale.set(rr, rr, 1); M.callRing.material.color.setHex(j.t >= N.jump.good0 ? 0xfff3c4 : 0xffc21c); M.callRing.material.opacity = 0.5 + 0.4 * k; } else M.callRing.visible = false;
    // 머리 위 표시 셋(안개 자리 따라)
    let di = 0, bi = 0, hi = 0;
    for (const u of TG.F.list) {
      if (u.state === 'live' && u.jumpMark && j && !j.done) { const s = pool(M.dots, di++); if (s) { s.visible = true; s.position.set(u.x, u.y + 2.1 * u.scale + 0.5, u.z); } }
      if (u.state === 'live' && u.surpT > 0) { u.surpT -= dt; const s = pool(M.bang, bi++); if (s) { s.visible = true; s.position.set(u.x, u.y + 2.0 * u.scale + 0.5 + Math.max(0, u.surpT - 0.5) * 1.5, u.z); } }
      if (u.state === 'ally') { const s = pool(M.phones, hi), rg = pool(M.allyRing, hi); hi++; if (s) { s.visible = true; s.position.set(u.x, u.y + 1.6 * u.scale + 0.3, u.z); } if (rg) { rg.visible = true; rg.position.set(u.x, 0.07, u.z); rg.scale.setScalar(u.r * u.scale + 0.2); } if (TG.fr() < 0.12) FX.emit(FX.CELL.note, u.x, u.y + 1.4, u.z, { vy: 1.6, life: 0.45, size: 0.4, size1: 0, color: [1.0, 2.5, 1.4], rot: 0 }); }
    }
    for (; di < M.dots.length; di++) M.dots[di].visible = false;
    for (; bi < M.bang.length; bi++) M.bang[bi].visible = false;
    for (; hi < M.phones.length; hi++) { M.phones[hi].visible = false; M.allyRing[hi].visible = false; }
  };

  // ── 소리(코드 합성 — 사람 목소리 합성 X) ──
  (function addSyn() {
    const SY = TG.A && TG.A.SYN; if (!SY) return;
    const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
    const tone = (ctx, out, t, type, f, f1, peak, d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, 0.006, peak, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05); };
    const noise = (ctx, out, t, d, peak, fq, q) => { const n = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, n, ctx.sampleRate), a = buf.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = q || 1; const g = ctx.createGain(); g.gain.value = peak; s.connect(f); f.connect(g); g.connect(out); s.start(t); };
    SY.h5click = (ctx, out, t, o) => { noise(ctx, out, t, 0.03, 0.35, 3200, 2); tone(ctx, out, t + 0.02, 'sine', 988 + (o.level || 0) * 60, 1318, 0.1, 0.12); return 0.16; }; // 딸깍 + 음표 띵
    SY.h5pop = (ctx, out, t, o) => { for (let i = 0; i < 3; i++) tone(ctx, out, t + i * 0.03, 'triangle', [520, 620, 440][i] * (o.run ? 1.12 : 1), [700, 820, 600][i], 0.07, 0.06); return 0.14; }; // 예!요!쿵! 짧은 팝 셋
    SY.h5drum = (ctx, out, t, o) => { tone(ctx, out, t, 'sine', o.good ? 150 : 120, 55, (o.soft ? 0.18 : 0.32) * (o.good ? 1.2 : 1), 0.22); noise(ctx, out, t, 0.05, o.soft ? 0.12 : 0.22, 900, 0.8); if (o.good) noise(ctx, out, t + 0.005, 0.04, 0.35, 4200, 2.5); return 0.26; }; // 둥 · 딱!(나무 탁)
    SY.h5sun = (ctx, out, t, o) => { tone(ctx, out, t, 'sine', 659.25 + (o.level || 0) * 30, 0, 0.05, 0.25); tone(ctx, out, t, 'sine', 987.77, 0, 0.025, 0.2); return 0.26; }; // 따뜻한 종 살짝
    SY.h5heart = (ctx, out, t, o) => { tone(ctx, out, t, 'triangle', 700 + (o.level || 0) * 40, 1100, 0.09, 0.1); tone(ctx, out, t + 0.07, 'sine', 1400, 900, 0.05, 0.12); return 0.2; }; // 톡 + 뾰롱
    SY.h5mix = (ctx, out, t) => { [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(ctx, out, t + i * 0.05, 'triangle', f, 0, 0.1, 0.35)); noise(ctx, out, t, 0.08, 0.2, 2400, 1.2); return 0.5; }; // 다이얼 크게 + 화음 올라감
    SY.h5clack = (ctx, out, t) => { noise(ctx, out, t, 0.06, 0.4, 2000, 1.2); tone(ctx, out, t, 'sine', 880, 660, 0.08, 0.08); return 0.12; }; // 짝!
    SY.h5call = (ctx, out, t) => { tone(ctx, out, t, 'triangle', 392, 523.25, 0.12, 0.3); tone(ctx, out, t + 0.3, 'triangle', 523.25, 0, 0.1, 0.25); return 0.6; }; // 다 같이~(올라가는 두 음)
    SY.h5jump = (ctx, out, t, o) => { tone(ctx, out, t, 'sine', 330, 990, 0.16, 0.18); if (o.good) [659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, out, t + 0.08 + i * 0.05, 'sine', f, 0, 0.1, 0.25)); return 0.4; }; // 뛰어!(스프링 올라감) · 딱 맞았어 화음
    SY.h5choir = (ctx, out, t) => { [261.63, 329.63, 392].forEach((f) => { tone(ctx, out, t, 'sawtooth', f, 0, 0.03, 0.8); tone(ctx, out, t, 'sine', f * 2, 0, 0.05, 0.8); }); return 0.85; }; // 떼창(패드 화음 — 사람 목소리 X)
    SY.h5walk = (ctx, out, t) => { for (let i = 0; i < 4; i++) { tone(ctx, out, t + i * 0.3, 'sine', 110, 60, 0.22, 0.18); noise(ctx, out, t + i * 0.3 + 0.15, 0.04, 0.18, 6000, 1); } return 1.25; }; // 두둥 워킹 비트(4박)
    SY.h5tok = (ctx, out, t, o) => { tone(ctx, out, t, 'sine', 1046.5 * (1 + ((o.n || 0) % 5) * 0.06), 0, 0.09, 0.12); return 0.14; }; // 톡(차례로 조금씩 높아짐)
  })();
})();
