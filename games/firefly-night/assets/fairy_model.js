// Fairy player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the other Trivia Party character models:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var fairy = buildFairy(THREE);
//   scene.add(fairy);
// Node:
//   var buildFairy = require('./fairy_model').buildFairy;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated groups
// are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip),
//   userData.wingL, userData.wingR, userData.wand.
// The wings are children of the body group so they ride the torso, and
// the wand is a child of the right arm group so it swings with the arm.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildFairy = factory().buildFairy;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildFairy(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xf6cfae);    // warm light skin
    var hairMat = mat(0xb45a28);    // copper hair
    var hairDark = mat(0x8a3f1a);   // darker copper (bun, ends)
    var dressMat = mat(0x9a7fd4);   // lavender dress
    var dressDark = mat(0x7759b8);  // deeper lavender (frill, shading)
    var mintMat = mat(0x5fd3b3);    // mint sash and trim
    var sockMat = mat(0xfdf6ec);    // white socks
    var shoeMat = mat(0x2fa39a);    // teal shoes
    var ribbonMat = mat(0xef6fa8);  // pink hair ribbon
    var goldMat = mat(0xf5c542);    // wand star and chest gem
    var darkMat = mat(0x2a2a2a);    // eyes, brows, mouth
    var cheekMat = mat(0xf49ac1);   // pink cheeks
    var wingMat = mat(0xbfe6f7);    // pale ice-blue wings
    wingMat.transparent = true;
    wingMat.opacity = 0.8;

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var fairy = new THREE.Group();
    var body = new THREE.Group();
    fairy.add(body);

    // ---------- Legs (groups pivoted at the hip, y = 0.80) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.13 * side, 0.80, 0);
      fairy.add(leg);
      add(leg, new THREE.BoxGeometry(0.14, 0.32, 0.15), skinMat, 0, -0.16, 0);
      add(leg, new THREE.BoxGeometry(0.13, 0.26, 0.14), skinMat, 0, -0.44, 0);
      // White sock band, proud of the calf above and the shoe below.
      add(leg, new THREE.BoxGeometry(0.145, 0.09, 0.155), sockMat, 0, -0.615, 0);
      // Shoe: its base lands exactly on y = 0.
      add(leg, new THREE.BoxGeometry(0.16, 0.10, 0.27), shoeMat, 0, -0.75, -0.04);
      add(leg, new THREE.SphereGeometry(0.045, 6, 5), goldMat, 0, -0.715, -0.175);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Body: skirt, tutu frill, bodice, wings ----------
    // Skirt flare from waist (1.11) down to hem (0.69).
    add(body, new THREE.CylinderGeometry(0.27, 0.50, 0.42, 12), dressMat, 0, 0.90, 0);
    // Tutu frill: a ring of flattened scallops around the hem, each one
    // proud of the skirt cone and alternating shades.
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2;
      add(body, new THREE.SphereGeometry(0.115, 6, 5), i % 2 ? dressDark : dressMat,
        Math.sin(a) * 0.475, 0.715, Math.cos(a) * 0.475, 0, 0, 0, 1, 0.45, 1);
    }
    add(body, new THREE.CylinderGeometry(0.505, 0.535, 0.07, 12), mintMat, 0, 0.705, 0);
    // Bodice and sash.
    add(body, new THREE.CylinderGeometry(0.235, 0.27, 0.36, 10), dressMat, 0, 1.26, 0);
    add(body, new THREE.CylinderGeometry(0.278, 0.278, 0.07, 10), mintMat, 0, 1.095, 0);
    add(body, new THREE.SphereGeometry(0.035, 6, 5), goldMat, 0, 1.33, -0.245);
    // Neck.
    add(body, new THREE.CylinderGeometry(0.07, 0.08, 0.10, 7), skinMat, 0, 1.455, 0);

    // Wings: one group per side, children of the body group, set on the
    // back (+Z). Each wing is a big upper lobe and a smaller lower lobe.
    function buildWing(side) {
      var wing = new THREE.Group();
      wing.position.set(0.09 * side, 1.28, 0.155);
      body.add(wing);
      add(wing, new THREE.SphereGeometry(0.17, 7, 6), wingMat,
        0.135 * side, 0.15, 0.02, 0, 0, -0.45 * side, 0.5, 1.6, 0.14);
      add(wing, new THREE.SphereGeometry(0.12, 7, 6), wingMat,
        0.105 * side, -0.115, 0.03, 0, 0, -0.25 * side, 0.5, 1.25, 0.14);
      add(wing, new THREE.SphereGeometry(0.045, 6, 5), mintMat, 0, 0, 0);
      return wing;
    }
    var wingL = buildWing(-1);
    var wingR = buildWing(1);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.40) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.325 * side, 1.40, 0);
      fairy.add(arm);
      // Puff sleeve, forearm and hand.
      add(arm, new THREE.SphereGeometry(0.10, 7, 6), dressMat, 0, -0.02, 0);
      add(arm, new THREE.BoxGeometry(0.11, 0.22, 0.12), skinMat, 0, -0.175, 0);
      add(arm, new THREE.SphereGeometry(0.058, 6, 5), skinMat, 0, -0.325, -0.005);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Wand (child of armR): slim handle plus a four-point sparkle star.
    // The wand group is pitched forward (rotation.x past vertical) so
    // the handle and star point out in front of her (-Z) and slightly
    // up, held out — not hanging straight down into the skirt.
    var wand = new THREE.Group();
    wand.position.set(0, -0.36, -0.02);
    wand.rotation.x = Math.PI / 2 + 0.3;
    armR.add(wand);
    add(wand, new THREE.CylinderGeometry(0.016, 0.02, 0.30, 6), hairDark, 0, -0.10, -0.01, 0.12, 0, 0);
    add(wand, new THREE.SphereGeometry(0.036, 6, 5), goldMat, 0, -0.27, -0.028);
    add(wand, new THREE.ConeGeometry(0.05, 0.15, 4), goldMat, 0, -0.175, -0.028);
    add(wand, new THREE.ConeGeometry(0.05, 0.15, 4), goldMat, 0, -0.375, -0.028, Math.PI, 0, 0);
    add(wand, new THREE.ConeGeometry(0.042, 0.12, 4), goldMat, -0.085, -0.275, -0.028, 0, 0, Math.PI / 2);
    add(wand, new THREE.ConeGeometry(0.042, 0.12, 4), goldMat, 0.085, -0.275, -0.028, 0, 0, -Math.PI / 2);

    // ---------- Head (group pivoted at the neck, y = 1.46) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.46, 0);
    fairy.add(head);
    add(head, new THREE.BoxGeometry(0.32, 0.32, 0.30), skinMat, 0, 0.12, 0);
    add(head, new THREE.BoxGeometry(0.06, 0.08, 0.06), skinMat, 0, 0.10, -0.17);
    // ----- Face plates (snap-on expression groups; one visible at a time).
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
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, -0.08, 0.16, -0.16);
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, 0.08, 0.16, -0.16);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, -0.08, 0.225, -0.17);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, 0.08, 0.225, -0.17);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, -0.115, 0.07, -0.155);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, 0.115, 0.07, -0.155);
    add(faceNeutral, new THREE.BoxGeometry(0.09, 0.02, 0.02), darkMat, 0, 0.02, -0.16);

    // HAPPY — closed arc eyes (^^), brows raised with the inner ends up,
    // and a wide upturned smile. Same dark parts, bolder throws so the
    // read survives TV distance.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.037, 0.148, ex2, 0.182, 0.022);
      seg(faceHappy, ex2, 0.182, ex2 + 0.037, 0.148, 0.022);
    });
    seg(faceHappy, -0.118, 0.233, -0.042, 0.253, 0.02);
    seg(faceHappy, 0.042, 0.253, 0.118, 0.233, 0.02);
    seg(faceHappy, -0.07, 0.032, -0.036, 0.006, 0.022);
    seg(faceHappy, -0.036, 0.006, 0, -0.002, 0.022);
    seg(faceHappy, 0, -0.002, 0.036, 0.006, 0.022);
    seg(faceHappy, 0.036, 0.006, 0.07, 0.032, 0.022);

    // SAD — steep worried brows (inner ends high, outer ends dropped),
    // droopy sagging closed eyes, a downturned frown, and one pale-blue
    // tear under the left eye.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    seg(faceSad, -0.118, 0.211, -0.042, 0.263, 0.02);
    seg(faceSad, 0.042, 0.263, 0.118, 0.211, 0.02);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.036, 0.168, ex2, 0.146, 0.022);
      seg(faceSad, ex2, 0.146, ex2 + 0.036, 0.168, 0.022);
    });
    seg(faceSad, -0.065, 0, -0.032, 0.018, 0.022);
    seg(faceSad, -0.032, 0.018, 0, 0.024, 0.022);
    seg(faceSad, 0, 0.024, 0.032, 0.018, 0.022);
    seg(faceSad, 0.032, 0.018, 0.065, 0, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.072, -0.16, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, -0.17, 0.12, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, 0.17, 0.12, 0);
    // Hair: cap, fringe and short side locks (bun carries the read).
    add(head, new THREE.BoxGeometry(0.34, 0.12, 0.32), hairMat, 0, 0.295, 0.005);
    add(head, new THREE.BoxGeometry(0.36, 0.06, 0.10), hairMat, 0, 0.27, -0.14);
    add(head, new THREE.BoxGeometry(0.06, 0.22, 0.10), hairMat, -0.185, 0.16, -0.02);
    add(head, new THREE.BoxGeometry(0.06, 0.22, 0.10), hairMat, 0.185, 0.16, -0.02);
    add(head, new THREE.BoxGeometry(0.34, 0.30, 0.07), hairMat, 0, 0.10, 0.17);
    // Bun on top, with a pink ribbon: two loops and a knot.
    add(head, new THREE.SphereGeometry(0.115, 7, 6), hairMat, 0, 0.375, 0.055);
    add(head, new THREE.SphereGeometry(0.05, 6, 5), hairDark, 0, 0.315, 0.10);
    add(head, new THREE.ConeGeometry(0.045, 0.11, 4), ribbonMat, -0.075, 0.335, 0.115, 0, 0, 0.7);
    add(head, new THREE.ConeGeometry(0.045, 0.11, 4), ribbonMat, 0.075, 0.335, 0.115, 0, 0, -0.7);
    add(head, new THREE.SphereGeometry(0.032, 6, 5), ribbonMat, 0, 0.325, 0.125);

    fairy.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      wingL: wingL,
      wingR: wingR,
      wand: wand
    };
    fairy.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    fairy.userData.setFaceplate = setFaceplate;
    return fairy;
  }

  return { buildFairy: buildFairy };
}));
