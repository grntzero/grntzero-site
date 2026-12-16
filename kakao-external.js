/*! kakao-external.js v1 (GRUNT ZERO 2026-12-16) — 카톡 인앱 브라우저에서 열리면 휴대폰 기본 브라우저로 한 번 넘긴다.
 * 순수 JS, 의존성 없음. 카톡 인앱 UA(KAKAOTALK)일 때만 동작. 크롤러·미리보기 수집기는 건드리지 않는다(UA 검사만, 문서 변경 0).
 * 쓰는 법: <script src="/kakao-external.js" defer></script>   (인라인 스크립트가 막힌 CSP에서도 됨: 같은 출처 파일)
 * 옵션(script 태그 data 속성):
 *   data-skip="1"            이 페이지에서는 아무것도 안 함
 *   data-skip-paths="/a,/b"  이 경로(접두사)로 시작하면 안 함 (기본: /api/)
 *   data-mode="banner"       자동 이동 없이 안내 띠만 / data-mode="auto"(기본) 이동 + 실패 시 띠

 *   data-skip-query="e,x"   이 이름의 쿼리가 있으면 안 함
 *   data-delay="1500"        이동 시도 뒤 띠를 띄울 때까지 ms (기본 1500)
 */
(function () {
  'use strict';
  try {
    var ua = navigator.userAgent || '';
    // 진짜 카톡 인앱만: KAKAOTALK + 모바일 OS. 크롤러(kakaotalk-scrap, facebookexternalhit, Googlebot 등)·헤드리스는 제외.
    if (!/KAKAOTALK/i.test(ua)) return;
    if (/scrap|bot|crawl|spider|slurp|preview|facebookexternalhit|facebot|headless|lighthouse|embedly|whatsapp|telegram|twitter|naver|yeti|daum|bing/i.test(ua)) return;
    if (!/Android|iPhone|iPad|iPod/i.test(ua)) return;
    if (window.top !== window.self) return; // iframe 안에서는 안 함

    var me = document.currentScript || (function () {
      var s = document.getElementsByTagName('script');
      for (var i = s.length - 1; i >= 0; i--) if (/kakao-external(\.min)?\.js/.test(s[i].src || '')) return s[i];
      return null;
    })();
    var d = (me && me.dataset) || {};
    if (d.skip && d.skip !== '0' && d.skip !== 'false') return;

    var loc = window.location;
    // 진행 중 페이지는 건드리지 않는다: 로그인 콜백·오류 복귀·API 경로
    var q = loc.search || '';
    if (/[?&#](code|state|error|error_description|id_token|access_token|refresh_token|oauth_token|token|key|sid|session|sessionid|auth|jwt|sig|signature|email|phone|password|otp|ticket|nonce|link|invite|reset)=/i.test(q + (loc.hash ? '&' + loc.hash.slice(1) : ''))) return;
    var sq = (d.skipQuery || '').split(',');   // 이 이름의 쿼리가 있으면 안 함(예: 우리 오류 복귀 표시 e)
    for (var j = 0; j < sq.length; j++) { var k = sq[j].trim(); if (k && new RegExp('[?&]' + k.replace(/[^\w-]/g, '') + '=').test(q)) return; }
    var skipPaths = (d.skipPaths || '/api/').split(',');
    for (var i = 0; i < skipPaths.length; i++) { var sp = skipPaths[i].trim(); if (sp && loc.pathname.indexOf(sp) === 0) return; }

    var mode = d.mode === 'banner' ? 'banner' : 'auto';
    var delay = parseInt(d.delay, 10); if (!(delay >= 0)) delay = 1500;
    var url = loc.href;
    var scheme = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
    var go = window.__keGo || function (u) { loc.href = u; }; // __keGo: 시험용 끼움 자리(운영에선 없음)

    // 한 번만 시도(탭 하나당). 새로고침·뒤로 가기로 다시 와도 자동 이동은 안 함 — 띠만.
    var KEY = 'gz_kakao_ext', tried = false;
    try { tried = !!sessionStorage.getItem(KEY); } catch (e) { tried = false; }
    var dismissedKey = 'gz_kakao_ext_x';

    function banner() {
      try { if (sessionStorage.getItem(dismissedKey)) return; } catch (e) {}
      if (document.getElementById('gz-kakao-ext')) return;
      var b = document.createElement('div'); b.id = 'gz-kakao-ext'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', '브라우저에서 열기 안내');
      b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px)) 12px;background:#fff3d6;color:#222;font:14px/1.4 -apple-system,system-ui,sans-serif;border-top:1px solid #e0c98a';
      var t = document.createElement('span'); t.style.cssText = 'flex:1;min-width:0';
      t.textContent = '카톡 안에서는 로그인이 안 될 수 있어요. 브라우저에서 열어 주세요.';
      var a = document.createElement('a'); a.href = scheme; a.textContent = '브라우저에서 열기';       a.style.cssText = 'flex:none;display:inline-flex;align-items:center;min-height:44px;box-sizing:border-box;background:#222;color:#fff;padding:0 14px;border-radius:8px;text-decoration:none;font-weight:700';
      a.addEventListener('click', function (ev) { ev.preventDefault(); go(scheme); });
      var x = document.createElement('button'); x.type = 'button'; x.textContent = '닫기'; x.setAttribute('aria-label', '안내 닫기');
      x.style.cssText = 'flex:none;min-height:44px;min-width:44px;background:none;border:0;color:#555;font-size:14px;padding:0 8px;cursor:pointer';
      x.addEventListener('click', function () { try { sessionStorage.setItem(dismissedKey, '1'); } catch (e) {} if (b.parentNode) b.parentNode.removeChild(b); });
      b.appendChild(t); b.appendChild(a); b.appendChild(x);
      var host = document.documentElement; if (host) host.appendChild(b); // body 밖: 프레임워크 하이드레이션과 안 부딪힘
    }
    function onReady(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

    if (mode === 'auto' && !tried) {
      try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* 저장 불가면 루프 위험 → 이동 안 하고 띠만 */ onReady(banner); return; }
      go(scheme);
    }
    // 이동이 됐다면 화면이 숨겨지거나 닫힘. 그대로 보이면 실패로 보고 띠를 띄운다.
    var hid = false;
    document.addEventListener('visibilitychange', function () { if (document.hidden) hid = true; });
    window.addEventListener('pagehide', function () { hid = true; });
    setTimeout(function () { if (!hid && !document.hidden) onReady(banner); }, mode === 'banner' ? 0 : delay);
  } catch (e) { /* 어떤 경우에도 페이지를 깨지 않는다 */ }
})();
