// Pirate player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the other Trivia Party character models:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var pirate = buildPirate(THREE);
//   scene.add(pirate);
// Node:
//   var buildPirate = require('./pirate_model').buildPirate;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated groups
// are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip), userData.hat.
// The hook replaces the left hand and the cutlass is held in the right
// hand; both are children of their arm groups so they swing naturally.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildPirate = factory().buildPirate;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildPirate(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xc98a5b);    // sun-tanned skin
    var skinDark = mat(0xa96f45);   // shaded skin
    var shirtMat = mat(0xf0ead8);   // off-white shirt
    var stripeMat = mat(0xc93a32);  // red shirt stripes
    var coatMat = mat(0x71312d);    // deep red-brown coat
    var coatDark = mat(0x4e211f);   // coat shading and tails
    var pantsMat = mat(0x35424e);   // blue-grey trousers
    var bootMat = mat(0x2c211b);    // dark leather boot
    var woodMat = mat(0x8a6136);    // peg leg wood
    var woodDark = mat(0x654321);   // peg shading and grip
    var hatMat = mat(0x201a18);     // near-black tricorn
    var goldMat = mat(0xe3b93c);    // buckle and trim
    var steelMat = mat(0xb9c0c7);   // hook and cutlass blade
    var steelDark = mat(0x747d86);  // metal shading
    var hairMat = mat(0x2e2018);    // dark hair and beard
    var darkMat = mat(0x151515);    // eye, patch, mouth

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var pirate = new THREE.Group();

    // ---------- Legs (groups pivoted at the hip, y = 0.88) ----------
    // Left leg: trouser, leather cuff and a proper boot.
    function buildBootLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.14 * side, 0.88, 0);
      pirate.add(leg);
      add(leg, new THREE.BoxGeometry(0.19, 0.34, 0.20), pantsMat, 0, -0.17, 0);
      add(leg, new THREE.BoxGeometry(0.17, 0.30, 0.18), pantsMat, 0, -0.49, 0);
      add(leg, new THREE.BoxGeometry(0.20, 0.13, 0.21), bootMat, 0, -0.70, -0.01);
      add(leg, new THREE.BoxGeometry(0.21, 0.12, 0.34), bootMat, 0, -0.81, -0.045);
      add(leg, new THREE.BoxGeometry(0.22, 0.05, 0.36), coatDark, 0, -0.855, -0.045);
      return leg;
    }
    // Right leg: trouser thigh, wooden peg, metal ring and a rounded foot.
    function buildPegLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.14 * side, 0.88, 0);
      pirate.add(leg);
      add(leg, new THREE.BoxGeometry(0.19, 0.34, 0.20), pantsMat, 0, -0.17, 0);
      add(leg, new THREE.CylinderGeometry(0.088, 0.088, 0.10, 8), woodDark, 0, -0.37, 0);
      add(leg, new THREE.CylinderGeometry(0.058, 0.042, 0.43, 8), woodMat, 0, -0.60, 0);
      add(leg, new THREE.CylinderGeometry(0.066, 0.066, 0.035, 8), steelDark, 0, -0.46, 0);
      add(leg, new THREE.SphereGeometry(0.050, 7, 6), woodDark, 0, -0.830, 0);
      return leg;
    }
    var legL = buildBootLeg(-1);
    var legR = buildPegLeg(1);

    // ---------- Pelvis, coat and belt ----------
    add(pirate, new THREE.BoxGeometry(0.38, 0.20, 0.27), pantsMat, 0, 0.99, 0);
    add(pirate, new THREE.BoxGeometry(0.62, 0.50, 0.34), coatMat, 0, 1.32, 0);
    // Open coat fronts reveal the striped shirt in the centre. The coat
    // panels are proud of both the coat block and the shirt stripes.
    add(pirate, new THREE.BoxGeometry(0.14, 0.48, 0.030), coatDark, -0.205, 1.32, -0.181);
    add(pirate, new THREE.BoxGeometry(0.14, 0.48, 0.030), coatDark, 0.205, 1.32, -0.181);
    add(pirate, new THREE.BoxGeometry(0.30, 0.055, 0.022), stripeMat, 0, 1.475, -0.184);
    add(pirate, new THREE.BoxGeometry(0.30, 0.055, 0.022), shirtMat, 0, 1.405, -0.186);
    add(pirate, new THREE.BoxGeometry(0.30, 0.055, 0.022), stripeMat, 0, 1.335, -0.184);
    add(pirate, new THREE.BoxGeometry(0.30, 0.055, 0.022), shirtMat, 0, 1.265, -0.186);
    add(pirate, new THREE.BoxGeometry(0.30, 0.055, 0.022), stripeMat, 0, 1.195, -0.184);
    // Coat tails at the back, layered proud of the coat block.
    add(pirate, new THREE.BoxGeometry(0.17, 0.34, 0.035), coatDark, -0.14, 1.02, 0.184);
    add(pirate, new THREE.BoxGeometry(0.17, 0.38, 0.035), coatMat, 0.14, 1.00, 0.188);
    // Belt and buckle.
    add(pirate, new THREE.BoxGeometry(0.64, 0.075, 0.355), darkMat, 0, 1.095, 0);
    add(pirate, new THREE.BoxGeometry(0.11, 0.075, 0.028), goldMat, 0, 1.095, -0.188);
    add(pirate, new THREE.BoxGeometry(0.055, 0.035, 0.030), coatDark, 0, 1.095, -0.194);
    // Neck.
    add(pirate, new THREE.CylinderGeometry(0.085, 0.095, 0.11, 7), skinMat, 0, 1.60, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.50) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.355 * side, 1.50, 0);
      pirate.add(arm);
      add(arm, new THREE.BoxGeometry(0.17, 0.25, 0.18), coatMat, 0, -0.12, 0);
      add(arm, new THREE.BoxGeometry(0.18, 0.06, 0.19), coatDark, 0, -0.265, 0);
      add(arm, new THREE.BoxGeometry(0.145, 0.24, 0.15), shirtMat, 0, -0.40, 0);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Left hand is replaced by a steel hook. A short cuff and curved
    // torus make the silhouette unmistakable without a fragile thin mesh.
    add(armL, new THREE.CylinderGeometry(0.078, 0.086, 0.11, 8), steelDark, 0, -0.555, 0);
    add(armL, new THREE.TorusGeometry(0.083, 0.018, 6, 12, Math.PI * 1.38), steelMat,
      0, -0.665, -0.005, 0, 0, -0.55);
    add(armL, new THREE.ConeGeometry(0.020, 0.075, 6), steelMat, 0.071, -0.607, -0.005, 0, 0, -1.15);

    // Right hand + cutlass (children of armR). The fist is deliberately
    // ~0.01 proud of the forearm on every side: at the same 0.145 x 0.15
    // cross-section its faces sat exactly flush with the forearm's and
    // z-fought at the wrist. The blade likewise embeds ~0.02 into the
    // guard instead of ending flush against it, and the tip cone spins
    // around its own long axis (rotation.y) so its faces align with the
    // blade while its axis stays on the blade's axis — a z-spin tilted
    // the whole tip sideways.
    // The cutlass itself rides in a group pivoted at the grip and
    // pitched forward (rotation.x past vertical, the Fairy wand
    // precedent) so the blade is held UP and out in front of him
    // instead of hanging point-down at his side. Piece offsets inside
    // the group are the old arm-local positions relative to the pivot,
    // so the grip, guard and blade keep their exact fit.
    add(armR, new THREE.BoxGeometry(0.165, 0.14, 0.17), skinMat, 0, -0.575, 0);
    var cutlass = new THREE.Group();
    cutlass.position.set(0.002, -0.66, -0.008);
    cutlass.rotation.x = Math.PI / 2 + 0.3;
    armR.add(cutlass);
    add(cutlass, new THREE.CylinderGeometry(0.030, 0.034, 0.17, 7), woodDark, -0.002, -0.025, -0.002, 0.10, 0, 0.04);
    add(cutlass, new THREE.SphereGeometry(0.043, 6, 5), goldMat, 0.003, 0.035, -0.004);
    add(cutlass, new THREE.BoxGeometry(0.20, 0.032, 0.055), goldMat, 0.006, -0.095, -0.010);
    add(cutlass, new THREE.BoxGeometry(0.032, 0.43, 0.082), steelMat, 0.010, -0.305, -0.017, 0.06, 0, 0.02);
    add(cutlass, new THREE.ConeGeometry(0.041, 0.115, 4), steelMat, 0.015, -0.557, -0.032, Math.PI + 0.06, Math.PI / 4, 0);

    // ---------- Head (group pivoted at the neck, y = 1.58) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.58, 0);
    pirate.add(head);
    add(head, new THREE.BoxGeometry(0.32, 0.32, 0.30), skinMat, 0, 0.11, 0);
    add(head, new THREE.BoxGeometry(0.06, 0.075, 0.06), skinMat, 0, 0.075, -0.168);
    // ----- Face plates (snap-on expression groups; one visible at a time).
    // seg(): a thin dark box stretched between two points — draws the
    // arc eye on the face plane (z = -0.165) and the mouth on the
    // beard front (z = -0.195).
    function seg(parent, x1, y1, x2, y2, z, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.02, 0.02), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, z, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original face, parts unmoved, just parented to the
    // plate group instead of the head. Zero visual change. (The patch
    // and its straps stay common to all plates.)
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    // Visible right eye; the left eye is covered by the patch.
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, 0.082, 0.145, -0.158);
    add(head, new THREE.BoxGeometry(0.115, 0.095, 0.026), darkMat, -0.082, 0.145, -0.164);
    // Patch straps: one diagonal across the face and one around the side.
    add(head, new THREE.BoxGeometry(0.36, 0.026, 0.018), darkMat, 0, 0.205, -0.158, 0, 0, 0.48);
    add(head, new THREE.BoxGeometry(0.018, 0.026, 0.31), darkMat, -0.168, 0.205, 0, 0.48, 0, 0);
    // Mouth and a short, chunky beard.
    add(faceNeutral, new THREE.BoxGeometry(0.085, 0.020, 0.018), darkMat, 0.015, 0.005, -0.158);

    // HAPPY — the one visible eye closed in an arc, and a wide grin
    // drawn on the beard.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    seg(faceHappy, 0.045, 0.133, 0.082, 0.167, -0.165, 0.022);
    seg(faceHappy, 0.082, 0.167, 0.119, 0.133, -0.165, 0.022);
    seg(faceHappy, -0.065, -0.006, -0.028, -0.03, -0.195, 0.022);
    seg(faceHappy, -0.028, -0.03, 0.012, -0.038, -0.195, 0.022);
    seg(faceHappy, 0.012, -0.038, 0.052, -0.03, -0.195, 0.022);
    seg(faceHappy, 0.052, -0.03, 0.088, -0.006, -0.195, 0.022);

    // SAD — the visible eye sagging closed, a frown on the beard, and
    // one pale-blue tear under the visible eye.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    seg(faceSad, 0.046, 0.153, 0.082, 0.131, -0.165, 0.022);
    seg(faceSad, 0.082, 0.131, 0.118, 0.153, -0.165, 0.022);
    seg(faceSad, -0.058, -0.046, -0.024, -0.028, -0.195, 0.022);
    seg(faceSad, -0.024, -0.028, 0.012, -0.021, -0.195, 0.022);
    seg(faceSad, 0.012, -0.021, 0.048, -0.028, -0.195, 0.022);
    seg(faceSad, 0.048, -0.028, 0.082, -0.046, -0.195, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, 0.09, 0.058, -0.168, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.27, 0.13, 0.055), hairMat, 0, -0.045, -0.158);
    add(head, new THREE.BoxGeometry(0.09, 0.15, 0.05), hairMat, -0.135, 0.015, -0.148, 0, 0, 0.13);
    add(head, new THREE.BoxGeometry(0.09, 0.15, 0.05), hairMat, 0.135, 0.015, -0.148, 0, 0, -0.13);
    // Ears and dark side hair.
    add(head, new THREE.BoxGeometry(0.04, 0.085, 0.06), skinDark, -0.172, 0.11, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.085, 0.06), skinDark, 0.172, 0.11, 0);
    add(head, new THREE.BoxGeometry(0.05, 0.25, 0.25), hairMat, -0.178, 0.13, 0.01);
    add(head, new THREE.BoxGeometry(0.05, 0.25, 0.25), hairMat, 0.178, 0.13, 0.01);
    add(head, new THREE.BoxGeometry(0.33, 0.30, 0.06), hairMat, 0, 0.08, 0.168);

    // ---------- Tricorn hat (child of head) ----------
    var hat = new THREE.Group();
    hat.position.set(0, 0.285, 0.005);
    head.add(hat);
    // Three-sided brim reads as a tricorn from above and at game scale.
    add(hat, new THREE.CylinderGeometry(0.355, 0.355, 0.035, 3), hatMat, 0, 0, 0, 0, 0.52, 0);
    add(hat, new THREE.BoxGeometry(0.29, 0.15, 0.26), hatMat, 0, 0.075, 0.005);
    // Folded brim wings, proud of the crown and angled upward.
    add(hat, new THREE.BoxGeometry(0.27, 0.035, 0.17), hatMat, -0.19, 0.045, 0.015, 0, 0, 0.38);
    add(hat, new THREE.BoxGeometry(0.27, 0.035, 0.17), hatMat, 0.19, 0.045, 0.015, 0, 0, -0.38);
    add(hat, new THREE.BoxGeometry(0.28, 0.035, 0.16), hatMat, 0, 0.045, -0.165, -0.38, 0, 0);
    // Small skull badge on the front fold.
    add(hat, new THREE.SphereGeometry(0.038, 6, 5), shirtMat, 0, 0.055, -0.252);
    add(hat, new THREE.BoxGeometry(0.105, 0.018, 0.018), shirtMat, 0, 0.018, -0.246, 0, 0, 0.55);
    add(hat, new THREE.BoxGeometry(0.105, 0.018, 0.018), shirtMat, 0, 0.018, -0.246, 0, 0, -0.55);

    pirate.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      hat: hat
    };
    pirate.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    pirate.userData.setFaceplate = setFaceplate;
    return pirate;
  }

  return { buildPirate: buildPirate };
}));
