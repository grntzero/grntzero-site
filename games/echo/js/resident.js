/* 에코 제로 — 주민 던전 주인 3D (2026-11-28 주민던전): 포이·로키·킬라톤은 플레이 캐릭터가 아니라 던전 주인 → 입구에서 반기고(손 흔듦) 끝 확대 때 옆에서 같이 환호.
   · 그림만: 규칙·난수(TG.sr)·기록과 무관(꾸밈 난수 TG.fr 만). 충돌 없음(서 있는 자리는 맨홀 옆 빈 자리).
   · 모델 = js/pack_hero_<id>.js(묶음 나누기, 주인공과 같은 24뼈 + 옛 SEFO 동작 9개). 묶음이 없거나 못 풀면 2D 초상(hud.js H.resSay)만 나옴
   · 키: 어른 주민 2.75(허조교 2.78·모쉬 2.7 과 같은 무리, 2.4등신 — 주민던전_20261128/3D/라인업_3D_비교.png) */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const RS = (TG.RES = { on: false, id: null, mode: null, t: 0, ready: {}, vis: null });
  const HEIGHT = { poy: 2.75, loki: 2.75, killaton: 2.62, // 킬라톤은 3D 머리가 작게 나와(2.71등신) 머리 1.15배 + 키를 낮춰 같은 키로(세포 0.82 때와 같은 방식, 3D_기록.md)
    // 12-06 주민 5명(주민5명_20261202/3D/<ID>/소품마감/<id>_game_final.glb — 깃발·보드는 GLB 안 뼈 자식 소품). 측정 = 주민5던전_20261206 기록(정면 직교 렌더, 같은 자로 POY 2.44·허조교 2.38)
    rogun: 2.68,     // 3D 머리 작음(2.58등신) → 머리 1.08배(2.46) + 키 낮춰 같은 겉키(bbox 3.39 → 3.30)
    annaconda: 2.75, // 긴 머리 포함 2.50등신 — 그대로
    haena: 2.93,     // 12-06 수정2(대표: 머리 장식 포함으로 재서 얼굴이 작아 보임) — 톱니 원반을 뺀 순수 머리(머리카락 위~턱)로 다시 잼: 원반 뺀 겉키 3.02(다른 어른 3.29)·2.66등신·얼굴 폭 0.85 → 머리 1.06배 + 키 2.93 = 원반 뺀 겉키 3.29·2.56등신(ANNACONDA 2.61·POY 2.52·WOAD 2.55 무리)·얼굴 폭 0.94(ANNACONDA 1.00). 원반은 머리 뼈에 같이 묶여 있어 같이 1.06배 · 원반 포함 겉키 3.60(장식이라 키 맞춤에서 뺌) · 측정 = 주민5명_20261202/던전5개_기록.md 수정2 절
    deta: 2.88,      // 모히칸 낮춰 bbox 3.14(다른 사람 3.30) → 2.88 로 겉키 맞춤(모히칸 포함 2.31등신, 몸 Head 뼈 높이 1.96 = 허조교 1.98·POY 2.02 무리)
    woad: 2.75 };    // 머리 숱 포함 2.44등신(= POY) — 그대로
  const HEADS = { killaton: 1.15, rogun: 1.08, haena: 1.06 };
  // 손 소품(3D 모델에 없음 → 코드 도형으로): 포이 은색 다이얼(왼손) · 로키 금 마이크(오른손) · 킬라톤 LP(왼손). 뼈 자식(모델 단위 — 키 1 기준)
  function prop(id) {
    const R = TG.R, g = new T.Group();
    const M = (c, o) => R.toon(Object.assign({ color: c, rim: 0.5, spec: 0.5, gain: 1.1 }, o || {}));
    if (id === 'poy') { const d = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.022, 20), M(0xdfe4ec)); d.rotation.z = Math.PI / 2; const k = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.03, 10), M(0x5fe08a)); k.rotation.z = Math.PI / 2; k.position.x = -0.018; g.add(d, k); }
    else if (id === 'loki') { const h = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 0.11, 10), M(0xe0ae2c)); h.position.y = -0.02; const b = new T.Mesh(new T.SphereGeometry(0.028, 12, 9), M(0xf2c84b, { spec: 0.7 })); b.position.y = 0.05; g.add(h, b); }
    // 12-06 주민4플레이(주인공일 때만 — 아래 HPROP_BONE, 던전 주인 모습은 그대로): 로건 줄무늬 말랑 공 · 애나콘다 마젠타 네온 마이크 · 해나 주황 손부채 · 데타 라임 물풍선
    else if (id === 'rogun') { const cols = [0x3d7bff, 0xffd23f, 0xff5a4a]; for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.SphereGeometry(0.062, 14, 10, i * Math.PI * 2 / 3, Math.PI * 2 / 3), M(cols[i], { spec: 0.3 })); g.add(q); } g.position.set(0, 0.06, 0.02); }
    else if (id === 'annaconda') { const h = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 0.11, 10), M(0x3a2030)); h.position.y = -0.02; const b = new T.Mesh(new T.SphereGeometry(0.03, 12, 9), M(0xf2459b, { spec: 0.8, gain: 1.4 })); b.position.y = 0.05; const r = new T.Mesh(new T.TorusGeometry(0.03, 0.006, 6, 18), M(0xffd23f)); r.position.y = 0.05; r.rotation.x = Math.PI / 2; g.add(h, b, r); }
    else if (id === 'haena') { const f = new T.Mesh(new T.CircleGeometry(0.085, 18, Math.PI * 0.25, Math.PI * 0.5), M(0xff9a3d, { side: T.DoubleSide })); f.position.y = 0.02; const hd = new T.Mesh(new T.CylinderGeometry(0.008, 0.01, 0.07, 8), M(0x7a4a9c)); hd.position.y = -0.02; g.add(f, hd); }
    else if (id === 'deta') { const b = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), M(0xb8f23a, { spec: 0.7 })); b.scale.set(1, 1.12, 1); b.position.y = 0.05; const k = new T.Mesh(new T.ConeGeometry(0.012, 0.02, 8), M(0x8fdc3a)); k.position.y = -0.006; k.rotation.x = Math.PI; g.add(b, k); }
    else if (id === 'killaton') { const d = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.008, 28), M(0x22222c, { spec: 0.8 })); d.rotation.z = Math.PI / 2; const l = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.01, 16), M(0xc39bff)); l.rotation.z = Math.PI / 2; g.add(d, l); }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; R.addOutline(o, 1.15); } });
    return g;
  }
  const PROP_BONE = { poy: 'LeftHand', loki: 'RightHand', killaton: 'LeftHand' };
  // 12-01 3인주인공: 포이·로키·킬라톤을 주인공(js/player.js)·광장 주인공 칸(js/plaza.js)으로 쓸 때도 같은 손 소품 — model = 키(height)만큼 키운 gltf.scene. 붙인 소품 그룹을 돌려줌(없으면 null)
  const HPROP_BONE = { rogun: 'RightHand', annaconda: 'RightHand', haena: 'RightHand', deta: 'LeftHand' }; // 12-06 주민4플레이: 주인공 손 소품만(데타 오른손은 GLB 깃발 → 왼손에 물풍선)
  RS.makeProp = function (id, model, height) {
    const bone = PROP_BONE[id] || HPROP_BONE[id];
    if (!bone || !model) return null;
    let hand = null; model.traverse((o) => { if (!hand && o.isBone && o.name.endsWith(bone)) hand = o; });
    if (!hand) return null;
    model.updateMatrixWorld(true); const pg = prop(id), ws = new T.Vector3(); hand.getWorldScale(ws);
    const rs = new T.Vector3(); (model.parent || model).getWorldScale(rs); // 부모(주인공 root·body)가 이미 키워져 있어도 키 기준 그대로
    pg.scale.setScalar((height || HEIGHT[id] || 2.75) * (rs.x || 1) / (ws.x || 1)); hand.add(pg); pg.name = id + '_codeprop';
    return pg;
  };
  // 11-28 포즈판: 주인 대표 포즈(시안1 그대로 — LOKI 오른손 마이크 들기 · KILLATON 오른손 엄지척 · POY 왼손 다이얼 앞으로 내밀기).
  //   그림만: 동작 클립 위에 「포즈 팔」 위팔·아래팔 뼈만 겹쳐 돌림(반대 팔·몸·다리는 클립 그대로 — 입구 손 흔들기·끝 환호 유지).
  //   방향 = 주인 바닥(root) 기준(앞 +z · 위 +y, 캐릭터 오른쪽 = −x). 소품은 손 뼈 자식 그대로 두고 방향만 바닥 기준으로 맞춤(마이크 머리 위로·다이얼 얼굴 위앞으로·엄지 위로).
  //   KILLATON 엄지척 = 오른손에 코드 도형 주먹+엄지(손가락 뼈가 없음). LP 는 왼손 그대로.
  const POSE = {
    loki: { side: 'Right', up: [-0.85, -0.3, 0.4], fore: [-0.1, 0.9, 0.4], prop: 'loki', ax: [0, 1, 0], dir: [0.3, 0.9, 0.3], off: 0.04, lift: [0, 0, 0.02], wob: 0.06 },
    killaton: { side: 'Right', up: [-0.55, -0.8, 0.25], fore: [-0.1, 0.75, 0.65], prop: 'thumb', ax: [0, 1, 0], dir: [0, 1, 0.12], off: 0.03, lift: [0, 0, 0.02], hand: 0.45, wob: 0.1 },
    poy: { side: 'Left', up: [0.55, -0.8, 0.25], fore: [0.45, 0.1, 0.9], prop: 'poy', ax: [-1, 0, 0], dir: [0.3, 0.55, 0.8], off: 0.04, lift: [0, 0.035, 0.02], wob: 0.03 },
    // 12-06 DETA 깃발 흔들기: 오른팔 위로 — 깃발은 GLB 안 오른손 뼈 자식이라 손 따라감(코드 소품 없음 → prop 칸 없음, 팔만)
    deta: { side: 'Right', up: [-0.9, 0.3, 0.3], fore: [-0.45, 0.85, 0.35], wob: 0.16 },
  };
  RS.POSE = POSE;
  const CHEER_FRONT = { rogun: 0.45, annaconda: 0.45, haena: 0.45, deta: 0.45, woad: 0.45 }; // 12-06 주민 5명: 끝 환호 때 몸 방향(라디안) — 환호 동작이 몸을 주인공 쪽으로 돌려 -0.3·0.15 면 옆얼굴만 보임 → 카메라 쪽으로 더
  function thumbProp() { // 주먹(피부색 공) + 위로 선 엄지(캡슐) — 키 1 기준
    const R = TG.R, g = new T.Group(), M = (c) => R.toon({ color: c, rim: 0.5, spec: 0.2, gain: 1.1 });
    const f = new T.Mesh(new T.SphereGeometry(0.045, 16, 12), M(0xf0b385)); f.scale.set(1, 1.05, 0.95);
    const t = new T.Mesh(new T.CylinderGeometry(0.015, 0.017, 0.055, 10), M(0xf0b385)); t.position.set(0.008, 0.052, 0.016);
    const tt = new T.Mesh(new T.SphereGeometry(0.0155, 10, 8), M(0xf0b385)); tt.position.set(0.008, 0.08, 0.016);
    g.add(f, t, tt); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; R.addOutline(o, 1.15); } }); return g;
  }
  let scene = null; const cache = {};
  RS.init = function (sc) { scene = sc; };
  function load(id) {
    if (cache[id]) return cache[id];
    cache[id] = TG.M.ensure(id).then(() => TG.M.parse(id)).then((gltf) => {
      const R = TG.R, root = new T.Group(), model = gltf.scene; root.visible = false; root.add(model); scene.add(root);
      model.scale.setScalar(HEIGHT[id] || 2.75);
      const meshes = []; model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) meshes.push(o); });
      meshes.forEach((o) => { const map = o.material.map || null; if (map) { map.anisotropy = R.maxAniso || 4; map.colorSpace = T.SRGBColorSpace; } o.material = R.toon({ map, gain: 1.12, gamma: 0.95, sat: 1.1, rim: 0.5, spec: 0.12 }); o.castShadow = true; o.frustumCulled = false; R.addOutline(o, 1.15).renderOrder = 1; });
      let head = null, hand = null; model.traverse((o) => { if (o.isBone && /Head$/.test(o.name) && !head) head = o; if (o.isBone && o.name.endsWith(PROP_BONE[id]) && !hand) hand = o; });
      const head0 = head ? head.scale.x : 1;
      let pg = null; if (hand) { model.updateMatrixWorld(true); pg = prop(id); const ws = new T.Vector3(); hand.getWorldScale(ws); pg.scale.setScalar((HEIGHT[id] || 2.75) / (ws.x || 1)); hand.add(pg); RS.propOk = (RS.propOk || 0) + 1; } // 소품 크기 = 키 1 기준 → 세계 크기(키 배)
      let pose = null; const PS = POSE[id];
      if (PS) { const bn = (n) => { let r = null; model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(PS.side + n)) r = o; }); return r; };
        const arm = bn('Arm'), fore = bn('ForeArm'), ph = bn('Hand');
        if (arm && fore && ph) { let pp = PS.prop === 'thumb' ? null : pg;
          if (PS.prop === 'thumb') { model.updateMatrixWorld(true); pp = thumbProp(); const ws = new T.Vector3(); ph.getWorldScale(ws); pp.scale.setScalar((HEIGHT[id] || 2.75) / (ws.x || 1)); ph.add(pp); }
          let chest = null; model.traverse((o) => { if (!chest && o.isBone && /Spine02$/.test(o.name)) chest = o; });
          const c0 = new T.Quaternion(); if (chest) { model.updateMatrixWorld(true); chest.getWorldQuaternion(c0); } // 쉬는 자세 가슴 회전(바닥 기준) — 몸이 돌면 포즈도 같이 돌게
          pose = { arm, fore, hand: ph, prop: pp, chest, c0inv: c0.invert(), h0: ph.scale.x, ps0: pp ? pp.scale.x : 1 }; } }
      const mixer = new T.AnimationMixer(model), clips = {};
      gltf.animations.forEach((c) => { c.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const v = tr.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } } }); clips[c.name] = c; });
      const act = {}; ['idle', 'cheer', 'victory', 'joy'].forEach((n) => { if (clips[n]) act[n] = mixer.clipAction(clips[n]); });
      const ring = new T.Mesh(new T.RingGeometry(0.75, 0.95, 36), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; root.add(ring);
      const v = { id, root, model, mixer, act, ring, head, head0, hs: HEADS[id] || 1, pose, pw: 0, clips }; RS.ready[id] = v; return v; // 11-30 clips: 광장 새 설계(js/plaza.js)가 걷기(run) 동작을 씀
    }).catch(() => null);
    return cache[id];
  }
  // 포즈 팔: 뼈(b)→자식(c) 방향을 바닥 기준 dir 로(세계 회전 차이를 부모 기준 지역 회전으로 바꿔 클립 값과 w 만큼 섞음)
  const _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _q = new T.Quaternion(), _qr = new T.Quaternion(), _qp = new T.Quaternion(), _qb = new T.Quaternion(), _qt = new T.Quaternion();
  function frameQ(v, out) { // 포즈 방향 기준 = 바닥 × (지금 가슴 ÷ 쉬는 가슴) → 환호 동작에서 몸이 돌거나 숙여도 팔이 몸을 따라감
    const po = v.pose; if (po.chest) { po.chest.getWorldQuaternion(out); return out.multiply(po.c0inv); } return v.root.getWorldQuaternion(out);
  }
  function aim(v, bone, child, dir, w) {
    frameQ(v, _qr); _d.set(dir[0], dir[1], dir[2]).normalize().applyQuaternion(_qr);
    bone.getWorldPosition(_a); child.getWorldPosition(_b); _b.sub(_a).normalize();
    _q.setFromUnitVectors(_b, _d); bone.getWorldQuaternion(_qb); _qt.multiplyQuaternions(_q, _qb);
    bone.parent.getWorldQuaternion(_qp); _qt.premultiply(_qp.invert()); bone.quaternion.slerp(_qt, w); bone.updateMatrixWorld(true);
  }
  function applyPose(v, dt, tt) {
    const po = v.pose, PS = POSE[v.id]; if (!po || !PS) return;
    v.pw = Math.max(0, Math.min(1, v.pw + dt / 0.35)); /* 11-30 dt<0 = 포즈 풀기(js/plaza.js 걸을 때) — 0 아래로 안 내려감 */ const w = v.pw * v.pw * (3 - 2 * v.pw); // 0.35초에 부드럽게 포즈로
    v.root.updateMatrixWorld(true);
    const wb = TG.dm.sin((tt == null ? RS.t : tt) * 6.5) * PS.wob, f = PS.fore; // 박자 맞춰 살짝(마이크 들썩·엄지 콕·다이얼 내밀기)
    aim(v, po.arm, po.fore, PS.up, w); aim(v, po.fore, po.hand, [f[0], f[1] + wb, f[2] - wb * 0.5], w);
    if (PS.hand) { const k = 1 + (PS.hand - 1) * w; po.hand.scale.setScalar(po.h0 * k); if (po.prop) po.prop.scale.setScalar(po.ps0 / k); po.hand.updateMatrixWorld(true); } // 편 손을 작게 → 주먹 도형이 덮음(킬라톤 엄지척)
    if (po.prop) { // 소품 방향 = 몸 기준 dir(손목 회전과 무관) · 손끝 쪽 off + 몸 기준 lift 만큼(키 배)
      frameQ(v, _qr); _d.set(PS.dir[0], PS.dir[1], PS.dir[2]).normalize(); _a.set(PS.ax[0], PS.ax[1], PS.ax[2]);
      _q.setFromUnitVectors(_a, _d).premultiply(_qr); po.hand.getWorldQuaternion(_qb); const want = _qb.invert().multiply(_q);
      po.prop.quaternion.slerp(want, w);
      const HH = HEIGHT[v.id] || 2.75; po.fore.getWorldPosition(_a); po.hand.getWorldPosition(_b); _d.copy(_b).sub(_a).normalize().multiplyScalar(PS.off * HH).add(_b);
      if (PS.lift) { _a.set(PS.lift[0], PS.lift[1], PS.lift[2]).multiplyScalar(HH).applyQuaternion(_qr); _d.add(_a); }
      po.hand.worldToLocal(_d); po.prop.position.lerp(_d, w);
    }
  }
  // 시험용: 포즈 팔 손·머리·어깨 위치(바닥 기준, 그림만)
  RS.poseInfo = function () {
    const v = RS.vis; if (!v || !v.pose) return null; v.root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(v.root.matrixWorld).invert(), at = (o) => { const p = new T.Vector3(); o.getWorldPosition(p); p.applyMatrix4(inv); return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]; };
    const up = new T.Vector3(); if (v.pose.prop) { const q = new T.Quaternion(), qr = new T.Quaternion(); v.pose.prop.getWorldQuaternion(q); v.root.getWorldQuaternion(qr); const ax = POSE[v.id].ax; up.set(ax[0], ax[1], ax[2]).applyQuaternion(q).applyQuaternion(qr.invert()); }
    return { id: v.id, w: v.pw, hand: at(v.pose.hand), elbow: at(v.pose.fore), shoulder: at(v.pose.arm), head: v.head ? at(v.head) : null, propDir: [+up.x.toFixed(3), +up.y.toFixed(3), +up.z.toFixed(3)], prop: !!v.pose.prop };
  };
  // 11-30 광장 새 설계(js/plaza.js): 주민 모델 받기·포즈판을 밖에서 씀(같은 모델·캐시 — 던전 입구·끝 주인과 공유)
  RS.load = function (id) { return HEIGHT[id] && scene ? load(id) : Promise.resolve(null); };
  RS.applyPose = applyPose; RS.HEIGHT = HEIGHT; RS.HEADS = HEADS; // 12-06 수정2: 시험 라인업이 머리 배율을 코드에서 읽게
  RS.preload = function (id) { if (id && HEIGHT[id] && scene) load(id); };
  function play(v, name) { for (const k in v.act) v.act[k].stop(); const a = v.act[name] || v.act.cheer || v.act.idle; if (!a) return; a.reset(); a.setLoop(T.LoopRepeat, Infinity); a.play(); }
  // mode: 'welcome'(입구 — 맨홀 옆에서 손 흔들고 4.5초 뒤 폴짝 사라짐) | 'cheer'(끝 확대 — 주인공 옆에서 같이 환호, 끝날 때까지)
  RS.show = function (id, mode, P) {
    RS.hide(); if (!id || !HEIGHT[id] || !scene) return;
    RS.on = true; RS.id = id; RS.mode = mode; RS.t = 0;
    const px = P ? P.x : 0, pz = P ? P.z : 3.2;
    RS.x = mode === 'cheer' ? px + 2.0 : 3.0; RS.z = mode === 'cheer' ? pz + 0.4 : 4.6;
    load(id).then((v) => { if (!v || !RS.on || RS.id !== id) return; v.root.position.set(RS.x, 0, RS.z); v.root.rotation.y = mode === 'cheer' ? (CHEER_FRONT[id] != null ? CHEER_FRONT[id] : POSE[id] ? 0.15 : -0.3) : -0.45; /* 포즈판: 끝 확대 땐 카메라 쪽으로 조금 더(환호 동작이 몸을 주인공 쪽으로 30° 돌려 포즈 팔이 가려짐) */ v.root.scale.setScalar(0.01); v.root.visible = true; v.pw = 0; shadowOn(v, true); v.ring.visible = true; v.plaza = false; /* 11-29 광장 주민과 같은 모델 — 던전에선 그림자·고리 켬 */ play(v, mode === 'cheer' ? (v.act.victory ? 'victory' : 'cheer') : 'cheer'); RS.vis = v; });
  };
  RS.hide = function () { RS.on = false; if (RS.vis) RS.vis.root.visible = false; RS.vis = null; RS.id = null; };
  RS.draw = function (dt) {
    plazaDraw(dt); // 11-29 광장 주민(타이틀에서만)
    const v = RS.vis; if (!RS.on || !v) return;
    RS.t += dt; v.mixer.update(dt); if (v.head && v.hs !== 1) v.head.scale.setScalar(v.head0 * v.hs); // 동작 클립엔 머리 크기 트랙이 없어 매번 다시
    applyPose(v, dt); // 11-28 포즈판(멈춤 중에도 — mixer.update(0) 이 클립 자세로 되돌리므로 매번 다시)
    const k = Math.min(1, RS.t / 0.35), pop = k < 1 ? 1 + TG.dm.sin(k * Math.PI) * 0.18 : 1;
    let s = k * pop;
    if (RS.mode === 'welcome') { if (RS.t > 4.2) s *= Math.max(0, 1 - (RS.t - 4.2) / 0.35); if (RS.t > 4.6) { TG.FX.popBurst(RS.x, 1.6, RS.z, 1.0); RS.hide(); return; } }
    v.root.scale.setScalar(Math.max(0.01, s)); v.root.position.y = RS.mode === 'cheer' ? Math.abs(TG.dm.sin(RS.t * 5.2)) * 0.25 : 0;
    v.ring.material.opacity = 0.5 + 0.3 * TG.dm.sin(RS.t * 6);
    if (TG.fr() < 0.05) TG.FX.emit(TG.FX.CELL.note, RS.x + TG.fra(-0.8, 0.8), 3.2 + TG.fra(0, 0.8), RS.z, { vy: TG.fra(1, 2), life: 0.8, size: 0.5, size1: 0.2, color: [2.4, 2.0, 0.6], rot: 0, pop: true });
  };

  // ── 11-29 대표 지시: 첫 화면(타이틀 = 톱니골 광장)에 주민 POY·LOKI·KILLATON 이 서 있음 ──
  //   · 던전 주인 NPC(주인공·함께 칸 그대로). 자리 = 각자 던전 방향(dungeons_res.js dir: POY·LOKI 동 · KILLATON 남동) 쪽 광장 — 주인공 오른쪽(동)·앞오른쪽(남동)
  //   · 그림만: 규칙·난수(TG.sr)·기록·해시와 무관(광장은 판 밖). 충돌 없음(AR.colliders 안 건드림 — 주인공 이동 안 막음)
  //   · 모델 = 던전 입구·끝 주인과 같은 것(load 캐시 공유 → 던전 들어갈 때 다시 안 받음). 타이틀이 1.2초 보인 뒤 하나씩 받고, 푸는 건 타이틀에서만(판 중 끊김 X)
  //     받기·풀기 실패 = 그 주민만 안 나옴(게임 정상). 폰 성능: 그림자 끔(대신 바닥 동그라미 1장)·외곽선 유지·동작은 가벼운 idle + 포즈판 대표 포즈
  //   · 이름표(포이·로키·킬라톤) = 머리 위 그림 1장(캔버스 글자). 고른 던전 주인은 발밑 고리가 던전 색으로
  //   · 가까이 가거나(1.7 안으로 들어올 때) 누르면 그 던전을 「다음 던전」으로(던전 창 버튼과 같은 길 DN.select → H.dunClose 새로 고침). 연습 전이면 쎌이 「연습 먼저」 안내만
  // 11-30 대표: 카드 화면 수정만 먼저 공개 → 광장 주민은 꺼 둠(광장 전체를 나중에 새로 설계). 코드는 그대로 남김(재사용).
  //   꺼짐 = 광장에 주민 X · 주민 묶음(pack_hero_poy/loki/killaton 7.8MB)을 타이틀에서 미리 안 받음(던전 들어갈 때 예전처럼 RS.preload) · game.js 타이틀 카메라 고정 2줄도 예전 동작
  TG.PLAZA_RES = false; // ← 설정 한 줄(true = 광장 주민 켬)
  if (/[?&]plaza=1(&|$)/.test(location.search)) TG.PLAZA_RES = true; // 시험용 켜기(?plaza=1)
  const PLAZA_IDS = ['killaton', 'poy', 'loki']; // 자리 고르는 순서(남동 자리가 좁아 킬라톤 먼저)
  const PLAZA_DUN = { poy: 'poy_dial', loki: 'loki_train', killaton: 'killaton_jungle', rogun: 'rogun_track', annaconda: 'annaconda_stage', haena: 'haena_sunrise', deta: 'deta_pool', woad: 'woad_skate' }; // 12-06 주민 5명 던전(dungeons_res5.js) — 옛 광장(PLAZA_IDS)엔 안 세움(꺼 둔 설계)
  // 자리 = 화면에 맞춰 고름(plazaSolve): 광장 바닥 후보 칸 중 ① 던전 방향(동·남동)에 가깝고 ② 타이틀 글·단추·쎌 말풍선(3줄까지)·안내 줄과 안 겹치고(카메라 흔들림 양 끝 둘 다)
  //   ③ 주인공에 머리·이름표가 안 가리고 ④ 서로 안 겹치는 칸. 키 1배로 안 되면 0.9·0.8 까지만 줄여 봄, 그래도 없으면 그 주민은 안 세움. 화면 크기 바뀌면·광장 올 때마다 다시
  const TAG_W = 1.25, TAG_H = 0.47; let TAG_Y = 0.12; // 이름표 크기(세계, 키 1배일 때) · 머리 꼭대기에서 가운데까지
  const PLAZA_DIR = { poy: [1, 0], loki: [1, 0], killaton: [0.7071, 0.7071], rogun: [-0.7071, -0.7071], annaconda: [-0.7071, 0.7071], haena: [0.7071, -0.7071], deta: [0, 1], woad: [-1, 0] }; // 12-06 주민 5명(dungeons_res5.js dir: 북서·남서·북동·남·서) // 동 = +x, 남 = +z(타이틀 카메라에서 오른쪽·앞)
  const PZ = (RS.plaza = { on: false, list: {}, started: false, failed: {}, fixed: null, near: {}, cool: {}, picks: 0, t: 0, solveAt: -1, key: '' });
  RS.PLAZA_DUN = PLAZA_DUN;
  function shadowOn(v, on) { v.model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) o.castShadow = on; if (o.userData.isOutline) o.visible = on; }); } // 광장(작게 섬)에선 그림자·몸 외곽선 끔 = 그리기 반(폰 프레임), 던전에선 둘 다 켬
  function tagTex(name, col) {
    const cv = document.createElement('canvas'), W = 256, H = 96; cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.font = '900 52px "Jua", "Pretendard", "Apple SD Gothic Neo", sans-serif'; const tw = Math.min(W - 24, c.measureText(name).width + 44);
    const x0 = (W - tw) / 2, r = 30; c.lineWidth = 7; c.strokeStyle = '#1b1424'; c.fillStyle = col;
    c.beginPath(); c.moveTo(x0 + r, 14); c.arcTo(x0 + tw, 14, x0 + tw, H - 14, r); c.arcTo(x0 + tw, H - 14, x0, H - 14, r); c.arcTo(x0, H - 14, x0, 14, r); c.arcTo(x0, 14, x0 + tw, 14, r); c.closePath(); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#1b1424'; c.strokeText(name, W / 2, H / 2 + 3); c.fillStyle = '#fff'; c.fillText(name, W / 2, H / 2 + 3);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 2; return tx;
  }
  function plazaDeco(id) { // 이름표·바닥 동그라미·고른 던전 고리(광장 전용 — 주인 모델과 따로 둬서 던전엔 안 나옴)
    const d = TG.DUNGEONS[PLAZA_DUN[id]] || {}, g = new T.Group();
    const tag = new T.Mesh(new T.PlaneGeometry(TAG_W, TAG_H), new T.MeshBasicMaterial({ map: tagTex(d.ownerName || id, d.color || '#e5352b'), transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
    tag.renderOrder = 5; g.add(tag); // 카메라 쪽을 봄(plazaDraw 에서 매번) · 늘 위에 그림(머리카락·외곽선에 안 묻힘 — 자리 고를 때 주인공과 안 겹치게 함)
    const blob = new T.Mesh(new T.CircleGeometry(0.62, 24), new T.MeshBasicMaterial({ color: 0x1b1424, transparent: true, opacity: 0.28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    const sel = new T.Mesh(new T.RingGeometry(0.7, 0.9, 32), new T.MeshBasicMaterial({ color: new T.Color(d.color || '#ffffff'), transparent: true, opacity: 0.85, depthWrite: false })); sel.rotation.x = -Math.PI / 2; sel.position.y = 0.04; sel.visible = false; g.add(sel);
    g.visible = false; scene.add(g); return { g, tag, blob, sel };
  }
  function plazaStart() { // 하나씩: 받기(script) → 타이틀일 때만 풀기
    PZ.started = true;
    const waitTitle = () => new Promise((ok) => { const f = () => (TG.G && TG.G.phase === 'title' ? ok() : setTimeout(f, 500)); f(); });
    let chain = Promise.resolve();
    PLAZA_IDS.forEach((id) => {
      chain = chain.then(() => TG.M.ensure(id)).then(waitTitle).then(() => load(id)).then((v) => {
        if (!v) { PZ.failed[id] = 1; return; }
        PZ.list[id] = { v, deco: plazaDeco(id), t: PLAZA_IDS.indexOf(id) * 1.3, placed: false };
      }).catch(() => { PZ.failed[id] = 1; });
    });
    chain.then(() => { PZ.done = true; });
  }
  // 화면 칸(피할 것): 타이틀 글·단추·쎌(말풍선은 지금 쓰는 줄 중 가장 긴 높이까지)·안내 줄·전체화면 단추
  //   로고는 그림의 실제 글자 부분만(투명한 곳은 광장이 보이는 자리 — 알파 격자, 흔들림 여유 8px) · 「톱니골 광장 · 다음 던전」 줄은 글자 폭만
  const SOFT = ['#atkPick', '#startBtn', '#howto .hrow']; // 다리(아래 40%)만 뒤로 가도 되는 단추·안내 줄
  let logoMask = null;
  function logoInk() {
    if (logoMask) return logoMask; const img = document.querySelector('.logoImg'); if (!img || !img.complete || !img.naturalWidth) return null;
    try { const GW = 166, GH = Math.round(GW * img.naturalHeight / img.naturalWidth), cv = document.createElement('canvas'); cv.width = GW; cv.height = GH; const c = cv.getContext('2d'); c.drawImage(img, 0, 0, GW, GH);
      const d = c.getImageData(0, 0, GW, GH).data, m = new Uint8Array(GW * GH); for (let i = 0; i < GW * GH; i++) if (d[i * 4 + 3] > 24) m[i] = 1;
      const g = new Uint8Array(GW * GH); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let on = 0; for (let yy = Math.max(0, y - 2); yy <= Math.min(GH - 1, y + 2) && !on; yy++) for (let xx = Math.max(0, x - 2); xx <= Math.min(GW - 1, x + 2); xx++) if (m[yy * GW + xx]) { on = 1; break; } g[y * GW + x] = on; }
      logoMask = { GW, GH, g }; } catch (e) { logoMask = { bad: true }; }
    return logoMask;
  }
  function uiRects() {
    const out = [], add = (r, m, test) => { if (r && r.width > 0 && r.height > 0) out.push({ x0: r.left - m, y0: r.top - m, x1: r.right + m, y1: r.bottom + m, test }); };
    ['#charPick', '#atkPick', '#startBtn', '#sselTitle .sselImg', '#howto .hrow', '#gzFsBtn', '#gzBeta', '#rankPick', '#dunPick .panel'].forEach((q) => document.querySelectorAll(q).forEach((e) => { if (e.offsetParent || getComputedStyle(e).position === 'fixed') { add(e.getBoundingClientRect(), 4); if ((PZ.softSel || SOFT).indexOf(q) >= 0) out[out.length - 1].soft = 1; } }));
    const ht = document.getElementById('hubTag'); if (ht && ht.offsetParent && ht.firstChild) { const rg = document.createRange(); rg.selectNodeContents(ht); for (const r of rg.getClientRects()) add(r, 6); }
    const li = document.querySelector('.logoImg'), mk = logoInk();
    if (li && li.offsetParent) { const r = li.getBoundingClientRect();
      if (!mk || mk.bad) add(r, 4);
      else add(r, 8, (q) => { // q = 사각형(화면) → 로고 그림 격자에서 글자가 있는지
        const x0 = Math.max(q.x0, r.left - 8), x1 = Math.min(q.x1, r.right + 8), y0 = Math.max(q.y0, r.top - 8), y1 = Math.min(q.y1, r.bottom + 8); if (x0 >= x1 || y0 >= y1) return false;
        for (let y = y0; y <= y1; y += 4) for (let x = x0; x <= x1; x += 4) { const gx = Math.floor((x - r.left) / r.width * mk.GW), gy = Math.floor((y - r.top) / r.height * mk.GH); for (const [ox, oy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = gx + ox, Y = gy + oy; if (X >= 0 && Y >= 0 && X < mk.GW && Y < mk.GH && mk.g[Y * mk.GW + X]) return true; } }
        return false; }); }
    const bz = bubZone(); if (bz) out.push({ x0: bz.left - 6, y0: bz.top - 6, x1: bz.right + 6, y1: bz.bottom + 8 }); // 말풍선은 줄 수마다 위로 자람 → 쎌 그림 위 「3줄 높이」를 늘 비움
    return out;
  }
  function bubZone() { // 쎌 말풍선 자리(3줄 높이 고정) — 화면 좌표
    const b = document.querySelector('#sselTitle .gtxt'), bx = document.getElementById('sselTitle'), im = document.querySelector('#sselTitle .sselImg'); if (!b || !b.offsetParent || !bx || !im) return null;
    const r = b.getBoundingClientRect(), R2 = bx.getBoundingClientRect(), ri = im.getBoundingClientRect(), s = (TG.H && TG.H.s) || 1, w = 210 * s + 30, bot = Math.max(r.bottom, ri.top + 2), top = Math.min(r.top, bot - (PZ.bubH || 74) * s);
    return { left: Math.min(r.left, R2.right - w), top, right: R2.right, bottom: bot };
  }
  RS.plazaBub = function () { if (!TG.PLAZA_RES || !PZ.stable || !TG.G || TG.G.phase !== 'title') return null; return bubZone(); }; // game.js titleFitUpdate: 주민이 서 있으면 말풍선 줄 수가 바뀌어도 주인공·카메라가 왔다 갔다 하지 않게
  const hitUI = (ui, q) => ui.some((u) => ov(q, u) && (!u.test || u.test(q)));
  const ov = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  // 가상 타이틀 카메라(game.js updateCamera 타이틀 식 그대로, 주인공 첫 자리 기준) — yaw 흔들림 양 끝
  const _cam = new T.PerspectiveCamera();
  const shNow = () => { const G = TG.G; return PZ.fixShift != null ? PZ.fixShift : G.titleShiftT != null ? G.titleShiftT : (G.titleShift || 0); };
  function titleCams(shList) {
    const G = TG.G, c0 = TG.R.camera, f = (G.titleFitT || G.titleFit || 1) * (PZ.camK || 1), sh = G.titleShiftT != null ? G.titleShiftT : (G.titleShift || 0), px = 0, pz = 3.5;
    const tz = pz - 0.6 * f, ty = 2.0 * f, d = 9.6 * f, pitch = 0.36, cp = TG.dm.cos(pitch), sp = TG.dm.sin(pitch);
    const shs = shList ? shList.map((v) => (v === 'cur' ? sh : v === 'max' ? 1.6 * f : v)) : PZ.fixShift != null ? [PZ.fixShift] : [sh].filter((v, i, a) => a.findIndex((w) => Math.abs(w - v) < 0.05) === i); // 주민이 있으면 주인공 옆 밀기(titleShift)는 「3줄 말풍선 자리」 기준으로 고정(RS.plazaBub → game.js) → 지금 값 하나로 봄
    const out = []; for (const sx of shs) for (const yaw of [-0.31, -0.18, -0.05]) out.push([sx, yaw]);
    return out.map(([sx, yaw]) => { const tx = px - 3.0 * f + sx; const c = _cam.clone(); c.copy(c0); c.position.set(tx + TG.dm.sin(yaw) * cp * d, ty + sp * d, tz + TG.dm.cos(yaw) * cp * d); c.lookAt(tx, ty, tz); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c; });
  }
  function rectAt(c, x, z, H, cv) { // 몸(발~머리)·이름표 화면 사각형
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, ty0 = 1e9, ty1 = -1e9, tx0 = 1e9, tx1 = -1e9;
    const P = (dx, dy, dz) => { _pv.set(x + dx, dy, z + dz).project(c); return [cv.left + (_pv.x + 1) / 2 * cv.width, cv.top + (1 - _pv.y) / 2 * cv.height]; };
    for (const [dx, dy, dz] of [[-0.5, 0, 0], [0.5, 0, 0], [-0.5, H, 0], [0.5, H, 0], [0, 0, -0.35], [0, 0, 0.35]]) { const [sx, sy] = P(dx, dy, dz); x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    for (const [dx, dy] of [[-TAG_W / 2, H + TAG_Y - TAG_H / 2], [TAG_W / 2, H + TAG_Y - TAG_H / 2], [-TAG_W / 2, H + TAG_Y + TAG_H / 2], [TAG_W / 2, H + TAG_Y + TAG_H / 2]]) { const [sx, sy] = P(dx, dy, 0); tx0 = Math.min(tx0, sx); tx1 = Math.max(tx1, sx); ty0 = Math.min(ty0, sy); ty1 = Math.max(ty1, sy); }
    const body = { x0, y0, x1, y1 }, tag = { x0: tx0, y0: ty0, x1: tx1, y1: ty1 }, up = { x0, y0, x1, y1: y0 + (y1 - y0) * (PZ.upK || 0.45) };
    return { body, tag, up, all: { x0: Math.min(x0, tx0), y0: Math.min(y0, ty0), x1: Math.max(x1, tx1), y1: Math.max(y1, ty1) } };
  }
  // 셋이 같은 크기로(키 배율 k 하나) 다 서는 자리부터 찾음 — k 1 → 0.9 → 0.8 → 0.7. 셋이 안 되면 둘·하나(같은 순서). 자리마다 방향 점수(동·남동) 높은 순으로 되짚어 찾기
  function plazaSolve() {
    const R = TG.R, cv = R.renderer.domElement.getBoundingClientRect(), W = cv.width, Hh = cv.height, cams = titleCams(), ui = uiRects(), hard = ui.filter((u) => !u.soft);
    const hh = ((TG.hero && TG.hero.height) || 2.75) * 1.08, hcams = PZ.heroAll ? titleCams([0, 'cur', 'max']) : cams, hero = cams.map((c, i) => { // 주인공(첫 자리) 화면 칸 — heroAll 이면 옆 밀기 0~최대 전부 합침(주민은 화면에 붙어 있고 주인공만 미끄러짐)
      let u = null; for (let j = 0; j < hcams.length; j++) { if (hcams.length !== cams.length && (j % 2) !== (i % 2)) continue; if (hcams.length === cams.length && j !== i) continue; const b = rectAt(hcams[j], 0, 3.5, hh, cv).body; u = u ? { x0: Math.min(u.x0, b.x0), y0: Math.min(u.y0, b.y0), x1: Math.max(u.x1, b.x1), y1: Math.max(u.y1, b.y1) } : b; } return u; });
    const cols = (TG.AR && TG.AR.colliders) || [], ids = PLAZA_IDS.filter((id) => PZ.list[id]);
    const cand = []; for (let x = -7; x <= 7.01; x += 0.25) for (let z = -3; z <= 7.51; z += 0.25) { if (TG.dm.hypot(x, z - 3.5) < 2.1) continue; if (cols.some((c) => TG.dm.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue; cand.push([x, z]); }
    const lowK = PZ.lowK == null ? 0.4 : PZ.lowK, upK = PZ.upK == null ? 0.22 : PZ.upK; if (PZ.tagY != null) TAG_Y = PZ.tagY;
    const feas = (id, k) => { // 혼자 설 수 있는 칸(화면 밖·글·단추·쎌·주인공 X), 방향 점수 순
      const dv = PLAZA_DIR[id], H = (HEIGHT[id] || 2.75) * k, out = [];
      for (const [x, z] of cand) {
        const rs = []; let ok = true;
        for (let i = 0; i < cams.length && ok; i++) {
          const r = rectAt(cams[i], x, z, H, cv); rs.push(r); const pd = PZ.pad == null ? 3 : PZ.pad; r.all = { x0: r.all.x0 - pd, y0: r.all.y0 - pd, x1: r.all.x1 + pd, y1: r.all.y1 + pd }; // 여유 3px(카메라 따라가는 중·흔들림 끝)
          const top = { x0: r.all.x0, y0: r.all.y0, x1: r.all.x1, y1: r.body.y1 - (r.body.y1 - r.body.y0) * lowK };
          if (r.all.x0 < 4 || r.all.x1 > W - 4 || r.all.y0 < 4 || r.all.y1 > Hh - 4) ok = false;
          else if (hitUI(ui, top) || hitUI(hard, r.all)) ok = false;                       // 아래 40%(다리)만 「시작」·「소리 방울」·안내 줄 뒤로 가도 됨(머리·몸·이름표는 다 보임)
          else if (z < 3.5 && (ov(r.tag, hero[i]) || ov({ x0: r.body.x0, y0: r.body.y0, x1: r.body.x1, y1: r.body.y0 + (r.body.y1 - r.body.y0) * upK }, hero[i]))) ok = false; // 주인공 뒤: 머리·이름표 가리면 X
          else if (z >= 3.5 && ov(r.all, hero[i])) ok = false;                            // 주인공 앞: 주인공을 가리면 X
        }
        if (!ok) continue;
        const dx = x, dz = z - 3.5, L = TG.dm.hypot(dx, dz) || 1; out.push({ id, x, z, k, rs, s: (dx * dv[0] + dz * dv[1]) / L - Math.abs(L - 3.2) * 0.05 });
      }
      return out.sort((a, b) => b.s - a.s).slice(0, 160);
    };
    const head = (r) => ({ x0: r.body.x0, y0: r.body.y0, x1: r.body.x1, y1: r.body.y0 + (r.body.y1 - r.body.y0) * upK });
    const clash = (a, b) => TG.dm.hypot(a.x - b.x, a.z - b.z) < 0.95 || a.rs.some((r, i) => { const t = b.rs[i], fr = a.z > b.z ? r : t, bk = a.z > b.z ? t : r; // 앞 사람이 뒤 사람의 머리·이름표를 가리면 X(다리·몸 일부는 겹쳐도 됨 — 광장에 모여 선 모습)
      return ov(r.tag, t.tag) || ov(fr.all, bk.tag) || ov(fr.all, head(bk)) || ov(bk.tag, head(fr)); });
    const ks = PZ.ks || [1, 0.9, 0.8, 0.7, 0.6, 0.55, 0.5];
    for (let want = ids.length; want >= 1; want--) {
      for (const k of ks) {
        const L = ids.map((id) => feas(id, k)); let best = null, tries = 0; if (PZ.dbg) PZ.dbg[want + ":" + k] = L.map((l) => l.length).join("/");
        const pick = (i, got) => { // 되짚기: 앞 사람부터, 점수 높은 칸부터
          if (best || ++tries > 60000) return; if (got.length === want) { best = got.slice(); return; } if (i >= ids.length || got.length + (ids.length - i) < want) return;
          for (const q of L[i]) { if (got.some((g) => clash(g, q))) continue; got.push(q); pick(i + 1, got); got.pop(); if (best) return; }
          if (ids.length - i - 1 >= want - got.length) pick(i + 1, got); // 이 사람 빼고(셋이 안 될 때만 의미)
        };
        pick(0, []);
        if (best) { const res = {}; best.forEach((h) => { res[h.id] = { x: h.x, z: h.z, k: h.k, ry: TG.dm.atan2(0 - h.x, 3.5 - h.z) * 0.35 }; }); PZ.sh0 = shNow(); return res; } // 몸은 주인공 쪽으로 35%만(얼굴은 카메라 쪽)
      }
    }
    return {};
  }
  function plazaPlace(p, id, s) {
    const v = p.v; if (!s) { p.v.root.visible = false; p.deco.g.visible = false; p.placed = 'none'; return; }
    for (const k in v.act) v.act[k].stop(); const a = v.act.idle || v.act.cheer; if (a) { a.reset(); a.setLoop(T.LoopRepeat, Infinity); a.time = p.t % (a.getClip().duration || 1); a.play(); }
    v.root.position.set(s.x, 0, s.z); v.root.rotation.y = s.ry; v.root.scale.setScalar(s.k); v.root.visible = true; v.ring.visible = false; shadowOn(v, false); v.pw = 1; v.plaza = true;
    p.k = s.k; p.deco.g.position.set(s.x, 0, s.z); p.deco.g.scale.setScalar(s.k); p.deco.g.visible = true; p.placed = true; p.joy = 0; p.slot = s;
  }
  function plazaHideAll() { for (const id in PZ.list) { const p = PZ.list[id]; if (p.placed) { if (RS.vis !== p.v) p.v.root.visible = false; p.deco.g.visible = false; p.placed = false; } } PZ.on = false; PZ.key = ''; PZ.solveAt = -1; }
  function plazaPick(id, how) { // 던전 창 버튼과 같은 길(hud.js dunRender: 처음이면 도전할 단계, 같은 던전이면 단계 그대로)
    const G = TG.G, DN = TG.DN, H = TG.H, dun = PLAZA_DUN[id], d = TG.DUNGEONS[dun]; if (!G || !DN || !d || G.phase !== 'title') return false;
    const now = performance.now(); if (PZ.cool[id] && now - PZ.cool[id] < 1500) return false; PZ.cool[id] = now;
    const box = document.getElementById('sselTitle'), txt = document.getElementById('sselTitleTxt');
    const say = (s, f) => { if (txt) txt.textContent = s; if (box && H.sselFace) H.sselFace(box, f, true); };
    const p = PZ.list[id]; if (p) { p.joy = 1.6; const a = p.v.act.joy || p.v.act.cheer; if (a) { for (const k in p.v.act) p.v.act[k].stop(); a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = false; a.play(); } }
    if (TG.A && TG.A.ui) TG.A.ui(1.0);
    if (!(G.tutDone && G.tutDone())) { say('먼저 「방송 파이프 굴」에서 연습하고 와! 그다음에 ' + d.ownerName + ' 던전 가자~', 'wink'); return false; }
    const ok = DN.select(dun, DN.sel.dun === dun ? DN.sel.lv : Math.min(DN.cleared(dun) + 1, DN.maxPick(dun)));
    if (ok) { if (H.dunClose) H.dunClose(); say('다음은 「' + d.name + '」! ' + d.ownerName + '(이)가 기다려~', 'cheer'); PZ.picks++; PZ.last = { id, dun, how }; }
    return ok;
  }
  RS.plazaPick = plazaPick; RS.plazaSolve = plazaSolve; RS.plazaRectAt = (x, z, H) => titleCams().map((c) => rectAt(c, x, z, H, TG.R.renderer.domElement.getBoundingClientRect()).all); RS.plazaUI = uiRects; RS.plazaHit = (q) => hitUI(uiRects(), q);
  // 화면 사각형(시험·누르기 판정): 발 ~ 이름표 위, 폭 = 키의 0.5
  const _pv = new T.Vector3();
  function plazaRect(p) {
    const c = TG.R.camera, cv = TG.R.renderer.domElement.getBoundingClientRect(), r = p.v.root.position, H = (HEIGHT[p.v.id] || 2.75) * (p.k || 1);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; c.updateMatrixWorld();
    for (const [dx, dy, dz] of [[-0.55, 0, 0], [0.55, 0, 0], [-0.55, H, 0], [0.55, H, 0], [0, 0, -0.4], [0, 0, 0.4], [-0.75, H + 0.62, 0], [0.75, H + 0.62, 0]]) {
      _pv.set(r.x + dx, dy, r.z + dz).project(c); const sx = cv.left + (_pv.x + 1) / 2 * cv.width, sy = cv.top + (1 - _pv.y) / 2 * cv.height;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    _pv.set(r.x, H + 0.32, r.z).project(c); const tagY = cv.top + (1 - _pv.y) / 2 * cv.height;
    return { x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1), tagY: Math.round(tagY) };
  }
  RS.plazaCheck = function () { // 시험: 지금 카메라로 서 있는 주민 화면 칸이 글·단추·쎌과 겹치는지(다리 40%는 「시작」·「소리 방울」·안내 줄 뒤 허용) · 서로 이름표 겹침
    const cv = TG.R.renderer.domElement.getBoundingClientRect(), ui = uiRects(), hard = ui.filter((u) => !u.soft), c = TG.R.camera, out = [], rs = {};
    for (const id in PZ.list) { const p = PZ.list[id]; if (p.placed !== true) continue; const r = rectAt(c, p.v.root.position.x, p.v.root.position.z, (HEIGHT[id] || 2.75) * p.k, cv); rs[id] = r;
      const top = { x0: r.all.x0, y0: r.all.y0, x1: r.all.x1, y1: r.body.y1 - (r.body.y1 - r.body.y0) * 0.4 };
      if (hitUI(ui, top) || hitUI(hard, r.all)) out.push(id + ':ui'); if (r.all.x0 < 0 || r.all.x1 > cv.width || r.all.y0 < 0 || r.all.y1 > cv.height) out.push(id + ':edge'); }
    const ids = Object.keys(rs); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (ov(rs[ids[i]].tag, rs[ids[j]].tag)) out.push(ids[i] + '/' + ids[j] + ':tag');
    return { n: ids.length, bad: out, rects: Object.fromEntries(ids.map((id) => [id, rs[id].all])) };
  };
  RS.plazaInfo = function () {
    const o = {}; for (const id in PZ.list) { const p = PZ.list[id]; o[id] = { placed: p.placed === true, vis: p.v.root.visible && p.deco.g.visible, x: p.v.root.position.x, z: p.v.root.position.z, sel: p.deco.sel.visible, shadow: (() => { let s = false; p.v.model.traverse((m) => { if (m.isMesh && m.castShadow) s = true; }); return s; })(), rect: p.placed === true ? plazaRect(p) : null, k: p.k || null, pose: p.v.pw, tag: p.deco.tag.material.map ? true : false }; }
    return { on: PZ.on, got: PZ.got || null, ids: Object.keys(PZ.list), failed: Object.keys(PZ.failed), done: !!PZ.done, picks: PZ.picks, last: PZ.last || null, list: o };
  };
  const plazaKey = () => TG.R.w + 'x' + TG.R.h + ':' + Object.keys(PZ.list).join(',') + ':' + TG.heroId + ':' + (TG.G.tutDone && TG.G.tutDone() ? 1 : 0);
  RS.plazaLock = function () { return !!(TG.PLAZA_RES && PZ.on && PZ.key && PZ.got && PZ.key === plazaKey()); }; // game.js: 주민이 서 있는 동안 타이틀 카메라 맞춤(주인공 크기·옆 밀기) 고정 → 주민 자리가 글·단추와 안 겹친 그대로
  function plazaDraw(dt) {
    const G = TG.G; if (!G || !scene) return;
    if (!TG.PLAZA_RES) { if (PZ.on) plazaHideAll(); return; } // 11-30 꺼짐: 받기(plazaStart)·세우기·고르기 전부 안 함
    const title = G.phase === 'title' && !G.themeId;
    if (!title) { if (PZ.on) plazaHideAll(); PZ.since = 0; return; }
    if (!PZ.started) { PZ.wait = (PZ.wait || 0) + dt; if (PZ.wait > 1.2 && TG.M && TG.M.ensure) plazaStart(); }
    PZ.on = true; PZ.t += dt;
    const PL = TG.PL, sel = TG.DN && TG.DN.sel ? TG.DN.sel.dun : null;
    PZ.since = (PZ.since || 0) + dt;
    const key = plazaKey(); { // 화면 크기·주민 수 바뀌면 다시 고름(광장 온 뒤 0.7초 — 주인공 맞춤 끝난 뒤)
      if (PZ.done && Object.keys(PZ.list).length && !PZ.stable) { PZ.stable = true; PZ.stT = 0; } PZ.stT = (PZ.stT || 0) + dt; // 셋 다 받은 뒤 한 번에(하나씩 나타나며 자리 바뀌지 않게)
      { const G2 = TG.G, a = G2.titleShiftT || 0, b = G2.titleShift || 0, fa = G2.titleFitT || 1, fb = G2.titleFit || 1; // 카메라(주인공 맞춤·옆 밀기)가 다 따라간 뒤에 고름
        const calm = Math.abs(a - b) < 0.03 && Math.abs(fa - fb) < 0.01 && Math.abs(a - (PZ.lastSh == null ? a : PZ.lastSh)) < 0.01; PZ.lastSh = a; PZ.calmT = calm ? (PZ.calmT || 0) + dt : 0; }
      if (PZ.stable && key !== PZ.key && PZ.since > 0.7 && PZ.stT > 0.8 && (PZ.calmT > 0.4 || PZ.stT > 4)) { const got = PZ.fixed || plazaSolve(); PZ.key = key; PZ.got = got; for (const id in PZ.list) plazaPlace(PZ.list[id], id, got[id]); } }
    for (const id in PZ.list) {
      const p = PZ.list[id], v = p.v; if (p.placed !== true) continue;
      p.t += dt; v.mixer.update(dt); if (v.head && v.hs !== 1) v.head.scale.setScalar(v.head0 * v.hs);
      if (p.joy > 0) { p.joy -= dt; if (p.joy <= 0) plazaPlace(p, id, p.slot); }
      applyPose(v, 0, p.t);
      const H = HEIGHT[id] || 2.75, bob = TG.dm.sin(p.t * 2.2) * 0.04;
      const kk = p.k || 1; p.deco.tag.scale.setScalar(1 / kk); p.deco.tag.position.set(0, H + (TAG_Y + bob) / kk, 0); /* 이름표는 키 배율과 무관하게 같은 크기(작게 선 주민도 글씨 그대로) */ p.deco.tag.quaternion.copy(TG.R.camera.quaternion);
      const on = sel === PLAZA_DUN[id]; p.deco.sel.visible = on; if (on) p.deco.sel.material.opacity = 0.6 + 0.25 * TG.dm.sin(p.t * 5);
      // 가까이 가면 고름(들어오는 순간 한 번 — 주인공 첫 자리에서 저절로 안 고름)
      if (PL && PL.root && PL.root.visible && !G.heroWait) { const dd = TG.dm.hypot(PL.x - v.root.position.x, PL.z - v.root.position.z), nearNow = dd < 1.7; if (nearNow && PZ.near[id] === false) plazaPick(id, 'near'); PZ.near[id] = nearNow; }
    }
  }
  // 누르기(짧게 탭·클릭, 단추·창 위 X): 주민 화면 사각형 안이면 그 던전으로
  let pdn = null;
  window.addEventListener('pointerdown', (e) => { pdn = { x: e.clientX, y: e.clientY, t: performance.now(), ok: !(e.target && e.target.closest && e.target.closest('button, input, a, .panel, #charPick, #dunPick, #sselTitle')) }; }, true);
  window.addEventListener('pointerup', (e) => {
    const d = pdn; pdn = null; if (!d || !d.ok || !PZ.on || performance.now() - d.t > 600 || TG.dm.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    let best = null, bz = -1e9;
    for (const id in PZ.list) { const p = PZ.list[id]; if (p.placed !== true) continue; const r = plazaRect(p); if (e.clientX >= r.x0 && e.clientX <= r.x1 && e.clientY >= r.y0 && e.clientY <= r.y1 && p.v.root.position.z > bz) { best = id; bz = p.v.root.position.z; } }
    if (best) plazaPick(best, 'tap');
  }, true);
})();
