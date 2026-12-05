/* 에코 제로 — 보스 톱니 줍기 (2026-11-30 게임팀, 대표 「추천대로」 OK · 능력별_20261130 회의록 안건 2)
   · 보스가 퐁 하는 「순간」 game.js 가 톱니를 지갑에 먼저 넣고(W.payout — 앱을 닫아도 안 잃음), 그 개수만큼 조각을 바닥에 뿌림(보스가 뿌리던 음표 16개 대신 톱니만).
   · 조각 최대 24개 — 넘치면 같은 등급 5개를 「큰 톱니」 1개로 묶음(그래도 넘치면 큰 톱니 5개 = 25개 「아주 큰 톱니」). 양은 판 끝 계산 그대로 — 안 주워도 다 받음.
   · 줍기 시간은 game.js(loot 단계): 게임 시간 4초 또는 실제 시계 5초 중 먼저, 다 주우면 바로 끝, 톡 = 다 모으기(0.6초에 전부 빨려옴). 그다음 끝 포즈 1.5초 → 결과.
   · 규칙 계산(기록·해시)과 무관: 줍기 동안 걸음은 기록·해시에 안 넣고, 결과(시간·해시·음표·퐁 수)는 퐁 순간에 찍어 둠. 난수도 Math.random(그림용, 시드 난수 안 씀).
   · 그림 = 코드 도형(톱니 모양 압출 + 등급 색, 크레딧 0). 줍는 소리는 묶어서 한 번(조각마다 진동 X).
   · 쎌 펫 자석: L.magR() 가 TG.PET.magnet() (없으면 1)을 곱함 — 11-30 펫 본 작업(js/pet.js): 쎌이면 5.5/4.2 → 둘레 5.5.
   · 11-30 펫 +25% 몫(W.payout 의 pet)은 따로 받아 「펫 쪽에서」 날아 나오는 다른 색 조각(쎌 민트·꼬마 쎌 분홍)으로 뿌림 → 줍기 칸 「쎌이 챙겨 온 +N」(L.petGot / L.petTotal). 양은 이미 지갑에 들어감(안 주워도 다 받음). */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const L = (TG.LOOT = { PIECE_MAX: 24, PET_MAX: 6, BIG: 5, HUGE: 25, DUR: 4, REAL: 5, VAC: 0.6, MAG: 4.2, POSE: 1.5, list: [], mesh: null, got: 0, total: 0, gotV: {}, petGot: 0, petTotal: 0, petCol: null });
  // 줄 개수 → 조각 목록 [{ g, v(1·5·25) }] (큰 것 먼저). max = 조각 수 상한(없으면 PIECE_MAX)
  L.pieces = function (obj, max) {
    const MAXP = max || L.PIECE_MAX;
    const small = {}, big = {}, huge = {}; let n = 0;
    for (let g = 1; g <= 6; g++) { small[g] = Math.max(0, (obj && obj[g]) | 0); big[g] = 0; huge[g] = 0; n += small[g]; }
    let guard = 0;
    while (n > MAXP && guard++ < 999) {
      let best = 0; for (let g = 1; g <= 6; g++) if (small[g] >= L.BIG && (!best || small[g] > small[best])) best = g;
      if (best) { small[best] -= L.BIG; big[best] += 1; n -= L.BIG - 1; continue; }
      for (let g = 1; g <= 6; g++) if (big[g] >= 5 && (!best || big[g] > big[best])) best = g;
      if (best) { big[best] -= 5; huge[best] += 1; n -= 4; continue; }
      break;
    }
    const out = [];
    for (let g = 6; g >= 1; g--) { for (let i = 0; i < huge[g]; i++) out.push({ g, v: L.HUGE }); for (let i = 0; i < big[g]; i++) out.push({ g, v: L.BIG }); }
    for (let g = 6; g >= 1; g--) for (let i = 0; i < small[g]; i++) out.push({ g, v: 1 });
    return out;
  };
  L.sum = function (obj) { let n = 0; for (let g = 1; g <= 6; g++) n += Math.max(0, (obj && obj[g]) | 0); return n; };
  // 판 지급 결과(W.payout 돌려준 값) → 등급별 합계(판 톱니 + 부스러기 + 상자 + 오늘의 첫 던전)
  L.fromPayout = function (r) {
    const o = {}; if (!r) return o;
    const add = (x) => { if (x) for (const k of Object.keys(x)) { const g = k | 0; if (g >= 1 && g <= 6) o[g] = (o[g] || 0) + (x[k] | 0); } };
    add(r.run); add(r.box); add(r.first); if (r.crumb) o[1] = (o[1] || 0) + r.crumb;
    return o;
  };
  L.magR = function () { let k = 1; try { if (TG.PET && TG.PET.magnet) k = +TG.PET.magnet() || 1; } catch (e) { k = 1; } return L.MAG * k; }; // 쎌 펫 자석 자리(펫 효능 본 작업 때 TG.PET.magnet 이 5.5/4.2 를 돌려줌)

  // ── 그림: 톱니 모양(이빨 8개) 납작 압출 · 등급 색(wallet.js GRADES) ──
  function gearShape(teeth, R, r, hole) {
    const s = new T.Shape(), n = teeth * 4, step = (Math.PI * 2) / n;
    for (let i = 0; i <= n; i++) { const k = i % 4, rad = k === 0 || k === 3 ? r : R, a = (i + (k === 1 ? 0.15 : k === 2 ? -0.15 : 0)) * step; const x = TG.dm.cos(a) * rad, y = TG.dm.sin(a) * rad; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
    const h = new T.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); return s;
  }
  function ensure() {
    if (L.mesh || !TG.R || !TG.R.scene) return !!L.mesh;
    const g = new T.ExtrudeGeometry(gearShape(8, 0.36, 0.27, 0.1), { depth: 0.12, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -0.06); g.rotateX(-Math.PI / 2); g.computeVertexNormals();
    const m = TG.R.toon({ color: 0xffffff, sat: 1.25, rim: 0.9, spec: 0.9, emissive: 0x3a2a00, ei: 0.25 });
    L.mesh = new T.InstancedMesh(g, m, 30); L.mesh.count = 0; L.mesh.frustumCulled = false; L.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    L.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(30 * 3), 3); L.mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    TG.R.scene.add(L.mesh); try { TG.R.addOutline(L.mesh, 0.9); } catch (e) { /* 외곽선 없이 */ }
    return true;
  }
  const col = new T.Color(), tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpP = new T.Vector3(), tmpS = new T.Vector3();
  // 뿌리기: bx·bz(보스 자리)에서 사방으로 촤르르 — 반경 3~7, 경기장 안. pet = { obj(등급별 개수), x, z, y, col } — 11-30 펫 +25% 몫(펫 자리에서 작게 퐁, 다른 색)
  L.spawn = function (obj, bx, bz, pet) {
    L.clear(); ensure();
    const pps = pet && pet.obj ? L.pieces(pet.obj, L.PET_MAX) : [];
    const ps = L.pieces(obj, L.PIECE_MAX - pps.length), bxm = (TG.AR && TG.AR.bx) || 17, bzm = (TG.AR && TG.AR.bz) || 11;
    L.petTotal = pps.length ? L.sum(pet.obj) : 0; L.petGot = 0; L.petCol = pps.length ? (pet.col || '#5ff2c8') : null;
    L.total = L.sum(obj) + L.petTotal; L.got = 0; L.gotV = {};
    ps.forEach((q, i) => {
      const a = (i / Math.max(1, ps.length)) * 6.283 + Math.random() * 0.5, sp = 3.2 + Math.random() * 4.2;
      L.list.push({ g: q.g, v: q.v, x: TG.clamp(bx, -bxm, bxm), z: TG.clamp(bz, -bzm, bzm), y: 1.6, px: bx, pz: bz, py: 1.6, vx: TG.dm.cos(a) * sp, vz: TG.dm.sin(a) * sp, vy: 6 + Math.random() * 4, t: -i * 0.012, mag: false, ph: Math.random() * 6.28 });
    });
    pps.forEach((q, i) => { // 펫 몫: 퐁 0.35초 뒤 펫 자리에서 작게 퐁(조금만 튀어 둘레에 떨어짐)
      const a = (i / pps.length) * 6.283 + Math.random() * 0.4, sp = 1.6 + Math.random() * 1.6, x = TG.clamp(pet.x, -bxm, bxm), z = TG.clamp(pet.z, -bzm, bzm), y = pet.y || 2.4;
      L.list.push({ g: q.g, v: q.v, pet: 1, x, z, y, px: x, pz: z, py: y, vx: TG.dm.cos(a) * sp, vz: TG.dm.sin(a) * sp, vy: 3 + Math.random() * 2, t: -0.35 - i * 0.05, mag: false, ph: Math.random() * 6.28 });
    });
    return ps.length + pps.length;
  };
  L.clear = function () { L.list.length = 0; L.got = 0; L.total = 0; L.gotV = {}; L.petGot = 0; L.petTotal = 0; L.petCol = null; if (L.mesh) { L.mesh.count = 0; if (L.mesh.userData.outline) L.mesh.userData.outline.count = 0; } };
  L.left = function () { return L.list.length; };
  // 한 걸음(그림 쪽 시계, dt = 1/60): px·pz = 캐릭터 · vac = 다 빨려옴(시간 끝·톡) → 이번 걸음에 주운 조각 목록
  L.sim = function (dt, px, pz, vac) {
    const got = [], magR = L.magR(), bxm = (TG.AR && TG.AR.bx) || 17, bzm = (TG.AR && TG.AR.bz) || 11;
    for (let i = 0; i < L.list.length; i++) {
      const n = L.list[i]; n.px = n.x; n.pz = n.z; n.py = n.y; n.t += dt;
      if (n.t < 0) continue;
      const dx = px - n.x, dz = pz - n.z, d = TG.dm.hypot(dx, dz);
      if (!n.mag && ((n.t > 0.45 && d < magR) || (vac && n.t > 0.05))) { n.mag = true; n.magT = 0; n.vac = !!vac; }
      if (n.mag) {
        n.magT += dt; const acc = (n.vac ? 70 : 40) + n.magT * 30;
        n.vx += (dx / (d || 1)) * acc * dt; n.vz += (dz / (d || 1)) * acc * dt; n.vy += (1.1 - n.y) * 20 * dt;
        n.vx *= TG.dm.exp(-3 * dt); n.vz *= TG.dm.exp(-3 * dt); n.vy *= TG.dm.exp(-4 * dt);
        if (d < 0.8 || n.magT > (n.vac ? L.VAC : 2.5)) { got.push(n); L.got += n.v; if (n.pet) L.petGot += n.v; L.gotV[n.g] = (L.gotV[n.g] || 0) + n.v; L.list.splice(i, 1); i--; continue; }
      } else {
        n.vy -= 18 * dt; n.vx *= TG.dm.exp(-1.6 * dt); n.vz *= TG.dm.exp(-1.6 * dt);
        if (n.y < 0.25 && n.vy < 0) { n.y = 0.25; n.vy = -n.vy * 0.4; if (Math.abs(n.vy) < 0.8) n.vy = 0; n.vx *= 0.6; n.vz *= 0.6; }
      }
      n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt;
      if (Math.abs(n.x) > bxm) { n.x = TG.clamp(n.x, -bxm, bxm); n.vx = -n.vx * 0.4; } if (Math.abs(n.z) > bzm) { n.z = TG.clamp(n.z, -bzm, bzm); n.vz = -n.vz * 0.4; }
    }
    return got;
  };
  L.draw = function (t, al) {
    if (!L.mesh) return; let k = 0;
    const lerp = (a, b) => a + (b - a) * al, GR = TG.W ? TG.W.GRADES : null;
    for (const n of L.list) {
      if (n.t < 0 || k >= 30) continue;
      const s = (n.v >= L.HUGE ? 2.3 : n.v >= L.BIG ? 1.7 : 1) * Math.min(1, n.t * 6 + 0.2);
      tmpQ.setFromEuler(tmpE.set(0.55 + TG.dm.sin(t * 3 + n.ph) * 0.2, t * 4 + n.ph, 0, 'YXZ'));
      tmpM.compose(tmpP.set(lerp(n.px, n.x), lerp(n.py, n.y) + (n.v > 1 ? 0.15 : 0) + TG.dm.sin(t * 5 + n.ph) * 0.06, lerp(n.pz, n.z)), tmpQ, tmpS.set(s, s, s));
      L.mesh.setMatrixAt(k, tmpM);
      col.set(GR && GR[n.g] ? GR[n.g].c2 : '#c9a23a'); if (n.v > 1) col.offsetHSL(0, 0.1, 0.06); if (n.g === 1) col.set(n.v > 1 ? '#ffd23f' : '#e9b949'); // 1등급은 바닥에서 잘 보이게 금빛
      if (n.pet && L.petCol) col.set(L.petCol); // 11-30 펫이 챙겨 온 몫 = 펫 색(쎌 민트·꼬마 쎌 분홍)
      L.mesh.setColorAt(k, col); k++;
    }
    L.mesh.count = k; if (L.mesh.userData.outline) L.mesh.userData.outline.count = k;
    L.mesh.instanceMatrix.needsUpdate = true; if (L.mesh.instanceColor) L.mesh.instanceColor.needsUpdate = true;
  };
})();
