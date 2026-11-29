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
      color: '#ff2fa0', color2: '#ff8ec9', accent: '#e0248b',
      kind: 'clover', face: 'round', bigEyes: true, prop: 'laptop',
      desk: { x: -2.7, z: -6.8 }, zone: 'command', mention: '@찌리리',
      lines: [
        '오늘 일정 다 정리해 뒀어요', '지휘실 상황판 보는 중이에요', '텔레그램 새 소식 확인 중',
        '잠깐 멍때리는 중이에요', '커피 한 잔 하고 올게요', '키링 자리는 여기예요'
      ]
    },
    {
      id: 'sub', name: '찌리리2', role: '제작 전담 · 카드뉴스', tag: '제작',
      color: '#ffc5e1', color2: '#ffe4f2', accent: '#f39cc4',
      kind: 'clover', face: 'squint', prop: 'tablet',
      desk: { x: -4.0, z: -3.4 }, zone: 'command', mention: '@찌리리2',
      lines: [
        '카드뉴스 만드는 중이에요', '5장 다 채웠어요!', '자료 폴더 정돈 중이에요',
        '이번 픽 색감 예뻐요', '저 지금 집중 모드예요', '컷 나누는 중이에요'
      ]
    },
    {
      id: 'muse', name: '뮤즈', role: '리서치 · 백업 비서', tag: '리서치',
      color: '#e9d4b9', color2: '#f8ecdd', accent: '#c9ab86',
      kind: 'blob', ears: 'bear', face: 'round', prop: 'palette',
      desk: { x: 1.2, z: -3.4 }, zone: 'command', mention: '@뮤즈',
      lines: [
        '자료 조사 중이에요', '팔레트 색 고르는 중', '출처 확인하고 있어요',
        '아이디어 노트에 적는 중', '논문 두 편 더 찾았어요', '라운지 소파가 최고예요'
      ]
    },
    {
      id: 'keyring', name: '키링', role: '키링 · 링크 보관', tag: '키링',
      color: '#faf5ee', color2: '#ffffff', accent: '#e2d3bf',
      kind: 'blob', ears: 'cat', face: 'happy', prop: 'key',
      desk: { x: -0.1, z: -6.8 }, zone: 'command', mention: '@키링',
      lines: [
        '열쇠 잘 챙겼어요', '킁킁 — 링크 냄새가 나요', '키링 대기 중이에요',
        '주소만 넣으면 바로 갈게요', '금색은 언제나 옳아요', '자리 지키는 중이에요'
      ]
    },
    {
      id: 'gemini', name: '제미나이', role: '리서치 어시스턴트', tag: 'Gemini',
      color: '#7db2f2', color2: '#b0d5ff', accent: '#4a86d8',
      kind: 'blob', hat: 'spark', prop: 'phone',
      desk: { x: -5.3, z: -6.8 }, zone: 'command', mention: '@제미나이',
      lines: [
        '리서치 돌리는 중이에요', '요약 3줄로 정리했어요', '질문 더 주세요',
        '검색 결과 맞춰보는 중', '구름 한 점 없네요'
      ]
    },
    {
      id: 'chatgpt', name: 'ChatGPT', role: '글쓰기 · 초안', tag: 'GPT',
      color: '#69d3b3', color2: '#a9f0da', accent: '#2fa98a',
      kind: 'blob', hat: 'glasses', prop: 'mug',
      desk: { x: 2.5, z: -6.8 }, zone: 'command', mention: '@ChatGPT',
      lines: [
        '문장 다듬는 중이에요', '초안 뽑아 뒀어요', '번역 확인 중',
        '커피가 필요해요', '제목 후보 5개 만들었어요'
      ]
    },
    {
      id: 'cue', name: 'Cue', role: '자료 조사 · 각주', tag: 'Cue',
      color: '#93a0f4', color2: '#c2caff', accent: '#6171d8',
      kind: 'blob', hat: 'headphones', prop: 'lens',
      desk: { x: -1.4, z: -3.4 }, zone: 'command', mention: '@Cue',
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

    R.agents.forEach(function (a, i) {
      makeBubble(a);
      setTimeout(function () {
        var latest = latestFor(a.def.id);
        if (latest) say(a, latest.text, 7, 'real');
      }, 800 + i * 620);
    });
    setTimeout(function () { status('캐릭터를 눌러 보세요 · 드래그로 시점 회전'); }, 1200);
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
    var back = rbox(ROOM.w + 0.5, H, 0.45, 0.15, m.wall, 0, H / 2, -9.18, R.scene);
    back.receiveShadow = true;
    var left = rbox(0.45, H, ROOM.d + 0.3, 0.15, m.wall2, -15.12, H / 2, 0, R.scene);
    left.receiveShadow = true;
    var right = rbox(0.4, 2.6, 7.6, 0.13, m.wall2, 15.12, 1.3, -5.1, R.scene);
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
      G.add(g);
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
    rbox(5.0, 0.15, 1.9, 0.07, m.wood, tx, 0.92, tz, G);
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

    /* 의자 */
    [[-1.7, -1.3], [0, -1.3], [1.7, -1.3], [-1.7, 1.3], [0, 1.3], [1.7, 1.3]].forEach(function (c) {
      var ch = buildChair();
      ch.position.set(tx + c[0], 0, tz + c[1]);
      ch.rotation.y = c[1] < 0 ? 0 : Math.PI;
      G.add(ch);
    });

    var endCh1 = buildChair();
    endCh1.position.set(tx - 3.1, 0, tz);
    endCh1.rotation.y = Math.PI / 2;
    G.add(endCh1);
    var endCh2 = buildChair();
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

    G.add(placePlantAt(-14.0, -7.9, 0.95));
    G.add(placePlantAt(-8.0, -7.9, 0.8));
    R.scene.add(G);
  }

  function buildCommandRoom() {
    var m = R.m;
    var G = new THREE.Group();
    CAST.forEach(function (def) {
      var d = buildDesk();
      d.position.set(def.desk.x, 0, def.desk.z);
      G.add(d);
      var ch = buildChair();
      ch.position.set(def.desk.x + 0.12, 0, def.desk.z - 1.55);
      G.add(ch);
      shadowBlob(1.05, def.desk.x, def.desk.z - 1.05, G).material.opacity = 0.32;
    });

    rbox(0.06, 0.44, 0.95, 0.03, m.fabric2, -3.28, 1.0, -3.4, G);
    rbox(0.06, 0.44, 0.95, 0.03, m.fabric2, -0.68, 1.0, -3.4, G);

    /* 캐비닛 */
    for (var i = 0; i < 2; i++) {
      rbox(1.2, 1.6, 0.66, 0.055, m.wood2, 4.5, 0.8, -8.2 - i * 0.78, G);
      rbox(0.9, 0.045, 0.045, 0.02, m.metal, 4.5, 1.28, -7.88 - i * 0.78, G);
      rbox(0.9, 0.045, 0.045, 0.02, m.metal, 4.5, 0.78, -7.88 - i * 0.78, G);
    }

    /* 정수기 */
    var cooler = new THREE.Group();
    rbox(0.42, 0.92, 0.42, 0.07, m.paper, 0, 0.46, 0, cooler);
    var bottle = mesh(cylGeo(0.19, 0.19, 0.42, 14), new THREE.MeshPhysicalMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.62, roughness: 0.1 }), 0, 1.12, 0, cooler);
    bottle.castShadow = false;
    cooler.position.set(3.7, 0, -1.5);
    G.add(cooler);

    G.add(placePlantAt(3.4, -5.4, 0.8));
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
    var face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.46), m.screen);
    face.position.set(0, 1.2, -0.278);
    face.rotation.x = -0.05;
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

    var stool = buildChair();
    stool.position.set(6.3, 0, -6.9);
    stool.rotation.y = Math.PI;
    G.add(stool);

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
    G.add(sofa);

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
    G.add(table);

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
    [-1.7, 0, 1.7].forEach(function (z) {
      var st = new THREE.Group();
      mesh(cylGeo(0.26, 0.24, 0.1, 16), m.fabric2, 0, 0.58, 0, st);
      mesh(cylGeo(0.042, 0.042, 0.52, 8), m.metal, 0, 0.28, 0, st);
      mesh(cylGeo(0.19, 0.21, 0.04, 14), m.metal, 0, 0.02, 0, st);
      st.position.set(-1.05, 0, z);
      bar.add(st);
    });
    bar.position.set(14.35, 0, 4.2);
    G.add(bar);

    var fl = new THREE.Group();
    mesh(cylGeo(0.26, 0.3, 0.05, 16), m.metal, 0, 0.025, 0, fl);
    mesh(cylGeo(0.032, 0.032, 1.9, 8), m.metal, 0, 0.95, 0, fl);
    var shade = mesh(new THREE.ConeGeometry(0.36, 0.42, 18, 1, true), m.warm, 0, 1.95, 0, fl);
    shade.material = m.warm;
    fl.position.set(9.6, 0, 6.6);
    G.add(fl);

    G.add(placePlantAt(9.4, -1.0, 0.9));
    G.add(placePlantAt(14.2, 7.9, 1.0));
    G.add(placePlantAt(12.9, 7.6, 0.7));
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
    G.add(armchair(-13.2, 2.4, 0.55));
    G.add(armchair(-10.8, 2.4, -0.55));
    var tb = new THREE.Group();
    mesh(cylGeo(0.46, 0.46, 0.065, 18), m.wood, 0, 0.4, 0, tb);
    mesh(cylGeo(0.09, 0.12, 0.38, 10), m.wood2, 0, 0.2, 0, tb);
    var ncup = buildCup(0.075); ncup.position.set(0.11, 0.45, 0.05); tb.add(ncup);
    rbox(0.3, 0.035, 0.24, 0.015, m.paper, -0.1, 0.46, -0.1, tb).rotation.y = -0.3;
    tb.position.set(-12.0, 0, 3.8);
    G.add(tb);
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
    R.scene.add(table);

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
        communal.add(st);
      });
    });
    communal.position.set(2.8, 0, 3.6);
    R.scene.add(communal);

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
    rbox(2.4, 0.65, 0.5, 0.05, m.wood2, 4.2, 0.33, 7.4, R.scene);
    rbox(2.5, 0.06, 0.56, 0.03, m.wood, 4.2, 0.68, 7.4, R.scene);
    R.scene.add(placePlantAt(3.3, 7.4, 0.6));
    R.scene.add(placePlantAt(5.1, 7.4, 0.5));
    R.scene.add(placePlantAt(7.4, 1.4, 1.0));
    R.scene.add(placePlantAt(7.7, 5.6, 0.75));
    R.scene.add(placePlantAt(-3.2, 2.0, 1.1));
    R.scene.add(placePlantAt(6.4, -1.2, 0.7));

    /* 팬던트 조명 */
    [[-2.7, -6.8], [0.0, -6.8], [-1.4, -3.4], [0.2, 5.2], [11.8, 2.4]].forEach(function (p) {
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

  function buildCharacters() {
    CAST.forEach(function (def) {
      var built = buildClay(def);
      built.root.scale.setScalar(1.22);
      R.scene.add(built.root);
      var a = {
        def: def, root: built.root, body: built.body,
        armL: built.armL, armR: built.armR, legL: built.legL, legR: built.legR,
        head: built.head, prop: built.prop,
        x: def.desk.x, z: def.desk.z - 1.05,
        home: { x: def.desk.x, z: def.desk.z - 1.05 },
        yaw: 0, targetYaw: 0,
        path: [], speed: rnd(1.3, 1.8),
        nextThink: rnd(3, 10), phase: rnd(0, 6.28),
        speaking: 0, bubbleEl: null, bubbleSpan: null, bubbleUntil: 0, lastMsgTs: 0,
        gathering: false, homeward: true
      };
      a.root.position.set(a.x, 0, a.z);
      var shadow = shadowBlob(0.62, 0, 0, a.root);
      shadow.material.opacity = 0.5;
      shadow.position.y = 0.02;
      a.shadow = shadow;
      R.agents.push(a);
      R.byId[def.id] = a;
      R.pick.push(a.root);
      a.root.traverse(function (o) { o.userData.charId = def.id; });
    });
  }

  function buildClay(def) {
    var color = new THREE.Color(def.color);
    var color2 = new THREE.Color(def.color2 || def.color);
    var mBody = new THREE.MeshStandardMaterial({ color: color, roughness: 0.66, metalness: 0.02 });
    var mBody2 = new THREE.MeshStandardMaterial({ color: color2, roughness: 0.7 });
    var mDark = new THREE.MeshStandardMaterial({ color: darken(def.color, 0.4), roughness: 0.72 });
    var mEye = new THREE.MeshStandardMaterial({ color: 0x2a2333, roughness: 0.26 });
    var mWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 });
    var mPink = new THREE.MeshStandardMaterial({ color: 0xff8fb8, roughness: 0.85, transparent: true, opacity: 0.7 });
    var mInk = new THREE.MeshStandardMaterial({ color: 0x4a4256, roughness: 0.7 });

    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);

    var torso;
    if (def.ears === 'bear') {
      torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.44, 0.36, 8, 22), mBody);
      torso.scale.set(1.05, 1.0, 0.96);
    } else if (def.ears === 'cat') {
      torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.36, 8, 22), mBody);
      torso.scale.set(1.02, 1.0, 0.95);
    } else {
      torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.34, 8, 22), mBody);
      torso.scale.set(1.06, 1.0, 0.95);
    }
    torso.position.y = 0.72;
    torso.castShadow = true;
    body.add(torso);

    /* 머리 — 클로버 / 둥근 */
    if (def.kind === 'clover') {
      [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]].forEach(function (o, i) {
        var lobe = new THREE.Mesh(sphGeo(0.28, 18), i % 2 ? mBody2 : mBody);
        lobe.position.set(o[0], 1.38, o[1]);
        lobe.castShadow = true;
        body.add(lobe);
      });
      var core = new THREE.Mesh(sphGeo(0.31, 18), mBody);
      core.position.set(0, 1.34, 0);
      core.castShadow = true;
      body.add(core);
    } else {
      var top = new THREE.Mesh(sphGeo(0.47, 20), mBody);
      top.position.set(0, 1.2, 0);
      top.scale.set(1.02, 0.95, 0.96);
      top.castShadow = true;
      body.add(top);
    }

    /* 귀 */
    if (def.ears === 'bear') {
      [-1, 1].forEach(function (s) {
        var ear = new THREE.Mesh(sphGeo(0.16, 14), mBody);
        ear.position.set(0.34 * s, 1.53, -0.02);
        ear.scale.set(1, 1, 0.72);
        ear.castShadow = true;
        body.add(ear);
        var innerEar = new THREE.Mesh(sphGeo(0.09, 12), new THREE.MeshStandardMaterial({ color: 0xf0d0bb, roughness: 0.9 }));
        innerEar.position.set(0.34 * s, 1.54, 0.07);
        innerEar.scale.set(1, 1, 0.45);
        body.add(innerEar);
      });
    } else if (def.ears === 'cat') {
      [-1, 1].forEach(function (s) {
        var ear = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.3, 4), mBody);
        ear.position.set(0.27 * s, 1.56, 0.01);
        ear.rotation.z = -0.3 * s;
        ear.rotation.y = Math.PI / 4;
        ear.castShadow = true;
        body.add(ear);
        var innerEar2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), new THREE.MeshStandardMaterial({ color: 0xffbfd4, roughness: 0.85 }));
        innerEar2.position.set(0.27 * s, 1.55, 0.09);
        innerEar2.rotation.z = -0.3 * s;
        innerEar2.rotation.y = Math.PI / 4;
        body.add(innerEar2);
      });
    }

    /* 얼굴 */
    var eyeY = def.kind === 'clover' ? 0.96 : 1.0;
    var eyeZ = 0.41;
    var face = def.face || 'round';

    if (face === 'squint') {
      [-1, 1].forEach(function (s) {
        var g = new THREE.Group();
        g.position.set(0.175 * s, eyeY, eyeZ + 0.02);
        [-1, 1].forEach(function (v) {
          var bar = new THREE.Mesh(rboxGeo(0.105, 0.024, 0.024, 0.01), mEye);
          bar.position.set(-0.022 * s, 0.034 * v, 0);
          bar.rotation.z = 0.72 * v * (-s);
          g.add(bar);
        });
        body.add(g);
      });
    } else if (face === 'happy') {
      [-1, 1].forEach(function (s) {
        var eye = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 6, 12, Math.PI), mEye);
        eye.position.set(0.175 * s, eyeY - 0.015, eyeZ + 0.02);
        body.add(eye);
      });
    } else {
      [-1, 1].forEach(function (s) {
        var r = def.bigEyes ? 0.105 : 0.082;
        var eye = new THREE.Mesh(sphGeo(r, 16), mEye);
        eye.position.set(0.17 * s, eyeY, eyeZ);
        eye.scale.set(1, 1.14, 0.6);
        body.add(eye);
        var glint = new THREE.Mesh(sphGeo(def.bigEyes ? 0.036 : 0.028, 10), mWhite);
        glint.position.set(0.17 * s + 0.03, eyeY + 0.038, eyeZ + 0.05);
        body.add(glint);
      });
    }

    if (def.blush !== false) {
      [-1, 1].forEach(function (s) {
        var blush = new THREE.Mesh(new THREE.CircleGeometry(def.ears === 'cat' ? 0.095 : 0.08, 14), mPink);
        blush.position.set(0.29 * s, eyeY - 0.15, eyeZ - 0.09);
        blush.rotation.y = 0.55 * s;
        body.add(blush);
      });
    }

    if (def.ears === 'bear') {
      var snout = new THREE.Mesh(sphGeo(0.165, 14), mBody2);
      snout.position.set(0, 0.9, 0.4);
      snout.scale.set(1.32, 0.92, 0.62);
      body.add(snout);
      var nose = new THREE.Mesh(sphGeo(0.058, 10), mEye);
      nose.position.set(0, 0.962, 0.505);
      nose.scale.set(1.25, 0.9, 0.9);
      body.add(nose);
    }

    var mouth;
    if (face === 'squint') {
      mouth = new THREE.Mesh(sphGeo(0.052, 10), mEye);
      mouth.position.set(0, eyeY - 0.145, eyeZ + 0.015);
      mouth.scale.set(1, 0.85, 0.5);
    } else if (face === 'happy') {
      mouth = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.013, 6, 12, Math.PI), mEye);
      mouth.position.set(0, eyeY - 0.155, eyeZ + 0.01);
      mouth.rotation.z = Math.PI;
    } else {
      mouth = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI), mEye);
      mouth.position.set(0, eyeY - 0.115, eyeZ + 0.005);
      mouth.rotation.z = Math.PI;
    }
    body.add(mouth);

    /* 팔 */
    var arms = {};
    [-1, 1].forEach(function (s) {
      var pivot = new THREE.Group();
      pivot.position.set(0.44 * s, 0.86, 0.06);
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.2, 6, 12), mBody);
      arm.position.set(0, -0.16, 0);
      arm.castShadow = true;
      pivot.add(arm);
      var hand = new THREE.Mesh(sphGeo(0.115, 12), mBody2);
      hand.position.set(0, -0.31, 0);
      hand.castShadow = true;
      pivot.add(hand);
      pivot.rotation.z = 0.2 * s;
      pivot.rotation.x = -0.9;
      body.add(pivot);
      arms[s > 0 ? 'R' : 'L'] = pivot;
    });

    /* 다리 */
    var legs = {};
    [-1, 1].forEach(function (s) {
      var pivot = new THREE.Group();
      pivot.position.set(0.18 * s, 0.36, 0);
      var leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.12, 6, 12), mDark);
      leg.position.set(0, -0.16, 0);
      leg.castShadow = true;
      pivot.add(leg);
      body.add(pivot);
      legs[s > 0 ? 'R' : 'L'] = pivot;
    });

    /* AI 직원 장식 */
    if (def.hat === 'spark') {
      var starMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd76a, emissiveIntensity: 1.3, roughness: 0.3 });
      var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
      star.position.set(0.34, 1.52, 0.05);
      body.add(star);
      var star2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), starMat);
      star2.position.set(0.47, 1.35, 0.03);
      body.add(star2);
    } else if (def.hat === 'glasses') {
      var gl = new THREE.MeshStandardMaterial({ color: 0x2c2634, roughness: 0.3, metalness: 0.4 });
      [-1, 1].forEach(function (s) {
        var lens = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 6, 18), gl);
        lens.position.set(0.17 * s, eyeY, eyeZ + 0.05);
        body.add(lens);
      });
      var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.02), gl);
      bridge.position.set(0, eyeY + 0.01, eyeZ + 0.05);
      body.add(bridge);
    } else if (def.hat === 'headphones') {
      var hpMat = new THREE.MeshStandardMaterial({ color: 0x33304a, roughness: 0.5, metalness: 0.25 });
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20, Math.PI), hpMat);
      band.position.set(0, 1.41, 0);
      band.rotation.y = Math.PI / 2;
      body.add(band);
      [-1, 1].forEach(function (s) {
        var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 14), hpMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(0.39 * s, 1.17, 0);
        body.add(cup);
      });
    }

    /* 고양이 수염 */
    if (def.ears === 'cat') {
      [-1, 1].forEach(function (s) {
        [-0.05, 0.04].forEach(function (dy) {
          var whisk = new THREE.Mesh(rboxGeo(0.22, 0.011, 0.011, 0.004), mInk);
          whisk.position.set(0.37 * s, eyeY - 0.14 + dy, 0.31);
          whisk.rotation.z = 0.1 * s;
          body.add(whisk);
        });
      });
    }

    /* 소품 */
    var propG = new THREE.Group();
    if (def.prop === 'laptop') {
      var lp = buildLaptopProp();
      lp.position.set(0, 0.56, 0.5);
      propG.add(lp);
    } else if (def.prop === 'tablet') {
      var tab = rbox(0.36, 0.28, 0.035, 0.02, mDark, 0, 0.62, 0.52, propG);
      tab.rotation.set(-0.32, 0.16, 0);
      var tabFace = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshStandardMaterial({ color: 0xd6f0ff, emissive: 0x6fb8ff, emissiveIntensity: 0.75, roughness: 0.4 }));
      tabFace.position.set(0, 0.625, 0.545);
      tabFace.rotation.set(-0.32, 0.16, 0);
      propG.add(tabFace);
    } else if (def.prop === 'key') {
      var key = new THREE.Group();
      var kr = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.042, 8, 22), R.m.gold);
      kr.position.set(0, 0.98, 0);
      key.add(kr);
      var shaft = new THREE.Mesh(rboxGeo(0.06, 0.42, 0.06, 0.02), R.m.gold);
      shaft.position.set(0, 0.7, 0);
      key.add(shaft);
      var t1 = new THREE.Mesh(rboxGeo(0.14, 0.06, 0.05, 0.02), R.m.gold);
      t1.position.set(0.07, 0.52, 0);
      key.add(t1);
      var t2 = new THREE.Mesh(rboxGeo(0.1, 0.05, 0.05, 0.02), R.m.gold);
      t2.position.set(0.05, 0.61, 0);
      key.add(t2);
      key.position.set(0, 0, 0.54);
      key.rotation.z = 0.12;
      propG.add(key);
      /* 목걸이 고리 */
      var loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 18), R.m.gold);
      loop.position.set(0, 1.62, -0.06);
      loop.rotation.x = Math.PI / 2.4;
      body.add(loop);
    } else if (def.prop === 'palette') {
      var pal = new THREE.Group();
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.035, 18), new THREE.MeshStandardMaterial({ color: 0xf8ecdb, roughness: 0.8 }));
      disc.rotation.x = 0.2;
      pal.add(disc);
      ['#ff8f6b', '#ffd166', '#7ad0a6', '#7fb4f2', '#c79bf0'].forEach(function (c, i) {
        var dot = new THREE.Mesh(sphGeo(0.045, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
        dot.position.set(Math.sin(i * 1.3) * 0.13, 0.035, Math.cos(i * 1.3) * 0.13);
        pal.add(dot);
      });
      var brush = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), mInk);
      brush.position.set(0.16, 0.1, 0.1);
      brush.rotation.z = 0.6;
      pal.add(brush);
      pal.position.set(0.12, 0.6, 0.5);
      pal.rotation.set(-0.2, 0.2, 0);
      propG.add(pal);
    } else if (def.prop === 'lens') {
      var lens = new THREE.Group();
      lens.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: 0x3a3550, roughness: 0.4, metalness: 0.4 })));
      var lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.15, 18), new THREE.MeshPhysicalMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.5, roughness: 0.05 }));
      lens.add(lensGlass);
      var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x3a3550, roughness: 0.4, metalness: 0.4 }));
      handle.position.set(-0.2, -0.24, 0);
      handle.rotation.z = 0.7;
      lens.add(handle);
      lens.position.set(0.14, 0.72, 0.48);
      lens.rotation.z = -0.2;
      propG.add(lens);
    } else if (def.prop === 'mug') {
      var mug = buildCup(0.12);
      mug.position.set(0.1, 0.56, 0.5);
      propG.add(mug);
    } else if (def.prop === 'phone') {
      var ph = rbox(0.2, 0.36, 0.035, 0.03, mDark, 0.12, 0.64, 0.48, propG);
      ph.rotation.set(-0.25, 0.25, 0);
      var phF = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.3), new THREE.MeshStandardMaterial({ color: 0xd8f2ff, emissive: 0x6fb8ff, emissiveIntensity: 0.65 }));
      phF.position.set(0.12, 0.645, 0.5);
      phF.rotation.set(-0.25, 0.25, 0);
      propG.add(phF);
    }
    body.add(propG);

    var head = new THREE.Object3D();
    head.position.set(0, 1.95, 0);
    body.add(head);

    return { root: root, body: body, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, head: head, prop: propG };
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
   * 10. 시뮬레이션
   * ================================================================== */
  var SPOTS = [
    { x: 11.2, z: 2.2, kind: 'lounge' },
    { x: 12.9, z: 1.0, kind: 'lounge' },
    { x: 11.4, z: 4.8, kind: 'lounge' },
    { x: 12.9, z: 6.4, kind: 'lounge' },
    { x: 13.2, z: 2.6, kind: 'bar' },
    { x: 13.2, z: 5.6, kind: 'bar' },
    { x: 6.2, z: -3.6, kind: 'studio' },
    { x: 7.6, z: -3.0, kind: 'studio' },
    { x: -12.0, z: 2.2, kind: 'nook' },
    { x: -13.2, z: 4.6, kind: 'nook' },
    { x: -6.0, z: -1.6, kind: 'command' },
    { x: 3.0, z: -1.6, kind: 'command' },
    { x: 0.2, z: 3.8, kind: 'lounge' },
    { x: 2.2, z: 6.2, kind: 'lounge' },
    { x: -6.6, z: 1.4, kind: 'command' },
    { x: -8.6, z: -1.6, kind: 'meeting' }
  ];
  var MEET_SPOTS = [
    { x: -13.4, z: -6.4 }, { x: -11.6, z: -6.7 }, { x: -9.8, z: -6.7 }, { x: -8.2, z: -6.3 },
    { x: -13.4, z: -3.6 }, { x: -11.6, z: -3.4 }, { x: -9.8, z: -3.4 }
  ];

  function planPath(a, dest) {
    var pts = [];
    if (dest.kind === 'meeting') {
      pts.push({ x: 3.9, z: -1.5 }, { x: -6.8, z: -1.5 }, { x: -6.8, z: -3.6 }, { x: -8.3, z: -3.6 });
    } else if (dest.kind === 'nook') {
      pts.push({ x: 3.9, z: -1.5 }, { x: -6.9, z: -1.5 }, { x: -6.9, z: 0.9 });
    } else if (dest.kind !== 'command') {
      pts.push({ x: 3.9, z: -1.5 });
    }
    if (a.z < -1.3) pts.unshift({ x: 3.9, z: a.z });
    pts.push({ x: dest.x, z: dest.z });
    a.path = pts;
  }

  function pathHome(a) {
    var pts = [];
    if (a.z < -2.0 || a.x < -7.4) {
      pts.push({ x: -8.3, z: -3.6 }, { x: -6.8, z: -3.6 }, { x: -6.8, z: -1.5 });
    }
    pts.push({ x: 3.9, z: -1.5 }, { x: 3.9, z: a.home.z }, { x: a.home.x, z: a.home.z });
    return pts;
  }

  function scheduleIdle(a) {
    a.nextThink = performance.now() / 1000 + rnd(4, 12);
    if (a.gathering) return;
    var roll = Math.random();
    if (roll < 0.3) { a.path = pathHome(a); return; }
    if (roll < 0.84) {
      var spot = SPOTS[Math.floor(Math.random() * SPOTS.length)];
      if (Math.abs(spot.x - a.home.x) + Math.abs(spot.z - a.home.z) < 1.4) return;
      planPath(a, spot);
      return;
    }
    a.nextThink = performance.now() / 1000 + rnd(3, 8);
  }

  function updateAgents(dt, now) {
    R.agents.forEach(function (a) {
      var moving = false;
      if (a.path.length) {
        var wp = a.path[0];
        var dx = wp.x - a.x, dz = wp.z - a.z;
        var d = Math.hypot(dx, dz);
        if (d < 0.12) {
          a.x = wp.x; a.z = wp.z;
          a.path.shift();
        } else {
          var step = Math.min(d, a.speed * dt);
          a.x += dx / d * step;
          a.z += dz / d * step;
          a.targetYaw = Math.atan2(dx, dz);
          moving = true;
        }
      } else if (now > a.nextThink) {
        scheduleIdle(a);
      }

      var diff = ((a.targetYaw - a.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      a.yaw += diff * Math.min(1, dt * 8);

      var bob = Math.sin(now * 2.1 + a.phase) * 0.012;
      var hop = moving ? Math.abs(Math.sin(now * 8.6 + a.phase)) * 0.07 : 0;
      a.root.position.set(a.x, hop + bob, a.z);
      a.root.rotation.y = a.yaw;
      if (a.shadow) {
        var s = 1 - hop * 1.6;
        a.shadow.scale.setScalar(Math.max(0.7, s));
        a.shadow.material.opacity = 0.5 - hop;
      }

      if (moving) {
        var sw = Math.sin(now * 9.6 + a.phase) * 0.5;
        a.legL.rotation.x = sw;
        a.legR.rotation.x = -sw;
        a.armL.rotation.x = -0.9 - sw * 0.32;
        a.armR.rotation.x = -0.9 + sw * 0.32;
      } else {
        a.legL.rotation.x = lerp(a.legL.rotation.x, 0, dt * 7);
        a.legR.rotation.x = lerp(a.legR.rotation.x, 0, dt * 7);
        a.armL.rotation.x = lerp(a.armL.rotation.x, -0.9, dt * 7);
        a.armR.rotation.x = lerp(a.armR.rotation.x, -0.9, dt * 7);
      }

      if (a.speaking > now) {
        a.armR.rotation.z = 0.35 + Math.sin(now * 13) * 0.42;
        a.armR.rotation.x = -1.4 + Math.sin(now * 9) * 0.18;
        a.body.rotation.z = Math.sin(now * 7) * 0.04;
        a.body.position.y = Math.abs(Math.sin(now * 5)) * 0.03;
      } else {
        a.armR.rotation.z = lerp(a.armR.rotation.z, 0.2, dt * 5);
        a.body.rotation.z = lerp(a.body.rotation.z, 0, dt * 5);
        a.body.position.y = lerp(a.body.position.y, 0, dt * 6);
      }

      var br = 1 + Math.sin(now * 1.9 + a.phase) * (R.reducedMotion ? 0 : 0.02);
      a.body.scale.y = br;

      if (a.gathering && !a.path.length) {
        a.targetYaw = Math.atan2(-13.6 - a.x, -6.2 - a.z);
      }
    });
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
    a.bubbleSpan.textContent = t;
    a.bubbleEl.classList.toggle('is-real', kind === 'real');
    a.bubbleEl.classList.add('is-on');
    a.bubbleUntil = performance.now() + (seconds || 5) * 1000;
    a.speaking = performance.now() + Math.min(seconds || 5, 4.5) * 1000;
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
    var now = performance.now();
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
    var now = performance.now();
    R.agents.forEach(function (a) {
      var latest = latestFor(a.def.id);
      if (!latest) return;
      var ts = latest.ts || 0;
      if (ts > a.lastMsgTs) {
        a.lastMsgTs = ts;
        var busy = R.agents.filter(function (x) { return x !== a && x.bubbleUntil > now; });
        if (busy.length >= 3) busy[0].bubbleUntil = 0;
        say(a, latest.text, 8, 'real');
      }
    });
  }

  function chatterTick(dt) {
    if (!R.chatter || R.reducedMotion) return;
    R.chatterTimer -= dt;
    if (R.chatterTimer > 0) return;
    R.chatterTimer = rnd(2.6, 5.4);
    var now = performance.now();
    var candidates = R.agents.filter(function (a) { return a.bubbleUntil < now && !a.path.length; });
    if (!candidates.length) return;
    var a = candidates[Math.floor(Math.random() * candidates.length)];
    say(a, a.def.lines[Math.floor(Math.random() * a.def.lines.length)], rnd(3.8, 5.4), 'idle');
  }

  function gather(seconds) {
    R.gatherUntil = performance.now() / 1000 + (seconds || 15);
    R.agents.forEach(function (a, i) {
      var spot = MEET_SPOTS[i % MEET_SPOTS.length];
      a.gathering = true;
      a.path = planPath(a, { x: spot.x, z: spot.z, kind: 'meeting' }), a.path;
      a.speed = 2.0;
    });
    flyTo('meeting');
    status('전원 대회의실로 모였어요');
    clearTimeout(gather._t);
    gather._t = setTimeout(function () {
      R.agents.forEach(function (a) {
        a.gathering = false;
        a.speed = rnd(1.3, 1.8);
        a.path = pathHome(a);
      });
    }, (seconds || 15) * 1000);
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

    if (R.active && !document.hidden) {
      var now = performance.now() / 1000;
      updateAgents(dt, now);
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
          x: +a.x.toFixed(2), z: +a.z.toFixed(2),
          bubble: a.bubbleEl && a.bubbleEl.classList.contains('is-on') ? a.bubbleEl.textContent : '',
          speaking: a.speaking > performance.now()
        };
      });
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
