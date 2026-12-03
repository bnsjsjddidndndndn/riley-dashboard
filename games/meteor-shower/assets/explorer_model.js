// Explorer player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the board's dinosaurs (e.g. trex_model.js):
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var explorer = buildExplorer(THREE);
//   scene.add(explorer);
// Node:
//   var buildExplorer = require('./explorer_model').buildExplorer;
//
// Conventions: forward is -Z (matches the T-Rex), feet at y = 0, and the
// articulated limb groups are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip), userData.hat.
// Swing an arm/leg by rotating its group; the hat is a child of the head
// group so it follows head turns.
//
// FACEPLATES (roster v2): three snap-on face plates as named groups
// on the head:
//   FACEPLATE_NEUTRAL  the original face parts, unmoved (zero visual change)
//   FACEPLATE_HAPPY    arc eyes + raised brows + smile
//   FACEPLATE_SAD      steep worried brows + droopy eyes + frown + tear
// Exactly one plate is visible at a time; switch with
// userData.setFaceplate('neutral' | 'happy' | 'sad'). The groups are also
// exposed on userData.faceplates. Nose, ears and hair stay common to all
// plates (they carry no expression).
//
// NOTE on coplanar faces: several boxes are deliberately offset a touch
// proud of the surface they sit on. Flush faces flicker-fight (the same
// z-fighting that once hit the board's ground and the T-Rex's brow), so
// nothing here shares an exact face plane with its neighbor.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildExplorer = factory().buildExplorer;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildExplorer(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0x8a5a3b);    // neutral medium brown skin
    var shirtMat = mat(0xc2b280);   // khaki shirt
    var shirtDark = mat(0x9a8548);  // darker khaki (pockets, cuffs, collar)
    var pantsMat = mat(0x8a7a52);   // olive-tan trousers
    var bootMat = mat(0x4a3220);    // dark brown boots / belt
    var hatMat = mat(0xd6c08a);     // safari tan hat
    var hatBand = mat(0x6b4f2a);    // hat band
    var packMat = mat(0x6f6238);    // olive-brown backpack
    var brassMat = mat(0xc9a227);   // buckles, buttons
    var darkMat = mat(0x2a2a2a);    // binoculars, eyes, mouth
    var boneMat = mat(0xe8dcc0);    // map parchment

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var ex = new THREE.Group();

    // ---------- Legs (groups pivoted at the hip, y = 0.88) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.14 * side, 0.88, 0);
      ex.add(leg);
      add(leg, new THREE.BoxGeometry(0.17, 0.36, 0.19), pantsMat, 0, -0.18, 0);
      add(leg, new THREE.BoxGeometry(0.15, 0.10, 0.03), shirtDark, 0, -0.36, -0.10);
      add(leg, new THREE.BoxGeometry(0.15, 0.34, 0.16), pantsMat, 0, -0.53, 0);
      add(leg, new THREE.BoxGeometry(0.17, 0.08, 0.18), shirtDark, 0, -0.70, 0);
      add(leg, new THREE.BoxGeometry(0.16, 0.16, 0.30), bootMat, 0, -0.80, -0.03);
      add(leg, new THREE.BoxGeometry(0.17, 0.04, 0.32), bootMat, 0, -0.86, -0.03);
      add(leg, new THREE.BoxGeometry(0.15, 0.08, 0.06), bootMat, 0, -0.83, -0.19);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Pelvis + belt ----------
    add(ex, new THREE.BoxGeometry(0.34, 0.20, 0.24), pantsMat, 0, 0.98, 0);
    add(ex, new THREE.BoxGeometry(0.10, 0.08, 0.02), shirtDark, -0.11, 0.98, -0.13);
    add(ex, new THREE.BoxGeometry(0.10, 0.08, 0.02), shirtDark, 0.11, 0.98, -0.13);
    add(ex, new THREE.BoxGeometry(0.36, 0.07, 0.26), bootMat, 0, 1.10, 0);
    add(ex, new THREE.BoxGeometry(0.08, 0.06, 0.02), brassMat, 0, 1.10, -0.14);

    // ---------- Torso ----------
    add(ex, new THREE.BoxGeometry(0.60, 0.44, 0.32), shirtMat, 0, 1.32, 0);
    add(ex, new THREE.BoxGeometry(0.12, 0.06, 0.05), shirtDark, -0.08, 1.55, -0.14);
    add(ex, new THREE.BoxGeometry(0.12, 0.06, 0.05), shirtDark, 0.08, 1.55, -0.14);
    add(ex, new THREE.BoxGeometry(0.13, 0.12, 0.02), shirtDark, -0.15, 1.38, -0.17);
    add(ex, new THREE.BoxGeometry(0.13, 0.12, 0.02), shirtDark, 0.15, 1.38, -0.17);
    // Pocket flaps widened to 0.15 so their side faces sit proud of the
    // pockets below (0.13 wide) — audit catch: the old matching width
    // shared side planes over the y-overlap and flickered.
    add(ex, new THREE.BoxGeometry(0.15, 0.04, 0.03), shirtMat, -0.15, 1.44, -0.18);
    add(ex, new THREE.BoxGeometry(0.15, 0.04, 0.03), shirtMat, 0.15, 1.44, -0.18);
    add(ex, new THREE.SphereGeometry(0.015, 5, 4), brassMat, -0.15, 1.41, -0.19);
    add(ex, new THREE.SphereGeometry(0.015, 5, 4), brassMat, 0.15, 1.41, -0.19);
    add(ex, new THREE.SphereGeometry(0.015, 5, 4), brassMat, 0, 1.22, -0.17);
    add(ex, new THREE.SphereGeometry(0.015, 5, 4), brassMat, 0, 1.32, -0.17);
    add(ex, new THREE.SphereGeometry(0.015, 5, 4), brassMat, 0, 1.42, -0.17);
    add(ex, new THREE.BoxGeometry(0.14, 0.03, 0.10), shirtDark, -0.30, 1.53, 0);
    add(ex, new THREE.BoxGeometry(0.14, 0.03, 0.10), shirtDark, 0.30, 1.53, 0);
    add(ex, new THREE.CylinderGeometry(0.09, 0.10, 0.10, 7), skinMat, 0, 1.56, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.48) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.33 * side, 1.48, 0);
      ex.add(arm);
      add(arm, new THREE.BoxGeometry(0.13, 0.26, 0.14), shirtMat, 0, -0.13, 0);
      add(arm, new THREE.BoxGeometry(0.11, 0.26, 0.12), skinMat, 0, -0.38, 0);
      add(arm, new THREE.BoxGeometry(0.12, 0.14, 0.13), skinMat, 0, -0.56, 0);
      // Wrist cuff as a proud ring: the old cuff (0.12 x 0.13) shared the
      // hand's exact cross-section over an overlapping y-range, so their
      // side faces were coplanar and flickered. This ring is larger than
      // both hand (0.12 x 0.13) and forearm (0.11 x 0.12), so no faces align.
      add(arm, new THREE.BoxGeometry(0.14, 0.05, 0.15), shirtDark, 0, -0.50, 0);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Rolled map in the right hand (child of armR so it swings with the arm).
    add(armR, new THREE.CylinderGeometry(0.045, 0.045, 0.30, 7), boneMat, 0, -0.56, -0.06);
    add(armR, new THREE.CylinderGeometry(0.048, 0.048, 0.012, 7), boneMat, 0, -0.42, -0.06);
    add(armR, new THREE.CylinderGeometry(0.048, 0.048, 0.012, 7), boneMat, 0, -0.70, -0.06);
    add(armR, new THREE.BoxGeometry(0.10, 0.03, 0.10), hatBand, 0, -0.56, -0.06);

    // ---------- Head (group pivoted at the neck, y = 1.54) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.54, 0);
    ex.add(head);
    add(head, new THREE.BoxGeometry(0.32, 0.32, 0.30), skinMat, 0, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.06, 0.08, 0.06), skinMat, 0, 0.08, -0.17);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, -0.17, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, 0.17, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.30, 0.20, 0.04), darkMat, 0, 0.12, 0.16);

    // ----- Face plates (snap-on expression groups; one visible at a time).
    // Face features ride at the same proud z offsets as the shipped face
    // (front surface of the head box is z = -0.15; features sit at -0.16 /
    // -0.17 so nothing is coplanar with the skin).
    // seg(): a thin dark box stretched between two points on the face
    // plane — draws arc eyes, smiles and frowns in the same flat box
    // language as the neutral brows and mouth.
    function seg(parent, x1, y1, x2, y2, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.02, 0.02), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, -0.165, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original face, parts unmoved, just parented to the
    // plate group instead of the head. Zero visual change.
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, -0.08, 0.14, -0.16);
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, 0.08, 0.14, -0.16);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, -0.08, 0.20, -0.17);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, 0.08, 0.20, -0.17);
    add(faceNeutral, new THREE.BoxGeometry(0.10, 0.02, 0.02), darkMat, 0, 0.00, -0.16);

    // HAPPY — closed arc eyes (^^), brows raised with the inner ends up,
    // and a wide upturned smile. Same dark parts, bolder throws so the
    // read survives TV distance.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.037, 0.128, ex2, 0.162, 0.022);
      seg(faceHappy, ex2, 0.162, ex2 + 0.037, 0.128, 0.022);
    });
    seg(faceHappy, -0.118, 0.208, -0.042, 0.228, 0.02);
    seg(faceHappy, 0.042, 0.228, 0.118, 0.208, 0.02);
    seg(faceHappy, -0.078, 0.012, -0.040, -0.014, 0.022);
    seg(faceHappy, -0.040, -0.014, 0, -0.022, 0.022);
    seg(faceHappy, 0, -0.022, 0.040, -0.014, 0.022);
    seg(faceHappy, 0.040, -0.014, 0.078, 0.012, 0.022);

    // SAD — steep worried brows (inner ends high, outer ends dropped),
    // droopy sagging closed eyes, a downturned frown, and one pale-blue
    // tear under the left eye.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    seg(faceSad, -0.118, 0.186, -0.042, 0.238, 0.02);
    seg(faceSad, 0.042, 0.238, 0.118, 0.186, 0.02);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.036, 0.148, ex2, 0.126, 0.022);
      seg(faceSad, ex2, 0.126, ex2 + 0.036, 0.148, 0.022);
    });
    seg(faceSad, -0.072, -0.020, -0.036, -0.002, 0.022);
    seg(faceSad, -0.036, -0.002, 0, 0.004, 0.022);
    seg(faceSad, 0, 0.004, 0.036, -0.002, 0.022);
    seg(faceSad, 0.036, -0.002, 0.072, -0.020, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.052, -0.16, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    // ---------- Safari hat (child of head, follows head turns) ----------
    var hat = new THREE.Group();
    hat.position.set(0, 0.26, 0);
    head.add(hat);
    add(hat, new THREE.CylinderGeometry(0.30, 0.30, 0.03, 10), hatMat, 0, 0, 0);
    add(hat, new THREE.CylinderGeometry(0.17, 0.19, 0.10, 10), hatMat, 0, 0.06, 0);
    add(hat, new THREE.CylinderGeometry(0.195, 0.195, 0.04, 10), hatBand, 0, 0.02, 0);
    add(hat, new THREE.BoxGeometry(0.02, 0.14, 0.02), hatBand, -0.17, -0.06, 0);
    add(hat, new THREE.BoxGeometry(0.02, 0.14, 0.02), hatBand, 0.17, -0.06, 0);

    // ---------- Backpack (back side, +Z) ----------
    add(ex, new THREE.BoxGeometry(0.40, 0.50, 0.20), packMat, 0, 1.28, 0.28);
    // Top flap + bedroll sit LOW and BACK so they clear the back of the head:
    // the old flap (top 1.58) and bedroll (top 1.65) rode up into the head's
    // space (head spans y 1.48-1.80, back hair to z 0.18) and read as clipping.
    // Bedroll anti-flicker: length 0.46 so its end caps (x +/-0.23) sit
    // PROUD of the flap sides (x +/-0.21) — the old 0.42 length put the caps
    // exactly flush with the flap sides and flickered. It also rides high
    // enough that its bottom (1.54) clears the flap top (1.52) and pack top
    // (1.53), while its top (1.72) still clears the hat brim bottom (1.785)
    // and its front (z 0.24) clears the head-turn corner sweep (~0.22).
    add(ex, new THREE.BoxGeometry(0.42, 0.16, 0.22), packMat, 0, 1.44, 0.30);
    add(ex, new THREE.CylinderGeometry(0.09, 0.09, 0.46, 8), shirtDark, 0, 1.63, 0.33, 0, 0, Math.PI / 2);
    add(ex, new THREE.BoxGeometry(0.07, 0.44, 0.02), packMat, -0.20, 1.32, -0.18);
    add(ex, new THREE.BoxGeometry(0.07, 0.44, 0.02), packMat, 0.20, 1.32, -0.18);
    add(ex, new THREE.BoxGeometry(0.08, 0.20, 0.14), packMat, -0.25, 1.20, 0.28);
    add(ex, new THREE.BoxGeometry(0.08, 0.20, 0.14), packMat, 0.25, 1.20, 0.28);
    add(ex, new THREE.BoxGeometry(0.08, 0.06, 0.02), brassMat, 0, 1.36, 0.41);

    // ---------- Binoculars around the neck (chest front, -Z) ----------
    add(ex, new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), darkMat, -0.07, 1.24, -0.22, Math.PI / 2, 0, 0);
    add(ex, new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), darkMat, 0.07, 1.24, -0.22, Math.PI / 2, 0, 0);
    add(ex, new THREE.BoxGeometry(0.06, 0.03, 0.03), darkMat, 0, 1.24, -0.22);
    add(ex, new THREE.BoxGeometry(0.02, 0.30, 0.02), darkMat, -0.13, 1.38, -0.18);
    add(ex, new THREE.BoxGeometry(0.02, 0.30, 0.02), darkMat, 0.13, 1.38, -0.18);

    // ---------- Canteen on the left hip ----------
    add(ex, new THREE.CylinderGeometry(0.07, 0.07, 0.16, 8), shirtDark, -0.22, 1.02, 0.10);
    add(ex, new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6), brassMat, -0.22, 1.12, 0.10);

    ex.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      hat: hat,
      faceplates: {
        neutral: faceNeutral,
        happy: faceHappy,
        sad: faceSad
      },
      setFaceplate: setFaceplate
    };
    return ex;
  }

  return { buildExplorer: buildExplorer };
}));
