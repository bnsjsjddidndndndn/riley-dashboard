// Einstein player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the board's characters (e.g. explorer_model.js):
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var einstein = buildEinstein(THREE);
//   scene.add(einstein);
// Node:
//   var buildEinstein = require('./einstein_model').buildEinstein;
//
// Conventions: forward is -Z (matches the Explorer), feet at y = 0, and
// the articulated limb groups are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip).
// Swing an arm/leg by rotating its group; the hair and mustache are
// children of the head group so they follow head turns. The chalk is a
// child of armR so it swings with the right hand.
//
// NOTE on coplanar faces: every piece is deliberately offset a touch
// proud of the surface it sits on. Flush faces flicker-fight (the same
// z-fighting that once hit the board's ground and the T-Rex's brow), so
// nothing here shares an exact face plane with its neighbor.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildEinstein = factory().buildEinstein;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildEinstein(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xe8b48a);    // warm light skin
    var hairMat = mat(0xf2f2f0);    // wild white hair / mustache
    var jacketMat = mat(0x6b4f2e);  // tweed brown jacket
    var jacketDark = mat(0x543d22); // darker tweed (lapels, patches, cuffs)
    var shirtMat = mat(0xe6e0d0);   // off-white shirt
    var pantsMat = mat(0x5a5a58);   // grey trousers
    var shoeMat = mat(0x3a2a1a);    // dark brown shoes
    var chalkMat = mat(0xffffff);   // white chalk
    var darkMat = mat(0x2a2a2a);    // eyes, mouth, buttons

    function add(parent, geo, material, x, y, z, rx, ry, rz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      parent.add(m);
      return m;
    }

    var ez = new THREE.Group();

    // ---------- Legs (groups pivoted at the hip, y = 0.82) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.13 * side, 0.82, 0);
      ez.add(leg);
      add(leg, new THREE.BoxGeometry(0.16, 0.36, 0.18), pantsMat, 0, -0.18, 0);
      add(leg, new THREE.BoxGeometry(0.15, 0.34, 0.17), pantsMat, 0, -0.53, 0);
      add(leg, new THREE.BoxGeometry(0.16, 0.06, 0.18), jacketDark, 0, -0.68, 0);
      // Shoe: sole bottom lands exactly at y = 0 (0.82 - 0.805 - 0.015);
      // the shoe body sits proud above the sole, no shared bottom plane.
      add(leg, new THREE.BoxGeometry(0.17, 0.10, 0.28), shoeMat, 0, -0.755, -0.03);
      add(leg, new THREE.BoxGeometry(0.18, 0.03, 0.30), shoeMat, 0, -0.805, -0.03);
      add(leg, new THREE.BoxGeometry(0.17, 0.04, 0.04), shoeMat, 0, -0.74, -0.19);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Pelvis + belt ----------
    add(ez, new THREE.BoxGeometry(0.32, 0.18, 0.23), pantsMat, 0, 0.91, 0);
    add(ez, new THREE.BoxGeometry(0.34, 0.06, 0.25), shoeMat, 0, 1.01, 0);
    add(ez, new THREE.BoxGeometry(0.07, 0.05, 0.02), darkMat, 0, 1.01, -0.14);

    // ---------- Torso: tweed jacket over a shirt ----------
    add(ez, new THREE.BoxGeometry(0.56, 0.44, 0.32), jacketMat, 0, 1.24, 0);
    // Shirt front, proud of the jacket face.
    add(ez, new THREE.BoxGeometry(0.20, 0.36, 0.02), shirtMat, 0, 1.24, -0.17);
    // Lapels, angled slightly outward, proud of the shirt.
    add(ez, new THREE.BoxGeometry(0.10, 0.34, 0.02), jacketDark, -0.14, 1.24, -0.185, 0, 0.18, 0);
    add(ez, new THREE.BoxGeometry(0.10, 0.34, 0.02), jacketDark, 0.14, 1.24, -0.185, 0, -0.18, 0);
    // Jacket buttons down the front, proud of the shirt/lapel edges.
    add(ez, new THREE.SphereGeometry(0.018, 5, 4), darkMat, -0.07, 1.32, -0.19);
    add(ez, new THREE.SphereGeometry(0.018, 5, 4), darkMat, 0.07, 1.32, -0.19);
    add(ez, new THREE.SphereGeometry(0.018, 5, 4), darkMat, -0.07, 1.16, -0.19);
    add(ez, new THREE.SphereGeometry(0.018, 5, 4), darkMat, 0.07, 1.16, -0.19);
    // Jacket pockets, proud of the jacket face.
    add(ez, new THREE.BoxGeometry(0.13, 0.10, 0.02), jacketDark, -0.19, 1.10, -0.17);
    add(ez, new THREE.BoxGeometry(0.13, 0.10, 0.02), jacketDark, 0.19, 1.10, -0.17);
    // Neck, proud of the jacket top.
    add(ez, new THREE.CylinderGeometry(0.07, 0.08, 0.10, 7), skinMat, 0, 1.42, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.38) ----------
    // Slight forward angle (rotation.x > 0 swings the hand toward -Z).
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.32 * side, 1.38, 0);
      arm.rotation.x = 0.10;
      ez.add(arm);
      add(arm, new THREE.BoxGeometry(0.14, 0.26, 0.15), jacketMat, 0, -0.13, 0);
      add(arm, new THREE.BoxGeometry(0.15, 0.05, 0.16), jacketDark, 0, -0.25, 0);
      add(arm, new THREE.BoxGeometry(0.12, 0.24, 0.13), jacketMat, 0, -0.38, 0);
      // Elbow patch, proud of the sleeve.
      add(arm, new THREE.BoxGeometry(0.13, 0.08, 0.02), jacketDark, 0, -0.38, 0.075);
      // Wrist cuff as a proud ring (same fix as the explorer's wrists):
      // the old cuff (0.12 x 0.14) shared x-planes (+/-0.06) with BOTH the
      // forearm and the hand over overlapping y-ranges and flickered.
      // Now 0.15 x 0.16, a clear 0.015 proud of forearm and hand (both
      // 0.12 x 0.13) on every side.
      add(arm, new THREE.BoxGeometry(0.15, 0.05, 0.16), shirtMat, 0, -0.51, 0);
      add(arm, new THREE.BoxGeometry(0.12, 0.13, 0.13), skinMat, 0, -0.59, 0);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Chalk in the right hand (child of armR so it swings with the arm),
    // held angled as if just lifted from a board.
    add(armR, new THREE.CylinderGeometry(0.018, 0.018, 0.13, 6), chalkMat, 0, -0.62, -0.09, 0.5, 0, 0.3);
    add(armR, new THREE.CylinderGeometry(0.019, 0.019, 0.015, 6), chalkMat, 0.015, -0.575, -0.115, 0.5, 0, 0.3);

    // ---------- Head (group pivoted at the neck, y = 1.50) ----------
    // Slight forward stoop: rotation.x < 0 tips the face toward -Z.
    // Raised from 1.36: the old pivot put the head box bottom (world
    // ~1.34) 0.12 BELOW the jacket top (1.46), so the head read as sunk
    // into the shoulders. At 1.50 the head sits above the shoulders with
    // the neck showing, stoop angle unchanged.
    var head = new THREE.Group();
    head.position.set(0, 1.50, 0);
    head.rotation.x = -0.06;
    ez.add(head);
    add(head, new THREE.BoxGeometry(0.30, 0.30, 0.28), skinMat, 0, 0.13, 0);
    // Ears, proud of the head sides.
    add(head, new THREE.BoxGeometry(0.04, 0.09, 0.07), skinMat, -0.17, 0.11, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.09, 0.07), skinMat, 0.17, 0.11, 0);
    // Nose, proud of the face front (-Z).
    add(head, new THREE.BoxGeometry(0.06, 0.08, 0.06), skinMat, 0, 0.08, -0.16);
    // Eyes, proud of the face.
    // ----- Face plates (snap-on expression groups; one visible at a time).
    // seg(): a thin dark box stretched between two points on the face
    // plane — draws arc eyes, smiles and frowns in the same flat box
    // language as the neutral brows and mouth.
    function seg(parent, x1, y1, x2, y2, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.02, 0.02), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, -0.16, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original face, parts unmoved, just parented to the
    // plate group instead of the head. Zero visual change.
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    add(faceNeutral, new THREE.SphereGeometry(0.026, 6, 5), darkMat, -0.075, 0.15, -0.15);
    add(faceNeutral, new THREE.SphereGeometry(0.026, 6, 5), darkMat, 0.075, 0.15, -0.15);
    // Bushy white eyebrows, proud of the face above the eyes.
    add(faceNeutral, new THREE.BoxGeometry(0.09, 0.03, 0.02), hairMat, -0.075, 0.20, -0.155);
    add(faceNeutral, new THREE.BoxGeometry(0.09, 0.03, 0.02), hairMat, 0.075, 0.20, -0.155);
    // Friendly smile, proud of the face.
    add(faceNeutral, new THREE.BoxGeometry(0.10, 0.02, 0.02), darkMat, 0, -0.015, -0.15);

    // HAPPY — closed arc eyes, the bushy white brows popped up, and a
    // smile under the mustache (the mustache itself stays common).
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    [-0.075, 0.075].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.035, 0.138, ex2, 0.172, 0.022);
      seg(faceHappy, ex2, 0.172, ex2 + 0.035, 0.138, 0.022);
    });
    add(faceHappy, new THREE.BoxGeometry(0.09, 0.03, 0.02), hairMat, -0.075, 0.215, -0.155, 0, 0, 0.18);
    add(faceHappy, new THREE.BoxGeometry(0.09, 0.03, 0.02), hairMat, 0.075, 0.215, -0.155, 0, 0, -0.18);
    seg(faceHappy, -0.062, -0.018, -0.031, -0.042, 0.022);
    seg(faceHappy, -0.031, -0.042, 0, -0.048, 0.022);
    seg(faceHappy, 0, -0.048, 0.031, -0.042, 0.022);
    seg(faceHappy, 0.031, -0.042, 0.062, -0.018, 0.022);

    // SAD — the white brows slumped steep and worried, droopy sagging
    // closed eyes, a frown under the mustache, and one tear.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    add(faceSad, new THREE.BoxGeometry(0.09, 0.03, 0.02), hairMat, -0.075, 0.208, -0.155, 0, 0, 0.55);
    add(faceSad, new THREE.BoxGeometry(0.09, 0.03, 0.02), hairMat, 0.075, 0.208, -0.155, 0, 0, -0.55);
    [-0.075, 0.075].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.034, 0.158, ex2, 0.136, 0.022);
      seg(faceSad, ex2, 0.136, ex2 + 0.034, 0.158, 0.022);
    });
    seg(faceSad, -0.056, -0.04, -0.028, -0.024, 0.022);
    seg(faceSad, -0.028, -0.024, 0, -0.018, 0.022);
    seg(faceSad, 0, -0.018, 0.028, -0.024, 0.022);
    seg(faceSad, 0.028, -0.024, 0.056, -0.04, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.083, 0.06, -0.155);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    // White mustache: a wide chunky bar plus drooping ends, proud of
    // the face and overlapping the mouth corners.
    add(head, new THREE.BoxGeometry(0.20, 0.05, 0.03), hairMat, 0, 0.025, -0.165);
    add(head, new THREE.BoxGeometry(0.05, 0.08, 0.03), hairMat, -0.11, 0.01, -0.165, 0, 0, 0.25);
    add(head, new THREE.BoxGeometry(0.05, 0.08, 0.03), hairMat, 0.11, 0.01, -0.165, 0, 0, -0.25);

    // Wild fluffy hair: chunky low-poly puffs sticking out in all
    // directions — top, both sides, back, and a front fringe. Each puff
    // is a low-segment sphere sitting proud of the head, so no puff
    // face is flush with the head or with its neighbors.
    var puffs = [
      // Top crown.
      [0, 0.28, 0, 0.10], [-0.10, 0.26, 0.02, 0.09], [0.10, 0.26, 0.02, 0.09],
      [-0.05, 0.30, -0.05, 0.08], [0.06, 0.29, -0.06, 0.08],
      // Left side, fanning out.
      [-0.21, 0.18, 0, 0.09], [-0.24, 0.10, 0.02, 0.08], [-0.22, 0.22, -0.06, 0.08],
      [-0.20, 0.04, -0.04, 0.07],
      // Right side, fanning out.
      [0.21, 0.18, 0, 0.09], [0.24, 0.10, 0.02, 0.08], [0.22, 0.22, -0.06, 0.08],
      [0.20, 0.04, -0.04, 0.07],
      // Back of the head.
      [0, 0.18, 0.19, 0.10], [-0.12, 0.14, 0.18, 0.08], [0.12, 0.14, 0.18, 0.08],
      [0, 0.26, 0.16, 0.08], [-0.08, 0.06, 0.17, 0.07], [0.08, 0.06, 0.17, 0.07],
      // Front fringe above the forehead.
      [-0.09, 0.25, -0.13, 0.07], [0.09, 0.25, -0.13, 0.07], [0, 0.27, -0.12, 0.07]
    ];
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      add(head, new THREE.SphereGeometry(p[3], 6, 5), hairMat, p[0], p[1], p[2]);
    }

    ez.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR
    };
    ez.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    ez.userData.setFaceplate = setFaceplate;
    return ez;
  }

  return { buildEinstein: buildEinstein };
}));

