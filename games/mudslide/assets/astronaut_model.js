// Astronaut player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as explorer_model.js and trex_model.js:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var astronaut = buildAstronaut(THREE);
//   scene.add(astronaut);
// Node:
//   var buildAstronaut = require('./astronaut_model').buildAstronaut;
//
// Conventions: forward is -Z (matches the explorer), feet at y = 0, and
// the articulated limb groups are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip).
// Swing an arm/leg by rotating its group; the helmet is a child of the
// head group so it follows head turns.
//
// NOTE on coplanar faces: every applique piece (visor, patches, control
// box, backpack panels, straps, buttons) is deliberately offset a touch
// proud of the surface it sits on, with its back face embedded slightly
// into that surface. Nothing here shares an exact face plane with its
// neighbor — flush faces flicker-fight (the z-fighting that once hit
// the board's ground and the T-Rex's brow).

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildAstronaut = factory().buildAstronaut;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildAstronaut(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var suitMat = mat(0xf2f2ee);   // white spacesuit
    var suitShade = mat(0xd9d9d2); // shaded white (joints, trim)
    var greyMat = mat(0x8f8f8a);   // boots, pack trim, hoses
    var darkMat = mat(0x2a2a2a);   // glove cuffs, pack details
    var goldMat = mat(0xe0aa2e);   // helmet visor, gold-tinted
    var redMat = mat(0xd23b2e);    // chest patch, pack light
    var blueMat = mat(0x2e6fd2);   // chest patch, pack light
    var greenMat = mat(0x3aa655);  // pack light

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var astro = new THREE.Group();

    // ---------- Legs (groups pivoted at the hip, y = 0.88) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.15 * side, 0.88, 0);
      astro.add(leg);
      // Thigh.
      add(leg, new THREE.BoxGeometry(0.20, 0.36, 0.21), suitMat, 0, -0.18, 0);
      // Knee ring (slightly wider than the thigh, so no face is flush).
      add(leg, new THREE.BoxGeometry(0.21, 0.06, 0.22), suitShade, 0, -0.37, 0);
      // Shin.
      add(leg, new THREE.BoxGeometry(0.18, 0.32, 0.19), suitMat, 0, -0.54, 0);
      // Chunky boot: upper, foot with a forward toe, and sole.
      // Sole bottom lands exactly at the leg-group offset (-0.88),
      // so the feet sit at world y = 0.
      add(leg, new THREE.BoxGeometry(0.20, 0.14, 0.23), greyMat, 0, -0.73, -0.01);
      add(leg, new THREE.BoxGeometry(0.21, 0.12, 0.34), greyMat, 0, -0.81, -0.04);
      add(leg, new THREE.BoxGeometry(0.22, 0.05, 0.36), darkMat, 0, -0.855, -0.04);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Pelvis + belt ----------
    add(astro, new THREE.BoxGeometry(0.38, 0.20, 0.27), suitMat, 0, 0.97, 0);
    add(astro, new THREE.BoxGeometry(0.40, 0.07, 0.29), greyMat, 0, 1.08, 0);
    add(astro, new THREE.BoxGeometry(0.09, 0.06, 0.03), goldMat, 0, 1.08, -0.158);

    // ---------- Torso ----------
    add(astro, new THREE.BoxGeometry(0.62, 0.48, 0.34), suitMat, 0, 1.30, 0);
    // Waist stripe, a touch wider/deeper than the torso so it reads proud.
    add(astro, new THREE.BoxGeometry(0.63, 0.05, 0.35), suitShade, 0, 1.18, 0);
    // Chest control box, front (-Z) face proud of the torso front.
    add(astro, new THREE.BoxGeometry(0.24, 0.18, 0.06), suitShade, 0, 1.32, -0.19);
    add(astro, new THREE.BoxGeometry(0.04, 0.04, 0.03), redMat, -0.07, 1.36, -0.23);
    add(astro, new THREE.BoxGeometry(0.04, 0.04, 0.03), blueMat, 0, 1.36, -0.23);
    add(astro, new THREE.BoxGeometry(0.04, 0.04, 0.03), greenMat, 0.07, 1.36, -0.23);
    add(astro, new THREE.BoxGeometry(0.04, 0.04, 0.03), goldMat, -0.07, 1.28, -0.23);
    add(astro, new THREE.BoxGeometry(0.04, 0.04, 0.03), redMat, 0, 1.28, -0.23);
    add(astro, new THREE.BoxGeometry(0.04, 0.04, 0.03), blueMat, 0.07, 1.28, -0.23);
    // Chest patches: small colored rectangles, proud of the torso front.
    add(astro, new THREE.BoxGeometry(0.10, 0.07, 0.032), redMat, -0.19, 1.42, -0.184);
    add(astro, new THREE.BoxGeometry(0.10, 0.07, 0.032), blueMat, 0.19, 1.42, -0.184);
    add(astro, new THREE.BoxGeometry(0.06, 0.04, 0.03), suitMat, -0.19, 1.42, -0.195);
    // Shoulder straps over the torso front.
    add(astro, new THREE.BoxGeometry(0.07, 0.42, 0.03), greyMat, -0.20, 1.31, -0.17);
    add(astro, new THREE.BoxGeometry(0.07, 0.42, 0.03), greyMat, 0.20, 1.31, -0.17);
    // Neck ring.
    add(astro, new THREE.CylinderGeometry(0.16, 0.165, 0.08, 10), suitShade, 0, 1.55, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.50) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.36 * side, 1.50, 0);
      astro.add(arm);
      // Shoulder cap, slightly wider than the upper arm.
      add(arm, new THREE.BoxGeometry(0.18, 0.12, 0.19), suitMat, 0, -0.03, 0);
      // Upper arm.
      add(arm, new THREE.BoxGeometry(0.16, 0.28, 0.17), suitMat, 0, -0.14, 0);
      // Arm stripe, a touch wider/deeper than the upper arm.
      add(arm, new THREE.BoxGeometry(0.17, 0.04, 0.18), suitShade, 0, -0.20, 0);
      // Elbow ring.
      add(arm, new THREE.BoxGeometry(0.17, 0.05, 0.18), suitShade, 0, -0.29, 0);
      // Forearm.
      add(arm, new THREE.BoxGeometry(0.15, 0.26, 0.16), suitMat, 0, -0.43, 0);
      // Glove cuff + chunky glove.
      add(arm, new THREE.BoxGeometry(0.16, 0.05, 0.17), darkMat, 0, -0.565, 0);
      add(arm, new THREE.BoxGeometry(0.17, 0.15, 0.18), suitShade, 0, -0.62, 0);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);
    // Shoulder patch on the left arm (front face, proud of the upper arm).
    add(armL, new THREE.BoxGeometry(0.08, 0.06, 0.03), blueMat, 0, -0.13, -0.095);

    // ---------- Head (group pivoted at the neck, y = 1.54) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.54, 0);
    astro.add(head);
    // Helmet shell.
    add(head, new THREE.BoxGeometry(0.38, 0.30, 0.36), suitMat, 0, 0.14, 0);
    // Top cap, a touch proud of the helmet top.
    add(head, new THREE.BoxGeometry(0.10, 0.04, 0.10), suitShade, 0, 0.30, 0);
    // Gold-tinted visor, front (-Z) face proud of the helmet front,
    // with a frame ring behind it (also proud, but less so).
    add(head, new THREE.BoxGeometry(0.32, 0.22, 0.02), suitShade, 0, 0.13, -0.18);
    add(head, new THREE.BoxGeometry(0.30, 0.20, 0.03), goldMat, 0, 0.13, -0.1875);

    // ----- Face plates (snap-on expression groups; one visible at a time).
    // The astronaut has no face behind the gold visor — the plain visor
    // IS his neutral face, so FACEPLATE_NEUTRAL is an empty group (zero
    // visual change) and the happy/sad expressions are drawn in dark
    // segs on the visor front, like a face sketched on the gold.
    // seg(): a thin dark box stretched between two points (z = -0.208).
    function seg(parent, x1, y1, x2, y2, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.02, 0.02), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, -0.208, 0, 0, Math.atan2(dy, dx));
    }
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);

    // HAPPY — closed arc eyes and a wide smile on the visor.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    [-0.072, 0.072].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.04, 0.148, ex2, 0.184, 0.022);
      seg(faceHappy, ex2, 0.184, ex2 + 0.04, 0.148, 0.022);
    });
    seg(faceHappy, -0.07, 0.075, -0.035, 0.052, 0.022);
    seg(faceHappy, -0.035, 0.052, 0, 0.046, 0.022);
    seg(faceHappy, 0, 0.046, 0.035, 0.052, 0.022);
    seg(faceHappy, 0.035, 0.052, 0.07, 0.075, 0.022);

    // SAD — droopy sagging closed eyes, a downturned frown, and one
    // pale-blue tear, all on the visor.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    [-0.072, 0.072].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.04, 0.168, ex2, 0.144, 0.022);
      seg(faceSad, ex2, 0.144, ex2 + 0.04, 0.168, 0.022);
    });
    seg(faceSad, -0.065, 0.048, -0.032, 0.064, 0.022);
    seg(faceSad, -0.032, 0.064, 0, 0.07, 0.022);
    seg(faceSad, 0, 0.07, 0.032, 0.064, 0.022);
    seg(faceSad, 0.032, 0.064, 0.065, 0.048, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.08, 0.095, -0.208, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    // Side ear discs.
    add(head, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), greyMat, -0.20, 0.15, 0, 0, 0, Math.PI / 2);
    add(head, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), greyMat, 0.20, 0.15, 0, 0, 0, Math.PI / 2);
    // Side antenna, horizontal so it adds no height.
    add(head, new THREE.CylinderGeometry(0.008, 0.008, 0.10, 6), darkMat, 0.23, 0.24, 0, 0, 0, Math.PI / 2);
    add(head, new THREE.SphereGeometry(0.015, 6, 5), redMat, 0.29, 0.24, 0);

    // ---------- Backpack life-pack (back side, +Z) ----------
    add(astro, new THREE.BoxGeometry(0.46, 0.54, 0.22), suitMat, 0, 1.30, 0.27);
    // Side grip boxes, a touch proud of the pack sides.
    add(astro, new THREE.BoxGeometry(0.04, 0.30, 0.24), greyMat, -0.24, 1.30, 0.27);
    add(astro, new THREE.BoxGeometry(0.04, 0.30, 0.24), greyMat, 0.24, 1.30, 0.27);
    // Horizontal top tank.
    add(astro, new THREE.CylinderGeometry(0.10, 0.10, 0.40, 8), greyMat, 0, 1.58, 0.27, 0, 0, Math.PI / 2);
    // Vertical side tanks, fronts proud of the pack back.
    add(astro, new THREE.CylinderGeometry(0.07, 0.07, 0.32, 8), suitShade, -0.16, 1.27, 0.40);
    add(astro, new THREE.CylinderGeometry(0.07, 0.07, 0.32, 8), suitShade, 0.16, 1.27, 0.40);
    // Back panel + status lights, each layer proud of the last.
    add(astro, new THREE.BoxGeometry(0.30, 0.20, 0.03), greyMat, 0, 1.28, 0.39);
    add(astro, new THREE.BoxGeometry(0.05, 0.05, 0.03), greenMat, -0.08, 1.28, 0.415);
    add(astro, new THREE.BoxGeometry(0.05, 0.05, 0.03), redMat, 0, 1.28, 0.415);
    add(astro, new THREE.BoxGeometry(0.05, 0.05, 0.03), blueMat, 0.08, 1.28, 0.415);

    astro.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR
    };
    astro.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    astro.userData.setFaceplate = setFaceplate;
    return astro;
  }

  return { buildAstronaut: buildAstronaut };
}));
