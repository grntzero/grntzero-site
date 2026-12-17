/* 톱니골 던전 — 게임 흐름(1층→쉼터→2층→쉼터→3층→보스)·입력·카메라·생성·큰 소리·레벨업 카드·시험 훅(window.__tg)·봇
   규칙 계산(sim)은 1/60초 고정 걸음 + 시드 난수(TG.sr) + 입력 기록 → 같은 시드·같은 입력이면 같은 결과. 그리기는 걸음 사이를 보간만 함.
   조작(11-12 대표 결정): 소리 파동은 저절로 나가지 않음 — 「소리」 버튼(터치) / 마우스 왼쪽·Space(PC)를 누르고 있는 동안만 나감. 누른 채 끌면 그쪽으로 겨눔.
   소리 크기가 0칸이 되면 다시 일어나기 없이 바로 결과 화면.
   (남은 일: 계산은 아직 실수(float). 정수 고정소수점 전환은 하지 않음) */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const DT = 1 / 60;
  const G = (TG.G = {
    phase: 'loading', tick: 0, time: 0, realT: 0, gauge: 0, combo: 0, comboT: 0, maxCombo: 0, notes: 0, popped: 0, rescued: 0, bossStarted: false,
    floor: 1, fogPop: 0, floorDone: false, level: 1, xp: 0, xpNeed: 10, pendingCards: 0, cardOpen: null, cardN: 0, revived: false,
    paused: false, bot: false, freeze: 0, hash: 0, cards: {}, mod: { size: 0, fast: 0, more: 0, magnet: 0, charge: 1 },
    settings: { bgm: 0.8, sfx: 0.9, lefty: false, shake: true, atk: 'auto', atkSet: false, cam: 'strong' }, // cam: 카메라 따라가기 'off' / 'mid' / 'strong'(기본) // atk: 소리 방울 'auto'(가까운 안개에 저절로, 11-16 대표: 기본값) / 'manual'(직접 누름). atkSet = 사람이 직접 고른 적 있음
    inBig: false, inPick: -1, inCard: -1, afters: [], camZoom: 1, machK: 1, drawT: 0, arT: 0,
  });
  const P = () => TG.PL;
  // 안개가 있는 놀이 단계
  const isPlay = () => G.phase === 'floor' || G.phase === 'shelter' || G.phase === 'bossIntro' || G.phase === 'boss';

  // 층마다 배정된 안개 양(게이지). 다 비우면 다음으로 — 시간으로 넘어가지 않음
  // spd = 그 층 안개 이동 속도 배율(fogs.js 의 기본 속도에 곱함 — 생성 직후 한 번), split = 한 무리가 몇 군데로 나뉘어 나오는지(직접 겨눠야 하므로 여러 쪽에서 오면 어려움)
  const FLOORS = [null,
    { budget: 88, cap: 20, iv: [1.35, 0.9], grp: [3, 5], clump: 0, echo: 0, tick: 0, spd: 1.4, split: 1, cocoonAt: 0.35, title: '1층 · 안개 방울이 와요!', sub: '「소리」 버튼을 꾹! 소리 방울이 나가요' },
    { budget: 120, cap: 28, iv: [1.15, 0.8], grp: [4, 7], clump: 5, echo: 0, tick: 0, spd: 1.65, split: 2, cocoonAt: 0.45, title: '2층 · 안개 뭉치가 굴러와요!', sub: '터지면 둘로 나뉘어요' },
    { budget: 150, cap: 36, iv: [1.0, 0.7], grp: [5, 8], clump: 6, echo: 4, tick: 8, spd: 1.85, split: 3, cocoonAt: 0.45, title: '3층 · 메아리 안개 등장!', sub: '한 번은 통! 튕겨요. 두 번째에 퐁' },
  ];
  const REC_V = 12;                 // 입력 기록 판 번호(12-07 캐릭터 공격 개편: 포이·킬라톤 평타·필살기 새 규칙(로키·해나·애나는 코드만 — 이번 공개 X) + 쎄니 「퍼플팡팡」 끝 「팡!」·범위 10.5·보스 2.5·전용 카드 수치 → 12, v11 이하 재생 안 함. 12-06 밸런스 너프: 세포 확성기 메아리·34 박자·세포런 수치↓ · 베리 꽃길 회복 간격↑ · 모쉬 푸슝 빔 사거리 ×1.3 — 규칙 수치가 바뀌어 v10 이하 기록은 재생 안 함 → 11. 11-30 펫: 기록에 펫 칸 pet('ssel'|'kkoma' — 자석·끌림·콤보 게이지·하트 1칸 이동·「같이!」 음표가 규칙에 들어감) → 10, v9 이하 재생 안 함. 11-30 능력 별·보스 톱니 줍기: 기록에 넣은 별 칸 st · 결과(시간·해시·음표·퐁 수)는 보스 퐁 순간에 찍음 · 퐁 뒤 걸음은 기록·해시에 안 넣음 → 9, v8 이하 재생 안 함. 11-27 던전 개선: 걸음 7종·보스 행동 3종·모쉬 깜깜 안개 뭉치 슬롯 → 8, v7 이하 재생 안 함. 11-18 리믹스 카드 28종·전용 최대 1장 뽑기 → 7. 11-17 3차: 고함 둘레 2.0·보스 0.95·세포체조 층 전체·보스 16·충전 0.85 → 6. 11-16 오후 밸런스 개편 → 4, 11-17 필살기·평타 개편(세포체조 길이·모쉬/허조교 평타·쎄니 구역) → 5: v4 이하는 재생 안 함)
  const XP0 = 10, XP_STEP = 24;      // 레벨업 필요 음표: XP0 + XP_STEP × (레벨 − 1)
  const REROLL_MAX = 2;             // 11-18 대표: 리믹스 카드 「다시 뽑기」 한 판에 2번(모두 같은 조건 — 순위 공정). 기록 cards 에 −1 로 들어가 재현 때 같은 순서로 다시 뽑음
  const REST_HEAL = 2;              // 쉼터 「소리 회복」: 2칸 (전에는 가득)
  const AIM_N = 256;                // 조준 방향 기록 단위(한 바퀴 256칸)
  const AIM_ASSIST = 0.21;          // 약한 조준 도움: 쏘는 방향 좌우 약 12° 안의 대상에만 붙음
  const AIM_ASSIST_ONE = 0.5;       // 11-17 한 발 한 명(모쉬 푸슝 빔·허조교 고함)은 좁은 빛이라 좌우 약 29° 까지 붙음(파형은 부채라 그대로)
  const END_HOLD = 0.9;
  // 자동 모드(11-13): 너무 쉬워지지 않게 저절로 나가는 것만 조금 약하게 — 사거리 AUTO.range 배, 연사 간격 AUTO.cd 배. 받는 피해·직접 누름·큰 소리는 그대로
  const AUTO = { range: 0.75, cd: 1.5, cdBolt: 1.2 };             // 0칸 → 결과 화면까지 (초)
  const REST = [{ id: 'heal', name: '소리 회복', icon: 'heal' }, { id: 'shield', name: '보호 방울', icon: 'shield' }, { id: 'notes', name: '음표 선물', icon: 'notes' }];
  // 비서 쎌(진행자) 대사 [표정, 말] — 그림·글만, 규칙 계산과 무관
  const GRUNT_REST = [null, ['smile', '잘했어! 하나 골라 봐~'], ['ok', '마지막 층이야. 숨 고르고 가자!']];
  // 11-19 톱니골 광장 = 공통 출발지, 첫 공통 던전 「방송 파이프 굴」 = 튜토리얼(누구로 해도 같음). 지금 판은 이 던전 하나 — 광장 지도·다른 던전은 계획(세계관 정본 1·2장)
  // 11-24 던전·난이도(js/dungeons.js): DUNGEON = 지금 판의 던전표 줄, LV = 단계(1~10), LK = 단계 배율. 첫 판(튜토리얼 전)은 「방송 파이프 굴」 1단계 고정(정본 1장 던전 고르기 흐름)
  let DUNGEON = TG.DUNGEONS.pipe, LV = 1, LK = TG.levelK(1);
  function setDungeon(id, lv) { DUNGEON = TG.DN.get(id); LV = Math.max(1, Math.min(TG.LEVEL_MAX, lv | 0 || 1)); LK = TG.levelK(LV); G.floors = FLOORS.map((f, i) => f && scaledFloor(f, i)); RULE = DUNGEON.rule || {}; TG.F.rule = RULE; if (TG.F.setLook) TG.F.setLook(DUNGEON.id); } // 11-24 RULE = 던전 고유 규칙(허조교 줄 안개·벽 퐁 / 모쉬 거울·깜깜·보스 변형) — 기록 dun 으로 재생 때 같은 규칙
  let RULE = {};
  // 층 숫자에 단계 배율: 수(num) → 게이지·동시 수, 빠르기(spd) → 이동, 간격(iv) → 나오는 간격. 글은 던전표 floors 로 바꿈
  function scaledFloor(f, i) { const o = Object.assign({}, f); o.budget = Math.round(f.budget * LK.num); o.cap = Math.round(f.cap * LK.num); o.iv = [f.iv[0] * LK.iv, f.iv[1] * LK.iv]; o.spd = f.spd * LK.spd; const t = DUNGEON.floors && DUNGEON.floors[i]; if (t) { o.title = t.title; o.sub = t.sub; } return o; }
  const FL = (n) => (G.floors || FLOORS)[n];
  const TUT_KEY = 'ez_tut_pipe';
  // 11-24 던전 끝 확대 연출(계획 v8 12쪽): 카메라 + 캐릭터 동작 틀. 일반 약 3초 · 끝까지 모드 1.5초 + 건너뛰기(대표 11-20). 걸음은 길이 비율(0~1)
  //  동작: cheer = 두 팔 번쩍(「야호!」) · jump = 제자리 점프(착지 반짝) · pose = 마무리 포즈(victory 클립, 확성기 번쩍)
  //  다른 캐릭터는 그 던전 날에 CHEER.<id> 한 줄만 더함(없으면 def). 홈 던전이면 쎌이 옆에서 같이(말풍선), 아니면 주인 주민이 손 흔듦
  const CU_DUR = { normal: 3.0, rank: 1.5, pose: 1.25 }; // 11-30 pose = 톱니 줍기 뒤 끝 포즈(1.25 + 0.25 = 1.5초) — 줍기 없는 판(연습·봇·재생·톱니 없는 판)은 지금처럼 normal 3초, 끝까지 모드 1.5초
  const CHEER = {
    def: [[0, 'cheer'], [0.42, 'jump'], [0.78, 'pose']],
    sefo: [[0, 'cheer'], [0.3, 'jump'], [0.57, 'jump'], [0.8, 'pose']], // 세포: 체조 마무리 포즈(두 손 머리 위 → 확성기 번쩍) + 제자리 점프 2번
    gunner: [[0, 'helmet'], [0.22, 'salute'], [0.62, 'jump'], [0.8, 'thumb']], // 11-24 허조교(v8 12쪽): 헬멧 고쳐 쓰고 경례(호루라기 삑 + 북 = music.end) → 제자리 점프 → 엄지 척(호루라기·구령만 — 정본 3장 안전 규칙)
    moshee: [[0, 'star'], [0.08, 'dj'], [0.82, 'pose']], // 11-24 모쉬(v8 12쪽): 큐브 화면 ^_^ → ★_★ 번쩍 → 양팔 들고 좌우 스텝(DJ 포즈, 자체 음원 드롭 자리 = music.end) → 마무리
    sseni: [[0, 'spin'], [0.3, 'starhand'], [0.72, 'vee']], // 11-24 쎄니(v8 12쪽): 한 바퀴 빙글 → 별 손짓(손끝에서 보라 별 톡톡, 반짝 효과음 = music.end) → 브이(밝고 귀엽게)
    berri: [[0, 'shake'], [0.42, 'jump'], [0.68, 'petals']], // 11-24 베리(v8 12쪽): 마라카스 샤카샤카 두 번(music.end) → 깡총 점프 → 꽃잎 날림 + 마무리 포즈
  };
  const tutDone = () => { try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return false; } };
  G.tutDone = tutDone;
  const SSEL = (face, text, dur, delay) => { try { TG.H.gruntSay(text, dur || 2.6, face, delay); } catch (e) { /* 무시 */ } };
  // 11-30 능력 별 → 이번 판 4능력(js/wallet.js W.abilityStars). 쓰는 곳(wave.js 소리 세기·간격 · cards.js 이동 · player.js 보호)은 그대로 G.gear.power 등
  function gearOf(st, lvl) { const s = { power: (st && st.power) | 0, guard: (st && st.guard) | 0, move: (st && st.move) | 0, rate: (st && st.rate) | 0 }, a = TG.W.abilityStars(s); a.lvl = lvl | 0 || 1; a.st = s; return a; }

  // ── 저장된 설정 ──
  try { Object.assign(G.settings, JSON.parse(localStorage.getItem('tg_slice_set') || '{}')); } catch (e) { /* 없음 */ }
  if (!G.settings.atkSet) G.settings.atk = 'auto'; // 11-16 대표: 소리 방울 기본 = 자동. 전에 다른 설정만 바꿔 저장된 'manual' 도 직접 고른 게 아니면 자동으로
  { const qa = new URLSearchParams(location.search).get('atk'); if (qa === 'auto' || qa === 'manual') G.settings.atk = qa; } // 시험: ?atk=auto / ?atk=manual
  if (G.settings.atk !== 'auto') G.settings.atk = 'manual';
  if (!['off', 'mid', 'strong'].includes(G.settings.cam)) G.settings.cam = 'strong';
  const isAuto = () => G.settings.atk === 'auto';
  function saveSet() { try { localStorage.setItem('tg_slice_set', JSON.stringify(G.settings)); } catch (e) { /* 무시 */ } }
  // ── 진동(햅틱) — js/haptics.js. 규칙 계산(걸음·난수)에는 아무 영향 없음. 설정 「진동」(소리·화면 흔들림과 따로) ──
  const HZ = window.GZHaptics ? window.GZHaptics.init({ key: 'tg_haptics', maxSeg: 150, maxTotal: 420, minGap: 50 }) : null;
  const VIB = { // [울림, 쉼, 울림 …] ms, 우선순위
    hit: [[14], 1], hit2: [[20], 2], hit3: [[28], 2], kill: [[30], 2], killBig: [[45], 3], rescue: [[25], 2], shield: [[18], 2],
    hurt: [[40, 60, 40], 4], big: [[70, 40, 50], 4], bossLand: [[110, 60, 70, 60, 120], 5], bossPhase: [[80, 50, 80], 4],
    bossLast: [[60], 5], bossPop: [[150, 70, 90, 60, 50], 6], covered: [[60, 80, 90], 5],
  };
  let hzHitT = -1e9;
  function vib(name) {
    if (!HZ) return;
    try {
      if (name === 'hit' || name === 'hit2') { const t = performance.now(); if (t - hzHitT < 110) return; hzHitT = t; } // 연발 명중은 0.11초에 한 번만
      const v = VIB[name]; if (v) HZ.play(name, v[0], v[1]);
    } catch (e) { /* 무시 */ }
  }
  G.vib = vib; G.VIB = VIB;

  // ── 시작 ──
  window.addEventListener('load', boot);
  let last = 0, acc = 0;
  function boot() {
    TG.H.init();
    TG.R.init(document.getElementById('c'));
    TG.onResize = () => TG.H.resize();
    TG.H.resize();
    TG.FX.initText(document.getElementById('fxText'));
    let k1 = 0, k2 = 0;
    const prog = () => TG.H.loadProg((k1 * 0.75 + k2 * 0.25) * 0.78);
    Promise.all([TG.M.load((k) => { k1 = k; prog(); }), TG.A.preload().then(() => { k2 = 1; prog(); })])
      .then(async () => {
        const sc = TG.R.scene;
        const rest = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 80); });
        const steps = [() => TG.AR.build(sc), () => TG.FX.init(sc), () => TG.PL.init(sc), () => TG.F.init(sc), () => { TG.WV.init(sc); TG.C.init(sc); TG.FL.init(sc); TG.AS.init(sc); if (TG.RES) TG.RES.init(sc); },
          () => { TG.PL.mixer.update(0.01); TG.H.makeFace(); applyPickUI(); }, warmup];
        for (let i = 0; i < steps.length; i++) { steps[i](); TG.H.loadProg(0.78 + 0.22 * (i + 1) / steps.length); await rest(); }
        applySettings();
        bindInput();
        TG.H.show(TG.H.loading, false);
        if (TG.Q.bench) { startPlay(true); G.bot = true; G.bench = true; TG.Q.god = true; }
        else if (TG.Q.auto) { G.bot = true; startPlay(true); }
        else toTitle();
        if (TG.Q.jump) setTimeout(() => api.jump(TG.Q.jump), 300);
        last = performance.now();
        requestAnimationFrame(frame);
      })
      .catch((e) => { console.error(e); document.querySelector('#loading .ltxt').textContent = '불러오기 실패: ' + e.message; });
  }

  // 예열: 숨겨 둔 효과·보스·안개 재질까지 전부 한 번 그려 셰이더를 미리 만듦 (첫 판 끊김 방지). 로딩 화면 뒤라 보이지 않음. 실패해도 게임은 그대로 시작
  function warmup() {
    const R = TG.R, F = TG.F, FX = TG.FX, shown = [], inst = [];
    try {
      R.scene.traverse((o) => { if (!o.visible) { o.visible = true; shown.push(o); } if (o.isInstancedMesh && o.count === 0) { o.count = 1; inst.push(o); } });
      for (const k in FX.CELL) FX.emit(FX.CELL[k], 0, 1, 0, { life: 1, size: 0.1 });
      FX.ring(0, 0, { r0: 1, r1: 2, dur: 1 }); FX.ring(0, 0, { wall: true, r0: 1, r1: 2, dur: 1 });
      FX.update(0.05, null);
      R.camera.position.set(0, 30, 34); R.camera.lookAt(0, 0, 0); R.camera.updateMatrixWorld(true);
      R.followShadow(0, 0);
      const mapId0 = TG.AR.mapId; TG.AR.mapId = null; // 11-24 던전 맵 6개(그룹·인스턴스)도 한 번에 그려 셰이더·텍스처 미리 올림
      R.render(0);
      TG.AR.mapId = mapId0;
      if (F.bossObj && F.bossObj.mats) { const m0 = F.bossObj.mesh.material; for (const k of ['cloud', 'tree']) { F.bossObj.mesh.material = F.bossObj.mats[k]; R.render(0); } F.bossObj.mesh.material = m0; } // 11-24 귀여운 보스 재질 2벌도 미리 컴파일(첫 보스 등장 끊김 방지)
      if (F.setLook && TG.LOOKS) { for (const id of TG.LOOKS.ids()) F.setLook(id); F.setLook('pipe'); } // 11-24 던전별 모양 지오메트리 전부 미리 만들어 둠(첫 입장 끊김 방지)
    } catch (e) { /* 예열 실패는 무시 */ }
    shown.forEach((o) => { o.visible = false; }); inst.forEach((o) => { o.count = 0; });
    try { FX.clear(); } catch (e) { /* 무시 */ }
  }

  function applySettings() {
    const s = G.settings;
    TG.A.setVol(s.bgm, s.sfx);
    document.body.classList.toggle('lefty', !!s.lefty);
    document.body.classList.toggle('atkAuto', isAuto());
    document.querySelectorAll('[data-cam]').forEach((b) => { const on = b.dataset.cam === s.cam; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('[data-atk]').forEach((b) => { const on = b.dataset.atk === s.atk; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    applyBtnLabels();
    document.getElementById('optShake').classList.toggle('on', s.shake !== false);
    document.getElementById('optLefty').classList.toggle('on', !!s.lefty);
    document.getElementById('optVibe').classList.toggle('on', !HZ || HZ.on);
    document.getElementById('optBgm').value = Math.round(s.bgm * 100);
    document.getElementById('optSfx').value = Math.round(s.sfx * 100);
  }

  // 버튼 글 = 고른 주인공의 기술 이름(11-16 대표): 「소리」 → 소리 방울·삑!·픽셀 빛줄·베리 방울 (+자동이면 작은 「자동」 꼬리표), 「큰 소리」 → 세포체조!·좌우로 밀착!·픽셀 빔!·꽃 피었다!
  function applyBtnLabels() {
    const h = TG.hero || TG.HEROES.sefo;
    const l = document.querySelector('#btnSnd .lbl'); if (l) { l.textContent = h.shotName || '소리'; if (isAuto()) { const t = document.createElement('span'); t.className = 'autoTag'; t.textContent = '자동'; l.appendChild(t); } }
    const b = document.querySelector('#btnBig .lbl'); if (b) b.textContent = h.bigSay || '큰 소리';
  }
  // 걸음 수로 예약 (setTimeout 대신 — 그림 속도와 무관하게 같은 순서)
  G.after = function (ticks, fn) { G.afters.push({ t: Math.max(1, ticks | 0), fn }); };
  function runAfters() {
    const a = G.afters;
    for (let i = 0; i < a.length; i++) { if (--a[i].t <= 0) { const fn = a[i].fn; a.splice(i, 1); i--; fn(); } }
  }

  function resetRun(keepFx) {
    if (TG.U && G.uq) TG.U.clear(); // 11-25 유니크 ★(js/unique.js): 지난 판 연출·보너스·모자 정리
    G.tick = 0; G.time = 0; G.realT = 0; G.gauge = 0; G.combo = 0; G.comboT = 0; G.maxCombo = 0; G.notes = 0; G.popped = 0; G.rescued = 0; G.bossStarted = false;
    G.floor = 1; G.fogPop = 0; G.floorDone = false; G.cocoonDone = false; G.level = 1; G.xp = 0; G.xpNeed = XP0; G.pendingCards = 0; G.cardOpen = null; G.cardN = 0; G.revived = false;
    G.rerollLeft = REROLL_MAX; G.rerollN = 0; G.inReroll = false; G.reviveT = 0; if (TG.H.reviveCount) TG.H.reviveCount(null); if (G.skillOpen) closeSkills(); // 11-18 다시 뽑기·다시 일어나기 카운트·내 리믹스 카드 창
    G.rankMode = !!(TG.Q && TG.Q.rank) || !!(G.netRun && G.netRun.mode === 'rank') || !!(G.replay && G.replay.rank); // 재생은 기록의 rank 칸(끝까지 모드는 확대 연출 1.5초 등 걸음 수가 달라 같은 모드로 돌려야 같은 결과) // 11-27 카드 2단계: 서버 끝까지 모드 판(js/net.js TG.netRun)도 순위 모드 // 11-18 순위(끝까지) 모드 깃발(?rank=1, 끝까지 모드 만들 때 여기서 켬) — 「다시 일어나기」 카드 안 나옴
    G.spawnT = 1.0; G.clumpT = 4; G.echoT = 3; G.tickT = 5; G.autoCd = 0.3; G.stillT = 0; G.faceDir = 0; G.fireOn = false; G.fireDir = 0; G.shots = 0; G.aimShots = 0; G.lined = 0; G.hintT = 0; G.hurts = 0; G.guards = 0; G.testIn = null; G.endT = 0; G.clear = false; G.cheered = false; G.freeze = 0; G.hash = 0; G.hsCd = 0;
    G.gaugeLock = 0; G.hintStage = 0; G.moved = 0; G.afters.length = 0; G.inBig = false; G.inPick = -1; G.inCard = -1; G.botW = 0; G.botStuck = 0; G.botSideT = 0; G.botSideS = 1; G.botLx = 0; G.botLz = 0; G.botCocT = 0; G.machSlow = false; G.camFocusK = 0.45;
    G.autoTicks = 0; G.playTicks = 0; G.autoShots = 0; G.autoOn = false;
    G.snap = null; G.paid = null; G.loot = null; G.lootInfo = null; if (TG.LOOT) TG.LOOT.clear(); if (TG.H.lootShow) TG.H.lootShow(false); // 11-30 보스 퐁 순간 결과·지급·톱니 줍기
    G.petMoveT = 0; G.petJoins = 0; // 11-30 펫(js/pet.js) 시계 — G.pet 은 startPlay 의 PET.begin 이 정함
    G.lastPopT = 0; G.arrowU = null; G.arrowSaid = false; G.danceN = 0; G.dancePops = 0; G.flyN = 0; G.beamN = 0; G.paintN = 0; G.slowN = G.shrinkN = G.tileN = G.seedN = G.seedPops = G.nudgeN = G.decoN = G.cuStars = G.cuPetals = G.cuSpin = 0; G.decoWordT = null; G.slowSeq = 0; G.mirrorSeq = 0; G.bubSeq = 0; G.res = resInit(); G.r5 = res5Init(); G.mirrorN = G.mirrorChains = G.darkN = G.darkPops = G.lineN = 0; G.friendWord = null; // 11-27 거울 재생: mirrorSeq(거울 안개 차례)가 판마다 0부터 — 안 비우면 한 페이지에서 2판째부터 거울 자리가 밀려 기록 재생이 어긋남(fresh 재생과 다름) G.danceMusicAt = G.danceVoiceAt = G.danceBoomAt = null; G.hurtBy = {}; // 11-16: 남은 안개 화살표·큰 소리 셈
    G.denyT = -9; G.shelterT = 0; G.shelterPick = -1; G.covT = 0; G.biT = 0; G.biStage = 0; G.lid = null; G.countAt = null; G.lastCount = -1;
    TG.F.reset(); TG.WV.reset(); if (!keepFx) TG.FX.clear(); TG.PL.reset(); TG.PL.setRest(false); TG.C.reset(); TG.FL.reset(); TG.AS.reset();
    TG.H.hideCards(); TG.H.hideShelter(); TG.H.gruntHide(); TG.H.hintSet(null); if (TG.H.resSay) TG.H.resSay(null); if (TG.RES) TG.RES.hide(); // 11-28 주민 초상·3D 끔
    TG.PL.stillLv = 0; TG.PL.idleT = 0; G.result = null;
    G.hemiT = 1.35; G.camZoom = 1; G.cu = null; G.clearInfo = null; if (!G.floors) G.floors = FLOORS.map((f, i) => f && scaledFloor(f, i));
    cam.lx = cam.lz = cam.vlx = cam.vlz = cam.gx = cam.gz = cam.hold = cam.cT = cam.m = cam.mT = 0;
  }

  // 11-30 광장 새 설계 연결(js/plaza.js TG.PZ2): 켜졌나 · 부르기(오류 나면 PZ2.fail → 지금 광장으로 되돌림, 게임은 계속)
  G.pz2Hooks = 1; G.setHeroNow = (h, a, n) => setHeroNow(h, a, n); G.startIntro = () => startIntro();
  const pzOn = () => { try { return !!(TG.PZ2 && TG.PZ2.active && TG.PZ2.active()); } catch (e) { return false; } };
  function pzCall(name, a) { const Z = TG.PZ2; if (!Z || !Z[name] || !TG.PLAZA2) return undefined; try { return Z[name](a); } catch (e) { if (Z.fail) Z.fail(e); return undefined; } }
  function toTitle() {
    resetRun();
    G.phase = 'title'; G.replay = null; if (TG.H.hideDunCard) TG.H.hideDunCard(); // 12-08 입장 카드 도중 돌아오면 끔
    G.titleSnap = 0.6; // 11-16: 타이틀 들어간 뒤 0.6초는 카메라·주인공 맞춤이 바로 따라감(늦게 따라오며 머리가 칸·말풍선에 잠깐 가리지 않게)
    TG.PL.x = 0; TG.PL.z = 3.5; TG.PL.px = 0; TG.PL.pz = 3.5; TG.PL.yaw = TG.PL.tyaw = 0;
    TG.H.show(TG.H.title, true); TG.H.show(TG.H.hud, false); TG.H.show(TG.H.result, false); TG.H.show(TG.H.pause, false);
    TG.A.bgm('bgm_win', 0.6, true);
    G.paused = false;
    applyTheme(null);
    TG.H.hubRefresh(true, !!G.backFromRun); G.backFromRun = false; // 11-25 대표: 처음 온 사람도 바로 던전 고르기(연습 안 해도 던전·지갑·카드 줄 보임)
    pzCall('enter'); // 11-30 광장 새 설계(js/plaza.js): 8명 돌아다니기·누르면 확대·자기소개. 없거나 실패하면 지금 광장 그대로
    TG.H.sselTitleStart();
  }

  function showHud() {
    TG.H.show(TG.H.title, false); TG.H.show(TG.H.hud, true); TG.H.show(TG.H.result, false);
    TG.H.show(TG.H.stick, TG.isTouch); TG.H.show(TG.H.keyHint, !TG.isTouch);
  }
  // 시작 연출: 맨홀 덜컹 → SEFO 튀어나와 착지 → 출발!
  function startIntro() {
    if (G.heroWait) return; // 주인공 모델을 받는 중이면 잠깐(버튼도 잠김)
    pickFromHub();
    resetRun();
    showHud();
    G.phase = 'intro'; G.introT = 0; G.replay = null;
    TG.PL.root.visible = false; TG.PL.ring.visible = false;
    TG.A.stopBgm(0.4);
    const mh = TG.AR.manholeMeshes[0];
    G.lid = { mesh: mh, t: 0, y0: mh.position.y };
    G.cardHold = 0; if (TG.H.dunPre) TG.H.dunPre(DUNGEON.id);
    G.dunBanner = false; // 11-19 광장에서 첫 던전으로 출발 — 이름 띠는 updateIntro 0.25초에
  }
  // 광장에서 고른 던전·단계(js/dungeons.js DN.sel)로. 튜토리얼 전엔 「방송 파이프 굴」 1단계 고정
  function pickFromHub() { setDungeon(TG.DN.sel.dun, TG.DN.sel.lv); applyTheme(DUNGEON, LV); if (DUNGEON.res && TG.RES && DUNGEON.owner !== TG.heroId) TG.RES.preload(DUNGEON.owner); } // 11-28 주민 던전 주인 3D 미리 받기(그림만) // 11-25 대표: 튜토리얼 전에도 고른 던전으로(첫 판 안내는 G.tutRun 으로 그대로)
  // 던전 테마(그림만): 하늘·빛·광장 고리 색. null = 기본(방송 파이프 굴 = 광장)
  const THEME0 = { bg: 0x9fd7f2, sky: 0xdcefff, ground: 0xd9a878, pulse: 0xff7a52 };
  // 11-24 단계 분위기(js/dungeons.js TG.LEVEL_LOOK): 던전 색 위에 단계 색을 mix 만큼 섞음 — 하늘·반구광·햇빛·멀리 안개·바닥 색조·안개/보스 색. 광장(null)은 늘 1단계(낮). 그림만
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  const mixC = (hex, tint, k) => tmpA.set(hex).lerp(tmpB.set(tint), k);
  function applyTheme(d, lv) {
    const t = Object.assign({}, THEME0, (d && d.theme) || {}), R = TG.R; if (!R || !R.scene) return;
    const L = (d && TG.LEVEL_LOOK && TG.LEVEL_LOOK[lv || 1]) || TG.LEVEL_LOOK[1], k = L.mix;
    try {
      const bg = mixC(t.bg, L.bg, k).clone();
      R.scene.background.copy(bg); R.renderer.setClearColor(bg);
      R.hemi.color.copy(mixC(t.sky, L.sky, k * 0.8)).multiplyScalar(0.84); R.hemi.groundColor.copy(mixC(t.ground, L.ground, k * 0.8)).multiplyScalar(0.8);
      R.sun.color.set(L.sun); R.sun.intensity = 2.3 * L.sunK; G.sunBase = R.sun.intensity; G.sunCol = L.sun;
      if (R.scene.fog) { R.scene.fog.color.copy(bg); R.scene.fog.near = 36 - 20 * L.fog; R.scene.fog.far = L.fog < 0.01 ? 500 : 220 - 220 * L.fog; }
      if (TG.AR.setMap) TG.AR.setMap(d ? d.id : 'pipe'); // 11-24 던전별 맵(바닥·벽·소품·배경) 바꿔 끼움 — 광장(null)은 박동탑 광장
      if (TG.AR.setFloorLook) TG.AR.setFloorLook(d ? (TG.AR.floorN || 0) : 0); // 11-27 층별 맵 모습(그림만): 광장이면 끔, 던전이면 지금 층 것 다시(맵 바꾼 뒤·재생 때)
      if (TG.AR.floorMat) TG.AR.floorMat.color.copy(mixC(0xffffff, L.floor, k));
      if (TG.AR.pulse) TG.AR.pulse.material.color.set(t.pulse).multiplyScalar(1.3);
      if (TG.F.setLevelLook) TG.F.setLevelLook(d ? L : null);
      if (!d && TG.F.setLook) TG.F.setLook('pipe'); // 광장으로 돌아오면 모양도 기존 안개로
    } catch (e) { /* 무시 */ }
    G.themeId = d ? d.id : null; G.lvLook = d ? L.n : 1; G.lvHemiK = d ? L.hemiK : 1;
  }
  // 놀이 시작: 여기서부터 규칙 계산이 기록·재생 대상 (처음 상태를 늘 똑같이 맞춤)
  function startPlay(skipIntro) {
    { const rp0 = G.replay; if (rp0) { const rh = rp0.hero || 'sefo', ra = rp0.assist || 'none'; if (rh !== TG.heroId || ra !== TG.assistId) setHeroNow(rh, ra, true); } } // 기록에 적힌 주인공·보조로 (옛 기록 v2 = SEFO·없음)
    { const rp0 = G.replay; if (rp0) { setDungeon(rp0.dun || 'pipe', rp0.lv || 1); applyTheme(DUNGEON, LV); } else if (TG.netRun) { TG.DN.select(TG.netRun.dun, TG.netRun.lv); setDungeon(TG.netRun.dun, TG.netRun.lv); applyTheme(DUNGEON, LV); } else if (skipIntro) pickFromHub(); } // 기록엔 던전·단계가 적힘(없는 옛 기록 = 파이프 굴 1단계) // 11-27 카드 2단계: 서버 판(js/net.js)은 서버가 준 던전·단계
    G.netRun = G.replay ? null : TG.netRun || null; TG.netRun = null; // 서버 판 표(판 번호·시드·던전·단계·모드)는 이 판에만 — 다음 판에 안 남게 바로 비움
    resetRun(!skipIntro);
    { const rp0 = G.replay;
      // 11-27 카드 2단계: 기록 재생은 기록에 적힌 장착 능력치(eq, %)·톱니 레벨(gl)로 — 없으면 표준 수치(옛 기록·끝까지 모드 그대로). 서버 끝까지 모드 판(G.netRun)은 카드 능력치 O(합계 상한) · 레벨 효과 X(v8 13-4 A안 「표준 수치 + 카드 +15% 상한」). 이 기기만의 ?rank=1 은 둘 다 X(전과 같음)
      if (rp0) { G.eq = rp0.eq && TG.K ? (() => { const o = {}; let t = 0; TG.K.EFFECTS.forEach((e) => { o[e.id] = (+rp0.eq[e.id] || 0) / 100; t += +rp0.eq[e.id] || 0; }); o.total = +(t / 100).toFixed(4); return o; })() : null; G.gear = Array.isArray(rp0.st) && TG.W ? gearOf({ power: rp0.st[0], guard: rp0.st[1], move: rp0.st[2], rate: rp0.st[3] }, rp0.gl || 1) : null; G.starAuto = 0; }
      else { G.eq = (!G.rankMode || (G.netRun && G.netRun.mode === 'rank')) && TG.K ? TG.K.bonus() : null; G.starAuto = (!G.rankMode && !G.bot && TG.W) ? TG.W.starAuto() : 0; G.gear = (!G.rankMode && TG.W) ? gearOf(TG.W.data.st, TG.W.data.lvl) : null; } } // 11-30 능력 별: 남은 별은 판 시작 때 골고루 자동(일반 판·사람만, 쎌 한 줄 — 안 골라도 손해 없음). 끝까지 모드·서버 순위 판 = null(별 효과 0). 재생 = 기록의 st 칸
    G.pet = null; if (TG.PET) TG.PET.begin({ G, replay: G.replay, bot: G.bot, rank: G.rankMode, net: !!G.netRun, lv: LV }); // 11-30 펫: 일반 판 = 효능(체험 판은 여기서 1판 씀·바로 저장) · 끝까지 모드·서버 판 = 따라다니기만 · 재생 = 기록 pet 칸 · 봇 = 없음
    P().guardAcc = 0; // 11-25 톱니 레벨 4능력(js/wallet.js W.ability — 레벨 1 = 전부 0 = 표준). 끝까지 모드·기록 재생은 null(랭킹 공정 A안). 소리 세기·간격 = wave.js stat, 이동 = cards.js recalc, 보호 = player.js hurt
    if (TG.C && TG.C.recalc) TG.C.recalc(); // 11-25 카드 1단계: 장착 카드 능력치(일반 판만). 끝까지 모드(?rank=1)·기록 재생은 표준 수치(v8 13-4 A안) — 기록(REC_V 7)·시드엔 안 들어감
    if (TG.U) TG.U.setup(); // 11-25 유니크 ★ 1판 1번(js/unique.js): 유니크 카드를 끼고 그 캐릭이면 별 버튼. 끝까지 모드도 가진 사람은 그대로(대표: 유니크 수치 랭킹 유지) · 재생은 기록 깃발이 정함
    if (skipIntro) showHud();
    const p = P();
    p.x = p.px = 0; p.z = p.pz = 3.2; p.root.visible = true; p.ring.visible = true;
    const rp = G.replay;
    G.seed = rp ? rp.seed : G.netRun ? G.netRun.seed >>> 0 : (TG.Q.seed != null ? TG.Q.seed >>> 0 : (Math.random() * 4294967296) >>> 0); // 11-27 서버 판 = 서버가 준 시드(끝까지 모드는 그날 모두 같은 시드)
    let first;
    if (rp) first = !!rp.first;
    else if (G.netRun && G.netRun.mode === 'rank') first = false; // 끝까지 모드: 보스 첫 판(70% 속도) 없음 — 모두 같은 조건 [대표 확인]
    else if (TG.Q.first != null) first = TG.Q.first === '1';
    else if (TG.Q.seed != null) first = true;
    else { try { first = !localStorage.getItem('tg_slice_boss'); } catch (e) { first = true; } }
    G.firstBoss = first;
    G.tutRun = !rp && !G.bot && !tutDone(); // 11-19 첫 판 = 튜토리얼(안내는 매 판 같고, 첫 판엔 다 배우면 쎌 칭찬 + 결과에 광장 안내)
    if (rp) TG.Q.god = !!rp.god;
    TG.simSeed(G.seed);
    G.rec = { v: REC_V, seed: G.seed, first: first ? 1 : 0, god: TG.Q.god ? 1 : 0, hero: TG.heroId, assist: TG.assistId, dun: DUNGEON.id, lv: LV, ticks: [], cards: [] }; if (G.uq && G.uq.def && G.uq.def.key) G.rec.uqk = G.uq.def.key; // 11-26 세포 2번째 연출(「세포키즈 출동!」 = 'kids')을 고른 판만 칸 하나 더(없으면 1번 연출) — 재생은 이 칸으로 같은 연출·보너스. 유니크 없는 판은 칸 없음(v7 그대로) // 11-24 dun·lv: 던전·단계(규칙 배율) — 없으면 파이프 굴 1단계라 v7 그대로 // v3(11-16): hero·assist 칸 — 재생 때 같은 주인공·보조로. v4(11-16 오후): 기본 소리 파형 통일·큰 소리 4종 새 규칙 — v3 이하 기록은 규칙이 달라 재생 안 함(api.replay)
    if (!rp) { // 11-27 카드 2단계: 장착 능력치(%)·톱니 레벨을 기록에 같이(REC_V 8 그대로, 선택 칸 — 둘 다 0 이면 칸 없음 = 옛 기록과 같은 꼴). 서버는 「서버가 아는 카드」와 같은지 보고, 재생은 이 값으로 같은 수치
      if (G.eq && G.eq.total > 0 && TG.K) { const b = TG.K.bonusPct(), o = {}; TG.K.EFFECTS.forEach((e) => { o[e.id] = b[e.id]; }); G.rec.eq = o; }
      if (G.gear && TG.W && TG.W.data.lvl > 1) G.rec.gl = TG.W.data.lvl;
      if (G.gear && G.gear.stars > 0) G.rec.st = [G.gear.st.power, G.gear.st.guard, G.gear.st.move, G.gear.st.rate]; // 11-30 넣은 별(소리 세기·보호·이동·소리 간격) — 재생은 이 칸으로 같은 능력
      if (G.rankMode) G.rec.rank = 1; // 끝까지 모드 판 표시(재생 때 같은 모드) — 일반 판은 칸 없음
      if (G.pet && G.pet.fx) G.rec.pet = G.pet.id; } // 11-30 펫 효능이 켜진 판만 칸(재생 때 같은 자석·게이지·이동) — 펫 없는 판·연출만인 판은 칸 없음
    G.rpI = 0; G.rpN = 0; G.replayDone = false;
    TG.A.bgm(DUNGEON.music.floor || 'bgm_battle', 0.8); // 던전별 음악 자리(js/dungeons.js music.floor)
    startFloor(1);
    if (G.petMsg && !G.replay) { const pm = G.petMsg; setTimeout(() => { if (isPlay() && !G.replay) SSEL(pm[0], pm[1], 2.6); }, 3000); } // 11-30 펫 체험: 오늘 몫 다 씀·체험 끝 안내(쎌 한 줄, 사라는 말 없음)
    if (G.starAuto > 0 && TG.W) { const said = TG.W.autoMsg(G.starAuto); setTimeout(() => { if (isPlay() && !G.replay) SSEL('wink', said, 2.4); }, 5800); } // 11-30 남은 별 자동 골고루 — 한 판에 한 번(쎌 반말). 1층 첫 안내(2.4초 뒤 3.2초) 다음에
  }

  function updateIntro(dt) {
    G.introT += dt;
    if (!G.dunBanner && G.introT >= 0.05) { // 12-08 입장 카드(그림)가 뜨면 맨홀 연출을 카드 뒤로 1.1초 미룸 — 그림 못 받았으면 예전 금색 띠 그대로
      G.dunBanner = true;
      const say = DUNGEON.tut ? (tutDone() ? DUNGEON.again : DUNGEON.tag) : DUNGEON.tag, lvs = TG.DN.hasLevels(DUNGEON.id);
      if (TG.H.showDunCard && TG.H.showDunCard(DUNGEON, lvs ? LV + '단계 · ' + TG.LEVELS[LV].say : '', say, 1.45)) G.cardHold = 1.1;
      else { G.cardHold = 0; TG.H.showBanner(DUNGEON.name, DUNGEON.tut ? (tutDone() ? (LV > 1 ? TG.LEVELS[LV].say + ' · ' : '') + DUNGEON.again : DUNGEON.tag) : TG.LEVELS[LV].say + ' · ' + DUNGEON.tag, 'gold', 1.6); }
    }
    const t = G.introT - (G.cardHold || 0), L = G.lid;
    if (t < 0) return;
    // 맨홀 뚜껑이 들썩 → 튀어오름
    if (t < 0.9) {
      const k = TG.dm.sin(t * 40) * 0.04 * (t > 0.3 ? 1 : 0);
      L.mesh.position.y = L.y0 + Math.max(0, k);
      if (t > 0.3 && !L.r1) { L.r1 = true; TG.A.play('sfx_bonk', { rate: 0.7, gain: 0.6 }); }
    } else {
      if (!L.flip) {
        L.flip = true; L.vy = 9; L.y = 0.02; L.rot = 0;
        TG.A.play('sfx_bonk', { rate: 0.55, gain: 0.95 }); TG.A.play('sfx_steam', { gain: 0.6 });
        TG.FX.steam(L.mesh.position.x, L.mesh.position.z); TG.FX.shake(0.3);
        TG.PL.root.visible = true; TG.PL.ring.visible = true;
        TG.PL.introLaunch(L.mesh.position.x, L.mesh.position.z, 0, 3.2, () => {
          TG.FX.shake(0.35); TG.FX.ring(0, 3.2, { r0: 0.5, r1: 3.5, dur: 0.45, color: 0xfff3d6, width: 0.2 }); TG.A.play('sfx_bonk', { rate: 1.1, gain: 0.7 });
          G.countAt = G.introT + 0.35;
        });
      }
      L.vy -= 30 * dt; L.y += L.vy * dt; L.rot += dt * 14;
      if (L.y <= 0.015) { L.y = 0.015; L.vy = Math.abs(L.vy) > 2 ? -L.vy * 0.35 : 0; L.rot = Math.round(L.rot / Math.PI) * Math.PI; }
      L.mesh.position.y = L.y; L.mesh.position.x = TG.AR.manholes[0][0] + Math.min(1.2, (t - 0.9) * 2.4); L.mesh.rotation.x = L.rot;
    }
    if (G.countAt != null) { // 숫자 세기 없이 바로 「출발!」
      const c = G.introT - G.countAt;
      if (c >= 0 && G.lastCount < 0) { G.lastCount = 0; TG.H.countShow('출발!', true); TG.A.countBeep(true); TG.PL.kick(5); }
      if (c >= 0.7) { TG.H.countHide(); G.countAt = null; G.lastCount = -1; startPlay(false); }
    }
  }

  // ── 층 진행 (안개 게이지) ──
  function startFloor(n) {
    const f = FL(n);
    G.phase = 'floor'; G.floor = n; G.fogPop = 0; G.floorDone = false; G.cocoonDone = false;
    if (TG.AR.setFloorLook) TG.AR.setFloorLook(n); // 11-27 층별 맵 변화(그림만 — js/maps.js floorLook: 조명·켜지는 소품)
    G.spawnT = 1.0; G.clumpT = 3; G.echoT = 2.5; G.tickT = 6;
    G.hemiT = 1.35; G.camZoom = 1;
    G.lastPopT = G.time; G.arrowU = null; G.arrowSaid = false; // 남은 안개 화살표 시계 다시(층마다)
    TG.H.hideShelter(); TG.H.gruntHide();
    const hg = n === 1 && TG.hero.guide; // 베리·허조교: 1층 안내만 그 주인공 소리로(heroes.js guide)
    TG.H.showBanner(f.title, n === 1 && isAuto() ? (hg ? hg.auto : '가까운 안개에 소리 방울이 저절로 나가요') : hg ? hg.man : n === 1 ? '「' + TG.hero.shotName + '」 버튼을 꾹! 소리 방울이 나가요' : f.sub, '', 2.4); // 11-16: 버튼 글이 기술 이름이라 안내도 그 이름으로
    if (n === 1) SSEL(isAuto() ? 'ok' : 'wink', isAuto() ? '소리 방울은 저절로! 넌 음표만 주워~' : TG.isTouch ? '안개 온다! 「' + TG.hero.shotName + '」 꾹 눌러 봐!' : '안개 온다! 마우스 꾹 눌러 봐!', 3.2, 2.4);
    else if (n === 2) SSEL('think', '뭉치는 터지면 둘로 나뉘어! 조심~', 3.0, 2.4);
    else SSEL('wink', '메아리는 두 번 맞혀야 퐁! 할 수 있지?', 3.0, 2.4);
    if (n > 1) TG.A.countBeep(true);
    if (n > 1 && TG.RES && TG.RES.mode === 'welcome') TG.RES.hide();
    if (n === 1 && DUNGEON.res && DUNGEON.owner && DUNGEON.owner !== TG.heroId) { TG.H.resSay(DUNGEON.owner, DUNGEON.ownerName, DUNGEON.welcome || '', false, 3.8, DUNGEON.color); if (TG.RES) TG.RES.show(DUNGEON.owner, 'welcome', P()); } // 11-28 주민 던전: 주인이 입구에서 반김(초상 + 3D, 그림만)
  }
  G.fogLeft = function () {
    if (G.phase === 'shelter' || G.floorDone) return 0;
    return Math.max(0, 1 - G.fogPop / FL(G.floor).budget);
  };
  // ── 12-06 주민5던전 장치(규칙 — 난수 0, 시간·자리·차례 셈만. 새 RULE 키(tempo·coil·sun·splash·echo5)가 있을 때만 → 지금 9던전 영향 0) ──
  //   tempo(ROGUN): 판 시간 per 초 주기 — fastAt~slowAt 「빠르게!」 안개 걷기 ×fast, slowAt~per 「천천히~」 ×slow(u.tk — fogs.js 걷기에만, 뭉치 돌진·보스 제외)
  //   coil(ANNACONDA): n번째 A = 반짝 고리 안개 → 퐁 하면 둘레 r 안개가 t 초 동안 그 자리로 끌려옴(그동안 멈춤). 퐁 자리가 주인공 2.5 안이면 안 끌음(주인공 위로 몰리지 않게)
  //   sun(HAENA): 가운데(0,0)에서 뻗는 햇살 부채꼴(반각 half) 이 per 초에 한 바퀴 — 그 안 안개는 소리 피해 ×k(G.hitUnit, 큰 소리 제외)
  //   splash(DETA): 안쪽 분수 4곳(AR.vents2) 이 gap 초 간격으로 차례로 「촤악!」 — 둘레 r 안개를 주인공 반대쪽으로 push 칸 밀어냄
  //   echo5(WOAD): 주인공 소리(WV.fire) n번째 = 「잔향!」 — 그 파형 피해 ×k(dmgK), 맞은 안개(보스 제외) push 칸 밀쳐냄. 빔(모쉬)은 밀쳐내기만
  function res5Init() { return { tT: 0, tempo: 0, tempoN: 0, coilSeq: 0, coilN: 0, coilPops: 0, coilPulled: 0, coilSkip: 0, sunHits: 0, spT: 0, spI: 0, spN: 0, spPush: 0, echoSeq: 0, echoN: 0, echoPush: 0, echoW: [] }; }
  const lv5 = () => (TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV) : {});
  function tempoK(R) { const d = RULE.tempo, k = lv5(), ph = R.tT % d.per; return ph >= d.slowAt ? (k.slow || d.slow) : ph >= d.fastAt ? (k.fast || d.fast) : 1; }
  G.inSun = function (x, z) { const d = RULE.sun; if (!d) return false; const per = lv5().per || d.per, a = (G.r5.tT / per) * 6.2832; return TG.dm.hypot(x, z) > 1.2 && Math.abs(TG.angDiff(a, TG.dm.atan2(x, z))) < d.half; }
  function res5Sim(dt, p) {
    const R = G.r5, L = TG.F.list, FX = TG.FX, live = (u) => u.state === 'live' && u.kind !== 'cocoon' && u.kind !== 'tick';
    R.tT += dt;
    if (RULE.tempo) {
      const k = tempoK(R), st = k > 1 ? 1 : k < 1 ? -1 : 0;
      for (const u of L) if (live(u)) u.tk = k;
      if (st !== R.tempo) { R.tempo = st; if (st) { R.tempoN++; FX.text(st > 0 ? '빠르게!' : '천천히~', p.x, 3.2, p.z, 'word'); TG.A.play('sfx_bonk', { rate: st > 0 ? 2.2 : 1.2, gain: 0.3 }); } }
    }
    if (RULE.coil) for (const u of L) if (u.coilT > 0 && u.state === 'live') { u.coilT -= dt; const dx = u.coilX - u.x, dz = u.coilZ - u.z, d = TG.dm.hypot(dx, dz); if (d > 1.1) { const m = Math.min(d - 1.1, dt * 12); u.x += (dx / d) * m; u.z += (dz / d) * m; } }
    if (RULE.splash) {
      const d = RULE.splash, k = lv5(), V = TG.AR.vents2, gap = k.gap || d.gap, push = k.push || d.push;
      R.spT += dt;
      if (R.spT >= gap) {
        R.spT -= gap; const i = R.spI % 4, x = V[i][0], z = V[i][1]; R.spI++; R.spN++;
        for (const u of L) if (live(u) && u.spawnT >= 0.3 && TG.dm.ipow((u.x - x), 2) + TG.dm.ipow((u.z - z), 2) < d.r * d.r) { const ax = u.x - p.x, az = u.z - p.z, al = TG.dm.hypot(ax, az) || 1; u.vx += (ax / al) * push * 2.6; u.vz += (az / al) * push * 2.6; R.spPush++; }
        FX.ring(x, z, { r0: 0.6, r1: d.r, dur: 0.45, color: 0x9fe8ff, width: 0.26, hdr: 1.2 }); FX.ring(x, z, { wall: true, r0: 0.5, r1: 1.2, dur: 0.5, color: 0xd8fbff, h: 2.6, alpha: 0.6 });
        FX.text('촤악!', x, 3.0, z, 'word'); TG.A.play('sfx_steam', { rate: 1.6, gain: 0.4 });
      }
    }
  }
  function resCoilPop(u) {
    const R = G.r5, d = RULE.coil, k = lv5(), r = k.r || d.r, p = P(), FX = TG.FX; R.coilPops++;
    FX.text('쏙!', u.x, u.y + 1.9, u.z, 'cheer'); FX.ring(u.x, u.z, { r0: r, r1: 0.6, dur: 0.45, color: 0xff7cc0, width: 0.25, hdr: 1.25 });
    if (TG.dm.hypot(p.x - u.x, p.z - u.z) < 2.5) { R.coilSkip++; return; }
    for (const v of TG.F.list) if (v !== u && v.state === 'live' && v.kind !== 'cocoon' && v.kind !== 'tick' && TG.dm.ipow((v.x - u.x), 2) + TG.dm.ipow((v.z - u.z), 2) < r * r && TG.dm.hypot(v.x - p.x, v.z - p.z) > 1.5) { v.coilT = d.t; v.coilX = u.x; v.coilZ = u.z; v.stun = Math.max(v.stun || 0, d.t); R.coilPulled++; }
    TG.A.play('sfx_pick', { rate: 1.7, gain: 0.4 });
  }
  function echoFire(dir, lv, n) { // 12-06 WOAD 잔향 5박: 주인공 소리만 셈(보조·펫 X). WV.fire 는 소리를 WV.pending 에 넣음 → 그 중 본 소리(drop·w2 아닌 것)에 dmgK ×k + 표시, 발사된 뒤 파형·빔을 dir 로 찾아 밀쳐내기
    if (!RULE.echo5) return TG.WV.fire(dir, lv, n);
    const R = G.r5, d = RULE.echo5, n0 = TG.WV.pending.length;
    const r = TG.WV.fire(dir, lv, n);
    R.echoSeq++;
    if (R.echoSeq % d.n === 0) {
      R.echoN++; const p = P();
      for (let i = n0; i < TG.WV.pending.length; i++) { const q = TG.WV.pending[i]; if (q.drop || q.w2) continue; if (!q.bolt) q.dmgK = (q.dmgK || 1) * d.k; R.echoW.push({ q, w: null, seen: new Set(), life: 3 }); }
      TG.FX.text('잔향!', p.x, 3.0, p.z, 'cheer'); TG.FX.ring(p.x, p.z, { r0: 0.6, r1: 3.2, dur: 0.4, color: 0xff9a4a, width: 0.24, hdr: 1.3 }); TG.A.play('sfx_pick', { rate: 0.9, gain: 0.4 });
    }
    return r;
  }
  function res5Echo(dt) { // 잔향 파형·빔이 새로 맞힌 안개 밀쳐냄(보스 X)
    const R = G.r5; if (!R.echoW.length) return;
    const push = RULE.echo5.push, p = P(), byId = {};
    for (const u of TG.F.list) byId[u.id] = u;
    const shove = (u) => { if (!u || u.state !== 'live' || u.kind === 'cocoon') return; const ax = u.x - p.x, az = u.z - p.z, al = TG.dm.hypot(ax, az) || 1; u.vx += (ax / al) * push * 2.6; u.vz += (az / al) * push * 2.6; R.echoPush++; };
    R.echoW = R.echoW.filter((e) => {
      e.life -= dt; if (e.life <= 0) return false;
      if (!e.w) { if (TG.WV.pending.indexOf(e.q) >= 0) return true; e.w = (e.q.bolt ? TG.WV.bolts.find((b) => b.dir === e.q.dir && !b.done) : TG.WV.pool.find((w) => w.on && !w.done && w.dir === e.q.dir && w.t < 0.1)) || null; if (!e.w) return false; e.id = e.w.id; }
      if (e.w.id !== e.id) return false;
      for (const k of e.w.hit) if (k !== 'boss' && !e.seen.has(k)) { e.seen.add(k); shove(byId[k]); }
      return !e.w.done && (e.q.bolt ? TG.WV.bolts.indexOf(e.w) >= 0 : e.w.on);
    });
  }
  // ── 11-28 주민 던전 장치(규칙 — 난수 0, 시간·자리만. 주민 던전 RULE 키가 있을 때만 → 지금 6던전 영향 0) ──
  //   dial(POY): 다이얼 발판 = AR.vents2 앞 3곳(안쪽 바닥 격자, 충돌 없음). 주인공이 발판 위(반지름 1.25)에 hold 초 서 있으면 「딸깍!」 둘레 r 안 안개가 dur 초 느려짐(×slow), 발판마다 쿨 cd 초(단계별 TG.RES_LV)
  //   bubble(LOKI): 말풍선 안개 퐁 → 둘레 3.5 안개 jump 초 멈춤(u.stun) + 그동안 피해 ×1.2(hitUnit) · drum(KILLATON): 파동이 북(스피커 자리 6곳)에 닿으면 둘레 r 링 — 링 안 안개에 기본 소리 ×k 피해, 북마다 쿨
  function resInit() { return { pads: [0, 1, 2].map(() => ({ t: 0, cd: 0 })), drums: [0, 0, 0, 0, 0, 0], dialN: 0, dialSlow: 0, bubN: 0, bubPops: 0, bubJumps: 0, drumN: 0, drumHits: 0 }; }
  function resSim(dt, p) {
    const R = G.res, L = TG.F.list, lvk = TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV) : {};
    if (RULE.dial && (G.phase === 'floor' || G.phase === 'boss') && !p.resting) {
      const V = TG.AR.vents2, d = RULE.dial; // 발판 = 안쪽 바닥 격자 자리 vents2[0..2](밟고 지나감 — 구석 vents 는 턱이 있어 못 올라섬)
      for (let i = 0; i < 3 && i < V.length; i++) {
        const q = R.pads[i]; if (q.cd > 0) { q.cd -= dt; q.t = 0; continue; }
        const on = TG.dm.ipow((p.x - V[i][0]), 2) + TG.dm.ipow((p.z - V[i][1]), 2) < 1.25 * 1.25;
        q.t = on ? q.t + dt : 0;
        if (q.t >= d.hold) {
          q.t = 0; q.cd = lvk.cd || 6; R.dialN++;
          for (const u of L) if (u.state === 'live' && u.kind !== 'cocoon' && u.kind !== 'tick' && TG.dm.ipow((u.x - V[i][0]), 2) + TG.dm.ipow((u.z - V[i][1]), 2) < d.r * d.r) { u.dialT = lvk.dur || 2; R.dialSlow++; }
          TG.FX.ring(V[i][0], V[i][1], { r0: 0.6, r1: d.r, dur: 0.5, color: 0x7ff0a8, width: 0.22, hdr: 1.2 }); TG.FX.ring(V[i][0], V[i][1], { wall: true, r0: 0.5, r1: 1.4, dur: 0.35, color: 0xe6fff0, h: 1.2, alpha: 0.6 });
          TG.FX.text('딸깍!', V[i][0], 2.6, V[i][1], 'word'); TG.A.play('sfx_bonk', { rate: 1.9, gain: 0.35 }); vib('kill');
        }
      }
    }
    for (const u of L) { // 시계: 다이얼 느려짐 · 말풍선 점프
      if (u.dialT > 0) { u.dialT -= dt; u.slowK *= RULE.dial ? RULE.dial.slow : 1; }
      if (u.bubJ > 0) u.bubJ -= dt;
    }
  }
  function resBubblePop(u) {
    const R = G.res, jd = (TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV).jump : 0) || 0.8, FX = TG.FX; R.bubPops++;
    for (const v of TG.F.list) if (v !== u && v.state === 'live' && v.kind !== 'cocoon' && v.kind !== 'tick' && TG.dm.ipow((v.x - u.x), 2) + TG.dm.ipow((v.z - u.z), 2) < 3.5 * 3.5) { v.bubJ = jd; v.stun = Math.max(v.stun || 0, jd); R.bubJumps++; }
    FX.text('다 같이!', u.x, u.y + 1.9, u.z, 'cheer'); FX.ring(u.x, u.z, { r0: 0.5, r1: 3.5, dur: 0.45, color: 0xfff1b8, width: 0.25, hdr: 1.25 });
    TG.A.play('sfx_pick', { rate: 1.45, gain: 0.45 });
  }
  function resDrum(dt) {
    const R = G.res, S = TG.AR.SPOTS.speakers, d = RULE.drum, lvk = TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV) : {}, k = lvk.k || d.k, FX = TG.FX;
    for (let j = 0; j < S.length && j < 6; j++) if (R.drums[j] > 0) R.drums[j] -= dt;
    const hitDrum = (j, dmg) => {
      const x = S[j][0], z = S[j][1]; R.drums[j] = lvk.cd || d.cd; R.drumN++;
      for (const u of TG.F.list) if (u.state === 'live' && u.kind !== 'cocoon' && u.spawnT >= 0.3 && TG.dm.ipow((u.x - x), 2) + TG.dm.ipow((u.z - z), 2) < d.r * d.r) { R.drumHits++; G.hitUnit(u, dmg * k, x, z, true, 0, [1.3, 1.4, 2.4]); }
      FX.ring(x, z, { r0: 0.8, r1: d.r, dur: 0.4, color: 0xb4bcff, width: 0.26, hdr: 1.3 }); FX.ring(x, z, { wall: true, r0: 0.7, r1: d.r * 0.8, dur: 0.35, color: 0xd8dcff, h: 1.6, alpha: 0.55 });
      FX.text('둥!', x, 3.0, z, 'word'); TG.A.play('sfx_bonk', { rate: 0.6, gain: 0.5 });
    };
    for (const w of TG.WV.pool) { // 파형(세포·허조교·쎄니·베리): 호 띠가 북(반지름 0.9)에 닿음
      if (!w.on || w.done) continue;
      for (let j = 0; j < S.length && j < 6; j++) {
        if (R.drums[j] > 0) continue; // 북마다 쿨(≥4초)이 파동 수명보다 길어 한 파동이 같은 북을 두 번 못 침
        const dx = S[j][0] - w.x, dz = S[j][1] - w.z, dd = TG.dm.hypot(dx, dz);
        if (Math.abs(dd - w.r) > w.L.band * 0.5 + 0.9) continue;
        if (Math.abs(TG.angDiff(w.dir, TG.dm.atan2(dx, dz))) > w.L.half + TG.dm.atan2(0.9, Math.max(dd, 0.5))) continue;
        hitDrum(j, w.L.dmg * (w.dmgK || 1));
      }
    }
    for (const b of TG.WV.bolts) { // 빔(모쉬): 빔 끝이 북에 닿음
      if (b.done) continue;
      for (let j = 0; j < S.length && j < 6; j++) { if (R.drums[j] > 0) continue; if (TG.dm.ipow((b.x - S[j][0]), 2) + TG.dm.ipow((b.z - S[j][1]), 2) < 1.1 * 1.1) hitDrum(j, b.L.dmg); }
    }
  }
  function spawnPoint(minD) {
    const p = P();
    for (let i = 0; i < 20; i++) {
      let x, z;
      if (TG.sr() < 0.3) { const m = TG.AR.manholes[(TG.sr() * TG.AR.manholes.length) | 0]; x = m[0]; z = m[1]; }
      else {
        const side = (TG.sr() * 4) | 0, AR = TG.AR;
        if (side < 2) { x = TG.srr(-AR.bx + 1, AR.bx - 1); z = side ? AR.bz - 0.8 : -AR.bz + 0.8; } else { z = TG.srr(-AR.bz + 1, AR.bz - 1); x = side === 2 ? AR.bx - 0.8 : -AR.bx + 0.8; }
      }
      if (TG.dm.hypot(x - p.x, z - p.z) >= minD && !TG.AR.blocked(x, z, 0.5)) return [x, z];
    }
    return [P().x > 0 ? -16 : 16, 0];
  }
  function spawnGroup(kind, n) {
    const [x, z] = spawnPoint(kind === 'clump' ? 9 : 8);
    TG.FX.ring(x, z, { r0: 0.3, r1: 2.2, dur: 0.5, color: kind === 'echo' ? 0x9fc4ff : RULE.mirror ? 0x9ff4ff : 0xc9c2ea, width: 0.25 });
    TG.FX.popBurst(x, 0.6, z, 0.6);
    // 11-24 허조교 「줄 안개」(RULE.line): 한 무리가 안쪽(주인공 쪽)을 향해 한 줄로 서서 같은 빠르기로 행진(fogs.js u.line — 구령 박자 걸음·벽에 밀리면 퐁은 RULE.wallPop)
    const line = RULE.line && kind !== 'clump' && n > 1, la = line ? TG.dm.atan2(P().x - x, P().z - z) : 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28, r = n > 1 ? 0.9 : 0;
      const u = line ? TG.F.spawn(kind, x - TG.dm.sin(la) * i * 1.15, z - TG.dm.cos(la) * i * 1.15) : TG.F.spawn(kind, x + TG.dm.cos(a) * r, z + TG.dm.sin(a) * r);
      if (!u) continue;
      u.spawnT = -i * 0.08;
      u.walk = TG.LOOKS && TG.LOOKS.walk ? TG.LOOKS.walk(DUNGEON.id, kind) : 'float'; // 11-27 걸음 7종(js/looks.js walk 표 — 규칙, fogs.js F.update. 기록 dun 으로 재생 때 같음)
      if (RULE.dark && kind === 'clump' && G.floor >= 2 && F_count('dark') < 2) { u.dark = true; G.darkN = (G.darkN || 0) + 1; } // 11-27 모쉬 「깜깜 큐브」 = 2층 B(뭉치 슬롯): 튼튼함 5·둘로 나뉨 그대로, 살아 있으면 불이 어두워짐(그림) — 동시 2마리까지(옛 「무리마다 깜깜 안개 1마리 더」는 뺌)
      if (line) { u.line = true; u.spd = kind === 'bubble' ? 3.1 : u.spd; u.ph = 0; G.lineN = (G.lineN || 0) + 1; } // 줄은 같은 빠르기(앞뒤가 흩어지지 않게)
      if (RULE.mirror && kind === 'bubble') { G.mirrorSeq = (G.mirrorSeq || 0) + 1; if (G.mirrorSeq % RULE.mirror === 0) { u.mirror = true; G.mirrorN = (G.mirrorN || 0) + 1; } } // 11-24 모쉬 「거울 안개」: 3마리 중 1마리(차례 — 시드·기록과 무관한 고정 순서)
      if (RULE.bubble && kind === 'bubble') { G.bubSeq = (G.bubSeq || 0) + 1; if (G.bubSeq % RULE.bubble === 0) { u.bub = true; G.res.bubN++; } } // 11-28 LOKI 「말풍선 안개」: 3번째 A마다(차례 셈 — 시드·기록과 무관한 고정 순서, 판마다 0부터)
      if (RULE.coil && kind === 'bubble') { G.r5.coilSeq++; if (G.r5.coilSeq % (lv5().n || RULE.coil.n) === 0) { u.coil = true; G.r5.coilN++; } } // 12-06 ANNACONDA 「반짝 고리 안개」: n번째 A마다(차례 셈, 판마다 0부터)
      if (RULE.slowpoke && kind === 'bubble') { G.slowSeq = (G.slowSeq || 0) + 1; if (G.slowSeq % RULE.slowpoke === 0) { u.slow = true; u.scale = 1.5; u.hp = u.maxHp = 3; u.spd *= 0.55; G.slowN = (G.slowN || 0) + 1; } } // 11-24 쎄니 「느림보 안개」: 3마리 중 1마리 — 크고(1.5) 느리고(×0.55) 튼튼함 3, 맞을수록 작아짐(hitUnit)
    }
    if (RULE.seed && kind === 'bubble' && n >= 2 && F_count('seed') < 4) { // 11-24 베리 「씨앗 안개」: 무리마다 1마리(작음 0.7·튼튼함 1, 열매 위에 콩콩 — 그림) — 퐁 하면 열매 익음 + 꽃 자국(onPop)
      const u = TG.F.spawn('bubble', x + TG.dm.cos(0.8) * 1.6, z + TG.dm.sin(0.8) * 1.6, { small: true }); if (u) { u.spawnT = -0.2; u.seed = true; u.scale = 0.7; u.spd = 2.6; G.seedN = (G.seedN || 0) + 1; }
    }
  }
  const F_count = (flag) => { let n = 0; for (const u of TG.F.list) if (u.state === 'live' && u[flag]) n++; return n; };
  function updateSpawns(dt) {
    if (G.floorDone || G.bench) return;
    const f = FL(G.floor), F = TG.F;
    const live = F.liveVal(), k = Math.min(1, G.fogPop / f.budget);
    const left = f.budget - G.fogPop - live; // 아직 안 나온 양
    const room = left > 0 && live < f.cap;
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      G.spawnT = TG.lerp(f.iv[0], f.iv[1], k);
      if (room) {
        const n = Math.max(1, Math.min(left, f.grp[0] + ((TG.sr() * (f.grp[1] - f.grp[0] + 1)) | 0))), parts = Math.min(f.split || 1, n);
        for (let i = 0; i < parts; i++) spawnGroup('bubble', Math.floor(n / parts) + (i < n % parts ? 1 : 0));
      }
    }
    if (f.clump) { G.clumpT -= dt; if (G.clumpT <= 0) { G.clumpT = f.clump; if (room && left >= 3 && F.count('clump') < 5) spawnGroup('clump', 1); } }
    if (f.echo) { G.echoT -= dt; if (G.echoT <= 0) { G.echoT = f.echo; if (room && left >= 4 && F.count('echo') < 8) spawnGroup('echo', 2); } }
    if (f.tick) { G.tickT -= dt; if (G.tickT <= 0) { G.tickT = f.tick; if (room && left >= 6 && F.count('tick') < 8) { F.spawnTickLine(3, P().x, P().z); TG.A.tick(0.7); } } }
    // 안개 고치(속에 주민): 층마다 한 번
    if (!G.cocoonDone && k >= f.cocoonAt) {
      G.cocoonDone = true;
      for (let i = 0; i < 12; i++) {
        const x = TG.srr(-13, 13), z = TG.srr(-8, 9);
        if (TG.dm.hypot(x - P().x, z - P().z) > 6 && !TG.AR.blocked(x, z, 1.6)) { const u = F.spawn('cocoon', x, z, { slot: G.floor % 3 }); if (u) { TG.FX.popBurst(x, 1, z, 1.2); TG.FX.text('도와줘요!', x, 3.4, z, 'thanks'); } break; }
      }
    }
    // 혹시 남은 양이 없는데 게이지가 안 비면(구석에 낀 경우 등) 마저 비움
    if (left <= 0 && live <= 0 && G.fogPop < f.budget) { G.fogPop = f.budget; floorClear(); }
  }
  function fogGain(u) {
    if (G.phase !== 'floor' || G.floorDone || !u.val || G.bench) return;
    G.fogPop += u.val;
    if (G.fogPop >= FL(G.floor).budget) floorClear();
  }
  function floorClear() {
    if (G.floorDone) return;
    G.floorDone = true;
    TG.H.showBanner(G.floor + '층 안개 걷힘!', '', 'gold', 1.8);
    TG.A.cheer(1); TG.FX.shake(0.15);
    P().noHurt = Math.max(P().noHurt, 2.5);
    // 남은 안개는 차례로 퐁 (큰 소리 게이지는 안 참), 째깍이는 떠나고, 고치는 풀림
    TG.F.list.forEach((u, i) => {
      if (u.state !== 'live') { if (u.kind === 'tick' && u.state === 'dance') { u.state = 'leave'; u.dieT = 0; } return; }
      if (u.kind === 'cocoon') { u.prog = 2; return; }
      if (u.kind === 'tick') { u.state = 'leave'; u.dieT = 0; return; }
      u.byBig = true;
      G.after(8 + i * 2, () => { if (u.state === 'live') { u.state = 'dying'; u.dieT = 0; } });
    });
    G.after(100, () => { if (G.phase !== 'floor') return; if (G.floor < 3) toShelter(); else startBossIntro(); });
  }

  // ── 쉼터 (약 10초): 비서 그런트 한 줄 + 3택1. 안 고르면 저절로 회복 ──
  function toShelter() {
    G.phase = 'shelter'; G.shelterT = 0; G.shelterPick = -1; G.shelterEnd = 1e9;
    G.hemiT = 1.42; G.camZoom = 0.92;
    P().noHurt = 2;
    TG.H.showShelter(REST, (i) => { G.inPick = i; });
    { const g = GRUNT_REST[G.floor] || GRUNT_REST[1]; SSEL(g[0], g[1], 9.5); }
    TG.H.showBanner('쉼터', '잠깐 쉬어 가요', 'gold', 1.6);
    TG.A.syn('shelter'); TG.A.duck(0.45, 9);
    TG.FX.ring(P().x, P().z, { r0: 0.6, r1: 5, dur: 0.7, color: 0xffe9a8, width: 0.2 });
  }
  function applyRest(i, auto) {
    const p = P(), FX = TG.FX, id = REST[i] ? REST[i].id : 'heal';
    G.shelterPick = i; G.shelterEnd = G.shelterT + 0.9;
    TG.H.markShelter(i);
    TG.A.syn('cardPick');
    if (id === 'heal') { p.hp = Math.min(p.maxHp, p.hp + REST_HEAL); FX.text(auto ? '저절로 회복!' : '소리 크기 회복!', p.x, 4.0, p.z, 'heal'); for (let k = 0; k < 8; k++) FX.emit(FX.CELL.heart, p.x + TG.fra(-1, 1), 1 + TG.fra(0, 1), p.z + TG.fra(-1, 1), { vy: TG.fra(1.5, 3), life: 0.8, size: 0.5, size1: 0.2, color: [2.2, 0.7, 0.6], rot: 0, pop: true }); }
    else if (id === 'shield') { p.shield = 1; FX.text('보호 방울!', p.x, 4.0, p.z, 'word'); FX.ring(p.x, p.z, { r0: 0.4, r1: 2.4, dur: 0.5, color: 0x8fdcff, width: 0.3 }); }
    else { TG.F.dropNotes(p.x, p.z, 8, 1.3); FX.text('음표 선물!', p.x, 4.0, p.z, 'cheer'); }
    p.glow = 0.5; p.kick(3);
  }
  function updateShelter(dt, inp) {
    G.shelterT += dt;
    if (G.shelterPick < 0) {
      if (inp.pick >= 0 && inp.pick < REST.length && G.shelterT > 0.4) applyRest(inp.pick, false);
      else if (G.shelterT >= 10) applyRest(0, true);
    } else if (G.shelterT >= G.shelterEnd) startFloor(G.floor + 1);
  }

  // ── 보스 등장: 기계가 잠깐 느려짐 → 가운데 큰 안개가 뭉침 → 이름 띠 → 카메라 줌 → SEFO가 보스 쪽을 봄 ──
  function startBossIntro() {
    G.phase = 'bossIntro'; G.bossStarted = true; G.biT = 0; G.biStage = 0;
    if (TG.RES && TG.RES.mode === 'welcome') TG.RES.hide(); // 11-28 입구 반김 주민은 보스전 전에 꼭 퇴장
    if (TG.AR.setFloorLook) TG.AR.setFloorLook(4); // 11-27 보스전 맵 모습(스포트라이트·LED 원 등, 그림만)
    G.machSlow = true; G.hemiT = 1.1; G.camFocusK = kidK(0.5);
    P().noHurt = 6;
    try { TG.F.bossObj.mat.color.set(TG.hero.kid ? 0x8a85ac : 0x77729a); } catch (e) { /* 보스 재질 없음 */ } // 아이로 하면 보스 회색을 한 단계 밝게 (기획서 ④ 안전 5)
    TG.A.stopBgm(0.7); TG.A.syn('bossIn');
    TG.H.hintSet(null);
  }
  function updateBossIntro(dt) {
    G.biT += dt;
    const p = P();
    if (G.biStage === 0 && G.biT >= 0.9) {
      G.biStage = 1;
      const b = TG.F.startBoss(G.firstBoss); scaleBoss(b);
      TG.A.bgm(DUNGEON.music.boss || 'bgm_boss', 1.6); TG.A.duck(0.5, 1.6);
      G.camFocusK = kidK(0.75);
      TG.FX.ring(b.x, b.z, { r0: 11, r1: 1.5, dur: 1.5, color: 0xdcd8cc, width: 0.12, alpha: 0.4, hdr: 1.0 });
    }
    if (G.biStage >= 1 && TG.F.boss) { const b = TG.F.boss; p.tyaw = TG.dm.atan2(b.x - p.x, b.z - p.z); p.faceLock = 0.3; }
  }
  function scaleBoss(b) { b.hp = b.maxHp = Math.round(b.maxHp * LK.hp); b.spdK *= LK.boss; b.lv = LV; if (b.cfg && b.cfg.order9 && LV >= 9) b.order = b.cfg.order9; } // 11-24 단계 배율(보스 튼튼함·빠르기) · 11-28 b.lv(주민 던전 9단계 「보스 두 단계」 — 바늘 2개·북 8곳·order9)
  G.onBossLand = function () {
    const b = TG.F.boss, FX = TG.FX;
    G.machSlow = false; G.biStage = 2;
    FX.shake(0.7); FX.hitstop(70); FX.punch(0.05); vib('bossLand');
    FX.ring(b.x, b.z, { r0: 1, r1: 10, dur: 0.6, color: 0xfff3d6, width: 0.1, hdr: 1.1, alpha: 0.7 });
    FX.ring(b.x, b.z, { r0: 1, r1: 7, dur: 0.5, color: 0xdcd8cc, width: 0.1, delay: 0.1, hdr: 1.0, alpha: 0.4 });
    FX.dust(b.x, b.z, 16, 2.4);
    const cute = !!(RULE.boss && RULE.boss.cute); // 11-24 귀여운 보스(쎄니·베리): 무섭지 않게 — 작은 소리·작은 흔들림·꼬마 쎌이 「꾸며 주자!」
    if (cute) { FX.trauma = Math.min(FX.trauma || 0, 0.3); TG.A.play('sfx_big', { rate: 0.95, gain: 0.4 }); }
    else { TG.A.play('sfx_big', { rate: 0.6, gain: TG.hero.kid ? 0.55 : 0.9 }); if (!TG.hero.kid) TG.A.boom(); } // 아이로 하면 큰 효과음 줄임 (놀람 방지)
    TG.H.showBanner(DUNGEON.bossName || '큰 침묵 안개', DUNGEON.bossSub || '노래를 꽁꽁 숨긴 안개예요', cute ? 'gold name' : 'boss name', 2.2);
    if (cute) SSEL('smile', RULE.boss.var === 'tree' ? '큰 나무가 잠들었어요! 꽃으로 깨워 주자!' : '미러볼이 삐졌어요! 물감으로 꾸며 주자!', 3.0);
    else if (RULE.boss && RULE.boss.bossSay) SSEL('surprise', RULE.boss.bossSay, 3.0); // 11-28 주민 던전 보스 등장 쎌 말(던전표)
    else SSEL('surprise', RULE.boss && RULE.boss.var === 'drill' ? '헉, 헬멧 쓴 큰 안개야! 구령에 맞춰 굴러와!' : RULE.boss && RULE.boss.var === 'dark' ? '헉, DJ 큐브가 꺼졌어! 불을 켜 주자!' : RULE.boss && RULE.boss.var === 'gym' ? '헉, 뜀틀 위에 큰 안개야! 구령 4박에 조심!' : '헉, 엄청 큰 안개야! 같이 해 보자!', 3.0);
    G.camZoom = 0.74; G.camFocusK = kidK(0.85); // 잠깐 줌 (아이 주인공은 보스만 — 아이는 원경, 기획서 ④ 안전 3)
    G.after(84, () => { if (G.phase === 'bossIntro') { G.phase = 'boss'; G.camZoom = 1.12; G.camFocusK = 0.45; G.hemiT = 1.35; } });
  };

  // ── 명중 처리 (파동·친구 음표·큰 소리·함께하는 친구 공통). 대상은 안개·기계뿐 ──
  // 순서: 접촉 → 히트 스톱(보통 3걸음, 강한 것만 길게) → 흰 번쩍 → 충격 파편·톱니 조각 → 거품 → 별 → 안개가 눌렸다 터짐 → 음표 방울
  // 11-25 타격감(참고 릴스: 한 대 맞는 순간 약 0.1초 멈칫 → 납작 → 고무공 → 흔들림·번쩍 → 파편·숫자·소리). 규칙·밸런스 0 변경 — 히트 스톱은 규칙 걸음(G.tick)·규칙 시간(G.time)을 함께 멈추므로 쿨타임·타이머·안개 움직임이 모두 공평하게 멈춤(빠른 시험 run 에선 건너뜀 → 시험 결과 불변)
  const HS = { hit: 50, hit2: 84, hit3: 100, bounce: 17, pop: 50, popBig: 84, convert: 67, boss: 50, boss2: 84, cd: 0.14, cdPop: 0.14, max: 400 }; // ms · 평타 1번 뒤 쉼(초) · 최대
  G.HS = HS;
  let mirrorBusy = false; // 거울 튕김이 또 튕기지 않게
  G.hitUnit = function (u, dmg, ox, oz, quiet, level, tint) {
    if (RULE.sun && dmg < 50 && G.inSun(u.x, u.z)) { dmg *= lv5().k || RULE.sun.k; G.r5.sunHits++; } // 12-06 HAENA 햇살 안 안개 피해 ×k
    if (u.bubJ > 0 && dmg < 50) dmg *= 1.2; // 11-28 LOKI 말풍선 퐁 「깜짝 점프」 중엔 피해 ×1.2(규칙)
    const big = dmg >= 50, lv = level || 0;
    const r = TG.F.damage(u, dmg, ox, oz, big);
    if (!r) return null;
    const FX = TG.FX;
    const y = u.y + (u.kind === 'clump' ? 0.8 : u.kind === 'tick' ? 0.8 : 0.1);
    if (r === 'bounce') { // 메아리 안개: 파동을 한 번 통 튕겨냄 + 표면 원형 리플
      for (let i = 0; i < 3; i++) FX.emit(FX.CELL.ring, u.x, y, u.z, { life: 0.34 + i * 0.12, size: 0.5, size1: 2.4 + i * 1.3, color: [0.8, 1.4, 2.4], alpha: 0.9 });
      FX.text('통!', u.x, y + 1.6, u.z, 'echo');
      TG.A.syn('echo');
      if (G.hsCd <= 0) { FX.hitstop(HS.bounce); G.hsCd = 0.1; }
      return r;
    }
    if (!quiet) {
      if (lv >= 2) { FX.hitstop(lv === 3 ? HS.hit3 : HS.hit2); FX.shake(lv === 3 ? 0.28 : 0.18); } // 11-25 타격감: 큰 소리 2·3단 84/100ms + 흔들림
      else if (G.hsCd <= 0) { FX.hitstop(HS.hit); G.hsCd = HS.cd; FX.shake(lv === 1 ? 0.1 : 0.07); } // 11-25 타격감: 평타 34 → 50ms(3걸음), 0.14초에 1번 + 살짝 흔들림(설정 「화면 흔들림」 끄면 0). 11-18: 그림·실제 시간만 멈추고 규칙 걸음은 건너뜀(simTick freeze), api.run 은 걸음 수로 셈
      P().kick(1.4); // 11-18 타격감: 맞힌 순간 주인공 몸이 톡(반동 확인)
      TG.A.play('sfx_pop', { rate: 2.1 + lv * 0.15 + TG.fra(-0.08, 0.08), gain: 0.16 }); // 11-18 타격감: 맞을 때 작은 퐁 한 겹 더(hitSmall 톡 위에)
      TG.A.syn('thud', { lv }); // 11-25 타격감: 「퍽」 낮은 타격음 한 겹(audio.js SYN.thud, 코드 합성)
    }
    FX.hitSeq(u.x, y, u.z, lv, tint);
    if ((!quiet || big) && r !== 'convert') vib(big ? 'hit3' : lv >= 3 ? 'hit3' : lv >= 2 ? 'hit2' : 'hit'); // 바뀌는 순간은 아래 처치 진동만
    if (!big && !(RULE.boss && RULE.boss.cute && G.phase === 'boss')) FX.dmg('u' + u.id, Math.round(dmg * 120), u.x, y + 1.0, u.z, lv); // 11-18 타격감: 숫자 팝을 모든 맞힘에(전엔 체력 많은 안개·2단 이상만). 11-24 귀여운 보스전 동안은 숫자 X(보스 위에 숫자가 겹쳐 「맞히는」 느낌 — 꾸미기 분위기)
    addCombo();
    if (u.slow && r === 'hit' && u.scale > 0.95) { u.scale = Math.max(0.95, u.scale - 0.25); G.shrinkN = (G.shrinkN || 0) + 1; FX.text('작아졌다!', u.x, y + 1.8, u.z, 'word'); FX.ring(u.x, u.z, { r0: 1.6, r1: 0.5, dur: 0.3, color: 0xc39bff, width: 0.2 }); } // 11-24 쎄니 「느림보 안개」: 물감(소리)에 맞을수록 작아짐 1.5 → 1.25 → 1.0 (판정 반지름도 scale 을 따라 같이 줄음)
    if (u.mirror && !mirrorBusy && RULE.mirror && dmg < 50) { // 11-24 모쉬 「거울 안개(되받기)」: 맞힌 소리가 거울에 튕겨 가까운 다른 안개(RULE.mirrorR 안) 하나를 같이 맞힘 — 튕김 체인(규칙: 자리만 봄, 난수 X). 거울→거울로 또 튕기진 않음
      let best = null, bd = TG.dm.ipow((RULE.mirrorR || 6), 2);
      for (const v of TG.F.list) { if (v === u || v.state !== 'live' || v.kind === 'cocoon' || v.kind === 'tick' || v.spawnT < 0.3) continue; const q = TG.dm.ipow((v.x - u.x), 2) + TG.dm.ipow((v.z - u.z), 2); if (q < bd) { bd = q; best = v; } }
      if (best) {
        mirrorBusy = true; G.mirrorChains = (G.mirrorChains || 0) + 1;
        FX.ring(u.x, u.z, { r0: 0.3, r1: 2.0, dur: 0.3, color: 0x9ff4ff, width: 0.2, hdr: 1.2 }); FX.text('튕!', u.x, y + 1.9, u.z, 'echo');
        for (let i = 0; i < 6; i++) { const k = (i + 1) / 7; FX.emit(FX.CELL.sparkle, u.x + (best.x - u.x) * k, y + 0.8, u.z + (best.z - u.z) * k, { vy: 1.5, life: 0.3, size: 0.45, size1: 0, color: [0.9, 2.3, 2.5] }); }
        try { G.hitUnit(best, dmg, u.x, u.z, true, lv, [0.9, 2.3, 2.5]); } finally { mirrorBusy = false; }
      }
    }
    if (!quiet) TG.A.hitSmall();
    if (r === 'convert') {
      FX.popBurst(u.x, 1, u.z, 1.0, [0.8, 2.2, 2.0]);
      FX.text('춤추는 째깍이!', u.x, 2.6, u.z, 'word');
      for (let i = 0; i < 6; i++) FX.emit(FX.CELL.note2, u.x, 1.2, u.z, { vx: TG.fra(-3, 3), vy: TG.fra(3, 6), vz: TG.fra(-3, 3), life: 0.9, size: 0.6, size1: 0.3, color: [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.6, 2.2, 2.0]][i % 3], grav: 6, pop: true });
      TG.A.pop(G.combo, true); TG.A.play('sfx_pick', { rate: 1.5, gain: 0.6 });
      FX.hitstop(HS.convert); FX.shake(0.18); vib('kill');
      if (!u.byBig) addGauge(8);
      G.popped++; G.lastPopT = G.time; G.arrowU = null;
      TG.F.dropNotes(u.x, u.z, 4, 1, !!u.byBig);
      fogGain(u);
    } else if (u.kind === 'clump') { FX.shake(0.05); }
    return r;
  };
  G.hitBoss = function (dmg, x, z, quiet, level) {
    const r = TG.F.damageBoss(dmg);
    if (!r) return;
    const b = TG.F.boss, FX = TG.FX;
    const lv = dmg >= 5 ? 3 : dmg >= 3 ? 2 : dmg >= 2 ? 1 : 0;
    const cute = !!b.cute, cc = cute ? (b.variant === 'tree' ? [2.3, 1.0, 1.5] : [1.6, 1.1, 2.5]) : null; // 11-24 귀여운 보스: 숫자 대신 물감·꽃 방울(「물감 톡!」·「꽃 톡!」 글은 0.5초에 한 번)
    FX.hitSeq(x, 2.4 + TG.fra(-0.5, 0.8), z, Math.min(lv, 1), cute ? cc : [1.4, 1.34, 1.22], cute ? cc : [1.2, 1.17, 1.08]); // 옅은 크림빛, 작게 (보라가 화면에 쌓이지 않게)
    if (cute) { for (let i = 0; i < 3; i++) FX.emit(b.variant === 'tree' ? FX.CELL.flower : FX.CELL.sparkle, x + TG.fra(-0.6, 0.6), 2.2 + TG.fra(0, 1.2), z + TG.fra(-0.6, 0.6), { vy: TG.fra(1, 2.5), life: 0.5, size: 0.5, size1: 0.1, color: cc, rot: 0, vrot: 4, pop: true }); G.decoN = (G.decoN || 0) + 1;
      if (G.decoWordT == null || G.time - G.decoWordT >= 0.5) { G.decoWordT = G.time; FX.text(RULE.boss.word || '톡!', b.x, 4.6 * b.scale + 0.6 + (b.floatY || 0), b.z, 'word'); } }
    else FX.dmg('boss', Math.round(dmg * 120), b.x, 4.6 * b.scale + 0.6, b.z, lv);
    addCombo();
    if (!quiet && r !== 'phase' && r !== 'dead') vib(lv >= 2 ? 'hit2' : 'hit'); // 단계·마지막 명중은 아래 큰 진동만
    if (!quiet) { TG.A.hitSmall(); TG.A.syn('thud', { lv: Math.min(lv, 2) }); if (G.hsCd <= 0) { FX.hitstop(lv >= 2 ? HS.boss2 : HS.boss); G.hsCd = HS.cd; P().kick(1.4); FX.shake(lv >= 2 ? 0.16 : 0.08); } } // 11-25 타격감: 보스 맞힘 50/84ms + 반동 + 살짝 흔들림 + 퍽
    if (r === 'phase') {
      FX.hitstop(100); FX.shake(0.55); FX.punch(0.06); TG.R.bloomPulse = 0.12; vib('bossPhase');
      FX.popBurst(b.x, 2.5, b.z, 2.0, [1.3, 1.26, 1.16]); FX.ring(b.x, b.z, { r0: 1, r1: 8, dur: 0.5, color: 0xfff3d6, width: 0.1, alpha: 0.7, hdr: 1.1 });
      if (cute) { FX.text(b.variant === 'tree' ? '꽃이 피었어요!' : '보라로 물들었어요!', b.x, 5 + (b.floatY || 0), b.z, 'cheer'); SSEL('cheer', b.variant === 'tree' ? '나무가 꿈틀! 조금 더 꾸며 주자!' : '먹구름이 살짝 웃었어! 더 꾸며 주자!', 2.4); } // 귀여운 보스: 작아지는 게 아니라 예뻐지는 중
      else { FX.text('작아졌어요!', b.x, 5, b.z, 'word'); SSEL('cheer', '작아졌다! 그대로 계속 가!', 2.4); }
      TG.A.syn('bossPhase'); TG.A.pop(0, true);
      TG.F.dropNotes(b.x, b.z, 8, 1.6);
    } else if (r === 'dead') {
      // 마지막 명중 → 0.4초 멈춤 → (fogs.js) 크게 부풂 → 큰 퐁
      if (cute) { FX.hitstop(120); FX.shake(0.2); TG.H.showBanner(RULE.boss.friendWord || '친구가 됐어요!', RULE.boss.friendSub || '', 'gold', 1.6); G.friendWord = RULE.boss.friendWord || '친구가 됐어요!'; } else { FX.hitstop(400); FX.shake(0.5); } // 귀여운 보스: 마지막 꾸미기는 살짝만 + 「친구가 됐어요!」 띠(확대 연출 말풍선과 안 겹치게 여기서 먼저)
      TG.A.duck(0.2, 2.2); TG.A.stopBgm(0.5); vib('bossLast');
      P().noHurt = 9;
    }
  };

  // 안개가 터질 때 (fogs.js 에서 부름)
  G.onPop = function (u) {
    const FX = TG.FX, big = u.kind === 'clump';
    const y = u.y + (big ? 0.7 : 0.1);
    FX.popBurst(u.x, y, u.z, big ? 1.8 : 1, u.kind === 'echo' ? [0.8, 1.2, 2.0] : null);
    for (let i = 0; i < (big ? 4 : 2); i++) FX.emit(i % 2 ? FX.CELL.note : FX.CELL.note2, u.x, y + 0.3, u.z, { vx: TG.fra(-2.5, 2.5), vy: TG.fra(4, 6.5), vz: TG.fra(-2.5, 2.5), life: 0.8, size: 0.55, size1: 0.3, color: [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.7, 1.9, 2.4]][(TG.fr() * 3) | 0], grav: 9, pop: true, vrot: TG.fra(-3, 3), rot: 0 });
    TG.A.pop(G.combo, big);
    vib(big ? 'killBig' : 'kill');
    if (big) { FX.hitstop(HS.popBig); FX.shake(0.22); FX.punch(0.025); FX.text('퐁!', u.x, y + 1.6, u.z, 'pop'); }
    else if (u.byBig && G.combo > 0 && G.combo % 10 === 0) FX.text('퐁!', u.x, y + 1.2, u.z, 'pop');
    G.popped++;
    if (u.seed) { G.seedPops = (G.seedPops || 0) + 1; FX.text('열매 익었다!', u.x, y + 1.7, u.z, 'cheer'); for (let i = 0; i < 5; i++) FX.emit(FX.CELL.heart, u.x, y + 0.4, u.z, { vx: TG.fra(-2, 2), vy: TG.fra(3, 5.5), vz: TG.fra(-2, 2), life: 0.8, size: 0.5, size1: 0.2, color: [2.4, 0.7, 0.8], grav: 7, rot: 0, pop: true }); TG.FL.add(u.x, u.z, false); TG.A.play('sfx_pick', { rate: 1.6, gain: 0.5 }); } // 11-24 베리 「씨앗 안개」 퐁 → 열매 익음 + 꽃 자국(밟으면 조금 회복 — 응원 「버티게」)
    if (u.bub && RULE.bubble) resBubblePop(u);
    if (u.coil && RULE.coil) resCoilPop(u); // 12-06 ANNACONDA 고리 안개 퐁 → 둘레 안개 쏙 모음 // 11-28 LOKI 말풍선 안개 퐁 → 둘레 3.5 안개 깜짝 점프(멈춤)
    if (u.dark) { G.darkPops = (G.darkPops || 0) + 1; FX.text('불 켜졌다!', u.x, y + 1.9, u.z, 'cheer'); FX.ring(u.x, u.z, { r0: 0.5, r1: 6, dur: 0.6, color: 0x9ff4ff, width: 0.25, hdr: 1.3, alpha: 0.8 }); TG.R.bloomPulse = Math.max(TG.R.bloomPulse || 0, 0.3); TG.A.play('sfx_pick', { rate: 1.3, gain: 0.5 }); } // 11-24 모쉬 깜깜 안개 퐁 → 불 켜짐(그림)
    if (!u.byBig && !big && G.hsCd <= 0) { FX.hitstop(HS.pop); G.hsCd = HS.cdPop; } // 11-25 타격감: 평타로 퐁 날 때도 50ms(큰 소리 연쇄 퐁은 X — 화면이 끊기지 않게)
    if (!u.byBig) addGauge(big ? 8 : u.kind === 'echo' ? 6 : 4);
    G.lastPopT = G.time; G.arrowU = null; // 11-16 남은 안개 화살표: 터뜨리면 시계 다시
    TG.F.dropNotes(u.x, u.z, big ? 3 : u.kind === 'echo' ? 2 : 1, 1, !!u.byBig);
    if (big) { // 작은 방울 2개가 서로 반대 방향으로 튀어 나감
      const a = TG.sr() * 6.283;
      for (let i = 0; i < 2; i++) {
        const b = a + i * Math.PI;
        const v = TG.F.spawn('bubble', u.x + TG.dm.cos(b) * 0.7, u.z + TG.dm.sin(b) * 0.7, { vx: TG.dm.cos(b) * 7, vz: TG.dm.sin(b) * 7, small: true });
        if (v) { v.spawnT = 0.25; v.y = 0.8; v.byBig = u.byBig; if (G.floorDone) G.after(20, () => { if (v.state === 'live') { v.byBig = true; v.state = 'dying'; v.dieT = 0; } }); }
      }
    }
    fogGain(u);
  };
  // 안개에 닿음: 「소리 크기」 1칸 줄고 「뽀잉」
  G.onHurt = function (src, res) {
    const FX = TG.FX, p = P();
    { const k = src && src.kind ? src.kind : src === TG.F.boss ? 'boss' : '?'; (G.hurtBy || (G.hurtBy = {}))[k] = (G.hurtBy[k] || 0) + 1; } // 시험용 셈(무엇에 맞았나) — api.state().hurtBy
    if (res === 'coat') return; // 12-06 데타 「장난 우비」가 막음(그림·글은 js/heroes4.js H4.coat)
    if (res === 'shield') {
      TG.A.syn('shield'); FX.shake(0.12); vib('shield');
      FX.text('보호 방울 톡!', p.x, 3.6, p.z, 'word');
      FX.ring(p.x, p.z, { r0: 0.6, r1: 3, dur: 0.4, color: 0x8fdcff, width: 0.3 });
      return;
    }
    if (res === 'guard') { // 11-25 톱니 레벨 「보호」(player.js hurt): 이번 닿음은 칸이 안 줄음 — 황동빛 톡
      TG.A.syn('shield'); FX.shake(0.1); vib('shield');
      FX.text('보호!', p.x, 3.6, p.z, 'word');
      FX.ring(p.x, p.z, { r0: 0.6, r1: 2.6, dur: 0.35, color: 0xffd23f, width: 0.28 });
      G.guards = (G.guards | 0) + 1;
      return;
    }
    TG.A.syn('boing'); TG.A.play('sfx_bonk', { gain: 0.45, rate: TG.fra(0.95, 1.1) });
    FX.shake(0.32); FX.hitstop(50); vib(p.hp <= 0 ? 'covered' : 'hurt');
    FX.text('뽀잉!', p.x, 3.6, p.z, 'boing');
    for (let i = 0; i < 5; i++) FX.emit(FX.CELL.star, p.x, 1.6, p.z, { vx: TG.fra(-3, 3), vy: TG.fra(2, 5), vz: TG.fra(-3, 3), life: 0.45, size: 0.4, size1: 0.1, color: [2.2, 2.2, 2.2], grav: 8, pop: true });
    G.combo = 0; G.hurts++;
    if (p.hp <= 0 && TG.C.tryRevive && TG.C.tryRevive(p)) { // 11-18 「다시 일어나기」 카드(요청 3): 바로 안 일어남 — 쓰러진 채 reviveDown 초 카운트(reviveTick) 뒤 소리 크기 1칸으로(순위 모드엔 카드가 안 나옴)
      G.revived = true; G.reviveT = TG.C.NUM.reviveDown; G.pendingCards = Math.max(0, G.pendingCards); G.fireOn = false;
      p.setRest(true); p.noHurt = Math.max(p.noHurt, 0.2); p.inv = Math.max(p.inv, 0.2);
      TG.H.reviveCount(Math.ceil(G.reviveT)); SSEL('surprise', '앗! 잠깐만, 다시 일어날게!', 2.4);
      TG.A.syn('covered'); TG.A.duck(0.3, 1.2);
      for (let i = 0; i < 10; i++) FX.emit(FX.CELL.sparkle, p.x + TG.fra(-1, 1), 0.4 + TG.fra(0, 1.2), p.z + TG.fra(-1, 1), { vy: TG.fra(1, 3), life: 0.6, size: 0.4, size1: 0, color: [1.4, 2.5, 1.0] });
      return;
    }
    if (p.hp <= 0) toCovered();
    else if (p.hp === 1 && p.maxHp > 1) { SSEL('surprise', '앗, 한 칸 남았어! 조심조심~', 2.4); if (TG.PET) TG.PET.onHp1(); } // 11-30 꼬마 쎌 펫: 「힘내!」 + 2초 이동 +10%(규칙)
  };
  G.onPick = function (n) {
    const nk = TG.C && TG.C.noteK ? TG.C.noteK() : 1; // 11-18 「음표 두 배」: 뽑은 뒤 10/15/20초 음표 가치 2배(음표 수·게이지·레벨 음표)
    G.notes += nk; if (nk > 1) TG.C.noteX2N++;
    TG.A.pick();
    TG.FX.emit(TG.FX.CELL.glow, n.x, n.y, n.z, { life: 0.15, size: 0.8 * nk, size1: 1.4 * nk, color: nk > 1 ? [2.4, 2.0, 0.5] : [2.0, 1.7, 0.6], alpha: 0.45 });
    if (!n.noGauge) addGauge(1.5 * nk);
    // 음표 → 소리 게이지(레벨)
    G.xp += nk;
    if (G.xp >= G.xpNeed) { G.xp -= G.xpNeed; G.level++; G.xpNeed = XP0 + XP_STEP * (G.level - 1); G.pendingCards++; }
  };
  // 안개 고치가 풀림: 주민 「고마워요!」 + 음표
  G.onRescue = function (u) {
    const FX = TG.FX;
    G.rescued++;
    FX.popBurst(u.x, 1.2, u.z, 2.0); FX.shake(0.1); vib('rescue');
    FX.ring(u.x, u.z, { r0: 0.5, r1: 4, dur: 0.5, color: 0xffe07a, width: 0.25 });
    for (let i = 0; i < 10; i++) FX.emit(i % 2 ? FX.CELL.heart : FX.CELL.sparkle, u.x + TG.fra(-0.8, 0.8), 1.4, u.z + TG.fra(-0.8, 0.8), { vx: TG.fra(-2, 2), vy: TG.fra(2, 5), vz: TG.fra(-2, 2), life: 0.9, size: 0.5, size1: 0.15, color: i % 2 ? [2.3, 0.8, 0.9] : [2.4, 2.1, 1.0], grav: 4, rot: 0, pop: true });
    FX.text('고마워요!', u.x, 3.6, u.z, 'thanks');
    TG.A.syn('rescue');
    TG.F.dropNotes(u.x, u.z, 6, 1.3);
  };
  G.bossName = () => DUNGEON.bossName || '큰 침묵 안개'; // 11-24 HUD 게이지 이름(귀여운 보스)
  G.onNudge = function (b) { G.nudgeN = (G.nudgeN || 0) + 1; }; // 11-24 귀여운 보스에 닿음(살짝 밀림) 셈 — 시험용
  G.onBossPop = function (b) {
    const FX = TG.FX;
    if (b.friend) { // 11-24 귀여운 보스(쎄니·베리, v8 11쪽): 퐁 대신 「친구가 됐어요!」 — 먹구름은 웃는 구름 + 미러볼 반짝, 큰 나무는 기지개 + 열매 전부 익음. 큰 폭발·큰 흔들림 X, 보스는 남아서 같이 춤
      const tree = b.variant === 'tree', cfg = RULE.boss || {};
      FX.hitstop(60); FX.shake(0.25); TG.R.bloomPulse = 0.5; vib('bossPhase'); G.friendN = (G.friendN || 0) + 1;
      TG.A.play('sfx_big', { gain: 0.5, rate: 1.25 }); TG.A.syn('rescue'); TG.A.play('sfx_pick', { rate: 1.4, gain: 0.8 });
      SSEL('cheer', tree ? '열매가 전부 익었다! 고마워, 큰 나무!' : '미러볼이 웃었다! 댄스홀 반짝!', 3.0);
      const by = 2.4 + (b.floatY || 0);
      for (let i = 0; i < 3; i++) FX.ring(b.x, b.z, { r0: 1, r1: 12 + i * 3, dur: 0.8 + i * 0.15, color: tree ? [0xff9ccb, 0xffe36b, 0xcdebb0][i] : [0xc39bff, 0xffffff, 0xff9ccb][i], width: 0.14, delay: i * 0.12 });
      if (tree) { for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283 + TG.fr() * 0.3, r = TG.fra(1.5, 4.2); FX.emit(i % 2 ? FX.CELL.heart : FX.CELL.flower, b.x + TG.dm.cos(a) * r, by + TG.fra(0.5, 3.2), b.z + TG.dm.sin(a) * r, { vx: TG.dm.cos(a) * 1.2, vy: TG.fra(-0.5, 1.5), vz: TG.dm.sin(a) * 1.2, life: TG.fra(1.4, 2.2), size: TG.fra(0.6, 0.9), size1: 0.5, color: i % 2 ? [2.4, 0.7, 0.8] : [2.3, 1.2, 1.6], grav: 1.5, drag: 0.8, vrot: TG.fra(-2, 2), rot: 0, pop: true }); } } // 열매 톡톡 익음
      else { for (let i = 0; i < 60; i++) { const a = TG.fr() * 6.283, r = TG.fra(0.5, 6); FX.emit(i % 3 ? FX.CELL.sparkle : FX.CELL.star, b.x + TG.dm.cos(a) * r, by + TG.fra(-1, 3), b.z + TG.dm.sin(a) * r, { vy: TG.fra(0.5, 2.5), life: TG.fra(0.8, 1.6), size: 0.6, size1: 0, color: i % 2 ? [2.4, 2.3, 2.5] : [1.9, 1.3, 2.7], rot: 0, vrot: 5 }); } } // 미러볼 켜짐 반짝
      TG.F.list.forEach((u, i) => { if (u.kind === 'tick') { if (u.state === 'live') { u.state = 'dance'; u.danceT = 0; } return; } if (u.state === 'live' && u.kind !== 'cocoon') { u.byBig = true; G.after(6 + i * 2, () => { if (u.state === 'live') { u.state = 'dying'; u.dieT = 0; } }); } });
      TG.F.zone.on = false;
      endBoss(b); // 11-30 퐁 순간 결과 찍기·톱니 지급 → 톱니 줍기(또는 지금처럼 음표 + 확대 연출)
      try { localStorage.setItem('tg_slice_boss', '1'); } catch (e) { /* 무시 */ }
      return;
    }
    FX.hitstop(130); FX.shake(0.9); FX.punch(0.09); TG.R.bloomPulse = 0.4; vib('bossPop');
    TG.A.play('sfx_bossend', { gain: 1 }); TG.A.boom();
    FX.popBurst(b.x, 2.4, b.z, 4);
    for (let i = 0; i < 3; i++) FX.ring(b.x, b.z, { r0: 1, r1: 16 + i * 4, dur: 0.9 + i * 0.15, color: [0xffd966, 0xff8a5b, 0xffffff][i], width: 0.16, delay: i * 0.12 });
    FX.ring(b.x, b.z, { wall: true, r0: 2, r1: 14, dur: 0.8, color: 0xffd966, h: 2.2, alpha: 0.5, hdr: 1 });
    // 노래 조각(음표) 수십 개가 사방으로 흩어져 마을로 돌아감
    const cols = [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.7, 1.9, 2.4], [1.9, 0.8, 2.2], [0.8, 2.2, 0.9]];
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 6.283 + TG.fr() * 0.2, sp = TG.fra(7, 15);
      FX.emit([FX.CELL.note, FX.CELL.note2, FX.CELL.flower][i % 3], b.x, 2.5, b.z, { vx: TG.dm.cos(a) * sp, vy: TG.fra(6, 12), vz: TG.dm.sin(a) * sp, life: TG.fra(1.6, 2.4), size: TG.fra(0.7, 1.1), size1: 0.5, color: cols[i % 5], grav: 5, drag: 0.4, vrot: TG.fra(-3, 3), rot: 0, pop: true });
    }
    for (let i = 0; i < 40; i++) FX.emit(FX.CELL.sparkle, b.x + TG.fra(-3, 3), TG.fra(1, 4), b.z + TG.fra(-3, 3), { vy: TG.fra(1, 4), life: TG.fra(0.6, 1.2), size: 0.6, size1: 0, color: [2.4, 2.2, 1.4] });
    // 남은 안개도 모두 퐁, 째깍이는 춤
    TG.F.list.forEach((u, i) => {
      if (u.kind === 'tick') { if (u.state === 'live') { u.state = 'dance'; u.danceT = 0; } return; }
      if (u.state === 'live' && u.kind !== 'cocoon') { u.byBig = true; G.after(6 + i * 2, () => { if (u.state === 'live') { u.state = 'dying'; u.dieT = 0; } }); }
    });
    TG.F.zone.on = false;
    endBoss(b); // 11-30 퐁 순간 결과 찍기·톱니 지급 → 톱니 줍기(또는 지금처럼 음표 + 확대 연출)
    try { localStorage.setItem('tg_slice_boss', '1'); } catch (e) { /* 무시 */ }
  };

  // ── 11-30 보스 톱니 줍기(능력별_20261130 회의 안건 2, 대표 「추천대로」) ──
  //  ① 퐁 순간 결과(시간·해시·음표·퐁 수…)를 G.snap 에 찍음 → 그 뒤 걸음은 기록·해시에 안 넣음(줍는 움직임이 아이마다 달라도 같은 결과·같은 기록)
  //  ② 같은 순간 톱니·도장·카드 지급(지갑 저장) → 앱을 닫아도 안 잃음. 받는 양은 지금과 똑같음(W.payout 그대로)
  //  ③ 받은 개수만큼 톱니 조각을 뿌림(음표 16개 대신, js/loot.js) → loot 단계: 게임 시간 4초 또는 실제 시계 5초 중 먼저 · 다 주우면 끝 · 톡 = 다 모으기 → 끝 포즈 1.5초 → 결과
  //  줍기 없음: 끝까지 모드(톱니 안 주는 모드라 뿌리면 가짜)·연습 첫 판·봇·기록 재생(바로 건너뜀)·단계 없는 던전 → 지금처럼 음표 + 확대 연출(끝까지 모드 1.5초)
  const NO_LOOT = new URLSearchParams(location.search).get('loot') === '0';
  function endBoss(b) {
    G.clear = true; G.endT = 0; G.hemiT = 1.5;
    G.snap = { time: G.time, tick: G.tick, hash: G.hash, notes: G.notes, popped: G.popped, combo: G.maxCombo, level: G.level, hurts: G.hurts, cards: G.cardN, rescued: G.rescued, floor: G.floor };
    const pay = payClear();
    const pg = G.paid && G.paid.gear && G.paid.gear.pet && TG.PET ? G.paid.gear.pet : null, pv = pg ? TG.PET.vis.pos() : null; // 11-30 펫 +25% 몫 = 펫 자리에서 다른 색 조각
    if (pay && TG.LOOT && !NO_LOOT && TG.LOOT.spawn(pay, b.x, b.z, pg ? { obj: pg, x: pv.x, z: pv.z, y: pv.y, col: TG.PET.INFO[G.paid.gear.petId] ? TG.PET.INFO[G.paid.gear.petId].col : null } : null) > 0) { startLoot(); return; } // ?loot=0 = 줍기 연출만 끔(시험용 — 지급은 그대로 퐁 순간)
    TG.F.dropNotes(b.x, b.z, 16, 2, true);
    G.phase = 'bossEnd';
    startCloseup();
  }
  // 깬 판 지급(전에 finish 에 있던 것을 퐁 순간으로). 돌려줌 = 뿌릴 등급별 개수(없으면 null)
  function payClear() {
    G.paid = null;
    if (G.replay || G.bot || G.tutRun || G.rankMode || !TG.DN.hasLevels(DUNGEON.id)) return null;
    const net = G.netRun && TG.net && TG.net.active() ? G.netRun : null;
    if (net) { // 서버 판(보통 모드): 톱니는 서버가 검산 뒤 줌 → 같은 표로 계산한 예상 개수만 뿌림(지갑 그대로, 결과 화면은 지금처럼 「확인 중」)
      if (!TG.W || !TG.LOOT) return null;
      return TG.LOOT.fromPayout(TG.W.payout({ lv: LV, dun: DUNGEON.id, box: false }, true)); // 서버 판은 펫 효능 0(js/pet.js — 서버가 아직 펫을 모름)
    }
    const ci = TG.DN.markClear(DUNGEON.id, LV); G.clearInfo = ci;
    const stamp = { first: ci.first, next: ci.next, nextName: ci.next ? TG.LEVELS[ci.next].name : null, box: ci.boxNew ? TG.LEVELS[LV].box : null, gear: TG.LEVELS[LV].gear };
    const gear = TG.W ? TG.W.payout({ lv: LV, dun: DUNGEON.id, box: ci.boxNew, pet: TG.PET ? TG.PET.endTag() : null }) : null; // 11-30 펫 +25%(판 톱니만·8판 안·소수 몫 모으기)
    const card = TG.K ? TG.K.award({ dun: DUNGEON.id, lv: LV, box: ci.boxNew && !!TG.LEVELS[LV].boxCard, dupGear: TG.PET ? TG.PET.dupTag() : false }) : null;
    G.paid = { stamp, gear, card };
    return gear && TG.LOOT ? TG.LOOT.fromPayout(gear) : null;
  }
  function startLoot() {
    const L = TG.LOOT;
    G.phase = 'loot'; G.loot = { t: 0, r0: performance.now(), vac: false, tap: false, sndT: 0, n0: L.list.length, total: L.total, why: null };
    G.after(14, () => { TG.FX.trauma = 0; });
    if (DUNGEON.music.end) G.after(12, () => { if (G.phase === 'loot' || G.cu) TG.A.play(DUNGEON.music.end, { gain: 0.8 }); });
    else G.after(12, () => { if (G.phase === 'loot' || G.cu) TG.A.bgm('bgm_win', 0.25, false); });
    vib('rescue'); // 진동은 쏟아질 때 한 번만(조각마다 X)
    SSEL('cheer', '톱니가 쏟아졌어! 주워 봐~ 안 주워도 다 네 거야!', 3.4);
    if (TG.H.lootShow) TG.H.lootShow(true, 0, L.total, false, lootPet());
  }
  const lootPet = () => { const L = TG.LOOT; return L && L.petTotal > 0 && G.pet && TG.PET ? { got: L.petGot, total: L.petTotal, name: TG.PET.INFO[G.pet.id].name, col: L.petCol } : null; }; // 11-30 「쎌이 챙겨 온 +N」
  G.lootTap = function () { if (G.phase === 'loot' && G.loot) G.loot.tap = true; }; // 화면 톡·「다 모으기」·Enter/Space = 0.6초에 전부 빨려옴
  G.lootClock = () => performance.now(); // 실제 시계(시험에서 바꿔 끼울 수 있음)
  function updateLoot(dt) {
    const c = G.loot, L = TG.LOOT, p = P(); if (!c) return;
    c.t += dt; p.noHurt = 9;
    const real = (G.lootClock() - c.r0) / 1000;
    if (!c.vac && (c.tap || c.t >= L.DUR || real >= L.REAL)) { c.vac = true; c.vacT = c.t; c.vacReal = real; c.why = c.tap ? 'tap' : c.t >= L.DUR ? 'game' : 'real'; }
    let got = L.sim(dt, p.x, p.z, c.vac);
    if (c.vac && L.list.length && real >= L.REAL + 1) { got = got.concat(L.list.slice()); for (const n of L.list) { L.got += n.v; if (n.pet) L.petGot += n.v; L.gotV[n.g] = (L.gotV[n.g] || 0) + n.v; } L.list.length = 0; } // 아주 느린 폰: 5초 + 1초 넘으면 남은 것 바로
    if (got.length) {
      for (const n of got) for (let i = 0; i < (n.v > 1 ? 6 : 3); i++) TG.FX.emit(TG.FX.CELL.sparkle, p.x + TG.fra(-0.4, 0.4), 1.2 + TG.fra(0, 0.8), p.z + TG.fra(-0.4, 0.4), { vy: TG.fra(1, 3), life: 0.4, size: 0.4, size1: 0, color: [2.4, 2.0, 0.7] });
      if (c.sndT <= 0) { TG.A.play('sfx_pick', { rate: 1.2 + Math.min(0.6, (L.got / Math.max(1, L.total)) * 0.6), gain: 0.55 }); c.sndT = 0.12; } // 줍는 소리는 묶어서(0.12초에 한 번)
      if (TG.H.lootShow) TG.H.lootShow(true, L.got, L.total, false, lootPet());
    }
    c.sndT -= dt;
    if (!L.list.length) { // 다 모음 → 끝 포즈 1.5초 → 결과
      const lp = lootPet();
      G.lootInfo = { t: +c.t.toFixed(3), real: +real.toFixed(3), why: c.why || 'all', vacT: c.vacT == null ? null : +c.vacT.toFixed(3), vacReal: c.vacReal == null ? null : +c.vacReal.toFixed(3), pieces: c.n0, total: c.total, got: L.got, petGot: L.petGot, petTotal: L.petTotal };
      G.loot = null; L.clear();
      if (TG.H.lootShow) TG.H.lootShow(true, G.lootInfo.got, G.lootInfo.total, true, lp);
      G.phase = 'bossEnd'; G.endT = 0;
      startCloseup(CU_DUR.pose, true);
    }
  }

  // ── 11-24 던전 끝 확대 연출(공통 틀): 카메라가 내 캐릭터로 다가감(updateCamera) + CHEER 걸음 + 쎌/주민 + 건너뛰기 → finish(true) ──
  function startCloseup(durOv, afterLoot) { // 11-30 afterLoot = 톱니 줍기 뒤 끝 포즈(음악은 쏟아질 때 이미 나옴)
    const home = DUNGEON.owner === TG.heroId;
    G.cu = { t: 0, dur: durOv || (G.rankMode ? CU_DUR.rank : CU_DUR.normal), skip: false, steps: CHEER[TG.heroId] || CHEER.def, done: 0, home, yaw: 0.35, loot: !!afterLoot };
    G.after(14, () => { TG.FX.trauma = 0; }); // 퐁 순간 흔들림만 두고 확대 중엔 카메라만 움직임(흔들림 0)
    if (afterLoot) { /* 음악은 startLoot 에서 */ }
    else if (DUNGEON.music.end) G.after(12, () => { if (G.cu) TG.A.play(DUNGEON.music.end, { gain: 0.8 }); }); // 세포: 체조 음악 끝 2박(sfx_gym 토막)
    else G.after(12, () => { if (G.cu) TG.A.bgm('bgm_win', 0.25, false); });
    if (home) SSEL('cheer', (DUNGEON.owner === 'sseni' || DUNGEON.owner === 'berri' ? '꼬마 쎌도 ' : '쎌도 ') + '같이 춤! 야호!', G.cu.dur + 0.3); // 홈 던전: 쎌(아이 던전은 꼬마 쎌)이 옆에서 같이 춤
    else SSEL('cheer', DUNGEON.owner ? DUNGEON.ownerName + ' 던전 친구들이 손을 흔들어!' : '해냈다! 너 최고야!', G.cu.dur + 0.3);
    if (DUNGEON.res && DUNGEON.owner && !home) { TG.H.resSay(DUNGEON.owner, DUNGEON.ownerName, DUNGEON.cheer || '', true, G.cu.dur + 0.6, DUNGEON.color); if (TG.RES) TG.RES.show(DUNGEON.owner, 'cheer', P()); } // 12-01: 내가 그 던전 주인(포이·로키·킬라톤으로 플레이)이면 주인 3D·초상 안 나옴(같은 사람 둘 X) // 11-28 주민 던전: 끝 확대 때 주인이 옆에서 같이 환호(초상 + 3D)
    document.body.classList.add('closeup'); TG.H.cuSkip(true);
    P().cuPose = null;
  }
  function closeupStep(name) {
    const p = P(), FX = TG.FX;
    if (name === 'cheer') { p.act.cheer.reset(); p.act.cheer.setEffectiveWeight(1); p.act.cheer.fadeIn(0.08); p.act.cheer.play(); p.cheerT = 0; p.cheerOut = false; TG.H.say('야호!', (G.cu ? G.cu.dur : 3) + 0.2); confetti(p, 14); } // 「야호!」는 머리 위 말풍선(화면 글, hud.js H.say) — 3D 글은 머리·확성기 뒤에 가려 안 보였음(검수 지적)
    else if (name === 'jump') { p.bigJump(() => { FX.ring(p.x, p.z, { r0: 0.4, r1: 2.6, dur: 0.4, color: 0xfff3d6, width: 0.16 }); FX.dust(p.x, p.z, 8, 1.0); TG.A.play('sfx_bonk', { rate: 1.2, gain: 0.5 }); confetti(p, 8); }); }
    else if (name === 'pose') { p.cuPose = null; idleHold(p, false); if (!p.playSpecial('victory')) { p.act.cheer.reset(); p.act.cheer.setEffectiveWeight(1); p.act.cheer.play(); p.cheerT = 0; } TG.R.bloomPulse = 0.25; confetti(p, 10); }
    // 11-24 허조교·모쉬 확대 동작(뼈 덧칠 — player.js cuPose, 그림만). 끝 효과음은 던전표 music.end(startCloseup 12걸음 뒤)
    else if (name === 'helmet') { idleHold(p, true); p.cuPose = { name: 'helmet', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.22 }; TG.H.say('헬멧 고쳐 쓰고…', 0.9); }
    else if (name === 'salute') { idleHold(p, true); p.cuPose = { name: 'salute', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.4 }; TG.H.say('경례!', (G.cu ? G.cu.dur : 3) * 0.4 + 0.2); confetti(p, 12); TG.A.play('sfx_bonk', { rate: 1.6, gain: 0.3 }); }
    else if (name === 'thumb') { idleHold(p, true); p.cuPose = { name: 'thumb', t: 0, dur: 9 }; TG.H.say('엄지 척!', (G.cu ? G.cu.dur : 3) * 0.25 + 0.2); TG.R.bloomPulse = 0.25; confetti(p, 10); }
    else if (name === 'star') { if (p.face) p.face('stareyes', (G.cu ? G.cu.dur : 3) + 0.5); if (p.faceFlash) p.faceFlash(1.2); TG.R.bloomPulse = 0.3; }
    else if (name === 'dj') { idleHold(p, true); p.cuPose = { name: 'dj', t: 0, dur: 9 }; TG.H.say('DJ 모쉬!', (G.cu ? G.cu.dur : 3) * 0.74 + 0.2); confetti(p, 14); }
    // 11-24 쎄니·베리 확대 동작(어린이 — 밝고 귀엽게, 뼈 덧칠 player.js cuPose)
    else if (name === 'spin') { if (G.cu) G.cu.spin = { t: 0, dur: Math.max(0.4, G.cu.dur * 0.28) }; TG.H.say('빙글~', (G.cu ? G.cu.dur : 3) * 0.3 + 0.1); for (let i = 0; i < 10; i++) FX.emit(FX.CELL.star, p.x + TG.fra(-1, 1), 1.2 + TG.fra(0, 1.5), p.z + TG.fra(-1, 1), { vy: TG.fra(1.5, 3), life: 0.6, size: 0.45, size1: 0.1, color: [1.8, 1.2, 2.6], rot: 0, vrot: 5, pop: true }); }
    else if (name === 'starhand') { idleHold(p, true); p.cuPose = { name: 'starhand', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.42 }; TG.H.say('별빛 톡톡!', (G.cu ? G.cu.dur : 3) * 0.42 + 0.2); G.cuStarT = 0; }
    else if (name === 'vee') { idleHold(p, true); p.cuPose = { name: 'vee', t: 0, dur: 9 }; TG.H.say('브이!', (G.cu ? G.cu.dur : 3) * 0.28 + 0.6); TG.R.bloomPulse = 0.25; confetti(p, 12); }
    else if (name === 'shake') { idleHold(p, true); p.cuPose = { name: 'shake', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.4 }; TG.H.say('샤카샤카!', (G.cu ? G.cu.dur : 3) * 0.4 + 0.6); confetti(p, 10); }
    else if (name === 'petals') { p.cuPose = null; idleHold(p, false); if (!p.playSpecial('victory')) { p.act.cheer.reset(); p.act.cheer.setEffectiveWeight(1); p.act.cheer.play(); p.cheerT = 0; } TG.H.say('꽃잎 날려라~', (G.cu ? G.cu.dur : 3) * 0.32 + 0.6); TG.R.bloomPulse = 0.25;
      for (let i = 0; i < 26; i++) { FX.emit(i % 3 ? FX.CELL.flower : FX.CELL.heart, p.x + TG.fra(-2.2, 2.2), 3.2 + TG.fra(0, 2.4), p.z + TG.fra(-1.5, 1.5), { vx: TG.fra(-0.8, 0.8), vy: TG.fra(-1.2, -0.3), vz: TG.fra(-0.5, 0.5), life: TG.fra(1.2, 2.0), size: TG.fra(0.5, 0.8), size1: 0.3, color: [[2.3, 1.0, 1.5], [2.4, 1.6, 1.9], [2.0, 1.2, 2.2]][i % 3], grav: 0.6, drag: 1.5, vrot: TG.fra(-3, 3), rot: TG.fra(-0.5, 0.5), pop: true }); G.cuPetals = (G.cuPetals || 0) + 1; } }
  }
  // 11-24 덧칠 동작(경례·DJ 등) 동안 기본 idle 클립을 0초에 멈춤 — 허조교·모쉬 idle 클립이 몸을 좌우로 크게 돌려(두리번) 얼굴이 카메라를 등질 때가 있었음(캡처로 확인). 끝나면 다시 돎
  function idleHold(p, on) { const a = p.act && p.act.idle; if (!a) return; if (on) { a.time = 0; a.paused = true; } else a.paused = false; }
  G.idleHold = idleHold; // 11-25 유니크 연출(js/unique.js)도 같은 방식
  G.pressStar = function () { if (isPlay() && !G.paused && !G.cardOpen && !G.bot) G.inStar = true; };   // 사람 입력만(봇·자동 X) → 다음 걸음 깃발 16384
  G.skipStar = function () { if (G.uq && G.uq.act && !G.uq.act.fired) G.inSkipStar = true; };                 // 연출 건너뛰기 → 깃발 32768
  function confetti(p, n) { const FX = TG.FX, cols = [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.7, 1.9, 2.4], [1.9, 0.8, 2.2]]; for (let i = 0; i < n; i++) FX.emit([FX.CELL.note, FX.CELL.note2, FX.CELL.sparkle][i % 3], p.x + TG.fra(-1.2, 1.2), 1.2 + TG.fra(0, 2.2), p.z + TG.fra(-1.2, 1.2), { vy: TG.fra(2, 4), life: TG.fra(0.6, 1.1), size: 0.5, size1: 0.2, color: cols[i % 4], rot: 0, vrot: TG.fra(-3, 3), pop: true }); }
  function updateCloseup(dt) {
    const c = G.cu, p = P(); if (!c) return;
    c.t += dt; p.noHurt = 9;
    if (c.spin) { // 11-24 쎄니 「한 바퀴 빙글」: yaw 를 한 바퀴 돌림(그림만)
      c.spin.t += dt; const k = Math.min(1, c.spin.t / c.spin.dur), e = k * k * (3 - 2 * k); c.yaw = 0.35 + 6.2832 * e; p.yaw = c.yaw; G.cuSpin = e;
      if (k >= 1) { c.spin = null; c.yaw = 0.35; p.yaw = 0.35; }
    }
    p.tyaw = c.yaw; p.faceLock = 0.3; // 카메라 쪽을 봄(yaw 0 = 카메라 정면, player.js 288)
    if (p.cuPose && p.cuPose.name === 'starhand') { G.cuStarT = (G.cuStarT || 0) + dt; if (G.cuStarT >= 0.09) { G.cuStarT = 0; G.cuStars = (G.cuStars || 0) + 1; const hx = p.x + TG.dm.sin(p.yaw) * 0.55 + TG.dm.cos(p.yaw) * 0.45, hz = p.z + TG.dm.cos(p.yaw) * 0.55 - TG.dm.sin(p.yaw) * 0.45; TG.FX.emit(TG.FX.CELL.star, hx, 1.75 + TG.fra(-0.1, 0.1), hz, { vx: TG.fra(-1.2, 1.2), vy: TG.fra(1.2, 2.6), vz: TG.fra(-0.6, 0.6), life: 0.55, size: 0.42, size1: 0.05, color: [1.9, 1.3, 2.7], rot: 0, vrot: 6, pop: true }); } } // 11-24 쎄니 「별 손짓」: 손끝에서 보라 별 톡톡(그림만)
    while (c.done < c.steps.length && c.steps[c.done][0] * c.dur <= c.t) { closeupStep(c.steps[c.done][1]); c.done++; }
    if (p.cuPose) { p.cuPose.t += dt; if (p.cuPose.t >= p.cuPose.dur) { p.cuPose = null; idleHold(p, false); } }
    if (c.skip || c.t >= c.dur + 0.25) { endCloseup(); finish(true); }
  }
  function endCloseup() { G.cu = null; P().cuPose = null; idleHold(P(), false); document.body.classList.remove('closeup'); TG.H.cuSkip(false); if (TG.RES) TG.RES.hide(); }
  G.skipCloseup = function () { if (G.cu) G.cu.skip = true; };

  function addCombo() {
    G.combo++; G.comboT = 1.2; if (G.combo > G.maxCombo) G.maxCombo = G.combo;
    const ms = { 10: ['좋아요!', 0], 25: ['대단해요!', 1], 50: ['톱니골 최고!', 2] }[G.combo];
    if (ms) { TG.FX.text(ms[0], P().x, 4.3, P().z, 'cheer'); TG.A.cheer(ms[1]); TG.FX.shake(0.06); }
    if (TG.PET) TG.PET.onCombo(G.combo, addGauge); // 11-30 꼬마 쎌 펫: 콤보 10마다 박수 + 게이지 +3(규칙)
  }
  // 큰 소리 게이지: 음표 줍기·안개 터뜨리기로만 참. 쓴 직후(잠금 시간)에는 차지 않음
  G.addGauge = (v) => addGauge(v);
  function addGauge(v) {
    if (G.gaugeLock > 0) return;
    const before = G.gauge;
    G.gauge = Math.min(100, G.gauge + v * G.mod.charge * ((TG.hero && TG.hero.bigChargeK) || 1) * (G.eq && G.eq.rainbow ? 1 + G.eq.rainbow : 1)); // 11-25 카드 1단계 🌈큰 소리 충전(장착 능력치) // bigChargeK: 주인공별 충전 빠르기(11-17 3차 세포 — 층 전체 체조라 느리게)
    if (before < 100 && G.gauge >= 100) { TG.A.syn('bigReady'); TG.FX.text('큰 소리 준비!', P().x, 3.2, P().z, 'word'); }
  }

  // ── 큰 소리 (11-16 대표 2차 지시: 주인공마다 다름, 위력·범위·충전 밸런스는 BIG 표) ──
  //  sefo  'dance'  「세포체조!」   시야 안(반경 R) 안개가 3초 신나게 춤(그동안 나를 못 건드림) → 전부 퐁, 보스는 큰 피해만. 체조 음악 sfx_gym(자리표시, assets/audio 교체 가능)
  //  gunner 'push'  「좌우로 밀착!」 둘레(반경 R) 안개가 바깥으로 밀려 벽까지 날아가 부딪혀 퐁, 체력 많은 안개(뭉치·째깍이)는 피해만(fogs.js u.fly)
  //  moshee 'beam'  「픽셀 빔!」    큐브 머리에서 4방향 빛줄기(길이 R) 1초 → 한 바퀴 반 돌며 범위 안 전부 퐁(wave.js WV.beam)
  //  berri 'flower' 「꽃 피었다!」  꽃잎 원(반경 R)이 퍼지며 퐁 + 회복 1칸 + 꽃잎 보호막 (그대로)
  //  둥근 파동(옛 SEFO 「다 같이 손 머리 위로!」)은 big 이 위 넷 중 하나가 아닐 때만
  const BIG = {
    // 11-17 2차 대표: 체조 음악(sfx_gym, 붐붐 세포런 sefo_gym.m4a 50.30~55.00초 토막 4.7초·−7dB·끝 0.5초 페이드, 159 BPM·박 0.377초)과 대사 「세포와 함께하는 신나는 체조!」(ult_sefo 2.94초, 소리 끝 2.800 — 재측정)가 **같은 걸음에** 시작(voiceAt 0)
    //  → 대사 끝(voiceAt+voiceLen = dur 2.80) 순간 전부 퐁. (1차는 voiceAt 0.45 로 2번째 박에 얹었음 → 대표: 노래가 먼저 나오다 말이 나와 어색) 음악 시작부터 dur 까지 시야 안 안개가 계속 춤(못 다가옴·못 건드림)
    // 11-17 3차 대표: 긴 대사·음악은 그대로(IP 기억) + 범위 「시야 안(R)」 → 그 층 전체 안개(all) 가 춤추고 대사 끝에 전부 퐁, 보스 피해 12→16(보스는 거리 무관). 대신 세포 큰 소리 충전을 늦춤(heroes.js sefo.bigChargeK — 밸런스 표 기록.md 3절)
    dance: { R: 14.5, all: true, voiceAt: 0, voiceLen: 2.80, dur: 2.80, boss: 16, bossR: 16, beat: 0.377, beat0: 0.174 },
    push: { R: 11.5, spd: 26, max: 1.6, dmg: 3, boss: 12 }, // 밀려 나는 빠르기, 최대 비행 초, 체력 많은 안개 피해
    beam: { R: 12.5 },                                   // 보스 피해는 wave.js BEAM.bossDmg(빔이 직접 맞힘)
    flower: { R: 12.5, boss: 12 },
    paint: { R: 10.5, spin: 0.5, bossDmg: 2.5 }, // 12-07 쎄니 상향(게임팀회의_20261206 안건 1 A안): 범위 9.0 → 10.5 · 보스 도트 2 → 2.5 · 물감 구역 끝에 「팡!」(물든 안개 한꺼번에 퐁, 보스 제외 — wave.js zones, 주인공 쎄니 물감에만). 11-17 쎄니 「퍼플팡팡!」: 한 바퀴(spin 초) 돌며 둘레 R 에 물감 → 물감 구역(wave.js WV.mist: 3초 느려짐+도트, 바닥 물감 4초 밟으면 느려짐). (옛) 11-16 밤 쎄니 「퍼플팡팡!」: 넓은 부채꼴(겨눈 쪽 ±half 라디안 ≈ 275° — 처음 ±1.8(206°)은 자동 모드 봇이 뒤쪽 안개에 맞아 보스전 1판 짐 → 넓힘)·반경 R 안 안개가 dur 초 보라로 물들며 작아짐 → 별·반짝이로 퐁. 체력 많은 안개도 퐁(큰 소리 판정 99), 보스는 피해만
  };
  const bigVoice = () => { const h = TG.hero; if (h && h.ult) TG.A.play(h.ult, { gain: 0.95 }); }; // 큰 소리 목소리(assets/audio/<ult>.mp3, 없으면 조용히)
  function bigSound() {
    const p = P();
    if (!(G.phase === 'floor' || G.phase === 'boss') || G.gauge < 100 || p.airborne || p.resting) return false;
    G.gauge = 0; G.gaugeLock = 3.0; // 쓰면 0으로, 3초 동안 다시 차지 않음
    const lv = p.stillLv || 0, pow = 1 + lv * 0.12; // 둘레 링 단계만큼 세짐
    G.stillT = 0;
    TG.H.say(TG.hero.bigSay || '다 같이 손 머리 위로!', 1.8);
    TG.A.duck(0.35, 1.4);
    TG.A.ui(1.2);
    if (TG.hero.big !== 'dance') bigVoice(); // 세포는 착지 뒤 체조 음악 박자에 맞춰(bigDance)
    p.noHurt = Math.max(p.noHurt, 1.6);
    { // 누른 즉시: 버튼 번쩍·발밑 링 2겹·위로 솟는 반짝·모으는 소리 (효과 판정은 착지 때 그대로)
      const FX = TG.FX, c = TG.hero.color || 0xe5352b;
      TG.H.bigFire(); TG.A.charge(3);
      FX.ring(p.x, p.z, { r0: 0.5, r1: 4.2, dur: 0.2, color: 0xffd966, width: 0.3, hdr: 1.5 });
      FX.ring(p.x, p.z, { r0: 3.6, r1: 1.0, dur: 0.42, color: c, width: 0.22, alpha: 0.85 });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; FX.emit(FX.CELL.sparkle, p.x + TG.dm.cos(a) * 1.3, 0.4, p.z + TG.dm.sin(a) * 1.3, { vy: TG.fra(5, 8), life: 0.4, size: 0.55, size1: 0, color: [2.5, 2.0, 0.8] }); }
      FX.punch(0.02); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.12);
    }
    p.bigJump(() => {
      const FX = TG.FX, x = p.x, z = p.z, kind = TG.hero.big;
      if (kind === 'dance') return bigDance(x, z, pow, lv);
      if (kind === 'push') return bigPush(x, z, pow, lv);
      if (kind === 'beam') return bigBeam(x, z, pow, lv);
      if (kind === 'paint') return bigPaint(x, z, pow, lv);
      if (TG.H4 && TG.H4.BIG[kind]) return TG.H4.BIG[kind](x, z, pow, lv, G); // 12-06 주민4플레이: parachute(로건)·star(애나콘다)·sunny(해나)·prank(데타) — js/heroes4.js
      const flower = kind === 'flower', R2 = (flower ? BIG.flower.R : 12.5) * pow, bf = TG.hero.bigFx || {}; // 12-01 킬라톤 'drum' 「둥! 떼창!」 = 옛 둥근 파동 틀 그대로(색·글만 bigFx)
      FX.hitstop(80); FX.shake(flower ? 0.4 : 0.75); FX.punch(flower ? 0.05 : 0.1); TG.R.bloomPulse = 0.32; vib('big');
      TG.A.play('sfx_big', { gain: flower ? 0.6 : 1, rate: flower ? 1.15 : 1 }); if (!flower) TG.A.boom(); else TG.A.syn('rescue');
      if (flower) { // 베리 「꽃 피었다!」: 꽃잎 원이 퍼지며 안개 퐁 + 나(와 보조) 회복 1칸 + 꽃잎 보호막 (아이 안전: 큰 폭발·흔들림 작게)
        FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.65, color: 0xff7fb6, width: 0.12, hdr: 1.4 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.88, dur: 0.7, color: 0xfff0a8, width: 0.1, delay: 0.12, hdr: 1.3, alpha: 0.85 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.76, dur: 0.75, color: 0xff9ccb, width: 0.08, delay: 0.24, hdr: 1.3, alpha: 0.8 });
        FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.96, dur: 0.6, color: 0xff8fc4, h: 1.6, alpha: 0.4, hdr: 1 });
        for (let pI = 0; pI < 8; pI++) for (let j = 0; j < 6; j++) { const a = (pI / 8) * 6.283 + TG.dm.sin(j) * 0.3, rr = (j + 1) / 6; FX.emit(j % 2 ? FX.CELL.flower : FX.CELL.heart, x + TG.dm.cos(a) * 9 * pow * rr, 0.4, z + TG.dm.sin(a) * 9 * pow * rr, { vy: TG.fra(2.5, 5), life: TG.fra(0.8, 1.2), size: TG.fra(0.9, 1.3), size1: 0.3, color: [[2.3, 1.0, 1.5], [2.4, 2.0, 0.9], [2.0, 1.2, 2.2]][(pI + j) % 3], grav: 5, vrot: TG.fra(-3, 3), rot: TG.fra(-0.4, 0.4), pop: true }); }
        if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 1); FX.text('회복!', x + 1.6, 4.6, z, 'heal'); }
        p.shield = Math.max(p.shield, 1); p.glow = 0.8;
        FX.text('꽃잎 보호막!', x - 2.2, 2.6, z, 'word'); // 말풍선(머리 위)·연속 글(4.3)과 안 겹치게 왼쪽 아래
        for (let k = 0; k < 6; k++) TG.FL.add(x + TG.dm.cos(k * 1.047) * 2.6, z + TG.dm.sin(k * 1.047) * 2.6, false); // 둘레에 꽃 자국 여섯
      } else {
        FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.65, color: bf.c || 0xe5352b, width: 0.12, hdr: 1.4 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.88, dur: 0.7, color: bf.c2 || 0xffc23a, width: 0.1, delay: 0.12, hdr: 1.3, alpha: 0.85 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.76, dur: 0.75, color: bf.c3 || 0xff8a5b, width: 0.08, delay: 0.24, hdr: 1.3, alpha: 0.8 });
        FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.96, dur: 0.6, color: bf.c || 0xff6a4a, h: 1.6, alpha: 0.45, hdr: 1 });
        FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.8, dur: 0.7, color: bf.c2 || 0xffd966, h: 1.2, delay: 0.15, alpha: 0.4, hdr: 1 });
        FX.noteFlower(x, z, 9 * pow);
        if (bf.word) { FX.text(bf.word, x, 4.6, z, 'cheer'); TG.A.play('sfx_bonk', { rate: 0.7, gain: 0.6 }); } // 킬라톤: 「둥!」 글 + 낮은 북 소리(그림·소리만)
      }
      FX.dust(x, z, 14, 1.6);
      TG.AS.onBig(x, z, G); // 보조 캐릭터도 함께 (60초에 한 번)
      // 반경 안 안개를 거리 순서로 차례차례 터뜨림 (고치·사람은 대상이 아님)
      for (const u of TG.F.list) {
        if (u.state !== 'live' || u.kind === 'cocoon') continue;
        const d = TG.dm.hypot(u.x - x, u.z - z);
        if (d > R2) continue;
        u.byBig = true;
        G.after(1 + Math.round(d * 2.7), () => { if (u.state === 'live') G.hitUnit(u, 99, x, z, true, 3); });
      }
      const b = TG.F.boss;
      if (b && b.state === 'fight' && TG.dm.hypot(b.x - x, b.z - z) < 15 * pow) G.after(15, () => G.hitBoss(Math.round(BIG.flower.boss * (1 + lv * 0.25)), b.x, b.z, true));
    });
    if (TG.PET) TG.PET.onBig(G.after, isPlay); // 11-30 쎌 펫 「같이!」: 1초 뒤 음표 6개(레벨 음표만, 게이지 X — 큰 소리 위력 그대로)
    return true;
  }

  // 세포 「세포체조!」(일명 「세포와 함께하는 신나는 체조!」, 11-17 대표 순서): 착지(딱!) → 체조 음악 시작 = 시야 안 안개가 춤 시작(홀린 듯 폴짝·빙글, 못 다가옴·나를 못 건드림, fogs.js u.dance)
  //  = 대사 「세포와 함께하는 신나는 체조!」 동시 시작(voiceAt 0, 11-17 2차) → 대사가 끝나는 순간(dur 2.80) 전부 '빵' 퐁(보스는 큰 피해만). 음악(4.7초)은 퐁 뒤 1.9초쯤 더 흐르다 페이드
  //  음악: assets/audio/sfx_gym.mp3(붐붐 세포런 체조 음원 토막, 자리표시 — 대표 음원 오면 같은 이름으로 넣고 묶음 다시 만들기, BIG.dance 의 voiceAt·dur 다시 잼)
  function bigDance(x, z, pow, lv) {
    const FX = TG.FX, F = TG.F, D = BIG.dance, R2 = D.R * pow, ticks = Math.round(D.dur * 60), vTicks = Math.round(D.voiceAt * 60);
    FX.hitstop(70); FX.shake(0.4); FX.punch(0.06); TG.R.bloomPulse = 0.3; vib('big');
    TG.A.play('sfx_bonk', { rate: 0.9, gain: 0.8 }); TG.A.play('sfx_gym', { gain: 0.9 }); TG.A.duck(0.3, D.dur + 1.9); // 음악(4.7초) 끝까지 배경음 줄임(검토: dur 2.80 + 1.9 = 4.7)
    G.danceMusicAt = G.time;
    FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.6, color: 0xe5352b, width: 0.12, hdr: 1.4 });
    FX.ring(x, z, { r0: 0.8, r1: R2 * 0.85, dur: 0.7, color: 0xffd966, width: 0.1, delay: 0.1, hdr: 1.3, alpha: 0.85 });
    FX.dust(x, z, 14, 1.6);
    FX.text('다 같이 체조!', x, 4.6, z, 'cheer');
    const p = P(); p.noHurt = Math.max(p.noHurt, D.dur + 0.6);
    let n = 0;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      if (!D.all && TG.dm.hypot(u.x - x, u.z - z) > R2 + u.r * u.scale) continue; // 3차: all 이면 층 전체(화면 밖도)
      u.dance = D.dur; u.danceK = 0; u.byBig = true; u.vx = u.vz = 0; u.stun = 0; n++;
      if (u.leap) u.leap = null; if (u.dash) u.dash = 0;
    }
    G.danceN += n;
    const sayNow = () => { bigVoice(); G.danceVoiceAt = G.time; };
    if (vTicks <= 0) sayNow(); else G.after(vTicks, () => { if (isPlay()) sayNow(); }); // 11-17 2차: voiceAt 0 → 음악과 같은 걸음에 대사 시작(voiceAt 을 다시 띄우면 그만큼 뒤에)
    // 박마다 반짝(그림만) — 춤추는 안개 위 음표 (음악 박 0.377초, 첫 박 0.174)
    for (let k = 0; k * D.beat + D.beat0 < D.dur; k++) G.after(Math.max(1, Math.round((k * D.beat + D.beat0) * 60)), () => { for (const u of F.list) if (u.dance > 0 && u.state === 'live') FX.emit(FX.CELL.sparkle, u.x, u.y + 1.4 * u.scale, u.z, { vy: 2, life: 0.3, size: 0.5, size1: 0, color: [2.5, 2.2, 1.0] }); });
    TG.AS.onBig(x, z, G); // 보조 캐릭터도 함께 (60초에 한 번)
    G.after(ticks, () => { // 대사 끝 → 전부 '빵' 퐁 (가까운 것부터 아주 빠르게). 쓰러진 뒤라도 춤 상태는 풂(검토 ②)
      G.danceBoomAt = G.time;
      if (isPlay()) { TG.A.play('sfx_big', { gain: 0.9 }); TG.A.boom(); FX.shake(0.5); FX.punch(0.08); TG.R.bloomPulse = 0.3; }
      FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.96, dur: 0.6, color: 0xff6a4a, h: 1.6, alpha: 0.45, hdr: 1 });
      FX.noteFlower(x, z, 9 * pow);
      for (const u of F.list) {
        if (u.state !== 'live' || !(u.dance > 0)) continue;
        u.dance = 0;
        const d = TG.dm.hypot(u.x - x, u.z - z);
        G.after(1 + Math.round(d * 0.9), () => { if (u.state === 'live') { G.dancePops++; G.hitUnit(u, 99, x, z, true, 3); } });
      }
      const b = F.boss;
      if (b && b.state === 'fight' && (D.all || TG.dm.hypot(b.x - x, b.z - z) < D.bossR * pow)) G.hitBoss(Math.round(D.boss * (1 + lv * 0.25)), b.x, b.z, true);
    });
    return true;
  }

  // 허조교 「좌우로 밀착!」: 착지 → 둘레(반경 R, 전방위) 안개가 바깥으로 밀려 맵 끝(벽)까지 날아가 부딪혀 퐁. 체력 많은 안개(뭉치·째깍이)는 부딪혀도 피해만(fogs.js u.fly). 보스는 큰 피해
  function bigPush(x, z, pow, lv) {
    const FX = TG.FX, F = TG.F, Pu = BIG.push, R2 = Pu.R * pow, dir0 = G.fireOn ? G.fireDir : G.faceDir;
    FX.hitstop(60); FX.shake(0.4); FX.punch(0.06); TG.R.bloomPulse = 0.3; vib('big');
    const bf = TG.hero.bigFx || {}; // 12-01 3인주인공: 로키 「다 같이 뛰어!」도 이 틀(색·글만 bigFx — 그림만, 규칙 같음)
    TG.A.play('sfx_big', { gain: 0.8, rate: 1.1 }); if (bf.word) TG.A.play('sfx_bonk', { rate: 1.3, gain: 0.45 }); else TG.A.countBeep(true);
    FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.45, color: bf.c || 0xa7b04f, width: 0.16, hdr: 1.4 });
    FX.ring(x, z, { r0: 0.8, r1: R2 * 0.8, dur: 0.5, color: bf.c2 || 0xffe88a, width: 0.1, delay: 0.08, hdr: 1.3, alpha: 0.85 });
    FX.ring(x, z, { wall: true, r0: 1.5, r1: R2, dur: 0.5, color: bf.c3 || 0xdce383, h: 1.4, alpha: 0.4, hdr: 1 });
    FX.dust(x, z, 12, 1.4);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; FX.emit(FX.CELL.note, x + TG.dm.sin(a) * 2.2, 1.2, z + TG.dm.cos(a) * 2.2, { vx: TG.dm.sin(a) * 9, vy: 2, vz: TG.dm.cos(a) * 9, life: 0.5, size: 0.5, size1: 0.1, color: bf.spark || [2.2, 2.3, 1.0], drag: 2, rot: 0 }); }
    let n = 0;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      const dx = u.x - x, dz = u.z - z, d = TG.dm.hypot(dx, dz);
      if (d > R2 + u.r * u.scale) continue;
      const a = d < 0.3 ? dir0 : TG.dm.atan2(dx, dz);
      u.fly = { vx: TG.dm.sin(a) * Pu.spd, vz: TG.dm.cos(a) * Pu.spd, t: 0, max: Pu.max, dmg: Pu.dmg }; u.byBig = true; u.dance = 0; u.stun = 0; u.leap = null; u.dash = 0; n++; // 11-17: 고함으로 멈춘 안개도 바로 날아감
      FX.emit(FX.CELL.sparkle, u.x, u.y + 1.2, u.z, { vy: 2, life: 0.3, size: 0.6, size1: 0, color: [2.4, 2.4, 1.2] });
    }
    G.flyN += n;
    if (n) FX.text(bf.word || '밀착!', x + TG.dm.sin(dir0) * 2.4, 3.6, z + TG.dm.cos(dir0) * 2.4, 'word');
    TG.AS.onBig(x, z, G); // 보조 캐릭터도 함께 (60초에 한 번)
    const b = F.boss;
    if (b && b.state === 'fight' && TG.dm.hypot(b.x - x, b.z - z) < R2 + 3) G.after(10, () => G.hitBoss(Math.round(Pu.boss * (1 + lv * 0.25)), b.x, b.z, true));
    return true;
  }

  // 모쉬 「픽셀 빔!」(11-17): 착지 → 큐브 머리에서 4방향 빛줄기가 나오자마자 빠르게 두 바퀴(0.5초) 돌며 훑어 범위 안 안개 전부 퐁(wave.js WV.beam). 머리도 빔과 한 몸으로 돎(player.js headSpin). 얼굴은 별눈
  function bigBeam(x, z, pow, lv) {
    const FX = TG.FX, dir = G.fireOn ? G.fireDir : G.faceDir, R2 = BIG.beam.R * pow;
    FX.hitstop(60); FX.shake(0.35); FX.punch(0.05); TG.R.bloomPulse = 0.3; vib('big');
    const bf = TG.hero.bigFx || {}; // 12-01 3인주인공: 포이 「볼륨 바늘 휙!」도 이 틀(색·글·몸 돌기만 bigFx — 그림만, 규칙 같음)
    TG.A.play('sfx_big', { gain: 0.75, rate: 1.05 }); TG.A.play('sfx_pick', { rate: bf.word ? 1.6 : 2.2, gain: 0.5 });
    FX.ring(x, z, { r0: 0.8, r1: 5, dur: 0.45, color: bf.c || 0x2fe0f0, width: 0.14, hdr: 1.3 });
    FX.dust(x, z, 10, 1.3);
    for (let k = 0; k < 4; k++) { const a = dir + k * Math.PI / 2; for (let j = 1; j <= 5; j++) FX.emit(FX.CELL.dot, x + TG.dm.sin(a) * j * 1.6, 2.2, z + TG.dm.cos(a) * j * 1.6, { vy: 1.5, life: 0.5 + j * 0.05, size: 0.4, size1: 0.1, color: bf.spark || [0.9, 2.3, 2.5], drag: 3 }); }
    TG.PL.face && TG.PL.face('stareyes', 1.9); // 큐브 얼굴 별눈(빛줄기가 뻗어 나가는 연출)
    G.beamN++;
    G.after(2, () => { if (isPlay()) { TG.WV.beamStart(P().x, P().z, dir, R2, lv, bf); if (bf.spin === 'body') P().spin = { t: 0, dur: TG.WV.BEAM.hold + TG.WV.BEAM.spin, turns: TG.WV.BEAM.turns }; } }); // 포이: 몸이 바늘과 같이 돎(그림만)
    G.after(2 + Math.round(TG.WV.BEAM.hold * 60), () => { if (isPlay() && TG.WV.beam.on) { TG.A.play('sfx_wave', { rate: 1.6, gain: 0.7 }); TG.A.play('sfx_pick', { rate: 1.4, gain: 0.5 }); FX.shake(0.3); FX.text(bf.word || '샥!', P().x + 1.5, 4.4, P().z, 'word'); } });
    TG.AS.onBig(x, z, G); // 보조 캐릭터도 함께 (60초에 한 번)
    return true;
  }

  // 쎄니 「퍼플팡팡!」(11-17 대표): 착지 → 쎄니가 한 바퀴 싹 돌며(player.js PL.spin) 둘레에 보라 물감 뿌림 → 둥근 물감 구역(wave.js WV.mist): 안 안개는 느려짐+천천히 피해(한 방 X), 보라로 물듦(아파하는 얼굴·녹는 표현 X)
  //  구역이 끝나면 바닥 물감이 남아 밟은 안개가 느려짐(WV.MIST.floorSlow, 대표: 켜짐). 보스는 구역 안에서 조금씩 피해(합 12). 화면 흔들림 0, 전체 덮개 X — 가장자리 0.3초 보라 테두리만. 보조 쎄니도 같은 paintBurst(작게·보스 X)
  function paintBurst(x, z, dir, R2, spinDur, G, o) {
    const FX = TG.FX, ticks = Math.round(spinDur * 60), rows = 16;
    for (let i = 0; i < rows; i++) { // 돌면서 차례로 뿌리는 물감 방울(그림)
      G.after(Math.max(1, Math.round(ticks * i / rows)), () => {
        const a = dir + (i / rows) * Math.PI * 2;
        for (let k = 0; k < 4; k++) FX.emit(FX.CELL.drop, x + TG.dm.sin(a) * 0.9, 1.4, z + TG.dm.cos(a) * 0.9, { vx: TG.dm.sin(a) * (7 + k * 4.5), vy: TG.fra(3, 6.5), vz: TG.dm.cos(a) * (7 + k * 4.5), life: 0.55 + k * 0.1, size: 0.8 - k * 0.12, size1: 0.45, color: [1.0, 0.5, 2.1], grav: 8, drag: 1.2, rot: 0 }); // 11-17 2차: 물감 방울 더 크고 진하게(두껍게 튀는 페인트)
        if (i % 4 === 0) FX.ring(x, z, { r0: 0.6, r1: R2 * (0.5 + 0.5 * i / rows), dur: 0.5, color: 0xa46bff, width: 0.1, hdr: 1.3, alpha: 0.7 });
      });
    }
    const m = TG.WV.mistStart(x, z, R2, o || {});
    G.paintN = (G.paintN || 0) + 1;
    return m;
  }
  G.paintBurst = paintBurst;
  function bigPaint(x, z, pow, lv) {
    const FX = TG.FX, Pa = BIG.paint, R2 = Pa.R * pow, dir = G.fireOn ? G.fireDir : G.faceDir, p = P();
    FX.hitstop(50); FX.punch(0.04); TG.R.bloomPulse = 0.25; vib('big'); // 흔들림 0
    TG.A.play('sfx_big', { gain: 0.7, rate: 1.2 }); TG.A.play('sfx_wave', { rate: 1.5, gain: 0.6 }); TG.A.syn('rescue');
    FX.dust(x, z, 10, 1.3);
    FX.text('보라 물감!', x + TG.dm.sin(dir) * 2.4, 3.8, z + TG.dm.cos(dir) * 2.4, 'word');
    p.spin = { t: 0, dur: Pa.spin, turns: 1 }; // 한 바퀴 싹(그림만)
    { const v = TG.H.zoneVig; if (v) { v.classList.remove('on'); void v.offsetWidth; v.style.boxShadow = 'inset 0 0 40px 8px rgba(164,107,255,0.65)'; v.classList.add('on'); setTimeout(() => { v.style.boxShadow = ''; }, 320); } } // 가장자리 0.3초 보라 테두리(색만 잠깐 — 'on' 끄기는 hud.js 구역 판단에 맡김, 검토 ①)
    paintBurst(x, z, dir, R2, Pa.spin, G, { boss: true, bossDmg: Pa.bossDmg, pang: true }); // 12-07 pang·bossDmg = 주인공 쎄니 물감만(보조 쎄니 paintBurst 는 그대로 — 베리 주인공 영향 X)
    p.noHurt = Math.max(p.noHurt, Pa.spin + 1.0); // 돌며 뿌리는 동안(1.5초) 나를 못 건드림 — 큰 소리에 잠깐 숨 돌릴 틈(세포체조·꽃 피었다처럼)
    TG.AS.fastAll(); // 모두 잠깐 아주 빨라짐(소리 간격 0.5·이동 1.25)
    TG.AS.onBig(x, z, G); // 보조 캐릭터도 함께 (60초에 한 번)
    return true;
  }

  // ── 소리 파동: 누르고 있는 동안만 나감(연사 간격 = WV.stat().cd). 끌어 겨눈 방향, 안 끌면 SEFO 가 보는(움직이는) 방향 ──
  // 멈춰 서 있으면(안 쏘는 동안) 둘레 링이 3단까지 커져 다음 파동 한 번·큰 소리가 세짐. 쏘면 링은 처음부터 다시 모음
  function aimAssist(p, dir, range) {
    const st = TG.hero && TG.hero.style; let best = dir, ba = st && (st.bolt || st.shout) ? AIM_ASSIST_ONE : AIM_ASSIST, r2 = range * range;
    for (const u of TG.F.list) {
      if (u.state !== 'live' || u.spawnT < 0.3 || u.kind === 'cocoon') continue;
      const dx = u.x - p.x, dz = u.z - p.z;
      if (dx * dx + dz * dz > r2) continue;
      const an = TG.dm.atan2(dx, dz), a = Math.abs(TG.angDiff(dir, an));
      if (a < ba - 1e-9) { ba = a; best = an; }
    }
    const b = TG.F.boss;
    if (b && b.state === 'fight' && TG.dm.hypot(b.x - p.x, b.z - p.z) - b.r * b.scale * 0.8 < range) {
      const an = TG.dm.atan2(b.x - p.x, b.z - p.z), a = Math.abs(TG.angDiff(dir, an));
      if (a < ba - 1e-9) { ba = a; best = an; }
    }
    return best;
  }
  function updateFire(dt, input, inp) {
    const p = P();
    const mag = TG.dm.hypot(input.x, input.z);
    if (mag > 0.15) G.faceDir = TG.dm.atan2(input.x, input.z);
    const still = mag < 0.1 && !p.airborne && !p.resting && G.phase !== 'shelter';
    if (still) G.stillT = Math.min(1.6, G.stillT + dt); else G.stillT = Math.max(0, G.stillT - dt * 6);
    const slv = G.stillT < 0.45 ? 0 : G.stillT < 0.95 ? 1 : G.stillT < 1.5 ? 2 : 3;
    if (slv !== (p.stillLv || 0)) {
      if (slv > (p.stillLv || 0)) { TG.A.charge(slv); p.kick(1.2); chargeBurst(slv); }
      p.stillLv = slv;
    }
    p.charging = slv > 0; p.chargeLevel = slv;
    G.autoCd -= dt;
    const can = p.cheerT < 0 && !p.airborne && !p.resting && (G.phase === 'floor' || G.phase === 'boss');
    // 자동 모드(입력 깃발 8192): 「소리」를 안 누르고 있으면 사거리 안 가장 가까운 안개·기계·보스 쪽으로 연사 간격대로 저절로 나감.
    // 규칙 상태(위치·안개 목록)만 보고 정하므로 같은 시드·같은 입력이면 같은 결과. 저절로 나가는 것은 늘 기본 세기(모은 링은 안 씀 → 큰 소리·직접 누름에 그대로 남음)
    let autoT = null;
    if (inp.auto && !inp.fire && can) autoT = TG.WV.target(p.x, p.z, TG.WV.stat(0).range * AUTO.range);
    G.autoOn = !!autoT;
    G.fireOn = (!!inp.fire || !!autoT) && can;
    p.keepFace = G.phase === 'floor' || G.phase === 'boss'; // 놀이 중에는 서 있어도 보던 쪽을 그대로 봄(쏘는 방향이 곧 보는 방향)
    if (!G.fireOn) return;
    if (autoT) {
      const L0 = TG.WV.stat(0), dir = TG.dm.atan2(autoT.x - p.x, autoT.z - p.z);
      G.fireDir = dir; p.tyaw = dir; p.faceLock = Math.max(p.faceLock, 0.12);
      if (G.autoCd <= 0) { echoFire(dir, 0, 1 + G.mod.more); G.autoCd = L0.cd * (TG.hero.style && TG.hero.style.bolt ? AUTO.cdBolt : AUTO.cd) * TG.AS.cdMul(); G.shots++; G.autoShots++; } // 11-17: 푸슝 빔(한 발 한 명)은 자동 간격 배율 1.2(파형 1.5) — 자동 모드 측정 모쉬 보스전 +22% → 맞춤
      return;
    }
    if (inp.aim != null) G.faceDir = inp.aim;
    const L = TG.WV.stat(slv);
    const dir = aimAssist(p, G.faceDir, L.range);
    G.fireDir = dir;
    p.tyaw = dir; p.faceLock = Math.max(p.faceLock, 0.12);
    if (G.autoCd <= 0) {
      echoFire(dir, slv, 1 + G.mod.more); G.autoCd = L.cd * TG.AS.cdMul(); G.stillT = 0; // AS.cdMul = 쎄니 응원 「빠르게」(간격 25% 짧게 / 퍼플팡팡 뒤 50%)
      G.shots++; if (inp.aim != null) G.aimShots++;
    }
  }
  function chargeBurst(lv) {
    const p = P(), FX = TG.FX, col = [[2.4, 1.2, 0.8], [2.4, 0.6, 0.45], [2.6, 2.1, 0.7]][lv - 1];
    for (let i = 0; i < 6 + lv * 3; i++) {
      const a = (i / (6 + lv * 3)) * 6.283;
      FX.emit(FX.CELL.sparkle, p.x + TG.dm.cos(a) * (1.2 + lv * 0.4), 0.3, p.z + TG.dm.sin(a) * (1.2 + lv * 0.4), { vx: -TG.dm.cos(a) * 2, vy: TG.fra(2, 4), vz: -TG.dm.sin(a) * 2, life: 0.4, size: 0.4 + lv * 0.1, size1: 0, color: col });
    }
    FX.ring(p.x, p.z, { r0: 0.8, r1: 2.2 + lv * 0.6, dur: 0.3, color: [0xff8a5b, 0xe5352b, 0xffd966][lv - 1], width: 0.25 });
  }

  // ── 레벨업 → 리믹스 카드 3택1 (규칙 계산을 멈추고 고름) ──
  function openCard() {
    const opts = TG.C.offer(), p = P();
    G.pendingCards--;
    if (!opts.length) { p.hp = Math.min(p.maxHp, p.hp + 1); return; } // 카드가 다 차면 소리 크기 1칸
    G.cardOpen = { opts }; G.inCard = -1; G.inReroll = false; G.cardAt = performance.now();
    TG.H.showCards(opts, (i) => { G.inCard = i; }, { left: G.rerollLeft, onReroll: () => { G.inReroll = true; } });
    TG.A.syn('levelUp'); TG.A.duck(0.4, 1.2);
    TG.FX.ring(p.x, p.z, { r0: 0.6, r1: 4.5, dur: 0.5, color: 0xffd23f, width: 0.25 });
    keys.KeyA = keys.KeyD = keys.KeyW = keys.KeyS = keys.ArrowLeft = keys.ArrowRight = keys.ArrowUp = keys.ArrowDown = keys.Space = false; mouse.down = false;
  }
  // 11-18 다시 뽑기: 같은 뽑기 규칙으로 3장 새로(방금 3장은 가능하면 피함), 한 판 2번. 봇·시험 빠른 모드는 안 씀. 기록 cards 에 −1
  function doReroll() {
    const c = G.cardOpen; if (!c || !(G.rerollLeft > 0)) return false;
    G.rerollLeft--; G.rerollN++;
    c.opts = TG.C.offer(c.opts); c.rerolled = true;
    G.rec.cards.push(-1); G.cardN++;
    G.inCard = -1;
    TG.H.showCards(c.opts, (i) => { G.inCard = i; }, { left: G.rerollLeft, onReroll: () => { G.inReroll = true; } });
    TG.A.syn('ui'); TG.A.play('sfx_pick', { rate: 1.3, gain: 0.5 });
    return true;
  }
  // 11-18 얼굴 칸 → 내 리믹스 카드 목록: 게임 완전히 멈춤(규칙 걸음·그림·소리 — G.time·안개·시계 그대로, 재현 해시 영향 X). 순위 모드에서도 멈춤 OK(기록.md 메모)
  function openSkills() {
    if (G.skillOpen || G.cardOpen || !(G.phase === 'floor' || G.phase === 'shelter' || G.phase === 'bossIntro' || G.phase === 'boss')) return false;
    G.skillOpen = true; G.skillOpenN = (G.skillOpenN || 0) + 1;
    const h = TG.hero;
    TG.H.showSkills({ hero: { name: h.name, shot: h.shotName || '소리 방울', big: h.bigSay || '큰 소리' }, cards: TG.C.picked() });
    TG.H.onSkillsClose = closeSkills;
    TG.A.pause(true);
    stick.id = null; stick.x = stick.y = 0; fire.id = null; fire.aim = false; fire.kx = fire.ky = 0; mouse.down = false; keys.Space = false;
    return true;
  }
  function closeSkills() {
    if (!G.skillOpen) return false;
    G.skillOpen = false; TG.H.hideSkills(); if (!G.paused) TG.A.pause(false);
    return true;
  }
  // 11-18 다시 일어나기(요청 3): 쓰러진 채 reviveDown 초(3·2·1 카운트 — 안개는 움직이고 나는 안전·못 움직임) → 일어나며(arise 동작) hp 1·reviveGuard 초 보호
  function reviveTick(dt) {
    const p = P(), N = TG.C.NUM;
    if (!(G.reviveT > 0)) return;
    const before = Math.ceil(G.reviveT); G.reviveT -= dt; const after = Math.ceil(Math.max(0, G.reviveT));
    p.noHurt = Math.max(p.noHurt, 0.2); p.inv = Math.max(p.inv, 0.2);
    if (after !== before && after > 0) { TG.H.reviveCount(after); TG.A.countBeep(false); }
    if (G.reviveT <= 0) {
      G.reviveT = 0; p.setRest(false); p.hp = 1; p.inv = Math.max(p.inv, N.reviveGuard); p.noHurt = Math.max(p.noHurt, N.reviveGuard);
      TG.H.reviveCount(null); G.revivedAt = G.time;
      if (p.playSpecial && p.act && p.act.arise) p.playSpecial('arise');
      TG.FX.text('일어나!', p.x, 4.4, p.z, 'cheer'); SSEL('cheer', '일어나! 아직 할 수 있어!', 2.4);
      TG.FX.ring(p.x, p.z, { r0: 0.5, r1: 4.5, dur: 0.5, color: 0x8cf06a, width: 0.3, hdr: 1.3 });
      for (let i = 0; i < 12; i++) TG.FX.emit(TG.FX.CELL.sparkle, p.x + TG.fra(-1, 1), 0.5 + TG.fra(0, 1.5), p.z + TG.fra(-1, 1), { vy: TG.fra(2, 5), life: 0.7, size: 0.5, size1: 0, color: [1.4, 2.5, 1.0] });
      TG.A.syn('rescue'); p.glow = 0.8; p.kick(3);
    }
  }
  function chooseCard(i) {
    const c = G.cardOpen; if (!c) return;
    if (!(i >= 0 && i < c.opts.length)) i = 0;
    const id = c.opts[i], p = P();
    TG.C.apply(id);
    G.rec.cards.push(i); G.cardN++;
    G.cardOpen = null; G.inCard = -1;
    TG.H.hideCards();
    TG.A.syn('cardPick');
    TG.FX.text(TG.C.byId[id].name, p.x, 4.3, p.z, 'cheer');
    p.glow = 0.35; p.kick(4); p.noHurt = Math.max(p.noHurt, 0.8); if (p.joy) p.joy();
  }
  function botCard() { // 봇: 정해진 순서대로 고름 (난수 안 씀)
    const pri = ['bounce', 'pierce', 'more', 'size', 'poy', 'fast', 'rogun', 'woad', 'heart', 'charge', 'magnet', 'move'], o = G.cardOpen.opts; // 11-17: 모쉬 전용 카드가 나오면 먼저
    let best = 0, bp = 99;
    o.forEach((id, i) => { const q = pri.indexOf(id); if (q < bp) { bp = q; best = i; } });
    return best;
  }

  // ── 안개에 폭 덮임 → 다시 일어나기 없이 곧바로 결과 화면(모은 것은 그대로) ──
  function toCovered() {
    const p = P(), FX = TG.FX;
    if (G.phase === 'covered' || G.phase === 'result') return;
    G.prevPhase = G.phase; G.phase = 'covered'; G.covT = 0;
    G.fireOn = false; G.pendingCards = 0;
    p.setRest(true);
    if (TG.hero.kid) { // 아이 캐릭터: 「꽃잎에 싸여 쉬는 중」 (안개에 덮이는 연출 X, 기획서 ④ 안전 4)
      TG.H.showBanner('꽃잎에 싸여 쉬는 중', '다음에 다시!', 'gold', 1.2);
      TG.A.syn('shelter'); TG.A.duck(0.3, 1.6);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; FX.emit(FX.CELL.flower, p.x + TG.dm.cos(a) * 2.6, 0.4 + TG.fra(0, 0.8), p.z + TG.dm.sin(a) * 2.6, { vx: -TG.dm.cos(a) * 2.2, vz: -TG.dm.sin(a) * 2.2, life: 0.8, size: 0.7, size1: 0.9, color: [2.3, 1.1, 1.6], alpha: 0.9, drag: 2.8, vrot: TG.fra(-2, 2), rot: 0 }); }
    } else {
      TG.H.showBanner('안개에 폭 덮임', '다음에 다시!', 'boss', 1.2);
      TG.A.syn('covered'); TG.A.duck(0.3, 1.6);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; FX.emit(FX.CELL.bubble, p.x + TG.dm.cos(a) * 2.8, 0.5 + TG.fra(0, 0.8), p.z + TG.dm.sin(a) * 2.8, { vx: -TG.dm.cos(a) * 3.4, vz: -TG.dm.sin(a) * 3.4, life: 0.6, size: 0.9, size1: 1.15, color: [0.6, 0.48, 0.95], alpha: 0.85, drag: 3.2, rot: 0 }); } // 연보라, 발치로 모여듦(몸을 덮지 않음)
    }
  }
  function updateCovered(dt) {
    const p = P();
    G.covT += dt;
    for (const u of TG.F.list) { if (u.kind !== 'tick' && u.kind !== 'cocoon' && u.state === 'live') { const dx = u.x - p.x, dz = u.z - p.z, d = TG.dm.hypot(dx, dz) || 1; if (d < 9) { u.vx = (dx / d) * 4; u.vz = (dz / d) * 4; } } } // 다른 안개는 둥실 물러남
    if (G.covT >= END_HOLD) finish(false);
  }

  // ── 입력 ──
  const keys = {};
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const fire = { id: null, ox: 0, oy: 0, aim: false, dir: 0, kx: 0, ky: 0 };   // 터치 「소리」 버튼: 누름 + 끌어 겨누기
  const mouse = { down: false, x: 0, y: 0, seen: false };                        // PC: 마우스 방향 + 왼쪽 버튼
  function pressBig() { if (isPlay() && !G.paused && !G.cardOpen) G.inBig = true; }
  // 마우스가 가리키는 바닥 자리 → SEFO 기준 방향 (입력 쪽 계산. 규칙에는 256칸으로 자른 값만 들어감)
  const mv = new T.Vector3();
  function mouseDir() {
    const c = TG.R.camera, p = P();
    mv.set((mouse.x / TG.R.w) * 2 - 1, -(mouse.y / TG.R.h) * 2 + 1, 0.5).unproject(c).sub(c.position);
    if (mv.y > -1e-4) return G.faceDir;
    const k = (0.9 - c.position.y) / mv.y;
    const dx = c.position.x + mv.x * k - p.rx, dz = c.position.z + mv.z * k - p.rz;
    return dx * dx + dz * dz < 0.04 ? G.faceDir : TG.dm.atan2(dx, dz);
  }
  // 지금 사람이 「소리」를 누르고 있는지 + 겨눈 방향(null = 안 겨눔 → 보는 방향)
  function readFire() {
    if (fire.id != null) return { on: true, a: fire.aim ? fire.dir : null };
    if (mouse.down || keys.Space) return { on: true, a: mouse.seen ? mouseDir() : null };
    return { on: false, a: null };
  }
  const aimCode = (a) => (a == null ? 0 : ((Math.round((a / (Math.PI * 2)) * AIM_N) % AIM_N) + AIM_N) % AIM_N + 1);
  const aimOf = (c) => (c ? ((c - 1) / AIM_N) * Math.PI * 2 : null);
  function bindInput() {
    const unlock = () => TG.A.unlock();
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      const num = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
      if (num != null && !G.paused) { if (G.cardOpen) G.inCard = num; else if (G.phase === 'shelter') G.inPick = num; }
      if (e.code === 'KeyR' && !G.paused && G.cardOpen) G.inReroll = true; // 11-18 다시 뽑기(PC: R)
      if (e.code === 'Space') e.preventDefault(); // Space = 누르고 있는 동안 소리(keys.Space)
      if ((e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) pressBig();
      if (e.code === 'KeyF' && !e.repeat) G.pressStar(); // 11-25 유니크 ★ (PC: F)
      if (e.code === 'Enter' && G.uq && G.uq.act) G.skipStar(); // 11-25 유니크 연출 건너뛰기
      if ((e.code === 'Escape' || e.code === 'KeyP') && G.skillOpen) { closeSkills(); return; } // 11-18 내 리믹스 카드 창은 ESC 로 닫힘
      if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
      if (e.code === 'Enter' && G.phase === 'title') { if (pzOn() && TG.PZ2.zoomed()) pzCall('go'); else startIntro(); } // 11-30 광장 새 설계: 확대 중이면 그 캐릭터로 시작
      if ((e.code === 'Enter' || e.code === 'Space') && G.phase === 'bossEnd' && G.cu) G.skipCloseup(); // 11-24 확대 연출 건너뛰기
      if ((e.code === 'Enter' || e.code === 'Space') && G.phase === 'loot') G.lootTap(); // 11-30 톱니 다 모으기
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; fire.id = null; if (isPlay() && !G.bot) setPause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && isPlay() && !G.bot) setPause(true); });
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    const btnBig = document.getElementById('btnBig');
    const btnSnd = document.getElementById('btnSnd');
    const btnStar = document.getElementById('btnStar');
    window.addEventListener('pointerdown', (e) => {
      const tgt = e.target;
      if (tgt.closest && tgt.closest('button, input, .panel, #face')) return; // 11-18 얼굴 칸은 스틱 안 잡음
      if (G.phase === 'loot') { // 11-30 톱니 줍기: 이동 쪽(왼쪽 절반, 왼손잡이면 오른쪽) = 스틱 · 그 밖 톡/마우스 = 다 모으기
        const left = e.clientX < innerWidth / 2;
        if (e.pointerType !== 'mouse' && (left !== !!G.settings.lefty) && stick.id == null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = 0; stick.y = 0; }
        else G.lootTap();
        return;
      }
      if (!isPlay() || G.paused || G.cardOpen) return;
      if (tgt.closest && tgt.closest('#btnStar')) { G.pressStar(); btnStar.classList.add('press'); setTimeout(() => btnStar.classList.remove('press'), 140); return; } // 11-25 유니크 ★
      if (tgt.closest && tgt.closest('#btnBig')) { pressBig(); btnBig.classList.add('press'); setTimeout(() => btnBig.classList.remove('press'), 140); return; }
      if (e.pointerType === 'mouse') { // PC: 왼쪽 = 누르는 동안 소리, 오른쪽 = 큰 소리
        mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true;
        if (e.button === 0) mouse.down = true; else if (e.button === 2) pressBig();
        return;
      }
      // 터치: 「소리」 버튼 — 누르고 있는 동안 나감, 누른 채 끌면 그쪽으로 겨눔 (이동 스틱과 따로 → 동시에 됨)
      // (버튼 자리로 판정 — 보스 등장 연출로 HUD 가 잠깐 숨은 동안 눌러도 그대로 이어짐)
      const inBtn = (el, pad) => { const r = el.getBoundingClientRect(); return r.width > 0 && TG.dm.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) <= r.width / 2 + pad; };
      if (inBtn(btnBig, 6 * TG.H.s)) return;
      if (btnStar && !btnStar.classList.contains('hide') && inBtn(btnStar, 6 * TG.H.s)) return;
      if ((tgt.closest && tgt.closest('#btnSnd')) || inBtn(btnSnd, 20 * TG.H.s)) {
        if (fire.id == null) { fire.id = e.pointerId; fire.ox = e.clientX; fire.oy = e.clientY; fire.aim = false; fire.kx = fire.ky = 0; }
        return;
      }
      // 터치: 떠다니는 이동 스틱 (왼쪽 절반, 왼손잡이면 오른쪽 절반)
      const left = e.clientX < innerWidth / 2;
      if ((left !== !!G.settings.lefty) && stick.id == null) {
        stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = 0; stick.y = 0;
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; return; }
      if (fire.id === e.pointerId) {
        const R = 44 * TG.H.s, dead = 13 * TG.H.s;
        let dx = e.clientX - fire.ox, dy = e.clientY - fire.oy;
        const d = TG.dm.hypot(dx, dy);
        if (d > R) { fire.ox += (dx / d) * (d - R); fire.oy += (dy / d) * (d - R); dx = e.clientX - fire.ox; dy = e.clientY - fire.oy; }
        if (d > dead) { fire.aim = true; fire.dir = TG.dm.atan2(dx, dy); } // 한 번 끌면 뗄 때까지 그 방향을 기억
        fire.kx = dx / R; fire.ky = dy / R;
        return;
      }
      if (stick.id === e.pointerId) {
        const R = 56 * TG.H.s;
        let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
        const d = TG.dm.hypot(dx, dy);
        if (d > R) { // 떠다니는 스틱: 너무 멀리 가면 바탕이 따라옴
          stick.ox += (dx / d) * (d - R); stick.oy += (dy / d) * (d - R);
          dx = e.clientX - stick.ox; dy = e.clientY - stick.oy;
        }
        stick.x = dx / R; stick.y = dy / R;
      }
    });
    const up = (e) => {
      if (e.pointerType === 'mouse') { if (e.button === 0 || e.type === 'pointercancel') mouse.down = false; return; }
      if (fire.id === e.pointerId) { fire.id = null; fire.aim = false; fire.kx = fire.ky = 0; }
      if (stick.id === e.pointerId) { stick.id = null; stick.x = stick.y = 0; }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    // 버튼들
    const click = (id, fn) => document.getElementById(id).addEventListener('click', (e) => { TG.A.unlock(); TG.A.ui(1); fn(e); });
    click('startBtn', () => { GZView.request('start'); startIntro(); });   // 첫 터치 때 전체화면 + 가로 고정 시도 (js/gzview.js)
    // 화질 자동/높게 (멈춤 창) — 기본 자동. 저장 tg_slice_quality
    document.querySelectorAll('[data-gq]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1); GZView.setQuality(b.dataset.gq); }));
    GZView.onQuality((m) => document.querySelectorAll('[data-gq]').forEach((b) => { const on = b.dataset.gq === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }));
    // ⛶ 전체화면 버튼(멈춤 버튼 아래) + 저절로 풀린 뒤엔 게임 화면에서만 다시 시도
    GZView.initFs({ anchor: '#pauseBtn', appName: '에코 제로', isPlay: () => isPlay() && !G.paused,
      onHelp: () => { if ((isPlay() || G.phase === 'intro' || G.phase === 'covered') && !G.paused) setPause(true); },   // 11-14: 「홈 화면에 추가」 안내를 읽는 동안 판이 흐르지 않게
      onState: (on) => { const b = document.getElementById('optFs'); if (!b) return; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? '⛶ 전체화면 끄기' : '⛶ 전체화면'; } });   // 11-14: 멈춤 창 오른쪽 위 「⛶ 전체화면」 단추
    GZView.initHud(() => ({ pr: TG.R.pr, fps: TG.R.fps, w: TG.R.renderer.domElement.width, h: TG.R.renderer.domElement.height, extra: 'MSAA ' + TG.R.composer.renderTarget1.samples }));
    click('pauseBtn', () => togglePause());
    click('resumeBtn', () => setPause(false));
    click('homeBtn', () => { setPause(false); G.backFromRun = true; toTitle(); }); // 11-19 「광장으로」
    click('againBtn', () => { TG.H.show(TG.H.result, false); startIntro(); });
    click('resHomeBtn', () => { TG.H.show(TG.H.result, false); G.backFromRun = true; toTitle(); }); // 11-16 대표: 결과 창 두 번째 버튼(11-19 「처음으로」 → 「광장으로」, 광장 복귀)
    click('optShake', () => { G.settings.shake = G.settings.shake === false; applySettings(); saveSet(); });
    click('optFs', (e) => { e.preventDefault(); e.stopPropagation(); GZView.toggle('menu'); });   // 11-14: 멈춤 창에서 전체화면 켜기/끄기(안 되는 브라우저는 「홈 화면에 추가」 안내)
    click('optVibe', () => { if (HZ) { HZ.toggle(); if (HZ.on) HZ.play('toggle', [30], 9); } applySettings(); });
    document.querySelectorAll('[data-atk]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1); setAtk(b.dataset.atk); }));
    document.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1); G.settings.cam = b.dataset.cam; applySettings(); saveSet(); }));
    aqInit(); // 12-01 판 안 소리 방울 자동/수동 단추(두 번 톡)
    click('optLefty', () => { G.settings.lefty = !G.settings.lefty; applySettings(); saveSet(); });
    // 주인공·보조 고르기 (타이틀, 11-16)
    TG.H.onFace = () => { TG.A.unlock(); openSkills(); }; // 11-18 얼굴 칸 → 내 리믹스 카드
    document.querySelectorAll('[data-hero]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); if (G.phase === 'title') setHeroNow(b.dataset.hero, TG.assistId); }));
    document.querySelectorAll('[data-assist]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); if (G.phase === 'title') setHeroNow(TG.heroId, b.dataset.assist); }));
    // (11-16 밤) 쎄니 「준비 중」 자리는 3D 가 들어와 없어짐 — data-soon 버튼·「곧 만나요!」 처리 삭제
    document.getElementById('optBgm').addEventListener('input', (e) => { G.settings.bgm = e.target.value / 100; applySettings(); saveSet(); });
    document.getElementById('optSfx').addEventListener('input', (e) => { G.settings.sfx = e.target.value / 100; applySettings(); saveSet(); });
  }
  // 주인공·보조 바꾸기: 모델·얼굴·보조 겉모습을 다시 만듦 (타이틀에서만, 또는 재생 기록이 다른 주인공일 때)
  const kidK = (v) => (TG.hero && TG.hero.kid ? 1 : v); // 보스 등장 카메라: 아이 주인공이면 보스만 잡음
  // 11-16: 주인공 GLB 는 고른 것만 따로 받음(js/assets.js M.hero). 아직 없으면 규칙(TG.hero)은 바로 바꾸고 모습은 받아서 풀린 뒤에 — 그동안 주인공을 숨기고 버튼을 흐리게(「…」), 시작 버튼 잠금
  function setHeroNow(h, a, noSave) {
    const r = TG.pickHero(h, a, noSave); // noSave = 재생 때(남의 기록이 내 기본값을 바꾸지 않게)
    const need = TG.hero.model && TG.hero.model !== 'sefo' && !TG.M.has(TG.hero.model) ? TG.hero.model : null;
    G.heroWait = need;
    applyHero();
    if (need) {
      const done = (why) => { if (G.heroWait !== need) return; G.heroWait = null; if (why) console.warn(why); if (TG.hero.model === need) applyHero(true); else applyPickUI(); };
      const to = setTimeout(() => done('주인공 모델 20초 안에 못 받음 — SEFO 모습으로 계속: ' + need), 20000); // 검토 ②: 묶음이 영영 안 오면 잠금 해제
      TG.M.hero(need).then(() => { clearTimeout(to); done(); }, (e) => { clearTimeout(to); done(e.message); });
    }
    return r;
  }
  function applyHero(late) { // late = 모델이 뒤늦게 온 때: 놀이 중이면 모습만 바꿈(보조·카드 상태는 건드리지 않음 — 검토 ①)
    TG.PL.setHero(TG.R.scene); TG.PL.mixer.update(0.01); TG.H.makeFace();
    if (late && G.phase !== 'title') { applyPickUI(); return; }
    TG.AS.set(TG.assistId); TG.C.recalc();
    if (G.phase === 'title') { TG.PL.x = TG.PL.px = 0; TG.PL.z = TG.PL.pz = 3.5; TG.PL.yaw = TG.PL.tyaw = 0; TG.AS.reset(); }
    if (G.heroWait && G.phase === 'title') { TG.PL.root.visible = false; TG.PL.ring.visible = false; } // 받는 동안 SEFO 몸으로 보이지 않게(타이틀에서만 숨김)
    applyPickUI();
  }
  function applyPickUI() {
    document.querySelectorAll('[data-hero]').forEach((b) => { const on = b.dataset.hero === TG.heroId; b.classList.toggle('on', on); b.classList.toggle('busy', on && !!G.heroWait); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('[data-assist]').forEach((b) => { const on = b.dataset.assist === TG.assistId, bad = b.dataset.assist === TG.heroId; b.classList.toggle('on', on); b.classList.toggle('hide', bad); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.body.classList.toggle('heroKid', !!(TG.hero && TG.hero.kid));
    document.body.classList.toggle('heroWait', !!G.heroWait);
    applyBtnLabels();
  }
  // 소리 방울 자동/수동: 저장하고 다음 걸음부터 적용(입력 깃발로 기록 → 재생도 같음)
  function setAtk(m) {
    G.settings.atk = m === 'auto' ? 'auto' : 'manual'; G.settings.atkSet = true;
    applySettings(); saveSet(); aqPaint(); // 검토 B1: 멈춤 창에서 바꿔도 판 안 단추 글자 맞춤
  }
  G.setAtk = setAtk; G.isAuto = isAuto; // 12-01 광장 아이콘(js/plaza.js)·판 안 단추가 같은 함수를 씀

  // ── 12-01 대표: 판 안 「소리 방울 자동/수동」 단추 — 지금 상태를 크게 보이고, 두 번 톡해야 바뀜(첫 톡 = 「한 번 더 톡!」 1.5초). 바꾸는 길은 멈춤 창과 같은 setAtk ──
  //    (규칙 쪽은 지금 그대로: 다음 걸음부터 입력 깃발 8192 로 기록 → 재생도 같음). 재생·봇 판엔 안 보임
  // 12-01 대표 2번: 「자동|수동」 두 칸이 늘 다 보이고 지금 고른 칸이 밝음. 실수 막기 = 안 고른 칸을 톡 → 그 칸만 노랗게 깜빡 「한 번 더 톡!」(2초) → 같은 칸 한 번 더 = 바뀜.
  //   (길게 누르기는 아이가 알아채기 어렵고, 「소리」 꾹 누르기와 헷갈림 → 지금까지 쓰던 두 번 톡을 그대로 두고 바뀔 쪽을 눈으로 보이게. 고른 칸 톡 = 안 바뀜·살짝 흔들림)
  const AQ = { el: null, armTO: null, arm: null, key: '', at: 0, ARM: 2000, W: 98, H: 64 }; // W·H = 두 칸(44×2+테두리)·위 글씨 포함 자리
  function aqPaint() {
    const el = AQ.el; if (!el) return;
    const cur = isAuto() ? 'auto' : 'manual';
    if (AQ.arm === cur) { clearTimeout(AQ.armTO); AQ.armTO = null; AQ.arm = null; } // 검토: 깜빡이는 사이 다른 길로 이미 그쪽이 됐으면 깜빡임 끔
    el.classList.toggle('man', cur === 'manual'); el.classList.toggle('arm', !!AQ.arm);
    el.querySelector('.aqL').textContent = AQ.arm ? '한 번 더 톡!' : '쏘기';
    const tiny = el.classList.contains('compact'); // 작은 폰: 위 글씨 없이 — 깜빡이는 칸 안에 「한 번 더」
    el.querySelectorAll('.aqB').forEach((b) => { const on = b.dataset.aq === cur; b.querySelector('span').textContent = (tiny && AQ.arm === b.dataset.aq) ? '한 번 더' : b.dataset.aq === 'auto' ? '자동' : '수동'; b.classList.toggle('on', on); b.classList.toggle('arm', b.dataset.aq === AQ.arm); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', (b.dataset.aq === 'auto' ? '자동' : '수동') + (on ? ' (지금)' : AQ.arm === b.dataset.aq ? ' — 한 번 더 누르면 바뀜' : ' — 두 번 누르면 바뀜')); });
  }
  function aqDisarm() { if (!AQ.el) return; clearTimeout(AQ.armTO); AQ.armTO = null; AQ.arm = null; aqPaint(); }
  function aqInit() {
    const el = document.getElementById('atkQuick'); if (!el || !el.querySelector('.aqB')) return; AQ.el = el; // 옛 index.html(단추 없음)이면 아무것도 안 함
    el.querySelectorAll('.aqB').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); e.preventDefault(); TG.A.unlock();
      if (e.detail > 0) b.blur(); // 검토 B2: 손가락·마우스로 누른 뒤 초점이 남아 Enter(건너뛰기)로 눌리지 않게
      if (!isPlay() || G.paused || G.cardOpen || G.replay || G.bot) return;
      const want = b.dataset.aq, cur = isAuto() ? 'auto' : 'manual';
      if (want === cur) { aqDisarm(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); TG.A.ui(0.6); SSEL('ok', cur === 'auto' ? '지금 자동이야!' : '지금 수동이야!', 1.5); return; } // 고른 칸 = 그대로 · 짧은 소리 + 쎌 한 줄(고장 난 줄 알고 연타하지 않게)
      if (AQ.arm !== want) { AQ.arm = want; aqPaint(); TG.A.ui(0.85); clearTimeout(AQ.armTO); AQ.armTO = setTimeout(aqDisarm, AQ.ARM); return; }
      aqDisarm(); setAtk(want); aqPaint(); TG.A.ui(1.15); if (HZ) HZ.play('toggle', [30], 9);
      SSEL(isAuto() ? 'ok' : 'wink', isAuto() ? '자동! 소리 방울이 저절로 나가~' : TG.isTouch ? '수동! ' + (G.settings.lefty ? '왼쪽' : '오른쪽') + ' 아래 빨간 큰 단추를 꾹 눌러 쏴!' : '수동! 마우스 꾹 눌러 쏴!', 2.6); // 검토 A2: 자리·색으로
    }));
    window.addEventListener('resize', () => { AQ.key = ''; });
    aqPaint();
  }
  // 자리: 아래 후보 가운데 진행 막대·멈춤·지도·전체화면·체력 칸·보스 줄·연속 숫자·쎌 말풍선·소리 단추들과 안 겹치는 첫 자리(화면 크기·전체화면 단추 자리가 바뀔 때만 다시)
  function aqPlace() {
    const el = AQ.el, s = TG.H.s || 1, vw = innerWidth, vh = innerHeight;
    const R = (q) => { const e = document.querySelector(q); if (!e || e.classList.contains('hide') || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return r.width > 1 ? r : null; };
    const pause = R('#pauseBtn'), map = R('#mapBox'), prog = R('#prog');
    if (!pause) return false;
    const key = vw + 'x' + vh + ':' + Math.round(pause.left) + ':' + G.settings.lefty; // 전체화면 단추(gzview)는 이 단추를 비켜 스스로 자리 잡음 → 여기선 안 봄(서로 따라 움직이지 않게)
    if (key === AQ.key) return true;
    const compact = vh < 360; el.classList.toggle('compact', compact); AQ.H = compact ? 50 : 64; if (compact !== AQ.compact) { AQ.compact = compact; aqPaint(); } // 작은 폰(키 360 미만) = 위 「쏘기」 글씨 없이 두 칸만(소리 단추들과 띄우려고)
    const w = AQ.W, h = AQ.H, m = 4, bw = Math.min(380 * s, vw * 0.46);
    const fsSz = 44, fsBox = { left: pause.left + pause.width / 2 - fsSz / 2, right: pause.left + pause.width / 2 + fsSz / 2, top: pause.bottom + 12, bottom: pause.bottom + 12 + fsSz }; // 전체화면 단추(gzview) 첫 자리 = 멈춤 바로 아래 — 비워 둠
    const pad = (r, n) => r && { left: r.left - n, right: r.right + n, top: r.top - n, bottom: r.bottom + n }; // 검토 A1: 큰 소리·소리·★ 단추와는 16px 더 띄움(연타 중 잘못 누름 막기)
    const keep = [prog, pause, map, fsBox, R('#hpBox'), // 실제 전체화면 단추 자리는 안 봄: 그 단추가 이 단추를 비켜 다시 자리 잡아 서로 쫓게 됨 → 첫 자리(fsBox)만 비워 두면 거기 앉음(시험이 실제 겹침 확인)
      pad(R('#btnBig'), 12), pad(R('#btnSnd'), 12), pad(R('#btnStar'), 12),
      { left: vw / 2 - bw / 2, right: vw / 2 + bw / 2, top: 46 * s, bottom: 46 * s + 44 * s },                       // 보스 줄(보스 때만 보여도 늘 비켜 둠)
      { combo: 1, left: vw - 24 * s - 70 * s, right: vw - 24 * s + 8, top: vh * 0.36 - 6, bottom: vh * 0.36 + 62 * s }, // 연속 숫자(글씨만 — 「지도 아래」 자리면 숫자를 단추 밑으로 내림)
      { left: 0, right: Math.min(vw * 0.46, 360 * s), top: 102 * s - 8, bottom: 102 * s + 84 * s }].filter(Boolean);     // 쎌 말풍선
    // 후보: ① 멈춤 왼쪽 같은 줄(큰 폰) ② 멈춤 왼쪽 아래 ③ 멈춤·지도 줄 아래 멈춤 쪽 ④ 전체화면 자리 아래(작은 폰) ⑤ 지도 아래 오른쪽 끝
    const below = Math.max(pause.bottom, map ? map.bottom : 0) + 6;
    const cand = [[pause.left - 8 - w, pause.top], [pause.left - 8 - w, pause.bottom + 6], [pause.left, below], [pause.left, Math.max(below, fsBox.bottom + 6)]];
    const mapI = map ? cand.push([Math.min(vw - 4 - w, Math.max(map.right - w, fsBox.right + m + 2)), below]) - 1 : -1; // ⑤ 작은 폰: 큰 소리·소리 단추와 멀고, 연속 숫자는 이 단추 밑으로 내림
    let pi = -1, bi = 0, ba = 1e9; AQ.why = [];
    const area = (x, y, i) => keep.reduce((t, r) => (r.combo && i === mapI) ? t : t + Math.max(0, Math.min(x + w + m, r.right) - Math.max(x - m, r.left)) * Math.max(0, Math.min(y + h + m, r.bottom) - Math.max(y - m, r.top)), 0);
    for (let i = 0; i < cand.length; i++) {
      const [x, y] = cand[i];
      if (x < 4 || y < 4 || x + w > vw - 4 || y + h > vh - 4) { AQ.why.push(i + ':edge'); continue; }
      const a = area(x, y, i); if (a < ba) { ba = a; bi = i; }
      if (a > 0) { AQ.why.push(i + ':keep' + keep.map((r, k) => ((r.combo && i === mapI) ? 0 : Math.max(0, Math.min(x + w + m, r.right) - Math.max(x - m, r.left)) * Math.max(0, Math.min(y + h + m, r.bottom) - Math.max(y - m, r.top))) > 0 ? k : '').filter((v) => v !== '').join('/')); continue; }
      pi = i; break;
    }
    const pick = cand[pi >= 0 ? pi : bi]; // 검토 B4: 다 막히면 가장 덜 겹치는 자리(AQ.spot = -1 로 남김 → 시험에서 잡힘)
    el.style.left = Math.round(pick[0]) + 'px'; el.style.top = Math.round(pick[1]) + 'px'; AQ.key = key; AQ.spot = pi;
    const cb = document.getElementById('combo'); if (cb) cb.style.top = (pi >= 0 && pi === mapI) ? Math.round(Math.max(vh * 0.36, pick[1] + h + 26)) + 'px' : ''; // 연속 숫자 자리(지도 아래 자리일 때만 · 튀는 1.5배 커짐까지 띄움)
    return true;
  }
  function aqTick() { // 한 프레임에 한 번(가볍게): 보일지 · 0.5초마다 자리 확인
    const el = AQ.el; if (!el) return;
    const show = !!(TG.H.hud && !TG.H.hud.classList.contains('hide') && isPlay() && !G.replay && !G.bot);
    if (show === el.classList.contains('hide')) { el.classList.toggle('hide', !show); if (!show) aqDisarm(); else { AQ.key = ''; aqPaint(); } }
    if (!show) return;
    if (el.classList.contains('man') === isAuto()) aqPaint(); // 다른 길(시험 훅 등)로 바뀌어도 칸 맞춤
    const now = performance.now(); if (now - AQ.at > 500) { AQ.at = now; aqPlace(); }
  }
  function togglePause() { if (isPlay() || G.phase === 'intro' || G.phase === 'covered') setPause(!G.paused); }
  function setPause(on) {
    G.paused = on; TG.H.show(TG.H.pause, on);
    TG.A.pause(on);
    if (on) { stick.id = null; stick.x = stick.y = 0; fire.id = null; fire.aim = false; fire.kx = fire.ky = 0; mouse.down = false; keys.Space = false; }
  }

  function readMove() {
    let x = 0, z = 0;
    if (keys.KeyA || keys.ArrowLeft) x -= 1; if (keys.KeyD || keys.ArrowRight) x += 1;
    if (keys.KeyW || keys.ArrowUp) z -= 1; if (keys.KeyS || keys.ArrowDown) z += 1;
    if (x || z) { const l = TG.dm.hypot(x, z); return { x: x / l, z: z / l }; }
    if (stick.id != null) { const l = TG.dm.hypot(stick.x, stick.y); const k = l > 1 ? 1 / l : 1; return { x: stick.x * k, z: stick.y * k }; }
    return { x: 0, z: 0 };
  }

  // 보스 행동 예고를 보고 비킬 방향 (봇·시험용 가상 플레이어가 씀). only = 다른 것보다 먼저 따라야 함(고리 틈으로 빠져나가기)
  function bossAvoid(p) {
    const b = TG.F.boss, o = { x: 0, z: 0, only: false };
    if (!b || b.state !== 'fight') return o;
    const hr = b.r * b.scale + 0.6, pt = b.pat;
    for (const q of b.drops) { // 안개 비: 예고 원 밖으로
      const dx = p.x - q.x, dz = p.z - q.z, d = TG.dm.hypot(dx, dz);
      if (d < 3.3) { const k = (3.3 - d) * 3.5 / Math.max(d, 0.2); o.x += (d < 0.05 ? 1 : dx) * k; o.z += dz * k; }
    }
    if (!pt) return o;
    if (pt.type === 'roll') { // 굴러오기: 길(꺾인 길 포함)에서 옆으로
      for (const s of pt.segs) {
        const sn = TG.dm.sin(s.dir), cs = TG.dm.cos(s.dir), rx = p.x - s.x, rz = p.z - s.z;
        const along = rx * sn + rz * cs, side = rx * cs - rz * sn;
        if (along < -hr - 1 || along > s.len + hr + 1 || Math.abs(side) > hr + 1.6) continue;
        const k = (side >= 0 ? 1 : -1) * 5;
        o.x += cs * k; o.z += -sn * k;
      }
    } else if (pt.type === 'slam' && !pt.done) { // 쿵 내려앉기: 예고 원 밖으로
      const dx = p.x - pt.tx, dz = p.z - pt.tz, d = TG.dm.hypot(dx, dz), need = hr + 1.6;
      if (d < need) { const k = 6 / Math.max(d, 0.2); o.x += (d < 0.05 ? 1 : dx) * k; o.z += dz * k; }
    } else if (pt.type === 'sweep' && pt.whip) { // 12-06 ANNACONDA 전선(whip): 쓸고 가는 반쪽의 반대편(보스 뒤)으로 — POY 바늘(sweep)은 그대로(봇 피하기 없음)
      const px = p.x - pt.cx, pz = p.z - pt.cz, pd = TG.dm.hypot(px, pz) || 0.01;
      if (pd < pt.len + 1.5) { const pa = TG.dm.atan2(px, pz), back = pt.a0 + pt.arc * 0.5 + Math.PI, dB = Math.abs(TG.angDiff(pa, back)); if (dB < 0.9) { o.x = 0; o.z = 0; } else { o.x = px / pd; o.z = pz / pd; } o.only = true; } // 12-06 2차: 이미 보스 뒤(쓸지 않는 쪽)면 그대로, 아니면 바깥으로(길이 밖)
    } else if (pt.type === 'squeeze' && pt.out) { // 12-06 DETA 물결(바깥으로 퍼짐): 고리가 오기 전에 가장 가까운 틈 각으로 돌아가 그 자리에서 기다림
      const px = p.x - pt.cx, pz = p.z - pt.cz, pd = TG.dm.hypot(px, pz) || 0.01, ringR = pt.r;
      if (pd > ringR - 1.2 && pd < ringR + 6) {
        const pa = TG.dm.atan2(px, pz); let best = 9;
        for (const g of pt.gaps) { const a = TG.angDiff(pa, g); if (Math.abs(a) < Math.abs(best)) best = a; }
        if (Math.abs(best) > pt.hw * 0.5) { const tx = TG.dm.cos(pa), tz = -TG.dm.sin(pa), turn = TG.clamp(best * pd / 1.2, -1, 1), rx = px / pd, rz = pz / pd; const vx = tx * turn + rx * 0.35, vz = tz * turn + rz * 0.35, l = TG.dm.hypot(vx, vz) || 1; o.x = vx / l; o.z = vz / l; } else { o.x = 0; o.z = 0; }
        o.only = true;
      }
    } else if (pt.type === 'squeeze') { // 고리 조이기: 가장 가까운 틈 쪽으로 돌아가서, 고리가 올 때 그 틈으로 나감
      const px = p.x - pt.cx, pz = p.z - pt.cz, pd = TG.dm.hypot(px, pz) || 0.01;
      const ringR = pt.t < pt.pre ? pt.R0 : pt.r;
      if (pd < ringR + 1.2) {
        const pa = TG.dm.atan2(px, pz);
        let ga = 0, best = 9;
        for (const g of pt.gaps) { const a = TG.angDiff(pa, g); if (Math.abs(a) < Math.abs(best)) { best = a; ga = g; } }
        const tx = TG.dm.cos(pa), tz = -TG.dm.sin(pa), rx = px / pd, rz = pz / pd; // 접선(각도가 커지는 쪽)·바깥 방향
        const turn = TG.clamp(best * pd / 1.2, -1, 1), out = Math.abs(best) < pt.hw * 0.55 ? 1 : pd < pt.R1 + 2.5 ? 0.5 : 0;
        const vx = tx * turn + rx * out, vz = tz * turn + rz * out, l = TG.dm.hypot(vx, vz) || 1;
        o.x = (vx / l) * (1 + 0) + o.x * 0.15; o.z = (vz / l) + o.z * 0.15; o.only = true;
        const n = TG.dm.hypot(o.x, o.z) || 1; if (n > 1) { o.x /= n; o.z /= n; }
      }
    }
    return o;
  }

  // ── 봇 (시험용 자동 놀이). 규칙 상태만 보고 정하므로 기록·재생과 같은 결과 ──
  function botInput(dt) {
    const p = P(), F = TG.F;
    let mx = 0, mz = 0, nearFog = 1e9;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      const dx = p.x - u.x, dz = p.z - u.z, d2 = dx * dx + dz * dz;
      if (d2 < nearFog) nearFog = d2;
      if (d2 < 20) { const w = 1 / Math.max(d2, 0.5); mx += dx * w * 3.2; mz += dz * w * 3.2; }
    }
    { let nu = null, nd2 = 1e9; for (const u of F.list) { if (u.state !== 'live' || u.kind === 'cocoon') continue; const q = TG.dm.ipow((u.x - p.x), 2) + TG.dm.ipow((u.z - p.z), 2); if (q < nd2) { nd2 = q; nu = u; } }
      if (nu && nd2 > 42 && !(F.boss && F.boss.state === 'fight')) { const d = Math.sqrt(nd2); mx += ((nu.x - p.x) / d) * 1.2; mz += ((nu.z - p.z) / d) * 1.2; } }
    const b = F.boss;
    if (b && (b.state === 'fight' || b.state === 'land')) {
      const dx = p.x - b.x, dz = p.z - b.z, d = TG.dm.hypot(dx, dz) || 1;
      if (d < 7.5) { mx += (dx / d) * 2.2; mz += (dz / d) * 2.2; } else { mx += (-dz / d) * 0.6; mz += (dx / d) * 0.6; }
      const av = bossAvoid(p);
      if (av.only) return { x: av.x, z: av.z };
      mx += av.x; mz += av.z;
    }
    G.botW += dt * 0.35;
    const wx = TG.dm.cos(G.botW) * 8, wz = TG.dm.sin(G.botW) * 5 + 2;
    mx += (wx - p.x) * 0.08; mz += (wz - p.z) * 0.08;
    let near = null, nd = 36;
    for (const n of F.notes) { const d = TG.dm.ipow((n.x - p.x), 2) + TG.dm.ipow((n.z - p.z), 2); if (d < nd) { nd = d; near = n; } }
    if (near) { mx += (near.x - p.x) * 0.12; mz += (near.z - p.z) * 0.12; }
    // 고치: 안개가 멀면 곁으로 가서 서 있음
    let hold = false, coc = false;
    for (const u of F.list) {
      if (u.kind !== 'cocoon' || u.state !== 'live') continue;
      coc = true;
      const dx = u.x - p.x, dz = u.z - p.z, d = TG.dm.hypot(dx, dz) || 1;
      if (d < 2.2 && nearFog > 16) hold = true; else if (nearFog > 25 && G.botCocT < 480) { G.botCocT++; mx += (dx / d) * 2.4; mz += (dz / d) * 2.4; } // 8초 넘게 못 닿으면 그만둠
    }
    if (!coc) G.botCocT = 0;
    if (F.zone.on) { const d = TG.dm.hypot(p.x, p.z); if (d > F.zone.R - 3) { mx -= (p.x / d) * 3; mz -= (p.z / d) * 3; } }
    const AR = TG.AR;
    if (p.x > AR.bx - 2) mx -= 1.5; if (p.x < -AR.bx + 2) mx += 1.5; if (p.z > AR.bz - 2) mz -= 1.5; if (p.z < -AR.bz + 2) mz += 1.5;
    const l = TG.dm.hypot(mx, mz);
    // 큰 소리
    if (G.gauge >= 100) {
      let cnt = 0; for (const u of F.list) if (u.state === 'live' && u.kind !== 'cocoon' && TG.dm.ipow((u.x - p.x), 2) + TG.dm.ipow((u.z - p.z), 2) < 100) cnt++;
      if (cnt >= 6 || (b && b.state === 'fight')) G.inBig = true;
    }
    if (TG.H5 && TG.H5.botPress && TG.H5.botPress()) G.inBig = true; // 12-07 시험 봇: 로키 「한 번 더」(필살기 두 번에 한 번, 딱 맞을 때)
    // 쉼터: 2초 뒤 고름 (칸이 줄었으면 회복, 아니면 보호 방울)
    if (G.phase === 'shelter' && G.shelterPick < 0 && G.shelterT > 2) G.inPick = p.hp < p.maxHp ? 0 : 1;
    if (hold) return { x: 0, z: 0 };
    if (l <= 0.2) { G.botStuck = 0; return { x: 0, z: 0 }; }
    let ox = mx / Math.max(1, l), oz = mz / Math.max(1, l);
    // 상자·난간에 걸려 제자리면 잠깐 옆으로 돌아감
    if (TG.dm.hypot(p.x - G.botLx, p.z - G.botLz) < 0.02) G.botStuck++; else G.botStuck = 0;
    G.botLx = p.x; G.botLz = p.z;
    if (G.botStuck > 24) { G.botStuck = 0; G.botSideT = 50; G.botSideS = -G.botSideS; }
    if (G.botSideT > 0) { G.botSideT--; const s = G.botSideS, tx = -oz * s, tz = ox * s; ox = tx * 0.9 + ox * 0.3; oz = tz * 0.9 + oz * 0.3; }
    return { x: ox, z: oz };
  }

  // ── 카메라 ──
  const cam = { x: 0, z: 3, dist: 8, pitch: 0.6, yaw: 0, look: new T.Vector3(), lx: 0, lz: 0, vlx: 0, vlz: 0, gx: 0, gz: 0, hold: 0, cx: 0, cz: 0, cT: 0 };
  // 가는 쪽으로 앞서 보기(11-13 대표, 폰 시험 뒤 「확실히 느껴지게」로 강화): 그리기 쪽만(규칙 계산과 무관)
  //  · 목표 = 움직이는 방향 × 빠르기 비율 × 앞섬(가로 X·세로 Z, 설정 「카메라 따라가기」 끔 0 / 보통 / 강하게) × 장면 배율(보스전 BOSS)
  //  · 감쇠 스프링(임계 감쇠): 움직이기 시작하면 IN(ω) → 0.3~0.5초 안에 대부분 도달, 멈추면 HOLD 초 그대로 있다가 OUT(ω)로 부드럽게 가운데
  //  · 방향 고정: 새 방향이 TURN 초(반대쪽으로 확 꺾으면 TURN_BACK 초) 이어져야 목표를 바꿈 → 짧게 피하기·큰 소리 점프 중에는 화면이 안 돎
  const LEAD = { X: 4.8, Z: 2.8, MID: 0.6, IN: 7.0, TURN_W: 3.4, OUT: 3.2, HOLD: 0.8, TURN: 0.1, TURN_BACK: 0.25, START: 0.06, BOSS: 0.35, BOSS_MID: 0.3, MIN: 0.6 };
  const CAM_MODE = { off: 0, mid: LEAD.MID, strong: 1 };
  function leadStep(o, dt, vx, vz, maxs, k, lock) {
    if (dt <= 0) return o;
    const sp = TG.dm.hypot(vx, vz), moving = sp > LEAD.MIN && k > 0;
    if (moving && !lock) {
      const ux = vx / sp, uz = vz / sp, m = Math.min(1, sp / Math.max(0.1, maxs)) * k;
      const gl = TG.dm.hypot(o.gx, o.gz), cosT = gl > 1e-6 ? (ux * o.gx / LEAD.X + uz * o.gz / LEAD.Z) / TG.dm.hypot(o.gx / LEAD.X, o.gz / LEAD.Z) : -2;
      if (cosT > 0.82) { // 거의 같은 쪽: 바로 따라감. 빨라지면 바로 늘리고, 느려지면(멈추는 중) HOLD 초 동안은 그대로 둠
        if (m >= (o.m || 0) - 0.05) { o.m = m; o.mT = 0; } else { o.mT = (o.mT || 0) + dt; if (o.mT >= LEAD.HOLD) o.m = m; }
        o.gx = ux * o.m * LEAD.X; o.gz = uz * o.m * LEAD.Z; o.cT = 0;
      }
      else {
        if (o.cT > 0 && ux * o.cx + uz * o.cz > 0.82) o.cT += dt; else { o.cx = ux; o.cz = uz; o.cT = dt; }
        const need = cosT === -2 ? LEAD.START : cosT < -0.17 ? LEAD.TURN_BACK : LEAD.TURN;
        if (o.cT >= need) { o.m = m; o.mT = 0; o.gx = ux * m * LEAD.X; o.gz = uz * m * LEAD.Z; o.cT = 0; o.turn = cosT !== -2 && cosT < 0.5; } // 크게 꺾은 경우 넘어가는 동안 스프링을 느리게
      }
      o.hold = 0;
    } else if (!lock) {
      o.hold += dt; o.cT = 0;
      if (o.hold >= LEAD.HOLD || k <= 0) { o.gx = 0; o.gz = 0; o.m = 0; }
    }
    const back = TG.dm.hypot(o.gx, o.gz) < 1e-6;
    if (o.turn && TG.dm.hypot(o.gx - o.lx, o.gz - o.lz) < 0.4) o.turn = false;
    const w = back ? LEAD.OUT : o.turn ? LEAD.TURN_W : LEAD.IN;
    for (let t = dt; t > 1e-9; t -= 1 / 120) { // 임계 감쇠 스프링(작은 걸음으로 나눠 안정)
      const h = Math.min(t, 1 / 120);
      o.vlx += (w * w * (o.gx - o.lx) - 2 * w * o.vlx) * h; o.vlz += (w * w * (o.gz - o.lz) - 2 * w * o.vlz) * h;
      o.lx += o.vlx * h; o.lz += o.vlz * h;
    }
    return o;
  }
  function updateCamera(dt) {
    const p = P(), R = TG.R, c = R.camera;
    const aspect = R.w / R.h;
    let dist, pitch, yaw = 0, tx, tz, ty = 0.6, bossCam = false;
    const pzc = G.phase === 'title' && pzOn() ? pzCall('cam') : null; // 11-30 광장 새 설계: 둘러보기·확대 카메라(js/plaza.js)
    if (pzc) { dist = pzc.dist; pitch = pzc.pitch; yaw = pzc.yaw; tx = pzc.tx; tz = pzc.tz; ty = pzc.ty; }
    else if (G.phase === 'title') {
      const t = G.drawT, f = G.titleFit || 1; // f = 주인공 맞춤 배율(발 자리를 중심으로 거리·목표점을 같이 늘림 → 주인공만 작아 보임, 발은 같은 자리). 아래 titleFitUpdate
      dist = 9.6 * f; pitch = 0.36; yaw = -0.18 + TG.dm.sin(t * 0.25) * 0.12;
      tx = p.rx - 3.0 * f + (G.titleShift || 0); tz = p.rz - 0.6 * f; ty = 2.0 * f; // titleShift = 쎌 말풍선에 얼굴이 걸리면 주인공을 화면 왼쪽으로 조금
    } else {
      const base = aspect > 2 ? 20.8 : 22.5; // 대표 의견(11-12): 더 넓게 — 예전 15.4/17 의 1.35배
      dist = base * G.camZoom; ty = 1.0; // SEFO 가 화면 높이의 1/5 이상
      pitch = 0.82; // 약 47° — 층·쉼터·보스 모두 같은 각도
      // 앞서 보기: 층·쉼터 1, 보스전 0.35(보스를 안 놓치게), 보스 등장·결과·폭 덮임 0(천천히 가운데로)
      const cm = CAM_MODE[G.settings.cam] != null ? CAM_MODE[G.settings.cam] : 1;
      const lk = cm * (G.phase === 'boss' ? LEAD.BOSS : (G.phase === 'floor' || G.phase === 'shelter') ? 1 : 0);
      leadStep(cam, G.paused || G.cardOpen || G.freeze > 0 || G.skillOpen ? 0 : dt, p.vx, p.vz, p.MAXSPD * (p.spdMul || 1), lk, p.airborne); // 멈춤·카드·히트 스톱 동안은 그대로, 점프 중엔 방향 고정
      const ff = lk > 0 && G.phase !== 'boss' ? 1 / 6 : 0; // 카메라가 뒤따라오며 생기는 늦음(빠르기 ÷ 따라가기 6)을 미리 더해 앞섬이 그대로 보이게
      tx = p.rx + cam.lx + p.vx * ff;
      tz = p.rz + cam.lz + p.vz * ff - dist * 0.045; // SEFO 는 화면 중앙보다 조금 아래 (11-13: 0.08→0.045 — 위 벽·빈 곳을 줄이고 발밑·앞 바닥을 더 보이게, 거리에 비례 → 장면마다 같은 자리)
      tx = TG.clamp(tx, -13.5, 13.5); tz = TG.clamp(tz, -9.5, 9.5); // 가장자리에서도 SEFO 가 버튼·조이스틱 밑으로 안 가게
      if (G.phase === 'result') { dist = 11.5; pitch = 0.5; tx = p.rx + 3.4; tz = p.rz; ty = 1.6; }
      if (G.phase === 'covered') { dist = 14; tx = p.rx; tz = p.rz; }
      const b = TG.F.boss;
      if (G.phase === 'boss' && b && TG.F.bossObj.group.visible) {
        // 보스전: SEFO 와 보스가 둘 다 잡히게 — 떨어진 만큼 뒤로 빼고(상한 1.55배, SEFO 60px 이상) 둘 사이를 봄. SEFO 가 늘 먼저(화면 안), 움직임은 천천히 따라감
        const dx = b.x - p.rx, dz = b.z - p.rz, far = base * 1.5;
        const needZ = dz < 0 ? (-dz + 3.9) / 0.469 : (dz + 1.4) / 0.427, needX = (Math.abs(dx) + 6) / (0.633 * aspect);
        dist = TG.clamp(Math.max(dist, needZ, needX), base, far);
        const X = 0.317 * aspect * dist; // 화면 반너비(월드)
        if (lk > 0) { tx += (b.x - p.rx) * LEAD.BOSS_MID * cm; } // 보스-SEFO 가운데 쪽으로 기울임(카메라 따라가기 끔이면 안 함)
        tx = TG.clamp(tx, b.x - (X - 3.6), b.x + (X - 3.6)); tx = TG.clamp(tx, p.rx - (X - 2.6), p.rx + (X - 2.6));
        tz = p.rz - dist * 0.08 + cam.lz + (lk > 0 ? (b.z - p.rz) * LEAD.BOSS_MID * cm : 0);
        tz = Math.min(tz, b.z + 0.2 * dist - 3.9); tz = Math.max(tz, b.z - 0.237 * dist - 1.4); // 보스가 위 HUD·아래 가장자리에 안 걸리게
        tz = TG.clamp(tz, p.rz - 0.269 * dist, p.rz + 0.19 * dist - 2.8);                       // SEFO 는 늘 화면 안(위 HUD 아래 ~ 아래 버튼 위)
        bossCam = true;
      } else if (G.phase === 'bossIntro' && b && TG.F.bossObj.group.visible) { const kb = G.camFocusK; tx = TG.clamp(TG.lerp(p.rx, b.x, kb), -11.5, 11.5); tz = TG.clamp(TG.lerp(p.rz, b.z, kb) - 1, -9, 6.8); }
      else if (G.phase === 'bossIntro') { tx = TG.lerp(p.rx, 0, 0.5); tz = TG.lerp(p.rz, 1, 0.5) - 1; }
      if (G.phase === 'bossEnd' && G.cu) { const h = TG.hero.height * 1.2; dist = 6.8; pitch = 0.2; yaw = G.cu.yaw; tx = p.rx; tz = p.rz; ty = h * 0.52; bossCam = false; } // 11-24 확대 연출: 카메라만 캐릭터 얼굴·몸으로(흔들림 0)
      if (G.uq && G.uq.act && G.uq.act.t < G.uq.act.dur * 0.5 && !bossCam && !G.uq.act.wide) { dist = Math.min(dist, 12.5); ty = 1.4; } // 11-26 wide(세포키즈 맵 휘젓기)는 안 다가감 // 11-25 유니크 연출 앞 절반: 카메라만 조금 다가감(흔들림 0) → 퐁 전에 다시 넓게
    }
    if (api.camOv) { const o = api.camOv; dist = o.dist; pitch = o.pitch; yaw = o.yaw; tx = p.rx; tz = p.rz; ty = o.ty; cam.dist = dist; cam.pitch = pitch; cam.yaw = yaw; cam.x = tx; cam.z = tz; cam.ty = ty; } // 시험: 가까이 보기
    if ((G.titleSnap > 0 || pzc) && G.phase === 'title') { G.titleSnap -= dt; cam.x = tx; cam.z = tz; cam.dist = dist; cam.pitch = pitch; cam.yaw = yaw; cam.ty = ty; } // 광장 새 설계 카메라는 plaza.js 가 이미 부드럽게 움직임 → 그대로
    const cu = G.phase === 'bossEnd' && G.cu, cuK = cu ? (G.cu.dur < 2 ? 7 : 4) : 0; // 확대: 일반 약 1초, 짧은판 0.5초 안에 다가감
    const k = G.phase === 'title' ? 3 : G.phase === 'intro' ? 2.2 : cu ? cuK : bossCam ? 3.2 : 6;
    cam.x = TG.damp(cam.x, tx, k, dt); cam.z = TG.damp(cam.z, tz, k, dt);
    cam.dist = TG.damp(cam.dist, dist, G.phase === 'intro' ? 2 : cu ? cuK * 0.8 : bossCam ? 2.2 : 3, dt); cam.pitch = TG.damp(cam.pitch, pitch, 2.5, dt); cam.yaw = TG.damp(cam.yaw, yaw, 2.5, dt);
    cam.ty = TG.damp(cam.ty || ty, ty, 3, dt);
    const sh = TG.FX.camUpdate(dt);
    const d = cam.dist * (1 - sh.zoom);
    const cp = TG.dm.cos(cam.pitch), sp = TG.dm.sin(cam.pitch);
    c.position.set(cam.x + TG.dm.sin(cam.yaw) * cp * d, cam.ty + sp * d, cam.z + TG.dm.cos(cam.yaw) * cp * d);
    cam.look.set(cam.x, cam.ty, cam.z);
    c.lookAt(cam.look);
    c.translateX(sh.x); c.translateY(sh.y);
    c.rotateZ(sh.roll);
    R.followShadow(cam.x, cam.z - 2);
    if (G.phase === 'title' && !pzc) titleFitUpdate(dt);
  }
  // 타이틀 주인공 맞춤 (11-16 대표: 폰에서 모쉬 큐브 머리가 주인공 칸에 가림): 머리 꼭대기(모델 경계 상자 위 네 모서리)가 주인공 칸 아래 8px 보다 위로 가면
  // 필요한 만큼만 f 를 키움(최대 1.8). 주인공·화면 크기마다 저절로 맞음. 그리기 전용(규칙·기록과 무관)
  let fitBox = null;
  const _fv = new T.Vector3();
  function heroBox() {
    const PL = P(); if (!PL.model) return null;
    if (fitBox && fitBox.m === PL.model && G.drawT - fitBox.t < 0.5) return fitBox; // 자세가 바뀌니 0.5초마다 다시 잼(꼭짓점 1500개 남짓 — 타이틀에서만)
    PL.root.updateMatrixWorld(true);
    const bb = new T.Box3(), v = new T.Vector3();
    PL.model.traverse((o) => {
      if (!o.isMesh || o.userData.isOutline || !o.visible || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 1500));
      for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); bb.expandByPoint(v); }
    });
    if (bb.isEmpty()) return null;
    const r = PL.root.position;
    fitBox = { m: PL.model, t: G.drawT, x0: bb.min.x - r.x, x1: bb.max.x - r.x, z0: bb.min.z - r.z, z1: bb.max.z - r.z, top: (bb.max.y - r.y) * 1.04 }; // 4% = 숨 쉬기·통통 여유
    return fitBox;
  }
  let fitMeasT = -1;
  function titleFitUpdate(dt) {
    const snap = G.titleSnap > 0;
    if (G.titleFitT) G.titleFit = snap ? G.titleFitT : TG.damp(G.titleFit || G.titleFitT, G.titleFitT, G.titleFitT > (G.titleFit || 1) ? 20 : 3, dt); // 가릴 땐 빨리, 풀릴 땐 천천히
    if (G.titleShiftT != null) G.titleShift = snap ? G.titleShiftT : TG.damp(G.titleShift || 0, G.titleShiftT, G.titleShiftT > (G.titleShift || 0) ? 12 : 2, dt);
    if (!snap && G.drawT - fitMeasT < 0.1 && G.drawT >= fitMeasT) return; // 재기는 0.1초마다(배치 읽기·투영 — 가볍게), 따라가기는 매 프레임
    fitMeasT = G.drawT;
    const pick = document.getElementById('charPick'), PL = P();
    { // 공개본 「시험용(베타)」 안내(#gzBeta, 공개 때 오른쪽 위에 붙임)가 있으면 주인공 칸을 그 바로 아래로 — 없으면 CSS 자리 그대로
      const gb = document.getElementById('gzBeta');
      if (pick) { const top = gb && gb.style.visibility !== 'hidden' ? Math.round(gb.getBoundingClientRect().bottom + 6) : null; const v = top ? top + 'px' : ''; if (pick.style.top !== v) pick.style.top = v; }
    }
    if (!pick || !pick.offsetParent || !PL.root.visible || G.heroWait) return;
    if (TG.PLAZA_RES && TG.RES && TG.RES.plazaLock && TG.RES.plazaLock()) return; // 11-29 광장 주민이 선 뒤엔 맞춤 고정(쎌 말풍선 줄이 바뀌어도 카메라·주인공 그대로 → 주민이 글·단추와 안 겹침) · 11-30 TG.PLAZA_RES=false 면 예전 동작
    const hb = heroBox(); if (!hb) return;
    const c = TG.R.camera, cvr = TG.R.renderer.domElement.getBoundingClientRect(), H = cvr.height || innerHeight, rx = PL.root.position.x, rz = PL.root.position.z;
    c.updateMatrixWorld();
    let head = 1e9;
    for (const x of [hb.x0, hb.x1]) for (const z of [hb.z0, hb.z1]) { _fv.set(rx + x, hb.top, rz + z).project(c); head = Math.min(head, cvr.top + (1 - _fv.y) / 2 * H); }
    _fv.set(rx, 0, rz).project(c); const feet = cvr.top + (1 - _fv.y) / 2 * H;
    const L = pick.getBoundingClientRect().bottom + 8, fc = cam.dist / 9.6;
    // 쎌 말풍선(오른쪽 아래) 과 겹치면 옆으로: 위 네 모서리 오른쪽 끝이 말풍선 왼쪽 6px 안으로 들어오면 그만큼 목표점을 오른쪽으로(= 주인공이 왼쪽으로). 최대 1.6·f, 머리쪽만 봄
    const bub = document.querySelector('#sselTitle .gtxt');
    if (bub && bub.offsetParent) {
      const br = (TG.PLAZA_RES && TG.RES && TG.RES.plazaBub && TG.RES.plazaBub()) || bub.getBoundingClientRect(); // 11-29 광장 주민이 서 있으면 말풍선 「3줄 자리」 기준(줄 수 바뀔 때마다 주인공이 왔다 갔다 하지 않게 — js/resident.js)
      let right = -1e9, hLo = -1e9; // 머리쪽(키 62% 위)만 — 몸·발은 말풍선 뒤여도 됨
      for (const x of [hb.x0, hb.x1]) for (const z of [hb.z0, hb.z1]) for (const y of [hb.top * 0.62, hb.top]) { _fv.set(rx + x, y, rz + z).project(c); right = Math.max(right, cvr.left + (_fv.x + 1) / 2 * cvr.width); hLo = Math.max(hLo, cvr.top + (1 - _fv.y) / 2 * cvr.height); }
      _fv.set(rx, 0, rz).project(c); const fx0 = _fv.x; _fv.set(rx + 1, 0, rz).project(c); const ppu = Math.abs(_fv.x - fx0) / 2 * cvr.width || 1;
      const yOv = br.bottom > head && br.top < hLo, over = yOv ? right - (br.left - 6) : -1e9, cur = G.titleShift || 0;
      const base = cam.x - (rx - 3.0 * fc); // 지금 카메라가 실제로 옮겨 가 있는 만큼(목표값 아님 — 따라가는 중에 쌓이지 않게)
      let want = cur;
      if (over > 0) want = base + over / ppu; else if (!yOv) want = 0; else if (over < -24) want = base + (over + 24) / ppu;
      want = TG.clamp(want, 0, 1.6 * (G.titleFit || 1));
      G.titleShiftT = want; if (snap) G.titleShift = want;
    }
    if (!(feet > L + 20)) return;
    const need = TG.clamp(fc * (feet - head) / (feet - L), 1, 1.8);
    G.titleFitT = need; if (snap || !G.titleFit) G.titleFit = need;
  }

  // ── 매 프레임: 밀린 시간만큼 규칙 계산을 1/60초 걸음으로 돌리고, 그리기는 한 번 ──
  function frame(now) {
    requestAnimationFrame(frame);
    const rdt = TG.clamp((now - last) / 1000 || 0.016, 0, 0.1) * (api.slowK || 1); // 11-25 타격감: api.slow(k) = 느린 재생(시험 캡처용, 규칙·그림 시간이 같이 느려져 결과 불변)
    last = now;
    TG.R.trackFrame(rdt);
    TG.R.renderer.info.reset();
    if (!G.paused && !TG.H.portrait && !G.skillOpen) { // 11-18 내 리믹스 카드 창 동안 규칙 걸음 멈춤
      const k = api.simK || 1;
      acc += rdt * k;
      let n = 0; const maxN = 5 * k;
      while (acc >= DT && n < maxN) { acc -= DT; n++; simTick(); }
      if (acc >= DT) acc = 0; // 너무 밀리면 버림 (느린 기기에서 멈춤 방지)
    }
    const al = G.paused || G.cardOpen || G.freeze > 0 ? 1 : TG.clamp(acc / DT, 0, 1);
    draw(rdt, al);
  }

  // 규칙 계산 한 걸음. 카드 고르는 중·히트 스톱 중에는 시간이 흐르지 않음
  function simTick() {
    if (G.cardOpen) {
      let c = null; // 11-18: −1 = 다시 뽑기, 0~2 = 고름, null = 기다림
      if (G.replay) c = G.replay.cards[G.cardN] != null ? G.replay.cards[G.cardN] : 0;
      else if (G.inReroll) { G.inReroll = false; c = -1; }
      else if (G.inCard >= 0) c = G.inCard;
      else if (G.bot && (G.fast || performance.now() - G.cardAt > 900)) c = botCard();
      else if (G.fast) c = 0;
      if (c == null) return;
      if (c === -1) { if (!doReroll() && G.replay) chooseCard(0); return; } // 재현 기록의 −1 은 같은 상태라 늘 성공(못 하면 첫 장)
      chooseCard(c);
      return;
    }
    if (G.freeze > 0) { if (G.fast) G.freeze = 0; else { G.freeze--; G.hsFrames = (G.hsFrames || 0) + 1; return; } } // 11-25 타격감: 히트 스톱은 연출(그림·실제 시간)만 — 빠른 시험(api.run)에선 건너뜀 → 시험 결과·재현 해시가 히트 스톱 길이와 무관. hsFrames = 멈춘 걸음 수(시험용)
    step(nextInput());
    G.tick++;
    if (G.tick % 30 === 0 && !G.snap) { // 11-30 보스 퐁 뒤(G.snap)는 해시에 안 넣음 — 줍는 움직임이 달라도 같은 판 확인값
      const p = P();
      const q = (Math.round(p.x * 1000) * 73856093) ^ (Math.round(p.z * 1000) * 19349663) ^ (G.notes * 83492791) ^ (G.popped << 8) ^ TG.F.list.length ^ (Math.round(G.gauge * 10) << 16) ^ (p.hp << 24);
      G.hash = (Math.imul(G.hash, 31) + q) | 0;
    }
  }

  // 이번 걸음의 입력: 재생 중이면 기록에서, 아니면 봇·사람 입력을 1/100 단위로 잘라 기록
  function nextInput() {
    let ix = 0, iz = 0, fl = 0;
    const rp = G.replay;
    if (rp && G.rec) {
      const t = rp.ticks;
      if (G.rpI < t.length) {
        ix = t[G.rpI]; iz = t[G.rpI + 1]; fl = t[G.rpI + 2];
        if (++G.rpN >= t[G.rpI + 3]) { G.rpI += 4; G.rpN = 0; }
      } else G.replayDone = true;
    } else {
      let m = { x: 0, z: 0 }, f = { on: false, a: null };
      if (G.phase === 'loot' && !P().resting) { m = readMove(); if (G.testIn) m = { x: G.testIn.x || 0, z: G.testIn.z || 0 }; } // 11-30 톱니 줍기: 이동만(소리·큰 소리 X)
      else if (isPlay() && !P().resting) {
        m = G.bot ? botInput(DT) : readMove();
        f = readFire();
        if (G.bot) { const h = readMove(); if (h.x || h.z) m = h; }
        // 시험용: 봇(?auto=1)과 __tg.autoFire(true) 는 「소리」를 누르고 가장 가까운 대상을 겨누는 입력을 대신 넣음(사람 조작에는 절대 안 켜짐). 기록에는 보통 입력으로 남음
        if ((G.bot || G.testAuto) && !f.on && !isAuto()) { const p = P(), t = TG.WV.target(p.x, p.z, TG.WV.stat(p.stillLv || 0).range - 0.3); if (t) f = { on: true, a: TG.dm.atan2(t.x - p.x, t.z - p.z) }; }
        if (G.testIn) { const q = G.testIn; m = { x: q.x || 0, z: q.z || 0 }; f = { on: !!q.fire, a: q.aim == null ? null : q.aim }; if (q.big) G.inBig = true; } // 시험용: __tg.input()
      }
      ix = Math.round(TG.clamp(m.x, -1, 1) * 100); iz = Math.round(TG.clamp(m.z, -1, 1) * 100);
      // 입력 깃발: 1 = 큰 소리, 2~4 = 쉼터 고르기, 8 = 「소리」 누름, 16~4112 = 겨눈 방향(0 = 안 겨눔, 1~256), 8192 = 자동 모드
      // 8192 = 자동 모드(소리 방울이 가까운 안개에 저절로). 멈춤 창에서 바꾸면 그 걸음부터 기록에 남음 → 재생도 같음
      fl = (G.inBig ? 1 : 0) | ((G.inPick + 1) << 1) | (f.on ? 8 : 0) | ((f.on ? aimCode(f.a) : 0) << 4) | (isAuto() ? 8192 : 0) | (G.inStar ? 16384 : 0) | (G.inSkipStar ? 32768 : 0); // 11-25 유니크 ★ 누름 16384 · 연출 건너뛰기 32768(사람 입력만 — 봇·자동은 0)
    }
    G.inBig = false; G.inPick = -1; G.inStar = false; G.inSkipStar = false;
    if (G.rec && !G.snap && G.phase !== 'title' && G.phase !== 'intro' && G.phase !== 'result') { // 11-30 보스 퐁 뒤 걸음(줍기·끝 포즈)은 기록 안 함
      const t = G.rec.ticks, n = t.length;
      if (n && t[n - 4] === ix && t[n - 3] === iz && t[n - 2] === fl) t[n - 1]++; else t.push(ix, iz, fl, 1);
    }
    return { x: ix / 100, z: iz / 100, big: !!(fl & 1), pick: ((fl >> 1) & 3) - 1, fire: !!(fl & 8), aim: aimOf((fl >> 4) & 511), auto: !!(fl & 8192), star: !!(fl & 16384), starSkip: !!(fl & 32768) };
  }

  function step(inp) {
    const dt = DT, p = P();
    G.realT += dt;
    runAfters();
    if (G.phase === 'intro') updateIntro(dt);
    const play = isPlay(), lootOn = G.phase === 'loot'; // 11-30 loot = 톱니 줍기(G.time 은 안 흐름 = 기록·순위 시간에 0초)
    const input = (play || lootOn) && !p.resting ? inp : { x: 0, z: 0 };
    if (lootOn) updateLoot(dt);
    if (play) {
      G.time += dt;
      if (G.phase === 'floor') updateSpawns(dt);
      else if (G.phase === 'shelter') updateShelter(dt, inp);
      else if (G.phase === 'bossIntro') updateBossIntro(dt);
      if (G.bench) benchTick(dt);
      updateFire(dt, input, inp);
      if (G.phase === 'floor' || G.phase === 'boss') { G.playTicks++; if (inp.auto) G.autoTicks++; }
      if (inp.big && !(TG.H4 && TG.H4.press && TG.H4.press(G)) && !bigSound() && G.realT - (G.denyT || -9) > 0.4) { // 12-07 로키 「다 같이~ 뛰어!」: 기다리는 중이면 두 번째 누름을 「뛰어!」로 씀(다른 주인공은 늘 false) // 못 쓸 때도 반응: 버튼 흔들림 + 짧은 소리 + 한마디
        G.denyT = G.realT; TG.H.bigDeny(G.gauge < 100 ? '아직!' : '잠깐!'); TG.A.ui(0.55);
      }
      if (inp.star && TG.U) TG.U.press(); if (inp.starSkip && TG.U) TG.U.skip(); // 11-25 유니크 ★(기록 깃발과 같은 길)
      reviveTick(dt); // 11-18 다시 일어나기 카운트(쓰러진 채)
      TG.C.sim(dt, p, G);
      if (TG.H4) TG.H4.sim(dt, p, G, input); // 12-06 주민4플레이: 특성(깡총 출발·아침 걸음·장난 우비)·낙하산 박자·햇님 박자·깜짝 물통·별 반짝이(그 주인공일 때만)
      TG.WV.zones(dt, G); // 11-17 쎄니 물감 구역(느려짐·도트) — 안개 움직임 전에, 카드가 되돌린 slowK 에 곱함
      if (RULE.dial || RULE.bubble) resSim(dt, p);
      if ((RULE.tempo || RULE.coil || RULE.splash || RULE.sun) && (G.phase === 'floor' || G.phase === 'boss')) res5Sim(dt, p); // 12-06 주민5던전 장치(템포·고리 끌기·분수·햇살 시계) // 11-28 주민 던전 장치(POY 다이얼 발판 느려짐·LOKI 점프 시계) — slowK 에 곱함
      updateHints(dt, input);
      updateArrow();
    } else { p.charging = false; p.stillLv = 0; G.fireOn = false; p.keepFace = false; }
    if (G.phase === 'covered') updateCovered(dt);

    if (TG.U) TG.U.sim(dt); // 11-25 유니크 ★ 연출·보너스 시계(C.sim 이 되돌린 slowK 뒤·F.update 앞 — 보라 세상 느려짐)
    p.sim(dt, input, play || G.phase === 'intro' || lootOn);
    { // 층 난이도: 새로 나온 안개의 이동 속도에 그 층 배율을 한 번 곱함 (보스전에 나오는 것은 그대로)
      const fk = G.phase === 'floor' ? FL(G.floor).spd : LK.spd, L = TG.F.list;
      for (let i = 0; i < L.length; i++) { const u = L[i]; if (!u.gk) { u.gk = 1; u.spd *= fk; u.gx = u.x; u.gz = u.z; u.gs = 1; if (LK.hp !== 1 && u.kind !== 'cocoon') { u.hp = u.maxHp = Math.max(1, Math.round(u.maxHp * LK.hp)); } } } // 11-24 단계 배율: 튼튼함(hp)·빠르기
      // 상자·난간에 끼어 2초 넘게 제자리인 안개는 옆으로 통 밀어 줌 (층이 안 끝나는 일 방지)
      if (G.tick % 120 === 0 && play) for (let i = 0; i < L.length; i++) {
        const u = L[i]; if (u.state !== 'live' || u.kind === 'cocoon' || u.kind === 'tick' || u.spawnT < 2) continue;
        const dx = p.x - u.x, dz = p.z - u.z, d = TG.dm.hypot(dx, dz) || 1;
        if (d > 5 && TG.dm.hypot(u.x - u.gx, u.z - u.gz) < 0.3) { u.gs = -u.gs; u.vx += (dz / d) * 7 * u.gs; u.vz += (-dx / d) * 7 * u.gs; }
        u.gx = u.x; u.gz = u.z;
      }
    }
    TG.F.update(dt, G.realT, p, G);
    TG.WV.update(dt, G);
    if (RULE.drum && (G.phase === 'floor' || G.phase === 'boss')) resDrum(dt);
    if (RULE.echo5) res5Echo(dt); // 12-06 WOAD 잔향 밀쳐내기 // 11-28 KILLATON 정글 북(파동이 북에 닿으면 둥! 링)
    TG.FL.sim(dt, p, G, play && (G.phase === 'floor' || G.phase === 'boss' || G.phase === 'shelter'));
    TG.AS.sim(dt, p, G, G.phase === 'floor' || G.phase === 'boss');
    G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
    if (TG.PET) TG.PET.simStep(dt); // 11-30 꼬마 쎌 펫 이동 +10% 시계
    G.gaugeLock = Math.max(0, G.gaugeLock - dt); G.hsCd = Math.max(0, G.hsCd - dt);

    if (G.phase === 'bossEnd') {
      G.endT += dt;
      if (G.cu) updateCloseup(dt);
      else if (G.endT > 3.9) finish(true);
    }
    // 레벨업 카드: 놀이 중 안전할 때 열림
    if (G.pendingCards > 0 && (G.phase === 'floor' || G.phase === 'boss' || G.phase === 'shelter') && !p.airborne && !p.resting) openCard();
  }

  // 남은 안개 화살표(11-16 대표 3차): 층에 안개가 ARROW.few 개 이하 남았는데 ARROW.wait 초 동안 하나도 못 터뜨리면 가장 가까운 남은 안개를 고름(규칙 쪽 — 그림에는 영향 없음, 기록·해시 무관).
  // 그리기(drawArrow)가 그 안개가 화면 밖일 때만 가장자리에 화살표를 띄움. 미니맵은 남은 안개 점을 깜빡임(hud.js). 쎌 「저쪽에 안개가 남았어!」 한 층에 한 번
  const ARROW = { wait: 8, few: 3 };
  function updateArrow() {
    if (G.phase !== 'floor' || G.floorDone || G.bench) { G.arrowU = null; return; }
    const p = P(); let n = 0, best = null, bd = 1e18;
    for (const u of TG.F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon' || u.kind === 'tick' || u.spawnT < 0) continue;
      n++; if (n > ARROW.few) { G.arrowU = null; return; }
      const d = TG.dm.ipow((u.x - p.x), 2) + TG.dm.ipow((u.z - p.z), 2); if (d < bd) { bd = d; best = u; }
    }
    G.arrowU = best && G.time - G.lastPopT >= ARROW.wait ? best : null;
  }
  const _av = new T.Vector3();
  function drawArrow() {
    const u = G.arrowU, H = TG.H;
    if (!u || !isPlay() || G.paused || G.cardOpen) { if (G.arrowShown) { G.arrowShown = false; H.arrowHide(); } return; }
    const R = TG.R, W = R.w, Hh = R.h, s = H.s || 1, m = 44 * s;
    _av.set(u.x, (u.y || 0) + 1.0, u.z).project(R.camera);
    const sx = (_av.x * 0.5 + 0.5) * W, sy = (-_av.y * 0.5 + 0.5) * Hh, behind = _av.z > 1;
    if (!behind && sx > m && sx < W - m && sy > m && sy < Hh - m) { if (G.arrowShown) { G.arrowShown = false; H.arrowHide(); } return; } // 화면 안에 들어오면 사라짐
    const p = P(); _av.set(p.rx, 1.0, p.rz).project(R.camera);
    const cx = (_av.x * 0.5 + 0.5) * W, cy = (-_av.y * 0.5 + 0.5) * Hh;
    let dx = sx - cx, dy = sy - cy; if (behind) { dx = -dx; dy = -dy; }
    const ang = TG.dm.atan2(dy, dx), l = TG.dm.hypot(dx, dy) || 1;
    // 주인공 자리에서 그 방향으로 뻗어 화면 가장자리(여백 m)에 닿는 점
    let k = 1e9; if (dx > 0) k = Math.min(k, (W - m - cx) / dx); if (dx < 0) k = Math.min(k, (m - cx) / dx); if (dy > 0) k = Math.min(k, (Hh - m - cy) / dy); if (dy < 0) k = Math.min(k, (m - cy) / dy);
    if (!(k < 1e8)) k = 1; k = Math.max(0, Math.min(k, 1)); // 안개가 여백 안쪽이면 그 자리까지만
    const ex = TG.clamp(cx + dx * k, m, W - m), ey = TG.clamp(cy + dy * k, m * 1.6, Hh - m); // 위쪽은 HUD(얼굴·게이지)에 안 걸리게 조금 더 아래
    H.arrowAt(ex, ey, ang);
    if (!G.arrowShown) { G.arrowShown = true; if (!G.arrowSaid) { G.arrowSaid = true; SSEL('think', '저쪽에 안개가 남았어!', 2.6); } }
  }

  // 첫 30초 한 줄 안내: 움직이기 → 「소리」 꾹 → 끌어 겨누기 → 줍기 → 큰 소리 (긴 설명창 없음)
  function updateHints(dt, input) {
    const H = TG.H;
    if (G.hintStage === 0) {
      H.hintSet(TG.isTouch ? (G.settings.lefty ? '오른쪽 엄지로 움직여요' : '왼쪽 엄지로 움직여요') : 'WASD로 움직여요');
      G.moved += TG.dm.hypot(input.x, input.z) * dt;
      if (G.moved > 0.7 || G.shots > 0) G.hintStage = 1;
    } else if (G.hintStage === 1) {
      H.hintSet(isAuto() ? '가까운 안개에 소리 방울이 저절로 나가요' : TG.isTouch ? '「' + TG.hero.shotName + '」 버튼을 꾹 누르고 있어요' : '마우스 왼쪽 버튼을 꾹 누르고 있어요');
      if (G.shots >= 3) { G.hintStage = isAuto() ? 3 : 2; G.hintT = 0; if (isAuto()) H.hintSet(null); }
    } else if (G.hintStage === 2) {
      G.hintT += dt;
      if (isAuto()) { G.hintStage = 3; H.hintSet(null); return; } // 도중에 자동으로 바꾸면 겨누기 안내는 건너뜀
      H.hintSet(TG.isTouch ? '누른 채 끌면 그쪽으로 나가요' : '마우스가 가리키는 쪽으로 나가요');
      if (G.aimShots >= 2 || G.hintT > 7) { G.hintStage = 3; H.hintSet(null); }
    } else if (G.hintStage === 3) {
      if (G.notes >= 3) { G.hintStage = 4; H.hintSet(null); }
      else if (TG.F.notes.length || G.notes > 0) H.hintSet('음표 방울을 주워요');
      else H.hintSet(null);
    } else if (G.hintStage === 4) {
      if (G.gauge >= 100) H.hintSet(TG.isTouch ? '「' + TG.hero.bigSay + '」 버튼을 눌러요!' : 'E 키로 큰 소리 「' + TG.hero.bigSay + '」!');
      else if (G.gaugeLock > 0) { G.hintStage = 5; H.hintSet(null); if (G.tutRun) SSEL('cheer', '좋아! 움직이기·줍기·큰 소리 다 배웠어!', 2.8, 1.2); }
    }
  }

  // ── 그리기 (화면 주사율). al = 걸음 사이 보간 비율 ──
  function draw(rdt, al) {
    const p = P();
    const vis = G.paused || G.freeze > 0 || G.skillOpen ? 0 : rdt; // 히트 스톱·내 리믹스 카드 창 동안은 그림도 멈춤
    G.drawT += vis;
    const play = isPlay();
    { // 조준 부채꼴: 「소리」를 누르는 동안 쏘는 쪽에 또렷하게, PC 는 안 눌러도 마우스 쪽에 옅게
      const live = (G.phase === 'floor' || G.phase === 'boss') && !p.resting, human = !G.replay && !G.bot && !G.testIn;
      p.aimR = TG.WV.stat(p.stillLv || 0).range;
      if (live && G.fireOn) { p.aimK = G.autoOn ? 0.55 : 1; p.aimDir = G.fireDir; } // 자동으로 나갈 때는 옅게
      else if (live && human && !TG.isTouch && mouse.seen) { p.aimK = 0.4; p.aimDir = mouseDir(); }
      else p.aimK = 0;
      TG.H.sndBtn(fire.id != null || (G.fireOn && !human), fire.kx, fire.ky);
    }
    p.draw(vis, al);
    TG.F.draw(vis, G.drawT, p, al);
    if (TG.LOOT) TG.LOOT.draw(G.drawT, al); // 11-30 톱니 조각
    TG.WV.draw(al, vis, G.drawT);
    TG.C.draw(vis, G.drawT, p);
    TG.FL.draw(G.drawT);
    TG.AS.draw(vis, G.drawT, al);
    if (TG.RES) TG.RES.draw(vis); // 11-28 주민 던전 주인 3D(그림만)
    if (TG.PET) { try { TG.PET.draw(vis); } catch (e) { if (!G.petErr) { G.petErr = 1; console.warn('펫 그림 오류(게임은 계속)', e); } } } // 11-30 펫 따라다니기·말풍선·화살표·알림(그림만)
    if (TG.PLAZA2 && TG.PZ2) pzCall('draw', vis); // 11-30 광장 새 설계 8명(그림만 — 규칙·기록과 무관)
    // 배경 기계: 보스가 나타날 때 잠깐 느려짐
    G.machK = TG.damp(G.machK, G.machSlow ? 0.08 : 1, G.machSlow ? 5 : 2.5, rdt);
    G.arT += vis * G.machK;
    TG.AR.update(vis * G.machK, G.arT, play ? p : null);
    TG.AR.beat(TG.dm.ipow(Math.max(0, TG.dm.cos(G.arT * Math.PI * 2 / 0.5)), 4));
    TG.FX.crowd = TG.F.list.length; // 꾸밈 입자 상한(마릿수에 따라 줄임)
    TG.FX.update(vis, null);
    { // 11-24 모쉬 「깜깜 안개」·보스 어둠 변형: 살아 있는 깜깜 안개 수 / 어둠 보스전 → 빛을 어둑하게(그림만, 규칙 X). 불 켜짐은 퐁 순간 bloomPulse
      const nd = RULE.dark ? F_count('dark') : 0, bd = RULE.boss && RULE.boss.var === 'dark' && G.phase === 'boss' && TG.F.boss && TG.F.boss.stun <= 0 ? (RULE.boss.dim || 1) : 0;
      G.darkK = TG.damp(G.darkK || 0, Math.min(1, nd * 0.5 + bd * 0.6), 2.5, rdt);
      if (G.darkK < 0.002 && (G.darkK0 || 0) < 0.002) G.darkK = 0; G.darkK0 = G.darkK;
    }
    TG.R.hemi.intensity = TG.damp(TG.R.hemi.intensity, (G.hemiT || 1.35) * (1 - 0.42 * (G.darkK || 0)) * (G.lvHemiK || 1) * (TG.AR.flK ? TG.AR.flK.hemi : 1), 2.5, rdt); // 11-27 × 층별 맵 모습 반구광 배율(0.9 이상) // 11-24 단계 분위기 배율(밤 0.9 까지만)
    if (RULE.tiles && isPlay() && !G.paused && G.phase !== 'shelter') { // 11-24 쎄니 「리듬 타일」(그림만): 걸으면 발밑 타일이 박자 색으로 켜짐
      G.tileT = (G.tileT || 0) + vis; if (p.speed > 0.6 && G.tileT >= 0.22) { G.tileT = 0; G.tileN = (G.tileN || 0) + 1; TG.FX.ring(p.x, p.z, { r0: 0.3, r1: 1.5, dur: 0.38, color: [0xc39bff, 0x8ff4ff, 0xff9ccb, 0xfff0a8][G.tileN % 4], width: 0.22, hdr: 1.1, alpha: 0.8 }); }
    }
    if (RULE.seed && isPlay() && !G.paused) for (const u of TG.F.list) if (u.seed && u.state === 'live' && TG.fr() < 0.2) TG.FX.emit(TG.FX.CELL.heart, u.x + TG.fra(-0.3, 0.3), 0.25, u.z + TG.fra(-0.3, 0.3), { vy: 0.2, life: 0.35, size: 0.38, size1: 0.3, color: [2.3, 0.6, 0.7], rot: 0, alpha: 0.9 }); // 11-24 베리 「씨앗 안개」: 열매 위에 앉아 있음(그림만)
    { const b = TG.F.boss; if (b && b.cute && b.variant === 'tree' && b.state === 'fight' && b.phase === 0 && !G.paused) { G.zzT = (G.zzT || 0) + vis; if (G.zzT >= 1.3) { G.zzT = 0; G.zzN = (G.zzN || 0) + 1; TG.FX.text('zZ…', b.x + 2.2 * b.scale, 5.2 * b.scale + 0.8, b.z, 'word'); } } } // 11-24 베리 「잠꾸러기 큰 나무」: 아직 자는 동안(1단계) zZ 표시(그림·글만)
    if (DUNGEON.beat && isPlay() && !G.paused) { // 11-24 허조교 「구령 박자」(그림·글만): 박마다 줄 안개 위 반짝, 4박마다 「하나! 둘!」 구령 글
      const bt = 60 / DUNGEON.beat.bpm; G.beatT = (G.beatT || 0) + vis;
      if (G.beatT >= bt) { G.beatT -= bt; G.beatN = (G.beatN || 0) + 1; let first = null; for (const u of TG.F.list) if (u.state === 'live' && u.line) { if (!first) first = u; TG.FX.emit(TG.FX.CELL.sparkle, u.x, u.y + 1.5 * u.scale, u.z, { vy: 1.6, life: 0.25, size: 0.4, size1: 0, color: [2.4, 2.4, 1.2] }); }
        if (first && G.beatN % 4 === 0 && DUNGEON.beat.call) { TG.FX.text(DUNGEON.beat.call[((G.beatN / 4) | 0) % DUNGEON.beat.call.length], first.x, first.y + 2.4 * first.scale, first.z, 'word'); G.callN = (G.callN || 0) + 1; } }
    }
    if (TG.isTouch && TG.H.hud && !TG.H.hud.classList.contains('hide')) {
      const s = TG.H.s, R = 56 * s;
      if (stick.id == null) { const vp = TG.vp(); const ix = G.settings.lefty ? vp.w - 100 * s : 100 * s; TG.H.stickAt(ix, vp.h - 92 * s, 0, 0, false); }
      else { const l = TG.dm.hypot(stick.x, stick.y), k = l > 1 ? 1 / l : 1; TG.H.stickAt(stick.ox, stick.oy, stick.x * k * R, stick.y * k * R, true); }
    }
    document.body.classList.toggle('ended', G.phase === 'result' || G.phase === 'bossEnd' || G.phase === 'covered');
    document.body.classList.toggle('loot', G.phase === 'loot'); // 11-30 톱니 줍기: 스틱만 보이고 소리·큰 소리 단추는 숨김
    document.body.classList.toggle('cine', G.phase === 'bossIntro');                 // 보스 등장 확대 동안 HUD 숨김
    document.body.classList.toggle('panelOpen', G.phase === 'result' || G.paused);   // 결과·쉬어가기·멈춤 패널 뒤로 HUD 가 비치지 않게
    if (TG.H.hud && !TG.H.hud.classList.contains('hide')) TG.H.update(rdt, G);
    aqTick(); // 12-01 판 안 자동/수동 단추
    updateCamera(rdt);
    drawArrow();
    TG.R.U.uTime.value = G.drawT;
    TG.R.render(rdt);
    G.drawCalls = TG.R.renderer.info.render.calls; G.tris = TG.R.renderer.info.render.triangles;
  }

  function finish(clear) {
    G.phase = 'result';
    const p = P();
    const stars = clear ? 3 : (G.bossStarted ? 2 : 1);
    if (G.cu) endCloseup();
    TG.H.hintSet(null); TG.H.hideCards(); TG.H.hideShelter(); TG.H.gruntHide();
    if (!clear) { TG.A.stopBgm(0.3); G.after(8, () => TG.A.bgm('bgm_win', 0.1, false)); p.setRest(true); }
    else { TG.A.bgm('bgm_win', 0.25, false); p.stopSpecial(); p.playSpecial('victory'); }
    if (TG.H.lootShow) TG.H.lootShow(false);
    const S = G.snap || { time: G.time, tick: G.tick, hash: G.hash, notes: G.notes, popped: G.popped, combo: G.maxCombo, level: G.level, hurts: G.hurts, cards: G.cardN, rescued: G.rescued, floor: G.floor }; // 11-30 깬 판은 보스 퐁 순간 찍은 값(줍기·끝 포즈 동안 바뀐 것 X)
    G.result = { clear, time: S.time, fogs: S.popped, combo: S.combo, notes: S.notes, stars, tick: S.tick, hash: S.hash, level: S.level, rescued: S.rescued, floor: S.floor, boss: !!G.bossStarted, hurts: S.hurts, cards: S.cards,
      atk: G.autoTicks <= 0 ? 'manual' : G.autoTicks >= G.playTicks ? 'auto' : 'mixed', autoShots: G.autoShots, dungeon: DUNGEON.id, dungeonName: DUNGEON.name, lv: LV, lvName: TG.LEVELS[LV].name, tut: !!G.tutRun, rank: !!G.rankMode };
    if (G.pet) G.result.pet = { id: G.pet.id, fx: !!G.pet.fx, trial: !!G.pet.trial, trialLeft: G.pet.trialLeft == null ? null : G.pet.trialLeft }; // 11-30 펫(결과 화면 한 줄·시험)
    if (G.lootInfo) G.result.loot = G.lootInfo; // 11-30 줍기 기록(시험·베타 측정용 — 시간·해시엔 안 들어감)
    const net = G.netRun && !G.replay && TG.net && TG.net.active() ? G.netRun : null; // 11-27 카드 2단계: 서버 판 = 톱니·카드·점수는 서버가 검산 뒤 지급(js/net.js submit) — 기기 지급 X
    if (net) { G.result.net = { runId: net.id, mode: net.mode, status: 'pending' }; if (clear && !G.tutRun && !G.rankMode && TG.DN.hasLevels(DUNGEON.id)) { const ci = TG.DN.markClear(DUNGEON.id, LV); G.clearInfo = ci; G.result.stamp = { first: ci.first, next: ci.next, nextName: ci.next ? TG.LEVELS[ci.next].name : null, box: null, gear: TG.LEVELS[LV].gear }; } TG.net.submit(net, G.rec, G.result); }
    else if (clear && G.paid) { // 11-30 보스 퐁 순간 이미 지급(도장·톱니·카드) → 결과 화면에 그대로
      G.result.stamp = G.paid.stamp; if (G.paid.gear) G.result.gear = G.paid.gear; if (G.paid.card) G.result.card = G.paid.card;
    } else if (clear && !G.replay && !G.bot && !G.tutRun && !G.rankMode && TG.DN.hasLevels(DUNGEON.id)) { // 11-28 대표: 끝까지 모드(서버 판·?rank=1)는 도장·단계 열림 안 찍음(톱니·카드도 원래 안 줌) // 11-24 단계 도장(베타 깃발이면 연습 던전도 단계 있음): 깬 최고 단계 저장 → 다음 단계 열림, 첫 클리어 상자(글만 — 톱니 지갑은 다음 일)
      const ci = TG.DN.markClear(DUNGEON.id, LV); G.clearInfo = ci;
      G.result.stamp = { first: ci.first, next: ci.next, nextName: ci.next ? TG.LEVELS[ci.next].name : null, box: ci.boxNew ? TG.LEVELS[LV].box : null, gear: TG.LEVELS[LV].gear };
      // 11-24 톱니 지갑(js/wallet.js): 깬 판 톱니 + 첫 클리어 상자를 실제로 지급(기기 저장). 하루 8판까지 100%, 그 뒤 30% + 쎌 휴식 안내(v8 ㉝). 끝까지 모드(?rank=1)는 순위 보상(서버 몫 12/3)이라 여기선 안 줌 [대표 확인]
      if (TG.W && !G.rankMode) G.result.gear = TG.W.payout({ lv: LV, dun: DUNGEON.id, box: ci.boxNew, pet: TG.PET ? TG.PET.endTag() : null });
      // 11-25 카드 1단계(js/collect.js): 깨면 그 던전 주인 카드 1장(하루 6장) + 첫 클리어 상자 카드(짝수 단계, 상한 밖). 지갑 지급 뒤에(상자 몫 숫자 맞춤). 끝까지 모드는 서버 몫 [대표 확인]
      if (TG.K && !G.rankMode) G.result.card = TG.K.award({ dun: DUNGEON.id, lv: LV, box: ci.boxNew && !!TG.LEVELS[LV].boxCard, dupGear: TG.PET ? TG.PET.dupTag() : false });
    } else if (!clear && !G.replay && !G.bot && !G.tutRun && !G.rankMode && TG.W && TG.DN.hasLevels(DUNGEON.id)) { // 11-25 쓰러져도 성장(회의 1-4): 도달 층(1·2·3층·보스 = 4칸) 비율 × 판 톱니 × 최대 60%
      G.result.fall = TG.W.payoutFall({ lv: LV, dun: DUNGEON.id, reached: G.bossStarted ? 4 : Math.max(1, Math.min(3, G.floor | 0)), of: 4, pet: TG.PET ? TG.PET.fallTag() : null }); // 11-30 꼬마 쎌 펫 위로 톱니 70%
    }
    if (G.tutRun && (clear || G.hintStage >= 5)) { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) { /* 무시 */ } } // 끝까지 깼거나 큰 소리까지 배웠으면 튜토리얼 끝
    TG.H.showResult(G.result);
  }

  // bench: 안개 80마리 + 이펙트 강제
  function benchTick(dt) {
    const F = TG.F;
    const n = F.count('bubble');
    for (let i = n; i < 80; i++) {
      const a = TG.sr() * 6.28, r = TG.srr(4, 13);
      const u = F.spawn('bubble', TG.clamp(P().x + TG.dm.cos(a) * r, -18, 18), TG.clamp(P().z + TG.dm.sin(a) * r, -12, 12));
      if (u) u.spawnT = 0.5;
    }
    if (F.count('clump') < 4) spawnGroup('clump', 1);
    if (F.count('tick') < 5) F.spawnTickLine(5, P().x, P().z);
    G.gaugeLock = 0; G.gauge = Math.min(100, G.gauge + dt * 6);
    G.benchT = (G.benchT || 0) + dt;
    if (G.benchT > 0.25) { G.benchT = 0; TG.FX.popBurst(TG.srr(-8, 8) + P().x, 1, TG.srr(-5, 5) + P().z, 1); }
  }

  // ── 시험 훅 ──
  const ensurePlay = () => { if (!isPlay()) startPlay(true); };
  const api = {
    state() {
      if (G.phase === 'loading' || !TG.PL.root) return { phase: G.phase };
      const p = P(), F = TG.F;
      return {
        phase: G.phase === 'floor' ? 'floor' + G.floor : G.phase, floor: G.floor, tick: G.tick, time: +G.time.toFixed(2), lives: p.hp, maxLives: p.maxHp, shield: p.shield,
        fogLeft: +G.fogLeft().toFixed(3), fogs: F.list.filter((u) => u.state === 'live' && u.kind !== 'tick' && u.kind !== 'cocoon').length,
        ticks: F.list.filter((u) => u.kind === 'tick').length, echoes: F.count('echo'), cocoons: F.count('cocoon'), boss: F.boss ? { hp: F.boss.hp, state: F.boss.state, phase: F.boss.phase } : null,
        fps: +TG.R.fps.toFixed(1), drawCalls: G.drawCalls, tris: G.tris, pixelRatio: TG.R.pr, gauge: Math.round(G.gauge), gaugeLock: +G.gaugeLock.toFixed(2), combo: G.combo, maxCombo: G.maxCombo,
        notes: G.notes, level: G.level, xp: G.xp, popped: G.popped, rescued: G.rescued, revived: G.revived, cards: Object.assign({}, G.cards), cardOpen: G.cardOpen ? G.cardOpen.opts.slice() : null,
        still: p.stillLv || 0, shots: G.shots, autoShots: G.autoShots, autoOn: !!G.autoOn, atk: G.settings.atk, hurts: G.hurts, fire: !!G.fireOn, fireDir: +TG.angDiff(0, G.fireDir || 0).toFixed(3), particles: TG.FX.count(), waves: TG.WV.activeCount(), paused: G.paused, x: +p.x.toFixed(3), z: +p.z.toFixed(3), hash: G.hash, seed: G.seed, replayDone: !!G.replayDone,
        hero: TG.heroId, assist: TG.assistId, petal: TG.FL.petal || 0, flowers: TG.FL.count(), healed: TG.FL.healed || 0, waveFlowers: TG.WV.flowers || 0, as: TG.AS.state(),
        danceN: G.danceN || 0, dancePops: G.dancePops || 0, dancing: F.list.filter((u) => u.state === 'live' && u.dance > 0).length, flyN: G.flyN || 0, flying: F.list.filter((u) => u.state === 'live' && !!u.fly).length,
        beamOn: !!(TG.WV.beam && TG.WV.beam.on), beamT: TG.WV.beam ? +TG.WV.beam.t.toFixed(2) : 0, beamPops: TG.WV.beamPops || 0, arrow: G.arrowU ? { id: G.arrowU.id, x: +G.arrowU.x.toFixed(2), z: +G.arrowU.z.toFixed(2) } : null, arrowShown: !!G.arrowShown, sinceLastPop: +(G.time - (G.lastPopT || 0)).toFixed(2),
        look: { id: F.lookId || null, name: F.lookName || null, map: TG.AR.mapId, mapVis: Object.keys(TG.AR.maps || {}).filter((k) => TG.AR.maps[k].group.visible), floorTex: TG.AR.floorMat && TG.AR.floorMat.map ? TG.AR.floorMat.map.uuid : null, mapMeshes: TG.AR.map ? TG.AR.map.group.children.length : 0, mapVerts: TG.AR.map ? TG.AR.map.verts || 0 : 0, lv: G.lvLook || 1, mood: (TG.LEVEL_LOOK && TG.LEVEL_LOOK[G.lvLook || 1] || {}).mood || null, bg: TG.R.scene.background.getHexString(), sun: TG.R.sun.color.getHexString(), sunK: +TG.R.sun.intensity.toFixed(2), fogFar: TG.R.scene.fog ? Math.round(TG.R.scene.fog.far) : null, floor: TG.AR.floorMat ? TG.AR.floorMat.color.getHexString() : null, mon: F.bubbleMesh ? F.bubbleMesh.material.color.getHexString() : null, glowK: F.lv ? F.lv.glowK : 0, boss: F.bossObj ? F.bossObj.mat.color.getHexString() : null, bossGeo: F.bossObj ? F.bossObj.mesh.geometry.uuid : null, bubbleGeo: F.bubbleMesh ? F.bubbleMesh.geometry.uuid : null, partsSpin: F.bossObj ? F.bossObj.partsSpin !== false : null, hemiK: G.lvHemiK || 1 }, // 11-24 던전별 모양·단계 색
        hub: { dungeon: DUNGEON.id, name: DUNGEON.name, tutDone: tutDone(), tutRun: !!G.tutRun, tag: (document.getElementById('hubTag') || {}).textContent || '', lv: LV, lvName: TG.LEVELS[LV].name, k: Object.assign({}, LK), sel: Object.assign({}, TG.DN.sel), cleared: TG.DN.cleared(DUNGEON.id), theme: G.themeId }, // 11-19 광장·튜토리얼 / 11-24 던전·단계
        floorCfg: { budget: FL(G.floor).budget, cap: FL(G.floor).cap, spd: +FL(G.floor).spd.toFixed(3), iv: FL(G.floor).iv.map((v) => +v.toFixed(3)) }, fogHp: F.list.filter((u) => u.state === 'live' && u.kind === 'bubble').map((u) => u.maxHp).slice(0, 5),
        cu: G.cu ? { t: +G.cu.t.toFixed(2), dur: G.cu.dur, skip: G.cu.skip, done: G.cu.done, home: G.cu.home } : null, camDist: +cam.dist.toFixed(2), bgm: TG.A.bgmName, tempLoops: Object.assign({}, TG.A.tempUsed || {}), skipShown: !!(TG.H.cuSkipBtn && !TG.H.cuSkipBtn.classList.contains('hide')), // 11-24 확대 연출·음악
        heroWait: G.heroWait || null, replayWait: G.replayWait || null, face: TG.PL.faceState ? TG.PL.faceState() : null,
        // 11-24 허조교·모쉬 던전 규칙 상태
        rule: Object.assign({}, RULE, { boss: RULE.boss ? RULE.boss.var : null }), beta: TG.beta(), r5: G.r5 ? Object.assign({}, G.r5, { echoW: G.r5.echoW.length, tT: +G.r5.tT.toFixed(2) }) : null, coils: TG.F.list.filter((u) => u.state === 'live' && u.coil).length, coilT: TG.F.list.filter((u) => u.coilT > 0).length, tk: (TG.F.list.find((u) => u.state === 'live' && u.tk) || {}).tk || null, res: G.res ? Object.assign({}, G.res, { pads: G.res.pads.map((q) => +q.cd.toFixed(2)), drums: G.res.drums.map((v) => +v.toFixed(2)) }) : null, dialT: TG.F.list.filter((u) => u.dialT > 0).length, bubs: TG.F.list.filter((u) => u.state === 'live' && u.bub).length, bubJ: TG.F.list.filter((u) => u.bubJ > 0).length, bossPat: TG.F.boss && TG.F.boss.pat ? TG.F.boss.pat.type + (TG.F.boss.pat.rush ? ':rush' : '') + (TG.F.boss.pat.rail ? ':rail' : '') + (TG.F.boss.pat.drum4 ? ':drum' + TG.F.boss.pat.drum4 : '') + (TG.F.boss.pat.two ? ':two' : '') + (TG.F.boss.pat.tick ? ':tick' + TG.F.boss.pat.tick : '') + (TG.F.boss.pat.echo8 ? ':echo' + TG.F.boss.pat.echo8 : '') + (TG.F.boss.pat.whip ? ':whip' + TG.F.boss.pat.whip : '') + (TG.F.boss.pat.out ? ':out' + TG.F.boss.pat.gaps.length : '') + (TG.F.boss.pat.sun ? ':sun' : '') : null, bossOrderN: TG.F.boss && TG.F.boss.order ? TG.F.boss.order.map((r) => r.length) : null, bossDrops: TG.F.boss ? TG.F.boss.drops.length : 0, bossLv: TG.F.boss ? TG.F.boss.lv || null : null, lineN: G.lineN || 0, lines: F.list.filter((u) => u.state === 'live' && u.line).length, wallPops: F.wallPops || 0, mirrorN: G.mirrorN || 0, mirrors: F.list.filter((u) => u.state === 'live' && u.mirror).length, mirrorChains: G.mirrorChains || 0,
        darkN: G.darkN || 0, darks: F.list.filter((u) => u.state === 'live' && u.dark).length, darkPops: G.darkPops || 0, darkK: +(G.darkK || 0).toFixed(3), hemi: +TG.R.hemi.intensity.toFixed(3), callN: G.callN || 0, beatN: G.beatN || 0, cuPose: p.cuPose ? { name: p.cuPose.name, t: +p.cuPose.t.toFixed(2) } : null, cuPoseK: +(TG.PL.cuPoseK || 0).toFixed(3), bossVar: F.boss ? (F.boss.variant || null) : null, bossOrder: F.boss && F.boss.order ? F.boss.order.length : 0,
        // 11-24 쎄니·베리 던전 상태(귀여운 보스·느림보·타일·씨앗·확대 동작)
        bossCute: !!(F.boss && F.boss.cute), bossGauge: F.boss && F.boss.cute ? +(1 - F.boss.hp / F.boss.maxHp).toFixed(3) : null, bossGaugeWord: F.boss ? (F.boss.gauge || null) : null, friend: !!(F.boss && F.boss.friend), friendN: G.friendN || 0, friendWord: G.friendWord || null, nudgeN: G.nudgeN || 0, decoN: G.decoN || 0, bossVisible: !!(F.bossObj && F.bossObj.group.visible), bossMat: F.bossObj && F.bossObj.mesh ? (F.bossObj.mesh.material === F.bossObj.mats.cloud ? 'cloud' : F.bossObj.mesh.material === F.bossObj.mats.tree ? 'tree' : 'def') : null,
        slowN: G.slowN || 0, slows: F.list.filter((u) => u.state === 'live' && u.slow).map((u) => +u.scale.toFixed(2)), shrinkN: G.shrinkN || 0, tileN: G.tileN || 0, seedN: G.seedN || 0, seeds: F.list.filter((u) => u.state === 'live' && u.seed).length, seedPops: G.seedPops || 0, cuSpin: +(G.cuSpin || 0).toFixed(3), cuStars: G.cuStars || 0, cuPetals: G.cuPetals || 0,
        // 11-17 개편 상태: 푸슝 빔·고함 멈춤·물감 구역·세포체조 시각
        bolts: TG.WV.bolts.length, boltHits: TG.WV.boltHits || 0, boltChains: TG.WV.boltChains || 0, boltPierces: TG.WV.boltPierces || 0,
        shoutHits: TG.WV.shoutHits || 0, shoutStuns: TG.WV.shoutStuns || 0, stunned: F.list.filter((u) => u.state === 'live' && u.stun > 0).length,
        mists: TG.WV.mists.map((m) => ({ x: +m.x.toFixed(2), z: +m.z.toFixed(2), R: +m.R.toFixed(2), t: +m.t.toFixed(2), dur: m.dur, stainDur: m.stainDur, live: m.t < m.dur })), mistDots: TG.WV.mistDots || 0, mistBoss: TG.WV.mistBoss || 0, misted: F.list.filter((u) => u.state === 'live' && u.mistT > 0).length, stained: F.list.filter((u) => u.state === 'live' && u.stainT > 0).length,
        slowed: F.list.filter((u) => u.state === 'live' && u.slowK < 0.999).map((u) => +u.slowK.toFixed(3)),
        danceMusicAt: G.danceMusicAt == null ? null : +G.danceMusicAt.toFixed(2), danceVoiceAt: G.danceVoiceAt == null ? null : +G.danceVoiceAt.toFixed(2), danceBoomAt: G.danceBoomAt == null ? null : +G.danceBoomAt.toFixed(2),
        headSpin: +(TG.PL.headSpin || 0).toFixed(3), bodySpin: !!TG.PL.spin, hurtBy: Object.assign({}, G.hurtBy || {}), cardMax: Object.fromEntries(TG.C.DEFS.map((d) => [d.id, TG.C.maxOf(d.id)])),
        eq: G.eq || null, collect: TG.K ? TG.K.snap() : null, colShown: !!(TG.H.colPick && !TG.H.colPick.classList.contains('hide')), cardShown: !!(TG.H.cardView && !TG.H.cardView.classList.contains('hide')), // 11-25 카드 1단계
        wallet: TG.W ? TG.W.snap() : null, walShown: !!(TG.H.walPick && !TG.H.walPick.classList.contains('hide')), // 11-24 톱니 지갑
        starAuto: G.starAuto | 0, lootOn: G.phase === 'loot', snapTick: G.snap ? G.snap.tick : null, // 11-30 능력 별·톱니 줍기
        gear: G.gear || null, guardAcc: +((P().guardAcc || 0).toFixed(4)), guards: G.guards | 0, spdMul: +((P().spdMul || 1).toFixed(4)), jumpShown: !!(TG.H.walJump && !TG.H.walJump.classList.contains('hide')), // 11-25 톱니 레벨 4능력(일반 판만)
        uq: TG.U ? TG.U.state() : null, // 11-25 유니크 ★
        remix: TG.C.state ? TG.C.state() : null, rank: !!G.rankMode, netRun: G.netRun ? { id: G.netRun.id, mode: G.netRun.mode, seed: G.netRun.seed } : null, recEq: G.rec && G.rec.eq ? G.rec.eq : null, recGl: G.rec ? (G.rec.gl | 0) : 0, // 11-27 카드 2단계 서버 판·기록 칸 bossShoutT: F.boss ? +(F.boss.shoutT || 0).toFixed(2) : 0, // 11-18 리믹스 카드 상태
        rerollLeft: G.rerollLeft, rerollN: G.rerollN || 0, skillOpen: !!G.skillOpen, skillOpenN: G.skillOpenN || 0, reviveT: +(G.reviveT || 0).toFixed(2), resting: !!p.resting, rerollBtn: TG.H.rerollBtn ? { text: TG.H.rerollBtn.textContent, off: TG.H.rerollBtn.classList.contains('off') } : null, skillRows: TG.H.skList ? TG.H.skList.querySelectorAll('.skRow').length : 0,
      };
    },
    spawn(kind, n, near) {
      n = n || 1;
      if (kind === 'tickline' || kind === 'tick') { TG.F.spawnTickLine(n, P().x, P().z); return; }
      for (let i = 0; i < n; i++) { const a = TG.sr() * 6.28, r = near || TG.srr(5, 10); const u = TG.F.spawn(kind, TG.clamp(P().x + TG.dm.cos(a) * r, -18, 18), TG.clamp(P().z + TG.dm.sin(a) * r, -12, 12), { slot: i }); if (u) u.spawnT = 0.5; }
    },
    jump(name) {
      if (name === 'title') return toTitle();
      if (name === 'intro') return startIntro();
      if (name === 'play' || name === 'floor1' || name === 'wave1') return startPlay(true);
      if (name === 'floor2' || name === 'wave2') { ensurePlay(); return startFloor(2); }
      if (name === 'floor3' || name === 'wave3') { ensurePlay(); return startFloor(3); }
      if (name === 'shelter') { ensurePlay(); TG.F.reset(); G.floorDone = true; return toShelter(); }
      if (name === 'card') { ensurePlay(); G.pendingCards++; return; }
      if (name === 'feat') { ensurePlay(); ['poy', 'woad', 'rogun'].forEach((id) => { TG.C.apply(id); TG.C.apply(id); }); return; }
      if (name === 'echo') { ensurePlay(); startFloor(3); api.spawn('echo', 5, 6); return; }
      if (name === 'cocoon') { ensurePlay(); const u = TG.F.spawn('cocoon', P().x + 3.4, P().z - 0.5, { slot: 1 }); if (u) u.spawnT = 0.5; return; }
      if (name === 'covered' || name === 'covered2') { ensurePlay(); TG.Q.god = false; P().hp = 0; return toCovered(); }
      if (name === 'boss') { ensurePlay(); TG.F.reset(); G.floor = 3; G.floorDone = true; return startBossIntro(); }
      if (name === 'bossfight') { ensurePlay(); TG.F.reset(); G.floor = 3; G.floorDone = true; startBossIntro(); G.machSlow = false; const b = TG.F.startBoss(G.firstBoss); scaleBoss(b); TG.A.bgm(DUNGEON.music.boss || 'bgm_boss', 0.5); b.y = 0.3; b.scale = 1; b.state = 'fight'; G.phase = 'boss'; G.camZoom = 1.12; G.camFocusK = 0.45; G.hemiT = 1.35; P().noHurt = 1; return; }
      if (name === 'bossend') { api.jump('bossfight'); const b = TG.F.boss; b.hp = 1; G.hitBoss(5, b.x, b.z, false); return; }
      if (name === 'big') { ensurePlay(); G.gaugeLock = 0; G.gauge = 100; return bigSound(); }
      if (name === 'result') { ensurePlay(); G.time = Math.max(G.time, 236); G.popped = Math.max(G.popped, 212); G.maxCombo = Math.max(G.maxCombo, 38); G.notes = Math.max(G.notes, 180); return finish(true); }
      if (name === 'rest' || name === 'fail') { ensurePlay(); G.time = Math.max(G.time, 74); G.popped = Math.max(G.popped, 41); G.notes = Math.max(G.notes, 30); G.maxCombo = Math.max(G.maxCombo, 12); return finish(false); }
    },
    bot(on) { G.bot = on !== false; },
    tutReset() { try { localStorage.removeItem(TUT_KEY); } catch (e) { /* 무시 */ } return tutDone(); }, // 11-19 시험: 튜토리얼 처음부터
    tutSet() { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) { /* 무시 */ } return tutDone(); }, // 11-24 시험: 튜토리얼 끝난 상태로
    dungeon(id, lv) { const ok = TG.DN.select(id, lv); if (G.phase === 'title') TG.H.hubRefresh(true, false); return { ok, sel: Object.assign({}, TG.DN.sel) }; }, // 11-24 던전·단계 고르기(광장 버튼과 같은 길)
    lvReset(id) { TG.DN.reset(id || DUNGEON.id); return TG.DN.cleared(id || DUNGEON.id); },
    wallet() { return TG.W ? TG.W.snap() : null; }, // 11-24 톱니 지갑 상태(저장값)
    walletReset() { return TG.W ? TG.W.reset() : null; }, // 11-24 시험: 지갑 비우기(ez_w1_wallet)
    walletDay(d) { if (TG.W) { TG.W._today = d || null; } return TG.W ? TG.W.today() : null; }, // 11-24 시험: 「오늘」 날짜 덮어쓰기(null 이면 기기 날짜)
    walletMerge(g) { const ok = TG.W ? TG.W.merge(g) : false; if (TG.H.walRender && TG.H.walPick && !TG.H.walPick.classList.contains('hide')) TG.H.walRender(); return ok; },
    // 11-25 톱니 레벨 시험 훅: 레벨 두기 · 톱니 넣기 · 레벨 올리기(지갑 버튼과 같은 길) · 지금 판 능력 · 안개에 닿음 한 번(보호 시험)
    walletLevel(n) { if (TG.W && n != null) { TG.W.data.lvl = Math.max(1, Math.min(TG.W.LV_MAX, n | 0)); TG.W.starFix(); TG.W.save(); if (G.phase === 'title') TG.H.hubRefresh(true, false); } return TG.W ? TG.W.data.lvl : null; },
    walletGive(g, n) { if (TG.W) { TG.W.data.g[g | 0] = Math.max(0, (TG.W.data.g[g | 0] | 0) + (n | 0)); TG.W.save(); if (TG.H.walRender && TG.H.walPick && !TG.H.walPick.classList.contains('hide')) TG.H.walRender(); } return TG.W ? TG.W.snap() : null; },
    walletUp() { return TG.H.walUp_ ? TG.H.walUp_() : (TG.W ? TG.W.levelUp() : null); },
    gear() { return G.gear || null; },
    // 11-30 능력 별 시험 훅(별 화면 칸과 같은 길): 넣기·빼기·골고루·다 꺼내기·바로 두기 · 별 화면 열기
    starPut(id) { const r = TG.W ? TG.W.starPut(id) : null; if (TG.H.starRender && TG.H.starShown && TG.H.starShown()) TG.H.starRender(); return r; },
    starTake(id) { return TG.W ? TG.W.starTake(id) : false; },
    starEven() { return TG.W ? TG.W.starEven() : 0; },
    starClear() { return TG.W ? TG.W.starClear() : 0; },
    starSet(o) { if (TG.W) { TG.W.data.st = Object.assign({ power: 0, guard: 0, move: 0, rate: 0 }, o || {}); TG.W.starFix(); TG.W.save(); } return TG.W ? TG.W.snap() : null; },
    starOpen() { return TG.H.starOpen ? TG.H.starOpen() : false; },
    // 11-30 톱니 줍기 시험 훅: 상태 · 다 모으기(톡과 같은 길) · 실제 시계 바꿔 끼우기(느린 폰 흉내: f = () => ms)
    loot() { const c = G.loot, L = TG.LOOT; return { phase: G.phase, on: !!c, t: c ? +c.t.toFixed(3) : null, vac: c ? c.vac : null, why: c ? c.why : null, left: L ? L.list.length : 0, got: L ? L.got : 0, total: L ? L.total : 0, info: G.lootInfo || null, snap: G.snap ? Object.assign({}, G.snap) : null, paid: !!G.paid, cu: G.cu ? { dur: G.cu.dur, loot: !!G.cu.loot, t: +G.cu.t.toFixed(2) } : null, magR: L ? L.magR() : null, pieces: L ? L.list.map((n) => n.v) : [] }; },
    lootTap() { G.lootTap(); return !!(G.loot && G.loot.tap); },
    lootClock(f) { G.lootClock = typeof f === 'function' ? f : () => performance.now(); return true; },
    lootPieces(o) { return TG.LOOT ? TG.LOOT.pieces(o) : null; },
    // 11-30 펫 시험 훅(js/pet.js): 상태 · 고르기(펫 화면 단추와 같은 길) · 저장 비우기 · 강제(봇·체험 무관) · 펫 화면 열기 · 시험용 가지기(그 탭만)
    pet() { return TG.PET ? TG.PET.state() : null; },
    petPick(id) { return TG.PET ? TG.PET.pick(id) : null; },
    petReset() { return TG.PET ? TG.PET.reset() : null; },
    petForce(id) { if (TG.PET) TG.PET.force = id || null; return TG.PET ? TG.PET.force : null; },
    petOwn(o) { if (TG.PET) TG.PET._own = Object.assign({}, o || {}); return TG.PET ? Object.assign({}, TG.PET._own) : null; },
    petOpen() { return TG.PET ? TG.PET.open() : false; },
    petClose() { if (TG.PET) TG.PET.close(); return true; },
    hurt() { const p = P(); const h = p.hurt(p.x + 1, p.z); if (h) G.onHurt({ kind: 'test' }, h); return { res: h, hp: p.hp, acc: +((p.guardAcc || 0).toFixed(4)) }; },
    // 11-25 카드 1단계 시험 훅(js/collect.js)
    cards() { return TG.K ? TG.K.snap() : null; },
    cardsReset() { return TG.K ? TG.K.reset() : null; },
    cardGive(artist, idx, g) { const r = TG.K ? TG.K.give(artist, idx == null ? null : idx, g || 1) : null; if (G.phase === 'title') TG.H.hubRefresh(true, false); return r; },
    cardForce(list, cells) { if (TG.K) { TG.K._force = (list || []).slice(); TG.K._cell = (cells || []).slice(); } return true; }, // 다음 등급·칸 강제(시험)
    cardEquip(slot, id) { const ok = TG.K ? TG.K.equip(slot, id) : false; if (TG.H.colRender && TG.H.colPick && !TG.H.colPick.classList.contains('hide')) TG.H.colRender(); return ok; },
    cardSwap(id) { return TG.K ? TG.K.swap(id) : null; },
    cardUp(id) { return TG.K ? TG.K.upgrade(id) : false; },
    cardBonus() { return TG.K ? TG.K.bonusPct() : null; },
    cardOf(id) { return TG.K ? TG.K.card(id) : null; },
    colOpen(artist) { return TG.H.colOpen ? TG.H.colOpen(artist) : false; },
    colClose() { if (TG.H.colClose_) TG.H.colClose_(); return true; },
    cardOpen(id) { return TG.H.cardOpen ? TG.H.cardOpen(id) : false; },
    waveStat(lv) { return TG.WV.stat(lv || 0); }, // 장착 능력치가 실제로 들어갔는지(범위·세기)
    magnetR() { return (4.2 + (G.mod ? G.mod.magnet : 0)) * (G.eq && G.eq.note ? 1 + G.eq.note : 1); },
    beta(on) { if (on != null) TG.BETA_OPEN_ALL = !!on; if (G.phase === 'title') TG.H.hubRefresh(true, false); return TG.beta(); }, // 11-24 베타 깃발(모든 단계 열림) 켜고 끄기 — 시험용
    skipCloseup() { G.skipCloseup(); },
    // 11-25 유니크 ★ 시험 훅(js/unique.js): 상태 · 누르기(사람 버튼과 같은 길 = 다음 걸음 깃발) · 건너뛰기 · 임시 목소리 정보 · 숫자표
    uq() { return TG.U ? TG.U.state() : null; },
    star() { G.inStar = true; return true; },
    starSkip() { G.skipStar(); return !!G.inSkipStar; },
    uqVoices() { return TG.U ? TG.U.voiceInfo() : null; },
    uqDefs() { return TG.U ? JSON.parse(JSON.stringify({ DUR: TG.U.DUR, BOSS: TG.U.BOSS, PROB: TG.U.PROB, FLAG: TG.U.FLAG, DEFS: TG.U.DEFS })) : null; },
    uqPick(h, k) { return TG.U ? TG.U.pick(h, k) : false; },                        // 11-26 세포 연출 고르기('power' | 'kids')
    uqKids() { return TG.U && TG.U.kidsState ? TG.U.kidsState() : null; },        // 11-26 세포키즈 8명 자리·단계(그림)
    // 시험: 주인공·보조 바꾸기 (타이틀 버튼과 같은 길). hero('berri','sseni')
    hero(h, a) { if (h) setHeroNow(h, a == null ? TG.assistId : a); return { hero: TG.heroId, assist: TG.assistId }; },
    god(on) { TG.Q.god = on !== false; },
    pause(on) { setPause(on !== false); },
    aq() { return { spot: AQ.spot, why: AQ.why, key: AQ.key }; }, // 12-01 시험: 판 안 자동/수동 단추 자리(후보 번호·못 쓴 까닭)
    big() { G.gaugeLock = 0; G.gauge = 100; return bigSound(); },
    pressBig() { G.inBig = true; },
    // 시험 전용(사람 조작에는 안 켜짐): autoFire(true) = 「소리」를 누르고 가장 가까운 대상을 겨누는 입력을 대신 넣음 / input({x,z,fire,aim,big}) = 이동·누름·겨눔을 직접 넣음(null 로 끔)
    autoFire(on) { G.testAuto = on !== false; },
    input(o) { G.testIn = o || null; },
    avoid() { const a = bossAvoid(P()); return { x: a.x, z: a.z, only: a.only }; },
    card(i) { G.inCard = i | 0; },
    reroll() { return G.replay ? false : doReroll(); }, // 11-18 다시 뽑기 버튼과 같은 규칙(시험용: 바로 — 빠른 모드 run 은 카드가 열리면 첫 장을 바로 고르므로)
    skills(on) { return on === false ? closeSkills() : openSkills(); }, // 11-18 얼굴 칸 누르기와 같은 길
    rest(i) { G.inPick = i | 0; },
    give(id, n) { for (let i = 0; i < (n || 1); i++) TG.C.apply(id); },
    set(k, v) { if (k === 'lives') P().hp = v; else if (k === 'floorSlow') TG.WV.MIST.floorSlow = !!v; else if (k === 'gauge') { G.gaugeLock = 0; G.gauge = v; } else if (k === 'notes') { for (let i = 0; i < v; i++) G.onPick({ x: P().x, y: 1, z: P().z }); } else G[k] = v; },
    settings: G.settings,
    simK: Math.max(1, Math.min(16, Number(new URLSearchParams(location.search).get('sim')) || 1)),
    speed(k) { api.simK = Math.max(1, Math.min(16, k | 0)); },
    slow(k) { api.slowK = k > 0 && k < 1 ? k : 1; }, // 11-25 타격감 캡처: 0.1 = 10배 느리게(히트 스톱·찌그러짐을 사진으로 잡기 위해)
    hs() { return { table: Object.assign({}, HS), freeze: G.freeze, frames: G.hsFrames || 0, cd: +G.hsCd.toFixed(3), trauma: +TG.FX.trauma.toFixed(3), drawT: +G.drawT.toFixed(3) }; }, // 11-25 타격감 시험
    hsReset() { G.hsFrames = 0; },
    // 그리기 없이 규칙 계산만 n걸음 (빠른 시험용). 카드는 봇/첫 장으로 바로 고름
    run(n) {
      if (G.replayWait) return api.state(); // 12-01 기록 주인공 모델 받는 중(replay) — 판 시작 전이라 걸음 없음
      G.fast = true;
      let guard = 0;
      for (let i = 0; i < n && guard < n * 4; guard++) { const t0 = G.tick; simTick(); if (G.tick !== t0) i++; if (G.phase === 'result') break; }
      G.fast = false;
      return api.state();
    },
    // 입력 기록 (같은 시드 + 이 기록 → 같은 결과)
    rec() { return G.rec ? JSON.parse(JSON.stringify(G.rec)) : null; },
    replay(rec) { if (!rec || rec.v !== REC_V) { console.warn('옛 기록(v' + (rec && rec.v) + ') — 규칙이 바뀌어 재생하지 않음(지금 v' + REC_V + ')'); return false; } G.replay = rec; G.bot = false;
      // 12-01 3인주인공(시험에서 찾음 — 기존 허조교·모쉬·쎄니·베리도 같음): 기록 주인공 모델이 아직 안 받아졌으면 판 도중에 모델이 늦게 와서 PL.setHero → PL.reset(자리·체력 초기화)이 판 중간에 일어나 재생이 어긋났음
      //  → 모델을 다 받은 뒤 판을 시작(그동안 run() 은 걸음 없이 상태만 돌려줌 = G.replayWait). 못 받으면 예전처럼 세포 모습으로 바로 시작
      { const h = TG.HEROES[rec.hero || 'sefo'], need = h && h.model !== 'sefo' && TG.M.hero && !TG.M.has(h.model) ? h.model : null;
        if (need) { G.replayWait = need; const go = () => { if (G.replay === rec && G.replayWait === need) { G.replayWait = null; startPlay(true); } }; TG.M.hero(need).then(go, go); return true; } }
      startPlay(true); return true; },
    recVersion: REC_V,
    result() { return G.result || null; },
    texts() { return TG.H.allText(); },
    // 시험: SEFO 를 가까이서 봄 (dist·pitch·yaw·ty), null 이면 원래 카메라
    cam(o) { api.camOv = o ? Object.assign({ dist: 6, pitch: 0.25, yaw: 0, ty: 1.6 }, o) : null; },
    face(yaw) { const p = P(); p.tyaw = p.yaw = yaw; p.faceLock = 99; },
    // 시험: 카메라 앞서 보기 상태 / 같은 계산을 따로 돌려 봄(seq = [[vx, vz, 배율, 걸음 수], …], 1/60초 걸음) → 걸음마다 lx·lz·한 걸음 변화량
    autoCfg() { return Object.assign({}, AUTO); },
    camInfo() { const p = P(); return { mode: G.settings.cam, lx: cam.lx, lz: cam.lz, cx: cam.x, cz: cam.z, px: p.rx, pz: p.rz, dist: cam.dist, LEAD: Object.assign({}, LEAD) }; },
    leadSim(seq, dt) {
      dt = dt || 1 / 60; const o = { lx: 0, lz: 0, vlx: 0, vlz: 0, gx: 0, gz: 0, hold: 0, cx: 0, cz: 0, cT: 0 }, out = [], maxs = P().MAXSPD;
      for (const [vx, vz, k, n, lock] of seq) for (let i = 0; i < n; i++) { const x0 = o.lx, z0 = o.lz; leadStep(o, dt, vx, vz, maxs, k, !!lock); out.push([+o.lx.toFixed(4), +o.lz.toFixed(4), +TG.dm.hypot(o.lx - x0, o.lz - z0).toFixed(5)]); }
      return out;
    },
    // 시험: 소리 방울 자동/수동 바꾸기(멈춤 창 버튼과 같은 길)
    atk(m) { if (m) setAtk(m); return G.settings.atk; },
    camMode(m) { if (m) { G.settings.cam = m; applySettings(); saveSet(); } return G.settings.cam; },
    audio(vol) { return TG.A.measure(vol); },
    unitPos() { return TG.F.list.map((u) => ({ id: u.id, kind: u.kind, state: u.state, x: u.x, z: u.z, vx: u.vx, vz: u.vz, small: u.val === 0 })); },
    waveTarget() { const p = P(); const t = TG.WV.target(p.x, p.z, 30); return t ? { id: t.id, boss: !!t.boss, kind: t.kind } : null; },
  };
  window.__tg = api;
})();
