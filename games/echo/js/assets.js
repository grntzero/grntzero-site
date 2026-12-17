/* 톱니골 던전 — GLB 풀기 (TG_MODELS base64 → GLTFLoader.parse). 네트워크 요청 0
   11-16 MOSHEE: 주인공 GLB(베리·허조교·MOSHEE)는 js/pack_hero_<이름>.js 로 따로 묶여 있음(묶음 나누기) — 첫 로딩은 SEFO + 소품만(pack_models.js),
   고른 주인공·보조 것만 <script> 태그로 받아 TG_MODELS 에 넣음(M.ensure). file:// 로 열어도 됨(fetch 아님) */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const M = (TG.M = {});
  const HERO_PACK = { berri: 1, gunner: 1, moshee: 1, sseni: 1, poy: 1, loki: 1, killaton: 1, pet_ssel: 1, pet_kkoma: 1, rogun: 1, annaconda: 1, haena: 1, deta: 1, woad: 1 }; // 12-06 주민 5명 던전 주인(js/resident.js — 던전 들어갈 때만 받음) // 11-30 펫 3D 쎌·꼬마 쎌(js/pet.js — 고른 펫 것만 받음) // 11-28 주민 던전 주인 3명(js/resident.js — 던전 들어갈 때만 받음) // 따로 묶인 주인공 모델 (묶음 나누기와 같게). 11-16 쎄니 추가
  const loading = {}, parsed = {};

  function parse(name) {
    return new Promise((ok, bad) => {
      const b64 = window.TG_MODELS && window.TG_MODELS[name];
      if (!b64) { bad(new Error('모델 없음: ' + name)); return; }
      new T.GLTFLoader().parse(TG.b64ToBuf(b64), '', ok, bad);
    });
  }

  // 주인공 묶음 받기(한 번만): 끝나면 TG_MODELS[name] 이 있음. 이미 있으면 바로
  M.ensure = function (name) {
    if (window.TG_MODELS && window.TG_MODELS[name]) return Promise.resolve();
    if (!HERO_PACK[name]) return Promise.reject(new Error('모델 없음: ' + name));
    if (loading[name]) return loading[name];
    loading[name] = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = 'js/pack_hero_' + name + '.js'; s.async = true;
      s.onload = () => { if (window.TG_MODELS && window.TG_MODELS[name]) ok(); else { delete loading[name]; s.remove(); bad(new Error('묶음에 모델 없음: ' + name)); } }; // 실패하면 다시 누를 때 재시도
      s.onerror = () => { delete loading[name]; s.remove(); bad(new Error('묶음 못 받음: ' + name)); };
      document.head.appendChild(s);
    });
    return loading[name];
  };
  // 주인공 모델 풀기(한 번만) → M.gltf[name]. 보조용 두 번째 사본은 M.ensure(name).then(() => M.parse(name)) 로 따로
  M.hero = function (name) {
    if (M.gltf && M.gltf[name]) return Promise.resolve(M.gltf[name]);
    if (parsed[name]) return parsed[name];
    parsed[name] = M.ensure(name).then(() => parse(name)).then((g) => { M.gltf = M.gltf || {}; M.gltf[name] = g; return g; }).catch((e) => { delete parsed[name]; throw e; });
    return parsed[name];
  };
  M.has = (name) => !!(M.gltf && M.gltf[name]);

  // 정적 소품: 메시 하나 → (회전, 바닥 0, 높이 맞춤) 구운 기하 + 툰 재질
  function prop(gltf, o) {
    let mesh = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => { if (m.isMesh && !mesh) mesh = m; });
    const geo = mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (o.rotY) geo.rotateY(o.rotY);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, size = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3());
    geo.translate(-c.x, -bb.min.y, -c.z);
    const s = o.width ? o.width / Math.max(size.x, size.z) : o.height / size.y; // 12-07 width = 긴 변 맞춤(평균대·단상)
    geo.scale(s, s, s);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    TG.R.addOutlineNormals(geo);
    const src = mesh.material;
    const map = src.map || null;
    if (map) { map.anisotropy = TG.R.maxAniso || 4; map.colorSpace = T.SRGBColorSpace; }
    const mat = TG.R.toon(Object.assign({ map }, o.mat || {}));
    return { geo, mat, size: size.multiplyScalar(s) };
  }

  // 12-07 보스 몸: 그림 색을 정점 색으로 구움(안개 재질 = 몸 색 × 정점 색, looks.js paint 와 같은 비율·2.4 한도) → 얼굴·깜빡임·고치 효과는 그대로
  // 12-08 안개 졸개도 같은 방법(fogGeo): o = { base: 재질 몸 색, bottom: 바닥 y(옛 모양과 같은 자리), keep: 인덱스 유지(인스턴스 많은 졸개 — 정점 수 ↓), rotY }
  function bossGeo(gltf, height) { return fogGeo(gltf, height, { base: 0x77729a }); }
  function fogGeo(gltf, height, o) {
    let mesh = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => { if (m.isMesh && !mesh) mesh = m; });
    let geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
    if (geo.index && !o.keep) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (o.rotY) geo.rotateY(o.rotY);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, size = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3());
    geo.translate(-c.x, -bb.min.y, -c.z); const s = height / size.y; geo.scale(s, s, s); if (o.bottom) geo.translate(0, o.bottom, 0);
    const img = mesh.material.map && mesh.material.map.image, uv = geo.getAttribute('uv'), n = geo.getAttribute('position').count;
    const col = new Float32Array(n * 3).fill(1);
    if (img && uv) {
      const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); const px = cx.getImageData(0, 0, W, H).data;
      const c0 = new T.Color(), c1 = new T.Color(o.base), fy = mesh.material.map.flipY;
      for (let i = 0; i < n; i++) {
        const u = uv.getX(i) - Math.floor(uv.getX(i)), v = uv.getY(i) - Math.floor(uv.getY(i));
        const x = Math.min(W - 1, (u * W) | 0), y = Math.min(H - 1, ((fy ? 1 - v : v) * H) | 0), o = (y * W + x) * 4;
        c0.setRGB(px[o] / 255, px[o + 1] / 255, px[o + 2] / 255, T.SRGBColorSpace);
        let r = c0.r / c1.r, gg = c0.g / c1.g, b = c0.b / c1.b; const mx = Math.max(r, gg, b); if (mx > 2.4) { const k = 2.4 / mx; r *= k; gg *= k; b *= k; } // 밝은 색이 한도에 걸려 회색이 되지 않게 색조 유지하며 줄임
        col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
      }
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    geo.userData.vc = true;
    return geo;
  }

  M.parse = parse;
  M.load = function (onProgress) {
    const names = ['sefo', 'tick', 'tower', 'speaker', 'crate', 'shop', 'house', 'lamp', 'dome_vault', 'dome_ball', 'dome_beam', 'dome_podium', 'dome_boss', 'fog_dome_ball', 'fog_dome_hula', 'fog_dome_ribbon', 'fog_pipe_bubble', 'fog_pipe_clump', 'fog_pipe_echo', 'fog_pipe_boss'].filter((n) => window.TG_MODELS && window.TG_MODELS[n]);
    // 지금 고른 주인공·보조의 모델(SEFO 아닌 것)은 처음에 같이 받아 둠 (?hero=·저장값). 못 받으면 SEFO 모습으로 대신(console.warn)
    const heroes = [TG.hero && TG.hero.model, TG.assist && TG.assist.model].filter((n, i, a) => n && n !== 'sefo' && HERO_PACK[n] && a.indexOf(n) === i);
    const total = names.length + heroes.length;
    let done = 0;
    const rest = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 80); });
    const list0 = [];
    let chain = Promise.all(heroes.map((h) => M.ensure(h).catch((e) => console.warn(e.message)))).then(() => undefined);
    names.forEach((n) => { chain = chain.then(rest).then(() => parse(n)).then((g) => { done++; onProgress && onProgress(done / total); list0.push([n, g]); }); });
    heroes.forEach((n) => { chain = chain.then(rest).then(() => M.hero(n).catch((e) => console.warn(e.message))).then(() => { done++; onProgress && onProgress(done / total); }); });
    return chain.then(rest).then(() => list0)
      .then((list) => {
        const G = Object.fromEntries(list);
        const F = -Math.PI / 2; // 이 소품 모델은 앞면이 +x → 카메라 쪽(+z)으로 돌림
        M.sefoGltf = G.sefo;
        M.gltf = Object.assign({ sefo: G.sefo }, M.gltf || {}); // 주인공 모델(11-16 베리·허조교·MOSHEE 는 M.hero 로 받은 것). 보조용 두 번째 사본은 M.parse 로 따로 풂
        M.tick = prop(G.tick, { rotY: F, height: 2.0, mat: { teal: true, gain: 1.25, gamma: 0.9, sat: 1.15, rim: 0.5, spec: 0.55, inst: true } });
        // 배경 소품은 캐릭터·이펙트보다 한 단계 낮은 채도·밝기 (SEFO·안개가 먼저 읽히게). 장애물은 SEFO 허리 높이 아래로 낮게
        M.tower = prop(G.tower, { rotY: F, height: 8.6, mat: { cut: true, gain: 1.08, gamma: 0.95, sat: 0.96, rim: 0.34, spec: 0.22 } });
        M.speaker = prop(G.speaker, { rotY: F, height: 1.9, mat: { cut: true, gain: 1.06, gamma: 0.94, sat: 0.86, rim: 0.36, spec: 0.3 } });
        M.crate = prop(G.crate, { rotY: 0, height: 1.5, mat: { cut: true, gain: 0.98, gamma: 0.98, sat: 0.82, rim: 0.32, spec: 0.18 } });
        if (G.shop) M.shop = prop(G.shop, { rotY: F, height: 7.5, mat: { cut: true, gain: 1.0, gamma: 0.96, sat: 0.84, rim: 0.3, spec: 0.12 } });
        if (G.house) M.house = prop(G.house, { rotY: F, height: 8.2, mat: { cut: true, gain: 1.0, gamma: 0.96, sat: 0.84, rim: 0.3, spec: 0.12 } });
        if (G.lamp) M.lamp = prop(G.lamp, { rotY: F, height: 4.6, mat: { cut: true, gain: 1.05, gamma: 0.95, sat: 0.88, rim: 0.36, spec: 0.3 } });
        // 12-07 세포 「메아리 체조 돔」 3D 모델: 뜀틀·체조 공·평균대·가운데 단상 + 보스 몸(졸린 뜀틀, 수면 모자). 앞면 +z(카메라 쪽) 그대로. 없으면 maps.js 가 옛 도형으로
        if (G.dome_vault && G.dome_ball && G.dome_beam && G.dome_podium) {
          const dm = { cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2 };
          M.dome = { vault: prop(G.dome_vault, { height: 1.5, mat: dm }), ball: prop(G.dome_ball, { height: 2.0, mat: dm }), beam: prop(G.dome_beam, { width: 3.3, mat: dm }), podium: prop(G.dome_podium, { width: 8.4, mat: dm }) };
        }
        if (G.dome_boss) M.domeBoss = bossGeo(G.dome_boss, 5.6);
        // 12-08 안개 졸개·보스 3D(던전별): looks.js LK.build 가 있으면 이걸 씀(없으면 옛 도형). 크기·바닥은 옛 모양 자리에 맞춤 → 얼굴(셰이더) 자리 그대로
        const FG = (n, h, o) => (G[n] ? fogGeo(G[n], h, o) : null), F3 = (M.fog3 = {});
        F3.sefo_dome = { bubble: FG('fog_dome_ball', 1.42, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG('fog_dome_hula', 1.95, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG('fog_dome_ribbon', 1.75, { base: 0x6f94e4, bottom: -0.6, keep: true }) };
        F3.pipe = { bubble: FG('fog_pipe_bubble', 1.4, { base: 0x9c98b8, bottom: -0.62, keep: true }), clump: FG('fog_pipe_clump', 2.05, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG('fog_pipe_echo', 1.7, { base: 0x6f94e4, bottom: -0.64, keep: true }), boss: FG('fog_pipe_boss', 4.9, { base: 0x77729a, bottom: -0.1 }) };
      });
  };
})();
