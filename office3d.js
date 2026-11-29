/*!
 * 도윤 AI 오피스 — 3D 클레이 오피스 엔진
 * Three.js(로컬 vendor → CDN 폴백) 기반 인터랙티브 3D 클레이 오피스.
 * WebGL/라이브러리를 못 쓰면 기존 2.5D 평면도(office-map.png + 핀)로 자동 폴백한다.
 *
 * window.Office3D.mount(ctx)
 *   ctx = {
 *     stage, canvas, bubbles, labels, strip, pills, skins, chatterBtn, chatterState, status,
 *     onCharacter(id), onZone(zoneId), onFallback(), toast(text),
 *     getLatest() -> [{from, text, ts}],
 *     store: {get(key,fb), set(key,v)}, keys: {skin, chatter}
 *   }
 */
(function (global) {
  'use strict';

  var THREE_SOURCES = [
    'vendor/three.module.min.js',
    'https://unpkg.com/three@0.160.0/build/three.module.min.js',
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'
  ];

  /* ================================================================== *
   * 0. 캐스트 (16014 캐릭터 시트 기준)
   *    찌리리    = 찐핑크 네잎클로버 · 큰 눈
   *    찌리리2   = 연핑크 네잎클로버 · >_< 눈
   *    뮤즈      = 베이지 폭신 곰
   *    키링      = 크림 고양이귀 캐릭터
   * ================================================================== */
  var CAST = [
    {
      id: 'ziriri', name: '찌리리', role: '지휘실 · 컨트롤타워', tag: '대표 비서',
      color: '#FF30A4', color2: '#FF8EC9', accent: '#D11A85',
      kind: 'clover', face: 'round', bigEyes: true, ears: 'clover',
      desk: { x: -3.0, z: -6.15 }, zone: 'command', mention: '@찌리리',
      lines: [
        '오늘 일정 다 정리해 뒀어요', '지휘실 상황판 보는 중이에요', '텔레그램 새 소식 확인 중',
        '메일 세 통 답장했어요', '커피 한 잔 하고 올게요', '보고서 마무리 중이에요'
      ]
    },
    {
      id: 'sub', name: '찌리리2', role: '제작 전담 · 카드뉴스', tag: '제작',
      color: '#FFC5E1', color2: '#FFE4F2', accent: '#F09FC8',
      kind: 'clover', face: 'squint', ears: 'clover',
      desk: { x: -4.3, z: -3.0 }, zone: 'command', mention: '@찌리리2',
      lines: [
        '카드뉴스 만드는 중이에요', '5장 다 채웠어요!', '자료 폴더 정돈 중이에요',
        '이번 픽 색감 예뻐요', '저 지금 집중 모드예요', '컷 나누는 중이에요'
      ]
    },
    {
      id: 'muse', name: '뮤즈', role: '리서치 · 백업 비서', tag: '리서치',
      color: '#E5D2B5', color2: '#F8ECDD', accent: '#C4A681',
      kind: 'plush', ears: 'bear', face: 'happy',
      desk: { x: 0.9, z: -3.0 }, zone: 'command', mention: '@뮤즈',
      lines: [
        '자료 조사 중이에요', '팔레트 색 고르는 중', '출처 확인하고 있어요',
        '아이디어 노트에 적는 중', '논문 두 편 더 찾았어요', '라운지 소파가 최고예요'
      ]
    },
    {
      id: 'keyring', name: '키링', role: '키링 · 링크 보관', tag: '키링',
      color: '#FAF5EE', color2: '#FFFFFF', accent: '#E2D3BF',
      kind: 'cat', ears: 'cat', face: 'happy',
      desk: { x: 2.2, z: -6.15 }, zone: 'command', mention: '@키링',
      lines: [
        '열쇠 잘 챙겼어요', '킁킁 — 링크 냄새가 나요', '키링 대기 중이에요',
        '주소만 넣으면 바로 갈게요', '금색은 언제나 옳아요', '자리 지키는 중이에요'
      ]
    },
    {
      id: 'gemini', name: '제미나이', role: '리서치 어시스턴트', tag: 'Gemini',
      color: '#7DB2F2', color2: '#B0D5FF', accent: '#4A86D8',
      kind: 'blob', hat: 'spark', face: 'round',
      desk: { x: -5.6, z: -6.15 }, zone: 'command', mention: '@제미나이',
      lines: [
        '리서치 돌리는 중이에요', '요약 3줄로 정리했어요', '질문 더 주세요',
        '검색 결과 맞춰보는 중', '구름 한 점 없네요'
      ]
    },
    {
      id: 'chatgpt', name: 'ChatGPT', role: '글쓰기 · 초안', tag: 'GPT',
      color: '#69D3B3', color2: '#A9F0DA', accent: '#2FA98A',
      kind: 'blob', hat: 'glasses', face: 'round',
      desk: { x: -0.4, z: -6.15 }, zone: 'command', mention: '@ChatGPT',
      lines: [
        '문장 다듬는 중이에요', '초안 뽑아 뒀어요', '번역 확인 중',
        '커피가 필요해요', '제목 후보 5개 만들었어요'
      ]
    },
    {
      id: 'cue', name: 'Cue', role: '자료 조사 · 각주', tag: 'Cue',
      color: '#93A0F4', color2: '#C2CAFF', accent: '#6171D8',
      kind: 'blob', hat: 'headphones', face: 'round',
      desk: { x: -1.7, z: -3.0 }, zone: 'command', mention: '@Cue',
      lines: [
        '자료 찾는 중이에요', '논문 3편 훑었어요', '각주 정리 중',
        '음악 들으면서 하는 중', '출처 다시 확인할게요'
      ]
    }
  ];

  var ZONE_LABELS = [
    { id: 'meeting', text: '🏛 대회의실', x: -10.8, y: 3.35, z: -5.0 },
    { id: 'command', text: '💜 지휘실', x: -2.4, y: 3.2, z: -5.4 },
    { id: 'lounge', text: '☕ 라운지', x: 11.9, y: 2.45, z: 2.2 }
  ];

  var ZONE_VIEW = {
    all: { az: 0.22, el: 0.76, zoom: 1.0, target: [0.1, 2.0, -0.6] },
    meeting: { az: 0.06, el: 0.80, zoom: 2.2, target: [-10.8, 1.6, -5.0] },
    command: { az: 0.14, el: 0.78, zoom: 2.2, target: [-2.2, 1.6, -5.0] },
    lounge: { az: 0.52, el: 0.78, zoom: 2.3, target: [11.4, 1.4, 2.6] }
  };

  /* ================================================================== *
   * 0-b. 좌석 · 길찾기 상수
   *    SEATS 는 가구 빌더가 채운다. 앉을 수 있는 자리마다
   *    {id, x, z, y(좌판 높이), yaw(앉은 몸 방향), kind, zone, ap(접근 방향)}
   * ================================================================== */
  var SEATS = [];
  var SEAT_BY_ID = {};
  var BODY_R = 0.36;             // 캐릭터 몸 반지름(m) — 장애물 인플레이션
  var CELL = 0.30;               // 내비게이션 그리드 셀(m)
  var GRID_X0 = -15, GRID_Z0 = -9, GRID_COLS = 100, GRID_ROWS = 60;

  function addSeat(o) {
    if (!o.id) o.id = 'seat' + SEATS.length;
    o.y = o.y == null ? 0.505 : o.y;
    SEATS.push(o);
    SEAT_BY_ID[o.id] = o;
    return o;
  }

  /* 장애물 라벨 — 충돌 AABB 를 만들 때 가구 이름으로 쓴다 */
  function tagBlock(obj, label) {
    obj.userData.blockLabel = label;
    return obj;
  }

  var SKINS = {
    clay: {
      label: '클레이', sw: 'linear-gradient(140deg,#f6ddbd,#d3a071)',
      bg: ['#f6ead9', '#e3cdb2'], fog: '#edddc9',
      floor: '#c48d5c', base: '#7f5232', wall: '#fff7ea', wall2: '#f6e5d0',
      wood: '#f0dcc0', wood2: '#a97a52', metal: '#8f8b96',
      fabric: '#e59aad', fabric2: '#b39ce8', terracotta: '#d47f5f', sage: '#9dbf99', rug: '#f7ecdf', leaf: '#3f8f5d', leaf2: '#68bb82',
      amb: 0.45, dir: 1.55, dirCol: '#ffe7bd', fill: 0.4, exposure: 0.96, glass: '#cfe9ff', glassOp: 0.3,
      neon: 0.0, accent: '#6c4cf1'
    },
    pastel: {
      label: '파스텔', sw: 'linear-gradient(140deg,#ffd9ef,#c8dcff)',
      bg: ['#faf5ff', '#e8ecff'], fog: '#f0f2ff',
      floor: '#eee2f6', base: '#d2c5e6', wall: '#fffafd', wall2: '#f6ecff',
      wood: '#f6e6f2', wood2: '#c3aad6', metal: '#a9a4bd',
      fabric: '#ffc7dd', fabric2: '#c9e8ff', terracotta: '#ffbfc9', sage: '#bfe6cf', rug: '#fdeef7', leaf: '#7fc9a8', leaf2: '#a5e3c4',
      amb: 0.75, dir: 1.25, dirCol: '#fff8ff', fill: 0.58, exposure: 0.98, glass: '#e2f2ff', glassOp: 0.34,
      neon: 0.2, accent: '#8a6ae0'
    },
    dark: {
      label: '다크', sw: 'linear-gradient(140deg,#3b3550,#15121d)',
      bg: ['#1b1826', '#0f0d16'], fog: '#15121d',
      floor: '#3a3240', base: '#241f2c', wall: '#2c2637', wall2: '#241f2e',
      wood: '#5a4550', wood2: '#3a2c36', metal: '#6b6478',
      fabric: '#5b4152', fabric2: '#413a5c', terracotta: '#6b4a42', sage: '#3f5e4e', rug: '#392f42', leaf: '#3f8a6b', leaf2: '#5aab86',
      amb: 0.4, dir: 1.15, dirCol: '#ffd9a8', fill: 0.26, exposure: 1.0, glass: '#7fa8d8', glassOp: 0.18,
      neon: 1.0, accent: '#a98bff'
    },
    neon: {
      label: '네온', sw: 'linear-gradient(140deg,#38f5c7,#c04bff)',
      bg: ['#0c0a1c', '#05040d'], fog: '#090818',
      floor: '#221d3d', base: '#120f22', wall: '#1a1536', wall2: '#150f2c',
      wood: '#3a2f66', wood2: '#241d45', metal: '#6a5fa8',
      fabric: '#41307a', fabric2: '#2f2c6b', terracotta: '#7a3a5a', sage: '#2f6b5e', rug: '#261f4b', leaf: '#2f9f95', leaf2: '#4ad6bf',
      amb: 0.42, dir: 0.95, dirCol: '#a9c8ff', fill: 0.34, exposure: 1.05, glass: '#8ef4ff', glassOp: 0.22,
      neon: 1.8, accent: '#34e7c8'
    }
  };

  /* ================================================================== *
   * 1. 런타임
   * ================================================================== */
  var THREE = null;
  var ctx = null;
  var R = {
    mode: 'none', mounted: false, active: true,
    scene: null, camera: null, renderer: null, clock: null,
    w: 1, h: 1, fit: 30, dpr: 1,
    skin: 'clay', chatter: true, pal: SKINS.clay,
    agents: [], byId: {}, labels: [], pick: [], floor: null,
    cam: { az: 0.22, el: 0.76, zoom: 1.02, taz: 0.22, tel: 0.76, tzoom: 1.02,
           tx: 0.1, ty: 2.0, tz: -0.6, ttx: 0.1, tty: 2.0, ttz: -0.6 },
    m: {}, geom: {}, buf: [],
    raycaster: null, drag: null, moved: 0,
    chatterTimer: 1.6, gatherUntil: 0,
    focusId: null, reducedMotion: false,
    lastFrame: 0
  };

  /* ================================================================== *
   * 2. 유틸
   * ================================================================== */
  function el(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html !== undefined) d.innerHTML = html;
    return d;
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, a, b) { return n < a ? a : (n > b ? b : n); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function status(text) {
    if (!ctx || !ctx.status) return;
    var n = ctx.status;
    n.textContent = text;
    n.classList.add('is-on');
    clearTimeout(status._t);
    status._t = setTimeout(function () { n.classList.remove('is-on'); }, 2600);
  }

  function webglAvailable() {
    try {
      var c = document.createElement('canvas');
      return !!(global.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  function loadThree() {
    var i = 0;
    function attempt() {
      if (i >= THREE_SOURCES.length) return Promise.resolve(null);
      var url = THREE_SOURCES[i++];
      return import(/* webpackIgnore: true */ url)
        .then(function (m) { return (m && m.WebGLRenderer) ? m : null; })
        .catch(function () { return attempt(); });
    }
    return attempt();
  }

  /* ---- 지오메트리 캐시 ---- */
  function rboxGeo(w, h, d, r) {
    r = Math.min(r == null ? 0.08 : r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    var key = 'rb' + [w, h, d, r].map(function (n) { return n.toFixed(3); }).join('_');
    if (R.geom[key]) return R.geom[key];
    var sh = new THREE.Shape();
    var hw = w / 2, hh = h / 2;
    sh.moveTo(-hw + r, -hh);
    sh.lineTo(hw - r, -hh);
    sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
    sh.lineTo(hw, hh - r);
    sh.quadraticCurveTo(hw, hh, hw - r, hh);
    sh.lineTo(-hw + r, hh);
    sh.quadraticCurveTo(-hw, hh, -hw, hh - r);
    sh.lineTo(-hw, -hh + r);
    sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    var geo = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.002, d - 2 * r), bevelEnabled: true,
      bevelSize: r * 0.9, bevelThickness: r * 0.9, bevelSegments: 2, curveSegments: 5, steps: 1
    });
    geo.center();
    R.geom[key] = geo;
    return geo;
  }
  function cylGeo(rt, rb, h, seg) {
    var key = 'cy' + [rt, rb, h, seg].map(function (n) { return (+n).toFixed(3); }).join('_');
    if (R.geom[key]) return R.geom[key];
    R.geom[key] = new THREE.CylinderGeometry(rt, rb, h, seg || 18, 1, false);
    return R.geom[key];
  }
  function sphGeo(r, seg) {
    var key = 'sp' + r + '_' + (seg || 18);
    if (R.geom[key]) return R.geom[key];
    R.geom[key] = new THREE.SphereGeometry(r, seg || 18, Math.max(8, Math.round((seg || 18) * 0.7)));
    return R.geom[key];
  }

  function mesh(geo, mat, x, y, z, parent) {
    var m = new THREE.Mesh(geo, mat);
    if (x !== undefined) m.position.set(x, y || 0, z || 0);
    m.castShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function rbox(w, h, d, r, mat, x, y, z, parent) {
    return mesh(rboxGeo(w, h, d, r), mat, x, y, z, parent);
  }

  /* ---- 캔버스 텍스처 ---- */
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  function woodTexture() {
    var t = canvasTex(256, 256, function (g) {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
      for (var i = 0; i < 8; i++) {
        var y = i * 32;
        g.fillStyle = i % 2 ? 'rgba(120,80,40,0.05)' : 'rgba(255,255,255,0.07)';
        g.fillRect(0, y, 256, 32);
        g.strokeStyle = 'rgba(90,60,30,0.16)'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(256, y + 0.5); g.stroke();
        for (var k = 0; k < 3; k++) {
          g.strokeStyle = 'rgba(110,70,35,0.07)'; g.lineWidth = 1;
          g.beginPath(); var yy = y + 7 + k * 9;
          g.moveTo(0, yy); g.bezierCurveTo(60, yy + 2.4, 150, yy - 2, 256, yy + 1.2); g.stroke();
        }
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(14, 9);
    return t;
  }

  function screenTexture() {
    return canvasTex(256, 160, function (g, w, h) {
      var grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1f3566'); grad.addColorStop(1, '#0e1a38');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(130,205,255,0.9)'; g.fillRect(10, 12, 100, 8);
      g.fillStyle = 'rgba(130,225,195,0.75)';
      for (var i = 0; i < 6; i++) g.fillRect(14, 34 + i * 16, 50 + (i * 37) % 100, 5);
      g.fillStyle = 'rgba(255,195,125,0.8)'; g.fillRect(150, 12, 90, 8);
      g.fillStyle = 'rgba(150,140,255,0.55)'; g.fillRect(0, h - 22, w, 22);
    });
  }

  function skyTexture() {
    return canvasTex(256, 256, function (g, w, h) {
      var grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#a9dcff'); grad.addColorStop(0.55, '#d8f0ff'); grad.addColorStop(1, '#ffeacb');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      [[60, 74, 32], [92, 64, 22], [160, 112, 28], [192, 102, 18], [120, 152, 20]].forEach(function (c) {
        g.beginPath(); g.arc(c[0], c[1], c[2], 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = 'rgba(150,200,150,0.35)';
      g.beginPath(); g.ellipse(60, 226, 90, 46, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(210, 236, 80, 40, 0, 0, Math.PI * 2); g.fill();
    });
  }

  function signTexture() {
    return canvasTex(900, 220, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = '#ffd9a0';
      g.shadowBlur = 38;
      g.fillStyle = '#fff7e6';
      g.font = '800 96px -apple-system, "Apple SD Gothic Neo", "Segoe UI", sans-serif';
      g.fillText('도윤 AI 오피스', w / 2, h / 2 - 14);
      g.shadowBlur = 18;
      g.font = '700 32px -apple-system, "Segoe UI", sans-serif';
      g.fillStyle = 'rgba(255,236,205,0.9)';
      g.fillText('A I   A S S I S T A N T   O F F I C E', w / 2, h / 2 + 70);
    });
  }

  function pictureTexture(kind) {
    return canvasTex(140, 176, function (g, w, h) {
      var base = kind === 1 ? '#f6e7d3' : (kind === 2 ? '#ece5fb' : '#e2f2e9');
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      if (kind === 1) {
        g.fillStyle = '#8ec99b'; g.beginPath(); g.arc(70, 108, 38, Math.PI, 0); g.fill();
        g.fillStyle = '#f2b96c'; g.beginPath(); g.arc(44, 54, 17, 0, Math.PI * 2); g.fill();
      } else if (kind === 2) {
        g.fillStyle = '#b9a6ef'; g.fillRect(30, 56, 32, 70);
        g.fillStyle = '#f6c9de'; g.fillRect(70, 42, 32, 84);
        g.fillStyle = '#8fbfe0'; g.fillRect(50, 30, 32, 30);
      } else {
        g.strokeStyle = '#7fb6a2'; g.lineWidth = 7;
        g.beginPath(); g.arc(70, 88, 32, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(70, 88); g.lineTo(70, 56); g.stroke();
        g.beginPath(); g.moveTo(70, 88); g.lineTo(94, 96); g.stroke();
      }
    });
  }

  function shadowTexture() {
    return canvasTex(64, 64, function (g, w, h) {
      var grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(40,22,60,0.42)');
      grad.addColorStop(0.55, 'rgba(40,22,60,0.18)');
      grad.addColorStop(1, 'rgba(40,22,60,0)');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
    });
  }

  /* ================================================================== *
   * 3. 마운트
   * ================================================================== */
  function mount(context) {
    ctx = context;
    R.reducedMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    bindUI();
    if (!webglAvailable()) {
      fallback('이 브라우저에서는 3D를 켤 수 없어 2.5D 평면도로 보여드릴게요.');
      return;
    }
    status('3D 클레이 오피스 준비 중…');
    loadThree().then(function (t) {
      if (!t) { fallback('3D 라이브러리를 불러오지 못해 2.5D 평면도로 보여드릴게요.'); return; }
      THREE = t;
      try { boot(); } catch (e) {
        if (global.console) console.error('[Office3D] boot failed', e);
        fallback('3D 화면을 그리지 못해 2.5D 평면도로 보여드릴게요.');
      }
    });
  }

  function fallback(msg) {
    R.mode = 'flat';
    if (ctx.stage) ctx.stage.classList.add('is-flat');
    if (ctx.strip) ctx.strip.style.display = 'none';
    if (ctx.chatterBtn && ctx.chatterBtn.parentNode) ctx.chatterBtn.parentNode.style.display = 'none';
    var tools = document.querySelector('.o3d-tools');
    if (tools) tools.style.display = 'none';
    status(msg);
    if (ctx.onFallback) ctx.onFallback();
  }

  function boot() {
    var stage = ctx.stage;
    R.w = stage.clientWidth || 900;
    R.h = stage.clientHeight || 460;
    R.dpr = Math.min(global.devicePixelRatio || 1, 2);

    var renderer = new THREE.WebGLRenderer({ canvas: ctx.canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(R.dpr);
    renderer.setSize(R.w, R.h, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    R.renderer = renderer;

    R.scene = new THREE.Scene();
    R.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
    R.raycaster = new THREE.Raycaster();
    R.clock = new THREE.Clock();

    R.skin = (ctx.store && ctx.store.get(ctx.keys.skin, 'clay')) || 'clay';
    if (!SKINS[R.skin]) R.skin = 'clay';
    R.chatter = ctx.store ? ctx.store.get(ctx.keys.chatter, true) !== false : true;

    buildMaterials();
    buildFloor();
    buildWalls();
    buildMeetingRoom();
    buildCommandRoom();
    buildStudio();
    buildLounge();
    buildNook();
    buildDecor();
    captureObstacles();
    buildNav();
    buildCharacters();
    buildLights();
    buildLabels();

    applySkin(R.skin, true);
    resetCamera();
    bindPointer();
    bindResize();
    updateUIState();

    R.mode = '3d';
    R.mounted = true;
    R.convTimer = 3.2;

    R.agents.forEach(function (a, i) {
      makeBubble(a);
      setTimeout(function () {
        var latest = latestFor(a.def.id);
        if (latest) say(a, latest.text, 7, 'real');
      }, 800 + i * 620);
    });
    setTimeout(function () { status('찌리리 일행이 자리에 앉아 일하고 있어요 · 캐릭터를 눌러 보세요'); }, 1400);
    R.clock.getDelta();
    renderer.setAnimationLoop(frame);
  }

  /* ================================================================== *
   * 4. 재질
   * ================================================================== */
  function buildMaterials() {
    R.woodTex = woodTexture();
    R.shadowTex = shadowTexture();
    var m = R.m = {};
    m.floor = new THREE.MeshStandardMaterial({ color: 0xb47c4a, roughness: 0.66, metalness: 0.02, map: R.woodTex });
    m.base = new THREE.MeshStandardMaterial({ color: 0x8f6140, roughness: 0.92 });
    m.wall = new THREE.MeshStandardMaterial({ color: 0xfff6e7, roughness: 0.97 });
    m.wall2 = new THREE.MeshStandardMaterial({ color: 0xf3e2cb, roughness: 0.97 });
    m.wood = new THREE.MeshStandardMaterial({ color: 0xf7e7cd, roughness: 0.64 });
    m.wood2 = new THREE.MeshStandardMaterial({ color: 0xa97a52, roughness: 0.7 });
    m.metal = new THREE.MeshStandardMaterial({ color: 0x8f8b96, roughness: 0.36, metalness: 0.68 });
    m.dark = new THREE.MeshStandardMaterial({ color: 0x413a52, roughness: 0.6 });
    m.dark2 = new THREE.MeshStandardMaterial({ color: 0x2b2637, roughness: 0.5 });
    m.fabric = new THREE.MeshStandardMaterial({ color: 0xe9a9bb, roughness: 0.95 });
    m.fabric2 = new THREE.MeshStandardMaterial({ color: 0xbda9ef, roughness: 0.95 });
    m.terracotta = new THREE.MeshStandardMaterial({ color: 0xd98d72, roughness: 0.93 });
    m.sage = new THREE.MeshStandardMaterial({ color: 0xa8c4a4, roughness: 0.93 });
    m.rug = new THREE.MeshStandardMaterial({ color: 0xf7ecdf, roughness: 0.99 });
    m.leaf = new THREE.MeshStandardMaterial({ color: 0x4f9e6e, roughness: 0.82 });
    m.leaf2 = new THREE.MeshStandardMaterial({ color: 0x79c391, roughness: 0.82 });
    m.pot = new THREE.MeshStandardMaterial({ color: 0xd8bfa4, roughness: 0.9 });
    m.glass = new THREE.MeshPhysicalMaterial({
      color: 0xd3ecff, transparent: true, opacity: 0.24, roughness: 0.05,
      metalness: 0, side: THREE.DoubleSide, depthWrite: false
    });
    m.warm = new THREE.MeshStandardMaterial({ color: 0xfff3da, emissive: 0xffcf8a, emissiveIntensity: 1.15, roughness: 0.5 });
    m.screen = new THREE.MeshStandardMaterial({ color: 0x24345c, emissive: 0x86bcff, emissiveIntensity: 0.6, roughness: 0.32, map: screenTexture() });
    m.sky = new THREE.MeshStandardMaterial({ color: 0xffffff, map: skyTexture(), roughness: 0.9, emissive: 0x9fd0ff, emissiveIntensity: 0.28 });
    m.paper = new THREE.MeshStandardMaterial({ color: 0xfdfaf3, roughness: 0.9 });
    m.gold = new THREE.MeshStandardMaterial({ color: 0xf2c24e, roughness: 0.25, metalness: 0.92 });
    m.accent = new THREE.MeshStandardMaterial({ color: 0x6c4cf1, emissive: 0x6c4cf1, emissiveIntensity: 0, roughness: 0.5 });
    m.led = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9f7bff, emissiveIntensity: 0, roughness: 0.5 });
    m.white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
  }

  function applySkin(name, first) {
    if (!SKINS[name]) name = 'clay';
    var P = SKINS[name];
    R.skin = name; R.pal = P;
    if (!R.scene) return;
    if (!R.bgTex) R.bgTex = {};
    if (!R.bgTex[name]) {
      R.bgTex[name] = canvasTex(8, 256, function (g, w, h) {
        var grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, P.bg[0]);
        grad.addColorStop(1, P.bg[1]);
        g.fillStyle = grad; g.fillRect(0, 0, w, h);
      });
    }
    R.scene.background = R.bgTex[name];
    R.scene.fog = new THREE.Fog(P.fog, 42, 120);

    var m = R.m;
    m.floor.color.set(P.floor);
    m.base.color.set(P.base);
    m.wall.color.set(P.wall);
    m.wall2.color.set(P.wall2);
    m.wood.color.set(P.wood);
    m.wood2.color.set(P.wood2);
    m.metal.color.set(P.metal);
    m.fabric.color.set(P.fabric);
    m.fabric2.color.set(P.fabric2);
    m.terracotta.color.set(P.terracotta);
    m.sage.color.set(P.sage);
    m.rug.color.set(P.rug);
    m.leaf.color.set(P.leaf);
    m.leaf2.color.set(P.leaf2);
    m.glass.color.set(P.glass);
    m.glass.opacity = P.glassOp;
    m.accent.color.set(P.accent);
    m.accent.emissive.set(P.accent);
    m.accent.emissiveIntensity = 0.4 + P.neon * 1.4;
    m.led.emissive.set(P.accent);
    m.led.emissiveIntensity = P.neon * 2.4;
    m.screen.emissiveIntensity = 0.55 + P.neon * 0.9;

    if (R.lights) {
      R.lights.hemi.intensity = P.amb;
      R.lights.dir.intensity = P.dir;
      R.lights.dir.color.set(P.dirCol);
      R.lights.fill.intensity = P.fill;
    }
    if (R.renderer) R.renderer.toneMappingExposure = P.exposure;
    if (R.neonSign) {
      R.neonSign.material.emissiveIntensity = 0.8 + P.neon * 1.7;
      R.neonSign.material.color.set(name === 'dark' || name === 'neon' ? 0xffffff : 0xfff3df);
    }
    if (ctx.skins) {
      Array.prototype.forEach.call(ctx.skins.querySelectorAll('.skin-btn'), function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-skin') === name);
      });
    }
    if (!first && ctx.toast) ctx.toast('스킨을 "' + P.label + '"(으)로 바꿨어요.');
    if (ctx.store) ctx.store.set(ctx.keys.skin, name);
  }

  /* ================================================================== *
   * 5. 무대 — 바닥 / 벽
   * ================================================================== */
  var ROOM = { w: 30, d: 18, x0: -15, x1: 15, z0: -9, z1: 9, wallH: 5.6 };

  function roundedShape(w, d, r) {
    var hw = w / 2, hh = d / 2;
    var sh = new THREE.Shape();
    sh.moveTo(-hw + r, -hh);
    sh.lineTo(hw - r, -hh); sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
    sh.lineTo(hw, hh - r); sh.quadraticCurveTo(hw, hh, hw - r, hh);
    sh.lineTo(-hw + r, hh); sh.quadraticCurveTo(-hw, hh, -hw, hh - r);
    sh.lineTo(-hw, -hh + r); sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return sh;
  }

  function buildFloor() {
    var geo = new THREE.ExtrudeGeometry(roundedShape(ROOM.w, ROOM.d, 1.6), {
      depth: 0.45, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2, curveSegments: 8
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    geo.translate(0, -geo.boundingBox.max.y, 0);
    var floor = new THREE.Mesh(geo, R.m.floor);
    floor.receiveShadow = true;
    R.scene.add(floor);
    R.floor = floor;

    var bgeo = new THREE.ExtrudeGeometry(roundedShape(ROOM.w + 1.4, ROOM.d + 1.4, 2.0), {
      depth: 0.7, bevelEnabled: true, bevelSize: 0.26, bevelThickness: 0.26, bevelSegments: 2, curveSegments: 8
    });
    bgeo.rotateX(-Math.PI / 2);
    bgeo.computeBoundingBox();
    bgeo.translate(0, -bgeo.boundingBox.max.y, 0);
    var base = new THREE.Mesh(bgeo, R.m.base);
    base.position.y = -0.03;
    base.receiveShadow = true;
    R.scene.add(base);

    var shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 46),
      new THREE.MeshBasicMaterial({ color: 0x2a1830, transparent: true, opacity: 0.18, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.75;
    R.scene.add(shadowPlane);

    /* 러그 */
    addRug(-10.8, -5.0, 5.8, 3.8, R.m.rug);
    addRug(11.9, 2.8, 5.6, 4.2, R.m.fabric2);
    addRug(-11.9, 3.0, 4.8, 3.8, R.m.rug);
    addRug(0.2, 5.2, 4.6, 3.6, R.m.fabric2);
  }

  function addRug(x, z, w, d, mat) {
    var m = new THREE.Mesh(rboxGeo(w, 0.04, d, 0.5), mat);
    m.receiveShadow = true;
    m.position.set(x, 0.022, z);
    R.scene.add(m);
    return m;
  }

  function shadowBlob(r, x, z, parent) {
    var mat = new THREE.MeshBasicMaterial({ map: R.shadowTex, transparent: true, opacity: 0.5, depthWrite: false });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x || 0, 0.035, z || 0);
    m.renderOrder = 1;
    if (parent) parent.add(m);
    return m;
  }

  function buildWalls() {
    var m = R.m;
    var H = ROOM.wallH;
    var back = tagBlock(rbox(ROOM.w + 0.5, H, 0.45, 0.15, m.wall, 0, H / 2, -9.18, R.scene), 'wall');
    back.receiveShadow = true;
    var left = tagBlock(rbox(0.45, H, ROOM.d + 0.3, 0.15, m.wall2, -15.12, H / 2, 0, R.scene), 'wall');
    left.receiveShadow = true;
    var right = tagBlock(rbox(0.4, 2.6, 7.6, 0.13, m.wall2, 15.12, 1.3, -5.1, R.scene), 'wall');
    right.receiveShadow = true;

    rbox(ROOM.w + 0.8, 0.14, 0.55, 0.06, m.wood2, 0, H - 0.07, -9.18, R.scene);
    rbox(0.55, 0.14, ROOM.d + 0.5, 0.06, m.wood2, -15.12, H - 0.07, 0, R.scene);
    rbox(ROOM.w + 0.5, 0.18, 0.5, 0.05, m.wood2, 0, 0.09, -9.15, R.scene);
    rbox(0.5, 0.18, ROOM.d + 0.3, 0.05, m.wood2, -15.08, 0.09, 0, R.scene);

    /* 현관 아치 */
    var doorG = new THREE.Group();
    rbox(2.0, 3.2, 0.22, 0.11, m.wood, 0, 1.6, 0, doorG);
    var arch = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.12, 8, 20, Math.PI), m.wood2);
    arch.position.set(0, 3.2, 0);
    arch.castShadow = true;
    doorG.add(arch);
    mesh(sphGeo(0.08), m.gold, 0.66, 1.5, 0.16, doorG);
    doorG.position.set(-13.9, 0, -8.95);
    R.scene.add(doorG);

    /* 창 */
    var winG = new THREE.Group();
    rbox(4.6, 3.0, 0.1, 0.06, m.sky, 0, 0, 0, winG);
    rbox(4.9, 0.13, 0.18, 0.05, m.wood2, 0, 1.56, 0.05, winG);
    rbox(4.9, 0.13, 0.18, 0.05, m.wood2, 0, -1.56, 0.05, winG);
    rbox(0.13, 3.2, 0.18, 0.05, m.wood2, -2.4, 0, 0.05, winG);
    rbox(0.13, 3.2, 0.18, 0.05, m.wood2, 2.4, 0, 0.05, winG);
    rbox(0.09, 3.0, 0.15, 0.04, m.wood2, 0, 0, 0.06, winG);
    winG.position.set(8.4, 3.0, -8.94);
    R.scene.add(winG);
    [-1, 1].forEach(function (s) {
      rbox(0.45, 3.3, 0.14, 0.07, m.fabric2, 8.4 + s * 2.6, 2.9, -8.82, R.scene);
    });

    /* 네온 사인 */
    var signMat = new THREE.MeshStandardMaterial({
      color: 0xfff3df, emissive: 0xffdca8, emissiveIntensity: 1.0, roughness: 0.5,
      map: signTexture(), transparent: true, alphaTest: 0.04
    });
    rbox(7.9, 2.1, 0.09, 0.06, new THREE.MeshStandardMaterial({ color: 0x2b2338, roughness: 0.72 }), -3.4, 4.1, -8.95, R.scene);
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.86), signMat);
    sign.position.set(-3.4, 4.1, -8.9);
    R.scene.add(sign);
    R.neonSign = sign;
    var halo = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 3.8),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    halo.position.set(-3.4, 4.1, -8.96);
    R.scene.add(halo);

    /* 액자 */
    [1, 2, 3].forEach(function (k, i) {
      var x = -13.0 + i * 1.9;
      rbox(1.25, 1.55, 0.09, 0.045, m.wood2, x, 3.5, -8.9, R.scene);
      var art = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.32), new THREE.MeshStandardMaterial({ map: pictureTexture(k), roughness: 0.85 }));
      art.position.set(x, 3.5, -8.84);
      R.scene.add(art);
    });

    /* 벽 선반 + 책 */
    var shelf = new THREE.Group();
    [0, 0.72, 1.44].forEach(function (y) { rbox(3.4, 0.08, 0.42, 0.035, m.wood, 0, y, 0, shelf); });
    rbox(0.09, 1.7, 0.42, 0.035, m.wood2, -1.7, 0.8, 0, shelf);
    rbox(0.09, 1.7, 0.42, 0.035, m.wood2, 1.7, 0.8, 0, shelf);
    for (var i = 0; i < 15; i++) {
      var bw = rnd(0.1, 0.17), bh = rnd(0.34, 0.5);
      var col = ['#e58b6d', '#7fb2d8', '#e8c46a', '#9c8ad8', '#79c0a4', '#e58cae', '#f7f3ee'][i % 7];
      var book = new THREE.Mesh(rboxGeo(bw, bh, 0.28, 0.02), new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }));
      book.position.set(-1.5 + (i % 10) * 0.2, 0.09 + Math.floor(i / 10) * 0.72 + bh / 2, 0);
      book.castShadow = true;
      shelf.add(book);
    }
    shelf.position.set(-1.4, 0.55, -8.86);
    R.scene.add(shelf);

    /* 게시판 */
    rbox(2.8, 1.7, 0.07, 0.05, m.wood2, 4.4, 3.0, -8.92, R.scene);
    rbox(2.6, 1.54, 0.05, 0.04, m.paper, 4.4, 3.0, -8.88, R.scene).castShadow = false;
    for (var n = 0; n < 9; n++) {
      var note = rbox(0.3, 0.28, 0.02, 0.01, new THREE.MeshStandardMaterial({
        color: ['#ffd166', '#ff9dc0', '#9ad7c0', '#a8c8ff'][n % 4], roughness: 0.9
      }), 3.5 + (n % 3) * 0.45, 3.5 - Math.floor(n / 3) * 0.45, -8.85, R.scene);
      note.rotation.z = rnd(-0.12, 0.12);
      note.castShadow = false;
    }

    /* 벽등 */
    [[-7.6], [1.4], [12.6]].forEach(function (p) {
      var lamp = mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.26, 14), m.warm, p[0], 4.25, -8.9, R.scene);
      lamp.castShadow = false;
      var armB = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), m.wood2, p[0], 4.44, -9.06, R.scene);
      armB.rotation.x = -0.55;
    });

    /* LED 몰딩 */
    var led1 = rbox(ROOM.w - 0.5, 0.04, 0.04, 0.012, m.led, 0, 0.26, -8.94, R.scene);
    led1.castShadow = false;
    var led2 = rbox(0.04, 0.04, ROOM.d - 0.6, 0.012, m.led, -14.88, 0.26, 0, R.scene);
    led2.castShadow = false;
  }

  /* ================================================================== *
   * 6. 존
   * ================================================================== */
  function buildMeetingRoom() {
    var m = R.m;
    var G = new THREE.Group();

    /* 유리벽 (문은 x=-7.2 벽 가운데) */
    function glassPanel(w, h, x, y, z, ry) {
      var g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m.glass);
      g.position.set(x, y, z);
      if (ry) g.rotation.y = ry;
      G.add(tagBlock(g, 'glass wall'));
      return g;
    }
    glassPanel(2.4, 3.0, -7.2, 1.5, -7.05, -Math.PI / 2);
    glassPanel(2.4, 3.0, -7.2, 1.5, -2.95, -Math.PI / 2);
    glassPanel(7.2, 3.0, -10.8, 1.5, -1.8);
    [[-7.2, -8.2], [-7.2, -5.9], [-7.2, -4.7], [-7.2, -1.8], [-14.4, -1.8], [-10.8, -1.8]].forEach(function (p) {
      rbox(0.12, 3.1, 0.12, 0.04, m.wood2, p[0], 1.55, p[1], G);
    });
    rbox(6.6, 0.12, 0.13, 0.04, m.wood2, -10.8, 3.03, -1.8, G);
    rbox(0.13, 0.12, 2.6, 0.04, m.wood2, -7.2, 3.03, -7.05, G);
    rbox(0.13, 0.12, 2.6, 0.04, m.wood2, -7.2, 3.03, -2.95, G);
    /* 문 손잡이 */
    mesh(sphGeo(0.05), m.gold, -7.18, 1.1, -4.9, G);

    /* 테이블 */
    var tx = -10.8, tz = -5.0;
    tagBlock(rbox(5.0, 0.15, 1.9, 0.07, m.wood, tx, 0.92, tz, G), 'meeting table');
    rbox(4.6, 0.08, 1.6, 0.05, m.wood2, tx, 0.84, tz, G);
    [[-1.8, -0.6], [1.8, -0.6], [-1.8, 0.6], [1.8, 0.6]].forEach(function (o) {
      mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.8, 10), m.wood2, tx + o[0], 0.4, tz + o[1], G);
    });
    rbox(0.62, 0.04, 0.42, 0.02, m.paper, tx - 1.1, 1.01, tz, G);
    var lap = buildLaptopProp();
    lap.position.set(tx + 0.95, 1.0, tz + 0.02);
    lap.rotation.y = Math.PI - 0.18;
    G.add(lap);
    var cupG = buildCup(0.085);
    cupG.position.set(tx + 0.1, 1.0, tz - 0.4);
    G.add(cupG);
    G.add(placePlantAt(tx + 1.9, tz + 0.45, 0.3));

    /* 의자 — 실제로 앉는 자리로 등록 */
    [[-1.7, -1.3], [0, -1.3], [1.7, -1.3], [-1.7, 1.3], [0, 1.3], [1.7, 1.3]].forEach(function (c, i) {
      var ch = tagBlock(buildChair(), 'meeting chair');
      ch.position.set(tx + c[0], 0, tz + c[1]);
      ch.rotation.y = c[1] < 0 ? 0 : Math.PI;
      G.add(ch);
      var north = c[1] < 0;
      addSeat({
        id: 'meet-' + i, x: tx + c[0], z: tz + c[1], y: 0.505,
        yaw: north ? 0 : Math.PI, kind: 'meeting', zone: 'meeting',
        side: north ? 'north' : 'south',
        ap: { x: 0, z: north ? -1 : 1 }, label: '대회의실 의자 ' + (i + 1)
      });
    });

    var endCh1 = tagBlock(buildChair(), 'meeting chair');
    endCh1.position.set(tx - 3.1, 0, tz);
    endCh1.rotation.y = Math.PI / 2;
    G.add(endCh1);
    var endCh2 = tagBlock(buildChair(), 'meeting chair');
    endCh2.position.set(tx + 3.1, 0, tz);
    endCh2.rotation.y = -Math.PI / 2;
    G.add(endCh2);

    /* TV */
    rbox(2.3, 1.35, 0.09, 0.045, m.dark2, -10.8, 2.75, -8.85, G);
    var tv = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.18), m.screen);
    tv.position.set(-10.8, 2.75, -8.79);
    G.add(tv);

    /* 화이트보드 */
    rbox(0.09, 1.85, 3.4, 0.05, m.wood2, -14.86, 2.4, -5.2, G);
    var board = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.6), new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.32 }));
    board.rotation.y = Math.PI / 2;
    board.position.set(-14.79, 2.4, -5.2);
    G.add(board);
    [0.38, 0.1, -0.2].forEach(function (y, i) {
      var line = new THREE.Mesh(new THREE.PlaneGeometry(2.1 - i * 0.4, 0.04), new THREE.MeshBasicMaterial({ color: [0x6c8cd8, 0xd88c8c, 0x6cc09a][i] }));
      line.rotation.y = Math.PI / 2;
      line.position.set(-14.77, 2.74 + y, -5.35);
      G.add(line);
    });

    G.add(tagBlock(placePlantAt(-14.0, -7.9, 0.95), 'plant'));
    G.add(tagBlock(placePlantAt(-8.0, -7.9, 0.8), 'plant'));
    R.scene.add(G);
  }

  function buildCommandRoom() {
    var m = R.m;
    var G = new THREE.Group();
    CAST.forEach(function (def) {
      var d = tagBlock(buildDesk(), 'desk');
      d.position.set(def.desk.x, 0, def.desk.z);
      G.add(d);
      var ch = tagBlock(buildChair(), 'chair');
      ch.position.set(def.desk.x + 0.62, 0, def.desk.z - 1.2);
      G.add(ch);
      shadowBlob(1.05, def.desk.x, def.desk.z - 1.05, G).material.opacity = 0.32;
      /* 캐릭터가 실제로 앉는 자리 — 책상 뒤 의자 */
      addSeat({
        id: 'desk-' + def.id, x: def.desk.x + 0.62, z: def.desk.z - 1.2, y: 0.505,
        yaw: 0, kind: 'desk', zone: 'command', owner: def.id,
        ap: { x: 0, z: -1 }, label: def.name + ' 책상 의자'
      });
    });

    /* 책상 칸막이 */
    [-3.0, -0.4].forEach(function (x) {
      tagBlock(rbox(0.06, 0.44, 0.95, 0.03, m.fabric2, x, 1.0, -3.0, G), 'partition');
    });

    /* 캐비닛 */
    for (var i = 0; i < 2; i++) {
      var cab = new THREE.Group();
      rbox(1.2, 1.6, 0.66, 0.055, m.wood2, 0, 0.8, 0, cab);
      rbox(0.9, 0.045, 0.045, 0.02, m.metal, 0, 1.28, 0.32, cab);
      rbox(0.9, 0.045, 0.045, 0.02, m.metal, 0, 0.78, 0.32, cab);
      cab.position.set(4.9, 0, -2.7 + i * 0.78);
      G.add(tagBlock(cab, 'cabinet'));
    }

    /* 정수기 */
    var cooler = new THREE.Group();
    rbox(0.42, 0.92, 0.42, 0.07, m.paper, 0, 0.46, 0, cooler);
    var bottle = mesh(cylGeo(0.19, 0.19, 0.42, 14), new THREE.MeshPhysicalMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.62, roughness: 0.1 }), 0, 1.12, 0, cooler);
    bottle.castShadow = false;
    cooler.position.set(3.7, 0, -1.5);
    G.add(tagBlock(cooler, 'water cooler'));

    G.add(tagBlock(placePlantAt(3.4, -7.6, 0.8), 'plant'));
    R.scene.add(G);
  }

  function buildDesk() {
    var m = R.m;
    var g = new THREE.Group();
    rbox(2.2, 0.085, 1.05, 0.04, m.wood, 0, 0.79, 0, g);
    rbox(0.085, 0.76, 1.0, 0.028, m.wood2, -1.03, 0.39, 0, g);
    rbox(0.085, 0.76, 1.0, 0.028, m.wood2, 1.03, 0.39, 0, g);
    rbox(2.05, 0.42, 0.06, 0.028, m.wood2, 0, 0.54, -0.48, g);
    rbox(0.62, 0.42, 0.82, 0.04, m.wood2, 0.68, 0.5, 0.02, g);
    rbox(0.28, 0.032, 0.032, 0.014, m.metal, 0.68, 0.59, 0.43, g);

    mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.26, 10), m.dark, 0, 0.97, -0.29, g);
    rbox(0.42, 0.03, 0.2, 0.02, m.dark, 0, 0.84, -0.29, g);
    var screen = rbox(0.92, 0.54, 0.05, 0.04, m.dark2, 0, 1.2, -0.31, g);
    screen.rotation.x = -0.05;
    /* 모니터는 의자 쪽(-z)을 바라본다 */
    var face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.46), m.screen);
    face.position.set(0, 1.2, -0.278);
    face.rotation.set(-0.05, 0, 0);
    g.add(face);

    rbox(0.58, 0.026, 0.19, 0.012, m.paper, 0, 0.85, 0.16, g);
    mesh(sphGeo(0.048), m.paper, 0.5, 0.862, 0.16, g).scale.set(1, 0.6, 0.8);

    var cup = buildCup(0.08);
    cup.position.set(-0.86, 0.83, 0.24);
    g.add(cup);
    rbox(0.36, 0.03, 0.26, 0.02, m.paper, editorSafe(-0.78), 0.84, -0.16, g).rotation.y = 0.35;

    var lamp = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.035, 12), m.metal, 0, 0.02, 0, lamp);
    mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.46, 8), m.metal, 0, 0.25, 0, lamp).rotation.z = 0.16;
    var shade = mesh(new THREE.ConeGeometry(0.15, 0.19, 14, 1, true), m.warm, 0.055, 0.5, 0, lamp);
    shade.material = m.warm;
    lamp.position.set(0.94, 0.84, 0.3);
    g.add(lamp);

    var pl = placePlantAt(0, 0, 0.32);
    pl.position.set(0.86, 0.84, -0.28);
    g.add(pl);
    return g;
  }

  function editorSafe(n) { return n; }

  function buildChair() {
    var m = R.m;
    var g = new THREE.Group();
    rbox(0.54, 0.09, 0.52, 0.07, m.fabric2, 0, 0.46, 0, g);
    rbox(0.52, 0.54, 0.08, 0.05, m.dark, 0, 0.74, -0.23, g);
    mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.28, 8), m.metal, 0, 0.26, 0, g);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 10), m.dark, 0, 0.08, 0, g);
    for (var i = 0; i < 4; i++) {
      var a = (Math.PI / 2) * i + Math.PI / 4;
      var leg = rbox(0.05, 0.04, 0.36, 0.018, m.dark, Math.sin(a) * 0.15, 0.065, Math.cos(a) * 0.15, g);
      leg.rotation.y = a;
    }
    return g;
  }

  function buildStudio() {
    var m = R.m;
    var G = new THREE.Group();

    /* 배경지 */
    var paper = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshStandardMaterial({ color: 0xfff4e4, roughness: 0.95, side: THREE.DoubleSide }));
    paper.position.set(6.2, 1.7, -8.2);
    G.add(paper);
    var roll = mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.9, 14), m.paper, 6.2, 3.1, -8.22, G);
    roll.rotation.z = Math.PI / 2;
    [-1, 1].forEach(function (s) {
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8), m.metal, 6.2 + s * 1.5, 1.6, -8.22, G);
      mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.045, 12), m.metal, 6.2 + s * 1.5, 0.03, -8.22, G);
    });

    /* 소프트박스 */
    var box = new THREE.Group();
    rbox(0.65, 0.8, 0.24, 0.07, m.dark, 0, 0.4, 0, box);
    var panel = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.66), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e2, emissiveIntensity: 1.5, roughness: 0.4 }));
    panel.position.set(0, 0.4, 0.13);
    box.add(panel);
    mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.6, 8), m.metal, 0, 0.8, 0, box);
    mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.045, 12), m.metal, 0, 0.03, 0, box);
    box.position.set(8.0, 0, -6.8);
    box.rotation.y = -0.6;
    G.add(box);

    /* 카메라 */
    var camG = new THREE.Group();
    rbox(0.3, 0.24, 0.36, 0.045, m.dark2, 0, 1.45, 0, camG);
    var lens = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 12), m.dark, 0, 1.45, 0.25, camG);
    lens.rotation.x = Math.PI / 2;
    for (var i = 0; i < 3; i++) {
      var a = (Math.PI * 2 / 3) * i;
      var leg = mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.45, 6), m.metal, Math.sin(a) * 0.2, 0.7, Math.cos(a) * 0.2, camG);
      leg.rotation.z = Math.cos(a) * 0.2;
      leg.rotation.x = -Math.sin(a) * 0.2;
    }
    camG.position.set(6.1, 0, -5.2);
    camG.rotation.y = Math.PI + 0.2;
    G.add(camG);

    var stool = tagBlock(buildChair(), 'chair');
    stool.position.set(6.3, 0, -6.9);
    stool.rotation.y = Math.PI;
    G.add(stool);
    addSeat({
      id: 'studio-0', x: 6.3, z: -6.9, y: 0.505, yaw: Math.PI, kind: 'chair', zone: 'studio',
      ap: { x: 0, z: 1 }, label: '스튜디오 스툴'
    });

    rbox(1.1, 0.085, 0.6, 0.035, m.wood, 8.0, 0.6, -4.6, G);
    rbox(0.08, 0.58, 0.52, 0.028, m.wood2, 7.55, 0.3, -4.6, G);
    rbox(0.08, 0.58, 0.52, 0.028, m.wood2, 8.45, 0.3, -4.6, G);
    var c1 = buildCup(0.08); c1.position.set(7.8, 0.64, -4.6); G.add(c1);
    rbox(0.26, 0.2, 0.03, 0.02, m.paper, 8.25, 0.71, -4.6, G).rotation.y = 0.4;

    G.add(placePlantAt(8.6, -2.4, 0.85));
    R.scene.add(G);
  }

  function buildLounge() {
    var m = R.m;
    var G = new THREE.Group();

    var sofa = new THREE.Group();
    rbox(3.4, 0.44, 1.4, 0.19, m.terracotta, 0, 0.33, 0, sofa);
    rbox(3.4, 0.76, 0.28, 0.13, m.terracotta, 0, 0.75, -0.58, sofa);
    rbox(0.28, 0.54, 1.4, 0.13, m.terracotta, -1.56, 0.5, 0, sofa);
    rbox(0.28, 0.54, 1.4, 0.13, m.terracotta, 1.56, 0.5, 0, sofa);
    [-0.95, 0, 0.95].forEach(function (x) { rbox(0.86, 0.18, 1.02, 0.11, m.fabric2, x, 0.6, 0.1, sofa); });
    sofa.position.set(11.4, 0, 0.4);
    sofa.rotation.y = Math.PI;
    G.add(tagBlock(sofa, 'sofa'));
    /* 소파 좌석 3개 — 쿠션 위에 앉는다 */
    [-0.95, 0, 0.95].forEach(function (x, i) {
      addSeat({
        id: 'sofa-' + i, x: 11.4 - x, z: 0.3, y: 0.69, yaw: Math.PI,
        kind: 'sofa', zone: 'lounge', ap: { x: 0, z: -1 }, label: '라운지 소파 ' + (i + 1)
      });
    });

    var sofa2 = new THREE.Group();
    rbox(1.3, 0.44, 2.4, 0.19, m.terracotta, 0, 0.33, 0, sofa2);
    rbox(0.28, 0.76, 2.4, 0.13, m.terracotta, 0.52, 0.75, 0, sofa2);
    rbox(1.0, 0.18, 2.0, 0.11, m.fabric2, -0.05, 0.6, 0, sofa2);
    sofa2.position.set(13.5, 0, 2.2);
    sofa2.rotation.y = Math.PI;
    G.add(sofa2);
    shadowBlob(2.2, 12.4, 1.5, G).material.opacity = 0.38;

    [[10.6, 0.86, 0.9], [12.3, 0.86, 0.9]].forEach(function (p, i) {
      var c = rbox(0.46, 0.42, 0.18, 0.13, i ? m.paper : m.rug, p[0], p[1], p[2], G);
      c.rotation.z = 0.1;
    });

    var table = new THREE.Group();
    mesh(cylGeo(0.88, 0.88, 0.085, 24), m.wood, 0, 0.42, 0, table);
    mesh(cylGeo(0.18, 0.24, 0.38, 12), m.wood2, 0, 0.21, 0, table);
    mesh(cylGeo(0.46, 0.5, 0.045, 20), m.wood2, 0, 0.02, 0, table);
    var t1 = buildCup(0.08); t1.position.set(0.26, 0.47, 0.16); table.add(t1);
    var t2 = buildCup(0.07); t2.position.set(-0.24, 0.47, -0.12); table.add(t2);
    rbox(0.42, 0.04, 0.3, 0.02, m.paper, 0.04, 0.49, -0.34, table).rotation.y = 0.35;
    table.position.set(11.8, 0, 3.4);
    G.add(tagBlock(table, 'coffee table'));

    /* 바 */
    var bar = new THREE.Group();
    rbox(1.05, 0.98, 5.4, 0.09, m.wood, 0, 0.49, 0, bar);
    rbox(1.24, 0.1, 5.6, 0.05, m.wood2, 0, 1.02, 0, bar);
    rbox(1.1, 0.44, 5.4, 0.05, m.sage, 0, 0.27, 0, bar);
    var machine = new THREE.Group();
    rbox(0.5, 0.42, 0.42, 0.06, m.metal, 0, 0.21, 0, machine);
    rbox(0.42, 0.09, 0.34, 0.03, m.dark, 0, 0.47, 0, machine);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.13, 10), m.dark, 0.13, 0.11, 0.22, machine);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.13, 10), m.dark, -0.13, 0.11, 0.22, machine);
    machine.position.set(0, 1.07, -0.9);
    bar.add(machine);
    for (var i = 0; i < 6; i++) {
      var cc = buildCup(0.065);
      cc.position.set(rnd(-0.28, 0.28), 1.07, rnd(-0.1, 1.9));
      bar.add(cc);
    }
    var cake = new THREE.Mesh(rboxGeo(0.58, 0.46, 0.76, 0.055), new THREE.MeshPhysicalMaterial({ color: 0xe4f3ff, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }));
    cake.position.set(0, 1.32, 1.65);
    bar.add(cake);
    [-1.7, 0, 1.7].forEach(function (z, i) {
      var st = new THREE.Group();
      mesh(cylGeo(0.26, 0.24, 0.1, 16), m.fabric2, 0, 0.58, 0, st);
      mesh(cylGeo(0.042, 0.042, 0.52, 8), m.metal, 0, 0.28, 0, st);
      mesh(cylGeo(0.19, 0.21, 0.04, 14), m.metal, 0, 0.02, 0, st);
      st.position.set(-1.05, 0, z);
      bar.add(tagBlock(st, 'bar stool'));
      addSeat({
        id: 'bar-' + i, x: 14.35 - 1.05, z: 4.2 + z, y: 0.63, yaw: Math.PI / 2,
        kind: 'stool', zone: 'lounge', ap: { x: -1, z: 0 }, label: '바 스툴 ' + (i + 1)
      });
    });
    bar.position.set(14.35, 0, 4.2);
    G.add(tagBlock(bar, 'bar counter'));

    var fl = new THREE.Group();
    mesh(cylGeo(0.26, 0.3, 0.05, 16), m.metal, 0, 0.025, 0, fl);
    mesh(cylGeo(0.032, 0.032, 1.9, 8), m.metal, 0, 0.95, 0, fl);
    var shade = mesh(new THREE.ConeGeometry(0.36, 0.42, 18, 1, true), m.warm, 0, 1.95, 0, fl);
    shade.material = m.warm;
    fl.position.set(9.6, 0, 6.6);
    G.add(fl);

    G.add(tagBlock(placePlantAt(9.4, -1.0, 0.9), 'plant'));
    G.add(tagBlock(placePlantAt(14.2, 7.9, 1.0), 'plant'));
    G.add(tagBlock(placePlantAt(12.9, 7.6, 0.7), 'plant'));
    R.scene.add(G);
  }

  function buildNook() {
    var m = R.m;
    var G = new THREE.Group();
    function armchair(x, z, rot) {
      var g = new THREE.Group();
      rbox(0.98, 0.4, 0.94, 0.2, m.sage, 0, 0.3, 0, g);
      rbox(0.98, 0.6, 0.22, 0.15, m.sage, 0, 0.62, -0.37, g);
      [-1, 1].forEach(function (s) { rbox(0.2, 0.46, 0.92, 0.13, m.sage, s * 0.4, 0.47, 0, g); });
      rbox(0.74, 0.15, 0.7, 0.1, m.rug, 0, 0.5, 0.06, g);
      mesh(cylGeo(0.06, 0.06, 0.22, 8), m.wood2, 0, 0.11, 0, g);
      g.position.set(x, 0, z);
      g.rotation.y = rot;
      return g;
    }
    var ac1 = armchair(-13.2, 2.4, 0.55);
    var ac2 = armchair(-10.8, 2.4, -0.55);
    G.add(tagBlock(ac1, 'armchair'));
    G.add(tagBlock(ac2, 'armchair'));
    addSeat({
      id: 'nook-0', x: -13.2, z: 2.4, y: 0.575, yaw: 0.55, kind: 'armchair', zone: 'lounge',
      ap: { x: Math.sin(0.55), z: Math.cos(0.55) }, label: '라운지 암체어 1'
    });
    addSeat({
      id: 'nook-1', x: -10.8, z: 2.4, y: 0.575, yaw: -0.55, kind: 'armchair', zone: 'lounge',
      ap: { x: Math.sin(-0.55), z: Math.cos(-0.55) }, label: '라운지 암체어 2'
    });
    var tb = new THREE.Group();
    mesh(cylGeo(0.46, 0.46, 0.065, 18), m.wood, 0, 0.4, 0, tb);
    mesh(cylGeo(0.09, 0.12, 0.38, 10), m.wood2, 0, 0.2, 0, tb);
    var ncup = buildCup(0.075); ncup.position.set(0.11, 0.45, 0.05); tb.add(ncup);
    rbox(0.3, 0.035, 0.24, 0.015, m.paper, -0.1, 0.46, -0.1, tb).rotation.y = -0.3;
    tb.position.set(-12.0, 0, 3.8);
    G.add(tagBlock(tb, 'nook table'));
    rbox(2.2, 0.3, 0.5, 0.05, m.wood2, -13.9, 0.15, 6.4, G);
    G.add(placePlantAt(-14.3, 6.4, 0.7));
    G.add(placePlantAt(-13.1, 6.4, 0.55));
    rbox(1.7, 2.1, 0.07, 0.045, m.wood2, -14.88, 2.7, 1.2, G);
    var poster = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.9), new THREE.MeshStandardMaterial({ map: pictureTexture(2), roughness: 0.85 }));
    poster.rotation.y = Math.PI / 2;
    poster.position.set(-14.82, 2.7, 1.2);
    G.add(poster);
    R.scene.add(G);
  }

  function buildDecor() {
    var m = R.m;

    /* 앞쪽 모임 공간: 둥근 러그 + 쿠션 + 낮은 테이블 */
    var table = new THREE.Group();
    mesh(cylGeo(0.78, 0.78, 0.08, 22), m.wood, 0, 0.36, 0, table);
    mesh(cylGeo(0.16, 0.22, 0.32, 12), m.wood2, 0, 0.18, 0, table);
    var l1 = buildLaptopProp(); l1.position.set(0.1, 0.42, 0.05); l1.rotation.y = 0.3; table.add(l1);
    var lcup = buildCup(0.07); lcup.position.set(-0.4, 0.42, -0.1); table.add(lcup);
    table.position.set(0.2, 0, 5.2);
    R.scene.add(tagBlock(table, 'lounge table'));

    [[2.2, 4.2, '#ffd166'], [-1.9, 4.0, '#9ad7c0'], [1.9, 6.4, '#ff9dc0'], [-2.0, 6.6, '#a8c8ff']].forEach(function (c, i) {
      var cushion = rbox(0.8, 0.34, 0.8, 0.14, new THREE.MeshStandardMaterial({ color: c[2], roughness: 0.92 }), c[0], 0.17, c[1], R.scene);
      cushion.rotation.y = rnd(-0.4, 0.4);
    });

    /* 가운데 공용 테이블 */
    var communal = new THREE.Group();
    rbox(2.1, 0.1, 0.9, 0.05, m.wood, 0, 1.0, 0, communal);
    rbox(0.12, 0.98, 0.8, 0.03, m.wood2, -0.9, 0.49, 0, communal);
    rbox(0.12, 0.98, 0.8, 0.03, m.wood2, 0.9, 0.49, 0, communal);
    var cc1 = buildCup(0.075); cc1.position.set(-0.5, 1.06, 0.12); communal.add(cc1);
    var cc2 = buildCup(0.075); cc2.position.set(0.55, 1.06, -0.1); communal.add(cc2);
    rbox(0.36, 0.035, 0.26, 0.015, m.paper, 0.05, 1.07, 0.05, communal).rotation.y = -0.4;
    [-0.65, 0.65].forEach(function (x) {
      [-0.95, 0.95].forEach(function (z) {
        var st = new THREE.Group();
        mesh(cylGeo(0.24, 0.22, 0.09, 14), m.fabric2, 0, 0.66, 0, st);
        mesh(cylGeo(0.04, 0.04, 0.62, 8), m.metal, 0, 0.33, 0, st);
        mesh(cylGeo(0.18, 0.2, 0.04, 12), m.metal, 0, 0.02, 0, st);
        st.position.set(x, 0, z);
        communal.add(tagBlock(st, 'stool'));
        var wx = 2.8 + x, wz = 3.6 + z;
        var yaw = Math.atan2(2.8 - wx, 3.6 - wz);
        addSeat({
          id: 'comm-' + (x > 0 ? 'r' : 'l') + (z > 0 ? 'f' : 'b'), x: wx, z: wz, y: 0.705,
          yaw: yaw, kind: 'stool', zone: 'lounge',
          ap: { x: Math.sin(yaw), z: Math.cos(yaw) }, label: '공용 테이블 스툴'
        });
      });
    });
    communal.position.set(2.8, 0, 3.6);
    R.scene.add(tagBlock(communal, 'communal table'));

    /* 커피 카트 */
    var cart = new THREE.Group();
    rbox(1.0, 0.6, 0.6, 0.06, m.wood2, 0, 0.5, 0, cart);
    rbox(1.05, 0.06, 0.64, 0.03, m.wood, 0, 0.83, 0, cart);
    [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].forEach(function (p) {
      mesh(cylGeo(0.05, 0.05, 0.24, 8), m.metal, p[0], 0.12, p[1], cart).rotation.z = Math.PI / 2;
    });
    var ccup = buildCup(0.07); ccup.position.set(0.22, 0.87, 0.02); cart.add(ccup);
    var ccup2 = buildCup(0.07); ccup2.position.set(-0.05, 0.87, -0.1); cart.add(ccup2);
    cart.position.set(-4.4, 0, 6.9);
    cart.rotation.y = 0.4;
    R.scene.add(cart);

    /* 콘솔 + 화분 */
    rbox(0.4, 0.65, 0.5, 0.05, m.wood2, 4.2, 0.33, 7.4, R.scene);
    rbox(2.5, 0.06, 0.56, 0.03, m.wood, 4.2, 0.68, 7.4, R.scene);
    R.scene.add(tagBlock(placePlantAt(3.3, 7.4, 0.6), 'plant'));
    R.scene.add(tagBlock(placePlantAt(5.1, 7.4, 0.5), 'plant'));
    R.scene.add(tagBlock(placePlantAt(7.4, 1.4, 1.0), 'plant'));
    R.scene.add(tagBlock(placePlantAt(7.7, 5.6, 0.75), 'plant'));
    R.scene.add(tagBlock(placePlantAt(-3.2, 2.0, 1.1), 'plant'));
    R.scene.add(tagBlock(placePlantAt(6.4, -1.2, 0.7), 'plant'));

    /* 팬던트 조명 */
    [[-3.0, -6.15], [0.9, -6.15], [-1.7, -3.0], [0.2, 5.2], [11.8, 2.4]].forEach(function (p) {
      var g = new THREE.Group();
      mesh(new THREE.CylinderGeometry(0.014, 0.014, 4.2, 6), m.dark2, 0, 5.3, 0, g);
      var shade = mesh(new THREE.ConeGeometry(0.44, 0.32, 20, 1, true), m.warm, 0, 3.75, 0, g);
      shade.material = m.warm;
      mesh(sphGeo(0.1, 12), m.warm, 0, 3.68, 0, g).castShadow = false;
      g.position.set(p[0], 0, p[1]);
      R.scene.add(g);
    });

    /* 앞 난간 */
    rbox(ROOM.w - 1.0, 0.08, 0.1, 0.035, m.wood2, 0, 0.82, 8.9, R.scene);
    for (var i = 0; i < 13; i++) {
      rbox(0.045, 0.82, 0.045, 0.018, m.metal, -13.5 + i * 2.25, 0.41, 8.9, R.scene);
    }

    /* 라운지 네온 링 */
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.035, 8, 40), m.led);
    ring.position.set(14.88, 3.2, -1.6);
    ring.rotation.y = Math.PI / 2;
    R.scene.add(ring);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 8, 30), m.led);
    ring2.position.set(14.88, 3.2, 0.2);
    ring2.rotation.y = Math.PI / 2;
    R.scene.add(ring2);

    /* 통로 러그 */
    addRug(3.6, -1.5, 5.2, 1.2, m.rug);
  }

  function buildLights() {
    var P = R.pal;
    var hemi = new THREE.HemisphereLight(0xfff6ea, 0xd9c6ae, P.amb);
    R.scene.add(hemi);

    var dir = new THREE.DirectionalLight(P.dirCol, P.dir);
    dir.position.set(-7, 21, 15);
    dir.castShadow = true;
    var size = R.w < 640 ? 1024 : 2048;
    dir.shadow.mapSize.set(size, size);
    dir.shadow.camera.left = -22;
    dir.shadow.camera.right = 22;
    dir.shadow.camera.top = 22;
    dir.shadow.camera.bottom = -20;
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 70;
    dir.shadow.bias = -0.0009;
    dir.shadow.normalBias = 0.03;
    dir.shadow.radius = 2.6;
    R.scene.add(dir);
    R.scene.add(dir.target);
    dir.target.position.set(0, 0, 0);

    var fill = new THREE.DirectionalLight(0xdce9ff, P.fill);
    fill.position.set(14, 9, 4);
    R.scene.add(fill);

    var warmA = new THREE.PointLight(0xffcf95, 14, 13, 2);
    warmA.position.set(-1.4, 3.6, -6.2);
    R.scene.add(warmA);
    var warmB = new THREE.PointLight(0xffc98c, 11, 12, 2);
    warmB.position.set(11.8, 3.0, 2.4);
    R.scene.add(warmB);
    var warmC = new THREE.PointLight(0xffd6a8, 9, 11, 2);
    warmC.position.set(-10.8, 3.4, -5.0);
    R.scene.add(warmC);
    var warmD = new THREE.PointLight(0xffd6a8, 8, 10, 2);
    warmD.position.set(0.2, 2.6, 5.0);
    R.scene.add(warmD);

    R.lights = { hemi: hemi, dir: dir, fill: fill, warmA: warmA, warmB: warmB, warmC: warmC, warmD: warmD };
  }

  /* ================================================================== *
   * 7. 소품 헬퍼
   * ================================================================== */
  function buildLaptopProp() {
    var m = R.m;
    var g = new THREE.Group();
    rbox(0.46, 0.026, 0.32, 0.013, m.dark2, 0, 0, 0, g);
    var lid = rbox(0.46, 0.3, 0.022, 0.011, m.dark2, 0, 0.15, -0.15, g);
    lid.rotation.x = -0.26;
    var glow = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24), m.screen);
    glow.position.set(0, 0.15, -0.134);
    glow.rotation.x = -0.26;
    g.add(glow);
    return g;
  }

  function buildCup(r) {
    var m = R.m;
    var g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(r, r * 0.86, r * 1.5, 14), m.paper, 0, r * 0.75, 0, g);
    var handle = new THREE.Mesh(new THREE.TorusGeometry(r * 0.5, r * 0.14, 6, 12), m.paper);
    handle.position.set(r * 0.95, r * 0.8, 0);
    handle.rotation.y = Math.PI / 2;
    handle.castShadow = true;
    g.add(handle);
    return g;
  }

  function placePlantAt(x, z, scale) {
    var m = R.m;
    var g = new THREE.Group();
    var s = scale || 1;
    mesh(cylGeo(0.26, 0.19, 0.38, 14), m.pot, 0, 0.19, 0, g);
    mesh(cylGeo(0.23, 0.23, 0.032, 12), m.wood2, 0, 0.37, 0, g);
    var leaves = [[0, 0.66, 0, 0.31], [0.19, 0.57, 0.08, 0.22], [-0.17, 0.6, -0.06, 0.235], [0.06, 0.55, -0.19, 0.2], [-0.1, 0.53, 0.18, 0.18]];
    leaves.forEach(function (l, i) {
      var leaf = new THREE.Mesh(sphGeo(1, 14), i % 2 ? m.leaf2 : m.leaf);
      leaf.scale.set(l[3], l[3] * 0.62, l[3]);
      leaf.position.set(l[0], l[1], l[2]);
      leaf.castShadow = true;
      g.add(leaf);
    });
    g.scale.setScalar(s);
    g.position.set(x, 0, z);
    return g;
  }

  /* ================================================================== *
   * 8. 캐릭터
   * ================================================================== */
  function darken(hex, amt) {
    var c = new THREE.Color(hex);
    c.multiplyScalar(1 - amt);
    return c;
  }

  /* ================================================================== *
   * 8. 캐릭터 — 16014 캐릭터 시트 기반 스컬프 모델
   *    · 클로버: 4잎 실루엣을 ExtrudeGeometry(베벨)로 뽑아 통통하게
   *    · 얼굴: 768px CanvasTexture 데칼 → 또렷한 눈/입/볼터치
   *    · 몸 높이 ≈ 1.0m (좌판 0.5m 의자에 앉으면 머리 1.5m)
   * ================================================================== */
  function matte(color, rough, extra) {
    var o = { color: new THREE.Color(color), roughness: rough == null ? 0.72 : rough, metalness: 0.02 };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new THREE.MeshStandardMaterial(o);
  }

  /* 캔버스 좌표: 중심 0, 대각 -0.5..0.5 (y 아래쪽 +) */
  function faceTexture(size, draw) {
    return canvasTex(size, size, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      g.save();
      g.translate(w / 2, h / 2);
      g.scale(w, h);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      draw(g);
      g.restore();
    });
  }

  function blushDot(g, x, y, r, col) {
    var grd = g.createRadialGradient(x, y, r * 0.1, x, y, r);
    grd.addColorStop(0, col);
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }

  function glossEye(g, x, y, rx, ry, s) {
    var grd = g.createRadialGradient(x - rx * 0.35 * s, y - ry * 0.4, rx * 0.12, x, y, ry * 1.15);
    grd.addColorStop(0, '#565060');
    grd.addColorStop(0.5, '#241f2c');
    grd.addColorStop(1, '#15111c');
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.96)';
    g.beginPath(); g.ellipse(x - rx * 0.34 * s, y - ry * 0.36, rx * 0.34, ry * 0.3, -0.28 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath(); g.arc(x + rx * 0.4 * s, y + ry * 0.42, rx * 0.16, 0, Math.PI * 2); g.fill();
  }

  function smileMouth(g, y, w, h, col, lw) {
    g.strokeStyle = col; g.lineWidth = lw;
    g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + h, w, y); g.stroke();
  }

  function faceFor(def) {
    var ink = def.kind === 'plush' ? '#4a3627' : '#3a2b3f';
    return function (g) {
      if (def.face === 'squint') {
        /* >_<  — 찌리리2 */
        blushDot(g, -0.30, 0.10, 0.10, 'rgba(255,120,175,0.42)');
        blushDot(g, 0.30, 0.10, 0.10, 'rgba(255,120,175,0.42)');
        [-1, 1].forEach(function (s) {
          var cx = s * 0.155;
          g.strokeStyle = '#3b2b38'; g.lineWidth = 0.026;
          g.beginPath();
          g.moveTo(cx + s * 0.042, -0.085);
          g.lineTo(cx - s * 0.042, -0.02);
          g.lineTo(cx + s * 0.042, 0.045);
          g.stroke();
        });
        g.fillStyle = '#5d3247';
        g.beginPath(); g.ellipse(0, 0.115, 0.036, 0.028, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,190,210,0.9)';
        g.beginPath(); g.ellipse(0, 0.128, 0.019, 0.012, 0, 0, Math.PI * 2); g.fill();
        return;
      }
      if (def.kind === 'plush') {
        /* 뮤즈 — 폭신 베이지, 웃는 눈 + 코 */
        g.fillStyle = 'rgba(255,250,240,0.62)';
        g.beginPath(); g.ellipse(0, 0.06, 0.235, 0.175, 0, 0, Math.PI * 2); g.fill();
        blushDot(g, -0.30, 0.10, 0.105, 'rgba(233,150,120,0.36)');
        blushDot(g, 0.30, 0.10, 0.105, 'rgba(233,150,120,0.36)');
        [-1, 1].forEach(function (s) {
          g.strokeStyle = '#463221'; g.lineWidth = 0.024;
          g.beginPath(); g.arc(s * 0.155, 0.015, 0.052, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
        });
        g.fillStyle = '#7d5b41';
        g.beginPath();
        g.moveTo(-0.032, 0.062); g.quadraticCurveTo(0, 0.04, 0.032, 0.062);
        g.quadraticCurveTo(0, 0.10, -0.032, 0.062); g.fill();
        smileMouth(g, 0.125, 0.045, 0.05, '#5a3f2c', 0.017);
        return;
      }
      if (def.kind === 'cat') {
        /* 키링 — 크림 고양이 */
        blushDot(g, -0.255, 0.115, 0.095, 'rgba(255,150,175,0.5)');
        blushDot(g, 0.255, 0.115, 0.095, 'rgba(255,150,175,0.5)');
        [-1, 1].forEach(function (s) {
          g.strokeStyle = '#3d322c'; g.lineWidth = 0.021;
          g.beginPath(); g.arc(s * 0.15, 0.005, 0.048, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
          g.strokeStyle = 'rgba(140,120,105,0.75)'; g.lineWidth = 0.008;
          [-0.035, 0.02].forEach(function (dy, i) {
            g.beginPath();
            g.moveTo(s * 0.235, 0.075 + dy);
            g.lineTo(s * (0.40 + i * 0.01), 0.055 + dy * 1.7);
            g.stroke();
          });
        });
        g.fillStyle = '#e59bb0';
        g.beginPath();
        g.moveTo(-0.026, 0.075); g.quadraticCurveTo(0, 0.058, 0.026, 0.075);
        g.quadraticCurveTo(0, 0.105, -0.026, 0.075); g.fill();
        g.strokeStyle = '#5a4a42'; g.lineWidth = 0.012;
        g.beginPath(); g.arc(-0.022, 0.108, 0.024, 0, Math.PI); g.stroke();
        g.beginPath(); g.arc(0.022, 0.108, 0.024, 0, Math.PI); g.stroke();
        return;
      }
      /* 기본 — 찌리리 / AI 직원 */
      blushDot(g, -0.275, 0.085, 0.10, 'rgba(255,110,170,0.34)');
      blushDot(g, 0.275, 0.085, 0.10, 'rgba(255,110,170,0.34)');
      [-1, 1].forEach(function (s) {
        glossEye(g, s * 0.155, -0.025, def.bigEyes ? 0.062 : 0.052, def.bigEyes ? 0.082 : 0.068, s);
      });
      smileMouth(g, 0.115, 0.05, 0.055, ink, 0.017);
    };
  }

  /* 눈 깜빡임용 얼굴 */
  function faceBlink(def) {
    return function (g) {
      var ink = def.kind === 'plush' ? '#4a3627' : '#3a2b3f';
      if (def.kind === 'plush') {
        g.fillStyle = 'rgba(255,250,240,0.62)';
        g.beginPath(); g.ellipse(0, 0.06, 0.235, 0.175, 0, 0, Math.PI * 2); g.fill();
        blushDot(g, -0.30, 0.10, 0.105, 'rgba(233,150,120,0.36)');
        blushDot(g, 0.30, 0.10, 0.105, 'rgba(233,150,120,0.36)');
        [-1, 1].forEach(function (s) {
          g.strokeStyle = '#463221'; g.lineWidth = 0.024;
          g.beginPath(); g.arc(s * 0.155, 0.03, 0.05, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        });
        g.fillStyle = '#7d5b41';
        g.beginPath();
        g.moveTo(-0.032, 0.062); g.quadraticCurveTo(0, 0.04, 0.032, 0.062);
        g.quadraticCurveTo(0, 0.10, -0.032, 0.062); g.fill();
        return;
      }
      var blush = def.kind === 'cat' ? 'rgba(255,150,175,0.5)' : 'rgba(255,110,170,0.34)';
      blushDot(g, -0.255, 0.10, 0.10, blush);
      blushDot(g, 0.255, 0.10, 0.10, blush);
      [-1, 1].forEach(function (s) {
        g.strokeStyle = ink; g.lineWidth = 0.021;
        g.beginPath(); g.arc(s * 0.155, 0.028, 0.052, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      });
      if (def.kind === 'cat') {
        g.fillStyle = '#e59bb0';
        g.beginPath();
        g.moveTo(-0.026, 0.075); g.quadraticCurveTo(0, 0.058, 0.026, 0.075);
        g.quadraticCurveTo(0, 0.105, -0.026, 0.075); g.fill();
      } else {
        smileMouth(g, 0.115, 0.05, 0.055, ink, 0.017);
      }
    };
  }

  function makeFaceMesh(def, size, z) {
    var m = facePlane(faceTexture(768, faceFor(def)), size, z);
    if (def.face !== 'squint') m.userData.blinkMap = faceTexture(768, faceBlink(def));
    return m;
  }

  /* 4잎 클로버 실루엣 — 원 4개 합집합의 극좌표 경계 */
  function cloverGeometry(diagR, depth, bevelT, bevelS) {
    var lobeR = diagR * 0.52;
    var off = (diagR - lobeR) / Math.SQRT2;
    var N = 168, pts = [];
    var cs = [[off, off], [-off, off], [off, -off], [-off, -off]];
    for (var i = 0; i < N; i++) {
      var th = i / N * Math.PI * 2;
      var ux = Math.cos(th), uy = Math.sin(th), r = 0;
      for (var k = 0; k < 4; k++) {
        var cx = cs[k][0], cy = cs[k][1];
        var proj = cx * ux + cy * uy;
        var disc = lobeR * lobeR - (cx * cx + cy * cy) + proj * proj;
        if (disc > 0) { var rr = proj + Math.sqrt(disc); if (rr > r) r = rr; }
      }
      pts.push(new THREE.Vector2(ux * r, uy * r));
    }
    var geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
      depth: depth, bevelEnabled: true, bevelThickness: bevelT, bevelSize: bevelS,
      bevelSegments: 6, curveSegments: 1, steps: 1
    });
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }

  /* 부드러운 삼각형(고양이 귀) */
  function earGeometry(w, h, depth) {
    var sh = new THREE.Shape();
    var r = w * 0.26;
    sh.moveTo(-w / 2 + r, 0);
    sh.quadraticCurveTo(-w / 2, 0, -w / 2 + r * 0.6, h * 0.55);
    sh.quadraticCurveTo(0, h, w / 2 - r * 0.6, h * 0.55);
    sh.quadraticCurveTo(w / 2, 0, w / 2 - r, 0);
    sh.quadraticCurveTo(0, -h * 0.12, -w / 2 + r, 0);
    var geo = new THREE.ExtrudeGeometry(sh, {
      depth: depth, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.024,
      bevelSegments: 3, curveSegments: 8
    });
    geo.center();
    return geo;
  }

  function latheBody(profile, mat, seg) {
    var pts = profile.map(function (p) { return new THREE.Vector2(Math.max(0.0001, p[0]), p[1]); });
    var geo = new THREE.LatheGeometry(pts, seg || 34);
    geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function attachArms(body, y, x, r, mat) {
    var arms = {};
    [-1, 1].forEach(function (s) {
      var pivot = new THREE.Group();
      pivot.position.set(x * s, y, 0);
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(r, r * 0.9, 5, 14), mat);
      arm.position.set(0, -r * 0.75, 0);
      arm.castShadow = true;
      pivot.add(arm);
      var hand = new THREE.Mesh(sphGeo(r * 1.08, 14), mat);
      hand.position.set(0, -r * 1.75, 0);
      hand.castShadow = true;
      pivot.add(hand);
      pivot.rotation.z = 0.12 * s;
      body.add(pivot);
      arms[s > 0 ? 'R' : 'L'] = pivot;
    });
    return arms;
  }

  function attachLegs(body, hipY, x, r, mat) {
    var legs = {};
    [-1, 1].forEach(function (s) {
      var pivot = new THREE.Group();
      pivot.position.set(x * s, hipY, 0);
      var leg = new THREE.Mesh(new THREE.CapsuleGeometry(r, r * 0.7, 5, 12), mat);
      leg.position.set(0, -r * 0.75, 0);
      leg.castShadow = true;
      pivot.add(leg);
      var foot = new THREE.Mesh(sphGeo(r * 1.16, 12), mat);
      foot.position.set(0, -r * 1.7, 0.014);
      foot.scale.set(1, 0.82, 1.32);
      foot.castShadow = true;
      pivot.add(foot);
      body.add(pivot);
      legs[s > 0 ? 'R' : 'L'] = pivot;
    });
    return legs;
  }

  function headAnchor(body, y) {
    var h = new THREE.Object3D();
    h.position.set(0, y, 0);
    body.add(h);
    return h;
  }

  function addHat(def, body, mBody) {
    if (def.hat === 'spark') {
      var starMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd76a, emissiveIntensity: 1.35, roughness: 0.28 });
      var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), starMat);
      star.position.set(0.30, 0.95, 0.06);
      body.add(star);
      var star2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), starMat);
      star2.position.set(0.42, 0.80, 0.02);
      body.add(star2);
    } else if (def.hat === 'glasses') {
      var gl = new THREE.MeshStandardMaterial({ color: 0x2c2634, roughness: 0.3, metalness: 0.45 });
      var ringGeo = new THREE.TorusGeometry(0.062, 0.012, 6, 20);
      [-1, 1].forEach(function (s) {
        var lens = new THREE.Mesh(ringGeo, gl);
        lens.position.set(s * 0.13, 0.60, 0.30);
        body.add(lens);
      });
      var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.012), gl);
      bridge.position.set(0, 0.605, 0.305);
      body.add(bridge);
      [-1, 1].forEach(function (s) {
        var arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.011, 0.011), gl);
        arm.position.set(s * 0.255, 0.60, 0.22);
        arm.rotation.y = s * 0.55;
        body.add(arm);
      });
    } else if (def.hat === 'headphones') {
      var hp = new THREE.MeshStandardMaterial({ color: 0x33304a, roughness: 0.48, metalness: 0.3 });
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.038, 8, 24, Math.PI), hp);
      band.position.set(0, 0.72, 0);
      band.rotation.y = 0;
      body.add(band);
      [-1, 1].forEach(function (s) {
        var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.075, 16), hp);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(s * 0.33, 0.72, 0);
        body.add(cup);
      });
    }
  }

  function buildClover(def) {
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);
    var mB = matte(def.color, 0.56);
    var mB2 = matte(def.color2, 0.62);
    var W = 0.76;
    var CY = 0.615;
    var depth = 0.34, bevelT = 0.085;
    var clover = new THREE.Mesh(cloverGeometry(W / 2, depth, bevelT, 0.07), mB);
    clover.position.y = CY;
    clover.castShadow = true;
    clover.receiveShadow = true;
    body.add(clover);
    /* 살짝 도드라진 가운데 하이라이트 */
    var core = new THREE.Mesh(sphGeo(0.10, 16), mB2);
    core.position.set(0, CY, depth / 2 + 0.005);
    core.scale.set(1, 1, 0.28);
    core.castShadow = false;
    body.add(core);

    var arms = attachArms(body, CY - 0.02, W / 2 + 0.005, 0.072, mB);
    var legs = attachLegs(body, 0.225, 0.175, 0.068, mB2);

    var face = makeFaceMesh(def, W + 0.03, depth / 2 + 0.014);
    face.position.y = CY + 0.015;
    body.add(face);

    return {
      root: root, body: body, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, face: face,
      head: headAnchor(body, CY + W / 2 + 0.10), bodyBase: CY - W / 2 - bevelT, height: CY + W / 2 + bevelT
    };
  }

  function facePlane(tex, size, z) {
    var mat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, alphaTest: 0.04, roughness: 0.52,
      metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
    });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    m.position.set(0, 0, z);
    m.castShadow = false;
    return m;
  }

  function buildPlush(def) {
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);
    var mB = matte(def.color, 0.86);
    var mB2 = matte(def.color2, 0.9);
    var torso = latheBody([
      [0.02, 0.11], [0.16, 0.115], [0.26, 0.155], [0.33, 0.25], [0.365, 0.38],
      [0.36, 0.52], [0.335, 0.65], [0.28, 0.78], [0.19, 0.885], [0.075, 0.945], [0.001, 0.955]
    ], mB);
    body.add(torso);
    /* 작고 둥근 귀 */
    [-1, 1].forEach(function (s) {
      var ear = new THREE.Mesh(sphGeo(0.088, 16), mB);
      ear.position.set(s * 0.185, 0.895, -0.015);
      ear.scale.set(1, 1.05, 0.72);
      ear.castShadow = true;
      body.add(ear);
      var inner = new THREE.Mesh(sphGeo(0.05, 12), matte(0xf3d9c0, 0.95));
      inner.position.set(s * 0.185, 0.90, 0.03);
      inner.scale.set(1, 1, 0.45);
      body.add(inner);
    });
    var arms = attachArms(body, 0.50, 0.335, 0.082, mB);
    var legs = attachLegs(body, 0.185, 0.155, 0.072, mB);
    var face = makeFaceMesh(def, 0.80, 0.315);
    face.position.y = 0.585;
    body.add(face);
    return {
      root: root, body: body, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, face: face,
      head: headAnchor(body, 1.06), bodyBase: 0.10, height: 0.98
    };
  }

  function buildCat(def) {
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);
    var mB = matte(def.color, 0.9);
    var mB2 = matte(def.color2, 0.9);
    var torso = latheBody([
      [0.02, 0.115], [0.19, 0.12], [0.29, 0.17], [0.355, 0.28], [0.385, 0.42],
      [0.38, 0.58], [0.35, 0.72], [0.28, 0.84], [0.17, 0.92], [0.06, 0.965], [0.001, 0.972]
    ], mB);
    body.add(torso);
    /* 고양이 귀 — 둥근 삼각형 */
    var earGeo = earGeometry(0.27, 0.30, 0.10);
    var innerGeo = earGeometry(0.17, 0.19, 0.04);
    [-1, 1].forEach(function (s) {
      var ear = new THREE.Mesh(earGeo, mB);
      ear.position.set(s * 0.205, 0.905, -0.01);
      ear.rotation.z = -s * 0.28;
      ear.castShadow = true;
      body.add(ear);
      var inner = new THREE.Mesh(innerGeo, matte(0xffbfd4, 0.9));
      inner.position.set(s * 0.205, 0.905, 0.035);
      inner.rotation.z = -s * 0.28;
      body.add(inner);
    });
    var arms = attachArms(body, 0.48, 0.345, 0.078, mB);
    var legs = attachLegs(body, 0.185, 0.16, 0.075, mB);
    var face = makeFaceMesh(def, 0.82, 0.335);
    face.position.y = 0.60;
    body.add(face);
    return {
      root: root, body: body, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, face: face,
      head: headAnchor(body, 1.10), bodyBase: 0.105, height: 1.02
    };
  }

  function buildBlobChar(def) {
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);
    var mB = matte(def.color, 0.68);
    var mB2 = matte(def.color2, 0.72);
    var torso = latheBody([
      [0.02, 0.115], [0.2, 0.12], [0.3, 0.18], [0.35, 0.30], [0.365, 0.44],
      [0.355, 0.60], [0.31, 0.74], [0.23, 0.86], [0.12, 0.935], [0.001, 0.955]
    ], mB);
    body.add(torso);
    var arms = attachArms(body, 0.50, 0.335, 0.078, mB);
    var legs = attachLegs(body, 0.185, 0.155, 0.072, mB2);
    var face = makeFaceMesh(def, 0.78, 0.322);
    face.position.y = 0.575;
    body.add(face);
    addHat(def, body, mB);
    if (def.id === 'keyring') { /* noop */ }
    return {
      root: root, body: body, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, face: face,
      head: headAnchor(body, 1.06), bodyBase: 0.11, height: 0.96
    };
  }

  function buildKeyringTag(def, body) {
    if (def.id !== 'keyring') return;
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 20), R.m.gold);
    ring.position.set(0, 1.13, -0.02);
    ring.rotation.x = Math.PI / 2.6;
    body.add(ring);
  }

  function buildCharacter(def) {
    var built;
    if (def.kind === 'clover') built = buildClover(def);
    else if (def.kind === 'plush') built = buildPlush(def);
    else if (def.kind === 'cat') built = buildCat(def);
    else built = buildBlobChar(def);
    buildKeyringTag(def, built.body);
    return built;
  }

  function buildCharacters() {
    CAST.forEach(function (def) {
      var built = buildCharacter(def);
      R.scene.add(built.root);
      var seat = SEAT_BY_ID['desk-' + def.id];
      var sx = seat ? seat.x : def.desk.x;
      var sz = seat ? seat.z : def.desk.z - 1.2;
      var a = {
        def: def, root: built.root, body: built.body, faceMat: built.face ? built.face.material : null,
        faceOpen: built.face ? built.face.material.map : null,
        faceBlinkMap: built.face ? (built.face.userData.blinkMap || null) : null,
        armL: built.armL, armR: built.armR, legL: built.legL, legR: built.legR,
        head: built.head, bodyBase: built.bodyBase, height: built.height,
        x: sx, z: sz, home: { x: sx, z: sz },
        seat: seat, targetSeat: null, seatYaw: seat ? seat.yaw : 0,
        yaw: seat ? seat.yaw : 0, targetYaw: seat ? seat.yaw : 0,
        pose: 'seat', poseT: 1, poseK: 1, poseSeatY: seat ? seat.y : 0.505, jump: 0,
        path: [], speed: rnd(1.15, 1.55),
        nextThink: 0, phase: rnd(0, 6.28),
        speaking: 0, bubbleEl: null, bubbleSpan: null, bubbleUntil: 0, lastMsgTs: 0,
        gesture: null, conv: null, busy: false, busyUntil: 0,
        typing: 0, blinkAt: 0, mode: 'work'
      };
      a.nextThink = nowS() + 4 + Math.random() * 9;
      a.blinkAt = nowS() + 1.5 + Math.random() * 4;
      a.typing = nowS() + 2;
      a.root.position.set(a.x, 0, a.z);
      a.root.rotation.y = a.yaw;
      var shadow = shadowBlob(0.55, 0, 0, a.root);
      shadow.material.opacity = 0.46;
      shadow.position.y = 0.02;
      a.shadow = shadow;
      R.agents.push(a);
      R.byId[def.id] = a;
      R.pick.push(a.root);
      a.root.traverse(function (o) { o.userData.charId = def.id; });
      applyPose(a, 1);
    });
  }

  /* ================================================================== *
   * 9. 카메라 (아이소메트릭 · Orthographic)
   * ================================================================== */
  function fitView() {
    var az = R.cam ? R.cam.taz : 0.34;
    var el = R.cam ? R.cam.tel : 1.0;
    var ca = Math.abs(Math.cos(az)), sa = Math.abs(Math.sin(az));
    var projW = ROOM.w * ca + ROOM.d * sa + 1.4;
    var projH = (ROOM.w * sa + ROOM.d * ca) * Math.sin(el) + ROOM.wallH * Math.cos(el) + 1.2;
    var aspect = R.w / R.h;
    return Math.max(projH, projW / aspect);
  }

  function baseZoom() {
    var portrait = (global.innerWidth / Math.max(1, global.innerHeight)) < 1.0 || (R.w / Math.max(1, R.h)) < 1.0;
    return portrait ? 1.75 : 1.02;
  }

  function resetCamera() {
    R.fit = fitView();
    var c = R.cam, v = ZONE_VIEW.all;
    c.taz = v.az; c.tel = v.el; c.tzoom = baseZoom() * (v.zoom || 1);
    c.ttx = v.target[0]; c.tty = v.target[1]; c.ttz = v.target[2];
    c.az = c.taz; c.el = c.tel; c.zoom = c.tzoom;
    c.tx = c.ttx; c.ty = c.tty; c.tz = c.ttz;
    applyCamera();
  }

  function applyCamera() {
    var c = R.cam;
    var ce = Math.cos(c.el), se = Math.sin(c.el);
    R.camera.position.set(c.tx + 60 * ce * Math.sin(c.az), c.ty + 60 * se, c.tz + 60 * ce * Math.cos(c.az));
    R.camera.lookAt(c.tx, c.ty, c.tz);
    var vs = R.fit / c.zoom;
    var aspect = R.w / R.h;
    R.camera.left = -vs * aspect / 2;
    R.camera.right = vs * aspect / 2;
    R.camera.top = vs / 2;
    R.camera.bottom = -vs / 2;
    R.camera.updateProjectionMatrix();
  }

  function flyTo(key) {
    var v = ZONE_VIEW[key] || ZONE_VIEW.all;
    var c = R.cam;
    c.taz = v.az;
    c.tel = v.el;
    c.tzoom = baseZoom() * (key === 'all' ? 1 : 1.1) * (v.zoom || 1);
    c.ttx = v.target[0]; c.tty = v.target[1]; c.ttz = v.target[2];
    if (ctx.pills) {
      Array.prototype.forEach.call(ctx.pills.querySelectorAll('button'), function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-zone') === key);
      });
    }
    var label = { all: '오피스 전체', meeting: '대회의실', command: '지휘실', lounge: '라운지' }[key] || '';
    if (label) status(label + '(으)로 이동');
  }

  function bindResize() {
    var stage = ctx.stage;
    function onResize() {
      if (!R.renderer) return;
      R.w = stage.clientWidth || R.w;
      R.h = stage.clientHeight || R.h;
      R.renderer.setSize(R.w, R.h, false);
      R.fit = fitView();
      applyCamera();
    }
    if (global.ResizeObserver) new ResizeObserver(onResize).observe(stage);
    else global.addEventListener('resize', onResize);
    global.addEventListener('resize', onResize);
  }

  function bindPointer() {
    var canvas = ctx.canvas;
    var pinch = { prev: 0 };
    var pts = {};

    canvas.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (e.button !== undefined && e.button > 0) R.drag = { mode: 'pan', x: e.clientX, y: e.clientY };
      else { R.drag = { mode: 'orbit', x: e.clientX, y: e.clientY }; R.moved = 0; }
      canvas.classList.add('is-drag');
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (pts[e.pointerId]) pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch.prev) R.cam.tzoom = clamp(R.cam.tzoom * (d / pinch.prev), 0.8, 4.2);
        pinch.prev = d;
        R.moved += 12;
        return;
      }
      if (!R.drag) return;
      var dx = e.clientX - R.drag.x, dy = e.clientY - R.drag.y;
      R.drag.x = e.clientX; R.drag.y = e.clientY;
      R.moved += Math.abs(dx) + Math.abs(dy);
      var c = R.cam;
      if (R.drag.mode === 'orbit') {
        c.taz = clamp(c.taz - dx * 0.0055, -0.85, 1.15);
        c.tel = clamp(c.tel + dy * 0.0038, 0.42, 1.28);
      } else {
        c.ttx = clamp(c.ttx - dx * 0.006 * (R.fit / 16), -10, 10);
        c.ttz = clamp(c.ttz - dy * 0.006 * (R.fit / 16), -8, 8);
      }
    });

    canvas.addEventListener('pointerup', function (e) {
      delete pts[e.pointerId];
      pinch.prev = 0;
      var wasDrag = !!R.drag;
      R.drag = null;
      canvas.classList.remove('is-drag');
      if (wasDrag && R.moved < 8) pickAt(e);
    });
    canvas.addEventListener('pointercancel', function () {
      R.drag = null; canvas.classList.remove('is-drag'); pinch.prev = 0; pts = {};
    });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      R.cam.tzoom = clamp(R.cam.tzoom * (e.deltaY > 0 ? 0.9 : 1.11), 0.8, 4.2);
    }, { passive: false });

    canvas.addEventListener('dblclick', function () { flyTo('all'); });
  }

  function pickAt(e) {
    if (!R.camera) return;
    var rect = ctx.canvas.getBoundingClientRect();
    var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    var ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    R.raycaster.setFromCamera({ x: nx, y: ny }, R.camera);
    var hits = R.raycaster.intersectObjects(R.pick, true);
    for (var i = 0; i < hits.length; i++) {
      var id = hits[i].object.userData.charId;
      if (id) { focusCharacter(id, true); return; }
    }
    if (R.floor) {
      var fh = R.raycaster.intersectObject(R.floor, false);
      if (fh.length) {
        var p = fh[0].point;
        if (p.x < -7.2) flyTo('meeting');
        else if (p.x > 8.6 && p.z > -1.6) flyTo('lounge');
        else flyTo('command');
      }
    }
  }

  function focusCharacter(id, open) {
    var a = R.byId[id];
    if (!a) return;
    R.focusId = id;
    var c = R.cam;
    c.ttx = a.x; c.tty = 1.1; c.ttz = a.z;
    c.tzoom = clamp(baseZoom() * 2.9, 2.0, 4.2);
    c.taz = clamp(c.taz, -0.5, 0.85);
    if (ctx.strip) {
      Array.prototype.forEach.call(ctx.strip.querySelectorAll('button'), function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-char') === id);
      });
    }
    if (open && ctx.onCharacter) ctx.onCharacter(id);
  }

  /* ================================================================== *
   * 10. 내비게이션 — 장애물 AABB · 0.30m 그리드 · A* 길찾기
   * ================================================================== */
  var NAV = {
    obstacles: [], blocked: null, cols: GRID_COLS, rows: GRID_ROWS,
    ready: false, free: 0
  };
  var SIM = { active: false, t: 0 };

  function nowS() {
    return SIM.active ? SIM.t : performance.now() / 1000;
  }

  function clampN(n, a, b) { return n < a ? a : (n > b ? b : n); }

  function labelOf(obj) {
    var o = obj;
    while (o) {
      if (o.userData && o.userData.blockLabel) return o.userData.blockLabel;
      o = o.parent;
    }
    return 'furniture';
  }

  /* 실제 가구 메시의 월드 AABB 를 모아 충돌 장애물로 등록 */
  function captureObstacles() {
    var list = [];
    var box = new THREE.Box3();
    R.scene.updateMatrixWorld(true);
    R.scene.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.userData.charId || o.userData.noBlock) return;
      if (o.material && o.material.depthWrite === false && o.material.opacity === 0) return;
      box.setFromObject(o);
      if (!isFinite(box.min.x) || !isFinite(box.max.x) || !isFinite(box.min.z)) return;
      if (box.max.y <= 0.13 || box.min.y >= 1.45) return;
      var hw = (box.max.x - box.min.x) / 2, hd = (box.max.z - box.min.z) / 2;
      if (hw < 0.03 && hd < 0.03) return;
      if (hw > 8 || hd > 8) return;
      list.push({
        x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2,
        hw: hw, hd: hd, label: labelOf(o)
      });
    });
    /* 바닥 경계 */
    [
      { x: 0, z: -9.18, hw: 15.4, hd: 0.24, label: 'wall' },
      { x: -15.12, z: 0, hw: 0.24, hd: 9.3, label: 'wall' },
      { x: 15.12, z: -5.1, hw: 0.22, hd: 3.9, label: 'wall' },
      { x: 15.1, z: 4.6, hw: 0.22, hd: 4.6, label: 'wall' },
      { x: 0, z: 8.92, hw: 15.2, hd: 0.12, label: 'railing' }
    ].forEach(function (b) { list.push(b); });
    NAV.obstacles = list;
    return list;
  }

  function pointBlocked(x, z, rad) {
    var rr = (rad == null ? BODY_R : rad);
    var list = NAV.obstacles;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      var dx = Math.max(o.x - o.hw - x, 0, x - (o.x + o.hw));
      var dz = Math.max(o.z - o.hd - z, 0, z - (o.z + o.hd));
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  }

  function clearanceAt(x, z) {
    var best = 99;
    for (var i = 0; i < NAV.obstacles.length; i++) {
      var o = NAV.obstacles[i];
      var dx = Math.max(o.x - o.hw - x, 0, x - (o.x + o.hw));
      var dz = Math.max(o.z - o.hd - z, 0, z - (o.z + o.hd));
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < best) best = d;
    }
    return best;
  }

  function buildNav() {
    NAV.blocked = new Uint8Array(GRID_COLS * GRID_ROWS);
    var free = 0;
    for (var r = 0; r < GRID_ROWS; r++) {
      for (var c = 0; c < GRID_COLS; c++) {
        var x = GRID_X0 + (c + 0.5) * CELL, z = GRID_Z0 + (r + 0.5) * CELL;
        var b = pointBlocked(x, z) ? 1 : 0;
        NAV.blocked[r * GRID_COLS + c] = b;
        if (!b) free++;
      }
    }
    NAV.free = free;
    NAV.ready = true;
  }

  function cellOfPoint(x, z) {
    var c = Math.floor((x - GRID_X0) / CELL), r = Math.floor((z - GRID_Z0) / CELL);
    if (c < 0 || r < 0 || c >= GRID_COLS || r >= GRID_ROWS) return -1;
    return r * GRID_COLS + c;
  }
  function cellCenter(i) {
    return { x: GRID_X0 + ((i % GRID_COLS) + 0.5) * CELL, z: GRID_Z0 + (Math.floor(i / GRID_COLS) + 0.5) * CELL };
  }
  function nearestFreeCell(start, maxRing) {
    if (start < 0) return -1;
    if (!NAV.blocked[start]) return start;
    var sc = start % GRID_COLS, sr = Math.floor(start / GRID_COLS);
    for (var ring = 1; ring <= (maxRing || 8); ring++) {
      var best = -1, bestD = 1e9;
      for (var dr = -ring; dr <= ring; dr++) {
        for (var dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
          var r = sr + dr, c = sc + dc;
          if (r < 0 || c < 0 || r >= GRID_ROWS || c >= GRID_COLS) continue;
          var i = r * GRID_COLS + c;
          if (NAV.blocked[i]) continue;
          var d = dr * dr + dc * dc;
          if (d < bestD) { bestD = d; best = i; }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  function losClear(ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az;
    var len = Math.hypot(dx, dz);
    var n = Math.max(2, Math.ceil(len / 0.08));
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      if (pointBlocked(ax + dx * t, az + dz * t)) return false;
    }
    return true;
  }

  /* ---- A* (8방향, 코너컷 금지) ---- */
  function findPath(sx, sz, gx, gz) {
    if (!NAV.ready) return null;
    var s = nearestFreeCell(cellOfPoint(sx, sz), 6);
    var g = nearestFreeCell(cellOfPoint(gx, gz), 10);
    if (s < 0 || g < 0) return null;
    var N = GRID_COLS * GRID_ROWS;
    var gScore = new Float32Array(N);
    var fScore = new Float32Array(N);
    var came = new Int32Array(N);
    var open = new Uint8Array(N);
    var closed = new Uint8Array(N);
    for (var i = 0; i < N; i++) { gScore[i] = 1e9; fScore[i] = 1e9; came[i] = -1; }
    var gc = g % GRID_COLS, gr = Math.floor(g / GRID_COLS);
    function h(i) {
      var c = i % GRID_COLS, r = Math.floor(i / GRID_COLS);
      var dx = Math.abs(c - gc), dz = Math.abs(r - gr);
      return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz);
    }
    var heap = [], hn = 0;
    function push(i) {
      heap[hn] = i; var k = hn++;
      while (k > 0) {
        var p = (k - 1) >> 1;
        if (fScore[heap[p]] <= fScore[heap[k]]) break;
        var t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p;
      }
    }
    function pop() {
      var top = heap[0]; hn--;
      if (hn > 0) {
        heap[0] = heap[hn];
        var k = 0;
        for (;;) {
          var l = k * 2 + 1, r2 = l + 1, m = k;
          if (l < hn && fScore[heap[l]] < fScore[heap[m]]) m = l;
          if (r2 < hn && fScore[heap[r2]] < fScore[heap[m]]) m = r2;
          if (m === k) break;
          var t = heap[m]; heap[m] = heap[k]; heap[k] = t; k = m;
        }
      }
      return top;
    }
    gScore[s] = 0; fScore[s] = h(s); push(s); open[s] = 1;
    var dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    var found = false, guard = 0;
    while (hn > 0 && guard++ < 40000) {
      var cur = pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (cur === g) { found = true; break; }
      var cc = cur % GRID_COLS, cr = Math.floor(cur / GRID_COLS);
      for (var d = 0; d < 8; d++) {
        var nc = cc + dirs[d][0], nr = cr + dirs[d][1];
        if (nc < 0 || nr < 0 || nc >= GRID_COLS || nr >= GRID_ROWS) continue;
        var ni = nr * GRID_COLS + nc;
        if (NAV.blocked[ni] || closed[ni]) continue;
        if (dirs[d][0] && dirs[d][1]) {
          if (NAV.blocked[cr * GRID_COLS + nc] || NAV.blocked[nr * GRID_COLS + cc]) continue;
        }
        var ng = gScore[cur] + dirs[d][2];
        if (ng < gScore[ni] - 1e-6) {
          gScore[ni] = ng; came[ni] = cur;
          fScore[ni] = ng + h(ni);
          push(ni);
        }
      }
    }
    if (!found) return null;
    var cells = [];
    var k2 = g;
    while (k2 >= 0) { cells.push(k2); k2 = came[k2]; }
    cells.reverse();
    var pts = cells.map(cellCenter);
    /* 시작/끝을 실제 좌표로 스냅 */
    if (!pointBlocked(sx, sz) && losClear(sx, sz, pts[0].x, pts[0].z)) pts.unshift({ x: sx, z: sz });
    else pts.unshift({ x: sx, z: sz });
    if (!pointBlocked(gx, gz) && losClear(pts[pts.length - 1].x, pts[pts.length - 1].z, gx, gz)) pts.push({ x: gx, z: gz });
    var out = smoothPath(pts);
    return { points: out, cells: cells.length };
  }

  function smoothPath(pts) {
    if (pts.length <= 2) return pts.slice();
    var out = [pts[0]];
    var i = 0;
    while (i < pts.length - 1) {
      var j = pts.length - 1;
      for (; j > i + 1; j--) {
        if (losClear(pts[i].x, pts[i].z, pts[j].x, pts[j].z)) break;
      }
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  function pathLength(pts) {
    var L = 0;
    for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    return L;
  }

  /* ---- 좌석 접근 지점 ---- */
  function seatApproach(seat) {
    if (seat.apPt) return seat.apPt;
    var ap = seat.ap || { x: 0, z: -1 };
    var al = Math.hypot(ap.x, ap.z) || 1;
    var dirs = [{ x: ap.x / al, z: ap.z / al }];
    for (var k = 0; k < 12; k++) {
      var th = (k / 12) * Math.PI * 2;
      dirs.push({ x: Math.sin(th), z: Math.cos(th) });
    }
    for (var d = 0; d < dirs.length; d++) {
      for (var r = 0.62; r <= 1.1; r += 0.16) {
        var x = seat.x + dirs[d].x * r, z = seat.z + dirs[d].z * r;
        if (!pointBlocked(x, z)) { seat.apPt = { x: x, z: z }; return seat.apPt; }
      }
    }
    return null;
  }

  function seatFree(seat, agent) {
    for (var i = 0; i < R.agents.length; i++) {
      var a = R.agents[i];
      if (a === agent) continue;
      if (a.seat === seat) return false;
      if (a.pending && a.pending.seat === seat) return false;
    }
    return true;
  }

  /* ================================================================== *
   * 10-b. 대화 — 2~3인 차례 대화 스크립트
   * ================================================================== */
  var SCRIPTS = [
    { topic: '카드뉴스', lines: [
      [0, '{you}, 오늘 카드뉴스 5장 다 끝났어?'],
      [1, '응! 마지막 장 캡션만 다듬는 중이야.'],
      [0, '색감 진짜 좋다. 이대로 가자.'],
      [1, '좋아, 10분 안에 올릴게!']
    ] },
    { topic: '자료 링크', lines: [
      [0, '이 링크 좀 봐줄래? 출처가 애매해.'],
      [1, '잠깐… 아, 원문 찾았어. 2024년 자료야.'],
      [0, '역시 {you}. 각주에 넣어줄래?'],
      [1, '응, 지금 정리해서 붙여둘게.']
    ] },
    { topic: '커피', lines: [
      [0, '커피 한 잔 할래? 내가 내릴게.'],
      [1, '완전 좋아. 오늘 좀 졸렸어.'],
      [0, '라운지 소파 비었더라. 거기서 마시자.'],
      [1, '1분만, 이 줄만 저장하고 갈게.']
    ] },
    { topic: '일정', lines: [
      [0, '오후 일정 확인했어?'],
      [1, '응, 3시에 대회의실에서 정리 회의 있어.'],
      [0, '그럼 2시 50분에 모이자.'],
      [1, '좋아, 알람 맞춰둘게.']
    ] },
    { topic: '칭찬', lines: [
      [0, '아까 그 문장, 진짜 잘 썼더라.'],
      [1, '헐, 고마워. 세 번이나 고쳤어.'],
      [0, '그래도 결과가 좋으니까.'],
      [1, '그 말 들으니까 힘이 난다!']
    ] },
    { topic: '주말', lines: [
      [0, '주말에 뭐 해? 날씨 좋다던데.'],
      [1, '집에서 푹 쉬려고. 너는?'],
      [0, '나도. 커피랑 산책 정도.'],
      [1, '완벽한 주말이네.']
    ] },
    { topic: '업무 분담', lines: [
      [0, '이번 픽 자료 조사, 내가 맡을까?'],
      [1, '그럼 나는 디자인 다듬을게.'],
      [0, '좋아. 6시까지 서로 공유하자.'],
      [1, '콜. 막히면 바로 말할게.']
    ] },
    { topic: '사무실', lines: [
      [0, '오늘 사무실 조명 좀 예쁘지 않아?'],
      [1, '그러니까. 새 스킨인가 봐.'],
      [0, '이 분위기로 계속 갔으면 좋겠다.'],
      [1, 'ㅋㅋ 나도. 커피도 맛있고.']
    ] },
    { topic: '회의 준비', trio: true, lines: [
      [0, '셋이 모였으니 오늘 우선순위 정하자.'],
      [1, '나는 카드뉴스 먼저 하고 싶어.'],
      [2, '그럼 나는 리서치 링크 정리할게.'],
      [0, '좋아, 둘 다 5시까지 부탁해.'],
      [1, '너는 뭐 해?'],
      [2, '나는 회의록 정리! 금방 끝나.']
    ] },
    { topic: '점심', trio: true, lines: [
      [0, '점심 뭐 먹을까? 다들 생각 있어?'],
      [1, '나는 국수 먹고 싶어.'],
      [2, '좋아, 나도 같은 거로.'],
      [0, '그럼 12시에 라운지에서 만나.'],
      [1, '자리 먼저 맡아둘게.'],
      [2, '나는 커피도 같이 사갈게!']
    ] }
  ];

  var CONV_SPOTS = [
    { seats: ['meet-0', 'meet-3'], zone: 'meeting' },
    { seats: ['meet-1', 'meet-4'], zone: 'meeting' },
    { seats: ['meet-2', 'meet-5'], zone: 'meeting' },
    { seats: ['meet-0', 'meet-1', 'meet-4'], zone: 'meeting', trio: true },
    { seats: ['sofa-1', 'sofa-2'], zone: 'lounge' },
    { seats: ['sofa-0', 'sofa-1'], zone: 'lounge' },
    { seats: ['nook-0', 'nook-1'], zone: 'lounge' },
    { seats: ['comm-lb', 'comm-rf'], zone: 'lounge' },
    { seats: ['comm-lf', 'comm-rb'], zone: 'lounge' },
    { seats: ['bar-1', 'bar-2'], zone: 'lounge' }
  ];

  var CONVS = [];
  var CONV_SEQ = 0;
  var walkLog = [];
  var sitLog = [];
  var convLog = [];
  var pathFails = [];

  function logWalk(a, from, pts) {
    if (walkLog.length > 4000) walkLog.shift();
    walkLog.push({ agent: a.def.id, t: +nowS().toFixed(2), from: { x: +from.x.toFixed(2), z: +from.z.toFixed(2) }, points: pts.map(function (p) { return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; }) });
  }

  function shortestDelta(a, b) {
    var d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  /* ---- 대화 시작/진행 ---- */
  function pickTalkers(n) {
    var pool = R.agents.filter(function (a) {
      return !a.conv && !a.pending && !a.trans && !a.gathering && !a.busy;
    });
    if (pool.length < n) return [];
    /* 자리에 앉아 일하는 중인 캐릭터 위주로 섞는다 */
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, n);
  }

  function spotInUse(spot) {
    for (var i = 0; i < CONVS.length; i++) {
      var c = CONVS[i];
      if (c.state === 'done') continue;
      if (c.spot === spot) return true;
      for (var k = 0; k < c.spot.seats.length; k++) {
        if (spot.seats.indexOf(c.spot.seats[k]) >= 0) return true;
      }
    }
    return false;
  }

  function startConversation(force) {
    if (!R.chatter && !force) return null;
    if (R.agents.length < 2) return null;
    var live = CONVS.filter(function (c) { return c.state !== 'done'; });
    if (live.length >= 2) return null;
    var spots = CONV_SPOTS.slice();
    for (var i = spots.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = spots[i]; spots[i] = spots[j]; spots[j] = t;
    }
    for (var s = 0; s < spots.length; s++) {
      var spot = spots[s];
      if (spotInUse(spot)) continue;
      var seats = spot.seats.map(function (id) { return SEAT_BY_ID[id]; });
      if (seats.some(function (x) { return !x || !seatApproach(x); })) continue;
      if (seats.some(function (x) { return !seatFree(x, null); })) continue;
      var talkers = pickTalkers(seats.length);
      if (talkers.length < seats.length) continue;
      var conv = {
        id: ++CONV_SEQ, spot: spot, seats: seats, agents: talkers,
        state: 'walk', t: 0, ready: {}, line: -1, lineT: 0,
        script: null, turn: 0, nods: 0
      };
      var ok = true;
      for (var k = 0; k < talkers.length; k++) {
        if (!goToSeat(talkers[k], seats[k], { type: 'conv', conv: conv })) { ok = false; break; }
      }
      if (!ok) {
        for (var k2 = 0; k2 < talkers.length; k2++) {
          var a2 = talkers[k2];
          if (a2.conv === conv) { a2.conv = null; a2.pending = null; }
          a2.busy = false;
        }
        continue;
      }
      talkers.forEach(function (a) { a.conv = conv; a.busy = true; a.mode = 'talk'; });
      CONVS.push(conv);
      return conv;
    }
    return null;
  }

  function convTalking(conv) {
    conv.state = 'talk';
    conv.t = 0;
    var tri = conv.agents.length >= 3;
    var pool = SCRIPTS.filter(function (sc) { return tri ? sc.trio : !sc.trio; });
    conv.script = pool[Math.floor(Math.random() * pool.length)];
    conv.line = -1;
    conv.lineT = 0;
    conv.agents.forEach(function (a) {
      a.gesture = { type: 'wave', t: nowS(), until: nowS() + 1.1 };
    });
    convLog.push({ conv: conv.id, t: +nowS().toFixed(2), event: 'start', topic: conv.script.topic, agents: conv.agents.map(function (a) { return a.def.id; }) });
  }

  function convSayNext(conv) {
    conv.line++;
    var lines = conv.script.lines;
    if (conv.line >= lines.length) {
      conv.state = 'warm';
      conv.t = 0;
      convLog.push({ conv: conv.id, t: +nowS().toFixed(2), event: 'end', topic: conv.script.topic });
      return;
    }
    var ln = lines[conv.line];
    var speaker = conv.agents[ln[0] % conv.agents.length];
    var listener = conv.agents[(ln[0] + 1) % conv.agents.length];
    var text = ln[1].replace('{me}', speaker.def.name).replace('{you}', listener.def.name);
    say(speaker, text, 3.0, 'conv');
    speaker.gesture = { type: 'talk', t: nowS(), until: nowS() + 2.6 };
    conv.agents.forEach(function (a) {
      if (a !== speaker) a.gesture = { type: 'nod', t: nowS() + 0.25, until: nowS() + 1.0 };
    });
    convLog.push({ conv: conv.id, t: +nowS().toFixed(2), event: 'line', turn: conv.line, speaker: speaker.def.id, text: text, topic: conv.script.topic });
    conv.lineT = 0;
  }

  function convTick(dt) {
    var now = nowS();
    for (var i = CONVS.length - 1; i >= 0; i--) {
      var conv = CONVS[i];
      if (conv.state === 'done') { CONVS.splice(i, 1); continue; }
      conv.t += dt;
      if (conv.state === 'walk') {
        var arrived = conv.agents.every(function (a) { return a.seat && conv.seats.indexOf(a.seat) >= 0; });
        if (arrived) convTalking(conv);
        else if (conv.t > 22) { endConversation(conv, true); }
      } else if (conv.state === 'talk') {
        conv.lineT += dt;
        if (conv.lineT > (conv.line < 0 ? 0.7 : 3.25)) convSayNext(conv);
      } else if (conv.state === 'warm') {
        if (conv.t > 2.2) endConversation(conv, false);
      }
    }
    /* 새 대화 스케줄 */
    R.convTimer -= dt;
    if (R.convTimer <= 0) {
      R.convTimer = rnd(6, 12);
      startConversation(false);
    }
  }

  function endConversation(conv, aborted) {
    conv.state = 'done';
    conv.agents.forEach(function (a) {
      if (a.conv === conv) a.conv = null;
      a.busy = false;
      a.mode = 'work';
      a.gesture = null;
      a.nextThink = nowS() + rnd(1.2, 3.0);
      a.targetYaw = a.seat ? a.seat.yaw : a.targetYaw;
    });
    if (aborted) convLog.push({ conv: conv.id, t: +nowS().toFixed(2), event: 'abort' });
  }

  /* ================================================================== *
   * 10-c. 캐릭터 행동 — 앉기/일어서기/걷기/생각
   * ================================================================== */
  function beginSit(a, seat) {
    if (!seat) return false;
    var p = seatApproach(seat);
    if (!p) return false;
    a.trans = {
      dir: 1, t: 0, dur: 0.46, seat: seat,
      from: { x: a.x, z: a.z }, to: { x: seat.x, z: seat.z }
    };
    a.poseSeatY = seat.y;
    a.targetSeat = seat;
    a.targetYaw = seat.yaw;
    a.path = [];
    return true;
  }

  function beginStand(a) {
    var seat = a.seat || a.targetSeat;
    if (!seat) return false;
    var p = seatApproach(seat);
    a.trans = {
      dir: -1, t: 0, dur: 0.42, seat: seat,
      from: { x: a.x, z: a.z }, to: { x: p ? p.x : a.x, z: p ? p.z : a.z }
    };
    a.poseSeatY = seat.y;
    return true;
  }

  function startWalkTo(a, p, pending) {
    var res = findPath(a.x, a.z, p.x, p.z);
    if (!res) {
      pathFails.push({ agent: a.def.id, t: +nowS().toFixed(2), to: { x: +p.x.toFixed(2), z: +p.z.toFixed(2) } });
      a.pending = null;
      return false;
    }
    logWalk(a, { x: a.x, z: a.z }, res.points);
    a.path = res.points;
    a.pending = pending || null;
    a.mode = 'walk';
    return true;
  }

  function goToSeat(a, seat, pending) {
    var p = seatApproach(seat);
    if (!p) return false;
    var tag = pending || { type: 'seat', seat: seat };
    tag.seat = seat;
    if (a.seat) {
      a.pending = tag;
      if (!beginStand(a)) return false;
      a.afterStand = function () { startWalkTo(a, p, tag); };
      return true;
    }
    return startWalkTo(a, p, tag);
  }

  function think(a) {
    var now = nowS();
    a.nextThink = now + rnd(9, 20);
    if (a.conv || a.busy || a.gathering) return;
    /* 라운지/회의실에서 잠깐 쉬고 돌아오기 */
    var roll = Math.random();
    if (roll < 0.34) {
      var seat = pickRoamSeat(a);
      if (seat && goToSeat(a, seat)) return;
    }
    if (roll > 0.86 && a.seat) {
      beginStand(a);
      a.afterStand = function () { a.nextThink = nowS() + rnd(1, 3); };
      return;
    }
    /* 책상에 앉아 일하기 */
    if (!a.seat || a.seat.id !== 'desk-' + a.def.id) {
      var desk = SEAT_BY_ID['desk-' + a.def.id];
      if (desk && seatFree(desk, a)) { if (goToSeat(a, desk)) return; }
    }
    a.typing = now + rnd(3, 7);
  }

  function pickRoamSeat(a) {
    var pool = SEATS.filter(function (s) {
      if (s.kind === 'desk') return false;
      if (!seatFree(s, a)) return false;
      if (!seatApproach(s)) return false;
      return true;
    });
    if (!pool.length) return null;
    /* 라운지·회의실 자리를 골고루 */
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool[0];
  }

  function applyPose(a, dt, now, moving) {
    var k = a.poseK == null ? 0 : a.poseK;
    var seatY = a.poseSeatY || 0.5;
    var breath = Math.sin(now * 1.9 + a.phase) * (R.reducedMotion ? 0 : 0.007);
    var lift = k * (seatY - 0.02 - a.bodyBase);
    a.jump = a.jump || 0;
    a.body.position.y = lift + a.jump + breath * (1 - k * 0.4);
    a.body.rotation.x = -0.085 * k;
    a.body.rotation.z = 0;

    var swing = moving ? Math.sin(now * 9.4 + a.phase) * 0.55 : 0;
    var legTarget = lerp(swing, -1.30, k);
    a.legL.rotation.x = lerp(a.legL.rotation.x, legTarget, Math.min(1, dt * 14));
    a.legR.rotation.x = lerp(a.legR.rotation.x, moving ? -legTarget : legTarget, Math.min(1, dt * 14));

    var armX = -0.10, armZ = 0.12, armXR = -0.10, armZR = 0.12;
    if (moving) {
      armX = -0.10 - swing * 0.25;
      armXR = -0.10 + swing * 0.25;
    } else if (k > 0.6) {
      /* 앉아서 타이핑 */
      var typing = a.typing > now;
      armX = typing ? -0.95 + Math.sin(now * 11 + a.phase) * 0.10 : -0.55;
      armXR = typing ? -0.95 + Math.cos(now * 10.5 + a.phase) * 0.10 : -0.55;
      armZ = 0.16; armZR = -0.16;
    }
    if (a.gesture) {
      var g = a.gesture;
      if (now > g.until) a.gesture = null;
      else if (g.type === 'talk' && now >= g.t) {
        armXR = -1.05 + Math.sin(now * 7.5) * 0.22;
        armZR = -0.55 - k * 0.25;
        a.body.rotation.x -= 0.03 * Math.abs(Math.sin(now * 3.4));
      } else if (g.type === 'wave' && now >= g.t) {
        armXR = -0.25;
        armZR = -1.35 + Math.sin(now * 15) * 0.22;
      } else if (g.type === 'nod' && now >= g.t) {
        a.body.rotation.x -= 0.10 * Math.max(0, Math.sin((now - g.t) * 9));
      }
    }
    if (a.speaking > now) {
      a.body.rotation.x -= 0.02 + Math.abs(Math.sin(now * 5.2)) * 0.03;
    }
    a.armL.rotation.x = lerp(a.armL.rotation.x, armX, Math.min(1, dt * 9));
    a.armR.rotation.x = lerp(a.armR.rotation.x, armXR, Math.min(1, dt * 9));
    a.armL.rotation.z = lerp(a.armL.rotation.z, armZ, Math.min(1, dt * 9));
    a.armR.rotation.z = lerp(a.armR.rotation.z, armZR, Math.min(1, dt * 9));

    /* 깜빡임 */
    if (a.faceMat && a.faceBlinkMap) {
      if (a.blinkUntil && now > a.blinkUntil) {
        a.faceMat.map = a.faceOpen; a.blinkUntil = 0;
        a.blinkAt = now + rnd(2.2, 5.5);
      } else if (!a.blinkUntil && now > (a.blinkAt || 3)) {
        a.faceMat.map = a.faceBlinkMap; a.blinkUntil = now + 0.13;
      }
    }
  }

  function updateAgents(dt, now) {
    R.agents.forEach(function (a) {
      var moving = false;

      /* 좌석 전환(앉기/일어서기) */
      if (a.trans) {
        var tr = a.trans;
        tr.t = Math.min(1, tr.t + dt / tr.dur);
        var e = tr.t < 0.5 ? 2 * tr.t * tr.t : 1 - Math.pow(-2 * tr.t + 2, 2) / 2;
        a.x = lerp(tr.from.x, tr.to.x, e);
        a.z = lerp(tr.from.z, tr.to.z, e);
        a.poseK = tr.dir === 1 ? e : 1 - e;
        a.jump = Math.sin(e * Math.PI) * 0.16;
        a.targetYaw = tr.seat ? tr.seat.yaw : a.targetYaw;
        if (tr.t >= 1) {
          a.jump = 0;
          a.seat = tr.dir === 1 ? tr.seat : null;
          a.poseK = tr.dir === 1 ? 1 : 0;
          a.trans = null;
          if (tr.dir === 1) {
            sitLog.push({ agent: a.def.id, seat: tr.seat.id, kind: tr.seat.kind, t: +now.toFixed(2) });
            var pd = a.pending;
            a.pending = null;
            if (pd && pd.type === 'conv' && pd.conv) {
              pd.conv.ready[a.def.id] = true;
            } else {
              a.nextThink = now + rnd(6, 14);
            }
          } else if (a.afterStand) {
            var fn = a.afterStand; a.afterStand = null; fn();
          }
        }
      } else if (a.path.length) {
        var wp = a.path[0];
        var dx = wp.x - a.x, dz = wp.z - a.z;
        var d = Math.hypot(dx, dz);
        if (d < 0.09) {
          a.x = wp.x; a.z = wp.z;
          a.path.shift();
          if (!a.path.length) onArrive(a);
        } else {
          var step = Math.min(d, a.speed * dt);
          a.x += dx / d * step;
          a.z += dz / d * step;
          a.targetYaw = Math.atan2(dx, dz);
          moving = true;
        }
      } else if (!a.conv && !a.busy && !a.trans) {
        if (a.seat) {
          /* 앉아 있는 동안 대화 상대 쪽으로 살짝 몸을 돌린다 */
          if (a.conv) {
            var partner = a.conv.agents.filter(function (x) { return x !== a; })[0];
            if (partner) {
              var want = Math.atan2(partner.x - a.x, partner.z - a.z);
              var base = a.seat.yaw;
              var dd = shortestDelta(base, want);
              a.targetYaw = base + clampN(dd, -0.65, 0.65) * 0.8;
            }
          } else a.targetYaw = a.seat.yaw;
        }
        if (now > a.nextThink) think(a);
      }

      var diff = shortestDelta(a.yaw, a.targetYaw);
      a.yaw += diff * Math.min(1, dt * 7);
      a.nextThink = nowS() + 4 + Math.random() * 9;
      a.blinkAt = nowS() + 1.5 + Math.random() * 4;
      a.typing = nowS() + 2;
      a.root.position.set(a.x, 0, a.z);
      a.root.rotation.y = a.yaw;

      applyPose(a, dt, now, moving);

      if (a.shadow) {
        a.shadow.scale.setScalar(1 - (a.jump || 0) * 1.2);
        a.shadow.material.opacity = 0.46 - (a.jump || 0) * 0.5;
      }
    });
  }

  function onArrive(a) {
    var pd = a.pending;
    a.pending = null;
    a.path = [];
    if (!pd) { a.nextThink = nowS() + rnd(3, 8); return; }
    if (pd.seat) {
      a.pending = pd;
      beginSit(a, pd.seat);
      /* 대화 도착 표시는 앉기 완료 후 */
      if (pd.type === 'conv' && pd.conv) pd.conv.walkDone = (pd.conv.walkDone || 0) + 1;
    }
  }

  /* ---- 수다 ---- */
  function chatterTick(dt) {
    if (!R.chatter || R.reducedMotion) return;
    R.chatterTimer -= dt;
    if (R.chatterTimer > 0) return;
    R.chatterTimer = rnd(4.5, 9);
    var now = nowS();
    var pool = R.agents.filter(function (a) {
      return !a.conv && a.bubbleUntil < now && a.seat && !a.path.length && !a.trans;
    });
    if (!pool.length) return;
    var a = pool[Math.floor(Math.random() * pool.length)];
    say(a, a.def.lines[Math.floor(Math.random() * a.def.lines.length)], rnd(3.2, 4.6), 'idle');
  }

  /* ---- @all 소집 ---- */
  function gather(seconds) {
    var dur = seconds || 15;
    R.gatherUntil = nowS() + dur;
    var seats = ['meet-0', 'meet-1', 'meet-2', 'meet-3', 'meet-4', 'meet-5'].map(function (id) { return SEAT_BY_ID[id]; });
    var extra = { x: -7.85, z: -4.2, yaw: -Math.PI / 2 };
    R.agents.forEach(function (a, i) {
      if (a.conv) endConversation(a.conv, true);
      a.gathering = true;
      a.busy = true;
      var seat = seats[i];
      if (seat) goToSeat(a, seat, { type: 'seat', seat: seat });
      else {
        var p = extra;
        if (a.seat) { a.pending = { type: 'spot' }; beginStand(a); a.afterStand = function () { a.targetYaw = p.yaw; a.facingSpot = p; }; }
        else startWalkTo(a, p, { type: 'spot' });
      }
    });
    flyTo('meeting');
    status('전원 대회의실로 모였어요');
    clearTimeout(gather._t);
    gather._t = setTimeout(function () {
      R.gatherUntil = 0;
      R.agents.forEach(function (a) {
        a.gathering = false;
        a.busy = false;
        a.nextThink = nowS() + rnd(0.4, 2.5);
        if (a.seat && a.seat.kind === 'meeting') {
          beginStand(a);
          a.afterStand = function () {
            var desk = SEAT_BY_ID['desk-' + a.def.id];
            if (desk) goToSeat(a, desk);
          };
        }
      });
    }, dur * 1000);
  }

  /* ---- 헤드리스 시뮬레이션 (검증용) ---- */
  function simulate(seconds) {
    var dur = Math.max(1, Math.min(900, seconds || 120));
    var step = 0.05, t = 0;
    SIM.active = true;
    SIM.t = nowS();
    var t0 = SIM.t;
    try {
      while (t < dur) {
        SIM.t = t0 + t;
        updateAgents(step, SIM.t);
        convTick(step);
        chatterTick(step);
        t += step;
      }
    } finally {
      SIM.active = false;
    }
    return {
      seconds: +dur.toFixed(1),
      walk: walkLog.slice(),
      sits: sitLog.slice(),
      convs: convLog.slice(),
      fails: pathFails.slice(),
      agents: R.agents.map(function (a) {
        return { id: a.def.id, x: +a.x.toFixed(2), z: +a.z.toFixed(2), seat: a.seat ? a.seat.id : null, pose: a.pose };
      })
    };
  }

  /* ================================================================== *
   * 11. 말풍선 · 라벨
   * ================================================================== */
  function makeBubble(a) {
    var b = el('div', 'b3d');
    b.setAttribute('data-char', a.def.id);
    b.innerHTML = '<b>' + esc(a.def.name) + '</b><span></span>';
    ctx.bubbles.appendChild(b);
    a.bubbleEl = b;
    a.bubbleSpan = b.querySelector('span');
  }

  function say(a, text, seconds, kind) {
    if (!a || !a.bubbleEl) return;
    var t = String(text || '').trim().replace(/\s+/g, ' ');
    if (!t) return;
    if (t.length > 44) t = t.slice(0, 43) + '…';
    var now = nowS();
    a.bubbleSpan.textContent = t;
    a.bubbleEl.classList.toggle('is-real', kind === 'real');
    a.bubbleEl.classList.toggle('is-conv', kind === 'conv');
    a.bubbleEl.classList.add('is-on');
    a.bubbleUntil = now + (seconds || 5);
    a.speaking = now + Math.min(seconds || 5, 4.5);
    a.bubbleKind = kind || 'idle';
  }

  var _v = null;
  function project(obj) {
    if (!_v && THREE) _v = new THREE.Vector3();
    obj.getWorldPosition(_v);
    _v.project(R.camera);
    return {
      x: (_v.x * 0.5 + 0.5) * R.w,
      y: (-_v.y * 0.5 + 0.5) * R.h,
      visible: _v.z < 1 && _v.z > -1
    };
  }

  function updateBubbles() {
    var now = nowS();
    R.agents.forEach(function (a) {
      if (!a.bubbleEl) return;
      if (a.bubbleUntil < now) { a.bubbleEl.classList.remove('is-on'); return; }
      var p = project(a.head);
      if (!p.visible) { a.bubbleEl.classList.remove('is-on'); return; }
      a.bubbleEl.style.left = p.x.toFixed(1) + 'px';
      a.bubbleEl.style.top = (p.y - 4).toFixed(1) + 'px';
    });
  }

  function buildLabels() {
    if (!ctx.labels) return;
    ctx.labels.innerHTML = '';
    R.labels = ZONE_LABELS.map(function (z) {
      var d = el('div', 'zone-label', esc(z.text));
      ctx.labels.appendChild(d);
      var anchor = new THREE.Object3D();
      anchor.position.set(z.x, z.y, z.z);
      R.scene.add(anchor);
      return { el: d, anchor: anchor, id: z.id };
    });
  }

  function updateLabels() {
    R.labels.forEach(function (l) {
      var p = project(l.anchor);
      if (!p.visible) { l.el.style.opacity = '0'; return; }
      l.el.style.opacity = '0.94';
      l.el.style.left = p.x.toFixed(1) + 'px';
      l.el.style.top = p.y.toFixed(1) + 'px';
    });
  }

  function latestFor(id) {
    if (!ctx.getLatest) return null;
    var list = ctx.getLatest() || [];
    var best = null;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (!m || m.from !== id || !m.text) continue;
      if (!best || (m.ts || 0) > (best.ts || 0)) best = m;
    }
    return best;
  }

  function syncRealMessages() {
    var now = nowS();
    R.agents.forEach(function (a) {
      var latest = latestFor(a.def.id);
      if (!latest) return;
      var ts = latest.ts || 0;
      if (ts > a.lastMsgTs) {
        a.lastMsgTs = ts;
        var busy = R.agents.filter(function (x) { return x !== a && x.bubbleUntil > now; });
        if (busy.length >= 3) busy[0].bubbleUntil = 0;
        say(a, latest.text, 8, 'real');
        a.gesture = { type: 'talk', t: now, until: now + 2.4 };
      }
    });
  }

  /* ================================================================== *
   * 12. 프레임
   * ================================================================== */
  var lastSync = 0;
  function frame() {
    if (!R.renderer) return;
    var dt = Math.min(0.05, R.clock.getDelta());

    var c = R.cam, k = Math.min(1, dt * 4.5);
    c.az = lerp(c.az, c.taz, k);
    c.el = lerp(c.el, c.tel, k);
    c.zoom = lerp(c.zoom, c.tzoom, k);
    c.tx = lerp(c.tx, c.ttx, k);
    c.ty = lerp(c.ty, c.tty, k);
    c.tz = lerp(c.tz, c.ttz, k);
    applyCamera();

    if (R.active && !document.hidden && R.mode === '3d') {
      var now = nowS();
      updateAgents(dt, now);
      convTick(dt);
      chatterTick(dt);
      var t = performance.now();
      if (t - lastSync > 900) { lastSync = t; syncRealMessages(); }
      updateBubbles();
      updateLabels();
    }
    R.renderer.render(R.scene, R.camera);
  }

  /* ================================================================== *
   * 13. UI
   * ================================================================== */
  function bindUI() {
    if (ctx.pills) {
      ctx.pills.innerHTML = '';
      [['all', '전체'], ['meeting', '대회의실'], ['command', '지휘실'], ['lounge', '라운지']].forEach(function (p) {
        var b = el('button', 'o3d-zone' + (p[0] === 'all' ? ' is-active' : ''), esc(p[1]));
        b.type = 'button';
        b.setAttribute('data-zone', p[0]);
        b.addEventListener('click', function () { flyTo(p[0]); });
        ctx.pills.appendChild(b);
      });
    }

    if (ctx.strip) {
      ctx.strip.innerHTML = '';
      CAST.forEach(function (def) {
        var b = el('button', 'o3d-chip');
        b.type = 'button';
        b.setAttribute('data-char', def.id);
        b.title = def.name + ' · ' + def.role;
        b.innerHTML = '<span class="sw" style="background:linear-gradient(150deg,' + def.color2 + ',' + def.color + ')"></span>' + esc(def.name);
        b.addEventListener('click', function () { focusCharacter(def.id, true); });
        ctx.strip.appendChild(b);
      });
    }

    if (ctx.skins) {
      ctx.skins.innerHTML = '';
      Object.keys(SKINS).forEach(function (key) {
        var s = SKINS[key];
        var b = el('button', 'skin-btn');
        b.type = 'button';
        b.setAttribute('data-skin', key);
        b.innerHTML = '<span class="sw" style="background:' + s.sw + '"></span>' + esc(s.label);
        b.addEventListener('click', function () { applySkin(key); });
        ctx.skins.appendChild(b);
      });
    }

    if (ctx.chatterBtn) {
      ctx.chatterBtn.addEventListener('click', function () {
        R.chatter = !R.chatter;
        if (ctx.store) ctx.store.set(ctx.keys.chatter, R.chatter);
        updateUIState();
        if (ctx.toast) ctx.toast(R.chatter ? '수다모드 ON — 일상 대화가 섞여 나와요.' : '수다모드 OFF — 실제 메시지만 표시합니다.');
      });
    }

    var zi = document.getElementById('o3dZoomIn');
    var zo = document.getElementById('o3dZoomOut');
    var zr = document.getElementById('o3dZoomReset');
    if (zi) zi.addEventListener('click', function () { R.cam.tzoom = clamp(R.cam.tzoom * 1.22, 0.8, 4.2); });
    if (zo) zo.addEventListener('click', function () { R.cam.tzoom = clamp(R.cam.tzoom * 0.82, 0.8, 4.2); });
    if (zr) zr.addEventListener('click', function () {
      flyTo('all');
      R.focusId = null;
      if (ctx.strip) Array.prototype.forEach.call(ctx.strip.querySelectorAll('button'), function (b) { b.classList.remove('is-active'); });
      status('시점을 처음으로 돌렸어요');
    });
  }

  function updateUIState() {
    if (!ctx.chatterBtn) return;
    ctx.chatterBtn.classList.toggle('is-on', R.chatter);
    ctx.chatterBtn.setAttribute('aria-pressed', R.chatter ? 'true' : 'false');
    if (ctx.chatterState) ctx.chatterState.textContent = R.chatter ? 'ON' : 'OFF';
  }

  /* ================================================================== *
   * 14. 공개 API
   * ================================================================== */
  global.Office3D = {
    mount: mount,
    get mode() { return R.mode; },
    isReady: function () { return R.mode === '3d'; },
    setActive: function (on) { R.active = !!on; },
    flyTo: flyTo,
    focus: function (id) { focusCharacter(id, false); },
    gather: gather,
    setSkin: function (k) { applySkin(k); },
    setChatter: function (on) { R.chatter = !!on; updateUIState(); },
    say: function (id, text) { var a = R.byId[id]; if (a) say(a, text, 6, 'idle'); },
    agents: function () {
      return R.agents.map(function (a) {
        return {
          id: a.def.id, name: a.def.name,
          x: +a.x.toFixed(2), z: +a.z.toFixed(2), y: +(a.body.position.y).toFixed(2),
          seat: a.seat ? a.seat.id : null, seatKind: a.seat ? a.seat.kind : null,
          poseK: +(a.poseK || 0).toFixed(2), moving: !!a.path.length,
          conv: a.conv ? a.conv.id : null,
          bubble: a.bubbleEl && a.bubbleEl.classList.contains('is-on') ? a.bubbleEl.textContent : '',
          speaking: a.speaking > nowS()
        };
      });
    },
    navInfo: function () {
      var byLabel = {};
      NAV.obstacles.forEach(function (o) { byLabel[o.label] = (byLabel[o.label] || 0) + 1; });
      return {
        ready: NAV.ready, cell: CELL, cols: NAV.cols, rows: NAV.rows, free: NAV.free,
        obstacles: NAV.obstacles.length, byLabel: byLabel,
        boxes: NAV.obstacles.map(function (o) { return { x: +o.x.toFixed(2), z: +o.z.toFixed(2), hw: +o.hw.toFixed(2), hd: +o.hd.toFixed(2), label: o.label }; }),
        seats: SEATS.map(function (s) {
          return {
            id: s.id, kind: s.kind, zone: s.kind, x: +s.x.toFixed(2), z: +s.z.toFixed(2), y: s.y,
            yaw: +s.yaw.toFixed(2), approach: seatApproach(s), reachable: !!seatApproach(s)
          };
        })
      };
    },
    path: function (ax, az, bx, bz) {
      var res = findPath(ax, az, bx, bz);
      if (!res) return { ok: false, points: [], length: 0 };
      return { ok: true, points: res.points, length: +pathLength(res.points).toFixed(2) };
    },
    simulate: simulate,
    conversations: function () {
      return CONVS.map(function (c) {
        return { id: c.id, state: c.state, agents: c.agents.map(function (a) { return a.def.id; }), seats: c.spot.seats, topic: c.script ? c.script.topic : null };
      });
    },
    logs: function () {
      return { walk: walkLog.slice(), sits: sitLog.slice(), convs: convLog.slice(), fails: pathFails.slice() };
    },
    look: function (o) {
      o = o || {};
      var c = R.cam;
      if (o.az != null) c.taz = o.az;
      if (o.el != null) c.tel = o.el;
      if (o.zoom != null) c.tzoom = o.zoom;
      if (o.x != null) c.ttx = o.x;
      if (o.y != null) c.tty = o.y;
      if (o.z != null) c.ttz = o.z;
      if (o.instant !== false) {
        c.az = c.taz; c.el = c.tel; c.zoom = c.tzoom;
        c.tx = c.ttx; c.ty = c.tty; c.tz = c.ttz;
        R.fit = fitView();
        applyCamera();
      }
      return this.camera();
    },
    cast: CAST,
    skins: SKINS,
    info: function (id) {
      for (var i = 0; i < CAST.length; i++) if (CAST[i].id === id) return CAST[i];
      return null;
    },
    camera: function () {
      return { az: +R.cam.az.toFixed(2), el: +R.cam.el.toFixed(2), zoom: +R.cam.zoom.toFixed(2), fit: +R.fit.toFixed(1) };
    },
    debug: R
  };
})(window);
