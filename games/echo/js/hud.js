/* 톱니골 던전 — HUD (가로): 얼굴·「소리 크기」 말풍선 칸·소리 게이지(레벨), 층 안개 게이지, 미니맵, 큰 소리 버튼, 리믹스 카드, 쉼터, 비서 쎌 말풍선(진행자), 한 줄 안내, 결과 */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const H = (TG.H = {});
  const $ = (id) => document.getElementById(id);

  H.init = function () {
    ['hud', 'lives', 'lvTag', 'xpFill', 'noteN', 'progGear', 'map', 'bossBar', 'bossFill', 'bossGhost', 'combo', 'comboN', 'overPips',
      'speech', 'zoneVig', 'stick', 'stickKnob', 'stickBase', 'keyHint', 'btnBig', 'btnSnd', 'bigArc', 'banner', 'count', 'title', 'pause', 'result', 'rotate', 'loading', 'lfill',
      'resTitle', 'stars', 'rTime', 'rFog', 'rCombo', 'rNote', 'hint', 'grunt', 'gruntTxt', 'shelter', 'cards', 'cardRow', 'rerollBtn', 'skills', 'skHero', 'skList', 'skClose', 'face',
      'dunRow', 'dunBtn', 'dunPick', 'dunList', 'lvRow', 'lvInfo', 'dunGo', 'cuSkipBtn', 'rStamp',
      'walRow', 'walBtn', 'walPick', 'walList', 'walClose', 'walLvN', 'walDay', 'walNote', 'rGear', 'walLvBox', 'walNeed', 'walUp', 'walAb', 'walJump', 'walJumpN', 'sselJump', 'sselJumpTxt', // 11-25 톱니 레벨(올리기·4능력·도약 연출)
      'colRow', 'colBtn', 'colPick', 'colTotal', 'colEq', 'colTabs', 'colSet', 'colGrid', 'colNote', 'colClose', 'cardView', 'cvArt', 'cvName', 'cvInfo', 'cvSlots', 'cvBtns', 'cvMsg', 'cvClose', 'rCard',
      'btnStar', 'starArc', 'starLbl',
      'rankRow', 'rankBtn', 'rankPick', 'rankLogin', 'rankLoginBtn', 'rankGsi', 'rankMig', 'rankMigGo', 'rankMigNo', 'rankNick', 'rankNickIn', 'rankNickBtn', 'rankToday', 'rankTabs', 'rankList', 'rankMine', 'rankClose', 'rankSsel', 'rankSselTxt', 'rankNote', 'rNet'].forEach((k) => (H[k] = $(k))); // 11-27 카드 2단계 순위판(js/net.js) // 11-24 던전 고르기·확대 건너뛰기·단계 도장 · 톱니 지갑 · 11-25 카드 도감 · 11-25 유니크 ★ 버튼
    H.dunBtn.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); H.dunOpen(); });
    H.dunGo.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.1); H.dunClose(); });
    H.dunPick.addEventListener('click', (e) => { if (e.target === H.dunPick) H.dunClose(); });
    H.walBtn.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); H.walOpen(); }); // 11-24 톱니 지갑
    H.walClose.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.1); H.walClose_(); });
    H.walPick.addEventListener('click', (e) => { if (e.target === H.walPick) H.walClose_(); });
    if (H.walUp) H.walUp.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); H.walUp_(); }); // 11-25 톱니 레벨 올리기
    if (H.walJump) H.walJump.addEventListener('click', (e) => { e.stopPropagation(); H.walJumpHide(); });
    if (H.rankBtn) { // 11-27 순위판(서버 모드)
      H.rankBtn.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); H.rankOpen(); });
      H.rankClose.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.1); H.rankClose_(); });
      H.rankPick.addEventListener('click', (e) => { if (e.target === H.rankPick) H.rankClose_(); });
      H.rankTabs.querySelectorAll('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); rankPeriod = b.dataset.p; H.rankRender(); }));
      H.rankLoginBtn.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); H.rankLogin_(); });
      H.rankNickBtn.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); H.rankNick_(); });
      H.rankMigGo.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); TG.net.migrate().then(() => { H.rankSay('옮겼어! 카드·톱니 그대로야~', 'cheer'); H.rankRender(); }).catch(() => { H.rankSay('지금은 못 옮겼어. 나중에 다시 해 보자!', 'bow'); H.rankRender(); }); });
      H.rankMigNo.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); TG.net.skipMigrate(); TG.net.refresh(); H.rankRender(); });
    }
    if (H.colBtn) { // 11-25 카드 도감
      H.colBtn.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); H.colOpen(); });
      H.colClose.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.1); H.colClose_(); });
      H.colPick.addEventListener('click', (e) => { if (e.target === H.colPick) H.colClose_(); });
      H.cvClose.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.1); H.cardClose(); });
      H.cardView.addEventListener('click', (e) => { if (e.target === H.cardView) H.cardClose(); });
    }
    H.cuSkipBtn.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(0.8); if (TG.G && TG.G.uq && TG.G.uq.act && TG.G.skipStar) TG.G.skipStar(); else if (TG.G && TG.G.skipCloseup) TG.G.skipCloseup(); }); // 11-25 유니크 연출 중이면 그 건너뛰기(기록 깃발)
    H.rerollBtn.addEventListener('click', (e) => { e.stopPropagation(); if (H.onReroll) H.onReroll(); }); // 11-18 다시 뽑기
    H.skClose.addEventListener('click', (e) => { e.stopPropagation(); if (H.onSkillsClose) H.onSkillsClose(); });
    H.skills.addEventListener('click', (e) => { if (e.target === H.skills && H.onSkillsClose) H.onSkillsClose(); }); // 바깥 누르면 닫힘
    H.face.addEventListener('click', (e) => { e.stopPropagation(); if (H.onFace) H.onFace(); }); // 11-18 얼굴 칸 → 내 리믹스 카드
    H.reviveCnt = document.createElement('div'); H.reviveCnt.id = 'reviveCnt'; H.reviveCnt.className = 'ol hide'; document.getElementById('ui').appendChild(H.reviveCnt); // 11-18 다시 일어나기 카운트
    H.mapCtx = H.map.getContext('2d');
    H.segs = Array.from(document.querySelectorAll('#progBar .seg'));
    H.fogs = H.segs.map((e) => e.querySelector('.fog'));
    if (TG.isTouch) document.body.classList.add('touch');
    H.comboShown = 0; H.mapTick = 0; H.lifeN = -1; H.lifeHp = -1; H.lifeSh = -1;
    H.mini = [];
    for (let i = 0; i < 18; i++) { const d = document.createElement('div'); d.className = 'mhp'; d.appendChild(document.createElement('i')); H.hud.insertBefore(d, H.hud.firstChild); H.mini.push(d); }
    H.sselInit();
    H.resize();
  };

  // ── 비서 쎌 (진행자) — 그림만 바꿔 끼움. 규칙 계산과 무관. 그림을 못 불러오면 조용히 숨김(말풍선 글은 그대로) ──
  const SSEL_DIR = 'assets/img/assistant/ssel/';
  const SSEL_FACES = ['front', 'basic', 'smile', 'wink', 'think', 'surprise', 'bow', 'cheer', 'ok'];
  const sselBad = {};
  H.sselInit = function () {
    H.sselPre = SSEL_FACES.map((f) => { const im = new Image(); im.onerror = () => { sselBad[f] = true; }; im.src = SSEL_DIR + f + '.webp'; return im; }); // 미리 불러 둠(표정 바꿀 때 깜빡임 없게)
    document.querySelectorAll('.ssel .sselImg').forEach((im) => {
      im.addEventListener('error', () => { im.classList.add('noimg'); });
      im.addEventListener('load', () => { im.classList.remove('noimg'); });
    });
    H.sselTitleStart();
    // 11-14 비서 쎌 목소리: 대사 묶음 → 목소리 엔진 차례로 (index.html 은 그대로). 못 불러오면 말풍선만
    ['js/pack_assist_voice.js', 'js/assist_voice.js'].forEach((u) => { const sc = document.createElement('script'); sc.src = u; sc.async = false; document.head.appendChild(sc); });
  };
  H.sselVoice = function (text) { try { return !!(TG.SV && TG.SV.say(text)); } catch (e) { return false; } };
  // 12-07 광장 끊김(오드광장 기록 4절): CSS 애니메이션 다시 틀기 — 예전 「class 빼기 → offsetWidth 읽기 → 다시 넣기」는 3.2초마다 화면 전체 배치를 억지로 계산(폰에서 한 프레임 멈칫).
  //   같은 keyframes 두 벌(css: sselPop/sselPopB + sselBob/sselBobB, popInSsel/popInSsel2 — 기준처럼 pop 동안 흔들기가 0.55초 기다렸다 시작. 광장 쎌(#sselTitle)의 sselWave 는 기준도 이어 돌아 이름 그대로)을 부를 때마다 번갈아 씀 — 이름이 바뀌면 브라우저가 처음부터 다시 돌림(강제 배치·빈 프레임 없음, 검토 B ①② · 재검토)
  //   쎌 그림: class pop ↔ popB (처음엔 pop) · 말풍선: class gtxtB 켜고 끄기
  function replay(el, bubble) {
    if (bubble) { el.classList.toggle('gtxtB'); return true; }
    if (el.classList.contains('pop')) { el.classList.remove('pop'); el.classList.add('popB'); }
    else { el.classList.remove('popB'); el.classList.add('pop'); }
    return true;
  }
  // el 안 쎌 그림을 face 표정으로. pop=true 면 통통 튀며 다시 등장
  H.sselFace = function (el, face, pop) {
    if (!el) return;
    const im = el.querySelector('.sselImg'); if (!im) return;
    if (!SSEL_FACES.includes(face)) face = 'basic';
    if (sselBad[face]) { im.classList.add('noimg'); return; }
    const src = SSEL_DIR + face + '.webp';
    if (im.getAttribute('src') !== src) im.setAttribute('src', src);
    im.dataset.face = face;
    if (pop) { if (!replay(im)) { im.classList.remove('pop'); void im.offsetWidth; im.classList.add('pop'); } }
  };
  // 11-19 타이틀 = 톱니골 광장(모두의 출발지). tut = 튜토리얼(방송 파이프 굴) 끝냈나, back = 던전에서 막 돌아옴
  let hubTut = false, hubBack = false, hubNext = '';
  // 11-24 광장: 연습이 끝나면 「던전」 줄(지금 고른 던전·단계)과 던전 고르기 창. 연습 전엔 첫 던전 고정(줄 숨김)
  H.petOpen = function (src) { return !!(TG.PET && TG.PET.openFrom && TG.PET.openFrom(src)); }; // 12-01 펫 화면 여는 길(지갑 「펫」 단추와 같은 함수 — 나중에 광장 쎌 톡 등에서 부름)
  H.hubState = function () { return { tut: hubTut, back: hubBack }; }; // 12-01 지금 광장 상태(연습 끝냈나) — 다른 창이 닫힐 때 같은 값으로 다시 그리게
  H.hubRefresh = function (tut, back) {
    hubTut = !!tut; hubBack = !!back;
    const DN = TG.DN, d = DN.get(DN.sel.dun), L = TG.LEVELS[DN.sel.lv];
    hubNext = DN.hasLevels(d.id) ? d.name + ' · ' + DN.levelName(DN.sel.lv, d.id) : d.name;
    const t = $('hubTag'); if (t) t.textContent = tut ? '톱니골 광장 · 다음 던전: ' + hubNext : '톱니골 광장 · 첫 던전 「방송 파이프 굴」에서 연습해요!';
    if (H.dunRow) { H.show(H.dunRow, tut); H.dunBtn.querySelector('span').textContent = hubNext; H.dunBtn.style.setProperty('--dc', d.color || '#e5352b'); }
    if (H.walRow && TG.W) { H.show(H.walRow, tut); H.walBtn.querySelector('span').textContent = '지갑 · 레벨 ' + TG.W.data.lvl + ' · 톱니 ' + TG.W.total() + (TG.W.starsLeft() > 0 ? ' · ★' + TG.W.starsLeft() : ''); H.walBtn.classList.toggle('starNew', TG.W.starsLeft() > 0); } // 11-30 남은 능력 별이 있으면 ★개수 // 11-24 톱니 지갑 줄(연습 뒤에만)
    if (H.colRow && TG.K) { H.show(H.colRow, tut); H.colBtn.querySelector('span').textContent = '카드 ' + TG.K.total() + ' / ' + TG.K.TOTAL.toLocaleString('en-US'); } // 11-25 카드 도감 단추(연습 뒤에만)
    if (H.rankRow) { const n = TG.net; H.show(H.rankRow, tut && !!(n && n.on)); if (n && n.on) H.rankBtn.querySelector('span').textContent = n.active() ? '순위판' + (n.me && n.me.nick ? ' · ' + n.me.nick : '') : '순위판 · 로그인'; } // 11-27 순위판 단추(서버 주소 있을 때만 — 없으면 1단계 그대로)
    void L;
  };
  // 11-28 주민 던전 주인 초상 + 말풍선(그림만 — 규칙·기록과 무관). id = poy|loki|killaton, cheer = 끝 환호(통통 뜀)
  H.resSay = function (id, name, text, cheer, sec, col) {
    const el = document.getElementById('resPop'); if (!el) return;
    if (!id) { el.classList.add('hide'); H.resSayT = 0; return; }
    el.querySelector('img').src = 'assets/img/resident/' + id + '.webp'; el.querySelector('b').textContent = name; el.querySelector('span').textContent = text;
    el.style.setProperty('--rc', '#fff'); el.style.setProperty('--rc2', col || '#e5352b');
    el.classList.remove('hide', 'in'); void el.offsetWidth; el.classList.add('in'); el.classList.toggle('cheer', !!cheer);
    clearTimeout(H.resSayTo); H.resSayT = 1; H.resSayTo = setTimeout(() => { el.classList.add('hide'); H.resSayT = 0; }, (sec || 3.5) * 1000);
  };
  H.dunOpen = function () {
    if (!H.title || H.title.classList.contains('hide')) return false;
    H.dunRender(); H.show(H.dunPick, true); return true;
  };
  H.dunClose = function () { H.show(H.dunPick, false); H.hubRefresh(hubTut, hubBack); if (H.onDunPick) H.onDunPick(); };
  H.dunRender = function () {
    const DN = TG.DN, cur = DN.sel.dun;
    H.dunList.innerHTML = '';
    TG.DUNGEON_ORDER.forEach((id) => {
      const d = TG.DUNGEONS[id], b = document.createElement('button'); b.type = 'button'; b.className = 'dunB' + (d.open ? '' : ' lock') + (id === cur ? ' on' : ''); b.dataset.dun = id; b.style.setProperty('--dc', d.color);
      const done = d.tut ? 0 : DN.cleared(id);
      b.innerHTML = '<span class="dimg"></span><span class="tx"><b></b><small></small></span>'; // 12-08 색 점 → 던전 그림(작은 판 s/)
      b.querySelector('.dimg').style.backgroundImage = 'url(assets/img/dungeon/s/' + id + '.jpg)'; // 이름 한 줄 · 설명 아래 줄(낱말 중간 끊김 X — 검수 지적)
      b.querySelector('b').textContent = d.name; b.querySelector('small').textContent = !d.open ? d.ownerName + ' · 곧 열려요' : d.tut ? '연습 던전 · 모두' : d.ownerName + ' 던전 · 도장 ' + done + '/' + TG.LEVEL_MAX;
      if (d.open) b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); DN.select(id, DN.sel.dun === id ? DN.sel.lv : Math.min(DN.cleared(id) + 1, DN.maxPick(id))); H.dunRender(); }); // 11-26 대표: 베타도 던전 고르면 도전할 단계(처음이면 1)로 — 전엔 maxPick 이라 베타에선 10(???)으로 바로 감
      H.dunList.appendChild(b);
    });
    // 단계 10칸(연습 던전은 단계 없음): 깬 칸 = 도장, 다음 칸 = 도전, 그 위는 잠김, 10단계는 깨기 전 「???」
    const d = DN.get(cur), lvs = DN.hasLevels(cur); H.show(H.lvRow, lvs); H.show(H.lvInfo, lvs); // 11-24 베타 깃발이면 연습 던전도 단계 10칸
    H.lvRow.innerHTML = '';
    if (lvs) {
      const done = DN.cleared(cur), can = DN.maxPick(cur);
      for (let n = 1; n <= TG.LEVEL_MAX; n++) {
        const L = TG.LEVELS[n], b = document.createElement('button'); b.type = 'button'; b.dataset.lv = n;
        b.className = 'lvB' + (n <= done ? ' done' : n === done + 1 ? ' next' : n <= can ? ' open' : ' lock') + (n === DN.sel.lv ? ' on' : ''); // open = 베타 깃발로 미리 열린 칸(점선 X·회색 X)
        b.innerHTML = '<b></b><small></small>'; b.querySelector('b').textContent = n; b.querySelector('small').textContent = DN.levelName(n, cur);
        if (n <= can) b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); DN.select(cur, n); H.dunRender(); });
        H.lvRow.appendChild(b);
      }
      const L = TG.LEVELS[DN.sel.lv], stars = Math.min(5, Math.ceil(DN.sel.lv / 2));
      H.lvInfo.textContent = (TG.beta() ? '베타 · 모든 단계 열림 · ' : '') + DN.levelName(DN.sel.lv, cur) + ' · ' + L.note + ' · 이쯤이면 편해요 ' + '★'.repeat(stars) + '☆'.repeat(5 - stars) + ' (Lv ' + L.lv + '+)' + ' · 깨면 ' + L.gear;
    }
    H.dunPre(cur); // 12-08 고른 던전 큰 그림 미리 받기(입장 카드가 바로 뜨게)
    H.dunGo.querySelector('span').textContent = (lvs ? d.name + ' · ' + DN.levelName(DN.sel.lv, cur) : d.name) + ' 가기';
  };
  // 11-24 톱니 지갑(js/wallet.js): 톱니 레벨 숫자 크게(v8 13-4 「화면엔 톱니 레벨만 숫자 크게」) · 오늘 판 수(8판 상한) · 6등급 칸 · 합치기 5→1 · 보호자 한 줄(v8 「하루 톱니 주머니 상한」)
  H.walOpen = function () {
    if (!H.title || H.title.classList.contains('hide') || !TG.W) return false;
    H.walRender(); H.show(H.walPick, true); return true;
  };
  H.walClose_ = function () { H.walJumpHide(); H.show(H.walPick, false); H.hubRefresh(hubTut, hubBack); };
  // 11-25 톱니 레벨(계획 v8 ③ · 회의 11-18 2장): 다음 레벨까지 필요한 톱니(구간 등급) · [레벨 올리기] · 4능력 지금 → 다음 · 10 단위 도약 쎌 축하(그림은 기존 쎌 표정 + 코드 도형)
  const pct = (v) => '+' + v + '%';
  H.walLevelRender = function () {
    const W = TG.W; if (!W || !H.walLvBox) return;
    const lvl = W.data.lvl, nd = W.nextNeed(), max = lvl >= W.LV_MAX, can = W.canLevelUp();
    if (max) { H.walNeed.innerHTML = '<span class="wnMax">최고 레벨! 톱니골 최고 친구예요</span>'; H.show(H.walUp, false); }
    else {
      const have = W.data.g[nd.g] | 0, prev = W.needFor(lvl), newG = !!(prev && prev.g !== nd.g); // 구간이 바뀌는 레벨(20→21 등)은 「새 등급!」 안내(회의 6-3)
      H.walNeed.innerHTML = '<span class="wnK">레벨 ' + (lvl + 1) + '까지</span><span class="gw">' + W.icon(nd.g, 24) + '<b>×' + nd.n + '</b></span><small class="wnH' + (can ? ' ok' : '') + '">' + (newG ? '새 등급! ' : '') + W.GRADES[nd.g].name + ' ' + have + '개 있어요</small>';
      H.show(H.walUp, true); H.walUp.disabled = !can; H.walUp.classList.toggle('off', !can);
    }
    const a0 = W.starPct(W.data.st); // 11-30 능력 = 넣은 별(레벨이 오르면 별 1개 → 「★ 능력 별」에서 골라 넣기)
    H.walAb.innerHTML = W.ABIL.map((ab) => '<span class="wab"><b>' + ab.name + '</b><span class="wv">' + pct(a0[ab.id]) + '<i class="wst">★' + (W.data.st[ab.id] | 0) + '</i></span></span>').join('');
    starBtnRender();
    if (TG.PET && TG.PET.walBtn) TG.PET.walBtn(); // 11-30 「펫」 단추(js/pet.js)
  };
  H.walUp_ = function () {
    const W = TG.W; if (!W) return null;
    const r = W.levelUp();
    if (!r.ok) { TG.A.ui(0.8); return r; }
    TG.A.ui(1.3); TG.A.play('sfx_pick', { rate: 1.6, gain: 0.5 });
    H.walRender(); H.hubRefresh(hubTut, hubBack);
    if (H.walLvN) { H.walLvN.classList.remove('pop'); void H.walLvN.getBoundingClientRect(); H.walLvN.classList.add('pop'); }
    if (r.jump) H.walJumpShow(r.to);
    else if (r.firstStar && !(W.data.sIntro | 0)) H.starOpen('first'); // 11-30 레벨 2 = 첫 능력 별 → 별 화면 자동으로 + 쎌 안내
    return r;
  };
  H.walJumpShow = function (lv) {
    if (!H.walJump) return;
    const msg = TG.W.jumpMsg(lv);
    H.walJumpN.textContent = '레벨 ' + lv + '!';
    H.sselJumpTxt.textContent = msg; H.sselFace(H.sselJump, lv >= TG.W.LV_MAX ? 'cheer' : 'wink', true); H.sselVoice(msg);
    const burst = H.walJump.querySelector('.wjBurst'); if (burst) { let s = ''; for (let i = 0; i < 14; i++) s += '<i style="--a:' + Math.round(i * 360 / 14) + 'deg;--d:' + (0.05 * (i % 4)) + 's"></i>'; burst.innerHTML = s; }
    H.show(H.walJump, true); H.walJump.classList.remove('in'); void H.walJump.getBoundingClientRect(); H.walJump.classList.add('in');
    TG.A.play('sfx_big', { rate: 1.2, gain: 0.5 });
    clearTimeout(H.walJumpTO); H.walJumpTO = setTimeout(() => H.walJumpHide(), 3200);
  };
  H.walJumpHide = function () { clearTimeout(H.walJumpTO); if (H.walJump) H.show(H.walJump, false); };
  H.walRender = function () {
    const W = TG.W; if (!W) return;
    H.walLvN.textContent = W.data.lvl;
    H.walLevelRender();
    const runs = W.runsToday(), over = runs >= W.DAY_FULL;
    H.walDay.textContent = over ? '오늘 ' + runs + '판째 · 쉬는 시간 · 톱니 30%' : '오늘 ' + runs + ' / ' + W.DAY_FULL + '판';
    H.walDay.classList.toggle('over', over);
    H.walList.innerHTML = '';
    for (let g = 1; g <= W.GRADE_MAX; g++) {
      const G = W.GRADES[g], n = W.data.g[g], row = document.createElement('div'); row.className = 'walRow' + (n > 0 ? '' : ' zero'); row.dataset.g = g;
      row.innerHTML = W.icon(g, 34) + '<span class="wtx"><b></b><small></small></span><b class="wn"></b>';
      row.querySelector('.wtx b').textContent = G.name; row.querySelector('.wtx small').textContent = '레벨 ' + G.lv; row.querySelector('.wn').textContent = '×' + n;
      if (g < W.GRADE_MAX) { const b = document.createElement('button'); b.type = 'button'; b.className = 'wmerge' + (W.canMerge(g) ? '' : ' off'); b.dataset.merge = g; b.disabled = !W.canMerge(g);
        b.innerHTML = '<span class="ol">' + W.MERGE_N + '개→1</span>'; b.title = W.GRADES[g].name + ' ' + W.MERGE_N + '개를 ' + W.GRADES[g + 1].name + ' 1개로';
        b.addEventListener('click', (e) => { e.stopPropagation(); if (W.merge(g)) { TG.A.ui(1.3); H.walRender(); const nr = H.walList.querySelector('.walRow[data-g="' + (g + 1) + '"] .gIco'); if (nr) { nr.classList.remove('pop'); void nr.getBoundingClientRect(); nr.classList.add('pop'); } } });
        row.appendChild(b); }
      H.walList.appendChild(row);
    }
    H.walNote.textContent = ((W.data.gift | 0) ? '베타 선물 톱니 ' + W.data.gift + '개 받았어요 · ' : '') + '같은 톱니 5개 → 윗등급 1개 · 보호자께: 하루 ' + W.DAY_FULL + '판까지 톱니 100%, 그 뒤엔 30% — 쎌이 쉬는 시간을 안내해요';
  };
  // ── 11-30 능력 별 화면(능력별_20261130 기획 1장 · 회의록 「아이가 보는 화면 1장」): 남은 별 · 큰 칸 4개(확성기·방패·신발·박자 바늘) · 동그라미 25개(10 큰·10 중간·5 작은) · −1 · 골고루 · 다 꺼내기(공짜) · 좋아! · 쎌 한 줄(게임 안 쎌 반말)
  //   그림은 코드 도형(SVG) + 기존 쎌 표정. 판 안에서는 안 열림(광장 지갑 화면에서만)
  const ST_ICO = {
    power: '<svg viewBox="0 0 48 48"><path d="M8 19 h7 l15 -9 v28 l-15 -9 h-7 z" fill="#ff8a5b" stroke="#1b1424" stroke-width="3" stroke-linejoin="round"/><path d="M35 17 q5 7 0 14 M39 12 q9 12 0 24" fill="none" stroke="#1b1424" stroke-width="3" stroke-linecap="round"/></svg>',
    guard: '<svg viewBox="0 0 48 48"><path d="M24 5 l16 6 v11 c0 11 -7 18 -16 21 c-9 -3 -16 -10 -16 -21 v-11 z" fill="#5fc6ff" stroke="#1b1424" stroke-width="3" stroke-linejoin="round"/><path d="M24 12 v25 M15 20 h18" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.85"/></svg>',
    move: '<svg viewBox="0 0 48 48"><path d="M10 33 l3 -16 h10 l2 8 c6 1 13 3 15 8 v4 h-30 z" fill="#7bd96b" stroke="#1b1424" stroke-width="3" stroke-linejoin="round"/><path d="M10 37 h30" stroke="#1b1424" stroke-width="3" stroke-linecap="round"/><path d="M3 18 h6 M1 24 h7 M3 30 h5" stroke="#1b1424" stroke-width="2.6" stroke-linecap="round"/></svg>',
    rate: '<svg viewBox="0 0 48 48"><path d="M14 42 l7 -36 h6 l7 36 z" fill="#c39bff" stroke="#1b1424" stroke-width="3" stroke-linejoin="round"/><path d="M24 34 l9 -20" stroke="#1b1424" stroke-width="3" stroke-linecap="round"/><circle cx="31" cy="18" r="3.6" fill="#ffd23f" stroke="#1b1424" stroke-width="2.4"/><path d="M12 42 h24" stroke="#1b1424" stroke-width="3" stroke-linecap="round"/></svg>',
  };
  const ST_STAR = '<svg viewBox="0 0 48 48"><path d="M24 3 l6.2 13.4 14.6 1.6 -10.9 9.9 3.1 14.4 -13 -7.4 -13 7.4 3.1 -14.4 -10.9 -9.9 14.6 -1.6 z" fill="#ffd23f" stroke="#1b1424" stroke-width="3" stroke-linejoin="round"/><path d="M17 17 q3 -3 6 -3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const ST_CROWN = '<svg viewBox="0 0 40 30"><path d="M4 26 l-1 -18 9 8 8 -13 8 13 9 -8 -1 18 z" fill="#ffd23f" stroke="#1b1424" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="17" r="2.6" fill="#ff5d5d"/></svg>';
  const ST_HAND = '<svg viewBox="0 0 40 48"><path d="M16 4 c3 0 4 2 4 5 v13 l9 2 c4 1 6 4 5 8 l-3 10 c-1 3 -3 4 -6 4 h-9 c-3 0 -5 -1 -7 -4 l-6 -9 c-1 -2 0 -4 2 -5 c2 -1 4 0 5 2 l2 2 v-23 c0 -3 1 -5 4 -5 z" fill="#fff" stroke="#1b1424" stroke-width="3" stroke-linejoin="round"/></svg>';
  let stEl = null, stMode = null;
  function stBuild() {
    if (stEl) return stEl;
    stEl = document.createElement('div'); stEl.id = 'starPick'; stEl.className = 'screen dim hide';
    stEl.innerHTML = '<div class="panel starPanel"><div class="ptitle ol">능력 별</div>' +
      '<div class="stSide"><div id="stTop"><span class="stBigStar">' + ST_STAR + '</span><b id="stLeft" class="ol"></b></div>' +
      '<div id="stSsel" class="ssel"><img class="sselImg" alt="" draggable="false" src="assets/img/assistant/ssel/smile.webp"><div class="gtxt"><b>쎌</b><span id="stSselTxt"></span></div></div></div>' +
      '<div id="stGrid">' + TG.W.ABIL.map((ab) => '<div class="stCell" role="button" tabindex="0" data-id="' + ab.id + '"><span class="stIco">' + ST_ICO[ab.id] + '</span><span class="stTx"><b>' + ab.name + '</b><i class="stPct"></i></span><button type="button" class="stMinus" aria-label="' + ab.name + ' 별 1개 빼기">−</button><span class="stCrown">' + ST_CROWN + '</span><span class="stDots"></span><span class="stFly ol"></span><span class="stHand hide">' + ST_HAND + '</span></div>').join('') + '</div>' +
      '<div class="btns stBtns"><button id="stEven" class="bub sky" type="button"><span class="ol">골고루 넣기</span></button><button id="stClear" class="bub" type="button"><span class="ol">별 다 꺼내기(공짜)</span></button><button id="stOk" class="bub yel" type="button"><span class="ol">좋아!</span></button></div></div>';
    (H.walPick && H.walPick.parentNode ? H.walPick.parentNode : document.body).appendChild(stEl);
    stEl.addEventListener('click', (e) => { if (e.target === stEl) H.starClose(); });
    stEl.querySelectorAll('.stCell').forEach((c) => {
      c.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.stMinus')) return; TG.A.unlock(); stPut(c.dataset.id); });
      c.querySelector('.stMinus').addEventListener('click', (e) => { e.stopPropagation(); if (TG.W.starTake(c.dataset.id)) { TG.A.ui(0.9); stSay('basic', '별 하나 뺐어! 다른 데 넣어 봐~'); H.starRender(); } });
    });
    $('stEven').addEventListener('click', (e) => { e.stopPropagation(); const n = TG.W.starEven(); TG.A.ui(n ? 1.3 : 0.8); stSay(n ? 'cheer' : 'think', n ? '골고루 넣었어! 고르게 세졌다~' : TG.W.starsUsed() ? '남은 별이 없어! 레벨을 올리면 또 생겨~' : '아직 별이 없어. 레벨을 올리면 생겨!'); H.starRender(n ? 'all' : null); });
    $('stClear').addEventListener('click', (e) => { e.stopPropagation(); const n = TG.W.starClear(); TG.A.ui(1.0); stSay('wink', n ? '별을 다 꺼냈어! 공짜야. 다시 골라 봐~' : '꺼낼 별이 없어~'); H.starRender(); });
    $('stOk').addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.2); H.starClose(); });
    return stEl;
  }
  function stSay(face, t) { const tx = $('stSselTxt'), box = $('stSsel'); if (!tx) return; tx.textContent = t; H.sselFace(box, face, true); H.sselVoice(t); const g = box.querySelector('.gtxt'); if (g) { g.style.animation = 'none'; void g.offsetWidth; g.style.animation = ''; } }
  function stPut(id) {
    const W = TG.W, r = W.starPut(id), ab = W.ABIL.find((a) => a.id === id);
    if (!r.ok) { TG.A.ui(0.7); if (r.why === 'full') stSay('ok', '여긴 꽉 찼어! 다른 칸에 넣어 봐~'); else stSay('think', W.starsUsed() ? '남은 별이 없어! 레벨을 올리면 또 생겨~' : '아직 별이 없어. 레벨을 올리면 생겨!'); const c = stEl.querySelector('.stCell[data-id="' + id + '"]'); if (c) { c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); } return r; }
    TG.A.ui(1.25 + Math.min(0.5, r.n * 0.02)); TG.A.play('sfx_pick', { rate: 1.5, gain: 0.45 });
    if (!(W.data.sIntro | 0)) { W.starIntroDone(); stSay('cheer', '언제든 공짜로 다시 나눌 수 있어. 마음껏 해 봐!'); }
    else stSay(r.full ? 'cheer' : 'smile', r.full ? ab.name + ' 꽉 찼다! 왕관이야~' : ab.name + '! ' + W.STAR_NOTE[id]);
    H.starRender(id, r.gain);
    return r;
  }
  H.starShown = function () { return !!(stEl && !stEl.classList.contains('hide')); };
  H.starOpen = function (mode) {
    if (!TG.W || !H.title || H.title.classList.contains('hide')) return false; // 판 안에서는 안 열림
    stBuild(); stMode = mode || null; H.starRender(); H.show(stEl, true);
    const W = TG.W, left = W.starsLeft();
    if (mode === 'first') { stSay('cheer', '와, 첫 능력 별이야! 네가 고른 곳이 세져~'); }
    else if (W.data.sMig | 0) { stSay('cheer', W.migMsg(W.data.sMig)); W.data.sMig = 0; W.save(); }
    else if (!(W.data.sIntro | 0) && left > 0) stSay('smile', '능력 별이 생겼어! 칸을 눌러서 넣어 봐~');
    else stSay(left > 0 ? 'smile' : 'ok', left > 0 ? '남은 별이 ' + left + '개 있어! 칸을 눌러 넣어 봐~' : W.starsAll() ? '별을 다 넣었어! 바꾸고 싶으면 「−」나 「별 다 꺼내기」~' : '아직 별이 없어. 레벨을 올리면 생겨!');
    return true;
  };
  H.starClose = function () { if (!stEl) return; H.show(stEl, false); if (H.walPick && !H.walPick.classList.contains('hide')) H.walRender(); H.hubRefresh(hubTut, hubBack); };
  H.starRender = function (hit, gain) {
    if (!stEl || !TG.W) return; const W = TG.W, left = W.starsLeft(), pc = W.starPct(W.data.st), hand = !(W.data.sIntro | 0) && left > 0;
    $('stLeft').textContent = left > 0 ? '남은 별 ★ ' + left : W.starsAll() ? '별을 다 넣었어!' : '레벨을 올리면 별이 생겨요';
    stEl.querySelector('#stTop').classList.toggle('has', left > 0);
    stEl.querySelectorAll('.stCell').forEach((c, ci) => {
      const id = c.dataset.id, n = W.data.st[id] | 0, full = n >= W.STAR.cap;
      c.querySelector('.stPct').textContent = '+' + pc[id] + '%';
      let d = ''; for (let i = 1; i <= W.STAR.cap; i++) d += '<i class="' + (i <= 10 ? 'b' : i <= 20 ? 'm' : 's') + (i <= n ? ' on' : '') + (hit === id && i === n ? ' new' : '') + '"></i>';
      c.querySelector('.stDots').innerHTML = d;
      c.classList.toggle('full', full); c.classList.toggle('off', left <= 0 && !full);
      c.querySelector('.stMinus').disabled = n <= 0; c.querySelector('.stMinus').classList.toggle('off', n <= 0);
      c.querySelector('.stHand').classList.toggle('hide', !(hand && ci === 0));
      if (hit === id || hit === 'all') { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); }
      const fl = c.querySelector('.stFly'); if (hit === id && gain != null) { fl.textContent = '+' + gain + '%'; fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
    });
    if (hand) { const h = stEl.querySelector('.stCell .stHand:not(.hide)'); if (h) h.dataset.say = '여기 눌러 봐!'; }
  };
  // 지갑 화면 레벨 숫자 옆 「★ 능력 별」 단추(남은 별 있으면 통통 튐)
  function starBtnRender() {
    const W = TG.W, top = $('walTop'); if (!W || !top) return;
    let b = $('walStarBtn');
    if (!b) { b = document.createElement('button'); b.id = 'walStarBtn'; b.type = 'button'; b.className = 'bub yel'; b.innerHTML = '<span class="ol"></span>'; b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); H.starOpen(); }); const lv = top.querySelector('.walLv'); if (lv && lv.nextSibling) top.insertBefore(b, lv.nextSibling); else top.appendChild(b); }
    const left = W.starsLeft(); b.querySelector('span').textContent = '★ 능력 별' + (left > 0 ? ' ' + left : ''); b.classList.toggle('bounce', left > 0);
  }
  // ── 11-30 보스 톱니 줍기 칸(js/loot.js · game.js loot 단계): 위 가운데 「톱니 12 / 56」 + 「다 모으기」 단추 ──
  let lootEl = null;
  H.lootShow = function (on, got, total, done, pet) { // 11-30 pet = { got, total, name, col } → 아래 줄 「쎌이 챙겨 온 +N」(펫 색)
    if (!on) { if (lootEl) H.show(lootEl, false); return; }
    if (!lootEl) {
      lootEl = document.createElement('div'); lootEl.id = 'lootBar'; lootEl.className = 'hide';
      lootEl.innerHTML = '<div class="lbBox"><span class="lbIco"></span><b class="lbN ol"></b></div><button id="lootAll" class="bub yel" type="button"><span class="ol">다 모으기</span></button>';
      (H.hud && H.hud.parentNode ? H.hud.parentNode : document.body).appendChild(lootEl);
      lootEl.querySelector('#lootAll').addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.2); if (TG.G && TG.G.lootTap) TG.G.lootTap(); });
      if (TG.W) lootEl.querySelector('.lbIco').innerHTML = TG.W.icon(1, 30);
    }
    lootEl.querySelector('.lbN').textContent = done ? '다 모았다! 톱니 ×' + total : '톱니 ' + (got | 0) + ' / ' + (total | 0);
    { let pe = lootEl.querySelector('.lbPet'); if (!pe) { pe = document.createElement('div'); pe.className = 'lbPet ol'; lootEl.insertBefore(pe, lootEl.querySelector('#lootAll')); }
      const pv = pet ? (done ? pet.total : (pet.got | 0)) : 0; // 11-30 손질: 펫 몫이 0이면 숨김(「+0」 안 보임) — 1개 이상 주웠을 때 나타남
      if (pet && pet.total > 0 && pv >= 1) { pe.textContent = pet.name + '이 챙겨 온 +' + (done ? pet.total : (pet.got | 0)); pe.style.setProperty('--pc', pet.col || '#5ff2c8'); H.show(pe, true); } else H.show(pe, false); }
    lootEl.classList.toggle('done', !!done); H.show(lootEl.querySelector('#lootAll'), !done);
    H.show(lootEl, true);
  };
  // ── 11-25 카드 1단계(js/collect.js): 도감 80칸 · 장착 · 세트 · 상세(장착·올리기·바꾸기) ──
  let colArtist = 'sefo', cvId = null;
  const pctTx = (v) => '+' + (Math.round(v * 10) / 10) + '%';
  // ── 11-27 카드 2단계 순위판(js/net.js): 일·주·월 탭 · 오늘의 3던전·남은 횟수·「끝까지 모드 가기」 · 로그인·닉네임(보호자 계정 안내) · 기기 저장 옮기기 ──
  let rankPeriod = 'day', rankBusy = false;
  H.rankSay = function (t, face) { if (H.rankSselTxt) H.rankSselTxt.textContent = t; if (H.rankSsel) H.sselFace(H.rankSsel, face || 'basic', true); };
  H.rankOpen = function () {
    if (!H.title || H.title.classList.contains('hide') || !TG.net || !TG.net.on) return false;
    H.rankRender(); H.show(H.rankPick, true); return true;
  };
  H.rankClose_ = function () { H.show(H.rankPick, false); H.hubRefresh(hubTut, hubBack); };
  // 11-28 로그인 칸: 구글 클라이언트 ID(js/net_config.js googleClientId)가 들어오면 구글 버튼을 바로 그림(누르면 구글 창 → ID 토큰 → 서버 로그인).
  //   비어 있으면 구글 버튼 숨김 + 안내. 「로그인」 단추는 시험 서버(--dev-login)일 때만 「시험 로그인」으로. 실제 구글 연결은 배포 때 설정값만 넣으면 됨
  const loginOk = (n) => () => { H.rankSay(n.canMigrate ? '이 기기 카드·톱니를 계정으로 옮길까?' : '로그인 끝! 닉네임을 정해 줘~', 'smile'); H.rankRender(); };
  const loginNo = (e) => H.rankSay((e && e.info && e.info.message) || '로그인이 안 됐어. 다시 해 볼까?', 'bow');
  H.rankLoginRender = function () {
    const n = TG.net, dev = !!(n.info && n.info.dev), g = !!(n.googleReady && n.googleReady());
    H.show(H.rankLoginBtn, dev); { const sp = H.rankLoginBtn.querySelector('span'); if (sp) sp.textContent = g ? '시험 로그인' : '로그인'; }
    H.show(H.rankGsi, g);
    if (g && (!H.rankGsi.dataset.on || H.rankGsi.dataset.gsi === 'fail')) { H.rankGsi.dataset.on = '1'; delete H.rankGsi.dataset.gsi; n.showGoogleButton(H.rankGsi, (tok) => n.login({ idToken: tok, ageAck: true }).then(loginOk(n)).catch(loginNo)); }
    const no = $('rankLoginNo'); if (no) H.show(no, !g && !dev);
    return g ? 'google' : dev ? 'dev' : 'none';
  };
  H.rankLogin_ = function () {
    const n = TG.net;
    if (n.info && n.info.dev) { const name = W_prompt('시험용 이름(영문·숫자 2~24자)'); if (!name) return; n.login(name).then(() => { H.rankSay(n.canMigrate ? '이 기기 카드·톱니를 계정으로 옮길까?' : '로그인 끝! 닉네임을 정해 줘~', 'smile'); H.rankRender(); }).catch((e) => H.rankSay((e.info && e.info.message) || '로그인이 안 됐어. 다시 해 볼까?', 'bow')); return; }
    if (!n.showGoogleButton(H.rankGsi, (tok) => n.login({ idToken: tok, ageAck: true }).then(() => { H.rankSay(n.canMigrate ? '이 기기 카드·톱니를 계정으로 옮길까?' : '로그인 끝! 닉네임을 정해 줘~', 'smile'); H.rankRender(); }).catch((e) => H.rankSay((e.info && e.info.message) || '로그인이 안 됐어. 다시 해 볼까?', 'bow')))) H.rankSay('로그인은 아직 준비 중이야. 이 기기 저장으로 놀 수 있어!', 'ok');
  };
  const W_prompt = (t) => { try { return window.prompt(t) || ''; } catch (e) { return ''; } };
  H.rankNick_ = function () {
    const v = (H.rankNickIn.value || '').trim(); if (!v) return;
    TG.net.setNick(v).then((j) => { H.rankSay('「' + j.nick + '」 좋은 이름이야!', 'cheer'); H.rankRender(); }).catch((e) => H.rankSay((e.info && e.info.message) || '다른 닉네임을 써 줘!', 'bow'));
  };
  H.rankGo = function (dun) {
    if (rankBusy) return; rankBusy = true;
    if (TG.net.heroBusy && TG.net.heroBusy()) { rankBusy = false; H.rankSay('주인공 준비 중이야. 잠깐 뒤에 다시!', 'ok'); return; } // 11-28 검토수정 6: 모델 받는 중엔 서버 판을 안 엶(횟수 안 씀)
    TG.net.startRun('rank', dun).then((j) => { H.show(H.rankPick, false); return TG.net.launch({ id: j.runId }, 'startBtn').then((ok) => { rankBusy = false; if (!ok) { H.show(H.rankPick, true); H.rankSay('지금은 못 가. 잠깐 뒤에 다시!', 'bow'); H.rankRender(); } }); }).catch((e) => { rankBusy = false; H.rankSay((e.info && e.info.message) || '지금은 못 가. 잠깐 뒤에 다시!', 'bow'); H.rankRender(); });
  };
  H.rankRender = function () {
    const n = TG.net; if (!n || !n.on || !H.rankPick) return;
    const logged = n.active(), me = n.me;
    H.show(H.rankLogin, !logged); H.show(H.rankMig, logged && !!n.canMigrate); H.show(H.rankNick, logged && !n.canMigrate && !!(me && me.needNick));
    if (!logged && H.rankLoginRender) H.rankLoginRender();
    if (!logged) H.rankSay(n.googleReady && n.googleReady() || (n.info && n.info.dev) ? '순위판에 오르려면 로그인이 필요해! 14세 미만은 보호자 계정으로 해 줘~' : '로그인은 아직 준비 중이야. 지금은 이 기기 저장으로 놀 수 있어!', 'basic');
    else if (n.canMigrate) H.rankSay('이 기기 카드·톱니를 계정으로 옮길까? 한 번만 할 수 있어!', 'smile');
    else if (me && me.needNick) H.rankSay('닉네임을 정해 줘! 실제 이름·전화번호는 쓰지 마~', 'smile');
    // 오늘의 3던전 + 남은 횟수 + 가기
    const rk = (me && me.rank) || (n.info && n.info.rank) || null;
    if (rk && H.rankToday) {
      let h = '<div class="rkHead"><b>오늘의 3던전</b><small>' + rk.date + ' · ' + TG.LEVELS[rk.lv].name + ' 단계 · 던전마다 하루 ' + ((n.info && n.info.rank && n.info.rank.triesPerDun) || 5) + '번</small></div><div class="rkDuns">';
      rk.duns.forEach((id, i) => { const d = TG.DUNGEONS[id]; const left = rk.tries ? rk.tries[id] : null; h += '<button type="button" class="dunB rkD' + (logged && left === 0 ? ' lock' : '') + '" data-dun="' + id + '" style="--dc:' + d.color + '"><i></i><span class="tx"><b>' + (i + 1) + '. ' + d.name + '</b><small>' + d.ownerName + ' 던전' + (left == null ? '' : ' · 남은 ' + left + '번') + '</small></span></button>'; });
      H.rankToday.innerHTML = h + '</div>';
      { const RL = TG.relay, left = RL && RL.left ? RL.left() : null, box = $('rankRelay'); // 11-28 3던전 이어 달리기(js/relay.js) — 한 번에 던전마다 1번씩 씀 · 기간 탭 줄 오른쪽
        if (box) box.innerHTML = RL && RL.start ? '<div class="rkRelay"><button type="button" id="rkRelayBtn" class="bub yel' + (logged && left === 0 ? ' off' : '') + '"><span class="ol">3던전 이어 달리기 · 약 10분</span></button><small>' + (!logged ? '로그인하면 할 수 있어' : left == null ? '' : left > 0 ? '오늘 ' + left + '번 더 · 던전 사이 5초 쉼' : '오늘은 다 했어 · 내일 06시에 새 3던전') + '</small></div>' : ''; }
      { const rb = $('rkRelayBtn'); if (rb) rb.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.1); if (!logged) { H.rankSay('먼저 로그인해 줘!', 'ok'); return; } if (me && me.needNick) { H.rankSay('닉네임 먼저!', 'ok'); return; } if (rb.classList.contains('off')) { H.rankSay('오늘 이어 달리기는 다 했어! 내일 06시에 또 하자~', 'ok'); return; } if (!TG.relay.start()) H.rankSay('지금은 못 가. 잠깐 뒤에 다시!', 'bow'); }); }
      H.rankToday.querySelectorAll('.rkD').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); if (!logged) { H.rankSay('먼저 로그인해 줘!', 'ok'); return; } if (me && me.needNick) { H.rankSay('닉네임 먼저!', 'ok'); return; } if (b.classList.contains('lock')) { H.rankSay('이 던전은 오늘 다 했어! 내일 06시에 또 하자~', 'ok'); return; } H.rankGo(b.dataset.dun); }));
    }
    H.rankTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.p === rankPeriod));
    H.rankList.innerHTML = '<div class="rkEmpty">불러오는 중…</div>'; H.rankMine.textContent = '';
    n.board(rankPeriod).then((j) => {
      if (!j.rows.length) { H.rankList.innerHTML = '<div class="rkEmpty">' + (rankPeriod === 'day' ? '아직 오늘 기록이 없어. 첫 번째가 돼 볼까?' : '아직 기록이 없어.') + '</div>'; }
      else H.rankList.innerHTML = j.rows.map((r) => '<div class="rkRow' + (r.me ? ' me' : '') + '"><span class="rkN">' + r.rank + '</span><span class="rkNick">' + esc(r.nick) + '<i class="rkLv">Lv.' + r.lvl + '</i>' + (r.title ? '<i class="rkT">' + esc(r.title) + '</i>' : '') + '</span><span class="rkS">' + r.score.toLocaleString('en-US') + '</span><span class="rkF">' + (r.finished ? '완주' : r.legs + '/3') + '</span></div>').join('');
      H.rankMine.textContent = j.me ? '내 순위 ' + j.me.rank + '위 · ' + j.me.score.toLocaleString('en-US') + '점' + (j.me.finished ? ' · 완주!' : '') : (logged ? (j.pending ? j.note : '아직 내 기록이 없어') : '');
      if (H.rankNote) H.rankNote.textContent = (rankPeriod === 'day' ? '오늘 = 3던전 각각 최고 점수의 합' : rankPeriod === 'week' ? '이번 주 = 월~일 7일 중 잘한 5일의 합' : '이번 달 = 매일 점수를 모두 더함') + ' · 모두 표준 수치 + 카드 능력치(합계 상한) · 레벨 효과 없음 · 보상은 ' + (rankPeriod === 'day' ? '다음 날' : rankPeriod === 'week' ? '월요일' : '1일') + ' 06시';
    }).catch(() => { H.rankList.innerHTML = '<div class="rkEmpty">순위판을 못 불러왔어. 잠깐 뒤에 다시!</div>'; });
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 06시 보상 선물함(서버 inbox) — 광장 쎌 말풍선 한 번
  H.rankGift = function (inbox) {
    const g = inbox[inbox.length - 1]; if (!g) return;
    const t = (g.title ? '칭호 「' + g.title + '」! ' : '') + (g.cards && g.cards.length ? '카드 ' + g.cards.length + '장! ' : '') + (g.gear ? '톱니도! ' : '');
    const tx = $('sselTitleTxt'), box = $('sselTitle'); if (tx) { tx.textContent = '선물 도착! ' + t + '순위판을 확인해 봐~'; if (box) H.sselFace(box, 'cheer', true); }
  };
  // 결과 화면: 서버 판은 「확인 중」 → 검산 뒤 받은 것(톱니·카드·점수)으로 갱신
  H.netPending = function (run, msg) { if (!H.rNet) return; H.show(H.rNet, true); H.rNet.textContent = msg || '기록 확인 중이야, 곧 올라갈 거야~'; };
  H.netResult = function (r) {
    if (!H.rNet || !H.lastRes) return;
    const R = H.lastRes;
    if (!R.net || (r.id && R.net.runId && r.id !== R.net.runId)) return; // 11-28 지금 결과 화면의 판이 아니면(이어 달리기 앞 다리·지난 판) 덮지 않음
    R.net.status = r.status;
    if (r.status === 'offline') { H.show(H.rNet, true); H.rNet.textContent = '보내지 못함 · 연결되면 기록을 보낼게~'; return; } // 11-28 검토수정 7: 제출 실패 = 「보내지 못함」(연결되면 net.js 가 다시 보냄)
    if (r.status === 'pending') { H.show(H.rNet, true); H.rNet.textContent = '기록 확인 중이야, 곧 올라갈 거야~'; return; } // 다시 보내기 성공 → 확인 중
    if (r.status === 'verified') {
      const rw = r.reward || {};
      if (R.net && R.net.mode === 'rank') { // 11-28 끝까지 모드: 점수 세어 올라감 + 다리 톱니 톡
        const W = TG.W, g = rw.gear && W ? '<span class="rnGear">' + W.html(rw.gear, 20) + '</span>' : '';
        H.rNet.innerHTML = r.score ? '확인 끝! <b class="rnScore" data-to="' + (r.score | 0) + '">0</b>점 — 순위판에 올라갔어! ' + g : '쓰러졌지만 톱니는 챙겼어! ' + g;
        H.rewardAnim(H.rNet);
      } else { H.rNet.textContent = '확인 끝! 받은 것이 들어왔어~'; R.gear = rw.gear || null; R.card = rw.card || null; R.fall = rw.fall || null; if (rw.stamp) R.stamp = Object.assign(R.stamp || {}, rw.stamp, { nextName: rw.stamp.next ? TG.LEVELS[rw.stamp.next].name : null }); H.renderReward(R); H.rewardAnim(); }
    } else H.rNet.textContent = '이 기록은 올릴 수 없었어. 다음 판에 또 해 보자!';
  };
  // 11-28 서버 보상 받는 애니(결과 화면): 줄마다 차례로 톡 튀어 들어옴(0.22초 간격) · 톱니 ×N·점수는 0부터 세어 올라감 · 카드는 그 차례에 뒤집힘 · 줄마다 「톡」 소리.
  //   그림·소리만(받은 값은 서버가 준 그대로). el 을 주면 그 안만(끝까지 모드 rNet). 돌려줌 = 움직인 줄 수
  H.rewardAnim = function (el) {
    const rows = el ? [el] : [].concat(Array.from(H.rGear ? H.rGear.querySelectorAll('.gl') : []), Array.from(H.rCard && !H.rCard.classList.contains('hide') ? H.rCard.querySelectorAll('.rcOne, .capped') : []));
    rows.forEach((row, i) => {
      const d = 0.12 + i * 0.22; row.classList.remove('netIn'); void row.offsetWidth; row.style.setProperty('--nd', d.toFixed(2) + 's'); row.classList.add('netIn');
      setTimeout(() => { try { TG.A.play('sfx_pick', { rate: 1 + Math.min(i, 6) * 0.12, gain: 0.7 }); } catch (e) { /* 무시 */ } }, d * 1000);
      row.querySelectorAll('.gw b, .rnScore').forEach((b) => { const to = b.dataset.to != null ? +b.dataset.to : +(String(b.textContent).replace(/[^0-9]/g, '') || 0), pre = b.classList.contains('rnScore') ? '' : '×'; b.dataset.to = to; countUp(b, to, pre, d * 1000, b.classList.contains('rnScore') ? 900 : 600); });
    });
    if (H.result) { const p = H.result.querySelector('.panel'); if (p) { p.classList.remove('netGot'); void p.offsetWidth; p.classList.add('netGot'); } }
    return rows.length;
  };
  function countUp(b, to, pre, delay, dur) {
    b.textContent = pre + '0'; const t0 = performance.now() + delay;
    const step = (now) => { const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3); b.textContent = pre + Math.round(to * e).toLocaleString('en-US'); if (k < 1 && b.isConnected) requestAnimationFrame(step); else b.textContent = pre + to.toLocaleString('en-US'); };
    requestAnimationFrame(step);
  }

  H.colOpen = function (artist) {
    if (!H.title || H.title.classList.contains('hide') || !TG.K) return false;
    if (artist && TG.K.byId[artist]) colArtist = artist;
    H.colRender(); H.show(H.colPick, true); return true;
  };
  H.colClose_ = function () { H.cardClose(); H.show(H.colPick, false); H.hubRefresh(hubTut, hubBack); };
  H.colRender = function () {
    const K = TG.K; if (!K) return;
    H.colTotal.textContent = K.total() + ' / ' + K.TOTAL.toLocaleString('en-US');
    // 장착 3칸 + 능력치 합계
    const b = K.bonusPct(); let h = '<div class="eqSlots">';
    for (let i = 0; i < 3; i++) { const id = K.data.eq[i]; h += '<button type="button" class="eqSlot' + (id ? '' : ' empty') + '" data-slot="' + i + '">' + (id ? K.art(id, K.card(id).g, 30) : '<span class="eqPlus">+</span>') + '<small>' + (id ? K.EFFECTS[K.effOf(id)].name + ' ' + pctTx(K.cardPct(id)) : '빈 칸 ' + (i + 1)) + '</small></button>'; }
    h += '</div><div class="eqSum">';
    const parts = K.EFFECTS.filter((e) => b[e.id] > 0).map((e) => '<span class="eqP">' + K.effIcon(K.EFFECTS.indexOf(e), 16) + e.stat + ' ' + pctTx(b[e.id]) + '</span>');
    h += (parts.length ? parts.join('') : '<span class="eqP dim">장착한 카드가 없어요 — 칸을 눌러 카드를 끼워요</span>') + '<span class="eqCap">합계 ' + pctTx(b.total) + ' / 상한 ' + b.cap.total + '%' + (b.hasU ? ' (유니크)' : '') + '</span></div>';
    H.colEq.innerHTML = h;
    H.colEq.querySelectorAll('.eqSlot').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); const id = K.data.eq[el.dataset.slot | 0]; if (id) H.cardOpen(id); else { H.colMsg('도감에서 카드를 누르고 「장착」을 골라요'); } }));
    // 아티스트 탭 13
    H.colTabs.innerHTML = '';
    K.ARTISTS.forEach((a) => { const t = document.createElement('button'); t.type = 'button'; t.className = 'colTab' + (a.id === colArtist ? ' on' : ''); t.dataset.artist = a.id; t.style.setProperty('--ac', a.col);
      const n = K.count(a.id); t.innerHTML = '<i></i><b></b><small></small>'; t.querySelector('b').textContent = a.name; t.querySelector('small').textContent = n + '/' + K.PER + (K.data.u[a.id] ? ' ★' : '');
      t.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); colArtist = a.id; H.colRender(); }); H.colTabs.appendChild(t); });
    // 세트 10 / 30 / 80
    const a = K.byId[colArtist], si = K.setInfo(colArtist), ce = K.EFFECTS.find((e) => e.id === a.set.eff);
    H.colSet.innerHTML = '<span class="setN">' + a.name + ' 카드 <b>' + si.n + '</b> / ' + K.PER + '</span>' +
      '<span class="setP' + (si.fan ? ' on' : '') + '">' + K.SETS[0] + '장 칭호 「' + a.name + ' 팬」' + (si.fan ? ' ✓' : '') + '</span>' +
      '<span class="setP' + (si.cheer ? ' on' : '') + '">' + K.SETS[1] + '장 응원 ' + ce.stat + ' +' + a.set.pct + '%' + (si.cheer ? ' ✓ 켜짐' : '') + '</span>' +
      '<span class="setP' + (si.full ? ' on' : '') + '">' + K.SETS[2] + '장 도감 완성' + (si.full ? ' ✓' : '') + '</span>';
    // 80칸(의상 4줄 × 배경 4 × 효과 5) + 유니크 별 칸 — 칸은 작은 div(효과 아이콘만, 그림은 상세에서) → 아이폰에서 끊김 없이
    let g = '';
    for (let o = 0; o < K.N_OUT; o++) {
      g += '<div class="colRowL"><span class="colOut">' + K.OUTFITS[o] + '</span>';
      for (let p = 0; p < K.N_PLACE; p++) { g += '<span class="colGrp" title="' + K.PLACES[p].name + '">';
        for (let e = 0; e < K.N_EFF; e++) { const idx = o * 20 + p * 5 + e, id = K.cid(colArtist, idx), c = K.data.c[id];
          const F = K.artFiles(id); // 11-25 카드 그림: 칸 = 배경 작은 그림(CSS) + 캐릭터 작은 그림(img lazy, 주민은 실루엣 점) + 효과 아이콘 귀퉁이
          g += '<button type="button" class="colCell p' + p + (c ? ' own g' + c.g : ' lock') + (K.slotOf(id) >= 0 ? ' eq' : '') + '" data-id="' + id + '" aria-label="' + (c ? K.name(id) : '아직 없는 칸') + '">' + (F && F.chS ? '<img class="ct" loading="lazy" decoding="async" alt="" src="' + F.chS + '">' : '<i class="cs" style="--ac:' + K.byId[colArtist].col + '"></i>') + K.effIcon(e) + (c && c.n > 1 ? '<i class="cn">' + c.n + '</i>' : '') + '</button>'; }
        g += '</span>'; }
      if (o === 0) g += '<button type="button" class="colCell uni' + (K.data.u[colArtist] ? ' own' : ' lock') + (K.slotOf(K.uid(colArtist)) >= 0 ? ' eq' : '') + '" data-id="' + K.uid(colArtist) + '" aria-label="유니크 칸"><b>★</b></button>';
      g += '</div>';
    }
    H.colGrid.innerHTML = g;
    H.colGrid.querySelectorAll('.colCell').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.0); H.cardOpen(el.dataset.id); }));
    H.colNote.textContent = K_note();
  };
  let colMsgTO = null;
  H.colMsg = function (txt) { const n = H.colNote; if (!n) return; const keep = K_note(); n.textContent = txt; n.classList.add('flash'); clearTimeout(colMsgTO); colMsgTO = setTimeout(() => { n.classList.remove('flash'); n.textContent = keep; }, 1800); };
  const K_note = () => { const K = TG.K; return K.probText() + ' · 던전을 깨면 그 던전 주인 카드 1장(하루 ' + K.DAY_MAX + '장) · 같은 카드 ' + K.SWAP_N + '장 → 새 카드로 바꾸기 · 1등급 톱니 ' + K.UP_COST.slice(1).join('/') + '개로 등급 올리기 · 유니크는 80칸 밖(완성 조건 X)'; };
  // 카드 1장 상세
  H.cardOpen = function (id) {
    const K = TG.K; if (!K || !id) return false; const s = K.split(id); if (!K.byId[s.artist]) return false;
    cvId = id; H.cardRender(); H.show(H.cardView, true); return true;
  };
  H.cardClose = function () { cvId = null; H.show(H.cardView, false); if (H.colPick && !H.colPick.classList.contains('hide')) H.colRender(); };
  H.cardRender = function (msg) {
    const K = TG.K, id = cvId; if (!K || !id) return;
    const s = K.split(id), a = K.byId[s.artist], c = K.card(id), has = !!c, eff = K.EFFECTS[K.effOf(id)], W = TG.W;
    H.cvArt.innerHTML = K.art(id, has ? c.g : 0, 120);
    H.cvName.textContent = has ? K.name(id) : (s.idx === 'U' ? a.name + ' 유니크 · 아직 없어요' : '아직 없는 칸 · ' + a.name + ' · ' + K.OUTFITS[K.parts(s.idx).out] + ' · ' + K.PLACES[K.parts(s.idx).place].name);
    let info = '';
    const UD0 = TG.U && TG.U.DEFS[s.artist]; // 11-25 유니크 ★(js/unique.js): 연출 이름·한 줄·확률 글
    const UDc = UD0 && TG.U.defFor ? TG.U.defFor(s.artist, TG.U.altOf(s.artist)) : UD0; // 11-26 고른 연출(세포키즈 출동!)의 이름·한 줄로
    const UD = UD0 ? Object.assign({}, UDc, { alt: UD0.alt, name: UDc.name, desc: UDc.desc }) : UD0;
    if (has) { const G = c.unique ? K.UNIQUE : K.GRADES[c.g];
      info = '<span class="cvEff">' + K.effIcon(K.effOf(id), 18) + eff.name + ' · ' + eff.stat + ' <b>' + pctTx(K.cardPct(id)) + '</b></span><span class="cvG" style="--gc:' + G.col + '">' + (c.unique ? '★ 유니크' : '틀 ' + G.name) + '</span>' + (!c.unique ? '<span class="cvN">가진 수 ×' + c.n + '</span>' : (UD ? '<span class="cvN">1판 1번 ★ 「' + UD.name + '」 — ' + a.name + '(으)로 할 때 큰 소리 버튼 위 별 버튼</span><span class="cvN uqDesc">' + UD.desc + '</span>' : '<span class="cvN">1판 1번 큰 소리는 곧</span>') + '<span class="cvN uqProb">확률 ' + K.PROB[4] + '%, 보장 없음(천장 없음) · 도감 완성 조건 밖</span>'); }
    else if (s.idx === 'U') info = '<span class="cvEff">' + K.effIcon(K.effOf(id), 18) + eff.name + ' · ' + eff.stat + '</span>' + (UD ? '<span class="cvN">1판 1번 ★ 「' + UD.name + '」</span>' : '') + '<span class="cvN uqProb">확률 ' + K.PROB[4] + '%, 보장 없음(천장 없음) · ' + (a.dun && TG.DUNGEONS[a.dun] ? '「' + TG.DUNGEONS[a.dun].name + '」에서만' : a.name + ' 던전에서만') + ' · 도감 완성 조건 밖</span>';
    else info = '<span class="cvEff">' + K.effIcon(K.effOf(id), 18) + eff.name + ' · ' + eff.stat + '</span><span class="cvN">' + (a.dun ? '「' + (TG.DUNGEONS[a.dun] ? TG.DUNGEONS[a.dun].name : a.name + ' 던전') + '」을 깨면 받을 수 있어요' : a.name + ' 던전은 곧 열려요 · 지금은 연습 던전에서 가끔') + '</span>';
    H.cvInfo.innerHTML = info;
    // 장착 칸 3개
    let sl = '';
    if (has) { sl = '<span class="cvL">장착</span>'; for (let i = 0; i < 3; i++) { const cur = K.data.eq[i], mine = cur === id; sl += '<button type="button" class="cvSlot' + (mine ? ' on' : cur ? ' used' : '') + '" data-slot="' + i + '">' + (mine ? '칸 ' + (i + 1) + ' ✓' : cur ? '칸 ' + (i + 1) + ' 바꾸기' : '칸 ' + (i + 1) + ' 끼우기') + '</button>'; }
      if (K.slotOf(id) >= 0) sl += '<button type="button" class="cvSlot off" data-slot="-1">빼기</button>'; }
    H.cvSlots.innerHTML = sl;
    H.cvSlots.querySelectorAll('.cvSlot').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); TG.A.ui(1.2); const sidx = el.dataset.slot | 0; if (sidx < 0) { K.equip(K.slotOf(id), null); H.cardRender('뺐어요'); } else { K.equip(sidx, id); H.cardRender('칸 ' + (sidx + 1) + '에 끼웠어요 — 다음 판부터'); } }));
    // 올리기 · 바꾸기
    let bt = '';
    if (has && !c.unique) {
      const cost = K.upCost(id), can = K.canUp(id);
      bt += '<button type="button" class="cvBtn up' + (cost && can ? '' : ' off') + '" ' + (cost && can ? '' : 'disabled') + '>' + (cost ? '등급 올리기 ' + (W ? W.icon(1, 18) : '') + '×' + cost + (W ? ' <small>(가진 ' + W.data.g[1] + ')</small>' : '') : '최고 등급(4단)') + '</button>';
      bt += '<button type="button" class="cvBtn swap' + (K.canSwap(id) ? '' : ' off') + '" ' + (K.canSwap(id) ? '' : 'disabled') + '>같은 카드 ' + K.SWAP_N + '장 → 새 카드로 바꾸기 <small>(' + c.n + '/' + K.SWAP_N + ')</small></button>';
    }
    H.cvBtns.innerHTML = bt;
    const up = H.cvBtns.querySelector('.up'), sw = H.cvBtns.querySelector('.swap');
    if (up) up.addEventListener('click', (e) => { e.stopPropagation(); if (K.upgrade(id)) { TG.A.ui(1.4); H.cardRender('틀 색이 올랐어요! ' + K.GRADES[K.card(id).g].name); const ar = H.cvArt.querySelector('svg'); if (ar) { ar.classList.add('pop'); } } });
    if (sw) sw.addEventListener('click', (e) => { e.stopPropagation(); const got = K.swap(id); if (got) { TG.A.ui(1.4); cvId = got.id; H.cardRender((got.isNew ? '새 카드! ' : got.up ? '같은 카드 — 틀 색이 올랐어요! ' : '같은 카드 ×' + got.n + ' ') + K.name(got.id)); } });
    H.cvMsg.textContent = msg || ''; H.cvMsg.classList.toggle('hide', !msg);
    if (c && c.unique && UD && UD.alt) { // 11-19 세포 한 카드 두 연출: 장착 때 고름 — 11-26 2번째 「세포키즈 출동!」 들어옴(js/unique.js U.ALT). 고른 쪽 ✓(못 누름), 다른 쪽을 누르면 바뀜(저장 K.data.alt, 판 안에서는 못 바꿈 — 도감은 타이틀에서만 열림)
      const cur = TG.U && TG.U.altOf ? TG.U.altOf(c.artist) : 'power', ready = !!UD.alt.ready;
      const mk = (key, name, on, can, note) => '<button type="button" class="cvBtn uqPick ' + (on ? 'on' : 'off') + '" data-key="' + key + '"' + (on || !can ? ' disabled' : '') + '>「' + name + '」' + (on ? ' ✓' : '') + (note ? ' <small>' + note + '</small>' : '') + '</button>';
      H.cvBtns.innerHTML = '<span class="cvL">연출</span>' + mk('power', UD0.name, cur !== 'kids', true, cur !== 'kids' ? '' : '누르면 바꿈') + mk('kids', UD.alt.name, cur === 'kids' && ready, ready, !ready ? UD.alt.note : cur === 'kids' ? '' : '누르면 바꿈');
      H.cvBtns.querySelectorAll('.uqPick:not([disabled])').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); if (TG.U.pick(c.artist, b.dataset.key)) { TG.A.ui(1.2); H.cardRender('연출을 「' + (b.dataset.key === 'kids' ? UD.alt.name : UD0.name) + '」로 바꿨어요'); } }));
    }
  };
  H.cuSkip = function (on) { if (H.cuSkipBtn) H.show(H.cuSkipBtn, !!on); };
  // 타이틀: 쎌이 손 흔들며 차례로 안내 (타이틀이 보이는 동안만 돎)
  let titleTO = null, titleI = 0, titleSaid = {};
  H.sselTitleStart = function () {
    clearTimeout(titleTO); titleI = 0; titleSaid = {};
    const box = $('sselTitle'), txt = $('sselTitleTxt'); if (!box || !txt) return;
    const tick = () => {
      if (H.title && !H.title.classList.contains('hide')) {
        const auto = document.body.classList.contains('atkAuto'), touch = document.body.classList.contains('touch');
        let lines = [
          hubBack ? ['cheer', '어서 와! 여기는 톱니골 광장이야!'] : ['front', '안녕! 난 쎌이야. 내가 안내할게!'],
          hubTut ? ['ok', '다음은 「' + hubNext + '」! 「던전」을 누르면 바꿀 수 있어~'] : ['wink', '여긴 톱니골 광장! 첫 던전 「방송 파이프 굴」에서 연습하자!'],
          ['smile', touch ? '왼쪽 엄지로 슝슝 움직여 봐!' : 'WASD로 슝슝 움직여 봐!'],
          auto ? ['ok', '소리 방울은 저절로! 넌 음표만 주워~'] : ['wink', touch ? '「소리」 꾹! 끌면 그쪽으로 나가지!' : '마우스 꾹! 가리키는 쪽으로 나가지!'],
          ['cheer', '준비됐지? 「시작」 눌러 봐!'],
        ];
        try { if (TG.PZ2 && TG.PZ2.active() && TG.PZ2.sselLines) lines = TG.PZ2.sselLines({ back: hubBack, tut: hubTut, next: hubNext }); } catch (e) { /* 지금 줄 그대로 */ } // 11-30 광장 새 설계(js/plaza.js): 짧은 안내 줄
        if (titleI === 0 && TG.K && TG.K.giftNew) { lines[0] = ['cheer', TG.K.betaMsg()]; TG.K.giftNew = null; } // 11-27 베타 카드 15장 받은 첫 광장: 첫 줄 한 번만
        else if (titleI === 0 && TG.W && (TG.W.data.sMig | 0) > 0) { lines[0] = ['cheer', TG.W.migMsg(TG.W.data.sMig)]; TG.W.data.sMig = 0; TG.W.save(); } // 11-30 능력 별로 옮겨 온 아이: 첫 광장 첫 줄 한 번만
        const [f, s] = lines[titleI % lines.length];
        txt.textContent = s; H.sselFace(box, f, true);
        if (!titleSaid[s] && H.sselVoice(s)) titleSaid[s] = 1;   // 11-14 목소리: 타이틀이 보이는 동안 줄마다 한 번만 (소리 켜지기 전 줄은 다음 바퀴에)
        const g = box.querySelector('.gtxt'); if (g && !replay(g, true)) { g.style.animation = 'none'; void g.offsetWidth; g.style.animation = ''; }
        titleI++;
      } else titleSaid = {};   // 타이틀을 떠나면 다음에 다시 들려줌
      titleTO = setTimeout(tick, 3200);
    };
    H._titleTick = tick;
    tick();
  };
  // 12-01 광장 아이콘 등이 쎌에게 한 줄 말하게 한 뒤: 다음 안내 줄로 넘어가기 전 ms 동안 그 말을 그대로 둠(바로 덮이지 않게)
  H.sselTitleHold = function (ms) { if (!H._titleTick) return; clearTimeout(titleTO); titleTO = setTimeout(H._titleTick, ms || 3200); };

  H.resize = function () {
    const vp = TG.vp ? TG.vp() : { w: innerWidth, h: innerHeight };
    const s = TG.clamp(Math.min(vp.h / 410, vp.w / 860), 0.78, 1.45);
    document.documentElement.style.setProperty('--s', s.toFixed(3));
    H.s = s;
    // 세로 화면 안내 (터치 기기)
    const portrait = vp.h > vp.w * 1.05;
    H.rotate.classList.toggle('hide', !(portrait && TG.isTouch));
    H.portrait = portrait && TG.isTouch;
  };

  // 큰 소리 버튼: 누른 즉시 눌림·번쩍 / 못 쓸 때(덜 참·공중) 흔들림 + 「아직!」
  let fireTO = null, denyTO = null;
  H.bigFire = function () { const b = H.btnBig; if (!b) return; b.classList.remove('fire'); void b.offsetWidth; b.classList.add('fire'); clearTimeout(fireTO); fireTO = setTimeout(() => b.classList.remove('fire'), 420); };
  H.bigDeny = function (txt) {
    const b = H.btnBig; if (!b) return;
    if (!H.bigNo) { H.bigNo = document.createElement('div'); H.bigNo.id = 'bigNo'; H.bigNo.className = 'ol'; b.appendChild(H.bigNo); }
    H.bigNo.textContent = txt;
    b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny'); clearTimeout(denyTO); denyTO = setTimeout(() => b.classList.remove('deny'), 520);
  };
  // 11-25 유니크 ★ 버튼(js/unique.js): 유니크 카드를 끼고 그 캐릭일 때만 보임 · 쓰면 회색 「다음 판에!」 · 세포 필승 모드 10초는 둘레 링이 줄어듦
  H.starSync = function (G) {
    const b = H.btnStar; if (!b) return; const q = G && G.uq;
    const show = !!(q && q.avail && q.def); H.show(b, show); if (!show) return;
    b.classList.toggle('used', !!(q.used && !q.act && !q.bonus)); b.classList.toggle('act', !!q.act); b.classList.toggle('bonus', !!q.bonus);
    const t = q.used ? (q.act || q.bonus ? q.def.name : '다음 판에!') : q.def.name;
    if (H.starLbl && H.starLbl.textContent !== t) H.starLbl.textContent = t;
    if (H.starArc) { const k = q.bonus && q.bonusDur ? Math.max(0, q.bonusT / q.bonusDur) : (q.used ? 0 : 1); H.starArc.setAttribute('stroke-dashoffset', (282.7 * (1 - k)).toFixed(1)); }
  };
  let starTO = null, starDenyTO = null;
  H.starFire = function () { const b = H.btnStar; if (!b) return; b.classList.remove('fire'); void b.offsetWidth; b.classList.add('fire'); clearTimeout(starTO); starTO = setTimeout(() => b.classList.remove('fire'), 420); };
  H.starDeny = function (txt) {
    const b = H.btnStar; if (!b) return;
    if (!H.starNo) { H.starNo = document.createElement('div'); H.starNo.id = 'starNo'; H.starNo.className = 'ol'; b.appendChild(H.starNo); }
    H.starNo.textContent = txt;
    b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny'); clearTimeout(starDenyTO); starDenyTO = setTimeout(() => b.classList.remove('deny'), 520);
  };
  // 「소리」 버튼: 누르는 동안 눌린 모습, 끌면 알맹이가 그쪽으로 살짝 따라감
  let sndOn = false, sndKx = 0, sndKy = 0;
  H.sndBtn = function (on, kx, ky) {
    const b = H.btnSnd; if (!b) return;
    if (on !== sndOn) { sndOn = on; b.classList.toggle('held', on); }
    kx = on ? kx || 0 : 0; ky = on ? ky || 0 : 0;
    if (kx !== sndKx || ky !== sndKy) { sndKx = kx; sndKy = ky; const l = Math.hypot(kx, ky), k = (l > 1 ? 1 / l : 1) * 20 * H.s; b.style.setProperty('--kx', (kx * k).toFixed(1) + 'px'); b.style.setProperty('--ky', (ky * k).toFixed(1) + 'px'); }
  };
  H.loadProg = function (k) { H.lfill.style.width = Math.round(5 + k * 95) + '%'; };
  H.show = function (el, on) { el.classList.toggle('hide', !on); };

  // 주인공 얼굴 아이콘: 모델을 따로 렌더해 캔버스로 (SEFO 는 저지 번호 딱지까지). 이름표도 여기서 맞춤
  H.makeFace = function () {
    const R = TG.R, P = TG.PL, size = 384; // 화질(갤럭시탭): 192 → 384 (태블릿에서 얼굴 아이콘이 늘어나 흐렸음)
    const hero = P.hero || TG.HEROES.sefo, hk = P.hk || 1;
    { const nt = $('nameTag'); if (nt && nt.firstChild && nt.firstChild.nodeType === 3) nt.firstChild.nodeValue = hero.name + ' '; }
    const rt = new T.WebGLRenderTarget(size, size, { samples: 4 });
    const sc = new T.Scene();
    sc.add(new T.HemisphereLight(0xffffff, 0xd9a878, 2.2));
    const dl = new T.DirectionalLight(0xffffff, 2.6); dl.position.set(-1, 2, 3); sc.add(dl);
    const parent = P.root.parent;
    const saved = { x: P.root.position.x, y: P.root.position.y, z: P.root.position.z, ry: P.root.rotation.y };
    sc.add(P.root);
    P.root.position.set(0, 0, 0); P.root.rotation.y = 0.25;
    P.root.updateMatrixWorld(true);
    const cam = new T.PerspectiveCamera(26, 1, 0.1, 50);
    const fc = hero.faceCam || [2.5, 4.48, 2.2]; cam.position.set(0.14, fc[0] * hk, fc[1] * hk); cam.lookAt(0, fc[2] * hk, 0); // 얼굴 위주 (가슴 번호는 아래 딱지로 또렷하게 다시 그림). 키가 다른 주인공은 비율대로, heroes.js faceCam 으로 조정(허조교: 철모가 커서 더 아래를 봄)
    const old = R.renderer.getRenderTarget();
    const ring = P.ring.visible; P.ring.visible = false;
    R.renderer.setRenderTarget(rt);
    R.renderer.setClearColor(0x000000, 0); R.renderer.clear();
    R.renderer.render(sc, cam);
    const buf = new Uint8Array(size * size * 4);
    R.renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);
    R.renderer.setRenderTarget(old); R.renderer.setClearColor(0x9fd7f2, 1);
    parent.add(P.root);
    P.root.position.set(saved.x, saved.y, saved.z); P.root.rotation.y = saved.ry; P.ring.visible = ring;
    rt.dispose();
    const cv = $('faceCv'), ctx = cv.getContext('2d'), img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const si = ((size - 1 - y) * size + x) * 4, di = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) img.data[di + c] = Math.min(255, Math.pow(buf[si + c] / 255, 1 / 2.2) * 255 * 1.02);
      img.data[di + 3] = buf[si + 3];
    }
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = size; tmp.getContext('2d').putImageData(img, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    { const k = cv.width / 160; ctx.drawImage(tmp, 0, 0, size, size, -6 * k, 4 * k, cv.width + 12 * k, cv.height + 12 * k); } // 캔버스를 키워도 자리는 그대로
    if (!hero.badge) return;
    // 저지 번호 딱지 「34」: 작은 초상화에서도 또렷하게 (검정 저지 + 빨간 테 + 흰 숫자)
    const W = cv.width, bw = W * 0.56, bh = W * 0.25, bx = (W - bw) / 2, by = W * 0.685, r = bh * 0.4;
    ctx.beginPath(); ctx.moveTo(bx + r, by); ctx.arcTo(bx + bw, by, bx + bw, by + bh, r); ctx.arcTo(bx + bw, by + bh, bx, by + bh, r); ctx.arcTo(bx, by + bh, bx, by, r); ctx.arcTo(bx, by, bx + bw, by, r); ctx.closePath();
    ctx.fillStyle = '#1e1e24'; ctx.fill(); ctx.lineWidth = W * 0.035; ctx.strokeStyle = '#e5352b'; ctx.stroke();
    ctx.font = '900 italic ' + Math.round(bh * 0.92) + 'px Arial Black, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; ctx.fillText(hero.badge, W / 2, by + bh * 0.54);
  };

  const pv = new T.Vector3();
  function toScreen(v) { pv.copy(v).project(TG.R.camera); return [(pv.x * 0.5 + 0.5) * TG.R.w, (-pv.y * 0.5 + 0.5) * TG.R.h]; }
  H.toScreen = toScreen;

  // 「소리 크기」 말풍선 칸
  const LIFE_SVG = '<svg viewBox="0 0 40 38"><path class="bb" d="M8 3 h24 q6 0 6 6 v14 q0 6 -6 6 h-13 l-9 8 l2 -8 h-4 q-6 0 -6 -6 v-14 q0 -6 6 -6 z"/><path class="wv" d="M15 11 q5 5 0 10 M23 8 q8 8 0 16"/></svg>';
  function drawLives(P) {
    const n = P.maxHp, sh = P.shield || 0;
    if (H.lifeN !== n || H.lifeSh !== sh) {
      H.lives.innerHTML = '';
      for (let i = 0; i < n + sh; i++) { const d = document.createElement('div'); d.className = 'lf' + (i >= n ? ' shield' : ''); d.innerHTML = LIFE_SVG; H.lives.appendChild(d); }
      H.lifeN = n; H.lifeSh = sh; H.lifeHp = -1;
    }
    if (H.lifeHp !== P.hp) {
      const ch = H.lives.children;
      for (let i = 0; i < n; i++) {
        const on = i < P.hp, was = !ch[i].classList.contains('off');
        ch[i].classList.toggle('off', !on);
        if (H.lifeHp >= 0 && was && !on) { ch[i].classList.remove('gain'); ch[i].classList.add('lost'); }
        if (H.lifeHp >= 0 && !was && on) { ch[i].classList.remove('lost'); ch[i].classList.add('gain'); }
      }
      H.lifeHp = P.hp;
    }
  }

  // 매 프레임 (그리기 쪽)
  H.update = function (dt, G) {
    const P = TG.PL;
    drawLives(P);
    H.noteN.textContent = G.notes;
    H.lvTag.textContent = 'Lv.' + G.level;
    H.xpFill.style.width = (Math.min(1, G.xp / G.xpNeed) * 100).toFixed(1) + '%';
    // 층 안개 게이지: 지금 층의 안개가 줄어듦 (시간 표시 없음)
    const b = TG.F.boss;
    const cur = G.bossStarted ? 3 : G.floor - 1;
    const left = G.bossStarted ? (b ? b.hp / b.maxHp : 0) : G.fogLeft();
    H.segs.forEach((sg, i) => {
      const done = i < cur || (i === cur && left <= 0);
      sg.classList.toggle('done', done); sg.classList.toggle('now', i === cur && !done);
      H.fogs[i].style.width = done ? '0%' : i === cur ? (left * 100).toFixed(1) + '%' : '100%';
    });
    const gk = (Math.min(3, cur) + (cur === 3 ? (1 - left) * 0.9 : 1 - left)) / 3.9;
    H.progGear.style.left = (TG.clamp(gk, 0, 1) * 100).toFixed(1) + '%';
    // 보스 막대
    H.show(H.bossBar, !!(b && b.state !== 'gather' && !b.popped));
    if (b) { // 11-24 귀여운 보스(쎄니·베리): 막대가 「물감/꽃 게이지」 — 꾸며 줄수록 차오름(체력·HP 말 X). 보통 보스는 남은 양이 줄어듦
      const cute = !!b.cute, k = cute ? 1 - b.hp / b.maxHp : b.hp / b.maxHp, w = (k * 100).toFixed(1) + '%'; H.bossFill.style.width = w; H.bossGhost.style.width = w;
      const nm = cute ? (b.gauge || '꾸미기') + ' 게이지' : '큰 침묵 안개'; // 이름은 띠로 보였으니 짧게(진행 톱니 아이콘과 안 겹치게)
      if (H.bossNameShown !== nm) { H.bossNameShown = nm; const e = H.bossBar.querySelector('.bname'); if (e) e.textContent = nm; H.bossBar.classList.toggle('cute', cute); H.bossBar.classList.toggle('tree', cute && b.variant === 'tree'); }
    }
    // 연속
    if (G.combo >= 3) {
      H.show(H.combo, true);
      if (H.comboShown !== G.combo) { H.comboN.textContent = G.combo; H.combo.classList.remove('bump'); void H.combo.offsetWidth; H.combo.classList.add('bump'); H.comboShown = G.combo; }
      H.combo.style.opacity = G.comboT < 0.5 ? (G.comboT / 0.5).toFixed(2) : '1';
    } else H.show(H.combo, false);
    // 머리 위: 둘레 링 단계 점
    P.headPos(pv);
    const [hx, hy] = toScreen(pv);
    H.overPips.style.transform = 'translate(' + hx.toFixed(1) + 'px,' + hy.toFixed(1) + 'px) translate(-50%,-50%)';
    const lv = P.charging ? P.chargeLevel : 0;
    H.overPips.classList.toggle('show', lv > 0);
    Array.from(H.overPips.children).forEach((e, i) => e.classList.toggle('on', i < lv));
    // 말풍선
    if (!H.speech.classList.contains('hide')) {
      P.headPos(pv); pv.y += 0.9;
      let [sx, sy] = toScreen(pv);
      if (document.body.classList.contains('closeup')) { sx += 130 * H.s; sy = Math.max(sy + 30 * H.s, 96 * H.s); } // 11-24 확대 연출: 머리가 화면 위쪽이라 말풍선을 머리 오른쪽 위·화면 안으로
      H.speech.style.left = sx.toFixed(1) + 'px'; H.speech.style.top = sy.toFixed(1) + 'px';
    }
    // 큰 소리 게이지 (버튼 둘레 충전 링, 다 차면 반짝)
    const g = G.gauge / 100;
    H.bigArc.setAttribute('stroke-dashoffset', (282.7 * (1 - g)).toFixed(1));
    H.btnBig.classList.toggle('ready', g >= 1);
    H.starSync(G); // 11-25 유니크 ★ 버튼(보임·쓴 뒤 회색·보너스 남은 시간 링)
    // 회색 구역
    // 회색 구역 테두리: 들어선 순간·구역에서 닿은 순간에만 0.3초 옅게 (화면이 계속 보라로 덮이지 않게). 구역 표시는 바닥 고리가 함
    const zin = !!P.inZone;
    if ((zin && !H.zWas) || (zin && P.lastHurt < 0.06)) { H.zoneVig.classList.remove('on'); void H.zoneVig.offsetWidth; H.zoneVig.classList.add('on'); }
    if (!zin) H.zoneVig.classList.remove('on');
    H.zWas = zin;
    // 뭉치·째깍이 위 작은 막대, 고치 풀림 막대
    let mi = 0;
    for (const u of TG.F.list) {
      if (mi >= H.mini.length) break;
      if (u.state !== 'live' || u.spawnT < 0.3) continue;
      const coc = u.kind === 'cocoon';
      if (!coc && u.kind !== 'clump' && u.kind !== 'tick') continue;
      if (coc && u.prog <= 0) continue;
      pv.set(u.x, u.y + (u.kind === 'clump' ? 2.7 : coc ? 3.2 : 2.4) * u.scale, u.z);
      const [mx, my] = toScreen(pv);
      if (mx < -50 || mx > TG.R.w + 50 || my < -20 || my > TG.R.h + 20) continue;
      const el = H.mini[mi++];
      el.style.display = 'block'; el.className = 'mhp' + (u.kind === 'tick' ? ' tick' : coc ? ' coc' : '');
      el.style.transform = 'translate(' + mx.toFixed(0) + 'px,' + my.toFixed(0) + 'px) translate(-50%,-50%)';
      el.firstChild.style.width = Math.max(0, (coc ? u.prog / 2 : u.hp / u.maxHp) * 100).toFixed(0) + '%';
    }
    for (; mi < H.mini.length; mi++) H.mini[mi].style.display = 'none';
    // 미니맵 (가볍게: 3프레임에 1번)
    if ((H.mapTick = (H.mapTick + 1) % 3) === 0) drawMap(G);
  };

  // 11-24 던전별 미니맵 바탕(그린트 검수): 맵 바닥 색·모양에 맞춤 — 광장 체크 / 돔 원형 코트 / 지하 복도 벽 / 거울 미로 네온 격자·벽 / 댄스홀 보라 타일 / 과수원 초록·흙길. 점·고리·주인공은 공통
  const MAPBG = {
    pipe(c, X, Z, sx, sz, W, Hh) {
      c.fillStyle = '#efdcb8'; c.fillRect(0, 0, W, Hh);
      c.fillStyle = 'rgba(217,84,63,0.35)';
      for (let i = 0; i < 20; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2 === 0) c.fillRect(X(-20 + i * 2), Z(-14 + j * 2), 2 * sx + 0.5, 2 * sz + 0.5);
      c.strokeStyle = '#c9a23a'; c.lineWidth = 4; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz);
    },
    sefo_dome(c, X, Z, sx, sz, W, Hh) { // 크림 매트 + 빨간 코트 선(테두리·가운데 원·가운데 선) + 파란 매트 2장, 둥근 돔 테두리
      c.fillStyle = '#f1e6cf'; c.fillRect(0, 0, W, Hh);
      c.fillStyle = 'rgba(90,167,217,0.5)'; [-15.5, 15.5].forEach((x) => c.fillRect(X(x - 2.2), Z(-3.6), 4.4 * sx, 7.2 * sz));
      c.strokeStyle = 'rgba(217,84,63,0.85)'; c.lineWidth = 2; c.strokeRect(X(-18.2), Z(-12.2), 36.4 * sx, 24.4 * sz);
      c.beginPath(); c.arc(X(0), Z(1), 5.2 * sx, 0, 6.3); c.stroke(); c.beginPath(); c.moveTo(X(-18.2), Z(1)); c.lineTo(X(-5.2), Z(1)); c.moveTo(X(5.2), Z(1)); c.lineTo(X(18.2), Z(1)); c.stroke();
      c.strokeStyle = '#d9543f'; c.lineWidth = 5; c.beginPath(); c.roundRect ? c.roundRect(X(-20), Z(-14), 40 * sx, 28 * sz, 14) : c.rect(X(-20), Z(-14), 40 * sx, 28 * sz); c.stroke();
    },
    gunner_camp(c, X, Z, sx, sz, W, Hh) { // 콘크리트 + 노란 차선 + 두꺼운 벽(북·동·서)·남쪽 철망
      c.fillStyle = '#a6a593'; c.fillRect(0, 0, W, Hh);
      c.strokeStyle = 'rgba(70,65,50,0.25)'; c.lineWidth = 1; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(X(-20 + i * 8), Z(-14)); c.lineTo(X(-20 + i * 8), Z(14)); c.stroke(); } for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(X(-20), Z(-14 + j * 7)); c.lineTo(X(20), Z(-14 + j * 7)); c.stroke(); }
      c.strokeStyle = 'rgba(232,200,74,0.9)'; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(X(-18), Z(1)); c.lineTo(X(18), Z(1)); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#5f6240'; c.lineWidth = 8; c.beginPath(); c.moveTo(X(-20), Z(14)); c.lineTo(X(-20), Z(-14)); c.lineTo(X(20), Z(-14)); c.lineTo(X(20), Z(14)); c.stroke();
      c.strokeStyle = '#6a6f7a'; c.lineWidth = 3; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(-20), Z(14)); c.lineTo(X(20), Z(14)); c.stroke(); c.setLineDash([]);
    },
    moshee_mirror(c, X, Z, sx, sz, W, Hh) { // 남색 + 네온 격자(시안·분홍) + 연보라 거울 벽
      c.fillStyle = '#3a3864'; c.fillRect(0, 0, W, Hh);
      c.lineWidth = 1; for (let i = 0; i <= 10; i++) { c.strokeStyle = i % 2 ? 'rgba(255,166,230,0.7)' : 'rgba(127,242,255,0.8)'; c.beginPath(); c.moveTo(X(-20 + i * 4), Z(-14)); c.lineTo(X(-20 + i * 4), Z(14)); c.stroke(); } for (let j = 0; j <= 7; j++) { c.strokeStyle = j % 2 ? 'rgba(255,166,230,0.7)' : 'rgba(127,242,255,0.8)'; c.beginPath(); c.moveTo(X(-20), Z(-14 + j * 4)); c.lineTo(X(20), Z(-14 + j * 4)); c.stroke(); }
      c.strokeStyle = 'rgba(127,242,255,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(X(0), Z(-5.2), 5 * sx, 0, 6.3); c.stroke();
      c.strokeStyle = '#d2daf6'; c.lineWidth = 5; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz);
    },
    sseni_hall(c, X, Z, sx, sz, W, Hh) { // 보라 체크 타일(켜진 타일 조금) + 금 테
      c.fillStyle = '#8a5fe0'; c.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 20; i++) for (let j = 0; j < 14; j++) { const k = (i * 7 + j * 13) % 17; c.fillStyle = (i + j) % 2 ? '#b28cff' : k === 3 ? '#ff9ccb' : k === 9 ? '#8ff4ff' : k === 14 ? '#fff0a8' : '#8a5fe0'; c.fillRect(X(-20 + i * 2), Z(-14 + j * 2), 2 * sx + 0.5, 2 * sz + 0.5); }
      c.fillStyle = 'rgba(255,244,176,0.5)'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * 6.283, r = (i % 2 ? 2.2 : 5) * sx; c.lineTo(X(0) + Math.cos(a) * r, Z(1) + Math.sin(a) * r); } c.closePath(); c.fill();
      c.strokeStyle = '#e0ae2c'; c.lineWidth = 5; c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz);
    },
    berri_orchard(c, X, Z, sx, sz, W, Hh) { // 초록 잔디 + 밝은 띠(내리막) + 흙길 + 나무 울타리
      c.fillStyle = '#8fc06b'; c.fillRect(0, 0, W, Hh);
      c.fillStyle = 'rgba(255,255,230,0.18)'; c.fillRect(0, Z(-14), W, 5 * sz); c.fillStyle = 'rgba(255,255,230,0.09)'; c.fillRect(0, Z(-7), W, 5 * sz); c.fillStyle = 'rgba(40,80,30,0.14)'; c.fillRect(0, Z(9), W, 5 * sz);
      c.strokeStyle = '#9a7250'; c.lineWidth = 2.4 * sx; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(0), Z(14)); c.quadraticCurveTo(X(-3), Z(8), X(0.5), Z(4.5)); c.quadraticCurveTo(X(3), Z(1.5), X(0), Z(-0.9)); c.stroke(); c.lineCap = 'butt';
      c.fillStyle = 'rgba(255,156,203,0.45)'; [[-15, -10], [15, -10], [-15.5, 10], [15.5, 10]].forEach(([x, z]) => { c.beginPath(); c.arc(X(x), Z(z), 3 * sx, 0, 6.3); c.fill(); });
      c.strokeStyle = '#b88a58'; c.lineWidth = 4; c.setLineDash([5, 3]); c.strokeRect(X(-20), Z(-14), 40 * sx, 28 * sz); c.setLineDash([]);
    },
  };
  H.mapStyle = 'pipe';
  function drawMap(G) {
    const c = H.mapCtx, W = 220, Hh = 154; // 화질(갤럭시탭): 캔버스는 화소 2배(440×308), 그리는 좌표는 그대로
    c.setTransform(H.map.width / W, 0, 0, H.map.height / Hh, 0, 0);
    const AR = TG.AR, sx = W / (AR.W + 2), sz = Hh / (AR.D + 2);
    const X = (x) => W / 2 + x * sx, Z = (z) => Hh / 2 + z * sz;
    { if (TG.MAPBG_RES) { Object.assign(MAPBG, TG.MAPBG_RES); TG.MAPBG_RES = null; } const id = (AR.mapId && MAPBG[AR.mapId]) ? AR.mapId : 'pipe'; H.mapStyle = id; MAPBG[id](c, X, Z, sx, sz, W, Hh); } // 11-24 던전별 미니맵 바탕(그림만) · 11-28 주민 던전 바탕은 js/maps_res.js 가 TG.MAPBG_RES 에 넣음
    // 회색 고리
    const zn = TG.F.zone;
    if (zn.on) {
      c.save(); c.fillStyle = 'rgba(94,90,122,0.55)'; c.beginPath(); c.rect(0, 0, W, Hh); c.arc(X(0), Z(0), zn.R * sx, 0, Math.PI * 2, true); c.fill('evenodd'); c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(0), Z(0), zn.R * sx, 0, Math.PI * 2); c.stroke();
    }
    // 장애물·탑
    c.fillStyle = '#8a6420';
    for (const o of AR.colliders) { if (o.r > 2 || o.kind === 'bar') continue; // 난간 점은 뺌(점이 너무 많음)
      c.beginPath(); c.arc(X(o.x), Z(o.z), Math.max(2.5, o.r * sx), 0, 6.3); c.fill(); }
    c.fillStyle = '#b8433a'; c.strokeStyle = '#1b1424'; c.lineWidth = 2;
    c.beginPath(); c.arc(X(AR.towerPos.x), Z(AR.towerPos.z), 3 * sx, 0, 6.3); c.fill(); c.stroke();
    // 안개·째깍이
    const blink = G.arrowU && ((performance.now() / 220) | 0) % 2 === 0; // 11-16 남은 안개 화살표가 켜져 있으면 남은 안개 점 깜빡임(크고 밝게)
    for (const u of TG.F.list) {
      if (u.spawnT < 0) continue;
      const fog = u.kind !== 'tick' && u.kind !== 'cocoon' && u.state === 'live';
      c.fillStyle = blink && fog ? '#fff3b0' : u.kind === 'tick' ? (u.state === 'live' ? '#2fb7a8' : '#ffd23f') : u.kind === 'cocoon' ? '#ffb347' : u.kind === 'echo' ? '#5f8de0' : '#6e6a8e';
      const r = (u.kind === 'clump' ? 4 : 3) + (blink && fog ? 3 : 0);
      c.beginPath(); c.arc(X(u.x), Z(u.z), r, 0, 6.3); c.fill();
      if (blink && fog) { c.strokeStyle = '#e5352b'; c.lineWidth = 2; c.stroke(); }
    }
    const b = TG.F.boss;
    if (b && TG.F.bossObj.group.visible) { c.fillStyle = '#5e5a7a'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(b.x), Z(b.z), 9, 0, 6.3); c.fill(); c.stroke(); }
    // 보조 캐릭터 (작은 점)
    const AS = TG.AS;
    if (AS && AS.on) { c.fillStyle = '#' + (AS.def.color | 0).toString(16).padStart(6, '0'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(AS.x), Z(AS.z), 4.5, 0, 6.3); c.fill(); c.stroke(); }
    // 주인공 (방향 삼각형, 대표색)
    const P = TG.PL;
    c.save(); c.translate(X(P.rx), Z(P.rz)); c.rotate(-P.yaw + Math.PI);
    c.fillStyle = (P.hero && P.hero.colorCss) || '#e5352b'; c.strokeStyle = '#fff'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 6); c.lineTo(-7, 6); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  // 배너
  // 12-08 던전 입장 카드: 그림 + 이름 + 단계 + 한 줄(그림만 — 규칙·기록과 무관). 그림을 못 받았으면 false(예전 띠로)
  const dunImg = {};
  H.dunPre = function (id) { if (!id || dunImg[id]) return; const im = new Image(); im.src = 'assets/img/dungeon/' + id + '.jpg'; dunImg[id] = im; };
  let cardTO = null, cardTO2 = null;
  H.showDunCard = function (d, lvTxt, sub, dur) {
    const el = document.getElementById('dunCard'); if (!el || !d) return false;
    H.dunPre(d.id); const im = dunImg[d.id]; if (!im || !im.complete || !im.naturalWidth) return false;
    el.querySelector('img').src = im.src; el.querySelector('.dcName').textContent = d.name;
    const lv = el.querySelector('.dcLv'); lv.textContent = lvTxt || ''; lv.style.display = lvTxt ? '' : 'none';
    el.querySelector('.dcSub').textContent = sub || ''; el.style.setProperty('--dc', d.color || '#e5352b');
    el.className = ''; void el.offsetWidth; el.className = 'show';
    clearTimeout(cardTO); clearTimeout(cardTO2);
    cardTO = setTimeout(() => { el.className = 'out'; }, (dur || 1.4) * 1000);
    cardTO2 = setTimeout(() => { el.className = 'hide'; }, (dur || 1.4) * 1000 + 450);
    return true;
  };
  H.hideDunCard = function () { const el = document.getElementById('dunCard'); clearTimeout(cardTO); clearTimeout(cardTO2); if (el) el.className = 'hide'; };
  let bannerTO = null;
  H.showBanner = function (text, sub, cls, dur) {
    const b = H.banner;
    b.querySelector('.inner').textContent = text;
    b.querySelector('.sub').textContent = sub || '';
    b.className = 'show ' + (cls || '');
    void b.offsetWidth;
    clearTimeout(bannerTO);
    bannerTO = setTimeout(() => b.classList.add('hide'), (dur || 2.2) * 1000);
  };
  H.countShow = function (txt, go) {
    const c = H.count;
    c.textContent = txt; c.className = 'ol show' + (go ? ' go' : '');
    void c.offsetWidth;
  };
  H.countHide = function () { H.count.className = 'ol hide'; };
  let speechTO = null;
  H.say = function (text, dur) {
    H.speech.textContent = text; H.show(H.speech, true);
    H.speech.style.animation = 'none'; void H.speech.offsetWidth; H.speech.style.animation = '';
    clearTimeout(speechTO); speechTO = setTimeout(() => H.show(H.speech, false), (dur || 1.6) * 1000);
  };

  H.showResult = function (r) {
    H.resTitle.textContent = r.clear ? '노래를 되찾았어요!' : '다음에 다시!\n모은 건 그대로예요'; // 긴 제목은 두 줄 (패널 밖으로 안 나가게)
    if (H.rStamp) { // 11-24 단계 도장: 던전 · 단계 깸 → 다음 단계 열림 · 첫 클리어 상자(글)
      const st = r.stamp; H.show(H.rStamp, !!(r.clear && r.lv && !r.tut && !r.rank && (r.dungeon !== 'pipe' || !!st))); // 11-28 대표: 끝까지 모드는 도장 줄 없음 // 베타 깃발이면 연습 던전 도장도
      if (r.clear && st) H.rStamp.textContent = r.dungeonName + ' · ' + r.lvName + ' 도장!' + (st.first && st.nextName ? ' 다음 「' + st.nextName + '」 열림' : st.first ? ' 금 도장!' : '') + (st.box && !r.gear ? '\n첫 클리어 상자: ' + st.box : ''); // 11-24 지갑 지급이 있으면 상자 내용은 아래 「받은 톱니」 줄에(아이콘) — 두 번 안 적음
      else if (r.clear) H.rStamp.textContent = r.dungeonName + ' · ' + r.lvName + ' 도장!';
    }
    H.lastRes = r; H.renderReward(r);
    if (H.rNet) { H.rNet.classList.remove('netIn'); const pn = H.result.querySelector('.panel'); if (pn) pn.classList.remove('netGot'); } // 11-28 지난 판 받는 애니 표시 지움
    if (H.rNet) { H.show(H.rNet, !!r.net); if (r.net) H.rNet.textContent = (TG.net && TG.net.say && TG.net.say.pending) || '기록 확인 중이야, 곧 올라갈 거야~'; } // 11-27 서버 판: 톱니·카드·점수는 검산 뒤(js/net.js) — 그동안 「확인 중」
    H.rTime.textContent = TG.fmtTime(r.time);
    H.rFog.textContent = r.fogs;
    H.rCombo.textContent = r.combo;
    H.rNote.textContent = r.notes;
    { const m = document.getElementById('rMode'); if (m) { m.textContent = r.atk === 'mixed' ? '자동 (일부)' : '자동'; H.show(m, r.atk === 'auto' || r.atk === 'mixed'); } } // 소리 방울 자동으로 한 판이면 표시
    H.showResult2(r);
  };
  // 받은 톱니·카드 줄(결과 화면) — 11-27 서버 판은 검산 뒤 H.netResult 가 다시 부름
  H.renderReward = function (r) {
    if (H.rGear) { // 11-24 받은 톱니(js/wallet.js payout): 판 톱니(+덤) · 첫 클리어 상자 · 오늘 판 수(8판 뒤 30%)
      const pg = r.clear ? r.gear : r.fall; H.show(H.rGear, !!pg); document.body.classList.toggle('hasGear', !!pg); // 11-25 쓰러져도 챙긴 톱니(r.fall)도 같은 줄
      if (pg && pg.fall) { const W = TG.W; H.rGear.innerHTML = '<div class="gl"><span class="gk">챙긴 톱니</span>' + W.html(pg.run) + '<span class="gtag tagFall">' + pg.reached + ' / ' + pg.of + '층 · ' + pg.pct + '%</span>' + (pg.over ? '<span class="gtag">30%</span>' : '') + '</div>' + (pg.pet === 'kkoma' && TG.PET ? '<div class="gl petGl" style="--pc:' + TG.PET.INFO.kkoma.col + '"><span class="gk">꼬마 쎌이 위로 톱니를 더 챙겼어!</span><span class="gtag tagPet">최대 ' + Math.round(W.PET_FALL * 100) + '%</span></div>' : ''); } // 11-30 꼬마 쎌 펫 위로 톱니
      else if (pg) { const W = TG.W; let h = '<div class="gl"><span class="gk">받은 톱니</span>' + W.html(pg.run) + (pg.crumb ? '<span class="gw crumb">+ 덤 ' + W.icon(1, 18) + '<b>×' + pg.crumb + '</b></span>' : '') + (pg.over ? '<span class="gtag">30%</span>' : '') + '<span class="gday' + (pg.over ? ' over' : '') + '">' + (pg.over ? '오늘 ' + pg.runs + '판째' : '오늘 ' + pg.runs + ' / ' + pg.full + '판') + '</span></div>';
        if (pg.pet && pg.petN > 0 && TG.PET) { const pi = TG.PET.INFO[pg.petId] || TG.PET.INFO.ssel; h += '<div class="gl petGl" style="--pc:' + pi.col + '"><span class="gk">' + pi.name + '이 +' + pg.petN + '개 더 챙겨 왔어!</span>' + W.html(pg.pet) + '<span class="gtag tagPet">펫 +' + Math.round(TG.W.PET_END * 100) + '%</span></div>'; } // 11-30 펫 +25%(소수 몫 모으기라 0개인 판은 줄 없음)
        if (pg.first) h += '<div class="gl"><span class="gk">오늘의 첫 던전</span>' + W.html(pg.first) + '<span class="gtag tagFirst">+' + TG.W.FIRST_BONUS + '판 몫</span></div>'; // 11-25 하루 첫 깸 보너스
        if (pg.box) h += '<div class="gl"><span class="gk">첫 클리어 상자</span>' + W.html(pg.box) + (pg.card ? '<span class="gtag tagCard">카드 1 · 곧</span>' : '') + (pg.gold ? '<span class="gtag tagGold">금 도장</span>' : '') + '</div>';
        H.rGear.innerHTML = h; }
    }
    if (H.rCard) { // 11-25 카드 1단계(js/collect.js award): 받은 카드(던전 주인 카드 · 상자 카드) 뒤집히며 등장 · 오늘 N/6장 · 상한이면 안내
      const pc = r.clear && r.card; H.show(H.rCard, !!pc); document.body.classList.toggle('hasCard', !!pc);
      if (pc) { const K = TG.K; let h = '<span class="gk">받은 카드</span>';
        pc.cards.forEach((cd) => { h += '<span class="rcOne' + (cd.isNew ? ' isNew' : '') + '"><span class="rcFlip">' + K.art(cd.id, cd.g, 22) + '</span><span class="rcTx"><b>' + K.name(cd.id) + '</b><small>' + (cd.unique ? '★ 유니크!' : cd.isNew ? '새 카드! · ' + K.GRADES[cd.g].name : cd.dupGear ? '같은 카드 → 톱니로' : cd.up ? '같은 카드 · 틀 색 ' + K.GRADES[cd.g].name + '으로!' : '같은 카드 ×' + cd.n + (cd.n >= K.SWAP_N ? ' · 바꾸기 가능' : '')) + (cd.box ? ' · 상자' : '') + '</small></span></span>'; });
        if (pc.dupGear > 0 && TG.W) h += '<span class="rcTx rcDup"><b>꼬마 쎌: 도감 80칸 다 모아서 같은 카드 → ' + TG.W.icon(1, 14) + ' 1등급 톱니 ×' + pc.dupGear + '!</b></span>'; // 11-30 꼬마 쎌 펫(80칸 다 채운 뒤 같은 카드 → 1등급 톱니 2개) 한 줄
        if (pc.capped) h += '<span class="rcTx capped"><b>오늘 카드 ' + pc.dayMax + '장 다 받았어요</b><small>내일 또 받아요 · 상자 카드는 따로</small></span>';
        h += '<span class="gday">' + ((r.atk === 'auto' || r.atk === 'mixed') ? '<i class="rcMode">' + (r.atk === 'mixed' ? '자동 (일부)' : '자동') + '</i> · ' : '') + '오늘 ' + pc.dayN + ' / ' + pc.dayMax + '장</span>'; // 카드 줄이 있으면 「자동」 꼬리표(#rMode)는 CSS 로 숨기고 여기 한 줄에
        H.rCard.innerHTML = h; }
    }
  };
  H.showResult2 = function (r) {
    const st = Array.from(H.stars.children);
    st.forEach((e) => { e.className = 'st'; });
    H.show(H.result, true);
    // 쎌: 깨면 cheer, 못 깨면 bow + 격려 → 별이 다 뜬 뒤 별 개수로 표정(1 smile · 2 ok · 3 wink)
    { const box = $('sselRes'), tx = $('sselResTxt');
      if (box && tx) {
        clearTimeout(H.resTO);
        tx.textContent = r.clear ? '해냈다! 노래가 돌아왔어!' : '괜찮아, 다음엔 꼭 될 거야!';
        H.sselFace(box, r.clear ? 'cheer' : 'bow', true);
        H.sselVoice(tx.textContent);
        H.resTO = setTimeout(() => {
          let L = { 3: ['wink', '별 세 개! 역시 내 친구지~'], 2: ['ok', '보스까지 갔잖아! 거의 다 왔어!'], 1: ['smile', '한 번 더 해 볼까? 금방 늘 거야!'] }[r.stars | 0] || ['smile', '한 번 더 해 볼까?'];
          if (r.clear && r.gear && r.gear.rest) L = ['ok', r.gear.rest]; // 11-24 하루 8판 뒤 쎌 휴식 안내(v8 ㉝) — 별 칭찬 대신
          else if (!r.clear && r.fall) L = ['ok', r.fall.say]; // 11-25 쓰러져도 챙긴 톱니(회의 1-4) 「조금만 더! 톱니는 챙겼어!」
          if (H.result.classList.contains('hide')) return;
          tx.textContent = L[1]; H.sselFace(box, L[0], true); H.sselVoice(L[1]);
          if (r.tut) H.resTO = setTimeout(() => { if (H.result.classList.contains('hide')) return; tx.textContent = '연습 끝! 「광장으로」 눌러서 톱니골 광장에 가 보자!'; H.sselFace(box, 'smile', true); }, 2600); // 11-19 튜토리얼 판
        }, 2600);
      } }
    st.forEach((e, i) => setTimeout(() => { e.classList.add('show'); if (i < r.stars) { e.classList.add('on'); TG.A.play('sfx_pick', { rate: 1 + i * 0.25, gain: 0.8 }); } }, 380 + i * 280));
  };

  // 한 줄 안내 (긴 설명창 없이 그때그때)
  H.hintSet = function (text) {
    if (H.hintCur === text) return;
    H.hintCur = text;
    if (!text) { H.show(H.hint, false); return; }
    H.hint.textContent = text; H.show(H.hint, true);
    H.hint.style.animation = 'none'; void H.hint.offsetWidth; H.hint.style.animation = '';
  };
  // 비서 쎌 말풍선 (진행자). face = 표정(basic·smile·wink·think·surprise·bow·cheer·ok·front)
  let gruntTO = null, gruntLater = null;
  // delay(초) 를 주면 그만큼 뒤에 (층 이름 띠가 사라진 뒤 — 띠와 안 겹치게)
  H.gruntSay = function (text, dur, face, delay) {
    clearTimeout(gruntLater); gruntLater = null;
    if (delay > 0) { gruntLater = setTimeout(() => { gruntLater = null; H.gruntSay(text, dur, face); }, delay * 1000); return; }
    H.gruntTxt.textContent = text; H.show(H.grunt, true);
    H.grunt.style.animation = 'none'; void H.grunt.offsetWidth; H.grunt.style.animation = '';
    H.sselFace(H.grunt, face || 'basic', true);
    H.sselVoice(text);
    clearTimeout(gruntTO); gruntTO = setTimeout(() => H.show(H.grunt, false), (dur || 2.5) * 1000);
  };
  H.gruntHide = function () { clearTimeout(gruntTO); clearTimeout(gruntLater); gruntLater = null; H.show(H.grunt, false); if (TG.SV) TG.SV.stop(); };

  // 리믹스 카드 3장 (큰 그림 + 두 단어 이하). onPick(번호)
  H.showCards = function (opts, onPick, reroll) { // reroll = { left, onReroll } (11-18 다시 뽑기: 한 판 2번, 0이면 회색)
    const C = TG.C;
    H.cardRow.innerHTML = '';
    H.onReroll = reroll ? reroll.onReroll : null; H.setReroll(reroll ? reroll.left : 0);
    opts.forEach((id, i) => {
      const d = C.byId[id], lv = C.lv(id);
      const b = document.createElement('button'); b.className = 'card'; b.style.setProperty('--cc', d.col);
      const cv = document.createElement('canvas'); cv.width = cv.height = 320; C.icon(id, cv); b.appendChild(cv);
      const tag = document.createElement('div'); tag.className = 'ctag'; tag.textContent = d.tag ? 'with ' + d.tag : ''; b.appendChild(tag);
      const nm = document.createElement('div'); nm.className = 'cname' + (d.name.replace(/\s/g, '').length >= 6 ? ' long' : ''); nm.textContent = d.name; b.appendChild(nm); // 11-18: 긴 이름(호루라기 두 번·마라카스 샤카·다시 일어나기)은 글자 조금 작게
      const pp = document.createElement('div'); pp.className = 'pips';
      for (let k = 0; k < C.maxOf(id); k++) { const p = document.createElement('i'); if (k < lv) p.className = 'on'; else if (k === lv) p.className = 'new'; pp.appendChild(p); }
      b.appendChild(pp);
      const key = document.createElement('div'); key.className = 'k'; key.textContent = String(i + 1); b.appendChild(key);
      b.addEventListener('click', (e) => { e.stopPropagation(); onPick(i); });
      H.cardRow.appendChild(b);
    });
    H.show(H.cards, true);
    document.body.classList.add('cardsOpen'); // 카드가 떠 있는 동안 떠 있는 글자·안내 줄을 숨김 (카드 뒤로 비치지 않게)
  };
  H.setReroll = function (left) { H.rerollBtn.querySelector('span').textContent = '다시 뽑기 (' + Math.max(0, left | 0) + ')'; H.rerollBtn.classList.toggle('off', !(left > 0)); H.rerollBtn.disabled = !(left > 0); };
  H.reviveCount = function (n) { if (n == null) { H.reviveCnt.classList.add('hide'); return; } H.reviveCnt.classList.remove('hide'); H.reviveCnt.innerHTML = ''; H.reviveCnt.appendChild(document.createTextNode(String(n))); const s = document.createElement('small'); s.textContent = '다시 일어나요!'; H.reviveCnt.appendChild(s); };
  // 11-18 내 리믹스 카드 목록: data = { hero: {name, shot, big}, cards: [{id, name, lv, max, desc}] }
  H.showSkills = function (data) {
    const C = TG.C;
    H.skHero.textContent = data.hero.name + ' · 소리 「' + data.hero.shot + '」 · 큰 소리 「' + data.hero.big + '」';
    H.skList.innerHTML = '';
    if (!data.cards.length) { const e = document.createElement('div'); e.className = 'skEmpty ol'; e.textContent = '아직 고른 카드가 없어요'; H.skList.appendChild(e); }
    data.cards.forEach((c) => {
      const row = document.createElement('div'); row.className = 'skRow';
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; C.icon(c.id, cv); row.appendChild(cv);
      const tx = document.createElement('div'); tx.className = 'skTxt';
      const nm = document.createElement('div'); nm.className = 'skName'; nm.textContent = c.name + ' ' + c.lv + '단';
      const pp = document.createElement('span'); pp.className = 'pips'; for (let k = 0; k < c.max; k++) { const i = document.createElement('i'); if (k < c.lv) i.className = 'on'; pp.appendChild(i); } nm.appendChild(pp);
      const ds = document.createElement('div'); ds.className = 'skDesc'; ds.textContent = c.desc;
      tx.appendChild(nm); tx.appendChild(ds); row.appendChild(tx); H.skList.appendChild(row);
    });
    H.show(H.skills, true); H.skills.scrollTop = 0; document.body.classList.add('skillsOpen');
  };
  H.hideSkills = function () { H.show(H.skills, false); document.body.classList.remove('skillsOpen'); };
  H.markCard = function (i) { const b = H.cardRow.children[i]; if (b) b.classList.add('pick'); };
  H.hideCards = function () { H.show(H.cards, false); document.body.classList.remove('cardsOpen'); };

  // 쉼터 3택1 (회복·보호 방울·음표 선물). onPick(번호)
  H.showShelter = function (opts, onPick) {
    H.shelter.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'sc';
      const cv = document.createElement('canvas'); cv.width = cv.height = 160; TG.C.icon(o.icon, cv); b.appendChild(cv);
      const t = document.createElement('span'); t.textContent = o.name; b.appendChild(t);
      const key = document.createElement('span'); key.className = 'k'; key.textContent = String(i + 1); b.appendChild(key);
      b.addEventListener('click', (e) => { e.stopPropagation(); onPick(i); });
      H.shelter.appendChild(b);
    });
    H.show(H.shelter, true);
  };
  H.markShelter = function (i) { const b = H.shelter.children[i]; if (b) b.classList.add('pick'); };
  H.hideShelter = function () { H.show(H.shelter, false); };

  // 화면에 보이는 글 모으기 (문구 규칙 시험용)
  H.allText = function () { return document.getElementById('ui').innerText; };

  // 스틱 표시
  // 남은 안개 방향 화살표(11-16): 화면 자리(px)·방향(라디안, 화면 x축 기준). 그림(svg)은 위를 보고 있어 +90°
  H.arrowAt = function (x, y, ang) {
    const a = document.getElementById('fogArrow'); if (!a) return;
    a.classList.remove('hide');
    a.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) rotate(' + (ang * 180 / Math.PI + 90).toFixed(1) + 'deg)';
  };
  H.arrowHide = function () { const a = document.getElementById('fogArrow'); if (a) a.classList.add('hide'); };
  H.stickAt = function (x, y, kx, ky, active) {
    H.stickBase.style.left = x + 'px'; H.stickBase.style.top = y + 'px';
    H.stickKnob.style.left = (x + kx) + 'px'; H.stickKnob.style.top = (y + ky) + 'px';
    H.stick.classList.toggle('idle', !active);
  };
})();
