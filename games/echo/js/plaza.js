/* 에코 제로 — 광장 새 설계 (2026-11-30, 기획 광장새설계_20261130/기획_v1.md · 대표 D1~D3 ★추천)
   · 첫 화면(톱니골 광장)에 8명(주인공 5 세포·허조교·모쉬·쎄니·베리 + 던전 주인 3 포이·로키·킬라톤 — 12-01 부터 셋도 주인공)이 각자 돌아다님 → 누르면 카메라가 0.8초에 그 캐릭터로 확대 → 자기소개(말풍선·동작·효과음, 사람 목소리 X)
     → 주인공은 「이 캐릭터로 시작」, 주민은 「곧 만나요」 + 「○○ 던전 가기」(광장 주민 고르기와 같은 길). 둘러볼 땐 작은 로고·☰·「시작」만, 고르면 글·단추가 접힘.
   · 쎌은 지금처럼 2D 안내자(왼쪽 아래 1줄), 꼬마 쎌은 이번엔 뺌(D1). 첫 방문부터 8명 다 받음(D3 — 첫 화면 뒤 2초부터 하나씩).
   · 그림만: 규칙·난수(TG.sr)·기록·해시와 무관(Math.random 만 씀, 광장은 판 밖). 충돌 없음(AR.colliders 는 읽기만 — 피해 걷기).
   · 성능: 광장 캐릭터 그림자 끔(확대한 1명만 켬) · 화면 키 80px 보다 작으면 몸 외곽선 끔 · 화면 밖이면 그리기·동작 멈춤 · 먼 캐릭터 동작 2프레임에 1번 · 동시 걷기 3명 ·
     프레임이 오래 낮으면 ① 걷기 멈춤 + 외곽선 끔 ② 주민 숨김 ③ 동작 반만(그다음은 원래 있던 화질 자동 낮추기 R.dyn).
   · 안전장치: 필요한 것(game.js 새 연결·index.html 새 칸·주민 모델 함수)이 하나라도 없으면 켜지지 않고 지금 광장 그대로. 돌다가 오류가 나면 지금 광장으로 돌아감(fail).
   · 켜기·끄기: TG.PLAZA2(기본 켬) · ?plaza2=0 끔(지금 광장) · ?plaza2=1 켬 · 옛 시험 ?plaza=1(광장 주민 resident.js)만 있으면 꺼짐 → 옛 광장 주민 코드와 동시에 안 켜짐.
   · 펫 자리(대표 11-30: 나중에 쎌·꼬마 쎌을 주인공 따라다니는 「펫」으로 넣을 수도 있음 — 기능은 아직 X): 캐릭터 목록 CAST 의 kind 에 'pet' 을 더하고 follow(따라갈 캐릭터 id)를 두면
     걷기(wander)가 집 자리 대신 그 캐릭터 옆을 따라가도록 actorTarget() 한 곳만 고치면 됨. 그림 만들기는 builders[kind] 에 하나 더(지금 hero·res 둘). */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const qs = location.search;
  let want = true; // ← 설정 한 줄(true = 광장 새 설계 켬)
  if (/[?&]plaza=1(&|$)/.test(qs)) want = false; // 옛 광장 주민 시험
  if (/[?&]plaza2=0(&|$)/.test(qs)) want = false;
  if (/[?&]plaza2=1(&|$)/.test(qs)) want = true;
  TG.PLAZA2 = want;
  if (want) TG.PLAZA_RES = false; // 옛 광장 주민(resident.js plazaDraw)은 꺼 둔 채 — 둘이 같이 안 켜짐
  const AUTO_LOW = !/[?&]pzlow=0(&|$)/.test(qs); // 시험용: ?pzlow=0 이면 느려져도 단계 안 낮춤(헤드리스 소프트웨어 그림은 늘 느림)

  // ── 캐릭터 목록(펫 자리: kind 'pet' + follow 를 여기에) ──
  const CAST = [
    { id: 'sefo', kind: 'hero' }, { id: 'gunner', kind: 'hero' }, { id: 'moshee', kind: 'hero' }, { id: 'sseni', kind: 'hero' }, { id: 'berri', kind: 'hero' },
    { id: 'poy', kind: 'hero', dun: 'poy_dial' }, { id: 'loki', kind: 'hero', dun: 'loki_train' }, { id: 'killaton', kind: 'hero', dun: 'killaton_jungle' },
    { id: 'rogun', kind: 'hero', dun: 'rogun_track' }, { id: 'annaconda', kind: 'hero', dun: 'annaconda_stage' }, { id: 'haena', kind: 'hero', dun: 'haena_sunrise' }, { id: 'deta', kind: 'hero', dun: 'deta_pool' },
    { id: 'woad', kind: 'hero', dun: 'woad_skate' }, // 12-07 오드광장: 오드도 주인공(13명) // 12-06 주민4플레이: 로건·애나콘다·해나·데타도 주인공 // 12-01 대표: 포이·로키·킬라톤도 주인공(「이 캐릭터로 시작」) — 'res'(곧 만나요·던전 가기) 틀은 코드에 남김
  ];
  const INTRO = { // 자기소개 말풍선(기획 3장, 실제 이름·개인정보 X)
    sefo: '안녕! 난 세포예요. 확성기 한 번이면 톱니골 안개도 싹~ 같이 세포체조 해 볼래요?',
    gunner: '허조교 도착! 호루라기 「올려놔!」 한 번이면 안개도 꼼짝 마요. 좌우로 밀착, 준비됐죠?',
    moshee: '삐빅! 모쉬예요. 붐박스에서 푸슝 빔이 나가요. 큰 소리는 픽셀 빔!',
    sseni: '쎄니예요! 소리굽쇠를 띵~ 하면 보라 별이 퐁퐁. 퍼플팡팡 보여 줄게요!',
    berri: '베리예요! 베리 방울 퐁퐁, 꽃 피었다! 안개도 꽃밭으로 바꿔요.',
    poy: '다이얼 돌리는 포이예요! 딸깍 음표가 안개를 따라가요~ 큰 소리는 딱 좋게 믹스!',
    loki: '로키예요! 마이크로 말풍선 퐁! 안개가 깜짝 멈춰요. 다 같이 뛰어 볼까요?',
    killaton: '킬라톤이에요~ 박자에 맞춰 둥둥 북! 큰 소리엔 북 친구들이 와서 둥! 떼창!',
    rogun: '로건 선생님이에요! 통통 공 하나·둘·셋! 알록달록 낙하산 놀이 같이 해요!',
    annaconda: '애나콘다예요! 어깨 친구 콘다가 쪼르르~ 큰 소리는 콘다 별 그리기!',
    haena: '해나예요! 햇살 바람 살랑~ 쨍쨍 햇님이 뜨면 안개가 노곤노곤해요!',
    deta: '데타예요, 히히! 몰래 물풍선 휙~ 깜짝 물통도 몰래 놓아 둘게요!',
    woad: '오드예요! 보드 타고 슝~ 다섯 번째마다 잔향! 큰 소리는 드롭 더 라이드!',
  };
  const SFX = { sefo: ['sfx_wave', 1.0], gunner: ['sfx_whistle_gunner', 1.0], moshee: ['sfx_wave', 1.6], sseni: ['sfx_twinkle_sseni', 1.0], berri: ['sfx_maraca_berri', 1.0] }; // 효과음만(사람 목소리 X)
  // 집 자리(광장 바닥 — 박동탑 앞, 맨홀 (0, 6.2) 둘레). 0번 = 지금 주인공(맨홀 앞 가운데). 걷기는 집 둘레 반지름 WANDER 안
  const HOMES = [[1.2, 5.5], [-0.9, 5.1], [3.3, 5.1], [-2.8, 4.6], [5.1, 4.6], [-1.95, 2.7], [0.15, 2.7], [2.25, 2.7], [4.35, 2.7], [-2.45, 0.1], [-0.35, 0.1], [1.75, 0.1], [3.85, 0.1]]; // 뒷줄 x 는 앞·가운데 줄 사이(검토 A②) · 12-08 대표 「첫 화면 캐릭 고르기 바꾸기로」(던전퀄리티_20261207 8차): 뒤죽박죽 → 단체 사진처럼 세 줄 정렬. 0 = 지금 주인공(앞 가운데) · 1~4 = 세포 크루 앞줄 · 5~8 가운데 줄 · 9~12 뒷줄(가운데 줄 사이사이 — 이름표 안 겹치게) = 톱니골 친구들. 고를 수 있는 바닥(844×390: x −3.5~6, 왼쪽 위 로고 피함)에 맞춤. 자리는 slotOf(id)로 정함(받는 순서 X)
  const LOWSKIP = { poy: 1, loki: 1, killaton: 1, rogun: 1, annaconda: 1, haena: 1, deta: 1, woad: 1 }; // 12-07 오드도 // 12-06 넷도 느려짐 ② 에선 뺌(지금 주인공이면 둠) // 12-01 느려짐 ② 에서 빼는 셋(옛 주민 자리)
  const SC = 0.82; // 12-08 광장 캐릭터 크기(1 = 던전과 같음). 던전 입구·끝 장면은 resident.js 가 매 프레임 자기 크기로 다시 둠
  const WANDER = 0.5, GAP = 1.6,  // 12-08: 걷기 1.6 → 0.5(자기 자리 둘레만 — 줄이 흐트러지지 않게)
   WALK_SPD = 1.35, CAP = 3;
  // 12-07 광장 캐릭터 겉키(이름표·확대·고를 수 있는 구역에 씀) = 예전 코드(Box3.setFromObject)가 잰 값 그대로. 모델·키(heroes.js height)를 바꾸면 이 줄도 다시 재거나 그 id 를 지움(없으면 예전처럼 잼)
  const PZ_H = { sefo: 3.600000136169527, gunner: 3.3359996334996684, moshee: 3.2400006431869257, sseni: 2.784000922973855, berri: 2.784000578503736, poy: 3.300000086915211, loki: 3.29891313040726, killaton: 3.144000126488255, rogun: 3.21518649727961, annaconda: 3.3000001119603093, haena: 3.515544931599194, deta: 3.2848468045142107, woad: 3.299995000457273 };
  const MANHOLE = [0, 6.2];

  const PZ = (TG.PZ2 = { OL_MIN: 80, swayT: 0, on: false, ok: null, list: {}, order: [], state: 'idle', zoom: null, lvl: 0, loadT: 0, started: false, failed: {}, t: 0, why: null, picks: 0, last: null });
  let scene = null, G = null, booted = false, enterN = 0;
  const $ = (id) => document.getElementById(id);

  // ── 켜도 되나(안전장치): 새 game.js 연결·새 index.html 칸·주민 모델 함수 ──
  function ready() {
    if (PZ.ok != null) return PZ.ok;
    G = TG.G;
    const need = [TG.PLAZA2, G && G.pz2Hooks, G && G.setHeroNow, G && G.startIntro, TG.RES && TG.RES.load, TG.RES && TG.RES.applyPose, TG.M && TG.M.parse, TG.R && TG.R.scene,
      $('pzMenuBtn'), $('pzMenu'), $('pzPanel'), $('pzHint'), $('charPick'), $('startBtn'), $('sselTitle')];
    PZ.ok = need.every(Boolean);
    if (!PZ.ok) PZ.why = 'missing:' + need.map((v, i) => (v ? '' : i)).filter((v) => v !== '').join(',');
    return PZ.ok;
  }
  PZ.active = function () { return !!(PZ.on && G && G.phase === 'title' && !G.themeId); };
  PZ.zoomed = function () { return !!(PZ.on && PZ.zoom && PZ.state !== 'idle'); };

  // ── 실패하면 지금 광장으로(그림·칸 되돌림) ──
  PZ.fail = function (e) {
    try { console.warn('광장 새 설계 끔 → 지금 광장:', e && (e.stack || e.message || e)); } catch (_) { /* 무시 */ }
    PZ.why = 'fail:' + (e && e.message || e);
    TG.PLAZA2 = false; PZ.ok = false;
    try { teardown(); } catch (_) { /* 무시 */ }
  };
  function teardown() {
    PZ.on = false; PZ.zoom = null; PZ.state = 'idle'; PZ.goCb = null; document.body.classList.remove('pz2', 'pzZoom', 'pzMenuOn', 'pzRes', 'pzIcOn');
    const tl = $('title'), cp = $('charPick'), ap = $('atkPick'), m = $('pzMenu');
    hgUndo(); // 12-07 ☰ 주인공 그림 칸 → 원래 글 단추 줄로
    const sb = $('startBtn'), ref = sb && sb.parentElement === tl ? sb : null; // 원래 순서: 로고 · #charPick · #atkPick · #startBtn (#title 바로 아래)
    if (tl && ap && ap.parentElement === m) tl.insertBefore(ap, ref);
    if (tl && cp && cp.parentElement === m) tl.insertBefore(cp, ap && ap.parentElement === tl ? ap : ref);
    for (const id in PZ.list) { const a = PZ.list[id]; if (a.root) a.root.visible = false; if (a.deco) a.deco.visible = false; }
    if (TG.AS) TG.AS.hidden = false;
    if (TG.PL && TG.PL.root && G && G.phase === 'title' && !G.heroWait) { TG.PL.root.visible = true; TG.PL.ring.visible = true; }
    ['pzMenu', 'pzPanel', 'pzHint', 'pzMenuBtn', 'pzIcons', 'pzIconsL'].forEach((k) => { const el = $(k); if (el) el.classList.add('hide'); });
  }

  // ── 처음 한 번: ☰ 메뉴에 주인공·함께·던전·지갑·카드·순위판 줄(#charPick)과 소리 방울(#atkPick)을 옮김(빠른 선택·시험용 — 같은 단추·같은 함수) ──
  const safe = (fn) => function (e) { try { return fn.call(this, e); } catch (err) { PZ.fail(err); } }; // 검토 A⑦: 누르기 처리 오류도 지금 광장으로
  function boot() {
    if (booted) return; booted = true;
    scene = TG.R.scene;
    const m = $('pzMenu'), cp = $('charPick'), ap = $('atkPick'), fs = $('pzFs');
    cp.style.top = ''; m.insertBefore(cp, m.firstChild); if (ap) m.insertBefore(ap, fs || null);
    hgBuild();
    const btn = $('pzMenuBtn');
    btn.addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.0); menu(!document.body.classList.contains('pzMenuOn')); }));
    $('pzMenuClose').addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.ui(1.0); menu(false); }));
    if (fs) fs.addEventListener('click', safe((e) => { e.stopPropagation(); e.preventDefault(); TG.A.ui(1.0); if (window.GZView) GZView.toggle('menu'); }));
    $('pzGo').addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); go(); }));
    $('pzBack').addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.ui(0.9); back(); }));
    $('pzDun').addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); if (PZ.zoom && PZ.zoom.a.kind === 'res') resDungeon(PZ.zoom.a); else if (TG.H.dunOpen) TG.H.dunOpen(); }));
    const prevDun = TG.H.onDunPick; TG.H.onDunPick = function () { if (prevDun) prevDun(); if (PZ.zoom) panelDun(); }; // 던전 창 닫으면 확대 칸 던전 줄 새로
    window.addEventListener('pointerdown', safe(onDown), true);
    window.addEventListener('pointerup', safe(onUp), true);
    icBoot();
  }

  // ── 12-01 대표: ☰ 아래 오른쪽 세로 줄 아이콘(카드·지갑·소리 방울). 같은 함수(H.colOpen·H.walOpen·G.setAtk) — 새 index.html(#pzIcons)·새 game.js(G.setAtk) 둘 다 있을 때만.
  //    없으면(캐시 섞임) 지금처럼 ☰ 안 단추 그대로. 카드·지갑은 ☰ 안 단추(#colRow·#walRow)가 보일 때만(= 연습 뒤에만, hud.js hubRefresh 가 정함) → 거울처럼 따라감
  const IC = { on: false, auto: null, n: -1 };
  function icBoot() {
    const box = $('pzIcons'), H = TG.H;
    if (!box || !$('pzIcCard') || !$('pzIcWal') || !$('pzIcAtk') || !G.setAtk || !G.isAuto || !H.colOpen || !H.walOpen) return;
    IC.on = true;
    $('pzIcCard').addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); menu(false); H.colOpen(); }));
    $('pzIcWal').addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); menu(false); H.walOpen(); }));
    const atkSay = () => sselSay(G.isAuto() ? '소리 방울 자동! 저절로 나가~ 넌 음표만 주워!' : '소리 방울 수동! 판에서 ' + (G.settings.lefty ? '왼쪽' : '오른쪽') + ' 아래 빨간 큰 단추를 꾹!', G.isAuto() ? 'ok' : 'wink');
    const atkSet = (m) => { if (m !== (G.isAuto() ? 'auto' : 'manual')) G.setAtk(m); icRefresh(); const b = $('pzIcAtk'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); atkSay(); };
    $('pzIcAtk').addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); menu(false); atkSet(G.isAuto() ? 'manual' : 'auto'); })); // 그림 톡 = 바꿈(지금처럼)
    document.querySelectorAll('#pzAtkSeg [data-aseg]').forEach((b) => b.addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); menu(false); atkSet(b.dataset.aseg); }))); // 12-01 대표 2번: 두 칸 — 고른 칸 톡 = 그대로(쎌이 지금 상태 말함), 다른 칸 톡 = 바로 바뀜(광장은 판이 안 흐르니 확인 없음)
    const cp = $('pzIcCoop'); if (cp) cp.addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); location.href = 'coop.html?me=' + encodeURIComponent(TG.heroId || 'sefo'); })); // 12-15 같이 깨기(보스전 시험판) — 지금 고른 주인공으로
    const pv = $('pzIcPvp'); if (pv) pv.addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); const me = TG.heroId === 'woad' ? 'woad' : 'sefo'; location.href = 'pvp.html?me=' + me; })); // 12-10 공성전 시험판(세포·오드만 됨)
    const hb = $('pzIcHero'); if (hb) hb.addEventListener('click', safe((e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); menu(!document.body.classList.contains('pzHeroOnly'), true); })); // 12-10 대표: 지갑 왼쪽 「캐릭터」 칸 → 주인공 얼굴 칸만(다시 누르면 닫힘)
    const pet = $('pzIcPet'); // 12-01 대표: 왼쪽 「펫」 아이콘(새 index·pet.js 있을 때만)
    if (pet && TG.PET && H.petOpen) { IC.pet = true; pet.addEventListener('click', safe((e) => { e.stopPropagation(); menu(false); H.petOpen('plaza'); })); }
    const prev = H.hubRefresh; // 카드 수·지갑 ★ 가 바뀔 때마다(광장 들어옴·창 닫힘·펫 닫힘) 아이콘 숫자도
    H.hubRefresh = function () { const r = prev.apply(this, arguments); try { icRefresh(); } catch (err) { PZ.fail(err); } return r; };
  }
  const hidden = (id) => { const el = $(id); return !el || el.classList.contains('hide'); };
  function icRefresh() {
    if (!IC.on) return;
    const show = PZ.on && PZ.inTitle !== false;
    document.body.classList.toggle('pzIcOn', !!show); $('pzIcons').classList.toggle('hide', !show);
    const card = $('pzIcCard'), wal = $('pzIcWal'), atk = $('pzIcAtk');
    card.classList.toggle('hide', hidden('colRow')); wal.classList.toggle('hide', hidden('walRow')); const hb = $('pzIcHero'); if (hb) hb.classList.toggle('hide', false); // 12-10 캐릭터 칸은 연습 전에도(처음 온 아이도 고를 수 있게)
    const badge = (b, t) => { const n = b.querySelector('.pzIcN'); n.textContent = t || ''; n.classList.toggle('hide', !t); };
    badge(card, TG.K && TG.K.total ? String(TG.K.total()) : '');
    const st = TG.W && TG.W.starsLeft ? TG.W.starsLeft() : 0; badge(wal, st > 0 ? '★' + st : '');
    wal.setAttribute('aria-label', '톱니 지갑' + (TG.W ? ' · 레벨 ' + TG.W.data.lvl + ' · 톱니 ' + TG.W.total() : ''));
    card.setAttribute('aria-label', '카드 도감' + (TG.K && TG.K.total ? ' · ' + TG.K.total() + '장' : ''));
    const auto = G.isAuto(); IC.auto = auto;
    atk.classList.toggle('man', !auto); atk.setAttribute('aria-pressed', auto ? 'true' : 'false'); atk.setAttribute('aria-label', '소리 방울 ' + (auto ? '자동' : '수동') + ' · 눌러서 바꾸기');
    document.querySelectorAll('#pzAtkSeg [data-aseg]').forEach((b) => { const on = b.dataset.aseg === (auto ? 'auto' : 'manual'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    const pb = IC.pet && $('pzIcPet'), pl = $('pzIconsL');
    if (pl) pl.classList.toggle('hide', !(show && pb));
    if (pb) { // 연습 전 숨김은 지갑과 같게(펫 단추가 지갑 안에 있음) · 그림 = 고른 펫 / 없으면 둘 · 배지 = 체험 남은 판(가진 펫이면 없음)
      const P = TG.PET, pick = P.data.pick, info = pick && P.INFO[pick];
      pb.classList.toggle('hide', hidden('walRow'));
      pb.classList.toggle('one', !!pick); pb.classList.toggle('kkoma', pick === 'kkoma');
      const fa = pb.querySelector('.petA'), want = (pick ? info.dir : P.INFO.ssel.dir) + 'smile.webp'; if (fa.getAttribute('src') !== want) fa.setAttribute('src', want);
      const own = P.IDS.some((id) => P.owns(id)), left = P.data.trial ? P.data.trial.left | 0 : 0;
      badge(pb, !own && left > 0 ? '체험 ' + left : '');
      pb.setAttribute('aria-label', '같이 갈 펫 고르기' + (pick ? ' · 지금 ' + info.name : '') + (!own && left > 0 ? ' · 체험 ' + left + '판 남음' : ''));
    }
    const n = [card, wal, atk, pb].filter(Boolean).filter((b) => !b.classList.contains('hide')).length + (show ? 10 : 0);
    if (n !== IC.n) { IC.n = n; uiCache = null; } // 아이콘 수가 바뀌면 「고를 수 있는 구역」·집 다시(zoneCheck 열쇠)
  }
  PZ.icOn = () => IC.on; PZ.icRefresh = icRefresh;
  function menu(on, heroOnly) { document.body.classList.toggle('pzHeroOnly', !!(on && heroOnly)); document.body.classList.toggle('pzMenuOn', !!on); $('pzMenu').classList.toggle('hide', !on); $('pzMenuBtn').setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) hgOpen(); }

  // ※ 12-11 대표: 두 묶음 이름을 빼고 13명 한 묶음 「주인공」(한 줄 7칸). 「캐릭터」 칸으로 열면 큰 카드(3D) + 온몸 카드, ☰ 로 열면 얼굴 칸. 아래 12-07 글은 처음 만든 때 설명
  // ── 12-07 대표 「사람이 많아 고르기 어렵다」(오드광장_20261207): ☰ 주인공 줄 = 글 단추 3줄 → 얼굴 그림 칸 두 묶음(세포 크루 5 · 톱니골 친구들 8) ──
  //    같은 단추를 옮겨 쓰기만 함(data-hero 단추·game.js 누르기 함수·.on/.busy 표시·저장 tg_hero 그대로). 얼굴 = 이미 있는 그림(카드 그림 ch_<id>_0_0.webp · 주민 초상 resident/<id>.webp),
  //    ☰ 를 처음 열 때 받음(광장 첫 화면 무게 그대로). 지금 주인공 = 노란 테 + 「지금」 + 맨 위 「지금: ○○」. 실패하면(teardown) 원래 글 단추 줄로 되돌림
  const HG = { on: false, recs: [], imgs: false, now: null };
  const HG_GROUPS = [['주인공', ['sefo', 'gunner', 'moshee', 'sseni', 'berri', 'poy', 'loki', 'killaton', 'rogun', 'annaconda', 'haena', 'deta', 'woad']]]; // 12-11 대표: 전체가 주인공 — 「세포 크루·톱니골 친구들」 묶음 이름 뺌
  const HG_CROP = { sefo: [205, 17], gunner: [205, 17], moshee: [200, 16], sseni: [220, 30], berri: [220, 30] }; // 카드 그림(300×400 온몸)에서 얼굴만: 배경 크기 %·세로 자리 %
  function hgBuild() {
    const cp = $('charPick'); if (!cp || HG.on || $('pzHeroGrid')) return;
    const all = [...cp.querySelectorAll('.atkB[data-hero]')]; if (!all.length) return;
    const by = {}; all.forEach((b) => { by[b.dataset.hero] = b; });
    const wrap = document.createElement('div'); wrap.id = 'pzHeroGrid'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', '주인공 고르기');
    const used = {};
    HG_GROUPS.forEach(([label, ids], gi) => {
      const L = document.createElement('div'); L.className = 'pzHgL ol'; L.innerHTML = gi ? '<span></span>' : '<span></span><b class="pzHgNow"></b>'; L.firstChild.textContent = label; wrap.appendChild(L); // 첫 줄 오른쪽 = 「지금: ○○」
      const G = document.createElement('div'); G.className = 'pzHgG' + (gi ? ' pzHgG2' : ''); wrap.appendChild(G);
      const rest = gi === HG_GROUPS.length - 1 ? Object.keys(by).filter((id) => !used[id] && ids.indexOf(id) < 0) : []; // 목록에 없는 새 주인공도 둘째 묶음 뒤에(빠지지 않게)
      ids.concat(rest).forEach((id) => {
        const b = by[id]; if (!b || used[id]) return; used[id] = 1;
        HG.recs.push({ b, parent: b.parentNode, next: b.nextSibling });
        const h = TG.HEROES[id] || {}, f = document.createElement('span'); f.className = 'pzHgF'; f.style.setProperty('--pc', h.colorCss || '#e5352b'); f.innerHTML = '<i></i>';
        b.insertBefore(f, b.firstChild); b.classList.add('pzHg'); G.appendChild(b);
      });
    });
    const pv = document.createElement('div'); pv.id = 'pzHgPrev'; pv.innerHTML = '<img alt="" draggable="false"><b class="ol"></b>'; wrap.insertBefore(pv, wrap.firstChild); // 12-11 대표: 공성전처럼 큰 카드 + 움직이는 캐릭터(「캐릭터」 칸으로 열 때만 보임)
    cp.insertBefore(wrap, cp.firstChild);
    cp.querySelectorAll('.atkSeg').forEach((row) => { if (!row.querySelector('button') && row.querySelector('.atkL') && row !== wrap) row.classList.add('pzHgOld'); }); // 비게 된 옛 주인공 줄 숨김
    HG.on = true;
  }
  function hgOpen() {
    if (!HG.on) return;
    if (document.body.classList.contains('pzHeroOnly')) { HG.recs.forEach(({ b }) => { if (b.querySelector('.pzHgC')) return; const im = document.createElement('img'); im.className = 'pzHgC'; im.alt = ''; im.draggable = false; im.src = 'assets/cards/ch_' + b.dataset.hero + '_0_0.webp'; b.insertBefore(im, b.firstChild); b.style.setProperty('--pc', (TG.HEROES[b.dataset.hero] || {}).colorCss || '#e5352b'); }); } // 온몸 카드 13장은 「캐릭터」 칸으로 열 때만 받음
    if (!HG.imgs) { HG.imgs = true; HG.recs.forEach(({ b }) => { const id = b.dataset.hero, i = b.querySelector('.pzHgF i'), c = HG_CROP[id]; if (!i) return; if (c) { i.style.backgroundImage = 'url(assets/cards/ch_' + id + '_0_0.webp)'; i.style.backgroundSize = c[0] + '% auto'; i.style.backgroundPosition = '50% ' + c[1] + '%'; } else { i.style.backgroundImage = 'url(assets/img/resident/' + id + '.webp)'; i.style.backgroundSize = 'cover'; i.style.backgroundPosition = '50% 30%'; } }); }
    hgNow(); hgPrev(TG.heroId);
  }
  // 12-11 큰 카드 속 움직이는 캐릭터: 작은 3D 화면을 따로(공성전 고르기 화면과 같은 방식). 못 띄우면 카드 그림 그대로
  const PV = { r: null, sc: null, cam: null, id: null, model: null, mixer: null, act: {}, t: 0, next: 0, last: 0, fail: false };
  function pvDrop() { if (!PV.model) return; PV.mixer.stopAllAction(); PV.mixer.uncacheRoot(PV.model); PV.sc.remove(PV.model); PV.model.traverse((o) => { if (o.skeleton && o.skeleton.dispose) o.skeleton.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); PV.model = null; PV.mixer = null; PV.act = {}; }
  function hgPrev(id) {
    const box = $('pzHgPrev'), H = TG.HEROES[id]; if (!box || !H || !document.body.classList.contains('pzHeroOnly')) return;
    const im = box.querySelector('img'), nm = box.querySelector('b'); if (nm) nm.textContent = H.name || ''; box.style.setProperty('--pc', H.colorCss || '#e5352b');
    if (im && im.dataset.h !== id) { im.dataset.h = id; im.src = 'assets/cards/ch_' + id + '_0_0.webp'; im.style.opacity = PV.mid === id && PV.model ? 0 : 1; }
    const T = window.THREE; if (PV.fail || !T || !TG.M || !TG.M.ensure || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    if (!PV.r) { try { PV.r = new T.WebGLRenderer({ alpha: true, antialias: true }); } catch (e) { PV.fail = true; return; }
      PV.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); PV.r.setClearColor(0x000000, 0); PV.sc = new T.Scene(); PV.cam = new T.PerspectiveCamera(30, 0.75, 0.1, 60);
      PV.sc.add(new T.HemisphereLight(0xffffff, 0xcdb8a8, 1.5)); const d = new T.DirectionalLight(0xfff4dc, 1.3); d.position.set(-3, 6, 5); PV.sc.add(d); PV.r.domElement.className = 'pzHgCv'; PV.r.domElement.addEventListener('webglcontextlost', () => { PV.fail = true; PV.r.domElement.remove(); const i0 = $('pzHgPrev') && $('pzHgPrev').querySelector('img'); if (i0) i0.style.opacity = 1; }); requestAnimationFrame(pvTick); }
    if (PV.r.domElement.parentNode !== box) box.insertBefore(PV.r.domElement, nm);
    if (PV.id === id) return;
    PV.id = id; PV.r.domElement.style.opacity = 0;
    (TG.M.hero ? TG.M.hero(H.model).catch(() => {}) : Promise.resolve()).then(() => new Promise((r) => setTimeout(r, 250))).then(() => (PV.id === id ? TG.M.ensure(H.model).then(() => TG.M.parse(H.model)) : null)).then((gltf) => {
      if (!gltf || PV.id !== id) return; pvDrop();
      const m = gltf.scene, hh = H.height || 2.8; m.scale.setScalar(hh);
      m.traverse((o) => { if (o.isMesh) { const map = o.material.map || null; if (map) map.colorSpace = T.SRGBColorSpace; o.material = new T.MeshLambertMaterial({ map, color: 0xffffff }); o.frustumCulled = false; } });
      if (H.headScale && H.headScale !== 1) m.traverse((o) => { if (o.isBone && /Head$/.test(o.name)) o.scale.multiplyScalar(H.headScale); });
      PV.mixer = new T.AnimationMixer(m); gltf.animations.forEach((c) => { c.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const a = tr.values, x0 = a[0], z0 = a[2]; for (let i = 0; i < a.length; i += 3) { a[i] = x0; a[i + 2] = z0; } } }); if (['idle', 'cheer', 'victory'].indexOf(c.name) >= 0) PV.act[c.name] = PV.mixer.clipAction(c); });
      if (PV.act.idle) PV.act.idle.play(); for (const n of ['cheer', 'victory']) if (PV.act[n]) PV.act[n].setLoop(T.LoopOnce, 1);
      PV.mixer.addEventListener('finished', () => { if (PV.act.idle) PV.act.idle.reset().fadeIn(0.25).play(); });
      PV.sc.add(m); PV.model = m; PV.mid = id; PV.hh = hh; PV.t = 0; PV.next = 0.4;
      PV.cam.position.set(0, hh * 0.6, hh * 3.12); PV.cam.lookAt(0, hh * 0.5, 0);
      PV.r.domElement.style.opacity = 1; const i2 = $('pzHgPrev') && $('pzHgPrev').querySelector('img'); if (i2) i2.style.opacity = 0;
    }).catch(() => { if (PV.id === id) PV.id = null; PV.err = (PV.err || 0) + 1; if (PV.err >= 3) PV.fail = true; });
  }
  function pvTick(now) {
    requestAnimationFrame(pvTick); const dt = Math.min(0.1, (now - PV.last) / 1000 || 0); PV.last = now;
    if (PV.model && !(PZ.on && G && G.phase === 'title')) { pvDrop(); PV.id = PV.mid = null; PV.r.domElement.style.opacity = 0; const i0 = $('pzHgPrev') && $('pzHgPrev').querySelector('img'); if (i0) i0.style.opacity = 1; return; } // 던전에 들어가면 카드용 모델을 메모리에서 뺌
    if (!PV.model || !document.body.classList.contains('pzHeroOnly') || !PV.r.domElement.isConnected) return;
    const cv = PV.r.domElement, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (PV.w !== w || PV.h !== h) { PV.w = w; PV.h = h; PV.r.setSize(w, h, false); PV.cam.aspect = w / h; PV.cam.updateProjectionMatrix(); }
    PV.t += dt; PV.model.rotation.y = Math.sin(PV.t * 0.9) * 0.4; PV.model.position.y = Math.abs(Math.sin(PV.t * 3.4)) * 0.05 * PV.hh;
    PV.next -= dt; if (PV.next <= 0) { PV.next = 4.5; const a = PV.act[PV.flip ? 'victory' : 'cheer'] || PV.act.cheer || PV.act.victory; PV.flip = !PV.flip; if (a) { if (PV.act.idle) PV.act.idle.fadeOut(0.2); a.reset().fadeIn(0.2).play(); } }
    PV.mixer.update(dt); PV.r.render(PV.sc, PV.cam);
  }
  function hgNow() { if (!HG.on || HG.now === TG.heroId) return; HG.now = TG.heroId; hgPrev(TG.heroId); const el = document.querySelector('#pzHeroGrid .pzHgNow'); if (el) el.textContent = '지금: ' + ((TG.HEROES[TG.heroId] || {}).name || ''); }
  function hgUndo() {
    if (!HG.on) return; HG.on = false;
    HG.recs.forEach(({ b, parent, next }) => { const f = b.querySelector('.pzHgF'); if (f) f.remove(); const c = b.querySelector('.pzHgC'); if (c) c.remove(); b.classList.remove('pzHg'); if (parent) parent.insertBefore(b, next && next.parentNode === parent ? next : null); });
    HG.recs = []; HG.imgs = false; HG.now = null;
    const w = $('pzHeroGrid'); if (w) w.remove(); document.querySelectorAll('#charPick .pzHgOld').forEach((r) => r.classList.remove('pzHgOld'));
  }
  PZ.hg = () => ({ on: HG.on, n: HG.recs.length, groups: [...document.querySelectorAll('#pzHeroGrid .pzHgG')].map((g) => [...g.querySelectorAll('[data-hero]')].map((b) => b.dataset.hero)), now: HG.now }); // 시험용

  // ── 광장 들어옴(game.js toTitle) · 나감 ──
  PZ.enter = function () {
    if (!TG.PLAZA2 || !ready()) return false;
    boot();
    PZ.on = true; enterN++;
    document.body.classList.add('pz2'); document.body.classList.remove('pzZoom', 'pzRes'); PZ.inTitle = true;
    ['pzMenuBtn', 'pzHint'].forEach((k) => $(k).classList.remove('hide')); $('pzPanel').classList.add('hide'); menu(false);
    icRefresh();
    PZ.state = 'idle'; PZ.zoom = null; PZ.since = 0; PZ.lowT = 0;
    if (!PZ.list[TG.heroId] && !PZ.started) { PZ.first = TG.heroId; } // 첫 방문: 지금 주인공이 0번 집(맨홀 앞 가운데)
    if (!PZ.started) start();
    for (const id in PZ.list) settle(PZ.list[id], false);
    return true;
  };
  function waitTitle() { return new Promise((ok) => { const f = () => (G && G.phase === 'title' && PZ.on ? ok() : setTimeout(f, 400)); f(); }); }
  const rest = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 90); });
  // 받기 순서: 지금 주인공 바로 → 2초 뒤 나머지 주인공 → 주민(하나씩, 판 중엔 멈춤). 실패하면 그 캐릭터만 안 나옴
  function start() {
    PZ.started = true;
    const first = PZ.first || TG.heroId || 'sefo';
    const rest7 = CAST.filter((c) => c.id !== first).map((c) => c.id);
    let chain = build(first).then(rest);
    chain = chain.then(() => new Promise((ok) => setTimeout(ok, 2000)));
    rest7.forEach((id) => { chain = chain.then(waitTitle).then(() => (PZ.lvl >= 2 && ((CAST.find((c) => c.id === id) || {}).kind === 'res' || (LOWSKIP[id] && id !== TG.heroId)) ? null : build(id))).then(rest); }); // 느려짐 ② 면 주민은 안 받음(데이터·메모리 아낌)
    chain.then(() => { PZ.done = true; PZ.loadT = PZ.t; });
  }
  function build(id) {
    const c = CAST.find((q) => q.id === id); if (!c || PZ.list[id]) return Promise.resolve();
    const p = (builders[c.kind] || (() => Promise.resolve(null)))(c);
    return p.then((a) => { if (!a) { PZ.failed[id] = 1; return; } PZ.list[id] = a; PZ.order.push(id); place(a); }).catch((e) => { PZ.failed[id] = 1; console.warn('광장 캐릭터 못 받음: ' + id, e && e.message); });
  }
  const builders = {
    hero(c) {
      const h = TG.HEROES[c.id]; if (!h) return Promise.resolve(null);
      return TG.M.ensure(h.model).then(waitTitle).then(() => TG.M.parse(h.model)).then((gltf) => {
        const R = TG.R, root = new T.Group(), model = gltf.scene; model.scale.setScalar(h.height || 2.8); root.add(model); root.visible = false; scene.add(root);
        const meshes = [], outlines = [], bones = {}; let face = null;
        model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) { if (o.name === 'moshee_face_screen') face = o; else meshes.push(o); } if (o.isBone) bones[o.name] = o; });
        meshes.forEach((o) => {
          const map = o.material.map || null; if (map) map.anisotropy = R.maxAniso || 4;
          o.material = R.toon({ map, gain: 1.12, gamma: 0.95, sat: 1.12, rim: 0.5, spec: 0.12 }); o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; o.renderOrder = 9;
          const ol = R.addOutline(o, 1.15); ol.renderOrder = 1; ol.frustumCulled = false; outlines.push(ol); // 12-07 끊김: 외곽선도 화면 밖 자르기 끔(몸과 같게 — 켜 두면 첫 그림 때 뼈 붙은 정점 전부로 둘레 구를 계산해 캐릭터마다 받을 때 한 번씩 멈칫, 측정 오드광장 기록 4절. 화면 밖은 measure()가 통째로 숨김)
        });
        if (face) { const map = face.material.map; if (map) { map.wrapS = map.wrapT = T.ClampToEdgeWrapping; map.repeat.set(1 / 7, 1); map.offset.set(0, 0); map.needsUpdate = true; } face.material = new T.MeshBasicMaterial({ map, color: 0xffffff }); face.castShadow = false; face.frustumCulled = false; face.renderOrder = 10; }
        if (h.propNode && h.propScale) model.traverse((o) => { if (o.name === h.propNode) o.scale.multiplyScalar(h.propScale); });
        if (h.codeProp && TG.RES && TG.RES.makeProp) TG.RES.makeProp(h.codeProp, model, h.height); // 12-01 포이·로키·킬라톤 손 소품(코드 도형 — 판 안 주인공과 같은 것)
        const a = actorBase(c, root, model, gltf, meshes, outlines, bones);
        a.def = h; a.face = face; a.name = h.name; a.col = h.colorCss || '#e5352b';
        a.headK = h.headScale || 1; a.head0 = bones.Head ? bones.Head.scale.x : 1;
        a.pose = h.pose || null;
        if (c.id === 'annaconda' && TG.H4 && TG.H4.plazaKonda) TG.H4.plazaKonda(model); // 12-08 광장 애나도 새 어깨 콘다(판 안과 같은 모델)
        return a;
      });
    },
    res(c) {
      return TG.M.ensure(c.id).then(waitTitle).then(() => TG.RES.load(c.id)).then((v) => {
        if (!v) return null;
        const meshes = [], outlines = []; v.model.traverse((o) => { if (o.userData.isOutline) outlines.push(o); else if (o.isMesh) meshes.push(o); });
        const bones = {}; v.model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
        const a = actorBase(c, v.root, v.model, { animations: [] }, meshes, outlines, bones, v);
        const d = TG.DUNGEONS[c.dun] || {}; a.def = d; a.name = d.ownerName || c.id; a.col = d.color || '#e5352b'; a.headK = v.hs || 1; a.head0 = v.head0 || 1;
        return a;
      });
    },
  };
  // 공통 겉모습: 동작(제자리 — Hips x·z 고정)·이름표·바닥 동그라미·고름 고리
  function actorBase(c, root, model, gltf, meshes, outlines, bones, v) {
    let mixer, act = {};
    if (v) { mixer = v.mixer; act = Object.assign({}, v.act); if (v.clips && v.clips.run) act.run = mixer.clipAction(v.clips.run); }
    else {
      mixer = new T.AnimationMixer(model); const clips = {};
      gltf.animations.forEach((cl) => { cl.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const q = tr.values, x0 = q[0], z0 = q[2]; for (let i = 0; i < q.length; i += 3) { q[i] = x0; q[i + 2] = z0; } } }); clips[cl.name] = cl; });
      ['idle', 'run', 'cheer', 'joy', 'victory'].forEach((n) => { if (clips[n]) act[n] = mixer.clipAction(clips[n]); });
    }
    let H = PZ_H[c.id] || 0; // 12-07 끊김: 잰 키 표(아래) — 뼈 붙은 모델의 상자 재기는 정점마다 뼈 계산이라 캐릭터 받을 때마다 멈칫(측정 4절). 표에 없으면 예전처럼 잼
    if (!H) try { const bb = new T.Box3().setFromObject(model); H = bb.max.y - bb.min.y; } catch (e) { /* 아래 */ }
    if (!(H > 1 && H < 8)) H = (model.scale.x || 2.8) * 1.2;
    H *= SC; // 12-08 광장에서만 조금 작게(13명이 겹치지 않게)
    const a = { id: c.id, kind: c.kind, cast: c, root, model, mixer, act, meshes, outlines, bones, v: v || null, H, x: 0, z: 0, yaw: 0, tyaw: 0, spd: 0, st: 'idle', stT: 0, wait: 1 + Math.random() * 2.5,
      tx: 0, tz: 0, pop: 0, olOn: true, shOn: false, vis: false, skip: 0, acc: 0, wave: 0, waveT: 0, intro: 0, ovl: null, t: Math.random() * 10 };
    // 이름표·바닥 동그라미·고름 고리(광장 전용 — 모델과 따로)
    const deco = new T.Group(); deco.visible = false; scene.add(deco);
    const tag = new T.Mesh(new T.PlaneGeometry(1.55, 0.58), new T.MeshBasicMaterial({ map: tagTex(c.kind === 'hero' ? (TG.HEROES[c.id] || {}).name || c.id : ((TG.DUNGEONS[c.dun] || {}).ownerName || c.id), c.kind === 'hero' ? (TG.HEROES[c.id] || {}).colorCss : (TG.DUNGEONS[c.dun] || {}).color), transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
    tag.renderOrder = 5; deco.add(tag);
    const blob = new T.Mesh(new T.CircleGeometry(0.62, 24), new T.MeshBasicMaterial({ color: 0x1b1424, transparent: true, opacity: 0.28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; deco.add(blob);
    const sel = new T.Mesh(new T.RingGeometry(0.72, 0.92, 32), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); sel.rotation.x = -Math.PI / 2; sel.position.y = 0.04; sel.visible = false; deco.add(sel);
    a.deco = deco; a.tag = tag; a.blob = blob; a.sel = sel;
    if (v && v.ring) v.ring.visible = false;
    return a;
  }
  function tagTex(name, col) {
    const cv = document.createElement('canvas'), W = 256, Hh = 96; cv.width = W; cv.height = Hh; const c = cv.getContext('2d');
    c.font = '900 50px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; const tw = Math.min(W - 20, c.measureText(name).width + 44), x0 = (W - tw) / 2, r = 30;
    c.lineWidth = 7; c.strokeStyle = '#1b1424'; c.fillStyle = col || '#e5352b';
    c.beginPath(); c.moveTo(x0 + r, 14); c.arcTo(x0 + tw, 14, x0 + tw, Hh - 14, r); c.arcTo(x0 + tw, Hh - 14, x0, Hh - 14, r); c.arcTo(x0, Hh - 14, x0, 14, r); c.arcTo(x0, 14, x0 + tw, 14, r); c.closePath(); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeText(name, W / 2, Hh / 2 + 3); c.fillStyle = '#fff'; c.fillText(name, W / 2, Hh / 2 + 3);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; return tx;
  }
  // 처음 자리: 지금 주인공(첫 받기)은 0번 집에 바로, 나머지는 맨홀에서 「퐁」 나와 자기 집으로 걸어감
  // 12-08 자리 번호: 지금 주인공 0 · 나머지 세포 크루 1~4 · 톱니골 친구들 5~12(CAST 순서)
  const CREW = ['sefo', 'gunner', 'moshee', 'sseni', 'berri'];
  function slotOf(id) { // [지금 주인공, 크루(주인공 빼고), 친구들(주인공 빼고)] 안의 순서 = 자리 번호 — 친구가 주인공이면 크루 다섯째는 가운데 줄 맨 왼쪽(5번)
    const L = [TG.heroId].concat(CREW.filter((k) => k !== TG.heroId), CAST.map((c) => c.id).filter((k) => CREW.indexOf(k) < 0 && k !== TG.heroId));
    const i = L.indexOf(id); return i < 0 ? HOMES.length - 1 : Math.min(i, HOMES.length - 1);
  }
  function reslot() { // 주인공이 바뀌면 자리 다시(자리 바뀐 캐릭터는 새 자리에서 퐁)
    PZ.slotHero = TG.heroId; const L = PZ.order.map((id) => PZ.list[id]).filter(Boolean);
    L.forEach((a) => { a.home = null; a.slot = slotOf(a.id); }); L.sort((x, y) => x.slot - y.slot).forEach((a) => { const o = a.slot0; a.home = homeFor(a); a.slot0 = a.slot; if (o !== a.slot && (a.st === 'idle' || a.st === 'walk')) hop(a); }); // 검토 E①: 걸어가면 서로 막혀 줄이 무너짐 → 자리 바뀐 캐릭터만 그 자리에서 「퐁」
  }
  function hop(a) { a.x = a.tx = a.home[0]; a.z = a.tz = a.home[1]; a.st = 'idle'; a.spd = 0; a.wait = 2 + Math.random() * 3; a.pop = 0; a.popFx = true; a.homing = false; }
  PZ.slotOf = slotOf;
  function place(a) {
    a.slot = a.slot0 = slotOf(a.id); a.home = homeFor(a); const n = PZ.order.indexOf(a.id);
    a.x = a.home[0]; a.z = a.home[1]; // 11-30 대표: 처음부터 흩어진 자리(자기 집)에서 — 맨홀에 뭉쳐 나오지 않음. 첫 캐릭터 말고는 그 자리에서 「퐁」
    if (n === 0) a.pop = 1; else { a.pop = 0; a.popFx = true; }
    a.yaw = a.tyaw = 0; settle(a, true);
  }
  // 광장 모습으로(그림자 끔·고리 끔·동작 idle) — 던전 입구·끝 주인으로 쓰고 돌아온 주민도
  function settle(a, first) {
    if (a.v) { a.v.plaza = true; if (a.v.ring) a.v.ring.visible = false; a.v.pw = a.st === 'walk' ? 0 : a.v.pw; }
    a.shOn = null; a.olOn = null; shadow(a, false); outline(a, true); // 던전에서 RS.show 가 그림자·외곽선을 켰을 수 있음 → 기억값 지우고 다시
    for (const k in a.act) if (k !== 'idle' && k !== 'run') a.act[k].stop();
    if (a.act.idle) { a.act.idle.reset(); a.act.idle.play(); a.act.idle.setEffectiveWeight(1); a.act.idle.time = Math.random() * (a.act.idle.getClip().duration || 1); }
    if (a.act.run) { a.act.run.play(); a.act.run.setEffectiveWeight(0); }
    a.root.scale.setScalar(Math.max(0.01, a.pop) * SC); if (first) a.root.visible = false;
    if (a.st === 'intro' || a.st === 'frozen') a.st = 'idle';
    a.intro = 0;
  }
  function shadow(a, on) { if (a.shOn === on) return; a.shOn = on; a.meshes.forEach((o) => { o.castShadow = on; }); }
  function outline(a, on) { if (a.olOn === on) return; a.olOn = on; a.outlines.forEach((o) => { o.visible = on; }); }

  // ── 11-30 대표: 「고를 수 있는 구역」 — 둘러보기 카메라(흔들림 양 끝 둘 다)로 봤을 때 몸·이름표가 화면 안이고, 로고·☰·시작·쎌 말풍선·안내 줄·베타 표시 밑이 아니며,
  //    화면 키 70px 이상(누르는 칸 폭 52px·키 70px 이상 → 손가락 44px 넘음)인 바닥 자리만. 집 자리·걷기 목표·밀려난 뒤 돌아가기에 씀. 화면 크기가 바뀌면 집을 다시 고름
  const _zc = new T.PerspectiveCamera(), _zv = new T.Vector3();
  let uiCache = null, uiAt = -1, zcKey = '';
  function zoneCams() {
    const R = TG.R, key = R.w + 'x' + R.h; if (zcKey === key && PZ._zcs) return PZ._zcs;
    const o = overCam(), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), out = [];
    for (const yw of [-0.11, -0.01]) { const c = _zc.clone(); c.copy(R.camera); c.aspect = R.w / Math.max(1, R.h); c.position.set(o.tx + Math.sin(yw) * cp * o.dist, o.ty + sp * o.dist, o.tz + Math.cos(yw) * cp * o.dist); c.lookAt(o.tx, o.ty, o.tz); c.updateProjectionMatrix(); c.updateMatrixWorld(true); out.push(c); }
    zcKey = key; PZ._zcs = out; return out;
  }
  function uiRects() {
    if (uiCache && performance.now() - uiAt < 1000) return uiCache;
    const out = [], add = (el, m) => { if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = el.getBoundingClientRect(); if (r.width > 1 && r.height > 1) out.push({ x0: r.left - m, y0: r.top - m, x1: r.right + m, y1: r.bottom + m }); };
    const addBub = (el, m) => { if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none') return; const r = el.getBoundingClientRect(); if (r.width < 2) return; const s = (TG.H && TG.H.s) || 1; // 12-01: 쎌 말풍선은 줄마다 길이가 달라 — 가장 긴 줄(최대 폭·2줄) 자리로 비켜 둠(test_plaza2 5b 쎄니 이름표가 긴 줄 밑에 깔리던 것)
      out.push({ x0: r.left - m, y0: Math.min(r.top, r.bottom - 60 * s) - m, x1: Math.max(r.right, r.left + Math.min(300 * s, innerWidth * 0.36) + 24 * s) + m, y1: r.bottom + m }); };
    add(document.querySelector('#title .logoImg'), 6); add($('pzMenuBtn'), 6); add($('startBtn'), 8); add(document.querySelector('#sselTitle .sselImg'), 4); addBub(document.querySelector('#sselTitle .gtxt'), 6); add($('pzHint'), 4); add($('gzBeta'), 4);
    if (IC.on) document.querySelectorAll('#pzIcons .pzIc, #pzIconsL .pzIc, #pzAtkSeg').forEach((b) => add(b, 6)); // 오른쪽 줄 + 왼쪽 「펫」 // 12-01 아이콘 줄(이름 글씨까지 — 버튼 칸)
    if (document.body.classList.contains('pzZoom')) return uiCache || out; // 접힌 동안엔 펴졌을 때 자리 그대로
    uiCache = out; uiAt = performance.now(); return out;
  }
  function spotOk(x, z, H) {
    if (TG.AR && TG.AR.blocked && TG.AR.blocked(x, z, 0.6)) return false;
    const R = TG.R, W = R.w, Hh = R.h, ui = uiRects(), Ht = (H || 3) + 0.42 + 0.32;
    for (const c of zoneCams()) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [dx, dy] of [[-0.55, 0], [0.55, 0], [-0.8, Ht], [0.8, Ht]]) { _zv.set(x + dx, dy, z).project(c); if (_zv.z > 1) return false; const sx = (_zv.x + 1) / 2 * W, sy = (1 - _zv.y) / 2 * Hh; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
      _zv.set(x, 0, z).project(c); const fy = (1 - _zv.y) / 2 * Hh; _zv.set(x, H || 3, z).project(c); const hy = (1 - _zv.y) / 2 * Hh;
      if (fy - hy < PZ.MIN_PX) return false;                                   // 너무 멀어 작게 보이는 곳 X
      if (x0 < 6 || x1 > W - 6 || y0 < 6 || y1 > Hh - 6) return false;         // 화면 밖 X
      if (ui.some((u) => x0 < u.x1 && x1 > u.x0 && y0 < u.y1 && y1 > u.y0)) return false; // 글·단추 밑 X(이름표 포함)
    }
    return true;
  }
  PZ.MIN_PX = 70; PZ.spotOk = spotOk;
  // 12-01: 화면에서 이름표끼리도 안 겹치게(이름표 누르는 칸 52×24 + 여유) — 아이콘 두 칸이 들어가 고를 수 있는 바닥이 줄면 뒤 캐릭터 이름표가 앞 캐릭터 이름표에 겹쳐 잘못 눌리던 것(test_plaza2 6)
  const _tv = new T.Vector3();
  function tagXY(x, z, H) { const c = zoneCams()[1]; _tv.set(x, (H || 3) + 0.42, z).project(c); return [(_tv.x + 1) / 2 * TG.R.w, (1 - _tv.y) / 2 * TG.R.h]; }
  function tagClash(x, z, H, x2, z2, H2) { const p = tagXY(x, z, H), q = tagXY(x2, z2, H2); return Math.abs(p[0] - q[0]) < 60 && Math.abs(p[1] - q[1]) < 28; }
  function crowd(a, x, z) { for (const id in PZ.list) { const b = PZ.list[id]; if (b === a) continue; if (Math.hypot(b.x - x, b.z - z) < GAP || (b.st === 'walk' && Math.hypot(b.tx - x, b.tz - z) < GAP) || (b.home && Math.hypot(b.home[0] - x, b.home[1] - z) < GAP * 0.9)) return true;
    if (tagClash(x, z, a.H, b.st === 'walk' ? b.tx : b.x, b.st === 'walk' ? b.tz : b.z, b.H)) return true; } return false; }
  // 집 자리: 설계 자리(HOMES)에서 가장 가까운 「고를 수 있는」 바닥 칸(0.3 간격, 다른 집과 GAP 이상). 못 찾으면 설계 자리 그대로
  function homeFor(a) {
    const h0 = HOMES[a.slot || 0], others = PZ.order.map((id) => PZ.list[id]).filter((b) => b && b !== a && b.home);
    const far = (x, z) => others.every((b) => Math.hypot(b.home[0] - x, b.home[1] - z) >= GAP && !tagClash(x, z, a.H, b.home[0], b.home[1], b.H)); // 12-01: 이름표끼리도
    if (spotOk(h0[0], h0[1], a.H) && far(h0[0], h0[1])) return [h0[0], h0[1]];
    for (let r = 0.3; r <= 4.5; r += 0.3) for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2, x = h0[0] + Math.cos(an) * r, z = h0[1] + Math.sin(an) * r; if (spotOk(x, z, a.H) && far(x, z)) return [+x.toFixed(2), +z.toFixed(2)]; }
    return [h0[0], h0[1]];
  }
  let zoneKey = '';
  function zoneCheck(dt) { // 화면 크기 바뀌면 집 다시(순서대로) · 0.5초마다: 구역 밖으로 밀려난 서 있는 캐릭터는 집으로 걸어 돌아감
    const key = TG.R.w + 'x' + TG.R.h + ':' + (IC.on ? IC.n : 0); // 12-01 아이콘 줄 길이(연습 전 1개 · 뒤 3개)가 바뀌어도 집 다시
    if (key !== zoneKey) { zoneKey = key; uiCache = null; const prev = PZ.order.map((id) => PZ.list[id]).filter(Boolean); prev.forEach((a) => { a.home = null; a.slot = slotOf(a.id); }); prev.sort((x, y) => x.slot - y.slot).forEach((a) => { a.home = homeFor(a); }); } // 12-08 검토 A④: reslot 과 같은 순서(자리 번호)
    PZ.zoneT = (PZ.zoneT || 0) + dt; if (PZ.zoneT < 0.5 || PZ.zoom) return; PZ.zoneT = 0;
    for (const id of PZ.order) { const a = PZ.list[id]; if (a.st === 'idle' && a.pop >= 1 && a.home && Math.hypot(a.x - a.home[0], a.z - a.home[1]) > WANDER + 0.7) { hop(a); continue; } /* 검토 E①: 밀려나 멈춘 캐릭터는 자기 자리로 「퐁」 */ if (a.st === 'idle' && a.pop >= 1 && !spotOk(a.x, a.z, a.H)) { a.st = 'walk'; a.tx = a.home[0]; a.tz = a.home[1]; a.stT = 0; } }
  }
  // ── 카메라(game.js updateCamera 가 받아 씀 — 타이틀 식과 같은 꼴: 목표점 tx·ty·tz + 거리·기울기·방향) ──
  const _v = new T.Vector3();
  function overCam() {
    const R = TG.R, asp = R.w / Math.max(1, R.h), th = Math.tan(((R.camera.fov || 38) * Math.PI) / 360);
    const dist = TG.clamp(Math.max(17, 9.2 / (th * asp)), 17, 33); // 12-08 세 줄 정렬: 15.5 → 17(13명이 다 들어오게 조금 뒤로) // 좁은 화면(태블릿 4:3·PC 세로창)은 더 뒤로 → 집 자리 x ±7 이 다 들어오게
    return { tx: 0.15, ty: 1.2, tz: 3.6, dist, pitch: 0.52, yaw: -0.06 + Math.sin(PZ.swayT * 0.21) * 0.05 }; // 흔들림 시계는 확대 동안 멈춤(돌아올 때 튀지 않게)
  }
  function zoomCam(a, from) {
    const R = TG.R, asp = R.w / Math.max(1, R.h), th = Math.tan(((R.camera.fov || 38) * Math.PI) / 360), H = a.H * (a.k || 1);
    // 방향 = 캐릭터에서 둘러보기 카메라 쪽(둘러보기에서 보이던 선 그대로 다가감 → 소품에 덜 막힘). 거리: 얼굴~무릎이 화면 높이 약 70%(정수리 여유 — 검토 ③ 1.18배)
    const cp = Math.cos(from.pitch), yaw = Math.atan2(from.tx + Math.sin(from.yaw) * cp * from.dist - a.x, from.tz + Math.cos(from.yaw) * cp * from.dist - a.z) - Math.max(0, a.x - 1) * 0.08; // 오른쪽 캐릭터는 카메라를 광장 안쪽으로 조금 돌림(오른쪽 울타리·톱니 간판에 안 막히게 — 검토 B①)
    const narrow = asp < 1.25, dist = (H / (2 * th)) * (narrow ? 1.6 : 1.18), pitch = 0.12;
    const hw = dist * th * asp, off = narrow ? 0 : 0.6 * hw; // 캐릭터는 화면 왼쪽 40% 가운데(오른쪽 칸에 소개), 세로 화면은 위 가운데
    return { tx: a.x + Math.cos(yaw) * off, ty: H * (narrow ? 0.42 : 0.6), tz: a.z - Math.sin(yaw) * off, dist, pitch, yaw };
  }
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const mix = (A, B, k) => ({ tx: TG.lerp(A.tx, B.tx, k), ty: TG.lerp(A.ty, B.ty, k), tz: TG.lerp(A.tz, B.tz, k), dist: TG.lerp(A.dist, B.dist, k), pitch: TG.lerp(A.pitch, B.pitch, k), yaw: TG.lerp(A.yaw, B.yaw, k) });
  PZ.cam = function () {
    const o = overCam(), z = PZ.zoom; if (!z) return o;
    const zc = zoomCam(z.a, z.from), k = ease(TG.clamp(z.k, 0, 1));
    return mix(z.from, zc, k);
  };

  // ── 매 프레임(game.js draw) ──
  let _pt = 0;
  PZ.draw = function (dt) {
    if (!PZ.on) return;
    G = TG.G;
    const title = G.phase === 'title' && !G.themeId;
    if (!title) { hideAll(); return; }
    if (!PZ.inTitle) { PZ.inTitle = true; document.body.classList.add('pz2'); }
    if (HG.on && HG.now !== TG.heroId && document.body.classList.contains('pzMenuOn')) hgNow(); // 12-07 ☰ 열린 채 주인공을 바꾸면 「지금: ○○」
    if (IC.on && G.isAuto() !== IC.auto) icRefresh(); // 다른 곳(멈춤 창·시험 훅)에서 바꿔도 아이콘 글자 따라감
    PZ.t += dt; PZ.since = (PZ.since || 0) + dt; if (!PZ.zoom) PZ.swayT += dt;
    if (TG.AS) TG.AS.hidden = true;
    const PL = TG.PL, me = PZ.list[TG.heroId];
    // 지금 주인공 사본이 아직이면 진짜 주인공(PL)이 0번 집에 대신 서 있음 → 사본이 오면 바꿔 끼움
    if (PL && PL.root) { const stand = !me && !G.heroWait && PZ.state === 'idle' && !PZ.order.length; PL.root.visible = stand; PL.ring.visible = false; if (stand) { PL.x = PL.px = HOMES[0][0]; PL.z = PL.pz = HOMES[0][1]; const cpos = TG.R.camera.position; PL.yaw = PL.tyaw = Math.atan2(cpos.x - PL.x, cpos.z - PL.z); } }
    lowCheck(dt);
    if (!PZ.zoom && PZ.order.length && PZ.slotHero !== TG.heroId) { if (PZ.slotHero === undefined) PZ.slotHero = TG.heroId; else reslot(); } // 12-08
    if (!PZ.zoom && document.body.classList.contains('pz2')) zoneCheck(dt);
    if (PZ.zoom) zoomStep(dt);
    const cam = TG.R.camera; cam.updateMatrixWorld();
    const doMeasure = (PZ.t - _pt) > 0.25; if (doMeasure) _pt = PZ.t;
    let walking = 0; for (const id in PZ.list) if (PZ.list[id].st === 'walk') walking++;
    const cap = PZ.lvl >= 1 ? 0 : CAP;
    for (const id of PZ.order) {
      const a = PZ.list[id]; if (!a) continue;
      const hideRes = PZ.lvl >= 2 && (a.kind === 'res' || (LOWSKIP[a.id] && a.id !== TG.heroId)) && !(PZ.zoom && PZ.zoom.a === a); // 12-01: 포이·로키·킬라톤은 주인공이 됐어도 느려짐 ② 에선 예전처럼 뺌(지금 주인공이면 둠)
      if (hideRes) { a.root.visible = false; a.deco.visible = false; continue; }
      if (!(PZ.zoom && PZ.zoom.a === a) && PZ.zoom && a.st !== 'frozen') { a.st = 'frozen'; }
      if (!PZ.zoom && a.st === 'frozen') { a.st = 'idle'; a.wait = 0.5 + Math.random() * 2; }
      if (a.st === 'idle' && !PZ.zoom) { a.wait -= dt; if (a.wait <= 0) { if (walking < cap && Math.random() < 0.6) { pickWalk(a); walking++; } else { a.wait = 1.5 + Math.random() * 3; if (a.kind === 'hero' && Math.random() < 0.55) a.waveT = 1.6 + Math.random(); } } }
      if (a.st === 'walk' && cap === 0 && !a.homing) { a.st = 'idle'; a.wait = 2; } // 느려짐 ①: 걷기 멈춤(맨홀에서 나와 집으로 가는 첫 걸음은 끝까지)
      move(a, dt);
      sep(a);
      // 화면 판정(0.25초마다): 화면 밖 = 그리기·동작 멈춤, 화면 키 80px 미만 = 외곽선 끔, 먼 캐릭터 = 동작 2프레임에 1번
      if (doMeasure || a.scrH == null) measure(a, cam);
      let show = a.on !== false;
      if (show && PZ.zoom && PZ.zoom.a !== a && PZ.zoom.k > 0.25) { const s0 = PZ.zoom.a, cp = TG.R.camera.position; void s0; void cp; show = false; } // 확대가 25% 넘으면 확대한 캐릭터만 보임(나머지는 그 자리에 멈춘 채 숨김 — 겹쳐 보이지 않게, 검토 반영)
      a.root.visible = show && a.pop > 0.001; a.deco.visible = show; a.tag.visible = !PZ.zoom && a.pop >= 0.8; // 이름표: 확대 중·맨홀에서 덜 나왔을 땐 숨김
      if (!show) continue;
      outline(a, (PZ.zoom && PZ.zoom.a === a) || (a.scrH >= PZ.OL_MIN && PZ.lvl < 1)); // 느려짐 ① 부터는 외곽선도 끔(헤드리스 측정: 외곽선이 그리기 비용 가장 큼 +32%)
      animate(a, dt);
      a.root.position.set(a.x, 0, a.z); a.root.rotation.y = a.yaw; a.root.scale.setScalar(Math.max(0.01, popK(a)) * SC);
      a.deco.position.set(a.x, 0, a.z); a.tag.position.set(0, a.H * (a.k || 1) + 0.42 + Math.sin(a.t * 2.2) * 0.04, 0); a.tag.quaternion.copy(cam.quaternion);
      const sel = TG.DN && TG.DN.sel && a.cast.dun === TG.DN.sel.dun; a.sel.visible = !!sel || a.id === TG.heroId || !!(PZ.zoom && PZ.zoom.a === a); if (a.sel.visible) { a.sel.material.color.set(a.col); a.sel.material.opacity = 0.55 + 0.3 * Math.sin(a.t * 5); }
    }
  };
  function hideAll() { // 광장을 떠난 첫 프레임에 한 번만(검토 A②: 판·결과 화면엔 body.pz2 없음 → 전체화면 단추 그대로)
    if (!PZ.inTitle) return; PZ.inTitle = false;
    document.body.classList.remove('pz2', 'pzMenuOn', 'pzIcOn'); // 검토 B5: 아이콘 표시도 같이(광장 들어오면 icRefresh 가 다시 붙임)
    for (const id in PZ.list) { const a = PZ.list[id]; if (!a.v || TG.RES.vis !== a.v) a.root.visible = false; a.deco.visible = false; if (a.v) a.v.plaza = false;
      if (a.v && a.act.run) { a.act.run.stop(); if (a.act.idle) a.act.idle.setEffectiveWeight(1); } } // 검토 A③: 공유 주민 모델에 광장 걷기 동작이 남아 던전 입구·끝 장면에 섞이지 않게
    if (TG.AS) TG.AS.hidden = false;
    if (PZ.zoom || PZ.state !== 'idle') { PZ.zoom = null; PZ.state = 'idle'; document.body.classList.remove('pzZoom', 'pzRes'); $('pzPanel').classList.add('hide'); }
    menu(false);
  }
  const popK = (a) => { if (a.pop >= 1) return 1; const k = a.pop; return k * (1 + Math.sin(k * Math.PI) * 0.25); };
  function pickWalk(a) {
    for (let i = 0; i < 8; i++) {
      const r = Math.sqrt(Math.random()) * WANDER, an = Math.random() * Math.PI * 2, x = a.home[0] + Math.cos(an) * r, z = a.home[1] + Math.sin(an) * r;
      if (Math.hypot(x - a.x, z - a.z) < 0.5) continue;
      if (!spotOk(x, z, a.H) || crowd(a, x, z)) continue; // 11-30 대표: 언제나 화면 안 「고를 수 있는 구역」 · 다른 캐릭터와 간격 유지
      a.st = 'walk'; a.tx = x; a.tz = z; a.stT = 0; return;
    }
    a.wait = 1.5;
  }
  function actorTarget(a) { return [a.tx, a.tz]; } // 펫 자리: kind === 'pet' 이면 follow 캐릭터 옆 자리를 돌려주면 됨
  function move(a, dt) {
    a.t += dt;
    if (a.pop < 1 && a.st !== 'frozen') { a.pop = Math.min(1, a.pop + dt / 0.45); if (a.popFx && a.pop > 0.05) { a.popFx = false; if (TG.FX) TG.FX.popBurst(a.x, 1.2, a.z, 0.8); if (TG.A) TG.A.play('sfx_pick', { rate: 1.2 + Math.random() * 0.3, gain: 0.35 }); } }
    if (a.st === 'walk' && a.pop >= 0.6) {
      const [tx, tz] = actorTarget(a), dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
      a.stT += dt;
      if (d < 0.12 || a.stT > 9) { a.homing = false; a.st = 'idle'; a.wait = 1.5 + Math.random() * 3.5; a.spd = 0; }
      else { const sp = Math.min(WALK_SPD, d * 2.5); a.x += (dx / d) * sp * dt; a.z += (dz / d) * sp * dt; a.spd = sp; a.tyaw = Math.atan2(dx, dz); const p = { x: a.x, z: a.z }; if (TG.AR && TG.AR.push) { TG.AR.push(p, 0.45); a.x = p.x; a.z = p.z; } }
    } else a.spd = TG.damp(a.spd, 0, 8, dt);
    if (a.st !== 'walk') { const camYaw = TG.R ? Math.atan2(TG.R.camera.position.x - a.x, TG.R.camera.position.z - a.z) : 0; a.tyaw = a.st === 'intro' && PZ.zoom && PZ.zoom.a === a ? zoomCam(a, PZ.zoom.from).yaw : camYaw; } // 서 있을 땐 카메라 쪽(소개 땐 더 빨리 돎)
    a.yaw += TG.angDiff(a.yaw, a.tyaw) * (1 - Math.exp(-(a.st === 'intro' ? 9 : 6) * dt));
  }
  function sep(a) { // 서로 겹치지 않게 살짝 밀기(그림만)
    for (const id in PZ.list) { const b = PZ.list[id]; if (b === a || b.pop < 0.5) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d > 1e-3 && d < GAP) { const k = (GAP - d) * 0.5; a.x += (dx / d) * k * 0.5; a.z += (dz / d) * k * 0.5; } }
  }
  function measure(a, cam) {
    const R = TG.R, w = R.w, h = R.h; _v.set(a.x, 0, a.z).project(cam); const fx = _v.x, fy = _v.y, fz = _v.z; _v.set(a.x, a.H, a.z).project(cam); const hy = _v.y;
    a.scrH = Math.abs(fy - hy) / 2 * h; a.scrX = (fx + 1) / 2 * w; a.scrY = (1 - fy) / 2 * h; a.scrTop = (1 - hy) / 2 * h;
    const m = 0.25; a.on = fz < 1 && fx > -1 - m && fx < 1 + m && hy < 1 + m && fy > -1 - m;
    a.far = a.scrH < 70;
  }
  // 동작: 걷기 = run 클립 느리게 · 서기 = idle(+ 가끔 손 흔들기, 주민은 대표 포즈) · 소개 = cheer/joy/victory 한 번 → idle
  function animate(a, dt) {
    if (a.st === 'frozen') return; // 확대 동안 나머지는 그 자리에 멈춤(동작 계산도 멈춤)
    let step = dt;
    if (a.far || PZ.lvl >= 3) { a.acc += dt; a.skip = (a.skip + 1) % 2; if (a.skip) return; step = a.acc; a.acc = 0; } else a.acc = 0;
    const f = TG.clamp(a.spd / 1.6, 0, 1), I = a.act;
    const introOn = a.st === 'intro' && a.introAct && a.introAct.isRunning();
    if (I.run) { I.run.setEffectiveWeight(introOn ? 0 : f); I.run.timeScale = 0.62; }
    if (I.idle) I.idle.setEffectiveWeight(introOn ? 0 : 1 - f);
    if (a.ovl) for (const o of a.ovl) o.b.quaternion.copy(o.q);
    a.mixer.update(step);
    if (!a.ovl) a.ovl = ['RightArm', 'RightForeArm', 'RightHand', 'Head'].concat(Object.keys(a.pose || {})).filter((n, i, l) => a.bones[n] && l.indexOf(n) === i).map((n) => ({ b: a.bones[n], q: new T.Quaternion() }));
    for (const o of a.ovl) o.q.copy(o.b.quaternion);
    if (a.bones.Head && a.headK !== 1) a.bones.Head.scale.setScalar(a.head0 * a.headK);
    if (a.pose) for (const k in a.pose) { const b = a.bones[k]; if (b) { const e = a.pose[k]; b.rotateX(e[0]); b.rotateY(e[1]); b.rotateZ(e[2]); } }
    if (a.v) RS_pose(a, step);
    else waveArm(a, step);
    if (a.face && a.face.material.map) a.face.material.map.offset.x = (a.st === 'intro' ? 1 : 0) / 7; // 모쉬 큐브 얼굴: 평소 웃음 · 소개 ^^
  }
  function RS_pose(a, dt) { // 주민 대표 포즈(포즈판): 서 있을 때만 — 걸을 땐 풀기
    const walk = a.st === 'walk' || (a.st === 'intro' && a.introAct && a.introAct.isRunning());
    if (walk) { if (a.v.pw > 0) TG.RES.applyPose(a.v, -dt, a.t); } else TG.RES.applyPose(a.v, dt, a.t);
  }
  // 손 흔들기(주인공, 오른손 = 소품 든 손): 위팔을 옆·위로, 아래팔을 좌우로 — 바닥 기준 방향으로 돌림(resident.js 포즈판과 같은 방식)
  const _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _q = new T.Quaternion(), _qr = new T.Quaternion(), _qp = new T.Quaternion(), _qb = new T.Quaternion(), _qt = new T.Quaternion();
  function aimBone(root, bone, child, dir, w) {
    root.getWorldQuaternion(_qr); _d.set(dir[0], dir[1], dir[2]).normalize().applyQuaternion(_qr);
    bone.getWorldPosition(_a); child.getWorldPosition(_b); _b.sub(_a); if (_b.lengthSq() < 1e-10) return; _b.normalize();
    _q.setFromUnitVectors(_b, _d); bone.getWorldQuaternion(_qb); _qt.multiplyQuaternions(_q, _qb);
    bone.parent.getWorldQuaternion(_qp); _qt.premultiply(_qp.invert()); bone.quaternion.slerp(_qt, w); bone.updateMatrixWorld(true);
  }
  function waveArm(a, dt) {
    const on = a.waveT > 0 && a.st === 'idle'; if (on) a.waveT -= dt;
    a.wave = TG.clamp(a.wave + (on ? dt : -dt) / 0.3, 0, 1);
    const B = a.bones; if (a.wave <= 0.001 || !B.RightArm || !B.RightForeArm || !B.RightHand) return;
    const w = a.wave * a.wave * (3 - 2 * a.wave), s = Math.sin(a.t * 9) * 0.45;
    a.root.updateMatrixWorld(true);
    aimBone(a.root, B.RightArm, B.RightForeArm, [-0.75, 0.55, 0.3], w);
    aimBone(a.root, B.RightForeArm, B.RightHand, [-0.15 + s, 1, 0.25], w);
  }
  // 느려지면 단계 낮춤: 1초 평균 24fps 미만이 3초 넘게 → ① 걷기 멈춤·외곽선 끔 ② 주민 숨김 ③ 동작 반만. 확대·받기 중엔 안 봄
  function lowCheck(dt) {
    if (!AUTO_LOW || PZ.zoom || PZ.lvl >= 3 || PZ.since < 3) return;
    const fps = TG.R.fps || 60;
    PZ.lowT = fps < 24 ? (PZ.lowT || 0) + dt : Math.max(0, (PZ.lowT || 0) - dt * 2);
    if (PZ.lowT > 3) { PZ.lvl++; PZ.lowT = 0; PZ.since = 0; }
  }
  PZ.HOMES = HOMES; PZ.overCam = overCam;
  PZ.home = function () { for (const id of PZ.order) { const a = PZ.list[id]; a.x = a.home[0]; a.z = a.home[1]; a.pop = 1; a.homing = false; a.popFx = false; a.st = 'idle'; a.wait = 99; a.spd = 0; } return PZ.order.length; }; // 시험·캡처용: 다 집 자리에 세움
  PZ.setLow = function (n) { PZ.lvl = TG.clamp(n | 0, 0, 3); return PZ.lvl; }; // 시험용

  // ── 누르기: 짧은 탭·클릭(단추·창 위 X). 캐릭터 화면 칸 안이면 그 캐릭터로 확대, 확대 중 빈 곳이면 뒤로 ──
  let dn = null;
  const UI_SEL = 'button, input, a, .panel, .screen.dim, #rotate, #loading, #pzMenu, #pzPanel, #pzMenuBtn, #pzIcons, #pzIconsL, #dunPick, #walPick, #colPick, #rankPick, #cardView, #gzBeta, #gzFsBtn, #gzFsHelp';
  function onDown(e) { dn = { x: e.clientX, y: e.clientY, t: performance.now(), ok: !(e.target && e.target.closest && e.target.closest(UI_SEL)) }; }
  function onUp(e) {
    const d = dn; dn = null; if (!d || !d.ok || !PZ.active() || performance.now() - d.t > 650 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return;
    if (document.body.classList.contains('pzMenuOn')) { menu(false); return; }
    if (PZ.zoom) { if (PZ.state === 'show' && PZ.zoom.a.intro > 0.35) back(); return; } // 확대 도중·막 끝난 0.35초엔 탭 무시(두 번 톡톡 눌러 바로 취소되지 않게)
    const a = hitTest(e.clientX, e.clientY); if (a) zoomTo(a);
  }
  // 누른 자리 → 캐릭터: ① 이름표를 누르면 그 캐릭터(가려진 뒤 캐릭터도 이름표로 고를 수 있게) ② 몸 칸 안이면 몸 가운데에 가장 가까운 캐릭터(가장자리만 겹친 앞 캐릭터보다 가운데를 누른 뒤 캐릭터)
  function hitTest(x, y) {
    const cam = TG.R.camera, cv = TG.R.renderer.domElement.getBoundingClientRect(); cam.updateMatrixWorld();
    let tagBest = null, tagD = 1e9, best = null, bs = 1e9;
    for (const id of PZ.order) {
      const a = PZ.list[id]; if (!a || !a.root.visible || a.pop < 0.8) continue;
      _v.set(a.x, 0, a.z).project(cam); const fx = cv.left + (_v.x + 1) / 2 * cv.width, fy = cv.top + (1 - _v.y) / 2 * cv.height, depth = _v.z;
      _v.set(a.x, a.H, a.z).project(cam); const hy = cv.top + (1 - _v.y) / 2 * cv.height;
      const hx = cv.left + (_v.x + 1) / 2 * cv.width; // 머리 x(화면 가장자리에선 원근으로 발과 몇 px 어긋남)
      _v.set(a.x, a.H + 0.42, a.z).project(cam); const tx = cv.left + (_v.x + 1) / 2 * cv.width, ty = cv.top + (1 - _v.y) / 2 * cv.height, ppu = (fy - hy) / a.H;
      const tw = Math.max(26, 0.75 * ppu), th = Math.max(22, 0.3 * ppu); // 이름표 누르는 칸 최소 52×44px
      if (a.deco.visible && Math.abs(x - tx) <= tw && Math.abs(y - ty) <= th && depth < tagD) { tagBest = a; tagD = depth; }
      const hh = fy - hy, hw = Math.max(26, hh * 0.24), cx = fx + (hx - fx) * TG.clamp((fy - y) / (hh || 1), 0, 1); // 누른 높이의 몸 가운데 x
      if (Math.abs(x - cx) <= hw && y >= hy - 4 && y <= fy + 10) { const sc = Math.abs(x - cx) / hw + Math.abs(y - (hy + fy) / 2) / (hh / 2 + 1) * 0.6 + depth * 0.01; if (sc < bs) { best = a; bs = sc; } }
    }
    return tagBest || best;
  }
  PZ.hit = hitTest;
  PZ.screen = function (id, tag) { const a = PZ.list[id]; if (!a) return null; const cam = TG.R.camera, cv = TG.R.renderer.domElement.getBoundingClientRect(); cam.updateMatrixWorld(); _v.set(a.x, tag ? a.H + 0.42 : a.H * 0.55, a.z).project(cam); return { x: Math.round(cv.left + (_v.x + 1) / 2 * cv.width), y: Math.round(cv.top + (1 - _v.y) / 2 * cv.height), vis: a.root.visible }; };

  // ── 확대 → 자기소개 → 시작/뒤로 ──
  function zoomTo(a) {
    if (PZ.zoom || G.heroWait) return false;
    PZ.zoom = { a, k: 0, from: PZ.cam(), dir: 1 }; PZ.state = 'in'; PZ.picks++; PZ.last = a.id;
    a.st = 'intro'; a.spd = 0; a.waveT = 0; a.intro = 0; a.typed = 0;
    shadow(a, true); outline(a, true);
    document.body.classList.add('pzZoom'); document.body.classList.toggle('pzRes', a.kind === 'res'); menu(false);
    if (TG.A) TG.A.ui(1.2);
    if (a.kind === 'hero') { const h = TG.HEROES[a.id]; if (h && h.model !== 'sefo' && TG.M.hero && !TG.M.has(h.model)) TG.M.hero(h.model).catch(() => { /* 시작 때 다시 */ }); } // 시작 누르기 전에 주인공 모델 미리 풀어 둠(받는 중 기다림 줄이기)
    PZ.assist = TG.assistId;
    panelFill(a);
    return true;
  }
  PZ.zoomTo = (id) => (PZ.list[id] ? zoomTo(PZ.list[id]) : false); // 시험용
  function zoomStep(dt) {
    const z = PZ.zoom, a = z.a;
    if (PZ.state === 'in') { z.k += dt / 0.8; if (z.k >= 1) { z.k = 1; PZ.state = 'show'; introStart(a); } }
    else if (PZ.state === 'show') { a.intro += dt; typeStep(a); }
    else if (PZ.state === 'out' || PZ.state === 'leave') {
      z.k -= dt / (PZ.state === 'leave' ? 0.5 : 0.45);
      if (z.k <= 0) {
        z.k = 0;
        if (PZ.state === 'leave' && G.heroWait && document.body.classList.contains('pzZoom')) { document.body.classList.remove('pzZoom', 'pzRes'); sselSay((TG.hero ? TG.hero.name : '') + ' 준비 중… 잠깐만!', 'think'); }
        if (PZ.state === 'leave') { if (!G.heroWait) { const g = PZ.goCb; PZ.goCb = null; endZoom(); if (g) g(); } } // 주인공 모델을 받는 중이면 다 받을 때까지(시작 단추 흐림 — 20초 넘으면 game.js 가 풂)
        else endZoom();
      }
    }
  }
  function introStart(a) {
    $('pzPanel').classList.remove('hide');
    const I = a.act, act = a.kind === 'hero' ? (I.cheer || I.joy) : (I.joy || I.cheer || I.victory); // 주민 victory 는 몸을 크게 돌려 등을 보임 → joy(광장 주민 고르기와 같은 동작)
    if (act) { act.reset(); act.setLoop(T.LoopOnce, 1); act.clampWhenFinished = false; act.setEffectiveWeight(1); act.play(); a.introAct = act; }
    const s = SFX[a.id]; if (TG.A) { if (s) TG.A.play(s[0], { rate: s[1], gain: 0.55 }); else TG.A.play('sfx_pick', { rate: 1.1, gain: 0.5 }); }
    if (TG.FX) { const c = new T.Color(a.col); for (let i = 0; i < 14; i++) TG.FX.emit(i % 2 ? TG.FX.CELL.note : TG.FX.CELL.sparkle, a.x + (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * a.H, a.z + (Math.random() - 0.5) * 1.2, { vy: 1 + Math.random() * 1.6, life: 0.9, size: 0.45, size1: 0.15, color: [c.r * 2.4, c.g * 2.4, c.b * 2.4], rot: 0, pop: true }); }
  }
  function typeStep(a) { // 말풍선 글이 한 글자씩(약 1.5초)
    const s = INTRO[a.id] || '', n = Math.min(s.length, Math.ceil(s.length * Math.min(1, a.intro / 1.5)));
    if (n !== a.typed) { a.typed = n; const el = $('pzPanel').querySelector('.pzBub span'); if (el) el.textContent = s.slice(0, n); }
  }
  function back() { if (!PZ.zoom || PZ.state === 'leave' || PZ.state === 'out') return; PZ.state = 'out'; $('pzPanel').classList.add('hide'); }
  function endZoom() {
    const a = PZ.zoom && PZ.zoom.a; PZ.zoom = null; PZ.state = 'idle';
    document.body.classList.remove('pzZoom', 'pzRes');
    if (a) { shadow(a, false); a.st = 'idle'; a.wait = 1 + Math.random() * 2; if (a.introAct) { a.introAct.stop(); a.introAct = null; } }
  }
  PZ.back = back;
  // 「이 캐릭터로 시작」: 주인공 바꿈(☰ 주인공 단추와 같은 함수 setHeroNow) → 카메라 제자리(0.5초) → 지금처럼 맨홀 시작 연출
  function go() {
    const z = PZ.zoom; if (!z || z.a.kind !== 'hero' || PZ.state === 'leave' || PZ.state === 'out') return;
    if (window.GZView) GZView.request('start');
    G.setHeroNow(z.a.id, PZ.assist || TG.assistId);
    PZ.state = 'leave'; $('pzPanel').classList.add('hide');
    PZ.goCb = () => { if (G.phase === 'title') G.startIntro(); };
  }
  PZ.go = go;
  // 주민 「○○ 던전 가기」: 그 던전을 다음 던전으로(광장 주민 고르기 RS.plazaPick·던전 창 버튼과 같은 길) → 둘러보기로. 연습 전이면 쎌 「연습 먼저」
  function resDungeon(a) {
    const DN = TG.DN, d = TG.DUNGEONS[a.cast.dun]; if (!DN || !d) return;
    if (!(G.tutDone && G.tutDone())) { sselSay('먼저 「방송 파이프 굴」에서 연습하고 와! 그다음에 ' + d.ownerName + ' 던전 가자~', 'wink'); back(); return; }
    const ok = DN.select(a.cast.dun, DN.sel.dun === a.cast.dun ? DN.sel.lv : Math.min(DN.cleared(a.cast.dun) + 1, DN.maxPick(a.cast.dun)));
    if (ok) { if (TG.H.dunClose) TG.H.dunClose(); sselSay('다음은 「' + d.name + '」! 누구랑 갈래? 친구를 골라 봐~', 'cheer'); }
    back();
  }
  function sselSay(s, face) { const box = $('sselTitle'), t = $('sselTitleTxt'); if (t) t.textContent = s; if (box && TG.H.sselFace) TG.H.sselFace(box, face || 'smile', true); if (TG.H.sselTitleHold) TG.H.sselTitleHold(3600); } // 12-01: 쎌이 한 말은 3.6초 그대로(안내 줄 순환에 바로 덮이지 않게 — test_plaza2 14)
  // 확대 칸 채우기: 이름 · 소개 말풍선 · 기술 칩 2개(heroes.js 값 그대로) · 시작 · 함께 · 던전 · 뒤로 / 주민: 곧 만나요 · ○○ 던전 가기 · 뒤로
  function panelFill(a) {
    const P = $('pzPanel'); P.style.setProperty('--pc', a.col);
    P.querySelector('.pzName').textContent = a.name;
    P.querySelector('.pzBub span').textContent = '';
    const chips = P.querySelector('.pzChips'); chips.innerHTML = '';
    if (a.kind === 'hero') { const h = TG.HEROES[a.id]; [['소리', h.shotName], ['큰 소리', h.bigSay]].forEach(([k, v]) => { const c = document.createElement('span'); c.className = 'pzChip'; c.innerHTML = '<small></small><b></b>'; c.querySelector('small').textContent = k; c.querySelector('b').textContent = v || ''; chips.appendChild(c); }); }
    P.querySelector('.pzSoon').classList.toggle('hide', a.kind !== 'res');
    $('pzGo').classList.toggle('hide', a.kind !== 'hero');
    const as = P.querySelector('.pzAssist'); as.innerHTML = ''; as.classList.toggle('hide', a.kind !== 'hero');
    if (a.kind === 'hero' && PZ.assist === a.id) PZ.assist = a.id === 'berri' ? 'sseni' : a.id === 'sseni' ? 'berri' : 'none'; // heroes.js pickHero 와 같은 규칙(같은 사람 둘 X)
    if (a.kind === 'hero') {
      const l = document.createElement('span'); l.className = 'atkL'; l.textContent = '함께'; as.appendChild(l);
      Object.keys(TG.ASSISTS).forEach((k) => {
        if (k === a.id) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'atkB ' + k + ((PZ.assist || 'none') === k ? ' on' : ''); b.textContent = TG.ASSISTS[k].name; b.dataset.pzAssist = k;
        b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); PZ.assist = k; as.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.pzAssist === k)); });
        as.appendChild(b);
      });
    }
    panelDun();
  }
  function panelDun() {
    const z = PZ.zoom; if (!z) return; const a = z.a, b = $('pzDun'), DN = TG.DN;
    if (a.kind === 'res') { const d = TG.DUNGEONS[a.cast.dun] || {}; b.textContent = (d.name || '') + ' 던전 가기 ▸'; b.style.setProperty('--dc', d.color || '#e5352b'); b.classList.remove('hide'); return; }
    const d = DN.get(DN.sel.dun); b.textContent = '던전: ' + (DN.hasLevels(d.id) ? d.name + ' · ' + DN.levelName(DN.sel.lv, d.id) : d.name) + ' ▸'; b.style.setProperty('--dc', d.color || '#e5352b'); b.classList.remove('hide');
  }

  // ── 쎌 안내(hud.js sselTitleStart 가 광장 새 설계일 때 이 줄들을 씀) — 짧게 1~2줄 ──
  PZ.sselLines = function (o) {
    const h = TG.hero || TG.HEROES.sefo;
    return [
      o.back ? ['cheer', '어서 와! 여기는 톱니골 광장이야!'] : ['front', '누구랑 갈래? 친구를 눌러 봐!'],
      ['front', '안녕! 난 쎌이야. 내가 안내할게!'], // 녹음 있는 줄(쎌 목소리)
      ['ok', '다음 던전은 「' + o.next + '」! ☰에서 바꿀 수 있어~'],
      ['wink', '「시작」 누르면 ' + h.name + '랑 바로 출발!'],
      IC.on ? (o.tut ? ['ok', IC.pet ? '카드·지갑은 오른쪽, 펫은 왼쪽 그림을 톡!' : '카드·지갑은 오른쪽 그림을 톡! 눌러 봐~'] : ['ok', '「소리 방울」 그림을 톡 하면 자동·수동이 바뀌어!']) : ['ok', '카드·지갑·던전은 오른쪽 위 ☰ 안에 있어!'],
      ['cheer', '준비됐지? 「시작」 눌러 봐!'], // 녹음 있는 줄
    ];
  };
  // ── 시험·확인용 ──
  PZ.info = function () {
    const o = {}; for (const id of PZ.order) { const a = PZ.list[id]; o[id] = { kind: a.kind, vis: a.root.visible, x: +a.x.toFixed(2), z: +a.z.toFixed(2), st: a.st, shadow: a.shOn, outline: a.olOn, scrH: Math.round(a.scrH || 0), tag: a.deco.visible, on: a.on !== false }; }
    return { on: PZ.on, active: PZ.active(), ok: PZ.ok, why: PZ.why, ids: PZ.order.slice(), failed: Object.keys(PZ.failed), done: !!PZ.done, state: PZ.state, zoom: PZ.zoom ? PZ.zoom.a.id : null, k: PZ.zoom ? +PZ.zoom.k.toFixed(2) : 0, lvl: PZ.lvl, walking: PZ.order.filter((id) => PZ.list[id].st === 'walk').length, picks: PZ.picks, list: o, plVis: !!(TG.PL && TG.PL.root && TG.PL.root.visible), asHidden: !!(TG.AS && TG.AS.hidden), ver: window.GZ_VER || null };
  };
})();
