/* 에코 제로 — 펫(쎌·꼬마 쎌) 효능 (2026-11-30 게임팀 · 대표 「회의록_v2 9절 추천대로」 · 기획 _AI/작업/게임_톱니골던전/펫구독_20261130/회의록_v2.md)
   · 한 번에 1마리(보조 쎄니·베리 칸과 따로). 같이 싸우지 않음 · 판 안 톱니 줍기 없음 · 부활·확률·하루 카드 수 안 건드림.
   · 두 펫 공통: 깬 판 「판 톱니」 +25%(하루 8판 안 · 상자·덤·오늘의 첫 던전엔 안 붙음 · 소수 몫은 지갑 pf 칸에 모았다가 1개가 차면 줌 — js/wallet.js W.payout)
   · 쎌 「쓸어 담는 안내 비서」: 음표 자석 둘레 4.2 → 5.5(+30%)·끌려오는 힘 1.5배(fogs.js) · 보스 공격·큰 안개 돌진 1초 전 바닥 빨간 원 + 「왼쪽 조심!」(그림만)
     · 남은 음표 5개 이하면 작은 화살표(1~6단계만, 그림만) · 큰 소리 1초 뒤 「같이!」 + 음표 6개(레벨 음표만 — 게이지 X, 큰 소리 위력 그대로) · 보스 톱니 줍기 자석 5.5/4.2(loot.js L.magR)
   · 꼬마 쎌 「신나는 응원단 동생」: 콤보 10마다 박수 + 게이지 +3 · 게이지 80%부터 「거의 다 찼어!」(그림만) · 하트 1칸이 되면 「힘내!」 + 2초 이동 +10%(회복·보호막 없음) · 쓰러져도 톱니 최대 60% → 70%
   · 모드: 일반 던전 = 켬 · 7~10단계 = 화살표만 끔 · 끝까지 모드(순위)·서버 판 = 효능 0(가진 펫이면 따라다니기·말만, 체험 판 수 안 씀) · 기록 재생 = 기록의 pet 칸(규칙 효능만, 알림·화살표 끔) · 봇 = 없음
   · 규칙에 들어가는 효능(자석·끌림·게이지·이동·음표 6개)은 기록 rec.pet 칸으로 재생이 같음(REC_V 10). 알림·화살표·말·그림은 Math.random/TG.fr 만(규칙·해시 무관).
   · 가지기: 결제·가격·스토어 없음(이번엔 안 만듦). 무료 체험 3판(하루 1판까지, 두 펫 같이 셈 — 판 시작 순간 바로 저장 → 새로고침해도 다시 안 생김) + 시험용 켜기 스위치 ?petown=ssel|kkoma|all(그 탭에서만, 저장 X).
   · 아이 화면 규칙(회의 v1 안전 권고): 구매 버튼·가격·「사자」 말·남은 시간 막대 없음. 펫은 판매원이 아님 — 사라고 권하는 말 없음. 쎌 말은 게임 안 반말, 꼬마 쎌도 게임 안이라 반말(말투_꼬마쎌.md 2번).
     꼬마 쎌은 녹음 목소리가 없어 글만(기존 코드와 같음 — 쎌 목소리 엔진 TG.SV 에 안 넣음). 쎌 새 줄도 녹음 없음(SV 는 녹음 있는 줄만 소리).
   · 그림 = 기존 2D 표정(쎌 assets/img/assistant/ssel · 꼬마 쎌 assets/img/assistant/kkoma — 붐붐 세포런 것 그대로 복사) 판(빌보드) + 코드 도형(화살표·빨간 원). 크레딧 0.
   · 11-30 밤 펫 3D(펫3D_20261130): 판 안 따라다니기는 3D 모델(assets/models/pet_ssel·pet_kkoma.glb → js/pack_hero_pet_*.js, 고른 펫 것만 받음)·툰+외곽선(resident.js 방식).
     받는 중·실패·?pet3d=0 이면 지금 2D 판 그대로. 키(월드) 쎌 1.4·꼬마 쎌 1.2(12-01 그런트 검수 「콩알만 함」 → 1.0·0.85 에서 올림), 몸 가운데 높이 약 2.5(주인공 머리 높이쯤), 주인공에서 옆으로 2.2. 몸짓 = 둥실·기울기·바라보기·통통·폴짝 빙글·위험 쪽 돌아보기(그림만 — 규칙·기록 무관).
     말풍선·화살표·빨간 원·표정(펫 화면 카드)은 2D 쪽 그대로. */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const PET = (TG.PET = {});
  PET.KEY = 'ez_w1_pet';            // 베타 판 번호 w1 — 정식 오픈 W.wipe() 때 같이 지워짐
  PET.IDS = ['ssel', 'kkoma'];
  // 숫자(회의 v2 1절 표 — 계산 스크립트 펫구독_20261130/계산/pet_effects.py 와 같아야 함)
  PET.NUM = {
    end: 0.25,                 // 판 끝 톱니 +25%(하루 8판 안)
    magR: 5.5, magR0: 4.2,     // 쎌 음표 자석 둘레(기본 4.2 → 5.5, +30%) — 카드 「줍기 자석」·장착 🎵 와 곱함
    pull: 1.5,                 // 쎌 끌려오는 힘 1.5배
    comboEvery: 10, comboGauge: 3, // 꼬마 쎌 콤보 10마다 게이지 +3(주인공 충전 배율 그대로 곱해짐)
    near: 80,                  // 꼬마 쎌 「거의 다 찼어!」 게이지 80%부터
    hpMove: 0.10, hpMoveT: 2,  // 꼬마 쎌 하트 1칸 → 2초 이동 +10%
    fall: 0.70,                // 꼬마 쎌 쓰러져도 톱니 최대 70%(기본 60%)
    warn: 1.0,                 // 쎌 위험 알림 = 1초 전
    arrowFew: 5, arrowMaxLv: 6, // 남은 음표 5개 이하 · 1~6단계만
    joinNotes: 6, joinTicks: 60, // 큰 소리 1초(60걸음) 뒤 음표 6개
    trialN: 3, trialPerDay: 1, // 무료 체험 3판 · 하루 1판까지
    dupGear: 2,                // 꼬마 쎌: 그 아티스트 80칸 다 채운 뒤 같은 카드 1장 → 1등급 톱니 2개(js/collect.js K.DUP_GEAR 와 같아야 함)
  };
  PET.INFO = {
    ssel: { name: '쎌', role: '쓸어 담는 안내 비서', dir: 'assets/img/assistant/ssel/', col: '#5ff2c8', colHex: 0x5ff2c8, scale: 1.55, model: 'pet_ssel', h3d: 1.4,
      perks: ['음표 자석 +30%', '위험 1초 전 알려 줌', '남은 음표 화살표', '큰 소리 「같이!」 음표 6개'],
      hi: '같이 가자! 음표는 내가 쓸어 올게~' },
    kkoma: { name: '꼬마 쎌', role: '신나는 응원단 동생', dir: 'assets/img/assistant/kkoma/', col: '#ff8fc4', colHex: 0xff8fc4, scale: 1.35, model: 'pet_kkoma', h3d: 1.2,
      perks: ['콤보 10마다 게이지 +3', '「거의 다 찼어!」 알려 줌', '하트 1칸 「힘내!」 2초 빨리', '쓰러져도 톱니 70%', '80칸 다 모은 뒤 같은 카드 → 톱니 2개'],
      hi: '꼬마 쎌도 간다! 신나게 응원할게~' },
  };
  PET.FACES = ['front', 'basic', 'smile', 'wink', 'think', 'surprise', 'bow', 'cheer', 'ok'];
  const qs = new URLSearchParams(location.search);
  { const o = qs.get('petown'); PET._own = o === 'all' ? { ssel: 1, kkoma: 1 } : PET.IDS.indexOf(o) >= 0 ? { [o]: 1 } : {}; } // 시험용 켜기 스위치(이 탭만)
  PET.force = null; // 시험: 봇·체험과 무관하게 이 펫으로(__tg.petForce)

  // ── 저장 ──
  const blank = () => ({ v: 1, pick: null, trial: { left: PET.NUM.trialN, day: '', used: 0 }, runs: { ssel: 0, kkoma: 0 }, endSaid: 0, updated: 0 });
  PET.data = blank();
  PET.load = function () {
    let d = null; try { d = JSON.parse(localStorage.getItem(PET.KEY) || 'null'); } catch (e) { d = null; }
    const b = blank();
    if (d && typeof d === 'object' && d.v === 1) {
      b.pick = PET.IDS.indexOf(d.pick) >= 0 ? d.pick : null;
      if (d.trial && typeof d.trial === 'object') { b.trial.left = Math.max(0, Math.min(PET.NUM.trialN, d.trial.left | 0)); b.trial.day = typeof d.trial.day === 'string' ? d.trial.day : ''; b.trial.used = Math.max(0, d.trial.used | 0); if (d.trial.left == null) b.trial.left = PET.NUM.trialN; }
      if (d.runs) for (const id of PET.IDS) b.runs[id] = Math.max(0, d.runs[id] | 0);
      b.endSaid = d.endSaid | 0;
    }
    PET.data = b; return b;
  };
  PET.save = function () { PET.data.updated = Date.now(); try { localStorage.setItem(PET.KEY, JSON.stringify(PET.data)); } catch (e) { /* 무시 */ } };
  PET.reset = function () { try { localStorage.removeItem(PET.KEY); } catch (e) { /* 무시 */ } PET.data = blank(); return PET.snap(); };
  const today = () => (TG.W ? TG.W.today() : new Date().toISOString().slice(0, 10));
  PET.owns = function (id) { return !!(PET._own && PET._own[id]); };
  // 이 펫이 오늘 같이 갈 수 있나 → { ok, why: 'own' | 'trial' | 'today'(오늘 체험 다 씀) | 'over'(체험 끝) }
  PET.can = function (id) {
    if (PET.IDS.indexOf(id) < 0) return { ok: false, why: 'id' };
    if (PET.owns(id)) return { ok: true, why: 'own' };
    const t = PET.data.trial;
    if (t.left <= 0) return { ok: false, why: 'over', left: 0 };
    if (t.day === today() && PET.NUM.trialPerDay <= 1) return { ok: false, why: 'today', left: t.left };
    return { ok: true, why: 'trial', left: t.left };
  };
  PET.pick = function (id) { PET.data.pick = PET.IDS.indexOf(id) >= 0 ? id : null; PET.save(); return PET.data.pick; };

  // ── 판 시작(game.js startPlay) → G.pet. o = { G, replay, bot, rank, net, lv } ──
  //  G.pet = { id, fx(규칙 효능), alert(위험 알림), arrow(음표 화살표), trial, rp(재생) } 또는 null
  PET.begin = function (o) {
    const G = o.G; G.pet = null; G.petMoveT = 0; G.petMsg = null; vis.reset();
    if (o.replay) { const id = o.replay.pet; if (PET.IDS.indexOf(id) >= 0) G.pet = { id, fx: true, alert: false, arrow: false, trial: false, rp: true }; return G.pet; }
    const forced = PET.force && PET.IDS.indexOf(PET.force) >= 0 ? PET.force : null;
    if (o.bot && !forced) return null;
    const id = forced || PET.data.pick; if (!id) return null;
    const own = !!forced || PET.owns(id);
    if (o.rank || o.net) { if (own) G.pet = { id, fx: false, alert: false, arrow: false, trial: false, show: true }; return G.pet; } // 순위 판·서버 판: 효능 0(연출만) · 체험은 안 씀
    let trial = false;
    if (!own) {
      const c = PET.can(id);
      if (!c.ok) { // 오늘 체험 다 씀 / 체험 끝 → 혼자 감(쎌 안내 한 줄 — 사라는 말 없음)
        if (c.why === 'over' && !(PET.data.endSaid | 0)) { G.petMsg = ['smile', '펫 체험 ' + PET.NUM.trialN + '판 끝! 같이 놀아서 즐거웠어~']; PET.data.endSaid = 1; PET.data.pick = null; PET.save(); }
        else if (c.why === 'today') G.petMsg = ['wink', '오늘 펫 체험은 끝! 내일 또 같이 가자~'];
        return null;
      }
      const t = PET.data.trial; t.left = Math.max(0, t.left - 1); t.day = today(); t.used = (t.used | 0) + 1; trial = true; // 판 시작 순간 바로 저장(새로고침해도 다시 안 생김)
    }
    PET.data.runs[id] = (PET.data.runs[id] | 0) + 1; PET.save();
    G.pet = { id, fx: true, alert: true, arrow: (o.lv | 0) <= PET.NUM.arrowMaxLv, trial, trialLeft: trial ? PET.data.trial.left : null };
    return G.pet;
  };
  const GG = () => TG.G;
  PET.fx = function (id) { const p = GG().pet; return !!(p && p.fx && (!id || p.id === id)); };
  PET.cur = function () { const p = GG().pet; return p ? p.id : null; };
  // 규칙 쪽 값(fogs.js·player.js·loot.js·wallet.js 가 부름) — 효능이 꺼진 판은 전부 1(또는 null)
  PET.magK = function () { return PET.fx('ssel') ? PET.NUM.magR / PET.NUM.magR0 : 1; };
  PET.pullK = function () { return PET.fx('ssel') ? PET.NUM.pull : 1; };
  PET.magnet = function () { return PET.magK(); }; // 보스 톱니 줍기 자석(loot.js L.magR — 능력별 제작기록 7-5 자리)
  PET.spdMul = function () { return PET.fx('kkoma') && (GG().petMoveT || 0) > 0 ? 1 + PET.NUM.hpMove : 1; };
  PET.endTag = function () { return PET.fx() ? PET.cur() : null; };       // W.payout({ pet }) — +25%
  PET.fallTag = function () { return PET.fx('kkoma') ? 'kkoma' : null; }; // W.payoutFall({ pet }) — 70%
  PET.dupTag = function () { return PET.fx('kkoma'); };                    // K.award({ dupGear }) — 80칸 다 채운 뒤 같은 카드 → 1등급 톱니 2개(끝까지 모드·서버 판은 fx 0 · 카드 지급도 없음)
  // 규칙 걸음 안에서 부름(game.js) — 게이지·시계는 규칙, 말·그림은 그림만
  PET.onCombo = function (combo, addGauge) {
    if (!PET.fx('kkoma') || !(combo > 0) || combo % PET.NUM.comboEvery !== 0) return 0;
    addGauge(PET.NUM.comboGauge); vis.clap(); return PET.NUM.comboGauge;
  };
  PET.onHp1 = function () { if (!PET.fx('kkoma')) return false; GG().petMoveT = PET.NUM.hpMoveT; vis.cheerUp(); return true; };
  PET.simStep = function (dt) { const G = GG(); if (G.petMoveT > 0) G.petMoveT = Math.max(0, G.petMoveT - dt); };
  PET.onBig = function (after, isPlay) { // 쎌 「같이!」: 큰 소리 1초 뒤 음표 6개(레벨 음표만 — noGauge)
    if (!PET.fx('ssel')) return false;
    after(PET.NUM.joinTicks, () => { if (!isPlay()) return; const p = TG.PL; TG.F.dropNotes(p.x, p.z, PET.NUM.joinNotes, 1.3, true); GG().petJoins = (GG().petJoins | 0) + 1; vis.join(); });
    return true;
  };

  // ── 그림(판 안): 따라다니는 판 · 말풍선 · 화살표 · 위험 알림 · 응원 ──
  const texCache = {};
  function tex(id, face) {
    const k = id + ':' + face; if (texCache[k]) return texCache[k];
    const t = new T.TextureLoader().load(PET.INFO[id].dir + face + '.webp'); t.colorSpace = T.SRGBColorSpace; return (texCache[k] = t);
  }
  // ── 3D 모델(11-30 밤 펫3D) — 고른 펫 것만 받음(M.ensure → js/pack_hero_pet_*.js). 받는 중·실패면 2D 판 ──
  const SPIN = 0.6; // 폴짝 빙글 시간(초)
  const D3 = PET.d3 = { on: qs.get('pet3d') !== '0', g: {} }; // g[id] = { st: 'load'|'ok'|'fail', root, model, err }
  PET.load3d = function (id) {
    const inf = PET.INFO[id]; if (!inf || !D3.on || !TG.M || !TG.M.ensure) return Promise.resolve(null);
    const cur = D3.g[id]; if (cur) return cur.p;
    const e = (D3.g[id] = { st: 'load', root: null, model: null, err: null });
    e.p = TG.M.ensure(inf.model).then(() => TG.M.parse(inf.model)).then((gltf) => {
      if (!TG.R || !TG.R.scene) throw new Error('장면 없음');
      const root = new T.Group(), model = gltf.scene; root.visible = false; root.add(model); TG.R.scene.add(root);
      model.scale.setScalar(inf.h3d); // GLB 는 키 1.0·원점 몸 가운데(펫3D_20261130/도구/build_pet.py)
      const meshes = []; model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) meshes.push(o); });
      meshes.forEach((o) => { const map = o.material.map || null; if (map) { map.anisotropy = TG.R.maxAniso || 4; map.colorSpace = T.SRGBColorSpace; } o.material = TG.R.toon({ map, gain: 1.12, gamma: 0.95, sat: 1.1, rim: 0.5, spec: 0.12 }); o.castShadow = false; o.frustumCulled = false; TG.R.addOutline(o, 1.15).renderOrder = 1; });
      e.root = root; e.model = model; e.st = 'ok'; return e;
    }).catch((err) => { e.st = 'fail'; e.err = String(err && err.message || err); console.warn('펫 3D 못 받음 — 2D 판으로', e.err); return null; });
    return e.p;
  };
  PET.ready3d = function (id) { const e = D3.g[id]; return !!(e && e.st === 'ok'); };
  const vis = PET.vis = {
    spr: null, arrow: null, bub: null, id: null, face: null, x: 0, y: 2.6, z: 0, inited: false, faceT: 0, hop: 0, bubT: 0, sayT: -9, warned: new Map(), bossWarn: -1, near: false, arrowOn: false, said: 0, arrowN: 0, warnN: 0, nearN: 0, clapN: 0, cheerN: 0, joinN: 0, lastSay: null, lastWarn: null,
    reset() { this.spin = 0; this.look = null; this.yaw = null; this.px0 = null; this.warned.clear(); this.bossWarn = -1; this.near = false; this.arrowOn = false; this.said = 0; this.arrowN = this.warnN = this.nearN = this.clapN = this.cheerN = this.joinN = 0; this.lastSay = null; this.lastWarn = null; this.placed = false; this.hide(); },
    init() {
      if (this.inited || !TG.R || !TG.R.scene) return this.inited;
      const m = new T.SpriteMaterial({ map: tex('ssel', 'smile'), transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
      this.spr = new T.Sprite(m); this.spr.renderOrder = 30; this.spr.visible = false; this.spr.center.set(0.5, 0.15); TG.R.scene.add(this.spr);
      const sh = new T.Shape(); sh.moveTo(0, 0.55); sh.lineTo(0.38, -0.25); sh.lineTo(0, -0.08); sh.lineTo(-0.38, -0.25); sh.closePath(); // 작은 화살촉(코드 도형)
      const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
      this.arrow = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
      this.arrow.renderOrder = 29; this.arrow.visible = false; this.arrow.frustumCulled = false; TG.R.scene.add(this.arrow);
      this.bub = document.createElement('div'); this.bub.id = 'petBub'; this.bub.className = 'hide';
      document.body.appendChild(this.bub);
      this.inited = true; return true;
    },
    hide() { for (const k in D3.g) if (D3.g[k].root) D3.g[k].root.visible = false; if (this.spr) this.spr.visible = false; if (this.arrow) this.arrow.visible = false; if (this.bub) this.bub.classList.add('hide'); },
    setFace(face, sec) { const id = this.id; if (!id || !this.spr) return; if (PET.FACES.indexOf(face) < 0) face = 'smile'; if (this.face !== face) { this.face = face; this.spr.material.map = tex(id, face); this.spr.material.needsUpdate = true; } this.faceT = sec || 0; },
    say(text, face, sec, prio) { // 펫 머리 위 말풍선(글만 — 녹음 없음)
      if (!this.bub || !this.id) return false;
      const now = performance.now() / 1000; if (!prio && now - this.sayT < 1.2) return false;
      this.sayT = now; this.lastSay = text; this.said++;
      this.bub.textContent = text; this.bub.className = 'pet_' + this.id; void this.bub.offsetWidth; this.bub.classList.add('in'); this.bubT = sec || 1.8;
      if (face) this.setFace(face, (sec || 1.8) + 0.2);
      return true;
    },
    clap() { if (!this.id) return; this.clapN++; this.hop = 0.5; this.spin = SPIN; this.setFace('cheer', 1.0); const p = TG.PL; TG.FX.text('짝짝!', this.x, this.y + 1.1, this.z, 'cheer'); for (let i = 0; i < 6; i++) TG.FX.emit(TG.FX.CELL.sparkle, this.x + TG.fra(-0.5, 0.5), this.y + TG.fra(0, 0.8), this.z + TG.fra(-0.5, 0.5), { vy: TG.fra(1, 2.5), life: 0.4, size: 0.4, size1: 0, color: [2.4, 1.3, 1.8] }); void p; },
    cheerUp() { if (!this.id) return; this.cheerN++; this.hop = 0.6; this.spin = SPIN; this.say('힘내! 2초 동안 슝슝~', 'cheer', 2.0, true); const p = TG.PL; TG.FX.ring(p.x, p.z, { r0: 0.4, r1: 2.4, dur: 0.45, color: 0xff8fc4, width: 0.22, alpha: 0.9 }); },
    join() { if (!this.id) return; this.joinN++; this.hop = 0.5; this.spin = SPIN; this.say('같이!', 'cheer', 1.4, true); const p = TG.PL; for (let i = 0; i < 10; i++) { const k = (i + 1) / 11; TG.FX.emit(TG.FX.CELL.note, this.x + (p.x - this.x) * k, this.y + 0.4 - k * 0.6, this.z + (p.z - this.z) * k, { vy: 1.2, life: 0.45, size: 0.5, size1: 0.2, color: [1.2, 2.4, 2.0], rot: 0 }); } },
    pos() { return { x: this.x, y: this.y, z: this.z }; },
  };
  const _v = new T.Vector3();
  function scr(x, y, z) { _v.set(x, y, z).project(TG.R.camera); return [(_v.x * 0.5 + 0.5) * TG.R.w, (-_v.y * 0.5 + 0.5) * TG.R.h, _v.z > 1]; }
  function dirWord(tx, tz) { // 주인공 → 위험 쪽을 화면 방향 낱말로
    const p = TG.PL, a = scr(p.x, 1, p.z), b = scr(tx, 1, tz); let dx = b[0] - a[0], dy = b[1] - a[1]; if (b[2]) { dx = -dx; dy = -dy; }
    return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? '왼쪽' : '오른쪽') : (dy < 0 ? '위쪽' : '아래쪽');
  }
  function warn(word, kind, tx, tz) {
    const p = TG.PL; vis.warnN++; if (tx != null) vis.look = { x: tx, z: tz, t: 0.9 }; vis.lastWarn = { word, kind, t: +(GG().time || 0).toFixed(2) };
    TG.FX.ring(p.x, p.z, { r0: 2.6, r1: 1.0, dur: 0.5, color: 0xff3b30, width: 0.26, alpha: 0.95 });
    TG.FX.ring(p.x, p.z, { r0: 2.6, r1: 1.0, dur: 0.5, color: 0xff3b30, width: 0.2, alpha: 0.8, delay: 0.5 });
    vis.say(word, 'surprise', 1.3, true);
  }
  const RAIN = { rain: 1, decoy: 1, rail_rain: 1, slam: 1, horn3: 1, drum4: 1 };
  function updateAlerts() {
    const G = GG(), F = TG.F;
    if (!(G.phase === 'floor' || G.phase === 'boss') || G.paused || G.cardOpen) return;
    const b = F.boss;
    if (G.phase === 'boss' && b && b.state === 'fight' && !b.cute && !b.friend && !b.pat && b.stun <= 0 && F.bossNext) { // 보스 다음 행동 1초 전
      const K = (b.spdK || 1) * (b.slowK || 1);
      if (b.patT <= PET.NUM.warn * K && b.patT > 0 && vis.bossWarn !== b.patN) { vis.bossWarn = b.patN; const ty = F.bossNext(); warn(RAIN[ty] ? '발밑 조심! 움직여!' : dirWord(b.x, b.z) + ' 조심!', 'boss:' + ty, b.x, b.z); }
    }
    for (const u of F.list) { // 큰 안개(뭉치) 돌진 1초 전
      if (u.kind !== 'clump' || u.state !== 'live') continue;
      const w = vis.warned.get(u.id);
      if (u.dash || u.dashT > PET.NUM.warn * 1.5) { if (w) vis.warned.delete(u.id); continue; }
      if (w || u.dashT > PET.NUM.warn) continue;
      const p = TG.PL; if (TG.dm.hypot(u.x - p.x, u.z - p.z) > 10.5) continue;
      vis.warned.set(u.id, 1); warn(dirWord(u.x, u.z) + ' 조심!', 'clump', u.x, u.z);
    }
  }
  function nearestFreeNote() {
    const F = TG.F, p = TG.PL; let n = 0, best = null, bd = 1e18;
    for (const q of F.notes) { if (q.mag) continue; n++; if (n > PET.NUM.arrowFew) return null; const d = TG.dm.ipow((q.x - p.x), 2) + TG.dm.ipow((q.z - p.z), 2); if (d < bd) { bd = d; best = q; } }
    return best ? { q: best, d: Math.sqrt(bd) } : null;
  }
  // 그리기(game.js draw 에서 매 프레임) — 규칙 상태는 읽기만
  PET.draw = function (vdt) {
    const G = GG(), pet = G.pet, ph = G.phase;
    const showPh = ph === 'floor' || ph === 'shelter' || ph === 'bossIntro' || ph === 'boss' || ph === 'loot' || ph === 'bossEnd' || ph === 'covered';
    if (!pet || !showPh) { if (vis.inited) vis.hide(); return; }
    if (!vis.init()) return;
    if (vis.id !== pet.id) { vis.id = pet.id; vis.face = null; vis.setFace('smile'); vis.placed = false; }
    const p = TG.PL, inf = PET.INFO[pet.id], px = p.rx != null ? p.rx : p.x, pz = p.rz != null ? p.rz : p.z;
    const on3 = PET.ready3d(pet.id), tx = px - (on3 ? 2.2 : 1.35), tz = pz + (on3 ? 0.15 : 0.45), k = Math.min(1, (vdt || 0) * 4.5); // 3D 는 몸이 있어 주인공 옆구리에 붙어 보임 → 조금 더 옆으로(12-01 폰 캡처 보고)
    if (!vis.placed) { vis.x = tx; vis.z = tz; vis.placed = true; } else { vis.x += (tx - vis.x) * k; vis.z += (tz - vis.z) * k; }
    const t = G.drawT || 0; vis.hop = Math.max(0, vis.hop - (vdt || 0));
    vis.y = 2.35 + TG.dm.sin(t * 2.6) * 0.16 + TG.dm.sin(Math.min(1, vis.hop / 0.5) * Math.PI) * 0.7 + (vis.near ? Math.abs(TG.dm.sin(t * 9)) * 0.25 : 0);
    if (D3.on && !D3.g[pet.id]) PET.load3d(pet.id);
    const g3 = PET.ready3d(pet.id) ? D3.g[pet.id] : null;
    for (const k in D3.g) if (D3.g[k].root && (!g3 || k !== pet.id)) D3.g[k].root.visible = false;
    let bubY = vis.y + inf.scale * 0.95;
    if (g3) { // 3D: 몸 가운데 = 판 바닥 자리 - 0.1(약 2.25) · 둥실(vis.y) · 기울기 · 바라보기 · 통통 · 폴짝 빙글
      vis.spr.visible = false;
      const dt = vdt || 0, y3 = vis.y + 0.15, r = g3.root, h = inf.h3d;
      const vx = vis.px0 ? (vis.x - vis.px0[0]) / Math.max(dt, 1e-3) : 0, vz = vis.px0 ? (vis.z - vis.px0[1]) / Math.max(dt, 1e-3) : 0; vis.px0 = [vis.x, vis.z];
      const sp = TG.dm.hypot(vx, vz), cam = TG.R.camera.position;
      let ty = sp > 0.6 ? TG.dm.atan2(vx, vz) : TG.dm.atan2(cam.x - vis.x, cam.z - vis.z) * 0.75 + TG.dm.atan2(px - vis.x, pz - vis.z) * 0.25; // 움직이면 가는 쪽, 쉬면 카메라 쪽(주인공 쪽 살짝)
      if (vis.look) { vis.look.t -= dt; ty = TG.dm.atan2(vis.look.x - vis.x, vis.look.z - vis.z); if (vis.look.t <= 0) vis.look = null; } // 위험 쪽 돌아보기
      if (vis.yaw == null) vis.yaw = ty;
      let dy = ty - vis.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; vis.yaw += dy * Math.min(1, dt * (vis.look ? 10 : 5));
      let spinA = 0; if (vis.spin > 0) { vis.spin = Math.max(0, vis.spin - dt); const q = 1 - vis.spin / SPIN; spinA = (1 - (1 - q) * (1 - q)) * Math.PI * 2; }
      r.position.set(vis.x, y3, vis.z); r.rotation.set(Math.min(0.18, sp * 0.03), vis.yaw + spinA, TG.dm.sin(t * 2.6 + 1) * 0.08 + (vis.look ? TG.dm.sin(t * 22) * 0.12 : 0), 'YXZ');
      const sq = TG.dm.sin(t * 5.2) * 0.05; r.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6); r.visible = true;
      bubY = y3 + h * 0.62;
    } else { vis.spr.position.set(vis.x, vis.y, vis.z); const s = inf.scale * (1 + TG.dm.sin(t * 5.2) * 0.03); vis.spr.scale.set(s, s, 1); vis.spr.visible = true; }
    vis.faceT -= vdt || 0; if (vis.faceT <= 0 && vis.face !== 'smile' && !vis.near) vis.setFace('smile');
    if (!pet.greet && ((ph === 'floor' && (G.time || 0) >= 3.5) || ph === 'boss')) { /* 1층 이름 띠(약 3초)가 사라진 뒤 인사 */ pet.greet = 1; vis.say(pet.fx ? inf.hi : (pet.id === 'kkoma' ? '꼬마 쎌은 구경하며 응원할게~' : '여긴 실력으로! 나는 옆에서 응원할게~'), 'wink', 2.6, true); }
    // 말풍선 자리
    if (ph === 'loot' || ph === 'bossEnd' || ph === 'covered') vis.bubT = 0; // 줍기·끝 포즈 땐 말풍선 X(「다 모으기」 단추·쎌 안내와 안 겹치게)
    if (vis.bubT <= 0) vis.bub.classList.add('hide');
    if (vis.bubT > 0) { vis.bubT -= vdt || 0; const [sx, sy] = scr(vis.x, bubY, vis.z); vis.bub.style.left = sx.toFixed(1) + 'px'; vis.bub.style.top = sy.toFixed(1) + 'px'; vis.bub.classList.remove('hide'); if (vis.bubT <= 0) vis.bub.classList.add('hide'); }
    const live = (ph === 'floor' || ph === 'boss') && !G.paused && !G.cardOpen && pet.fx && !pet.rp;
    // 쎌: 위험 알림 · 음표 화살표
    if (live && pet.id === 'ssel' && pet.alert) updateAlerts();
    let arrowOn = false;
    if (live && pet.id === 'ssel' && pet.arrow) {
      const nf = nearestFreeNote(), magR = (4.2 + (G.mod ? G.mod.magnet : 0)) * (G.eq && G.eq.note ? 1 + G.eq.note : 1) * PET.magK();
      if (nf && nf.d > magR) { arrowOn = true; const a = TG.dm.atan2(nf.q.x - px, nf.q.z - pz); vis.arrow.position.set(px + TG.dm.sin(a) * 2.4, 0.3, pz + TG.dm.cos(a) * 2.4); vis.arrow.rotation.set(0, a, 0); const sc = 1.7 + TG.dm.sin(t * 8) * 0.18; /* 주인공 몸에 안 가리게 2.4 떨어져 크게 */ vis.arrow.scale.set(sc, 1, sc); }
    }
    if (arrowOn && !vis.arrowOn) { vis.arrowN++; if (vis.arrowN === 1) vis.say('저기 음표 남았어!', 'think', 1.6, true); }
    vis.arrowOn = arrowOn; vis.arrow.visible = arrowOn;
    // 꼬마 쎌: 게이지 80% 「거의 다 찼어!」 — 큰 소리 쓰면(60 밑) 다시
    if (live && pet.id === 'kkoma') {
      const g = G.gauge || 0;
      if (g >= PET.NUM.near && g < 100 && !vis.near) { vis.near = true; vis.nearN++; vis.say('거의 다 찼어! 조금만 더!', 'surprise', 1.8, true); }
      else if ((g < 60 || g >= 100) && vis.near) { vis.near = false; }
    } else vis.near = false;
  };
  PET.state = function () {
    const G = GG(), p = G.pet;
    return { pet: p ? Object.assign({}, p) : null, moveT: +(G.petMoveT || 0).toFixed(3), spdMul: PET.spdMul(), magK: PET.magK(), pullK: PET.pullK(), joins: G.petJoins | 0,
      vis: { shown: !!(vis.spr && vis.spr.visible) || !!(G.pet && PET.ready3d(G.pet.id) && D3.g[G.pet.id].root.visible), mode: G.pet && PET.ready3d(G.pet.id) && D3.g[G.pet.id].root.visible ? '3d' : (vis.spr && vis.spr.visible ? '2d' : null), d3: Object.fromEntries(Object.entries(D3.g).map(([k, e]) => [k, e.st])), d3on: D3.on, face: vis.face, x: +vis.x.toFixed(2), y: +vis.y.toFixed(2), z: +vis.z.toFixed(2), bub: vis.bub && !vis.bub.classList.contains('hide') ? vis.bub.textContent : null, lastSay: vis.lastSay, said: vis.said,
        arrow: !!(vis.arrow && vis.arrow.visible), arrowN: vis.arrowN, warnN: vis.warnN, lastWarn: vis.lastWarn, nearN: vis.nearN, clapN: vis.clapN, cheerN: vis.cheerN, joinN: vis.joinN }, data: PET.snap() };
  };
  PET.snap = function () { const d = PET.data; return { pick: d.pick, trial: Object.assign({}, d.trial), runs: Object.assign({}, d.runs), own: Object.assign({}, PET._own), can: { ssel: PET.can('ssel'), kkoma: PET.can('kkoma') }, today: today() }; };

  // ── 펫 고르기 화면(광장 지갑 화면 「펫」 단추) — 아이 화면: 가격·구매 단추 없음, 효능 공개표 = 위 PET.NUM 과 같은 숫자 ──
  let el = null;
  const $ = (id) => document.getElementById(id);
  function stTx(id) {
    const c = PET.can(id);
    if (c.why === 'own') return ['함께해요', 'own'];
    if (c.why === 'trial') return ['체험 ' + c.left + '판 남음 · 하루 1판', 'trial'];
    if (c.why === 'today') return ['오늘 체험 끝 · 내일 또!', 'today'];
    return ['체험 끝', 'over'];
  }
  function build() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'petPick'; el.className = 'screen dim hide';
    el.innerHTML = '<div class="panel petPanel"><div class="ptitle ol">같이 갈 펫</div><div class="petRow">' +
      PET.IDS.map((id) => { const f = PET.INFO[id]; return '<div class="petCard" data-id="' + id + '" style="--pc:' + f.col + '"><img class="petImg" alt="" draggable="false" src="' + f.dir + 'smile.webp"><div class="petTx"><b class="ol">' + f.name + '</b><small>' + f.role + '</small><ul>' + f.perks.map((x) => '<li>' + x + '</li>').join('') + '</ul></div><span class="petSt"></span><button type="button" class="bub petGo"><span class="ol">같이 가기</span></button></div>'; }).join('') +
      '</div><div class="petBoth"><b>두 펫 다</b> 던전 깨면 톱니 +25% (하루 ' + (TG.W ? TG.W.DAY_FULL : 8) + '판까지) · 한 번에 1마리</div>' +
      '<div class="petNote">펫이 없어도 모든 던전·카드·유니크를 똑같이 얻을 수 있어요. 펫은 조금 더 빨리 모으게 도와줘요 · 끝까지 모드에선 따라다니기만 해요</div>' +
      '<div class="btns petBtns"><button id="petNone" class="bub" type="button"><span class="ol">혼자 가기</span></button><button id="petOk" class="bub yel" type="button"><span class="ol">좋아!</span></button></div></div>';
    const host = (TG.H && TG.H.walPick && TG.H.walPick.parentNode) || document.body; host.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) PET.close(); });
    el.querySelectorAll('.petCard').forEach((c) => c.querySelector('.petGo').addEventListener('click', (e) => { e.stopPropagation(); const id = c.dataset.id; if (!PET.can(id).ok) { if (TG.A) TG.A.ui(0.7); c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); return; } PET.pick(id); if (TG.A) { TG.A.unlock(); TG.A.ui(1.2); } PET.render(id); }));
    $('petNone').addEventListener('click', (e) => { e.stopPropagation(); PET.pick(null); if (TG.A) TG.A.ui(1.0); PET.render(); });
    $('petOk').addEventListener('click', (e) => { e.stopPropagation(); if (TG.A) TG.A.ui(1.2); PET.close(); });
    return el;
  }
  PET.render = function (hit) {
    if (!el) return;
    el.querySelectorAll('.petCard').forEach((c) => {
      const id = c.dataset.id, [tx, cls] = stTx(id), on = PET.data.pick === id, can = PET.can(id).ok;
      const st = c.querySelector('.petSt'); st.textContent = tx; st.className = 'petSt ' + cls;
      c.classList.toggle('on', on); c.classList.toggle('off', !can && !on);
      const go = c.querySelector('.petGo'); go.querySelector('span').textContent = on ? '같이 가요!' : '같이 가기'; go.classList.toggle('yel', !on && can); go.classList.toggle('off', !can);
      c.querySelector('.petImg').src = PET.INFO[id].dir + (on ? 'cheer' : 'smile') + '.webp';
      if (hit === id) { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); }
    });
    $('petNone').classList.toggle('on', !PET.data.pick);
  };
  PET.shown = function () { return !!(el && !el.classList.contains('hide')); };
  PET.open = function () {
    const H = TG.H; if (!H || !H.title || H.title.classList.contains('hide')) return false; // 판 안에서는 안 열림
    build(); PET.render(); H.show(el, true); return true;
  };
  // 12-01: 펫 화면을 어디서든 여는 길 하나(지금은 지갑 「펫」 단추 — 나중에 광장 쎌 톡 등도 이걸 부르면 됨). src = 어디서 열었나(시험·기록용)
  PET.openFrom = function (src) {
    if (TG.A) { TG.A.unlock(); TG.A.ui(1.1); }
    try { if (document.body.classList.contains('pzMenuOn')) { const c = $('pzMenuClose'); if (c) c.click(); } } catch (e) { /* 무시 */ }
    const ok = PET.open(); if (ok) PET.from = src || 'wallet'; return ok;
  };
  PET.close = function () { if (!el) return; TG.H.show(el, false); PET.walBtn(); if (TG.H.hubRefresh) { const st = TG.H.hubState ? TG.H.hubState() : { tut: true, back: false }; TG.H.hubRefresh(st.tut, st.back); } }; // 12-01: 지금 광장 상태 그대로(연습 전 아이가 열어도 카드·지갑 줄이 잘못 열리지 않게)
  // 지갑 화면 「★ 능력 별」 옆 「펫」 단추(hud.js walLevelRender 가 부름)
  PET.walBtn = function () {
    const top = $('walTop'); if (!top) return;
    let b = $('walPetBtn');
    if (!b) { b = document.createElement('button'); b.id = 'walPetBtn'; b.type = 'button'; b.className = 'bub'; b.innerHTML = '<span class="ol"></span>'; b.addEventListener('click', (e) => { e.stopPropagation(); PET.openFrom('wallet'); }); const s = $('walStarBtn'); if (s && s.nextSibling) top.insertBefore(b, s.nextSibling); else top.appendChild(b); }
    const id = PET.data.pick; b.querySelector('span').textContent = id ? '펫 · ' + PET.INFO[id].name : '펫';
    b.style.setProperty('--pc', id ? PET.INFO[id].col : '#ffffff'); b.classList.toggle('has', !!id);
  };
  PET.load();
})();
