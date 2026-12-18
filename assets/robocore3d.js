/* ROBOCORE 3D — procedural Three.js models (studio / photoreal look) */
(function () {
  if (!window.THREE) return;

  /* ---------- materials ---------- */
  function m(color, opts) {
    opts = opts || {};
    var p = {
      color: color,
      metalness: opts.metal !== undefined ? opts.metal : 0.12,
      roughness: opts.rough !== undefined ? opts.rough : 0.48,
      envMapIntensity: opts.env !== undefined ? opts.env : 1.15
    };
    if (opts.emissive) {
      p.emissive = opts.emissive;
      p.emissiveIntensity = opts.ei || 1;
    }
    if (opts.clearcoat && THREE.MeshPhysicalMaterial) {
      p.clearcoat = opts.clearcoat;
      p.clearcoatRoughness = opts.ccRough !== undefined ? opts.ccRough : 0.12;
      return new THREE.MeshPhysicalMaterial(p);
    }
    return new THREE.MeshStandardMaterial(p);
  }

  function box(w, h, d, mat) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }
  function cyl(rt, rb, h, seg, mat) { return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 32), mat); }
  function sph(r, seg, mat) { return new THREE.Mesh(new THREE.SphereGeometry(r, seg || 24, seg || 16), mat); }
  function add(g, mesh, x, y, z, rx, ry, rz) {
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rx) mesh.rotation.x = rx;
    if (ry) mesh.rotation.y = ry;
    if (rz) mesh.rotation.z = rz;
    g.add(mesh);
    return mesh;
  }

  var PCB_DARK = 0x0d1420, PCB_TEAL = 0x00697a, PCB_GREEN = 0x14563a,
      PCB_BLUE = 0x0f3a7a, SILVER = 0xb8bec6, GOLD = 0xd4a017,
      BLACK = 0x101216, WHITE = 0xe6eaef, CHIP = 0x1a1d22;

  /* ---------- models ---------- */
  function esp32() {
    var g = new THREE.Group();
    // PCB with slight edge bevel feel (main + thinner under-layer)
    add(g, box(2.4, 0.07, 1.3, m(PCB_DARK, { rough: 0.42, clearcoat: 0.55, ccRough: 0.35 })), 0, 0, 0);
    add(g, box(2.36, 0.02, 1.26, m(0x0a0f18, { rough: 0.6 })), 0, -0.04, 0);

    // RF shield can (brushed metal)
    add(g, box(0.95, 0.18, 0.72, m(SILVER, { metal: 0.95, rough: 0.28, env: 1.4 })), -0.55, 0.13, 0);
    add(g, box(0.88, 0.02, 0.66, m(0xd5dae0, { metal: 0.9, rough: 0.22 })), -0.55, 0.23, 0);
    // shield vent slots
    for (var s = 0; s < 3; s++)
      add(g, box(0.5, 0.01, 0.04, m(0x8a9098, { metal: 0.8, rough: 0.4 })), -0.55, 0.24, -0.15 + s * 0.15);

    // USB-C receptacle
    add(g, box(0.4, 0.13, 0.26, m(SILVER, { metal: 0.95, rough: 0.25, env: 1.5 })), 1.15, 0.09, 0);
    add(g, box(0.32, 0.05, 0.18, m(0x2a2e34, { rough: 0.55 })), 1.28, 0.08, 0);
    add(g, box(0.28, 0.02, 0.12, m(0xc9a227, { metal: 0.9, rough: 0.3 })), 1.28, 0.06, 0);

    // MCU + supporting chips
    add(g, box(0.5, 0.04, 0.7, m(0x151a24, { rough: 0.55 })), 0.45, 0.05, 0);
    add(g, box(0.34, 0.07, 0.34, m(CHIP, { rough: 0.4, clearcoat: 0.3 })), 0.35, 0.09, 0.28);
    add(g, box(0.22, 0.06, 0.22, m(CHIP, { rough: 0.4 })), 0.35, 0.08, -0.3);
    add(g, box(0.16, 0.05, 0.1, m(0x2c3340, { metal: 0.4, rough: 0.35 })), 0.7, 0.07, 0.25);
    add(g, box(0.12, 0.04, 0.08, m(0x2c3340, { metal: 0.4, rough: 0.35 })), 0.7, 0.06, -0.2);

    // SMD passives (caps / resistors)
    var smdMat = m(0xc4b89a, { rough: 0.55 });
    var capMat = m(0x3d3428, { rough: 0.4 });
    for (var c = 0; c < 8; c++) {
      var sx = -0.1 + (c % 4) * 0.22;
      var sz = c < 4 ? 0.48 : -0.48;
      add(g, box(0.1, 0.035, 0.05, c % 2 ? smdMat : capMat), sx, 0.05, sz);
    }
    for (var r = 0; r < 6; r++)
      add(g, box(0.07, 0.03, 0.04, m(0x2a2a2a, { rough: 0.5 })), 0.05 + r * 0.14, 0.045, 0.12);

    // 32.768 kHz crystal
    add(g, box(0.2, 0.05, 0.12, m(SILVER, { metal: 0.9, rough: 0.3 })), -0.05, 0.06, -0.35);

    // pin headers: black plastic + gold pins
    var pinGold = m(GOLD, { metal: 0.95, rough: 0.22, env: 1.6 });
    var hdrBlack = m(0x0c0d10, { rough: 0.62, clearcoat: 0.2 });
    for (var i = 0; i < 9; i++) {
      var hx = -1.0 + i * 0.25;
      add(g, box(0.16, 0.16, 0.11, hdrBlack), hx, 0.11, 0.57);
      add(g, box(0.16, 0.16, 0.11, hdrBlack), hx, 0.11, -0.57);
      add(g, cyl(0.02, 0.02, 0.18, 8, pinGold), hx, 0.26, 0.57);
      add(g, cyl(0.02, 0.02, 0.18, 8, pinGold), hx, 0.26, -0.57);
    }

    // antenna keep-out gold pad + PCB antenna trace look
    add(g, box(0.34, 0.02, 0.1, m(GOLD, { metal: 0.85, rough: 0.3 })), -0.55, 0.045, 0);
    add(g, box(0.5, 0.015, 0.06, m(0xb8912a, { metal: 0.7, rough: 0.4 })), -0.9, 0.04, 0.2);
    add(g, box(0.5, 0.015, 0.06, m(0xb8912a, { metal: 0.7, rough: 0.4 })), -0.9, 0.04, -0.2);

    // mounting holes
    var holeMat = m(0x05070a, { rough: 0.9 });
    add(g, cyl(0.06, 0.06, 0.1, 16, holeMat), 1.0, 0, 0.5);
    add(g, cyl(0.06, 0.06, 0.1, 16, holeMat), 1.0, 0, -0.5);
    add(g, cyl(0.06, 0.06, 0.1, 16, holeMat), -1.0, 0, 0.5);
    add(g, cyl(0.06, 0.06, 0.1, 16, holeMat), -1.0, 0, -0.5);

    // silkscreen marks
    add(g, box(0.35, 0.008, 0.03, m(0xd0d6de, { rough: 0.7 })), 0.1, 0.04, 0.55);
    add(g, box(0.2, 0.008, 0.03, m(0xd0d6de, { rough: 0.7 })), 0.85, 0.04, -0.4);
    return g;
  }

  function arduino() {
    var g = new THREE.Group();
    add(g, box(2.7, 0.08, 2.0, m(PCB_TEAL, { rough: 0.4, clearcoat: 0.5, ccRough: 0.4 })), 0, 0, 0);
    add(g, box(0.55, 0.28, 0.5, m(SILVER, { metal: 0.95, rough: 0.25, env: 1.4 })), -1.0, 0.17, -0.6);
    add(g, box(0.42, 0.18, 0.36, m(0x1c1e22, { rough: 0.5 })), -1.1, 0.2, 0.55);
    add(g, box(0.7, 0.09, 0.7, m(0x16181c, { rough: 0.45, clearcoat: 0.25 })), 0.15, 0.09, -0.1);
    // QFN leads
    for (var q = 0; q < 12; q++)
      add(g, box(0.04, 0.02, 0.08, m(SILVER, { metal: 0.9, rough: 0.3 })), -0.1 + (q % 4) * 0.18, 0.05, -0.45 + Math.floor(q / 4) * 0.35);
    add(g, box(0.3, 0.12, 0.18, m(SILVER, { metal: 0.9, rough: 0.28 })), 0.9, 0.11, 0.55);
    for (var i = 0; i < 10; i++)
      add(g, box(0.14, 0.18, 0.11, m(0x0c0d10, { rough: 0.62 })), -0.7 + i * 0.24, 0.12, 0.85);
    for (var j = 0; j < 6; j++)
      add(g, box(0.14, 0.18, 0.11, m(0x0c0d10, { rough: 0.62 })), 0.55, 0.12, -0.85 + j * 0.26);
    add(g, cyl(0.16, 0.16, 0.32, 24, m(0x1e5fa8, { rough: 0.35, clearcoat: 0.7 })), -0.4, 0.2, 0.35);
    add(g, box(0.24, 0.06, 0.1, m(0x9aa0a8, { metal: 0.85, rough: 0.3 })), 0.5, 0.07, 0.2);
    // reset button
    add(g, cyl(0.1, 0.1, 0.08, 16, m(0x22262c, { rough: 0.5, clearcoat: 0.4 })), 1.0, 0.07, -0.7);
    return g;
  }

  function servo() {
    var g = new THREE.Group();
    var bodyMat = m(0x0e1014, { rough: 0.42, clearcoat: 0.65, ccRough: 0.2, env: 1.0 });
    var flangeMat = m(0x171a20, { rough: 0.48, clearcoat: 0.5 });

    add(g, box(1.2, 2.1, 0.62, bodyMat), 0, 0.2, 0);
    // side seam / rib detail
    add(g, box(1.22, 0.04, 0.64, m(0x050608, { rough: 0.7 })), 0, 0.9, 0);
    add(g, box(1.22, 0.04, 0.64, m(0x050608, { rough: 0.7 })), 0, -0.5, 0);
    add(g, box(1.4, 0.14, 0.72, flangeMat), 0, 1.3, 0);
    add(g, box(1.4, 0.14, 0.72, flangeMat), 0, -0.8, 0);
    // mounting tabs holes
    add(g, cyl(0.05, 0.05, 0.2, 12, m(0x050608, { rough: 0.9 })), -0.6, 1.3, 0, Math.PI / 2);
    add(g, cyl(0.05, 0.05, 0.2, 12, m(0x050608, { rough: 0.9 })), 0.6, 1.3, 0, Math.PI / 2);

    // output shaft + bearing boss
    add(g, cyl(0.22, 0.24, 0.12, 32, m(0x2a2e36, { rough: 0.4, clearcoat: 0.4 })), 0.3, 1.42, 0);
    add(g, cyl(0.1, 0.1, 0.34, 24, m(SILVER, { metal: 0.95, rough: 0.18, env: 1.6 })), 0.3, 1.55, 0);
    // horn
    var hornMat = m(0xf0f2f5, { rough: 0.38, clearcoat: 0.55, ccRough: 0.15 });
    add(g, box(1.5, 0.045, 0.16, hornMat), 0.3, 1.68, 0);
    add(g, box(0.16, 0.045, 1.0, hornMat), 0.3, 1.68, 0);
    add(g, cyl(0.06, 0.06, 0.06, 16, m(SILVER, { metal: 0.95, rough: 0.2 })), 0.3, 1.72, 0);
    // horn screw holes
    add(g, cyl(0.025, 0.025, 0.06, 10, m(0x1a1c20)), 0.9, 1.7, 0);
    add(g, cyl(0.025, 0.025, 0.06, 10, m(0x1a1c20)), -0.3, 1.7, 0);
    add(g, cyl(0.025, 0.025, 0.06, 10, m(0x1a1c20)), 0.3, 1.7, 0.45);

    // label
    add(g, box(0.5, 0.38, 0.02, m(0x3a4150, { rough: 0.55 })), 0, 0.4, 0.32);
    add(g, box(0.4, 0.06, 0.01, m(0x00d4ff, { emissive: 0x006677, ei: 0.5, rough: 0.5 })), 0, 0.5, 0.335);

    // 3-wire lead
    var wireCols = [0xd32f2f, 0x1a1a1a, 0xf57c00];
    for (var i = 0; i < 3; i++)
      add(g, cyl(0.035, 0.035, 1.2, 10, m(wireCols[i], { rough: 0.55, clearcoat: 0.3 })),
          -0.18 + i * 0.16, -1.15, -0.2, Math.PI / 2.4, 0, 0);
    return g;
  }

  function piezo() {
    var g = new THREE.Group();
    for (var i = 0; i < 3; i++) {
      var d = new THREE.Group();
      add(d, cyl(1.25, 1.25, 0.045, 48, m(GOLD, { metal: 0.9, rough: 0.28, env: 1.5 })), 0, 0, 0);
      add(d, cyl(1.18, 1.18, 0.01, 48, m(0xe8dcc0, { metal: 0.7, rough: 0.35 })), 0, 0.03, 0);
      add(d, cyl(0.62, 0.62, 0.03, 32, m(0xf2f4f7, { rough: 0.35, clearcoat: 0.4 })), 0, 0.04, 0);
      d.position.set(i * 0.12 - 0.12, i * 0.12, i * 0.1 - 0.1);
      d.rotation.z = (i - 1) * 0.06;
      g.add(d);
    }
    add(g, cyl(0.035, 0.035, 1.5, 10, m(0xc62828, { rough: 0.5, clearcoat: 0.35 })), 1.0, 0.1, 0.3, Math.PI / 2.2, 0, 0.5);
    add(g, cyl(0.035, 0.035, 1.5, 10, m(0x212121, { rough: 0.5, clearcoat: 0.35 })), 1.0, 0.1, -0.3, Math.PI / 2.2, 0, 0.5);
    return g;
  }

  function lcd() {
    var g = new THREE.Group();
    add(g, box(3.4, 0.08, 2.0, m(PCB_GREEN, { rough: 0.4, clearcoat: 0.5 })), 0, 0, 0);
    add(g, box(2.9, 0.12, 1.35, m(0x0a120e, { rough: 0.45, clearcoat: 0.5 })), -0.1, 0.1, -0.15);
    add(g, box(2.6, 0.025, 1.1, m(0x9fd8b0, { rough: 0.18, emissive: 0x1a4a30, ei: 0.75, clearcoat: 0.9, ccRough: 0.05, env: 1.3 })), -0.1, 0.17, -0.15);
    // glass reflection strip
    add(g, box(2.5, 0.005, 0.15, m(0xffffff, { rough: 0.1, emissive: 0x334455, ei: 0.3 })), -0.15, 0.185, -0.5);
    add(g, box(3.0, 0.14, 0.13, m(0x0c0d10, { rough: 0.6 })), 0, 0.11, 0.88);
    var pinGold = m(GOLD, { metal: 0.95, rough: 0.22, env: 1.5 });
    for (var i = 0; i < 16; i++)
      add(g, cyl(0.025, 0.05, 0.14, 8, pinGold), -1.4 + i * 0.18, 0.2, 0.88);
    add(g, box(0.5, 0.14, 0.4, m(0x243044, { rough: 0.5 })), 1.3, 0.11, -0.65);
    add(g, cyl(0.14, 0.14, 0.16, 20, m(0x1565c0, { rough: 0.4, clearcoat: 0.5 })), 1.3, 0.2, -0.65);
    add(g, cyl(0.03, 0.03, 0.1, 8, m(SILVER, { metal: 0.9, rough: 0.25 })), 1.3, 0.3, -0.65);
    return g;
  }

  function irsensor() {
    var g = new THREE.Group();
    add(g, box(2.6, 0.08, 1.2, m(PCB_BLUE, { rough: 0.4, clearcoat: 0.5 })), 0, 0, 0);
    for (var i = 0; i < 3; i++) {
      var x = -0.85 + i * 0.85;
      add(g, cyl(0.14, 0.14, 0.2, 24, m(0x1a1a1e, { rough: 0.35, clearcoat: 0.7 })), x, 0.14, -0.25);
      add(g, cyl(0.1, 0.1, 0.04, 20, m(0x4a1010, { rough: 0.2, clearcoat: 0.8, emissive: 0x1a0505, ei: 0.4 })), x, 0.25, -0.25);
      add(g, cyl(0.14, 0.14, 0.2, 24, m(0x2a0e0e, { rough: 0.3, clearcoat: 0.65 })), x, 0.14, 0.25);
      add(g, cyl(0.09, 0.09, 0.04, 20, m(0x1a0808, { rough: 0.25, clearcoat: 0.7 })), x, 0.25, 0.25);
    }
    add(g, box(0.4, 0.09, 0.4, m(CHIP, { rough: 0.4 })), 0.9, 0.09, 0);
    add(g, cyl(0.16, 0.16, 0.18, 20, m(0x1565c0, { rough: 0.4, clearcoat: 0.5 })), -0.9, 0.13, 0);
    add(g, box(0.9, 0.14, 0.13, m(0x0c0d10, { rough: 0.6 })), 0.6, 0.11, 0.48);
    var pinGold = m(GOLD, { metal: 0.95, rough: 0.22 });
    for (var j = 0; j < 3; j++)
      add(g, cyl(0.025, 0.05, 0.14, 8, pinGold), 0.35 + j * 0.24, 0.2, 0.48);
    return g;
  }

  function assembly() {
    var g = new THREE.Group();
    var board = esp32();
    board.position.set(-1.15, -0.55, 0.75);
    board.rotation.y = 0.55;
    g.add(board);
    var sv = servo();
    sv.scale.setScalar(0.8);
    sv.position.set(1.0, -0.3, -0.45);
    sv.rotation.y = -0.5;
    g.add(sv);
    return g;
  }

  var BUILDERS = { esp32: esp32, arduino: arduino, servo: servo, piezo: piezo, lcd: lcd, irsensor: irsensor, assembly: assembly };

  function buildModel(key) {
    var g = (BUILDERS[key] || esp32)();
    var bbox = new THREE.Box3().setFromObject(g);
    var size = bbox.getSize(new THREE.Vector3());
    var center = bbox.getCenter(new THREE.Vector3());
    g.position.sub(center);
    var span = Math.max(size.x, size.y, size.z) || 1;
    var wrap = new THREE.Group();
    wrap.add(g);
    wrap.scale.setScalar(2.6 / span);
    return wrap;
  }

  /* ---------- studio environment (canvas equirect → PMREM) ---------- */
  var envTex = null;
  function getEnvTexture() {
    if (envTex) return envTex;
    var c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    var ctx = c.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#dce8f8');
    grad.addColorStop(0.38, '#8fa4bc');
    grad.addColorStop(0.5, '#f4f7fb');
    grad.addColorStop(0.52, '#3a4252');
    grad.addColorStop(1.0, '#0b0e14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    function softbox(x, y, rx, ry, a) {
      var rg = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
      rg.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      rg.addColorStop(0.45, 'rgba(255,255,255,' + (a * 0.35) + ')');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.translate(-x, -y);
      ctx.fillStyle = rg;
      ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
      ctx.restore();
    }
    softbox(110, 72, 100, 70, 0.98);
    softbox(360, 88, 80, 55, 0.72);
    softbox(250, 48, 70, 40, 0.5);
    softbox(470, 120, 50, 40, 0.35);
    // cool fill bounce
    var cool = ctx.createRadialGradient(40, 160, 5, 40, 160, 80);
    cool.addColorStop(0, 'rgba(120,180,255,0.35)');
    cool.addColorStop(1, 'rgba(120,180,255,0)');
    ctx.fillStyle = cool;
    ctx.fillRect(0, 80, 140, 160);
    envTex = new THREE.CanvasTexture(c);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.sRGBEncoding) envTex.encoding = THREE.sRGBEncoding;
    return envTex;
  }

  var pmremCache = null;
  function getEnvMap(renderer) {
    if (pmremCache && pmremCache.renderer === renderer) return pmremCache.texture;
    if (pmremCache) { try { pmremCache.pmrem.dispose(); } catch (e) {} }
    var pmrem = new THREE.PMREMGenerator(renderer);
    if (pmrem.compileEquirectangularShader) pmrem.compileEquirectangularShader();
    var src = getEnvTexture();
    var rt = pmrem.fromEquirectangular(src);
    pmremCache = { renderer: renderer, pmrem: pmrem, texture: rt.texture };
    return rt.texture;
  }

  function makeShadowPlane(y) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.5)');
    g.addColorStop(0.4, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    var mesh = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 48),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.85 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.renderOrder = -1;
    return mesh;
  }

  /* ---------- scene / renderer helpers ---------- */
  function makeScene(key, renderer) {
    var scene = new THREE.Scene();
    try { scene.environment = getEnvMap(renderer); } catch (e) {}

    scene.add(new THREE.AmbientLight(0xffffff, 0.32));

    var key1 = new THREE.DirectionalLight(0xffffff, 1.25);
    key1.position.set(4.5, 6, 3.5);
    scene.add(key1);

    var fill = new THREE.DirectionalLight(0xb7d4ff, 0.5);
    fill.position.set(-5, 3, -2);
    scene.add(fill);

    var rim = new THREE.DirectionalLight(0x9fe8ff, 0.4);
    rim.position.set(-1.5, 2.5, -5);
    scene.add(rim);

    var bounce = new THREE.DirectionalLight(0xffe8c8, 0.28);
    bounce.position.set(0.5, -3, 2.5);
    scene.add(bounce);

    var brand = new THREE.PointLight(0x00f0ff, 0.35, 20);
    brand.position.set(-2, 0.5, -2.5);
    scene.add(brand);

    var model = buildModel(key);
    scene.add(model);

    // soft contact shadow under model
    var bbox = new THREE.Box3().setFromObject(model);
    var minY = bbox.min.y - 0.02;
    scene.add(makeShadowPlane(minY));

    return { scene: scene, model: model };
  }

  function configureRenderer(r) {
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (THREE.sRGBEncoding) r.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping !== undefined) {
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.18;
    }
    if (r.shadowMap) {
      r.shadowMap.enabled = false; // fake contact shadow only — faster + alpha-safe
    }
    return r;
  }

  function fitCamera(cam, dist) {
    cam.position.set(dist * 0.72, dist * 0.5, dist);
    cam.lookAt(0, 0, 0);
  }

  function renderStill(key, w, h) {
    var r = configureRenderer(new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }));
    r.setSize(w, h);
    var sm = makeScene(key, r);
    var cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 100);
    fitCamera(cam, 5.6);
    sm.model.rotation.y = -0.55;
    sm.model.rotation.x = 0.1;
    r.render(sm.scene, cam);
    var url = r.domElement.toDataURL('image/png');
    r.dispose();
    if (r.forceContextLoss) r.forceContextLoss();
    return url;
  }

  /* ---------- interactive viewer ---------- */
  function mountViewer(img, key) {
    var parent = img.parentElement;
    var rect = img.getBoundingClientRect();
    var cs = parent ? getComputedStyle(parent) : null;
    var padX = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
    var padY = cs ? (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) : 0;
    var pw = parent ? parent.clientWidth - padX : 0;
    var ph = parent ? parent.clientHeight - padY : 0;
    var w = Math.round(rect.width > 100 ? rect.width : (pw || 480));
    var h = Math.round(rect.height > 100 ? rect.height : Math.max(ph || 0, 300));

    var canvas = document.createElement('canvas');
    canvas.className = img.className;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'grab';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', (img.alt || key) + ' (interactive 3D)');
    img.parentNode.insertBefore(canvas, img);
    img.style.display = 'none';

    var renderer = configureRenderer(new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }));
    renderer.setSize(w, h, false);

    var sm = makeScene(key, renderer);
    var cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 100);
    var orbitBtn = document.getElementById('viewer-orbit-btn');
    var orbitDefault = !!(orbitBtn && orbitBtn.getAttribute('aria-pressed') === 'true');
    var state = { yaw: 0, pitch: 0.12, zoom: 1, orbit: orbitDefault, wire: false, drag: false, px: 0, py: 0 };

    function frame() {
      if (state.orbit && !state.drag) state.yaw += 0.0055;
      sm.model.rotation.y = state.yaw;
      sm.model.rotation.x = state.pitch;
      fitCamera(cam, 5.6 / state.zoom);
      renderer.render(sm.scene, cam);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    canvas.addEventListener('pointerdown', function (e) {
      state.drag = true; state.px = e.clientX; state.py = e.clientY;
      canvas.style.cursor = 'grabbing';
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!state.drag) return;
      state.yaw += (e.clientX - state.px) * 0.011;
      state.pitch = Math.max(-0.9, Math.min(0.9, state.pitch + (e.clientY - state.py) * 0.008));
      state.px = e.clientX; state.py = e.clientY;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      canvas.addEventListener(ev, function () { state.drag = false; canvas.style.cursor = 'grab'; });
    });

    var ro = new ResizeObserver(function () {
      var nw = canvas.clientWidth, nh = canvas.clientHeight;
      if (nw && nh) { renderer.setSize(nw, nh, false); cam.aspect = nw / nh; cam.updateProjectionMatrix(); }
    });
    ro.observe(canvas);

    return {
      setYawDeg: function (d) { state.yaw = d * Math.PI / 180; },
      setZoom: function (on) { state.zoom = on ? 1.28 : 1; },
      toggleZoom: function () { state.zoom = state.zoom > 1 ? 1 : 1.28; return state.zoom > 1; },
      setOrbit: function (on) { state.orbit = !!on; },
      toggleOrbit: function () { state.orbit = !state.orbit; return state.orbit; },
      setWire: function (on) {
        state.wire = !!on;
        sm.model.traverse(function (o) { if (o.isMesh) o.material.wireframe = state.wire; });
      },
      toggleWire: function () { this.setWire(!state.wire); return state.wire; }
    };
  }

  /* ---------- alt text -> model key ---------- */
  function keyForAlt(alt) {
    alt = (alt || '').toLowerCase();
    if (!alt) return 'assembly';
    if (alt.indexOf('esp32-s3') >= 0 || alt.indexOf('assembly') >= 0) return 'assembly';
    if (alt.indexOf('esp32-wroom') >= 0) return 'esp32';
    if (alt.indexOf('arduino') >= 0) return 'arduino';
    if (alt.indexOf('servo') >= 0) return 'servo';
    if (alt.indexOf('piezo') >= 0) return 'piezo';
    if (alt.indexOf('lcd') >= 0) return 'lcd';
    if (alt.indexOf('infrared') >= 0) return 'irsensor';
    return null;
  }

  var INTERACTIVE_IDS = { 'viewer-3d-img': 1, 'mob-viewer-img': 1, 'hero-3d-img': 1 };

  function bindControls(viewer, ids) {
    ['viewer-yaw-slider', 'mob-yaw-slider', 'hero-angle-slider'].forEach(function (sid) {
      var s = document.getElementById(sid);
      if (s) s.addEventListener('input', function () { viewer.setYawDeg(Number(s.value)); });
    });
    ['viewer-zoom-btn', 'mob-zoom-btn'].forEach(function (bid) {
      var b = document.getElementById(bid);
      if (b) b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', String(viewer.toggleZoom()));
      });
    });
    ['viewer-wireframe-btn', 'mob-wireframe-btn'].forEach(function (bid) {
      var b = document.getElementById(bid);
      if (b) b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', String(viewer.toggleWire()));
      });
    });
    ['viewer-orbit-btn', 'rotate-360-btn', 'watch-3d-btn'].forEach(function (bid) {
      var b = document.getElementById(bid);
      if (b) b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', String(viewer.toggleOrbit()));
      });
    });
  }

  function init() {
    var stillQueue = [];
    var viewer = null;

    var imgs = Array.prototype.slice.call(document.querySelectorAll('img'));
    imgs.forEach(function (img) {
      if (img.dataset.r3d) return;
      img.dataset.r3d = '1';
      var key = keyForAlt(img.alt);
      if (!key) return;
      if (INTERACTIVE_IDS[img.id] || (img.alt && /esp32-s3|assembly/i.test(img.alt))) {
        try { viewer = mountViewer(img, key); } catch (e) { /* keep photo */ }
      } else {
        stillQueue.push({ img: img, key: key });
      }
    });

    if (viewer) bindControls(viewer, {});

    if (stillQueue.length) {
      var byKey = {};
      stillQueue.forEach(function (it) { (byKey[it.key] = byKey[it.key] || []).push(it.img); });
      Object.keys(byKey).forEach(function (key) {
        var list = byKey[key];
        var sample = list[0].getBoundingClientRect();
        var sw = Math.max(160, Math.round(sample.width)) || 400;
        var sh = Math.max(120, Math.round(sample.height)) || 300;
        var url;
        try { url = renderStill(key, Math.min(sw * 2, 720), Math.min(sh * 2, 540)); }
        catch (e) { return; }
        list.forEach(function (img) { img.src = url; });
      });
    }
  }

  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);
})();
