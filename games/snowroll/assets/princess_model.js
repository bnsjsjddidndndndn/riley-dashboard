// Princess player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the board's dinosaurs and the other character
// models (e.g. ../explorer_model.js): faceted geometry, simple flat
// materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var princess = buildPrincess(THREE);
//   scene.add(princess);
// Node:
//   var buildPrincess = require('./princess_model').buildPrincess;
//
// Conventions: forward is -Z (matches the Explorer), feet at y = 0, and
// the articulated limb groups are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip), userData.tiara,
//   userData.wand (child of armR, so it swings with the arm).
// Swing an arm/leg by rotating its group; the tiara is a child of the
// head group so it follows head turns.
//
// NOTE on coplanar faces: every piece is deliberately offset a touch
// proud of the surface it sits on. Flush faces flicker-fight (the same
// z-fighting that once hit the board's ground and the T-Rex's brow), so
// nothing here shares an exact face plane with its neighbor.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildPrincess = factory().buildPrincess;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildPrincess(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xf2c9a0);    // light warm skin
    var hairMat = mat(0xd9a441);    // golden blonde hair
    var hairDark = mat(0xb57f2a);   // darker gold hair (locks, ends)
    var dressMat = mat(0xe85aa0);   // bright pink gown
    var dressDark = mat(0xc23a82);  // deeper pink (skirt shading, hem)
    var purpleMat = mat(0x9b4dca);  // purple bodice trim / sash
    var purpleDark = mat(0x7a35a8); // darker purple (bow, hem band)
    var gloveMat = mat(0xfdf6ec);   // white gloves
    var goldMat = mat(0xf5c542);    // tiara, necklace, jewelry
    var shoeMat = mat(0x8a2d6b);    // dark magenta dress shoes
    var darkMat = mat(0x2a2a2a);    // eyes, brows, mouth
    var cheekMat = mat(0xf49ac1);   // pink cheeks
    var gemMat = mat(0x4dd0e1);     // necklace gem / tiara gems
    var gemPinkMat = mat(0xef6fa8); // wand gem (rose pink)

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var pr = new THREE.Group();

    // ---------- Legs (groups pivoted at the hip, y = 0.72) ----------
    // No feet: the princess hops in the game, so shoes were removed and
    // the gown hem closes at ground level (y 0.00), hiding the legs
    // entirely. The groups stay (with thigh + calf) so hop animation
    // pivots and preview/game code keep working.
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.13 * side, 0.72, 0);
      pr.add(leg);
      add(leg, new THREE.BoxGeometry(0.14, 0.34, 0.15), dressDark, 0, -0.17, 0);
      add(leg, new THREE.BoxGeometry(0.13, 0.32, 0.14), skinMat, 0, -0.48, 0);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Ball gown skirt ----------
    // Main flare: waist 0.97 down to hem 0.00 (ground level) so no legs
    // or feet show below it. Hem band moved down to sit at the new hem.
    add(pr, new THREE.CylinderGeometry(0.30, 0.62, 0.97, 12), dressMat, 0, 0.485, 0);
    // Hem band: wider than the skirt at its own heights, so it sits
    // proud all the way round instead of sharing a face plane.
    add(pr, new THREE.CylinderGeometry(0.62, 0.66, 0.14, 12), dressDark, 0, 0.09, 0);
    // Overskirt swag: a second, shorter flare riding proud of the main
    // skirt on the front (-Z) side, offset forward so it never sits
    // flush against the main cone.
    add(pr, new THREE.CylinderGeometry(0.26, 0.50, 0.52, 12), purpleMat, 0, 0.62, -0.045);
    // Skirt sparkles, dotted on the front of the main flare. Z values
    // re-seated to the lengthened flare so each sphere still kisses the
    // cone surface instead of floating off it.
    add(pr, new THREE.SphereGeometry(0.025, 5, 4), goldMat, -0.20, 0.42, -0.506);
    add(pr, new THREE.SphereGeometry(0.025, 5, 4), goldMat, 0.20, 0.42, -0.506);
    add(pr, new THREE.SphereGeometry(0.025, 5, 4), goldMat, 0, 0.30, -0.546);
    add(pr, new THREE.SphereGeometry(0.025, 5, 4), goldMat, -0.12, 0.66, -0.427);
    add(pr, new THREE.SphereGeometry(0.025, 5, 4), goldMat, 0.12, 0.66, -0.427);

    // ---------- Bodice (fitted, waist 0.95 to shoulders 1.42) ----------
    add(pr, new THREE.CylinderGeometry(0.26, 0.20, 0.47, 10), dressMat, 0, 1.185, 0);
    // Sweetheart neckline trim, proud of the bodice front.
    add(pr, new THREE.BoxGeometry(0.30, 0.05, 0.04), purpleMat, 0, 1.40, -0.26);
    add(pr, new THREE.BoxGeometry(0.10, 0.08, 0.04), purpleMat, -0.11, 1.36, -0.265);
    add(pr, new THREE.BoxGeometry(0.10, 0.08, 0.04), purpleMat, 0.11, 1.36, -0.265);
    // Waist sash + bow at the front.
    add(pr, new THREE.CylinderGeometry(0.215, 0.215, 0.09, 10), purpleDark, 0, 0.99, 0);
    add(pr, new THREE.BoxGeometry(0.10, 0.10, 0.05), purpleDark, -0.07, 0.99, -0.235);
    add(pr, new THREE.BoxGeometry(0.10, 0.10, 0.05), purpleDark, 0.07, 0.99, -0.235);
    add(pr, new THREE.BoxGeometry(0.05, 0.05, 0.06), goldMat, 0, 0.99, -0.245);
    add(pr, new THREE.BoxGeometry(0.03, 0.14, 0.03), purpleDark, -0.05, 0.90, -0.235);
    add(pr, new THREE.BoxGeometry(0.03, 0.14, 0.03), purpleDark, 0.05, 0.90, -0.235);
    // Neck + necklace.
    add(pr, new THREE.CylinderGeometry(0.07, 0.08, 0.10, 7), skinMat, 0, 1.45, 0);
    add(pr, new THREE.SphereGeometry(0.022, 5, 4), goldMat, -0.10, 1.40, -0.245);
    add(pr, new THREE.SphereGeometry(0.022, 5, 4), goldMat, -0.05, 1.375, -0.26);
    add(pr, new THREE.SphereGeometry(0.022, 5, 4), goldMat, 0.05, 1.375, -0.26);
    add(pr, new THREE.SphereGeometry(0.022, 5, 4), goldMat, 0.10, 1.40, -0.245);
    add(pr, new THREE.SphereGeometry(0.032, 5, 4), gemMat, 0, 1.35, -0.27);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.38) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.32 * side, 1.38, 0);
      pr.add(arm);
      // Puff sleeve.
      add(arm, new THREE.SphereGeometry(0.11, 7, 6), dressMat, 0, -0.02, 0);
      add(arm, new THREE.SphereGeometry(0.085, 7, 6), purpleMat, 0, -0.10, 0);
      // Upper arm (skin) + long white glove + hand.
      add(arm, new THREE.BoxGeometry(0.11, 0.20, 0.12), skinMat, 0, -0.20, 0);
      add(arm, new THREE.BoxGeometry(0.12, 0.26, 0.13), gloveMat, 0, -0.42, 0);
      // Glove cuff widened to 0.14 x 0.15 so it sits proud of the glove
      // above it (0.12 x 0.13) — audit catch: the old matching size
      // shared side and back planes and flickered at the wrist.
      add(arm, new THREE.BoxGeometry(0.14, 0.04, 0.15), gloveMat, 0, -0.55, -0.005);
      add(arm, new THREE.SphereGeometry(0.06, 6, 5), gloveMat, 0, -0.60, -0.01);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Wand (child of armR): a slim gold handle tipped with a rose-pink
    // gem — her own design, distinct from the Fairy's four-point star.
    // The wand group sits at the FRONT of the fist (hand sphere centre
    // (0, -0.60, -0.01), r 0.06, so z -0.06 is still inside it) and is
    // pitched forward (rotation.x past vertical, the Fairy wand
    // precedent) so the gem points out in front of her and slightly
    // up, held out over the gown instead of hanging into it. Gripping
    // at the fist's front buys the gem its clearance from the skirt
    // cone — centred in the fist it skimmed the flare. The handle's
    // top end stays buried in the fist (no pommel — at this hand
    // height a pommel ball would sit inside the gown flare), and the
    // collar seats the gem so its top vertex never floats clear of
    // the handle.
    var wand = new THREE.Group();
    wand.position.set(0, -0.60, -0.06);
    wand.rotation.x = Math.PI / 2 + 0.3;
    armR.add(wand);
    add(wand, new THREE.CylinderGeometry(0.016, 0.019, 0.24, 6), goldMat, 0, -0.09, 0);
    add(wand, new THREE.SphereGeometry(0.034, 6, 5), goldMat, 0, -0.225, 0);
    add(wand, new THREE.OctahedronGeometry(0.078), gemPinkMat, 0, -0.315, 0);

    // ---------- Head (group pivoted at the neck, y = 1.38) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.38, 0);
    pr.add(head);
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
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, -0.08, 0.22, -0.17);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, 0.08, 0.22, -0.17);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, -0.115, 0.07, -0.155);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, 0.115, 0.07, -0.155);
    add(faceNeutral, new THREE.BoxGeometry(0.10, 0.02, 0.02), darkMat, 0, 0.02, -0.16);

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
    seg(faceHappy, -0.118, 0.228, -0.042, 0.248, 0.02);
    seg(faceHappy, 0.042, 0.248, 0.118, 0.228, 0.02);
    seg(faceHappy, -0.075, 0.032, -0.038, 0.006, 0.022);
    seg(faceHappy, -0.038, 0.006, 0, -0.002, 0.022);
    seg(faceHappy, 0, -0.002, 0.038, 0.006, 0.022);
    seg(faceHappy, 0.038, 0.006, 0.075, 0.032, 0.022);

    // SAD — steep worried brows (inner ends high, outer ends dropped),
    // droopy sagging closed eyes, a downturned frown, and one pale-blue
    // tear under the left eye.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    seg(faceSad, -0.118, 0.206, -0.042, 0.258, 0.02);
    seg(faceSad, 0.042, 0.258, 0.118, 0.206, 0.02);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.036, 0.168, ex2, 0.146, 0.022);
      seg(faceSad, ex2, 0.146, ex2 + 0.036, 0.168, 0.022);
    });
    seg(faceSad, -0.069, 0, -0.035, 0.018, 0.022);
    seg(faceSad, -0.035, 0.018, 0, 0.024, 0.022);
    seg(faceSad, 0, 0.024, 0.035, 0.018, 0.022);
    seg(faceSad, 0.035, 0.018, 0.069, 0, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.072, -0.16, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, -0.17, 0.12, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, 0.17, 0.12, 0);
    // Earrings, proud of the ears.
    add(head, new THREE.SphereGeometry(0.025, 5, 4), goldMat, -0.20, 0.08, 0);
    add(head, new THREE.SphereGeometry(0.025, 5, 4), goldMat, 0.20, 0.08, 0);
    // Hair: cap over the top of the head, side locks, and a long back
    // slab reaching down past the shoulders (child of the head group,
    // so the whole hairstyle follows head turns).
    add(head, new THREE.BoxGeometry(0.34, 0.12, 0.32), hairMat, 0, 0.29, 0.005);
    // Front fringe widened to 0.36 and nudged to y 0.265: its old side
    // faces sat exactly on the hair cap's sides and its bottom exactly
    // on the cap's bottom plane, both flickering.
    add(head, new THREE.BoxGeometry(0.36, 0.06, 0.10), hairMat, 0, 0.265, -0.14);
    // Side locks pulled to z -0.03: their old back faces (0.03) sat
    // exactly on the ears' back faces and flickered.
    add(head, new THREE.BoxGeometry(0.06, 0.34, 0.10), hairMat, -0.185, 0.12, -0.03);
    add(head, new THREE.BoxGeometry(0.06, 0.34, 0.10), hairMat, 0.185, 0.12, -0.03);
    add(head, new THREE.BoxGeometry(0.07, 0.06, 0.11), hairDark, -0.185, -0.06, -0.02);
    add(head, new THREE.BoxGeometry(0.07, 0.06, 0.11), hairDark, 0.185, -0.06, -0.02);
    // Back hair slab widened to 0.34 so its side faces sit proud of the
    // skull sides (0.32) — audit catch. The dark end piece below it
    // widened to 0.36 in turn so it stays proud of the slab.
    add(head, new THREE.BoxGeometry(0.34, 0.62, 0.08), hairMat, 0, -0.18, 0.175);
    add(head, new THREE.BoxGeometry(0.36, 0.08, 0.10), hairDark, 0, -0.50, 0.175);

    // ---------- Tiara (child of head, follows head turns) ----------
    var tiara = new THREE.Group();
    tiara.position.set(0, 0.35, -0.01);
    head.add(tiara);
    add(tiara, new THREE.CylinderGeometry(0.17, 0.18, 0.05, 10), goldMat, 0, 0, 0);
    add(tiara, new THREE.ConeGeometry(0.045, 0.11, 4), goldMat, -0.11, 0.075, 0);
    add(tiara, new THREE.ConeGeometry(0.045, 0.09, 4), goldMat, -0.055, 0.065, 0);
    add(tiara, new THREE.ConeGeometry(0.055, 0.14, 4), goldMat, 0, 0.09, 0);
    add(tiara, new THREE.ConeGeometry(0.045, 0.09, 4), goldMat, 0.055, 0.065, 0);
    add(tiara, new THREE.ConeGeometry(0.045, 0.11, 4), goldMat, 0.11, 0.075, 0);
    add(tiara, new THREE.SphereGeometry(0.028, 5, 4), gemMat, 0, 0.10, -0.15);
    add(tiara, new THREE.SphereGeometry(0.022, 5, 4), gemMat, -0.11, 0.03, -0.15);
    add(tiara, new THREE.SphereGeometry(0.022, 5, 4), gemMat, 0.11, 0.03, -0.15);

    pr.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      tiara: tiara,
      wand: wand
    };
    pr.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    pr.userData.setFaceplate = setFaceplate;
    return pr;
  }

  return { buildPrincess: buildPrincess };
}));
