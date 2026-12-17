/* 에코 제로 — 주민 던전 맵 5개 (2026-12-06 주민5던전, 던전 아트 작업자 · 설계 `주민5명_20261202/던전설계_5명.md` — 맨 위 「독립 검토 2명 반영」 표 우선)
   · js/maps_res.js 바로 뒤. maps.js 틀(AR.mapKit)·arena.js 도우미(AR.kit add/addFar/mergeLists)를 그대로 씀 — 전부 기본 도형 + 캔버스 텍스처
   · 규칙 0 변경: 충돌 자리(AR.SPOTS)·범위 공통, 그 자리에 설계서 소품(그림은 충돌 반지름 안). 남쪽 벽 ≤ 1.6. 층별 그룹(flGroup/flMesh). 꾸밈 난수는 TG.fr/fra·seeded 만
   · 규칙 장치 자리(game.js 와 맞춤, 그림만 — 규칙 값은 읽기만): DETA 분수 노즐 = AR.vents2 4곳 · HAENA 햇살 부채꼴 = (0,0)에서 G.r5.tT/per 각도(G.inSun 과 같은 식) · ROGUN 레인선 빨강(빠르게)·파랑(천천히) = G.r5.tT % per
   · 글자 X(전광판 칸·번호는 불빛 칸·점으로), 뱀·항아리·천막 X, 해시계·시계 눈금 X(HAENA), 그래피티 X(WOAD) */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const AR = TG.AR, PI = Math.PI;
  if (!AR || !AR.mapKit) return;
  const MK = AR.mapKit, { start, floor, deco, ground, center, finish, flGroup, flMesh, walls, groundShadows, barMid, seeded, starGeo } = MK;
  const L = (x, z, ry, lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz]; // 자리 + 방향(ry) 지역 좌표 → 세계
  const toC = (x, z) => Math.atan2(-x, -z); // 지역 +z 가 가운데를 보게 하는 ry
  const live = () => { const G = TG.G; return !!(G && G.r5 && (G.phase === 'floor' || G.phase === 'boss')); }; // 규칙 장치가 도는 때(읽기만)
  const ruleOf = (id, k) => { const d = TG.DUNGEONS && TG.DUNGEONS[id]; return d && d.rule && d.rule[k]; };
  // 하트 모양(뒤집으면 감김 방향이 반대 → 구멍용)
  const heartTo = (p, s, m) => { p.moveTo(0, -s); p.bezierCurveTo(0.6 * s * m, -0.45 * s, 1.15 * s * m, -0.05 * s, 1.0 * s * m, 0.45 * s); p.bezierCurveTo(0.9 * s * m, 0.95 * s, 0.25 * s * m, 1.0 * s, 0, 0.55 * s); p.bezierCurveTo(-0.25 * s * m, 1.0 * s, -0.9 * s * m, 0.95 * s, -1.0 * s * m, 0.45 * s); p.bezierCurveTo(-1.15 * s * m, -0.05 * s, -0.6 * s * m, -0.45 * s, 0, -s); return p; };
  function heartGeo(s, d, hole) {
    const sh = heartTo(new T.Shape(), s, 1); if (hole) sh.holes.push(heartTo(new T.Path(), s * hole, -1));
    const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -d / 2); return g;
  }
  // 두 점 사이 원기둥(관·미끄럼틀): y 축을 p→q 로
  const seg = (add, col, geo, p, q, r) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz); add(col, geo, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, Math.atan2(dx, dz), r, l, r, Math.acos(Math.max(-1, Math.min(1, dy / l))), 0); };
  // 하늘 판(북쪽 벽 뒤, 그림만) + 해 원판 — HAENA·WOAD
  function skyPlane(g, tex, w, h, y, z) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, fog: false })); m.position.set(0, y, z); g.add(m); return m; }
  function sunDisc(g, x, z, r) {
    const full = new T.CircleGeometry(r, 28), half = new T.CircleGeometry(r, 16, 0, PI);
    const halo = new T.Mesh(new T.CircleGeometry(r * 1.55, 28), new T.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.35, fog: false, depthWrite: false }));
    const sun = new T.Mesh(full, new T.MeshBasicMaterial({ color: 0xffc040, fog: false }));
    halo.position.set(x, 0, z - 0.05); sun.position.set(x, 0, z); g.add(halo); g.add(sun);
    return { sun, halo, set(y, col, isHalf, on) { sun.visible = halo.visible = !!on; sun.position.y = halo.position.y = y; sun.material.color.setHex(col); sun.geometry = isHalf ? half : full; halo.visible = on && !isHalf; } };
  }

  // ═══ ① ROGUN 「스톱워치 트랙」 — 밤 경기장: 로열 블루 6레인 트랙·흰 레인선·출발선 칸·가운데 인조 잔디, 북 계단 관중석 + 금 테 전광판 스톱워치(칸 불빛), 동서 높이뛰기 매트·장대 받침, 남 낮은 파란 펜스
  //     파란 매트 더미·출발대·허들·작은 콘·조명탑·레인 번호 받침(점)·투포환 원, 가운데 시상대 + MC 부스(턴테이블·금 시계 장식·파란 띠)
  AR.mapBuilders.push(function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph, knob } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'rogun_track');
    const BLUE = 0x3d7bff, BLUE2 = 0x2a5bd0, BLUE3 = 0x86aaff, NAVY = 0x1d2f66, NAVY2 = 0x2b3f80, WHITE = 0xf4f6fb, GOLD = 0xf2cf5a, GOLD2 = 0xc99a2e, SILVER = 0xd9dee8, BRONZE = 0xd08a4a, GREY = 0x8a93a6, INK = 0x2a3142, CELL = 0x3a4560, ORANGE = 0xff8a2a, YEL = 0xffd23a, CREAM = 0xfff6e0, LAMP_OFF = 0x7d879c;
    const LIT = { hex: 0xf4f8ff, k: 1.85 }, CELL_ON = { hex: 0x9fe0ff, k: 1.9 };
    const A = 6; // 트랙 직선 반길이(바깥 레인 r 13 → x ±19)
    const trackPath = (c, X, Z, u, r, begin) => { if (begin !== false) c.beginPath(); c.moveTo(X(-A), Z(-r)); c.lineTo(X(A), Z(-r)); c.arc(X(A), Z(0), r * u, -PI / 2, PI / 2); c.lineTo(X(-A), Z(r)); c.arc(X(-A), Z(0), r * u, PI / 2, PI * 1.5); c.closePath(); };
    const trackPt = (r, s) => { const Ls = 2 * A, La = PI * r, P = 2 * Ls + 2 * La; let d = (((s % 1) + 1) % 1) * P;
      if (d < Ls) return [-A + d, -r]; d -= Ls; if (d < La) { const a = -PI / 2 + d / r; return [A + Math.cos(a) * r, Math.sin(a) * r]; } d -= La;
      if (d < Ls) return [A - d, r]; d -= Ls; const a = PI / 2 + d / r; return [-A + Math.cos(a) * r, Math.sin(a) * r]; };
    const tex = R.canvasTex(512, 512, (c) => { // 고무 트랙 알갱이
      const rnd = seeded(41); c.fillStyle = '#3566d8'; c.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 2400; k++) { c.fillStyle = rnd() < 0.5 ? 'rgba(20,40,120,0.32)' : 'rgba(150,185,255,0.26)'; c.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 2, 2 + rnd() * 2); }
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.04, 0.13, 0.62)');
    deco(g, (c, X, Z, u, w, h) => {
      c.beginPath(); c.rect(0, 0, w, h); trackPath(c, X, Z, u, 13, false); c.fillStyle = 'rgba(24,36,84,0.85)'; c.fill('evenodd'); // 트랙 밖 구석 = 남색
      trackPath(c, X, Z, u, 7); c.fillStyle = 'rgba(72,176,86,0.96)'; c.fill(); // 가운데 인조 잔디
      c.save(); trackPath(c, X, Z, u, 7); c.clip(); for (let x = -20; x < 20; x += 2) { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(X(x), 0, u, h); } c.restore();
      groundShadows(c, X, Z, u, w, h, 0.3, '10,20,60');
      for (let r = 7; r <= 13; r++) { c.strokeStyle = 'rgba(255,255,255,' + (r === 7 || r === 13 ? 0.85 : 0.5) + ')'; c.lineWidth = (r === 7 || r === 13 ? 0.16 : 0.08) * u; trackPath(c, X, Z, u, r); c.stroke(); } // 레인선(1층 흐림)
      c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(X(-1.1), Z(7), 0.22 * u, 6 * u); // 출발선 + 체크 칸
      for (let k = 0; k < 12; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(30,40,80,0.8)'; c.fillRect(X(-1.7), Z(7 + k * 0.5), 0.3 * u, 0.5 * u); c.fillStyle = k % 2 ? 'rgba(30,40,80,0.8)' : 'rgba(255,255,255,0.9)'; c.fillRect(X(-1.4), Z(7 + k * 0.5), 0.3 * u, 0.5 * u); }
      for (let k = 0; k < 6; k++) { const [x, z] = trackPt(7.5 + k, 0.7 + k * 0.012); c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(X(x), Z(z), 0.14 * u, 0, 6.3); c.fill(); } // 계단식 출발 점
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.14 * u; c.beginPath(); c.arc(X(0), Z(1), 4.2 * u, 0, 6.3); c.stroke(); c.beginPath(); c.moveTo(X(-6), Z(1)); c.lineTo(X(-4.2), Z(1)); c.moveTo(X(4.2), Z(1)); c.lineTo(X(6), Z(1)); c.stroke();
    });
    ground(g, 0x1d2f66);
    // 벽: 북 = 계단 관중석(빈 의자) + 금 테 전광판 스톱워치, 동서 = 패드 벽 + 벽 뒤 높이뛰기 매트·장대 받침, 남 = 낮은 파란 펜스(≤ 1.2)
    const SB = { x: 0, y: 5.3, z: -K.fz - 2.9 }, CX = [-1.15, -0.45, 0.45, 1.15];
    walls((side, cx, cz, len, ry, h) => {
      if (side === 's') { add(NAVY, box, cx, 0.1, cz, ry, len, 0.2, 0.4); for (let x = -20.5; x <= 20.6; x += 2.5) add(WHITE, cyl, x, 0.6, cz, 0, 0.06, 1.1, 0.06); add(BLUE2, box, cx, 0.62, cz, ry, len, 0.8, 0.05); add(WHITE, cyl, cx, 1.15, cz, 0, 0.07, len, 0.07, 0, PI / 2); add(BLUE3, box, cx, 0.42, cz - 0.04, ry, len, 0.08, 0.04); return; }
      if (side === 'n') {
        for (let k = 0; k < 3; k++) { const y = 0.9 + k * 0.85, z = cz + 0.2 - k * 1.0; add(k % 2 ? 0xc9d0de : 0xdfe4ee, box, cx, y / 2, z, 0, len, y, 1.0); add(BLUE, box, cx, y + 0.16, z + 0.15, 0, len, 0.12, 0.5); add(BLUE2, box, cx, y + 0.42, z - 0.22, 0, len, 0.5, 0.1); for (let x = -20; x <= 20.1; x += 1.6) add(WHITE, box, x, y + 0.3, z + 0.05, 0, 0.08, 0.52, 0.66); }
        add(NAVY, box, cx, 2.4, cz - 2.7, 0, len, 4.8, 0.3); add(BLUE, box, cx, 4.85, cz - 2.65, 0, len, 0.12, 0.4);
        [-2.4, 2.4].forEach((x) => add(GREY, cyl, SB.x + x, 3.6, SB.z, 0, 0.12, 3.4, 0.12)); add(NAVY2, box, SB.x, SB.y, SB.z - 0.15, 0, 5.6, 3.0, 0.3);
        add(GOLD, new T.TorusGeometry(1.75, 0.2, 6, 32), SB.x, SB.y, SB.z + 0.05, 0, 1); add(INK, cylBig, SB.x, SB.y, SB.z, 0, 1.62, 0.12, 1.62, PI / 2, 0);
        add(GOLD, cyl, SB.x, SB.y + 2.05, SB.z, 0, 0.22, 0.4, 0.22); add(GOLD2, cyl, SB.x, SB.y + 2.32, SB.z, 0, 0.32, 0.12, 0.32); add(GOLD, cyl, SB.x + 1.45, SB.y + 1.45, SB.z, 0, 0.13, 0.35, 0.13, 0, -PI / 4);
        CX.forEach((x) => add(CELL, box, SB.x + x, SB.y, SB.z + 0.08, 0, 0.52, 0.82, 0.04)); [0.18, -0.18].forEach((y) => add(GREY, knob, SB.x, SB.y + y, SB.z + 0.09, 0, 0.06));
        return; }
      const sx = cx < 0 ? 1 : -1; add(NAVY, box, cx, 0.7, cz, ry, len + 1.0, 1.4, 0.6); add(WHITE, box, cx, 1.45, cz, ry, len + 1.0, 0.1, 0.66); add(BLUE, box, cx, 0.95, cz, ry, len + 1.0, 0.12, 0.64);
      const ox = cx - sx * 1.7;
      [-8.5, 8.5].forEach((z) => { add(BLUE, box, ox, 0.55, z, 0, 2.2, 1.1, 3.6); add(BLUE3, box, ox, 1.13, z, 0, 2.25, 0.06, 3.65); [-2.1, 2.1].forEach((dz) => { add(SILVER, cyl, ox + sx * 0.8, 1.5, z + dz, 0, 0.07, 3.0, 0.07); add(NAVY, cyl, ox + sx * 0.8, 0.05, z + dz, 0, 0.3, 0.1, 0.3); }); add(YEL, cyl, ox + sx * 0.8, 2.3, z, 0, 0.04, 4.2, 0.04, PI / 2, 0); });
    }, 3.0, 1.2);
    { const rnd = seeded(19); // 멀리: 큰 조명탑 4 + 바깥 관중석 띠
      [[-31, -24], [31, -24], [-36, 12], [36, 12]].forEach(([x, z]) => { const ry = toC(x, z); addFar(GREY, cyl, x, 7, z, 0, 0.35, 14, 0.35); addFar(INK, box, x, 14.6, z, ry, 4.4, 2.6, 0.4); for (let i = 0; i < 8; i++) { const [px, pz] = L(x, z, ry, -1.5 + (i % 4), 0.25); addFar({ hex: 0xfff6d8, k: 1.75 }, sph, px, 15.2 - ((i / 4) | 0) * 1.1, pz, 0, 0.34); } });
      for (let k = 0; k < 3; k++) { addFar(k % 2 ? NAVY2 : NAVY, box, 0, 1.5 + k * 1.6, -22 - k * 2, 0, 64, 3 + k * 3.2, 2); [-1, 1].forEach((s) => addFar(k % 2 ? NAVY : NAVY2, box, s * (27 + k * 2), 1.5 + k * 1.6, 0, 0, 2, 3 + k * 3.2, 40)); }
      for (let k = 0; k < 24; k++) addFar(k % 3 ? BLUE2 : WHITE, box, -30 + k * 2.6, 4.9 + rnd() * 0.2, -22.9, 0, 1.6, 0.3, 0.3);
    }
    // 파란 매트 더미(상자 자리)
    S.crates.forEach(([x, z, ry], i) => { add(BLUE, box, x, 0.24, z, ry, 1.75, 0.48, 1.3); add(BLUE3, box, x, 0.24, z, ry, 1.77, 0.06, 1.32); add(i % 2 ? BLUE2 : 0x5b8cff, box, x + 0.06, 0.68, z - 0.04, ry + 0.22, 1.45, 0.4, 1.05); add(WHITE, box, x + 0.06, 0.68, z - 0.04, ry + 0.22, 1.47, 0.05, 1.07);
      { const [px, pz] = L(x, z, ry, 0, 0.66); add(NAVY, box, px, 0.3, pz, ry, 0.7, 0.08, 0.04); } });
    // 출발대(스피커 자리): 바닥판 + 가운데 레일 + 파란 발판 2 + 흰 기둥
    S.speakers.forEach(([x, z, ry]) => { add(GREY, box, x, 0.06, z, ry, 1.7, 0.12, 1.0); add(SILVER, box, x, 0.18, z, ry, 0.22, 0.14, 1.6);
      [[-0.32, -0.25], [0.32, 0.3]].forEach(([lx, lz]) => { const [px, pz] = L(x, z, ry, lx, lz); add(BLUE, box, px, 0.36, pz, ry, 0.5, 0.42, 0.12, -0.6, 0); add(WHITE, box, px, 0.2, pz + 0.0, ry, 0.5, 0.06, 0.3); });
      { const [px, pz] = L(x, z, ry, 0.72, -0.4); add(WHITE, cyl, px, 0.55, pz, 0, 0.06, 1.0, 0.06); add(ORANGE, box, px, 1.0, pz, ry, 0.3, 0.2, 0.04); } });
    // 허들(난간 자리): 흰 다리 + 받침 + 흑백 줄 널
    S.bars.forEach((b) => { const m = barMid(b); [-1.25, 1.25].forEach((o) => { add(WHITE, cyl, m.x + m.dx * o, 0.48, m.z + m.dz * o, 0, 0.06, 0.96, 0.06); add(GREY, box, m.x + m.dx * o, 0.04, m.z + m.dz * o, m.ry + PI / 2, 0.7, 0.08, 0.1); });
      for (let i = -2; i <= 2; i++) add(i % 2 ? INK : WHITE, box, m.x + m.dx * i * 0.56, 0.92, m.z + m.dz * i * 0.56, m.ry, 0.56, 0.2, 0.06); });
    // 작은 콘 3개(화분 자리)
    S.planters.forEach(([x, z], i) => { [[0, 0, ORANGE], [0.35, 0.3, YEL], [-0.3, 0.32, ORANGE]].forEach(([dx, dz, col], k) => { add(col, new T.ConeGeometry(0.26, 0.5, 8), x + dx, 0.29, z + dz - 0.15, 0, 1); add(WHITE, cyl, x + dx, 0.3, z + dz - 0.15, 0, 0.17, 0.06, 0.17); add(col, box, x + dx, 0.025, z + dz - 0.15, k, 0.5, 0.05, 0.5); }); });
    // 조명탑(가로등 자리): 기둥 + 등판(꺼진 등 6)
    S.lamps.forEach(([x, z, ry]) => { add(GREY, cyl, x, 2.3, z, 0, 0.11, 4.6, 0.11); add(NAVY, cyl, x, 0.08, z, 0, 0.4, 0.16, 0.4); const [px, pz] = L(x, z, ry, 0, 0.1); add(INK, box, px, 4.55, pz, ry, 1.5, 1.0, 0.18);
      for (let i = 0; i < 6; i++) { const [qx, qz] = L(x, z, ry, ((i % 3) - 1) * 0.44, 0.21); add(LAMP_OFF, sph, qx, 4.55 + (i < 3 ? 0.22 : -0.22), qz, 0, 0.15); } });
    // 레인 번호 받침(구석 분출구 — 충돌 턱): 흰 받침 + 파란 윗판 + 번호 점(1~4)
    S.vents.forEach(([x, z], i) => { const ry = toC(x, z); add(WHITE, box, x, 0.45, z, ry, 1.1, 0.9, 0.8); add(BLUE, box, x, 0.95, z, ry, 1.2, 0.1, 0.9); add(NAVY, box, x, 0.05, z, ry, 1.3, 0.1, 1.0);
      for (let k = 0; k <= i; k++) { const [px, pz] = L(x, z, ry, (k - i / 2) * 0.24, 0.41); add(BLUE2, knob, px, 0.5, pz, 0, 0.08); } });
    // 투포환 원(안쪽 분출구 — 납작): 흰 테 + 파란 판
    S.vents2.forEach(([x, z]) => { add(WHITE, new T.TorusGeometry(0.9, 0.07, 4, 24), x, 0.03, z, 0, 1, 1, 1, PI / 2, 0); add(BLUE2, cylBig, x, 0.02, z, 0, 0.84, 0.03, 0.84); add(WHITE, box, x, 0.04, z + 0.92, 0, 1.0, 0.04, 0.16); });
    K.mergeLists(g, null);
    // 가운데: 시상대(뒤) + MC 부스(앞: 턴테이블 2·금 시계 장식·파란 띠·마이크)
    const tp = S.tower;
    { add(NAVY, cylBig, tp.x, 0.15, tp.z, 0, 4.1, 0.3, 4.1); add(WHITE, new T.TorusGeometry(4.1, 0.09, 4, 40), tp.x, 0.3, tp.z, 0, 1, 1, 1, PI / 2, 0); add(BLUE, cylBig, tp.x, 0.33, tp.z, 0, 3.6, 0.06, 3.6);
      const pz = tp.z - 1.6; add(WHITE, box, tp.x, 0.45, pz, 0, 4.6, 0.3, 1.6);
      [[0, 1.5, GOLD, 1], [-1.45, 1.05, SILVER, 2], [1.45, 0.72, BRONZE, 3]].forEach(([x, hh, col, n]) => { add(col, box, tp.x + x, 0.6 + hh / 2, pz, 0, 1.38, hh, 1.35); add(WHITE, box, tp.x + x, 0.6 + hh + 0.03, pz, 0, 1.42, 0.06, 1.4); for (let k = 0; k < n; k++) add(WHITE, knob, tp.x + x + (k - (n - 1) / 2) * 0.28, 0.6 + hh * 0.5, pz + 0.69, 0, 0.1); });
      [-2.9, 2.9].forEach((x, k) => { add(SILVER, cyl, tp.x + x, 2.1, pz - 0.3, 0, 0.06, 4.2, 0.06); add(k ? WHITE : BLUE, box, tp.x + x + (k ? -0.45 : 0.45), 3.85, pz - 0.3, 0, 0.9, 0.55, 0.04); });
      const mz = tp.z + 1.35; add(BLUE, box, tp.x, 1.0, mz, 0, 4.2, 1.1, 1.1); add(WHITE, box, tp.x, 0.78, mz + 0.56, 0, 4.22, 0.12, 0.03); add(BLUE2, box, tp.x, 1.3, mz + 0.56, 0, 4.22, 0.14, 0.03); add(INK, box, tp.x, 1.62, mz - 0.05, 0, 4.4, 0.14, 1.3, -0.15, 0);
      [-1.3, 1.3].forEach((x) => { add(0x1a1f2c, cyl, tp.x + x, 1.74, mz - 0.05, 0, 0.5, 0.08, 0.5, -0.15, 0); add(SILVER, cyl, tp.x + x, 1.79, mz - 0.05, 0, 0.17, 0.05, 0.17, -0.15, 0); add(SILVER, box, tp.x + x + 0.42, 1.82, mz - 0.25, 0.5, 0.06, 0.06, 0.7, -0.15, 0); });
      for (let k = 0; k < 5; k++) add(k % 2 ? BLUE3 : WHITE, cyl, tp.x - 0.5 + k * 0.25, 1.77, mz + 0.35, 0, 0.07, 0.12, 0.07, -0.15, 0);
      add(GOLD, new T.TorusGeometry(0.5, 0.1, 6, 20), tp.x, 0.98, mz + 0.62, 0, 1); add(CREAM, cyl, tp.x, 0.98, mz + 0.6, 0, 0.44, 0.06, 0.44, PI / 2, 0); add(GOLD, cyl, tp.x, 1.56, mz + 0.62, 0, 0.09, 0.16, 0.09); add(INK, box, tp.x + 0.12, 1.08, mz + 0.65, 0, 0.04, 0.3, 0.02, 0, -0.7); add(INK, box, tp.x, 0.9, mz + 0.65, 0, 0.04, 0.2, 0.02);
      add(SILVER, cyl, tp.x + 2.6, 0.48, mz + 0.2, 0, 0.3, 0.06, 0.3); add(SILVER, cyl, tp.x + 2.6, 1.3, mz + 0.2, 0, 0.04, 1.7, 0.04); add(INK, sph, tp.x + 2.6, 2.2, mz + 0.3, 0, 0.14, 0.2, 0.14); add(BLUE, cyl, tp.x + 2.6, 2.02, mz + 0.27, 0, 0.1, 0.06, 0.1);
    }
    center(g, rec);
    { // 층별: 1층 전광판 꺼짐·조명탑 반만 → 2층 조명탑 다 + 관중석 깃줄 → 3층 레인선 흐르는 불빛 + 전광판 칸 불빛 → 보스 전광판 깜빡 + 시상대 금 스포트
      const panel = (n) => S.lamps.forEach(([x, z, ry]) => { for (let i = 0; i < n; i++) { const [qx, qz] = L(x, z, ry, ((i % 3) - 1) * 0.44, 0.24); add(LIT, sph, qx, 4.55 + (i < 3 ? 0.22 : -0.22), qz, 0, 0.16); } });
      panel(3); flMesh(flGroup(g, rec, 'half'));
      panel(6); S.lamps.forEach(([x, z, ry]) => { const [qx, qz] = L(x, z, ry, 0, 0.3); add({ hex: 0xdfe8ff, k: 1.3 }, box, qx, 4.55, qz, ry, 1.5, 1.0, 0.02); }); flMesh(flGroup(g, rec, 'all'));
      { const fz = -K.fz - 0.9; add(WHITE, cyl, 0, 3.55, fz, 0, 0.03, K.W, 0.03, 0, PI / 2); for (let x = -19.6; x <= 19.7; x += 0.8) add(((x * 5) | 0) % 2 ? BLUE : WHITE, new T.ConeGeometry(0.2, 0.45, 3), x, 3.3, fz, 0, 1, 1, 0.3, PI, 0); }
      rec.flagM = flMesh(flGroup(g, rec, 'flags'));
      const lg = flGroup(g, rec, 'lanes'), dash = (par) => [8.5, 10.5, 12.5].forEach((r) => { for (let i = 0; i < 40; i++) { if (i % 2 !== par) continue; const s = i / 40, p = trackPt(r, s), q = trackPt(r, s + 0.004); add({ hex: 0xbfe2ff, k: 1.7 }, box, p[0], 0.03, p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0]), 0.9, 0.03, 0.12); } });
      dash(0); rec.lnA = flMesh(lg); dash(1); rec.lnB = flMesh(lg);
      CX.forEach((x) => add(CELL_ON, box, SB.x + x, SB.y, SB.z + 0.11, 0, 0.48, 0.78, 0.03)); [0.18, -0.18].forEach((y) => add(CELL_ON, knob, SB.x, SB.y + y, SB.z + 0.12, 0, 0.07)); flMesh(flGroup(g, rec, 'board'));
      const bg = flGroup(g, rec, 'boss');
      CX.forEach((x) => add({ hex: 0xffd86a, k: 1.95 }, box, SB.x + x, SB.y, SB.z + 0.11, 0, 0.48, 0.78, 0.03)); rec.blinkM = flMesh(bg);
      add(SILVER, cyl, tp.x, 8.6, tp.z - 1.6, 0, 0.1, 3, 0.1); add(NAVY, new T.CylinderGeometry(0.9, 0.55, 1.0, 12), tp.x, 7.0, tp.z - 1.6, 0, 1); add({ hex: 0xffe48a, k: 1.9 }, new T.CylinderGeometry(0.78, 0.78, 0.1, 12), tp.x, 6.48, tp.z - 1.6, 0, 1);
      add({ hex: 0xffd86a, k: 1.6 }, new T.TorusGeometry(4.5, 0.13, 5, 48), 0, 0.05, 1, 0, 1, 1, 1, PI / 2, 0); flMesh(bg);
      rec.flShow = [null, ['half'], ['all', 'flags'], ['all', 'flags', 'lanes', 'board'], ['all', 'boss']];
      rec.flLook = [null, { hemi: 0.96, sun: 0.92, sunCol: 0xdfe6ff }, { hemi: 1.0, sun: 1.0, sunCol: 0xeaf0ff }, { hemi: 1.02, sun: 1.04, sunCol: 0xf2f6ff }, { hemi: 0.92, sun: 0.9, sunCol: 0xfff0c8 }];
      rec.onFloor = (n) => { rec.fln = n; };
    }
    { // 템포 구령 레인선 빛(그림만): 「빠르게!」 빨강 깜빡 · 「천천히~」 파랑 — G.r5.tT % per(game.js tempoK 와 같은 식, 읽기만)
      const u = 12, X = (x) => (x + K.W / 2) * u, Z = (z) => (z + K.D / 2) * u;
      const lt = R.canvasTex(K.W * u, K.D * u, (c) => { c.strokeStyle = '#ffffff'; c.lineWidth = 0.2 * u; for (let r = 7; r <= 13; r++) { trackPath(c, X, Z, u, r); c.stroke(); } });
      const mat = new T.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, opacity: 0.8, color: 0xff4a3a, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const m = new T.Mesh(new T.PlaneGeometry(K.W, K.D), mat); m.rotation.x = -PI / 2; m.position.y = 0.02; m.renderOrder = 2; m.visible = false; g.add(m); rec.laneM = m; rec.laneMat = mat;
    }
    rec.ambient = (dt, t) => {
      const d = ruleOf('rogun_track', 'tempo'); let st = 0;
      if (d && live()) { const ph = TG.G.r5.tT % d.per; st = ph >= d.slowAt ? -1 : ph >= d.fastAt ? 1 : 0; }
      if (rec.laneM) { rec.laneM.visible = st !== 0; if (st > 0) { rec.laneMat.color.setHex(0xff4a3a); rec.laneMat.opacity = ((t || 0) * 5) % 1 < 0.5 ? 0.9 : 0.35; } else if (st < 0) { rec.laneMat.color.setHex(0x4aa8ff); rec.laneMat.opacity = 0.8; } }
      const b = Math.floor((t || 0) * 2);
      if (rec.lnA) { rec.lnA.visible = b % 2 === 0; rec.lnB.visible = b % 2 === 1; }
      if (rec.blinkM) rec.blinkM.visible = ((t || 0) * 2) % 1 < 0.55;
      if (rec.flagM) rec.flagM.position.y = Math.sin((t || 0) * PI * 2) * 0.07;
    };
    finish(rec);
  });

  // ═══ ② ANNACONDA 「네온 하트 무대」 — 밤 네온 골목 무대: 와인·마젠타 체크 무대 바닥·금 마름모·마젠타 런웨이·하트 테, 북 벨벳 커튼 + 금 술 + 조명 트러스, 동서 보라 골목 벽 + 네온 관·전구 줄, 남 벨벳 줄 기둥
  //     선물상자 더미·큰 스피커·벨벳 줄·네온 별 기둥·무대 조명 스탠드·반짝이 분수(구석)·납작 하트 판(안쪽), 가운데 하트 DJ 무대
  AR.mapBuilders.push(function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph, knob } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'annaconda_stage');
    const WINE = 0x6a1640, WINE2 = 0x861d52, MAG = 0xf2459b, MAG2 = 0xc92a7a, VIO = 0x8a3cb0, VIO2 = 0x4a1f66, GOLD = 0xe8b33a, GOLD2 = 0xffd36a, BLACK = 0x2a1a2e, CREAM = 0xfff0f6, NEON_OFF = 0x9a8aa0, BULB_OFF = 0xe0d2c8, PINKL = 0xffa6d2, LENS_OFF = 0x5a4a62;
    const NEON = { hex: 0xff5fb0, k: 1.85 }, NEON_G = { hex: 0xffd66a, k: 1.85 }, BULB = { hex: 0xfff0c8, k: 1.85 };
    const tex = R.canvasTex(512, 512, (c) => { // 와인·자주 체크 무대 판 + 마젠타 줄눈 + 금 마름모 징
      const rnd = seeded(66);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) % 2 ? '#5e1a48' : '#742458'; c.fillRect(i * 128, j * 128, 128, 128); c.fillStyle = 'rgba(255,255,255,0.06)'; c.beginPath(); c.moveTo(i * 128 + 8, j * 128 + 8); c.lineTo(i * 128 + 60, j * 128 + 8); c.lineTo(i * 128 + 8, j * 128 + 60); c.fill(); }
      c.strokeStyle = 'rgba(242,69,155,0.45)'; c.lineWidth = 3; for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * 128, 0); c.lineTo(k * 128, 512); c.stroke(); c.beginPath(); c.moveTo(0, k * 128); c.lineTo(512, k * 128); c.stroke(); }
      c.fillStyle = 'rgba(232,179,58,0.9)'; for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { const x = i * 128, y = j * 128; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 8, y); c.lineTo(x, y + 8); c.lineTo(x - 8, y); c.fill(); }
      c.fillStyle = 'rgba(255,220,240,0.22)'; for (let k = 0; k < 50; k++) c.fillRect(rnd() * 512, rnd() * 512, 3, 3);
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.13, 0.015, 0.08)');
    const HB = (c, X, Z, u, x0, z0, s) => { c.beginPath(); const P = (x, y) => [X(x0 + x * s), Z(z0 - y * s)]; c.moveTo(...P(0, -1)); c.bezierCurveTo(...P(0.6, -0.45), ...P(1.15, -0.05), ...P(1.0, 0.45)); c.bezierCurveTo(...P(0.9, 0.95), ...P(0.25, 1.0), ...P(0, 0.55)); c.bezierCurveTo(...P(-0.25, 1.0), ...P(-0.9, 0.95), ...P(-1.0, 0.45)); c.bezierCurveTo(...P(-1.15, -0.05), ...P(-0.6, -0.45), ...P(0, -1)); c.closePath(); };
    deco(g, (c, X, Z, u, w, h) => {
      groundShadows(c, X, Z, u, w, h, 0.36, '30,5,30');
      const rnd = seeded(8);
      [[-12, -6], [12, -6], [-13, 8], [13, 8], [-6, 10], [7, -10]].forEach(([x, z]) => { const q = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), 3 * u); q.addColorStop(0, 'rgba(255,150,210,0.30)'); q.addColorStop(1, 'rgba(255,150,210,0)'); c.fillStyle = q; c.fillRect(X(x - 3), Z(z - 3), 6 * u, 6 * u); }); // 무대 조명 웅덩이
      c.fillStyle = 'rgba(242,69,155,0.88)'; c.fillRect(X(-2.1), Z(-1.2), 4.2 * u, 15.2 * u); // 마젠타 런웨이(남 → 가운데 무대)
      c.fillStyle = 'rgba(232,179,58,0.95)'; [-2.1, 1.92].forEach((x) => c.fillRect(X(x), Z(-1.2), 0.18 * u, 15.2 * u));
      for (let z = 1; z < 14; z += 2.2) { HB(c, X, Z, u, 0, z, 0.45); c.fillStyle = 'rgba(255,214,106,0.9)'; c.fill(); }
      HB(c, X, Z, u, 0, 1.2, 4.6); c.strokeStyle = 'rgba(255,214,106,0.75)'; c.lineWidth = 0.16 * u; c.setLineDash([0.7 * u, 0.45 * u]); c.stroke(); c.setLineDash([]); // 보스 자리 큰 하트 테
      for (let k = 0; k < 140; k++) { c.fillStyle = k % 3 ? 'rgba(255,214,106,0.55)' : 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(X(-19 + rnd() * 38), Z(-13 + rnd() * 26), (0.04 + rnd() * 0.06) * u, 0, 6.3); c.fill(); } // 반짝이 조각
      S.vents2.forEach(([x, z]) => { c.strokeStyle = 'rgba(255,214,106,0.6)'; c.lineWidth = 0.08 * u; c.beginPath(); c.arc(X(x), Z(z), 1.2 * u, 0, 6.3); c.stroke(); });
    });
    ground(g, 0x3a1030);
    // 벽: 북 = 벨벳 커튼 + 금 장식 + 조명 트러스, 동서 = 보라 골목 벽 + 네온 관(꺼짐) + 전구 줄, 남 = 벨벳 줄 기둥(≤ 1.2)
    const WAVE = (z) => 2.2 + Math.sin(z * 1.2) * 0.3, NE = [];
    walls((side, cx, cz, len, ry, h) => {
      if (side === 's') { for (let x = -20.4; x <= 20.5; x += 2.55) { add(GOLD, cyl, x, 0.5, cz, 0, 0.08, 1.0, 0.08); add(GOLD2, sph, x, 1.05, cz, 0, 0.13); add(GOLD, cyl, x, 0.04, cz, 0, 0.3, 0.08, 0.3); if (x < 20) add(MAG2, cyl, x + 1.275, 0.78, cz, 0, 0.06, 2.45, 0.06, 0, PI / 2); } add(WINE, box, cx, 0.06, cz, ry, len, 0.12, 0.5); return; }
      if (side === 'n') { add(WINE, box, cx, h / 2, cz - 0.25, ry, len + 1.0, h, 0.35);
        for (let x = -20.6; x <= 20.7; x += 0.92) add(((x * 2) | 0) % 2 ? WINE2 : MAG2, cyl, x, h / 2, cz + 0.05, 0, 0.34, h, 0.24);
        add(GOLD, box, cx, h + 0.12, cz + 0.05, ry, len + 1.2, 0.3, 0.6); for (let x = -19.8; x <= 19.9; x += 1.8) { add(MAG, knob, x, h - 0.2, cz + 0.3, 0, 0.92, 0.38, 0.2); add(GOLD2, knob, x, h - 0.65, cz + 0.32, 0, 0.1, 0.18, 0.1); }
        add(0x4a3a52, box, cx, h + 0.75, cz + 0.7, ry, len, 0.12, 0.12); for (let x = -18; x <= 18.1; x += 4.5) { add(BLACK, cyl, x, h + 0.42, cz + 0.8, 0, 0.24, 0.5, 0.24, 0.6, 0); add(LENS_OFF, cyl, x, h + 0.25, cz + 0.95, 0, 0.2, 0.04, 0.2, 0.6, 0); }
        return; }
      const sx = cx < 0 ? 1 : -1, wx = cx + sx * 0.3; add(VIO2, box, cx, 1.75, cz, ry, len + 1.0, 3.5, 0.5); add(MAG2, box, cx, 3.55, cz, ry, len + 1.1, 0.12, 0.6); add(BLACK, box, cx, 0.2, cz, ry, len + 1.0, 0.4, 0.56);
      for (let z = -13.5; z < 13.4; z += 1.0) { const y0 = WAVE(z), y1 = WAVE(z + 1); NE.push([wx, y0, z, y1]); seg(add, NEON_OFF, cyl, [wx, y0, z], [wx, y1, z + 1], 0.06); }
      add(NEON_OFF, cyl, wx, 2.95, 0, 0, 0.05, 27, 0.05, PI / 2, 0);
      for (let z = -13; z <= 13.1; z += 1.45) { add(BULB_OFF, knob, wx, 3.3 - Math.abs(Math.sin(z * 0.7)) * 0.12, z, 0, 0.12, 0.16, 0.12); } add(0x3a2a40, cyl, wx, 3.38, 0, 0, 0.02, 27, 0.02, PI / 2, 0);
    }, 4.2, 1.2);
    { const rnd = seeded(27); // 멀리: 밤 골목 건물(창 불빛) + 지붕 네온 하트·별 간판
      for (let k = 0; k < 14; k++) { const a = PI + (k / 13) * PI, x = Math.cos(a) * 34, z = -2 + Math.sin(a) * 23, hh = 6 + rnd() * 6, w = 6 + rnd() * 3, ry = toC(x, z); addFar(k % 2 ? 0x3a1a4a : 0x4a2058, box, x, hh / 2, z, ry, w, hh, 5);
        for (let j = 0; j < 4; j++) { const [px, pz] = L(x, z, ry, -w / 3 + (j % 2) * (w / 1.5), 2.55); addFar(rnd() < 0.6 ? { hex: 0xffd27a, k: 1.5 } : 0x2a1430, box, px, 2 + ((j / 2) | 0) * 2.6 + rnd(), pz, ry, 1.0, 1.2, 0.1); }
        if (k % 4 === 1) addFar({ hex: 0xff6fb8, k: 1.6 }, heartGeo(1.3, 0.3), x, hh + 1.6, z, ry, 1);
        if (k % 4 === 3) addFar({ hex: 0xffd66a, k: 1.6 }, starGeo(1.4, 0.6, 0.3), x, hh + 1.6, z, ry, 1); }
    }
    // 선물상자 더미(상자 자리)
    S.crates.forEach(([x, z, ry], i) => { const c1 = [MAG, VIO, CREAM][i % 3], c2 = [VIO, CREAM, MAG][i % 3], rb = i % 3 === 2 ? MAG2 : GOLD;
      add(c1, box, x, 0.45, z, ry, 1.45, 0.9, 1.2); add(rb, box, x, 0.45, z, ry, 1.47, 0.92, 0.18); add(rb, box, x, 0.45, z, ry, 0.18, 0.92, 1.22);
      add(c2, box, x + 0.1, 1.17, z - 0.05, ry + 0.4, 0.85, 0.55, 0.75); add(GOLD, box, x + 0.1, 1.17, z - 0.05, ry + 0.4, 0.87, 0.57, 0.12);
      [-1, 1].forEach((s) => { const [px, pz] = L(x + 0.1, z - 0.05, ry + 0.4, s * 0.16, 0); add(GOLD2, knob, px, 1.53, pz, ry + 0.4, 0.2, 0.13, 0.1, 0, s * 0.5); }); });
    // 큰 스피커(스피커 자리): 검정 통 + 금 테 콘 2 + 마젠타 테
    S.speakers.forEach(([x, z, ry]) => { add(BLACK, box, x, 0.95, z, ry, 1.35, 1.9, 1.05); add(MAG2, box, x, 1.93, z, ry, 1.4, 0.08, 1.1); add(GOLD, box, x, 0.04, z, ry, 1.45, 0.08, 1.15);
      [[1.3, 0.42], [0.55, 0.28]].forEach(([y, r]) => { const [px, pz] = L(x, z, ry, 0, 0.53); add(0x1a1020, cyl, px, y, pz, ry, r, 0.06, r, PI / 2, 0); add(GOLD, new T.TorusGeometry(r, 0.05, 4, 18), px, y, pz + 0.0, ry, 1); add(0x4a3a52, cyl, px, y, pz, ry, r * 0.35, 0.09, r * 0.35, PI / 2, 0); }); });
    // 벨벳 줄(난간 자리): 금 기둥 3 + 마젠타 줄
    S.bars.forEach((b) => { const m = barMid(b); for (let i = -1; i <= 1; i++) { const px = m.x + m.dx * 1.2 * i, pz = m.z + m.dz * 1.2 * i; add(GOLD, cyl, px, 0.5, pz, 0, 0.08, 1.0, 0.08); add(GOLD, cyl, px, 0.04, pz, 0, 0.28, 0.08, 0.28); add(GOLD2, sph, px, 1.06, pz, 0, 0.13); }
      [-0.6, 0.6].forEach((o) => add(MAG, cyl, m.x + m.dx * o, 0.74, m.z + m.dz * o, 0, 0.07, 1.25, 0.07, m.dx ? 0 : PI / 2, m.dx ? PI / 2 : 0)); });
    // 네온 별 기둥(화분 자리): 검정 기둥 + 금 받침 + 별(1층 꺼짐 = 연한 색)
    const STAR = starGeo(0.55, 0.24, 0.12);
    S.planters.forEach(([x, z]) => { add(BLACK, cyl, x, 1.1, z, 0, 0.07, 2.2, 0.07); add(GOLD, cyl, x, 0.06, z, 0, 0.36, 0.12, 0.36); add(PINKL, STAR, x, 2.55, z, toC(x, z), 1); add(GOLD, new T.TorusGeometry(0.1, 0.03, 4, 10), x, 2.0, z, 0, 1, 1, 1, PI / 2, 0); });
    // 무대 조명 스탠드(가로등 자리): 세발 + 기둥 + 조명 통(꺼짐)
    S.lamps.forEach(([x, z, ry]) => { for (let k = 0; k < 3; k++) { const a = ry + k * 2.09; add(0x3a2a40, cyl, x + Math.sin(a) * 0.3, 0.35, z + Math.cos(a) * 0.3, a, 0.04, 0.8, 0.04, 0.45, 0); } add(0x3a2a40, cyl, x, 1.8, z, 0, 0.06, 3.0, 0.06);
      const [px, pz] = L(x, z, ry, 0, 0.25); add(BLACK, cyl, px, 3.3, pz, ry, 0.28, 0.6, 0.28, 0.9, 0); add(GOLD, new T.TorusGeometry(0.28, 0.04, 4, 14), px, 3.3, pz, ry, 1, 1, 1, 0.9 - PI / 2, 0); });
    // 반짝이 분수(구석 분출구 — 충돌 턱): 금 테 대야 + 마젠타 물 + 가운데 받침·구슬
    S.vents.forEach(([x, z]) => { add(GOLD, cylBig, x, 0.22, z, 0, 0.92, 0.44, 0.92); add(MAG2, cylBig, x, 0.45, z, 0, 0.8, 0.03, 0.8); add(GOLD2, new T.TorusGeometry(0.88, 0.06, 4, 24), x, 0.46, z, 0, 1, 1, 1, PI / 2, 0); add(GOLD, cyl, x, 0.75, z, 0, 0.1, 0.6, 0.1); add(CREAM, cyl, x, 1.05, z, 0, 0.35, 0.06, 0.35); add(PINKL, sph, x, 1.22, z, 0, 0.14); });
    // 납작 하트 판(안쪽 분출구 — 밟고 지나감)
    const HG = heartGeo(0.72, 0.04), HG2 = heartGeo(0.55, 0.04);
    S.vents2.forEach(([x, z]) => { add(GOLD, HG, x, 0.025, z, 0, 1, 1, 1, -PI / 2, 0); add(MAG2, HG2, x, 0.05, z + 0.03, 0, 1, 1, 1, -PI / 2, 0); });
    K.mergeLists(g, null);
    // 가운데: 하트 DJ 무대(하트 모양 단 + 금 테) + DJ 책상 + 뒤 작은 벨벳 무대막(전구 테) + 양옆 스피커
    const tp = S.tower;
    { add(GOLD, heartGeo(3.95, 0.3), tp.x, 0.15, tp.z - 0.1, 0, 1, 1, 1, -PI / 2, 0); add(MAG2, heartGeo(3.75, 0.5), tp.x, 0.25, tp.z - 0.1, 0, 1, 1, 1, -PI / 2, 0); add(WINE2, heartGeo(3.2, 0.06), tp.x, 0.51, tp.z - 0.1, 0, 1, 1, 1, -PI / 2, 0);
      const dz = tp.z + 1.0; add(BLACK, box, tp.x, 1.0, dz, 0, 3.6, 1.0, 1.1); add(MAG, box, tp.x, 0.95, dz + 0.56, 0, 3.6, 0.5, 0.03); add(GOLD, box, tp.x, 0.62, dz + 0.57, 0, 3.62, 0.08, 0.03); add(GOLD, box, tp.x, 1.24, dz + 0.57, 0, 3.62, 0.08, 0.03); add(VIO2, box, tp.x, 1.55, dz - 0.05, 0, 3.8, 0.12, 1.25, -0.15, 0);
      [-1.0, 1.0].forEach((x) => { add(0x1a1020, cyl, tp.x + x, 1.66, dz - 0.05, 0, 0.45, 0.08, 0.45, -0.15, 0); add(GOLD, cyl, tp.x + x, 1.71, dz - 0.05, 0, 0.15, 0.04, 0.15, -0.15, 0); add(CREAM, box, tp.x + x + 0.38, 1.74, dz - 0.22, 0.5, 0.05, 0.05, 0.62, -0.15, 0); });
      add(MAG, heartGeo(0.22, 0.06), tp.x, 1.0, dz + 0.6, 0, 1);
      const bz = tp.z - 2.0; add(GOLD, box, tp.x, 1.9, bz - 0.2, 0, 5.0, 3.0, 0.2); add(WINE, box, tp.x, 1.9, bz - 0.05, 0, 4.6, 2.7, 0.14); for (let x = -2.1; x <= 2.11; x += 0.6) add(((x * 5 + 20) | 0) % 2 ? WINE2 : MAG2, cyl, tp.x + x, 1.9, bz + 0.05, 0, 0.22, 2.6, 0.16);
      for (let k = 0; k < 18; k++) { const t = k / 17, x = k < 6 ? -2.4 : k < 12 ? -2.4 + (k - 6) * 0.96 : 2.4, y = k < 6 ? 0.6 + k * 0.6 : k < 12 ? 3.45 : 3.45 - (k - 12) * 0.6; if (t >= 0) add(BULB_OFF, knob, tp.x + x, y, bz + 0.0, 0, 0.11); }
      [-2.9, 2.9].forEach((x) => { add(BLACK, box, tp.x + x, 1.25, dz - 0.4, 0, 1.0, 1.5, 0.9); add(GOLD, new T.TorusGeometry(0.3, 0.05, 4, 14), tp.x + x, 1.35, dz + 0.06, 0, 1); add(MAG, box, tp.x + x, 2.03, dz - 0.4, 0, 1.05, 0.06, 0.95); });
    }
    center(g, rec);
    { // 층별: 1층 네온·전구 꺼짐 → 2층 전구·조명 켜짐 → 3층 벽 네온 관이 박자에 흐르듯 깜빡(두 벌 번갈아) + 별 기둥 → 보스 런웨이·하트 테 빛 + 반짝이
      S.lamps.forEach(([x, z, ry]) => { const [px, pz] = L(x, z, ry, 0, 0.25); add(BULB, cyl, px, 3.3, pz, ry, 0.22, 0.02, 0.22, 0.9 - PI / 2, 0); const [qx, qz] = L(x, z, ry, 0, 0.38); add({ hex: 0xffb8e0, k: 1.5 }, cyl, qx, 3.24, qz, ry, 0.2, 0.02, 0.2, 0.9 - PI / 2, 0); });
      for (let x = -18; x <= 18.1; x += 4.5) add(NEON, cyl, x, 4.4, -K.fz + 0.97, 0, 0.19, 0.03, 0.19, 0.6, 0);
      [-1, 1].forEach((s) => { const wx = s * (K.fx - 0.3); for (let z = -13; z <= 13.1; z += 1.45) add(BULB, knob, wx, 3.3 - Math.abs(Math.sin(z * 0.7)) * 0.12, z, 0, 0.13, 0.17, 0.13); });
      { const bz = tp.z - 2.0; for (let k = 0; k < 18; k++) { const x = k < 6 ? -2.4 : k < 12 ? -2.4 + (k - 6) * 0.96 : 2.4, y = k < 6 ? 0.6 + k * 0.6 : k < 12 ? 3.45 : 3.45 - (k - 12) * 0.6; add(BULB, knob, tp.x + x, y, bz + 0.02, 0, 0.12); } }
      flMesh(flGroup(g, rec, 'bulbs'));
      const ng = flGroup(g, rec, 'neon');
      NE.forEach(([wx, y0, z, y1], i) => { if (i % 2 === 0) seg(add, NEON, cyl, [wx, y0, z], [wx, y1, z + 1], 0.075); }); S.planters.forEach(([x, z]) => add(NEON, STAR, x, 2.55, z, toC(x, z), 1.06)); rec.neA = flMesh(ng);
      NE.forEach(([wx, y0, z, y1], i) => { if (i % 2 === 1) seg(add, NEON, cyl, [wx, y0, z], [wx, y1, z + 1], 0.075); }); [-1, 1].forEach((s) => add(NEON_G, cyl, s * (K.fx - 0.3), 2.95, 0, 0, 0.065, 27, 0.065, PI / 2, 0)); S.planters.forEach(([x, z]) => add(NEON_G, STAR, x, 2.55, z, toC(x, z), 1.06)); rec.neB = flMesh(ng);
      [-2.0, 2.0].forEach((x) => add({ hex: 0xffd66a, k: 1.8 }, box, x, 0.03, 6.4, 0, 0.16, 0.03, 15.2)); add(NEON, heartGeo(4.6, 0.04, 0.95), 0, 0.03, 1.2, 0, 1, 1, 1, -PI / 2, 0);
      add(GOLD, cyl, tp.x, 8.4, tp.z + 1.2, 0, 0.1, 3, 0.1); add(BLACK, new T.CylinderGeometry(0.9, 0.55, 1.0, 12), tp.x, 6.8, tp.z + 1.2, 0, 1); add({ hex: 0xffb0dc, k: 1.9 }, new T.CylinderGeometry(0.78, 0.78, 0.1, 12), tp.x, 6.28, tp.z + 1.2, 0, 1); flMesh(flGroup(g, rec, 'boss'));
      rec.flShow = [null, [], ['bulbs'], ['bulbs', 'neon'], ['bulbs', 'neon', 'boss']];
      rec.flLook = [null, { hemi: 0.95, sun: 0.9, sunCol: 0xffd0ea }, { hemi: 1.0, sun: 0.98, sunCol: 0xffd8ee }, { hemi: 1.02, sun: 1.0, sunCol: 0xffe0f0 }, { hemi: 0.92, sun: 0.88, sunCol: 0xffc0e0 }];
      rec.onFloor = (n) => { rec.fln = n; };
    }
    rec.ambient = (dt, t) => { // 반짝이 분수 + 3층 네온 번갈아 + 보스 런웨이 반짝이(꾸밈 난수 fr 만)
      const b = Math.floor((t || 0) * 2); if (rec.neA) { rec.neA.visible = b % 2 === 0; rec.neB.visible = b % 2 === 1; }
      rec.t = (rec.t || 0) + dt; if (rec.t > 0.45) { rec.t = 0; const v = S.vents[(TG.fr() * S.vents.length) | 0]; TG.FX.emit(TG.FX.CELL.sparkle, v[0] + TG.fra(-0.4, 0.4), 1.3 + TG.fra(0, 0.4), v[1] + TG.fra(-0.4, 0.4), { vy: 1.4, life: 0.8, size: 0.3, size1: 0, color: TG.fr() < 0.5 ? [2.6, 1.0, 1.9] : [2.6, 2.2, 1.0] }); }
      if (rec.fln === 4) { rec.gt = (rec.gt || 0) + dt; if (rec.gt > 0.12) { rec.gt = 0; TG.FX.emit(TG.FX.CELL.sparkle, TG.fra(-2, 2), 0.3 + TG.fra(0, 1.5), TG.fra(-1, 13), { vy: 0.6, life: 0.7, size: 0.32, size1: 0, color: TG.fr() < 0.5 ? [2.6, 1.2, 2.0] : [2.6, 2.3, 1.2] }); } }
    };
    finish(rec);
  });

  // ═══ ③ HAENA 「해돋이 전망대」 — 아침 하늘색·흰 구름·금: 크림 돌 바닥 + 큰 해 무늬(햇살 줄) + 하늘색 타일 가장자리, 북 흰 난간 너머 아침 하늘(층마다 해가 떠오름), 동서 흰 벽 + 별지도 판, 남 흰 난간
  //     별지도 상자·작은 망원경·흰 난간·해바라기 화분·행성 모빌 기둥·구름 의자(구석)·해 무늬 판(안쪽), 가운데 톱니 해 조형(DJ 책상). 바닥 햇살 부채꼴 = 규칙 각도(그림만)
  AR.mapBuilders.push(function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph, knob, ico } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'haena_sunrise');
    const CREAM = 0xf3e8cc, CREAM2 = 0xe6d6b0, WHITE = 0xfbfdff, WHITE2 = 0xe8eef6, SKY = 0x8fd0ff, SKY2 = 0x5fb4f0, GOLD = 0xf2c23a, GOLD2 = 0xffd970, ORANGE = 0xff9a3d, NAVY = 0x2c3e7a, LAV = 0xb9a8ff, PINK = 0xffb3c8, GREEN = 0x5fae5a, BROWN = 0x8a5a30, YEL = 0xffd23a;
    const tex = R.canvasTex(512, 512, (c) => { // 크림 돌 판(큰 네모) + 줄눈 + 잔무늬
      const rnd = seeded(23);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.fillStyle = ['#e8d5a8', '#e2cfa0', '#ebd9ae', '#e5d2a4'][j * 2 + i]; c.fillRect(i * 256, j * 256, 256, 256); }
      for (let k = 0; k < 500; k++) { c.fillStyle = rnd() < 0.5 ? 'rgba(200,180,140,0.18)' : 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 0, 6.3); c.fill(); }
      c.fillStyle = 'rgba(190,170,130,0.55)'; [0, 256].forEach((p) => { c.fillRect(p, 0, 4, 512); c.fillRect(0, p, 512, 4); }); c.fillStyle = 'rgba(255,255,255,0.4)'; [4, 260].forEach((p) => { c.fillRect(p, 0, 2, 512); c.fillRect(0, p, 512, 2); });
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.79, 0.65, 0.39)');
    const tp = S.tower;
    deco(g, (c, X, Z, u, w, h) => {
      c.fillStyle = 'rgba(143,208,255,0.85)'; [[0, 0, w, 1.5 * u], [0, h - 1.5 * u, w, 1.5 * u], [0, 0, 1.5 * u, h], [w - 1.5 * u, 0, 1.5 * u, h]].forEach(([a, b2, cw, chh]) => c.fillRect(a, b2, cw, chh)); // 하늘색 타일 띠
      c.fillStyle = 'rgba(255,255,255,0.85)'; for (let x = -19.25; x < 20; x += 1.5) [-13.25, 13.25].forEach((z) => { c.beginPath(); c.moveTo(X(x), Z(z) - 0.35 * u); c.lineTo(X(x) + 0.35 * u, Z(z)); c.lineTo(X(x), Z(z) + 0.35 * u); c.lineTo(X(x) - 0.35 * u, Z(z)); c.fill(); });
      // 큰 해 무늬: 가운데 금 원 + 햇살 줄 16(금·연금 번갈아, 끝으로 갈수록 옅게)
      for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832, r1 = k % 2 ? 11 : 15, wd = k % 2 ? 0.09 : 0.13, q = c.createLinearGradient(X(tp.x), Z(tp.z), X(tp.x + Math.sin(a) * r1), Z(tp.z + Math.cos(a) * r1)); q.addColorStop(0, k % 2 ? 'rgba(255,217,112,0.7)' : 'rgba(242,194,58,0.75)'); q.addColorStop(1, 'rgba(242,194,58,0)'); c.fillStyle = q;
        c.beginPath(); c.moveTo(X(tp.x + Math.sin(a - wd) * 4.2), Z(tp.z + Math.cos(a - wd) * 4.2)); c.lineTo(X(tp.x + Math.sin(a) * r1), Z(tp.z + Math.cos(a) * r1)); c.lineTo(X(tp.x + Math.sin(a + wd) * 4.2), Z(tp.z + Math.cos(a + wd) * 4.2)); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(242,194,58,0.6)'; c.beginPath(); c.arc(X(tp.x), Z(tp.z), 4.6 * u, 0, 6.3); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.14 * u; c.beginPath(); c.arc(X(tp.x), Z(tp.z), 4.6 * u, 0, 6.3); c.stroke();
      groundShadows(c, X, Z, u, w, h, 0.24, '90,90,140');
      const rnd = seeded(31); for (let k = 0; k < 7; k++) { const x = -16 + rnd() * 32, z = -11 + rnd() * 22; if (Math.hypot(x - tp.x, z - tp.z) < 6) continue; c.fillStyle = 'rgba(255,255,255,0.35)'; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(X(x + j * 0.55), Z(z + (j % 2) * 0.2), (0.45 + (j % 2) * 0.15) * u, 0, 6.3); c.fill(); } } // 흰 구름 그림자 무늬
      c.strokeStyle = 'rgba(95,180,240,0.65)'; c.lineWidth = 0.14 * u; c.setLineDash([0.6 * u, 0.4 * u]); c.beginPath(); c.arc(X(0), Z(1), 4.2 * u, 0, 6.3); c.stroke(); c.setLineDash([]);
    });
    ground(g, 0xe4f0f8);
    // 아침 하늘(북쪽 벽 뒤 판) + 해(층마다 떠오름)
    const skyT = R.canvasTex(1024, 384, (c) => { const q = c.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, '#6fbcff'); q.addColorStop(0.62, '#c4e6ff'); q.addColorStop(1, '#f2faff'); c.fillStyle = q; c.fillRect(0, 0, 1024, 384);
      const rnd = seeded(12); c.fillStyle = 'rgba(255,255,255,0.95)'; for (let k = 0; k < 9; k++) { const x = rnd() * 1024, y = 40 + rnd() * 150; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(x + j * 24, y + (j % 2) * 8, 20 + rnd() * 10, 0, 6.3); c.fill(); } }
      c.fillStyle = '#a8d8c8'; c.beginPath(); c.moveTo(0, 320); for (let x = 0; x <= 1024; x += 128) c.quadraticCurveTo(x + 64, 270 + (x % 256 ? 10 : -10), x + 128, 312); c.lineTo(1024, 384); c.lineTo(0, 384); c.fill();
      c.fillStyle = '#8cc8b0'; c.beginPath(); c.moveTo(0, 350); for (let x = 0; x <= 1024; x += 96) c.quadraticCurveTo(x + 48, 318, x + 96, 345); c.lineTo(1024, 384); c.lineTo(0, 384); c.fill(); });
    const sky = skyPlane(g, skyT, K.W + 22, 10, 4.2, -K.fz - 2.6), sun = sunDisc(g, 7, -K.fz - 2.4, 1.9); sun.set(0, 0xffc040, false, false);
    // 벽: 북·남 = 흰 난간(낮게), 동서 = 흰 벽 + 벽 뒤 별지도 판
    const rail = (cx, cz, len, alongX, hh) => { const P = (o) => alongX ? [cx + o, cz] : [cx, cz + o];
      { const [x, z] = P(0); add(WHITE2, box, x, 0.12, z, alongX ? 0 : PI / 2, len, 0.24, 0.5); add(WHITE, box, x, hh, z, alongX ? 0 : PI / 2, len, 0.14, 0.42); add(GOLD, box, x, hh + 0.09, z, alongX ? 0 : PI / 2, len, 0.04, 0.3); }
      for (let o = -len / 2 + 0.4; o <= len / 2 - 0.3; o += 0.8) { const [x, z] = P(o); add(WHITE, new T.CylinderGeometry(0.08, 0.12, hh - 0.24, 6), x, 0.24 + (hh - 0.24) / 2, z, 0, 1); } };
    walls((side, cx, cz, len, ry, h) => {
      if (side === 's') { rail(cx, cz, len, true, 0.95); return; }
      if (side === 'n') { rail(cx, cz, len, true, 1.15); add(WHITE2, box, cx, -0.3, cz - 1.2, 0, len + 6, 0.6, 2.0); return; }
      const sx = cx < 0 ? 1 : -1; add(WHITE, box, cx, 0.6, cz, ry, len + 1.0, 1.2, 0.5); add(SKY, box, cx, 1.24, cz, ry, len + 1.0, 0.08, 0.56); add(GOLD, box, cx, 1.3, cz, ry, len + 1.0, 0.04, 0.4);
      const rnd = seeded(cx < 0 ? 5 : 6), ox = cx - sx * 0.9;
      [-9.5, 0, 9.5].forEach((z) => { add(NAVY, box, ox, 2.0, z, 0, 0.12, 2.2, 3.2); add(GOLD, box, ox, 2.0, z, 0, 0.14, 2.35, 0.08); add(GOLD, box, ox, 3.15, z, 0, 0.14, 0.08, 3.3); add(WHITE2, cyl, ox, 0.45, z - 1.2, 0, 0.06, 0.9, 0.06); add(WHITE2, cyl, ox, 0.45, z + 1.2, 0, 0.06, 0.9, 0.06);
        const pts = []; for (let k = 0; k < 6; k++) { const p = [z - 1.3 + rnd() * 2.6, 1.15 + rnd() * 1.7]; pts.push(p); add(k % 3 ? GOLD2 : WHITE, knob, ox + sx * 0.08, p[1], p[0], 0, 0.07); }
        for (let k = 0; k < 5; k++) seg(add, 0xa8b8e8, cyl, [ox + sx * 0.07, pts[k][1], pts[k][0]], [ox + sx * 0.07, pts[k + 1][1], pts[k + 1][0]], 0.015); });
    }, 1.2, 1.0);
    { const rnd = seeded(44); // 멀리: 떠 있는 흰 구름·둥근 초록 언덕
      for (let k = 0; k < 12; k++) { const a = PI * 0.95 + (k / 11) * PI * 1.1, x = Math.cos(a) * (30 + rnd() * 6), z = -4 + Math.sin(a) * 22, y = 5 + rnd() * 5; for (let j = 0; j < 4; j++) addFar(WHITE, ico, x + j * 1.4 - 2, y + (j % 2) * 0.6, z, j, 1.4 + (j % 2) * 0.5, 1.0 + (j % 2) * 0.4, 1.2); }
      [[-34, 4], [34, 6], [-30, 18], [30, 18]].forEach(([x, z], k) => addFar(k % 2 ? 0x9fd8b8 : 0xa8e0c0, sph, x, -1, z, 0, 10, 4, 8));
    }
    // 별지도 상자(상자 자리): 남색 상자 + 금 테 + 금·흰 별 점 + 살짝 열린 뚜껑
    S.crates.forEach(([x, z, ry], i) => { add(NAVY, box, x, 0.42, z, ry, 1.5, 0.84, 1.1); add(GOLD, box, x, 0.84, z, ry, 1.54, 0.06, 1.14); add(GOLD, box, x, 0.06, z, ry, 1.54, 0.12, 1.14);
      { const [px, pz] = L(x, z, ry, 0, -0.5); add(NAVY, box, px, 1.12, pz, ry, 1.5, 0.08, 0.6, -0.9, 0); }
      const rnd = seeded(50 + i); for (let k = 0; k < 6; k++) { const [px, pz] = L(x, z, ry, -0.6 + rnd() * 1.2, 0.56); add(k % 2 ? WHITE : GOLD2, knob, px, 0.25 + rnd() * 0.5, pz, 0, 0.055); } });
    // 작은 망원경(스피커 자리): 흰 세발 + 흰·금 통(하늘 쪽으로 기울임)
    S.speakers.forEach(([x, z, ry]) => { for (let k = 0; k < 3; k++) { const a = ry + k * 2.09; add(WHITE2, cyl, x + Math.sin(a) * 0.38, 0.55, z + Math.cos(a) * 0.38, a, 0.05, 1.2, 0.05, 0.35, 0); } add(GOLD, sph, x, 1.12, z, 0, 0.15);
      const [px, pz] = L(x, z, ry, 0, 0.15); add(WHITE, cyl, px, 1.4, pz, ry, 0.2, 1.5, 0.2, 1.0, 0); [-0.45, 0.35].forEach((o) => { const [qx, qz] = L(x, z, ry, 0, 0.15 + o * Math.sin(1.0)); add(GOLD, cyl, qx, 1.4 + o * Math.cos(1.0), qz, ry, 0.22, 0.08, 0.22, 1.0, 0); });
      { const [qx, qz] = L(x, z, ry, 0, 0.15 + 0.78 * Math.sin(1.0)); add(SKY2, cyl, qx, 1.4 + 0.78 * Math.cos(1.0), qz, ry, 0.24, 0.06, 0.24, 1.0, 0); } });
    // 흰 난간(난간 자리): 기둥 3 + 금 공 + 위 난간
    S.bars.forEach((b) => { const m = barMid(b); for (let i = -1; i <= 1; i++) { const px = m.x + m.dx * 1.2 * i, pz = m.z + m.dz * 1.2 * i; add(WHITE, box, px, 0.5, pz, 0, 0.28, 1.0, 0.28); add(GOLD, sph, px, 1.1, pz, 0, 0.14); }
      for (let i = -5; i <= 5; i++) if (i % 5) add(WHITE2, new T.CylinderGeometry(0.06, 0.09, 0.7, 6), m.x + m.dx * 0.24 * i, 0.45, m.z + m.dz * 0.24 * i, 0, 1); add(WHITE, box, m.x, 0.92, m.z, m.ry, 2.6, 0.1, 0.24); add(WHITE2, box, m.x, 0.06, m.z, m.ry, 2.7, 0.12, 0.3); });
    // 해바라기 화분(화분 자리): 하늘색 화분 + 줄기·잎(꽃은 층별 — 1층 숙임 · 2층부터 듦)
    S.planters.forEach(([x, z]) => { add(SKY2, new T.CylinderGeometry(0.5, 0.38, 0.6, 10), x, 0.3, z, 0, 1); add(WHITE, new T.TorusGeometry(0.48, 0.06, 4, 16), x, 0.6, z, 0, 1, 1, 1, PI / 2, 0); add(GREEN, cyl, x, 1.0, z, 0, 0.05, 1.0, 0.05); add(GREEN, knob, x + 0.2, 0.95, z, 0, 0.25, 0.06, 0.14, 0, -0.4); add(GREEN, knob, x - 0.2, 0.8, z, 0, 0.25, 0.06, 0.14, 0, 0.4); });
    const flower = (x, z, y, rx) => { const ct = Math.cos(rx), st = Math.sin(rx); add(BROWN, cyl, x, y, z, 0, 0.2, 0.08, 0.2, rx, 0); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, lx = Math.cos(a) * 0.32, lz = Math.sin(a) * 0.32; add(YEL, knob, x + lx, y - lz * st, z + lz * ct, 0, 0.13, 0.05, 0.13, rx, 0); } };
    // 행성 모빌 기둥(가로등 자리): 흰 기둥 + 금 팔 + 매달린 행성(고리 행성 하나)
    S.lamps.forEach(([x, z, ry], i) => { add(WHITE, cyl, x, 1.8, z, 0, 0.08, 3.6, 0.08); add(WHITE2, cyl, x, 0.06, z, 0, 0.36, 0.12, 0.36); add(GOLD, sph, x, 3.66, z, 0, 0.14);
      const [ax, az] = L(x, z, ry, 0, 0.55); add(GOLD, cyl, ax, 3.45, az, ry, 0.03, 1.4, 0.03, PI / 2, 0); add(GOLD, cyl, (x + ax) / 2, 3.45, (z + az) / 2, ry, 0.03, 0.03, 0.03);
      [[-0.55, 2.7, SKY2, 0.2], [0, 2.45, [LAV, PINK, ORANGE][i % 3], 0.24], [0.55, 2.85, GREEN, 0.16]].forEach(([o, y, col, r], k) => { const [px, pz] = L(x, z, ry, o, 0.55 + o * 0.0); add(0xc8ccd8, cyl, px, (3.45 + y) / 2, pz, 0, 0.01, 3.45 - y, 0.01); add(col, sph, px, y, pz, 0, r); if (k === 1) add(GOLD2, new T.TorusGeometry(r * 1.6, 0.03, 4, 18), px, y, pz, ry, 1, 1, 1, 1.2, 0.3); }); });
    // 구름 의자(구석 분출구 — 충돌 턱): 흰 구름 덩이
    S.vents.forEach(([x, z]) => { [[0, 0.45, 0, 0.6], [0.45, 0.35, 0.2, 0.42], [-0.45, 0.35, 0.15, 0.44], [0.1, 0.32, -0.45, 0.4], [0, 0.75, 0.05, 0.42]].forEach(([dx, y, dz, r]) => add(WHITE, sph, x + dx, y, z + dz, 0, r, r * 0.8, r)); add(SKY, cyl, x, 0.03, z, 0, 0.85, 0.06, 0.85); });
    // 해 무늬 판(안쪽 분출구 — 납작): 금 원 + 햇살 8
    const RAY = new T.ConeGeometry(0.16, 0.45, 3);
    S.vents2.forEach(([x, z]) => { add(GOLD, cylBig, x, 0.03, z, 0, 0.5, 0.04, 0.5); add(GOLD2, cyl, x, 0.055, z, 0, 0.32, 0.02, 0.32); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; add(k % 2 ? GOLD2 : GOLD, RAY, x + Math.sin(a) * 0.72, 0.03, z + Math.cos(a) * 0.72, a, 1, 1, 0.15, PI / 2, 0); } });
    K.mergeLists(g, null);
    // 가운데: 흰 돌 단 2층 + DJ 책상(하늘색 띠) + 뒤 톱니 해 조형(금 톱니 원판 + 주황 해 얼굴 판 + 햇살 12)
    const GZ = tp.z - 1.5, GY = 3.9;
    { add(WHITE2, cylBig, tp.x, 0.18, tp.z, 0, 4.0, 0.36, 4.0); add(CREAM, cylBig, tp.x, 0.48, tp.z, 0, 3.4, 0.26, 3.4); add(GOLD, new T.TorusGeometry(4.0, 0.09, 4, 40), tp.x, 0.36, tp.z, 0, 1, 1, 1, PI / 2, 0);
      const dz = tp.z + 1.1; add(WHITE, box, tp.x, 1.05, dz, 0, 3.8, 1.0, 1.1); add(SKY, box, tp.x, 1.0, dz + 0.56, 0, 3.82, 0.36, 0.03); add(GOLD, box, tp.x, 1.24, dz + 0.565, 0, 3.82, 0.05, 0.03); add(SKY2, box, tp.x, 1.62, dz - 0.05, 0, 4.0, 0.12, 1.25, -0.15, 0);
      [-1.05, 1.05].forEach((x) => { add(0x3a4a6a, cyl, tp.x + x, 1.73, dz - 0.05, 0, 0.45, 0.08, 0.45, -0.15, 0); add(GOLD, cyl, tp.x + x, 1.78, dz - 0.05, 0, 0.15, 0.04, 0.15, -0.15, 0); add(WHITE2, box, tp.x + x + 0.38, 1.8, dz - 0.22, 0.5, 0.05, 0.05, 0.62, -0.15, 0); });
      add(GOLD, cyl, tp.x, 1.8, GZ - 0.3, 0, 0.18, 2.8, 0.18); add(WHITE2, box, tp.x, 0.75, GZ - 0.3, 0, 1.4, 0.5, 0.9);
      add(GOLD, K.gearGeo(2.1, 1.65, 14, 0.36), tp.x, GY, GZ, 0, 1); add(ORANGE, cylBig, tp.x, GY, GZ + 0.2, 0, 1.45, 0.12, 1.45, PI / 2, 0); add(GOLD2, cylBig, tp.x, GY, GZ + 0.27, 0, 0.9, 0.04, 0.9, PI / 2, 0);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; add(k % 2 ? GOLD2 : GOLD, new T.ConeGeometry(0.28, 0.9, 4), tp.x + Math.sin(a) * 2.75, GY + Math.cos(a) * 2.75, GZ, 0, 1, 1, 0.4, 0, -a); }
    }
    center(g, rec);
    { // 층별: 1층 새벽(보라빛 하늘·해 안 보임·해바라기 숙임) → 2층 해 반쯤 + 해바라기 듦 → 3층 해 떠오름(금빛) + 해 조형 햇살 빛 → 보스 한낮 금빛 스포트 + 해 무늬 판 빛
      S.planters.forEach(([x, z]) => flower(x + 0.05, z + 0.28, 1.4, PI * 0.82)); flMesh(flGroup(g, rec, 'droop'));
      S.planters.forEach(([x, z]) => flower(x, z + 0.1, 1.68, PI * 0.42)); flMesh(flGroup(g, rec, 'up'));
      for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; add({ hex: 0xffe27a, k: 1.6 }, new T.ConeGeometry(0.3, 0.95, 4), tp.x + Math.sin(a) * 2.75, GY + Math.cos(a) * 2.75, GZ + 0.05, 0, 1, 1, 0.42, 0, -a); }
      add({ hex: 0xffe9a0, k: 1.7 }, cylBig, tp.x, GY, GZ + 0.3, 0, 0.88, 0.02, 0.88, PI / 2, 0);
      S.lamps.forEach(([x, z, ry]) => { const [px, pz] = L(x, z, ry, 0, 0.55); add({ hex: 0xffe9a0, k: 1.7 }, sph, px, 2.45, pz, 0, 0.27); }); flMesh(flGroup(g, rec, 'gold'));
      S.vents2.forEach(([x, z]) => add({ hex: 0xffe27a, k: 1.7 }, cylBig, x, 0.06, z, 0, 0.52, 0.02, 0.52)); add({ hex: 0xffd86a, k: 1.6 }, new T.TorusGeometry(4.5, 0.13, 5, 48), 0, 0.05, 1, 0, 1, 1, 1, PI / 2, 0);
      add(GOLD, cyl, tp.x, 8.6, tp.z + 1.4, 0, 0.1, 3, 0.1); add(WHITE, new T.CylinderGeometry(0.9, 0.55, 1.0, 12), tp.x, 7.0, tp.z + 1.4, 0, 1); add({ hex: 0xfff0a0, k: 1.9 }, new T.CylinderGeometry(0.78, 0.78, 0.1, 12), tp.x, 6.48, tp.z + 1.4, 0, 1); flMesh(flGroup(g, rec, 'noon'));
      rec.flShow = [null, ['droop'], ['up'], ['up', 'gold'], ['up', 'gold', 'noon']];
      rec.flLook = [null, { hemi: 0.96, sun: 0.86, sunCol: 0xd8d0ff }, { hemi: 1.0, sun: 0.98, sunCol: 0xffe4c8 }, { hemi: 1.03, sun: 1.08, sunCol: 0xfff4d0 }, { hemi: 1.0, sun: 1.12, sunCol: 0xfff0b0 }];
      const SKYC = [0xffffff, 0xcfc2f4, 0xffe4d0, 0xffffff, 0xfff8dc], SUN = [[0, 0, 0, 0], [0, 0xffb060, 0, 0], [2.0, 0xffa040, 1, 1], [5.2, 0xffd040, 0, 1], [7.0, 0xfff0a0, 0, 1]];
      rec.onFloor = (n) => { rec.fln = n; sky.material.color.setHex(SKYC[n] || 0xffffff); const s = SUN[n] || SUN[0]; sun.set(s[0], s[1] || 0xffc040, !!s[2], !!s[3]); };
    }
    { // 햇살 부채꼴(규칙 그림): 가운데 (0,0)에서 90° — 각도 = G.r5.tT / per × 2π (game.js G.inSun 과 같은 식, 읽기만)
      const half = (ruleOf('haena_sunrise', 'sun') || {}).half || 0.785;
      const ft = R.canvasTex(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,0.0)'); q.addColorStop(0.08, 'rgba(255,255,255,0.9)'); q.addColorStop(0.75, 'rgba(255,255,255,0.62)'); q.addColorStop(1, 'rgba(255,255,255,0.15)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
      const geo = new T.CircleGeometry(24, 18, -PI / 2 - half, half * 2); geo.rotateX(-PI / 2);
      const mat = new T.MeshBasicMaterial({ map: ft, color: 0xffa21f, transparent: true, opacity: 0.85, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const m = new T.Mesh(geo, mat); m.position.y = 0.025; m.renderOrder = 2; m.visible = false; g.add(m); rec.fan = m;
    }
    rec.ambient = (dt, t) => {
      const d = ruleOf('haena_sunrise', 'sun'), on = !!(d && live()); if (rec.fan) { rec.fan.visible = on; if (on) { const G = TG.G, lk = TG.RES_LV ? TG.RES_LV('haena_sunrise', G.lvLook || 1) : {}; rec.fan.rotation.y = (G.r5.tT / (lk.per || d.per)) * PI * 2; } }
      if (rec.fln >= 3) { rec.t = (rec.t || 0) + dt; if (rec.t > 0.3) { rec.t = 0; TG.FX.emit(TG.FX.CELL.sparkle, tp.x + TG.fra(-2.6, 2.6), GY + TG.fra(-2.4, 2.4), GZ + 0.4, { vy: 0.4, life: 0.7, size: 0.32, size1: 0, color: [2.6, 2.2, 1.0] }); } }
    };
    finish(rec);
  });

  // ═══ ④ DETA 「라임 풀파티」 — 한낮 바닷가 수영장: 하늘색 타일·물결 반짝·라임 테두리·검정 레인 줄, 북 흰 타일 벽 너머 꼬불꼬불 워터 슬라이드 2(라임·분홍) + 깃발 줄, 동서 흰 벽 너머 파라솔·선베드, 남 낮은 수영장 턱
  //     라임 아이스박스·비치볼 더미·수영장 사다리·야자 화분·라임 깃발 기둥·튜브 더미(구석)·분수 노즐 4(안쪽 = AR.vents2, 규칙 「촤악!」 자리), 가운데 튜브 섬 DJ 부스
  AR.mapBuilders.push(function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph, knob, ico } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'deta_pool');
    const LIME = 0xb8f23a, LIME2 = 0x8ad21a, WHITE = 0xf8fbff, WHITE2 = 0xdfe9f0, BLACK = 0x23262c, PINK = 0xff7fb0, YEL = 0xffd84a, ORANGE = 0xff9a3d, TRUNK = 0xb07a48, LEAF = 0x3fb06a, LEAF2 = 0x2f9a5a, CHROME = 0xcfd8e0, SAND = 0xf3e2b8, SKYB = 0x5cc0e6, AQUA = 0x9fe8ff;
    const tex = R.canvasTex(512, 512, (c) => { // 하늘색 작은 타일 + 흰 줄눈 + 물빛 얼룩
      const rnd = seeded(77);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { c.fillStyle = ['#62c8f2', '#58c0ec', '#6ccff6', '#5dc4ef'][(rnd() * 4) | 0]; c.fillRect(i * 32, j * 32, 32, 32); }
      c.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k <= 16; k++) { c.fillRect(k * 32 - 1, 0, 2, 512); c.fillRect(0, k * 32 - 1, 512, 2); }
      for (let k = 0; k < 30; k++) { c.fillStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 40, 8 + rnd() * 14, rnd() * 3, 0, 6.3); c.fill(); }
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.19, 0.62, 0.86)');
    deco(g, (c, X, Z, u, w, h) => {
      c.fillStyle = 'rgba(184,242,58,0.95)'; [[0, 0, w, 1.2 * u], [0, h - 1.2 * u, w, 1.2 * u], [0, 0, 1.2 * u, h], [w - 1.2 * u, 0, 1.2 * u, h]].forEach(([a, b2, cw, chh]) => c.fillRect(a, b2, cw, chh)); // 라임 테두리
      c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 0.14 * u; c.strokeRect(1.3 * u, 1.3 * u, w - 2.6 * u, h - 2.6 * u);
      c.fillStyle = 'rgba(35,38,44,0.55)'; [-8.5, 8.5].forEach((z) => { c.fillRect(X(-16), Z(z) - 0.12 * u, 32 * u, 0.24 * u); [-16, 16].forEach((x) => c.fillRect(X(x) - 0.12 * u, Z(z) - 0.6 * u, 0.24 * u, 1.2 * u)); }); // 검정 레인 줄(T 끝)
      groundShadows(c, X, Z, u, w, h, 0.26, '10,60,110');
      const rnd = seeded(15); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.07 * u; for (let k = 0; k < 46; k++) { const x = -18 + rnd() * 36, z = -12 + rnd() * 24, l = 1 + rnd() * 1.6; c.beginPath(); c.moveTo(X(x), Z(z)); c.bezierCurveTo(X(x + l * 0.3), Z(z - 0.3), X(x + l * 0.6), Z(z + 0.3), X(x + l), Z(z)); c.stroke(); } // 물결 반짝 무늬
      S.vents2.forEach(([x, z]) => { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 0.1 * u; c.setLineDash([0.5 * u, 0.35 * u]); c.beginPath(); c.arc(X(x), Z(z), 3.5 * u, 0, 6.3); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(184,242,58,0.55)'; c.beginPath(); c.arc(X(x), Z(z), 1.25 * u, 0, 6.3); c.fill(); }); // 분수 둘레(촤악 범위 3.5)
      c.strokeStyle = 'rgba(184,242,58,0.85)'; c.lineWidth = 0.16 * u; c.beginPath(); c.arc(X(0), Z(1), 4.2 * u, 0, 6.3); c.stroke();
    });
    ground(g, SKYB);
    // 벽: 북 = 흰 타일 벽 + 꼬불꼬불 슬라이드 2 + 깃발 줄, 동서 = 흰 벽 + 파라솔·선베드, 남 = 수영장 턱(≤ 0.6)
    walls((side, cx, cz, len, ry, h) => {
      if (side === 's') { add(WHITE, box, cx, 0.25, cz, ry, len, 0.5, 0.7); add(LIME, box, cx, 0.52, cz, ry, len, 0.06, 0.74); add(WHITE2, cyl, cx, 0.55, cz - 0.3, 0, 0.12, len, 0.12, 0, PI / 2); return; }
      if (side === 'n') { add(WHITE, box, cx, 0.8, cz, ry, len + 1.0, 1.6, 0.6); add(LIME, box, cx, 1.64, cz, ry, len + 1.1, 0.1, 0.66); for (let x = -20; x <= 20.1; x += 1.0) add(WHITE2, box, x, 0.8, cz + 0.31, 0, 0.03, 1.5, 0.02);
        [[-1, LIME, 1], [1, PINK, 0]].forEach(([s, col, k0]) => { const x0 = s * 17.6; add(WHITE, box, x0, 2.4, -16.2, 0, 1.6, 4.8, 1.6); add(col, box, x0, 4.86, -16.2, 0, 1.9, 0.14, 1.9); for (let y = 0.6; y < 4.8; y += 0.6) add(col, box, x0 - s * 0.82, y, -15.4, 0, 0.06, 0.08, 0.9);
          let p = null; for (let i = 0; i <= 18; i++) { const t = i / 18, q = [x0 - s * (0.6 + 14 * t), 4.7 - 3.8 * t + 0.35 * Math.sin(t * 12), -16.0 + 0.8 * Math.sin(t * 9)]; if (p) seg(add, i % 2 === k0 ? col : WHITE, cyl, p, q, 0.42); if (i % 6 === 3) add(WHITE2, cyl, q[0], q[1] / 2, q[2], 0, 0.08, q[1], 0.08); p = q; }
          add(AQUA, cylBig, x0 - s * 15, 0.5, -16.0, 0, 1.2, 0.12, 0.8); });
        add(WHITE2, cyl, 0, 4.9, -16.0, 0, 0.02, 34, 0.02, 0, PI / 2); for (let x = -16.4; x <= 16.5; x += 0.9) add([LIME, WHITE, BLACK][((x + 17) / 0.9 | 0) % 3], new T.ConeGeometry(0.22, 0.5, 3), x, 4.62 - Math.abs(Math.sin(x * 0.19)) * 0.3, -16.0, 0, 1, 1, 0.3, PI, 0);
        return; }
      const sx = cx < 0 ? 1 : -1; add(WHITE, box, cx, 0.55, cz, ry, len + 1.0, 1.1, 0.6); add(LIME, box, cx, 1.14, cz, ry, len + 1.1, 0.1, 0.66);
      const ox = cx - sx * 1.5;
      [-9.5, 0, 9.5].forEach((z, k) => { add(WHITE, cyl, ox, 1.3, z, 0, 0.06, 2.6, 0.06); add(k % 2 ? PINK : LIME, new T.ConeGeometry(1.5, 0.55, 8), ox + sx * 0.3, 2.7, z, k * 0.4, 1); add(WHITE, new T.ConeGeometry(0.75, 0.3, 8), ox + sx * 0.3, 3.0, z, k * 0.4, 1); add(WHITE2, cyl, ox, 0.05, z, 0, 0.35, 0.1, 0.35); });
      [-4.75, 4.75].forEach((z) => { add(WHITE, box, ox + 0.4 * sx, 0.45, z, 0, 0.9, 0.12, 1.8); add(WHITE, box, ox + 0.4 * sx, 0.75, z - 0.95, 0, 0.9, 0.12, 0.8, 0.9, 0); add(LIME, box, ox + 0.4 * sx, 0.53, z + 0.2, 0, 0.86, 0.04, 1.2); });
    }, 1.6, 0.6);
    { const rnd = seeded(61); // 멀리: 바다 위 모래섬·야자·부표
      [[-32, -18], [30, -20], [-36, 10], [36, 12]].forEach(([x, z]) => { addFar(SAND, sph, x, -0.6, z, 0, 6, 1.2, 4); for (let j = 0; j < 2; j++) { const tx = x + (j - 0.5) * 4, hh = 5 + rnd() * 2; addFar(TRUNK, cyl, tx, hh / 2, z, 0, 0.25, hh, 0.25, 0, (j - 0.5) * 0.2); for (let f = 0; f < 5; f++) { const a = (f / 5) * PI * 2; addFar(f % 2 ? LEAF : LEAF2, sph, tx + Math.cos(a) * 1.4 + (j - 0.5) * 1.0, hh + 0.1, z + Math.sin(a) * 1.4, -a, 1.8, 0.2, 0.55, 0, -0.35); } } });
      for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, x = Math.cos(a) * 28, z = Math.sin(a) * 20; addFar(k % 2 ? ORANGE : WHITE, sph, x, 0.2, z, 0, 0.5); }
    }
    // 라임 아이스박스(상자 자리)
    S.crates.forEach(([x, z, ry], i) => { add(i % 3 === 2 ? 0x5cc0e6 : LIME, box, x, 0.42, z, ry, 1.5, 0.84, 1.0); add(WHITE, box, x, 0.9, z, ry, 1.56, 0.16, 1.06); add(WHITE, box, x, 0.3, z, ry, 1.52, 0.1, 1.02);
      { const [px, pz] = L(x, z, ry, 0, 0); add(WHITE2, new T.TorusGeometry(0.3, 0.05, 4, 12, PI), px, 0.98, pz, ry, 1); } { const [px, pz] = L(x, z, ry, 0.5, 0.51); add(BLACK, box, px, 0.55, pz, ry, 0.3, 0.16, 0.03); } });
    // 비치볼 더미(스피커 자리)
    S.speakers.forEach(([x, z], i) => { [[0.35, 0.48, 0.1, 0.48], [-0.38, 0.46, -0.05, 0.46], [0.0, 0.42, -0.45, 0.42], [0.02, 1.08, -0.1, 0.42]].forEach(([dx, y, dz, r], k) => { const c1 = [PINK, YEL, LIME, ORANGE][(i + k) % 4]; add(c1, sph, x + dx, y, z + dz, 0, r); add(WHITE, new T.TorusGeometry(r * 0.98, r * 0.16, 4, 14), x + dx, y, z + dz, k, 1, 1, 1, 0.3 * k, 0); add(WHITE, sph, x + dx, y + r * 0.95, z + dz, 0, r * 0.18); }); });
    // 수영장 사다리(난간 자리): 은빛 손잡이 2(굽은 관) + 계단 3 + 라임 낮은 턱
    S.bars.forEach((b) => { const m = barMid(b), px = -m.dz, pz = m.dx; add(LIME, box, m.x, 0.12, m.z, m.ry, 3.0, 0.24, 0.5);
      [-0.95, 0.95].forEach((o) => { [-0.32, 0.32].forEach((w2) => { const x = m.x + m.dx * (o + w2), z = m.z + m.dz * (o + w2); add(CHROME, cyl, x, 0.55, z, 0, 0.05, 1.1, 0.05); }); add(CHROME, new T.TorusGeometry(0.32, 0.05, 4, 10, PI), m.x + m.dx * o, 1.1, m.z + m.dz * o, m.ry, 1);
        for (let k = 0; k < 3; k++) add(WHITE2, box, m.x + m.dx * o + px * 0.0, 0.3 + k * 0.3, m.z + m.dz * o + pz * 0.0, m.ry, 0.6, 0.04, 0.16); }); });
    // 야자 화분(화분 자리)
    S.planters.forEach(([x, z], i) => { add(WHITE, new T.CylinderGeometry(0.55, 0.42, 0.6, 10), x, 0.3, z, 0, 1); add(LIME, new T.TorusGeometry(0.52, 0.06, 4, 16), x, 0.45, z, 0, 1, 1, 1, PI / 2, 0); add(SAND, cyl, x, 0.61, z, 0, 0.48, 0.03, 0.48);
      const lean = (i % 2 ? 1 : -1) * 0.12; for (let k = 0; k < 4; k++) add(k % 2 ? TRUNK : 0x9a6a3c, cyl, x + lean * k * 0.5, 0.85 + k * 0.5, z, 0, 0.12 - k * 0.012, 0.52, 0.12 - k * 0.012, 0, -lean);
      const tx = x + lean * 2, ty = 2.8; for (let f = 0; f < 6; f++) { const a = (f / 6) * PI * 2 + i; add(f % 2 ? LEAF : LEAF2, sph, tx + Math.cos(a) * 0.65, ty - 0.1, z + Math.sin(a) * 0.65, -a, 0.85, 0.08, 0.26, 0, -0.45); } add(0x7a5232, knob, tx + 0.1, ty - 0.2, z + 0.1, 0, 0.12); add(0x7a5232, knob, tx - 0.12, ty - 0.22, z, 0, 0.12); });
    // 라임 깃발 기둥(가로등 자리): 흰 기둥 + 라임 공(깃발은 층별 — 1층 축 처짐 · 2층부터 펄럭)
    S.lamps.forEach(([x, z]) => { add(WHITE, cyl, x, 1.8, z, 0, 0.07, 3.6, 0.07); add(WHITE2, cyl, x, 0.06, z, 0, 0.32, 0.12, 0.32); add(LIME, sph, x, 3.66, z, 0, 0.13); });
    // 튜브 더미(구석 분출구 — 충돌 턱)
    S.vents.forEach(([x, z], i) => { add([PINK, LIME][i % 2], new T.TorusGeometry(0.58, 0.24, 6, 16), x, 0.24, z, 0, 1, 1, 1, PI / 2, 0); add([YEL, AQUA][i % 2], new T.TorusGeometry(0.5, 0.22, 6, 16), x + 0.08, 0.68, z - 0.05, 0.3, 1, 1, 1, PI / 2 - 0.15, 0); add(WHITE, new T.TorusGeometry(0.58, 0.245, 6, 4, 0.5), x, 0.24, z, 0, 1, 1, 1, PI / 2, 0); });
    // 분수 노즐 4(안쪽 분출구 = 규칙 「촤악!」 자리 — 납작, 밟고 지나감)
    S.vents2.forEach(([x, z]) => { add(CHROME, cylBig, x, 0.02, z, 0, 0.6, 0.04, 0.6); add(LIME, new T.TorusGeometry(0.62, 0.06, 4, 24), x, 0.04, z, 0, 1, 1, 1, PI / 2, 0); add(WHITE, cyl, x, 0.06, z, 0, 0.18, 0.08, 0.18); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; add(0x4a6a7a, cyl, x + Math.cos(a) * 0.36, 0.045, z + Math.sin(a) * 0.36, 0, 0.05, 0.01, 0.05); } });
    K.mergeLists(g, null);
    // 가운데: 튜브 섬 DJ 부스 — 큰 라임 튜브(흰 줄) + 모래빛 섬 + DJ 책상 + 깃대 + 작은 파라솔
    const tp = S.tower, FX0 = tp.x + 1.9, FZ0 = tp.z - 1.7;
    { add(LIME, new T.TorusGeometry(3.5, 0.6, 8, 32), tp.x, 0.45, tp.z, 0, 1, 1, 1, PI / 2, 0); for (let k = 0; k < 8; k++) add(WHITE, new T.TorusGeometry(3.5, 0.62, 8, 3, 0.32), tp.x, 0.45, tp.z, 0, 1, 1, 1, PI / 2, (k / 8) * PI * 2);
      add(0xfff2d6, cylBig, tp.x, 0.4, tp.z, 0, 3.0, 0.5, 3.0);
      const dz = tp.z + 1.0; add(WHITE, box, tp.x, 1.12, dz, 0, 3.6, 0.95, 1.05); add(LIME, box, tp.x, 1.05, dz + 0.53, 0, 3.62, 0.45, 0.03); add(BLACK, box, tp.x, 1.3, dz + 0.535, 0, 3.62, 0.06, 0.03); add(LIME2, box, tp.x, 1.65, dz - 0.05, 0, 3.8, 0.12, 1.2, -0.15, 0);
      [-1.0, 1.0].forEach((x) => { add(BLACK, cyl, tp.x + x, 1.76, dz - 0.05, 0, 0.45, 0.08, 0.45, -0.15, 0); add(LIME, cyl, tp.x + x, 1.81, dz - 0.05, 0, 0.15, 0.04, 0.15, -0.15, 0); add(WHITE2, box, tp.x + x + 0.38, 1.83, dz - 0.22, 0.5, 0.05, 0.05, 0.62, -0.15, 0); });
      add(WHITE, cyl, FX0, 2.8, FZ0, 0, 0.09, 5.0, 0.09); add(LIME, sph, FX0, 5.35, FZ0, 0, 0.16); add(WHITE2, cyl, FX0, 0.7, FZ0, 0, 0.35, 0.2, 0.35);
      add(WHITE, cyl, tp.x - 2.0, 1.9, tp.z - 1.2, 0, 0.06, 3.0, 0.06); add(PINK, new T.ConeGeometry(1.4, 0.55, 8), tp.x - 2.0, 3.4, tp.z - 1.2, 0, 1); add(WHITE, new T.ConeGeometry(0.7, 0.3, 8), tp.x - 2.0, 3.7, tp.z - 1.2, 0, 1);
      [-2.6, 2.6].forEach((x) => { add(LIME, box, tp.x + x, 1.15, dz - 0.3, 0, 0.9, 1.3, 0.8); add(BLACK, cyl, tp.x + x, 1.2, dz + 0.11, 0, 0.28, 0.05, 0.28, PI / 2, 0); });
    }
    center(g, rec);
    { // 층별: 1층 물 잔잔·깃발 축 처짐 → 2층 깃발 펄럭 + 물결 반짝 빨라짐 → 3층 라임 조명 줄 + 비눗방울 → 보스 가운데 물기둥 빛 + 라임 스포트
      const flag = (x, z, y, up, big) => { if (up) { const w2 = big ? 1.6 : 1.1, hh = big ? 0.95 : 0.65; add(LIME, box, x + w2 / 2 + 0.05, y, z, 0, w2, hh, 0.04); for (let k = 0; k < 3; k++) add(BLACK, box, x + 0.25 + k * w2 / 3.3, y + (k % 2 ? 0.12 : -0.12) * (big ? 1.4 : 1), z + 0.03, 0, w2 / 4, 0.08, 0.02, 0, k % 2 ? 0.7 : -0.7); }
        else { add(LIME2, box, x + 0.16, y - 0.45, z, 0, 0.22, big ? 1.3 : 0.95, 0.04, 0, 0.06); } };
      S.lamps.forEach(([x, z]) => flag(x, z, 3.25, false)); flag(FX0, FZ0, 4.9, false, true); flMesh(flGroup(g, rec, 'droop'));
      S.lamps.forEach(([x, z]) => flag(x, z, 3.25, true)); flag(FX0, FZ0, 4.85, true, true); flMesh(flGroup(g, rec, 'wave'));
      for (let x = -19.5; x <= 19.6; x += 1.3) add(((x * 3) | 0) % 2 ? { hex: 0xd8ff7a, k: 1.8 } : { hex: 0xffffff, k: 1.7 }, knob, x, 2.1 - Math.abs(Math.sin(x * 0.4)) * 0.25, -K.fz + 0.35, 0, 0.13, 0.17, 0.13);
      [-1, 1].forEach((s) => { for (let z = -12.5; z <= 12.6; z += 1.3) add(((z * 3) | 0) % 2 ? { hex: 0xd8ff7a, k: 1.8 } : { hex: 0xffffff, k: 1.7 }, knob, s * (K.fx - 0.35), 1.7 - Math.abs(Math.sin(z * 0.4)) * 0.2, z, 0, 0.13, 0.17, 0.13); }); flMesh(flGroup(g, rec, 'party'));
      add({ hex: 0xbff4ff, k: 1.5 }, new T.CylinderGeometry(0.35, 0.55, 4.2, 10), tp.x + 1.9, 2.5, tp.z + 0.3, 0, 1); add({ hex: 0xeaffff, k: 1.6 }, sph, tp.x + 1.9, 4.7, tp.z + 0.3, 0, 0.75, 0.45, 0.75);
      add({ hex: 0xd8ff7a, k: 1.6 }, new T.TorusGeometry(4.5, 0.13, 5, 48), 0, 0.05, 1, 0, 1, 1, 1, PI / 2, 0); S.vents2.forEach(([x, z]) => add({ hex: 0xd8ff7a, k: 1.7 }, new T.TorusGeometry(0.64, 0.07, 4, 24), x, 0.07, z, 0, 1, 1, 1, PI / 2, 0));
      add(WHITE, cyl, tp.x, 8.6, tp.z + 1.4, 0, 0.1, 3, 0.1); add(LIME2, new T.CylinderGeometry(0.9, 0.55, 1.0, 12), tp.x, 7.0, tp.z + 1.4, 0, 1); add({ hex: 0xe8ffa0, k: 1.9 }, new T.CylinderGeometry(0.78, 0.78, 0.1, 12), tp.x, 6.48, tp.z + 1.4, 0, 1); flMesh(flGroup(g, rec, 'boss'));
      rec.flShow = [null, ['droop'], ['wave'], ['wave', 'party'], ['wave', 'party', 'boss']];
      rec.flLook = [null, { hemi: 1.0, sun: 1.08, sunCol: 0xfffbe8 }, { hemi: 1.0, sun: 1.05, sunCol: 0xf4fff0 }, { hemi: 1.02, sun: 1.08, sunCol: 0xf0ffe0 }, { hemi: 0.95, sun: 0.95, sunCol: 0xe8ffd0 }];
      rec.onFloor = (n) => { rec.fln = n; };
    }
    rec.ambient = (dt) => { // 물결 반짝(2층부터 빨리) + 분수 노즐 물방울 + 3층 비눗방울(꾸밈 난수 fr 만)
      const n = rec.fln || 1; rec.t = (rec.t || 0) + dt; if (rec.t > (n >= 2 ? 0.16 : 0.45)) { rec.t = 0; TG.FX.emit(TG.FX.CELL.sparkle, TG.fra(-18, 18), 0.08, TG.fra(-12, 12), { vy: 0.1, life: 0.5, size: 0.3, size1: 0, color: [2.4, 2.6, 2.6] }); }
      rec.d = (rec.d || 0) + dt; if (rec.d > 0.9) { rec.d = 0; const v = S.vents2[(TG.fr() * 4) | 0]; TG.FX.emit(TG.FX.CELL.drop, v[0] + TG.fra(-0.2, 0.2), 0.3, v[1] + TG.fra(-0.2, 0.2), { vy: 2.2, vx: TG.fra(-0.5, 0.5), life: 0.5, size: 0.22, size1: 0.1, color: [1.4, 2.2, 2.6] }); }
      if (n >= 3) { rec.b = (rec.b || 0) + dt; if (rec.b > 0.22) { rec.b = 0; TG.FX.emit(TG.FX.CELL.bubble, TG.fra(-17, 17), 0.4, TG.fra(-11, 12), { vy: 0.7, vx: TG.fra(-0.3, 0.3), life: 2.2, size: 0.35, size1: 0.45, color: [1.6, 2.4, 2.6], alpha: 0.75 }); } }
    };
    finish(rec);
  });

  // ═══ ⑤ WOAD 「선셋 스케이트장」 — 해 질 녘(코랄·주황·보라): 노을빛 콘크리트·코랄·주황 페인트 줄·볼 테두리·바퀴 자국, 북 큰 하프파이프 램프 + 노을 하늘(층마다 해가 짐), 동서 낮은 턱 + 벽 뒤 펀박스·레일, 남 낮은 연석
  //     나무 펀박스·코랄 붐박스 스피커·그라인드 레일·주황 콘·노을 가로등·작은 쿼터파이프(구석)·코랄 원 표시(안쪽), 가운데 볼 위 DJ 데크(보드 모양 책상 + 잔향 반원 무대막)
  AR.mapBuilders.push(function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph, knob } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'woad_skate');
    const CON = 0xd8b4a0, CON2 = 0xc49c88, CON3 = 0xe6c6b2, CORAL = 0xff6f61, CORAL2 = 0xe8554a, ORANGE = 0xff9a3d, PURP = 0x7a4fb0, PURP2 = 0x5a3a8a, WOOD = 0xc98a52, WOOD2 = 0xa86e3e, METAL = 0xb8bcc8, DARK = 0x3a3040, DENIM = 0x8fb0dc, CREAM = 0xfff0e0, WHITE = 0xfaf4f0, BULB_OFF = 0xd8c8b8;
    const tex = R.canvasTex(512, 512, (c) => { // 노을빛 콘크리트 판 + 줄눈 + 잔돌
      const rnd = seeded(88);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.fillStyle = ['#d9b4a2', '#d4ae9c', '#dcb8a6', '#d6b09e'][j * 2 + i]; c.fillRect(i * 256, j * 256, 256, 256); }
      for (let k = 0; k < 1400; k++) { c.fillStyle = rnd() < 0.5 ? 'rgba(150,110,100,0.22)' : 'rgba(255,235,220,0.3)'; c.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
      c.fillStyle = 'rgba(120,85,80,0.45)'; [0, 256].forEach((p) => { c.fillRect(p, 0, 3, 512); c.fillRect(0, p, 512, 3); });
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.69, 0.46, 0.36)');
    const tp = S.tower;
    deco(g, (c, X, Z, u, w, h) => {
      groundShadows(c, X, Z, u, w, h, 0.3, '80,40,50');
      c.fillStyle = 'rgba(255,111,97,0.8)'; c.fillRect(X(-20), Z(9.6), 40 * u, 0.55 * u); c.fillStyle = 'rgba(255,154,61,0.8)'; c.fillRect(X(-20), Z(10.5), 40 * u, 0.35 * u); // 코랄·주황 줄
      c.fillStyle = 'rgba(122,79,176,0.45)'; c.fillRect(X(-20), Z(11.2), 40 * u, 0.2 * u); [[-12, 3.5], [12, -1.5]].forEach(([x, z], k) => { c.save(); c.translate(X(x), Z(z)); c.rotate(k ? 0.35 : -0.35); c.fillStyle = 'rgba(255,111,97,0.55)'; c.fillRect(-3.5 * u, -0.35 * u, 7 * u, 0.7 * u); c.fillStyle = 'rgba(255,154,61,0.55)'; c.fillRect(-3.5 * u, 0.45 * u, 7 * u, 0.3 * u); c.restore(); });
      c.fillStyle = 'rgba(255,111,97,0.75)'; [[-17.5, -9], [17.5, -9]].forEach(([x, z]) => { c.save(); c.translate(X(x), Z(z)); c.rotate(x < 0 ? 0.5 : -0.5); c.fillRect(-0.3 * u, -4 * u, 0.6 * u, 8 * u); c.restore(); });
      const q = c.createRadialGradient(X(tp.x), Z(tp.z), 1 * u, X(tp.x), Z(tp.z), 5.6 * u); q.addColorStop(0, 'rgba(90,50,60,0.0)'); q.addColorStop(0.7, 'rgba(90,50,60,0.18)'); q.addColorStop(1, 'rgba(90,50,60,0)'); c.fillStyle = q; c.beginPath(); c.arc(X(tp.x), Z(tp.z), 5.6 * u, 0, 6.3); c.fill(); // 볼 둘레 그늘
      c.strokeStyle = 'rgba(184,188,200,0.95)'; c.lineWidth = 0.18 * u; c.beginPath(); c.arc(X(tp.x), Z(tp.z), 4.75 * u, 0, 6.3); c.stroke(); c.strokeStyle = 'rgba(255,111,97,0.7)'; c.lineWidth = 0.1 * u; c.beginPath(); c.arc(X(tp.x), Z(tp.z), 5.1 * u, 0, 6.3); c.stroke();
      const rnd = seeded(9); c.strokeStyle = 'rgba(70,40,50,0.18)'; c.lineWidth = 0.05 * u; for (let k = 0; k < 26; k++) { const x = -17 + rnd() * 34, z = -11 + rnd() * 23, r = 2 + rnd() * 4, a = rnd() * 6.3; c.beginPath(); c.arc(X(x), Z(z), r * u, a, a + 0.8 + rnd()); c.stroke(); } // 바퀴 자국
      c.strokeStyle = 'rgba(255,154,61,0.8)'; c.lineWidth = 0.14 * u; c.setLineDash([0.7 * u, 0.4 * u]); c.beginPath(); c.arc(X(0), Z(1), 4.2 * u, 0, 6.3); c.stroke(); c.setLineDash([]);
      S.vents2.forEach(([x, z]) => { c.strokeStyle = 'rgba(255,111,97,0.5)'; c.lineWidth = 0.07 * u; c.beginPath(); c.arc(X(x), Z(z), 1.25 * u, 0, 6.3); c.stroke(); });
    });
    ground(g, 0xb88a8a);
    // 노을 하늘(램프 뒤 판) + 해(층마다 짐)
    const skyT = R.canvasTex(1024, 512, (c) => { const q = c.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#6a4aa8'); q.addColorStop(0.45, '#d86a8a'); q.addColorStop(0.75, '#ff9a6a'); q.addColorStop(1, '#ffc98a'); c.fillStyle = q; c.fillRect(0, 0, 1024, 512);
      const rnd = seeded(3); c.fillStyle = 'rgba(255,190,170,0.5)'; for (let k = 0; k < 7; k++) { const x = rnd() * 1024, y = 60 + rnd() * 180; c.beginPath(); c.ellipse(x, y, 90 + rnd() * 80, 10 + rnd() * 8, 0, 0, 6.3); c.fill(); }
      c.fillStyle = '#7a4a80'; for (let k = 0; k < 22; k++) { const x = k * 48 + rnd() * 10, hh = 20 + rnd() * 50; c.fillRect(x, 470 - hh, 40, hh + 42); }
      c.fillStyle = '#5a3a6a'; c.fillRect(0, 470, 1024, 42); c.strokeStyle = 'rgba(255,190,140,0.55)'; c.lineWidth = 2; for (let k = 0; k < 12; k++) { const y = 478 + k * 3; c.beginPath(); c.moveTo(rnd() * 1024, y); c.lineTo(rnd() * 1024, y); c.stroke(); } });
    const sky = skyPlane(g, skyT, K.W + 30, 13, 6.2, -K.fz - 7.2), sun = sunDisc(g, -6, -K.fz - 7.0, 2.0); sun.set(9, 0xfff0b0, false, false);
    // 벽: 북 = 큰 하프파이프 램프(곡면 판 7장 + 코핑 + 덱), 동서 = 낮은 턱 + 벽 뒤 펀박스·레일, 남 = 연석(≤ 0.5)
    const RC = { y: 3.0, z: -K.fz - 0.2, r: 3.0 };
    walls((side, cx, cz, len, ry, h) => {
      if (side === 's') { add(CON2, box, cx, 0.2, cz, ry, len, 0.4, 0.6); add(CORAL, box, cx, 0.42, cz, ry, len, 0.05, 0.62); return; }
      if (side === 'n') { add(CON2, box, cx, 0.15, cz + 0.2, ry, len, 0.3, 0.4);
        for (let k = 0; k < 7; k++) { const a = ((k + 0.5) / 7) * PI / 2, y = RC.y - Math.cos(a) * RC.r, z = RC.z - Math.sin(a) * RC.r; add(k % 2 ? CON3 : CON, box, 0, y, z, 0, len + 2, 0.16, RC.r * (PI / 2) / 7 + 0.04, a, 0); }
        add(CORAL, box, 0, 0.12, RC.z - 0.25, 0, len + 2, 0.05, 0.5, 0.17, 0); add(METAL, cyl, 0, RC.y + 0.05, RC.z - RC.r - 0.05, 0, 0.09, len + 2, 0.09, 0, PI / 2);
        add(CON2, box, 0, RC.y / 2, RC.z - RC.r - 1.1, 0, len + 2, RC.y, 2.2); add(CORAL2, box, 0, RC.y + 0.04, RC.z - RC.r - 1.1, 0, len + 2, 0.06, 2.2); [-1, 1].forEach((s) => add(CON2, box, s * (len / 2 + 1.1), RC.y / 2, RC.z - RC.r / 2 - 0.6, 0, 0.4, RC.y, RC.r + 1.4));
        for (let x = -18; x <= 18.1; x += 4) add(METAL, cyl, x, RC.y + 0.55, RC.z - RC.r - 1.9, 0, 0.04, 1.1, 0.04); add(METAL, cyl, 0, RC.y + 1.05, RC.z - RC.r - 1.9, 0, 0.05, len, 0.05, 0, PI / 2);
        return; }
      const sx = cx < 0 ? 1 : -1; add(CON2, box, cx, 0.4, cz, ry, len + 1.0, 0.8, 0.6); add(CORAL, box, cx, 0.82, cz, ry, len + 1.0, 0.06, 0.64); add(METAL, cyl, cx + sx * 0.3, 0.82, cz, 0, 0.05, len, 0.05, PI / 2, 0);
      const ox = cx - sx * 1.8;
      [-9, 8].forEach((z) => { add(WOOD, box, ox, 0.35, z, 0, 1.6, 0.7, 2.4); [-1, 1].forEach((s) => add(WOOD2, box, ox, 0.33, z + s * 1.65, 0, 1.6, 0.06, 1.0, s * 0.62, 0)); add(METAL, box, ox, 0.72, z, 0, 1.62, 0.04, 2.42); });
      add(METAL, cyl, ox, 0.6, -0.5, 0, 0.06, 6, 0.06, PI / 2, 0); [-2.5, 0, 2.5].forEach((dz) => add(CORAL, cyl, ox, 0.3, -0.5 + dz, 0, 0.06, 0.6, 0.06));
    }, 3.0, 0.5);
    { const rnd = seeded(71); // 멀리: 강변 둥근 나무(노을빛)·먼 가로등 불빛
      for (let k = 0; k < 18; k++) { const s = k % 2 ? 1 : -1, x = s * (26 + rnd() * 10), z = -16 + (k >> 1) * 4 + rnd() * 2, hh = 2 + rnd() * 2; addFar(0x6a4060, cyl, x, hh / 2, z, 0, 0.25, hh, 0.25); addFar(k % 3 ? 0xc0607a : 0x9a5a8a, sph, x, hh + 1.1, z, 0, 1.8, 1.5, 1.8); }
      for (let k = 0; k < 8; k++) { const s = k % 2 ? 1 : -1, x = s * 23.5, z = -12 + (k >> 1) * 7; addFar(DARK, cyl, x, 2, z, 0, 0.08, 4, 0.08); addFar({ hex: 0xffc27a, k: 1.6 }, sph, x, 4.1, z, 0, 0.25); }
    }
    // 나무 펀박스(상자 자리): 가운데 판 + 양쪽 경사 + 금속 모서리
    S.crates.forEach(([x, z, ry]) => { add(WOOD, box, x, 0.25, z, ry, 1.5, 0.5, 0.9); add(0xdca070, box, x, 0.51, z, ry, 1.44, 0.03, 0.84); add(CORAL, box, x, 0.53, z, ry, 1.44, 0.02, 0.12); [-0.74, 0.74].forEach((lx) => { const [px, pz] = L(x, z, ry, lx, 0); add(METAL, box, px, 0.5, pz, ry, 0.05, 0.05, 0.92); });
      [-1, 1].forEach((s) => { const [px, pz] = L(x, z, ry, 0, s * 0.68); add(s > 0 ? WOOD2 : 0xb87a48, box, px, 0.25, pz, ry, 1.5, 0.06, 0.58, s * 0.72, 0); const [qx, qz] = L(x, z, ry, 0, s * 0.45); add(METAL, box, qx, 0.5, qz, ry, 1.52, 0.04, 0.05); }); });
    // 코랄 붐박스 스피커(스피커 자리): 몸통 + 콘 2 + 카세트 창 + 손잡이
    const BOOM_TOP = 1.32;
    S.speakers.forEach(([x, z, ry]) => { add(CORAL, box, x, 0.66, z, ry, 1.7, 1.0, 0.75); add(DARK, box, x, 0.12, z, ry, 1.75, 0.24, 0.8); add(CORAL2, box, x, 1.17, z, ry, 1.72, 0.06, 0.77);
      [-0.5, 0.5].forEach((lx) => { const [px, pz] = L(x, z, ry, lx, 0.38); add(DARK, cyl, px, 0.68, pz, ry, 0.32, 0.05, 0.32, PI / 2, 0); add(METAL, new T.TorusGeometry(0.33, 0.04, 4, 16), px, 0.68, pz, ry, 1); add(DENIM, cyl, px, 0.68, pz, ry, 0.1, 0.07, 0.1, PI / 2, 0); });
      { const [px, pz] = L(x, z, ry, 0, 0.385); add(CREAM, box, px, 0.78, pz, ry, 0.34, 0.22, 0.02); }
      [-0.55, 0.55].forEach((lx) => { const [px, pz] = L(x, z, ry, lx, 0); add(DARK, box, px, 1.25, pz, ry, 0.08, 0.16, 0.08); }); add(DARK, box, x, 1.33, z, ry, 1.18, 0.06, 0.1); });
    // 그라인드 레일(난간 자리): 둥근 금속 레일 + 코랄 다리 3 + 발판
    S.bars.forEach((b) => { const m = barMid(b); add(METAL, cyl, m.x, 0.58, m.z, 0, 0.07, 3.1, 0.07, m.dx ? 0 : PI / 2, m.dx ? PI / 2 : 0); for (let i = -1; i <= 1; i++) { const px = m.x + m.dx * 1.2 * i, pz = m.z + m.dz * 1.2 * i; add(CORAL, cyl, px, 0.28, pz, 0, 0.06, 0.56, 0.06); add(DARK, box, px, 0.03, pz, m.ry, 0.36, 0.06, 0.36); } });
    // 주황 콘(화분 자리): 큰 원뿔 + 흰 반사 띠 2 + 검정 받침
    S.planters.forEach(([x, z]) => { add(DARK, box, x, 0.05, z, 0.3, 0.8, 0.1, 0.8); add(ORANGE, new T.ConeGeometry(0.4, 1.1, 10), x, 0.65, z, 0, 1); [0.5, 0.82].forEach((y, k) => add(WHITE, new T.CylinderGeometry(0.3 - k * 0.11, 0.33 - k * 0.11, 0.1, 10), x, y, z, 0, 1)); });
    // 노을 가로등(가로등 자리): 검보라 기둥 + 굽은 팔 + 등(꺼짐)
    S.lamps.forEach(([x, z, ry]) => { add(DARK, cyl, x, 1.9, z, 0, 0.08, 3.8, 0.08); add(DARK, cyl, x, 0.1, z, 0, 0.26, 0.2, 0.26); const [ax, az] = L(x, z, ry, 0, 0.4); add(DARK, new T.TorusGeometry(0.4, 0.05, 4, 10, PI / 2), (x + ax) / 2, 3.8, (z + az) / 2, ry - PI / 2, 1);
      const [hx, hz] = L(x, z, ry, 0, 0.8); add(DARK, new T.ConeGeometry(0.3, 0.3, 8, 1, true), hx, 3.95, hz, 0, 1); add(BULB_OFF, sph, hx, 3.78, hz, 0, 0.17); });
    // 작은 쿼터파이프(구석 분출구 — 충돌 턱): 곡면 판 4 + 코핑 + 옆판(가운데를 봄)
    S.vents.forEach(([x, z]) => { const ry = toC(x, z); for (let k = 0; k < 4; k++) { const a = ((k + 0.5) / 4) * PI / 2, [px, pz] = L(x, z, ry, 0, 0.4 - Math.sin(a) * 0.8); add(k % 2 ? CON3 : CON, box, px, 0.8 - Math.cos(a) * 0.8, pz, ry, 1.5, 0.1, 0.34, a, 0); }
      { const [px, pz] = L(x, z, ry, 0, -0.42); add(METAL, cyl, px, 0.82, pz, ry, 0.05, 1.5, 0.05, 0, PI / 2); add(CON2, box, px, 0.4, pz - 0, ry, 1.5, 0.8, 0.12); } [-0.76, 0.76].forEach((lx) => { const [px, pz] = L(x, z, ry, lx, 0); add(CORAL2, box, px, 0.4, pz, ry, 0.06, 0.8, 0.84); }); });
    // 코랄 원 표시(안쪽 분출구 — 납작)
    S.vents2.forEach(([x, z]) => { add(CORAL, new T.TorusGeometry(0.85, 0.08, 4, 24), x, 0.025, z, 0, 1, 1, 1, PI / 2, 0); add(ORANGE, cylBig, x, 0.015, z, 0, 0.45, 0.02, 0.45); add(PURP, new T.TorusGeometry(0.6, 0.04, 4, 20), x, 0.03, z, 0, 1, 1, 1, PI / 2, 0); });
    K.mergeLists(g, null);
    // 가운데: 볼 위 DJ 데크 — 콘크리트 단 + 금속 코핑 고리 + 보드 모양 책상(바퀴 다리) + 턴테이블 2 + 양옆 스피커 + 뒤 잔향 반원 무대막(코랄·주황·보라)
    { add(CON3, cylBig, tp.x, 0.17, tp.z, 0, 4.0, 0.34, 4.0); add(METAL, new T.TorusGeometry(4.0, 0.11, 6, 40), tp.x, 0.34, tp.z, 0, 1, 1, 1, PI / 2, 0); add(CON2, cylBig, tp.x, 0.35, tp.z, 0, 3.4, 0.04, 3.4);
      const dz = tp.z + 1.0; add(CORAL, box, tp.x, 1.18, dz, 0, 3.4, 0.12, 1.1); [-1.7, 1.7].forEach((x) => add(CORAL, cyl, tp.x + x, 1.18, dz, 0, 0.55, 0.12, 0.55)); add(DENIM, box, tp.x, 1.25, dz, 0, 3.6, 0.02, 0.8);
      [-1.2, 1.2].forEach((x) => { add(METAL, box, tp.x + x, 0.95, dz, 0, 0.3, 0.2, 0.9); [-0.35, 0.35].forEach((o) => add(CREAM, cyl, tp.x + x, 0.62, dz + o, 0, 0.22, 0.18, 0.22, 0, PI / 2)); add(DARK, box, tp.x + x, 0.7, dz, 0, 0.12, 0.6, 0.12); });
      [-0.9, 0.9].forEach((x) => { add(DARK, cyl, tp.x + x, 1.3, dz - 0.05, 0, 0.42, 0.08, 0.42); add(CORAL2, cyl, tp.x + x, 1.35, dz - 0.05, 0, 0.14, 0.04, 0.14); add(METAL, box, tp.x + x + 0.35, 1.37, dz - 0.22, 0.5, 0.05, 0.05, 0.58); });
      [-2.8, 2.8].forEach((x) => { add(DARK, box, tp.x + x, 1.0, dz - 0.4, 0, 1.0, 1.3, 0.9); add(CORAL, box, tp.x + x, 1.7, dz - 0.4, 0, 0.9, 0.12, 0.8); add(METAL, new T.TorusGeometry(0.3, 0.05, 4, 14), tp.x + x, 1.05, dz + 0.06, 0, 1); });
      [[2.9, CORAL], [2.35, ORANGE], [1.8, PURP]].forEach(([r, col]) => add(col, new T.TorusGeometry(r, 0.14, 6, 28, PI), tp.x, 0.4, tp.z - 1.6, 0, 1));
    }
    center(g, rec);
    { // 층별: 1층 해 높음·연주황 → 2층 해 낮아짐·코랄 + 붐박스 박자 들썩(EQ 막대) → 3층 노을 짙어짐(보라) + 가로등 켜짐 → 보스 해가 지평선에 걸침 + 바닥 주황 잔향 링 빛
      S.speakers.forEach(([x, z, ry]) => { for (let k = 0; k < 5; k++) { const hh = 0.18 + ((k * 7) % 5) * 0.07, [px, pz] = L(x, z, ry, -0.5 + k * 0.25, 0); add({ hex: [0xffb07a, 0xff8a6a, 0xffd27a][k % 3], k: 1.7 }, box, px, hh / 2, pz, ry, 0.16, hh, 0.12); } });
      rec.eqM = flMesh(flGroup(g, rec, 'boom')); if (rec.eqM) rec.eqM.position.y = BOOM_TOP + 0.04;
      S.lamps.forEach(([x, z, ry]) => { const [hx, hz] = L(x, z, ry, 0, 0.8); add({ hex: 0xffc27a, k: 1.9 }, sph, hx, 3.78, hz, 0, 0.19); add({ hex: 0xffb070, k: 1.2 }, cylBig, hx, 0.02, hz, 0, 0.9, 0.01, 0.9); });
      for (let x = -19.5; x <= 19.6; x += 1.5) add({ hex: 0xffd8a0, k: 1.8 }, knob, x, RC.y + 0.95 - Math.abs(Math.sin(x * 0.35)) * 0.2, RC.z - RC.r - 1.9, 0, 0.12, 0.16, 0.12); flMesh(flGroup(g, rec, 'lamp'));
      const bg = flGroup(g, rec, 'boss');
      [[3.2, 0xff8a4a], [4.6, 0xffb06a], [6.0, 0xff6f61]].forEach(([r, c]) => add({ hex: c, k: 1.7 }, new T.TorusGeometry(r, 0.1, 4, 48), 0, 0, 0, 0, 1, 1, 1, PI / 2, 0)); rec.ringM = flMesh(bg); if (rec.ringM) rec.ringM.position.set(0, 0.05, 1);
      [[2.9, 0xff8a6a], [2.35, 0xffb06a], [1.8, 0xc890ff]].forEach(([r, c]) => add({ hex: c, k: 1.75 }, new T.TorusGeometry(r, 0.15, 6, 28, PI), tp.x, 0.4, tp.z - 1.55, 0, 1)); flMesh(bg);
      rec.flShow = [null, [], ['boom'], ['boom', 'lamp'], ['boom', 'lamp', 'boss']];
      rec.flLook = [null, { hemi: 1.0, sun: 1.05, sunCol: 0xfff0d8 }, { hemi: 1.0, sun: 1.0, sunCol: 0xffd8c0 }, { hemi: 0.98, sun: 0.95, sunCol: 0xf0c0d8 }, { hemi: 0.92, sun: 0.9, sunCol: 0xffa880 }];
      const SKYC = [0xffffff, 0xffffff, 0xffd8cc, 0xdcbce8, 0xd0a8dc], SUN = [[9, 0xfff0b0], [9.4, 0xfff0b0], [7.4, 0xffc070], [5.4, 0xff9a50], [3.5, 0xff7a40]];
      rec.onFloor = (n) => { rec.fln = n; sky.material.color.setHex(SKYC[n] || 0xffffff); const s = SUN[n] || SUN[0]; sun.set(s[0], s[1], false, n > 0); };
    }
    rec.ambient = (dt, t) => { // 붐박스 EQ 들썩 + 보스 잔향 링 퍼짐(그림만)
      const k = (t || 0) * 2, f = k - Math.floor(k);
      if (rec.eqM) rec.eqM.scale.y = 0.55 + 0.9 * Math.max(0, 1 - f * 2.2) + 0.25 * Math.abs(Math.sin(k * PI * 0.5));
      if (rec.ringM) { const s = 0.85 + f * 0.3; rec.ringM.scale.set(s, 1, s); }
    };
    finish(rec);
  });

  // ── 미니맵 바탕(hud.js 가 합침) ──
  TG.MAPBG_RES = Object.assign(TG.MAPBG_RES || {}, {
    rogun_track(c, X, Z, sx, sz, W, Hh) { // 남색 바탕 + 파란 트랙 + 초록 잔디 + 흰 레인선
      c.fillStyle = '#1d2f66'; c.fillRect(0, 0, W, Hh);
      const tr = (r) => { c.beginPath(); c.moveTo(X(-6), Z(-r)); c.lineTo(X(6), Z(-r)); c.arc(X(6), Z(0), r * sx, -PI / 2, PI / 2); c.lineTo(X(-6), Z(r)); c.arc(X(-6), Z(0), r * sx, PI / 2, PI * 1.5); c.closePath(); };
      tr(13); c.fillStyle = '#3566d8'; c.fill(); tr(7); c.fillStyle = '#48b056'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1; [7, 10, 13].forEach((r) => { tr(r); c.stroke(); });
      c.strokeStyle = '#f2cf5a'; c.lineWidth = 5; c.beginPath(); c.moveTo(X(-20), Z(-14)); c.lineTo(X(20), Z(-14)); c.stroke(); c.strokeStyle = '#3d7bff'; c.lineWidth = 3; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz);
    },
    annaconda_stage(c, X, Z, sx, sz, W, Hh) { // 와인 체크 + 마젠타 런웨이 + 금 하트 무대 + 보라 벽
      c.fillStyle = '#6a2052'; c.fillRect(0, 0, W, Hh);
      c.fillStyle = 'rgba(90,24,68,0.9)'; for (let j = 0; j < 7; j++) for (let i = 0; i < 10; i++) if ((i + j) % 2) c.fillRect(X(-20 + i * 4), Z(-14 + j * 4), 4 * sx, 4 * sz);
      c.fillStyle = '#f2459b'; c.fillRect(X(-2.1), Z(-1.2), 4.2 * sx, 15.2 * sz);
      const s = 3.8, x0 = 0, z0 = -5.3, P = (x, y) => [X(x0 + x * s), Z(z0 - y * s)]; c.beginPath(); c.moveTo(...P(0, -1)); c.bezierCurveTo(...P(0.6, -0.45), ...P(1.15, -0.05), ...P(1.0, 0.45)); c.bezierCurveTo(...P(0.9, 0.95), ...P(0.25, 1.0), ...P(0, 0.55)); c.bezierCurveTo(...P(-0.25, 1.0), ...P(-0.9, 0.95), ...P(-1.0, 0.45)); c.bezierCurveTo(...P(-1.15, -0.05), ...P(-0.6, -0.45), ...P(0, -1)); c.closePath(); c.fillStyle = '#c92a7a'; c.fill(); c.strokeStyle = '#e8b33a'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = '#4a1f66'; c.lineWidth = 6; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz); c.strokeStyle = '#861d52'; c.lineWidth = 6; c.beginPath(); c.moveTo(X(-20), Z(-14)); c.lineTo(X(20), Z(-14)); c.stroke();
    },
    haena_sunrise(c, X, Z, sx, sz, W, Hh) { // 크림 돌 + 금 해 무늬(햇살) + 하늘색 가장자리
      c.fillStyle = '#efe3c4'; c.fillRect(0, 0, W, Hh);
      c.strokeStyle = 'rgba(242,194,58,0.7)'; c.lineWidth = 2; for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832, r = k % 2 ? 10 : 14; c.beginPath(); c.moveTo(X(Math.sin(a) * 4.4), Z(-5.2 + Math.cos(a) * 4.4)); c.lineTo(X(Math.sin(a) * r), Z(-5.2 + Math.cos(a) * r)); c.stroke(); }
      c.fillStyle = '#f2c23a'; c.beginPath(); c.arc(X(0), Z(-5.2), 4.4 * sx, 0, 6.3); c.fill();
      c.strokeStyle = '#8fd0ff'; c.lineWidth = 6; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.strokeRect(X(-19.4), Z(-13.4), 38.8 * sx, 26.8 * sz);
    },
    deta_pool(c, X, Z, sx, sz, W, Hh) { // 하늘색 물 + 라임 테두리 + 검정 레인 줄 + 분수 4
      c.fillStyle = '#7fd3ef'; c.fillRect(0, 0, W, Hh);
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; for (let x = -20; x <= 20; x += 2) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), Hh); c.stroke(); }
      c.fillStyle = '#23262c'; [-8.5, 8.5].forEach((z) => c.fillRect(X(-16), Z(z) - 1, 32 * sx, 2));
      c.fillStyle = '#b8f23a'; TG.AR.vents2.forEach(([x, z]) => { c.beginPath(); c.arc(X(x), Z(z), 1.1 * sx, 0, 6.3); c.fill(); });
      c.strokeStyle = '#b8f23a'; c.lineWidth = 6; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz);
    },
    woad_skate(c, X, Z, sx, sz, W, Hh) { // 노을 콘크리트 + 코랄·주황 줄 + 볼 테 + 북 램프(보라)
      c.fillStyle = '#d6b09e'; c.fillRect(0, 0, W, Hh);
      c.fillStyle = '#ff6f61'; c.fillRect(0, Z(9.6), W, 0.6 * sz); c.fillStyle = '#ff9a3d'; c.fillRect(0, Z(10.5), W, 0.4 * sz);
      c.strokeStyle = '#b8bcc8'; c.lineWidth = 2; c.beginPath(); c.arc(X(0), Z(-5.2), 4.75 * sx, 0, 6.3); c.stroke();
      c.strokeStyle = '#7a4fb0'; c.lineWidth = 7; c.beginPath(); c.moveTo(X(-20), Z(-14)); c.lineTo(X(20), Z(-14)); c.stroke(); c.strokeStyle = '#ff6f61'; c.lineWidth = 4; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz);
    },
  });
})();
