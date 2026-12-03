// Knight player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the other Trivia Party character models:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var knight = buildKnight(THREE);
//   scene.add(knight);
// Node:
//   var buildKnight = require('./knight_model').buildKnight;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated groups
// are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip), userData.plume.
// The shield is a child of armL and the sword is a child of armR, so
// both follow their arms. The plume is a child of the head group.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildKnight = factory().buildKnight;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildKnight(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var steelMat = mat(0xb8bfc7);   // polished plate
    var steelDark = mat(0x7d858f);  // shaded plate and joints
    var steelDeep = mat(0x545d66);  // boots, visor recesses
    var clothMat = mat(0x9e2f35);    // plume and shield field
    var clothDark = mat(0x6e1f27);   // plume shading
    var goldMat = mat(0xe0aa2e);    // trim and sword fittings
    var leatherMat = mat(0x5d4028);  // belt and sword grip
    var darkMat = mat(0x1d2126);    // visor slits

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var knight = new THREE.Group();

    // ---------- Armoured legs (groups pivoted at the hip, y = 0.88) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.145 * side, 0.88, 0);
      knight.add(leg);
      add(leg, new THREE.BoxGeometry(0.20, 0.34, 0.21), steelMat, 0, -0.17, 0);
      add(leg, new THREE.BoxGeometry(0.215, 0.06, 0.225), steelDark, 0, -0.365, 0);
      add(leg, new THREE.BoxGeometry(0.185, 0.31, 0.195), steelMat, 0, -0.535, 0);
      add(leg, new THREE.BoxGeometry(0.205, 0.13, 0.235), steelDeep, 0, -0.735, -0.01);
      add(leg, new THREE.BoxGeometry(0.215, 0.115, 0.345), steelDeep, 0, -0.815, -0.045);
      add(leg, new THREE.BoxGeometry(0.225, 0.05, 0.365), steelDark, 0, -0.855, -0.045);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Pelvis, tassets and breastplate ----------
    // The pelvis sits 0.01 clear above the thigh tops, the front tassets
    // hang 0.012 clear in front of the pelvis face, and the side tassets
    // sit proud of the thigh fronts: at the original offsets the tasset
    // side faces shared the pelvis's exact side plane (x = +/-0.20) and
    // the stack shimmered at the hips/groin.
    add(knight, new THREE.BoxGeometry(0.40, 0.20, 0.28), steelDark, 0, 0.99, 0);
    add(knight, new THREE.BoxGeometry(0.19, 0.16, 0.032), steelMat, -0.105, 0.875, -0.168);
    add(knight, new THREE.BoxGeometry(0.19, 0.16, 0.032), steelMat, 0.105, 0.875, -0.168);
    add(knight, new THREE.BoxGeometry(0.032, 0.16, 0.20), steelMat, -0.208, 0.875, -0.02);
    add(knight, new THREE.BoxGeometry(0.032, 0.16, 0.20), steelMat, 0.208, 0.875, -0.02);
    // Main breastplate with a subtle central ridge and a red cross.
    add(knight, new THREE.BoxGeometry(0.62, 0.50, 0.36), steelMat, 0, 1.325, 0);
    add(knight, new THREE.BoxGeometry(0.045, 0.43, 0.030), steelDark, 0, 1.325, -0.188);
    add(knight, new THREE.BoxGeometry(0.070, 0.25, 0.026), clothMat, 0, 1.365, -0.198);
    add(knight, new THREE.BoxGeometry(0.20, 0.070, 0.026), clothMat, 0, 1.395, -0.202);
    // Waist belt and gold buckle, both proud of the armour.
    add(knight, new THREE.BoxGeometry(0.64, 0.065, 0.375), leatherMat, 0, 1.095, 0);
    add(knight, new THREE.BoxGeometry(0.10, 0.065, 0.028), goldMat, 0, 1.095, -0.195);
    // Shoulder gorget / neck ring.
    add(knight, new THREE.CylinderGeometry(0.165, 0.175, 0.09, 10), steelDark, 0, 1.575, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.50) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.355 * side, 1.50, 0);
      knight.add(arm);
      // Rounded pauldron, represented by a flattened faceted sphere.
      add(arm, new THREE.SphereGeometry(0.135, 7, 6), steelMat, 0, -0.035, 0, 0, 0, 0, 1.08, 0.78, 1.08);
      add(arm, new THREE.BoxGeometry(0.165, 0.25, 0.175), steelMat, 0, -0.16, 0);
      add(arm, new THREE.BoxGeometry(0.175, 0.05, 0.185), steelDark, 0, -0.295, 0);
      add(arm, new THREE.BoxGeometry(0.15, 0.24, 0.16), steelMat, 0, -0.425, 0);
      add(arm, new THREE.BoxGeometry(0.17, 0.15, 0.18), steelDark, 0, -0.605, 0);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // ---------- Shield (child of armL, on its outer/front side) ----------
    var shield = new THREE.Group();
    shield.position.set(-0.13, -0.63, -0.055);
    shield.rotation.y = 0.10;
    armL.add(shield);
    add(shield, new THREE.BoxGeometry(0.46, 0.50, 0.05), steelDark, 0, 0.03, 0);
    // Bottom tapers: the diamond cross-section is baked into the
    // geometry (thetaStart = PI/4 puts flat faces front/back) instead
    // of rotating the mesh. The old build rotated a z-squashed mesh,
    // and three.js applies scale BEFORE rotation in the local matrix,
    // so the squash landed diagonally: the point came out sheared —
    // one front corner poked out at (0.2298, -0.2298) with no mirror
    // partner (lower-half mirror error 0.2049). Untwisted, the front
    // faces sit flat at z -0.0414 (steel) and -0.0483 (cloth, seated
    // at z -0.012 so it stays properly proud of the steel face
    // instead of ~0.001 off it and shimmering).
    add(shield, new THREE.CylinderGeometry(0.325, 0.025, 0.24, 4, 1, false, Math.PI / 4), steelDark, 0, -0.335, 0, 0, 0, 0, 1, 1, 0.18);
    add(shield, new THREE.BoxGeometry(0.40, 0.44, 0.058), clothMat, 0, 0.045, -0.006);
    add(shield, new THREE.CylinderGeometry(0.285, 0.022, 0.205, 4, 1, false, Math.PI / 4), clothMat, 0, -0.325, -0.012, 0, 0, 0, 1, 1, 0.18);
    add(shield, new THREE.BoxGeometry(0.075, 0.39, 0.026), goldMat, 0, -0.07, -0.042);
    add(shield, new THREE.BoxGeometry(0.29, 0.075, 0.026), goldMat, 0, 0.055, -0.046);
    add(shield, new THREE.SphereGeometry(0.045, 6, 5), steelMat, 0, -0.07, -0.052);

    // ---------- Sword (child of armR) ----------
    // The sword rides in a group pivoted at the grip and pitched
    // forward (rotation.x past vertical, the same held-up treatment
    // as the Pirate's cutlass) so the blade points up and out in
    // front of him instead of hanging point-down. Piece offsets
    // inside the group are the old arm-local positions relative to
    // the pivot, so the fittings keep their exact fit — including
    // the tip cone's y-spin, which aligns its faces with the blade.
    // (The tip used to carry a 0.785 z-spin on top of the flip, which
    // swung its apex ~46.5 degrees off the blade axis — the droop.)
    var sword = new THREE.Group();
    sword.position.set(0.005, -0.72, -0.010);
    sword.rotation.x = Math.PI / 2 + 0.3;
    armR.add(sword);
    add(sword, new THREE.CylinderGeometry(0.030, 0.034, 0.17, 7), leatherMat, 0, -0.015, 0, 0.08, 0, 0.03);
    add(sword, new THREE.SphereGeometry(0.044, 6, 5), goldMat, -0.002, 0.065, 0.002);
    add(sword, new THREE.BoxGeometry(0.215, 0.034, 0.058), goldMat, 0.003, -0.105, -0.006);
    add(sword, new THREE.BoxGeometry(0.034, 0.39, 0.084), steelMat, 0.007, -0.315, -0.014, 0.05, 0, 0.015);
    add(sword, new THREE.ConeGeometry(0.042, 0.105, 4), steelMat, 0.015, -0.558, -0.020, Math.PI + 0.05, Math.PI / 4, 0);

    // ---------- Helmet (head group pivoted at the neck, y = 1.56) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.56, 0);
    knight.add(head);
    add(head, new THREE.BoxGeometry(0.36, 0.34, 0.34), steelMat, 0, 0.14, 0);
    add(head, new THREE.CylinderGeometry(0.185, 0.195, 0.10, 10), steelMat, 0, 0.345, 0);
    // Brow and cheek plates sit proud of the helmet front.
    add(head, new THREE.BoxGeometry(0.30, 0.055, 0.028), steelDark, 0, 0.245, -0.178);
    add(head, new THREE.BoxGeometry(0.28, 0.10, 0.028), steelDark, 0, -0.015, -0.178);
    // Dark visor field with a cross-shaped breathing slit pattern.
    // ----- Face plates (snap-on expression groups; one visible at a time).
    // The knight has no face — his expression IS the visor slit pattern
    // on the dark field, so each plate carries its own field + slits.
    // seg(): a thin dark box stretched between two points (z = -0.202),
    // drawing the slits as arcs.
    function seg(parent, x1, y1, x2, y2, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.02, 0.02), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, -0.202, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original visor field and cross slits, unmoved, just
    // parented to the plate group instead of the head. Zero visual
    // change. (The nasal guard stays common to all plates.)
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    add(faceNeutral, new THREE.BoxGeometry(0.26, 0.17, 0.026), steelDeep, 0, 0.125, -0.184);
    add(faceNeutral, new THREE.BoxGeometry(0.028, 0.145, 0.030), darkMat, 0, 0.115, -0.194);
    add(faceNeutral, new THREE.BoxGeometry(0.028, 0.115, 0.030), darkMat, -0.072, 0.105, -0.194);
    add(faceNeutral, new THREE.BoxGeometry(0.028, 0.115, 0.030), darkMat, 0.072, 0.105, -0.194);
    add(faceNeutral, new THREE.BoxGeometry(0.225, 0.026, 0.030), darkMat, 0, 0.165, -0.198);

    // HAPPY — the side slits curve up into arcs (^^) on the field; the
    // top crossbar stays where it was.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    add(faceHappy, new THREE.BoxGeometry(0.26, 0.17, 0.026), steelDeep, 0, 0.125, -0.184);
    [-0.072, 0.072].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.037, 0.118, ex2, 0.148, 0.024);
      seg(faceHappy, ex2, 0.148, ex2 + 0.037, 0.118, 0.024);
    });
    add(faceHappy, new THREE.BoxGeometry(0.225, 0.026, 0.030), darkMat, 0, 0.165, -0.198);

    // SAD — the side slits droop (outer ends down) and the crossbar
    // drops low on the field, peeking out under the nasal guard.
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    add(faceSad, new THREE.BoxGeometry(0.26, 0.17, 0.026), steelDeep, 0, 0.125, -0.184);
    [-0.072, 0.072].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.037, 0.112, ex2, 0.138, 0.024);
      seg(faceSad, ex2, 0.138, ex2 + 0.037, 0.112, 0.024);
    });
    add(faceSad, new THREE.BoxGeometry(0.225, 0.026, 0.030), darkMat, 0, 0.055, -0.198);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    // Nasal guard over the visor's centre.
    add(head, new THREE.BoxGeometry(0.052, 0.19, 0.032), steelMat, 0, 0.045, -0.198);
    // Side helmet discs.
    add(head, new THREE.CylinderGeometry(0.075, 0.075, 0.028, 10), steelDark, -0.19, 0.14, 0, 0, 0, Math.PI / 2);
    add(head, new THREE.CylinderGeometry(0.075, 0.075, 0.028, 10), steelDark, 0.19, 0.14, 0, 0, 0, Math.PI / 2);

    // ---------- Plume (child of head, follows head turns) ----------
    var plume = new THREE.Group();
    plume.position.set(0, 0.40, 0.02);
    head.add(plume);
    add(plume, new THREE.BoxGeometry(0.075, 0.075, 0.30), clothDark, 0, 0.005, 0.03);
    add(plume, new THREE.SphereGeometry(0.062, 6, 5), clothMat, 0, 0.055, -0.105);
    add(plume, new THREE.SphereGeometry(0.068, 6, 5), clothMat, 0, 0.085, -0.025);
    add(plume, new THREE.SphereGeometry(0.066, 6, 5), clothDark, 0, 0.080, 0.060);
    add(plume, new THREE.SphereGeometry(0.060, 6, 5), clothMat, 0, 0.055, 0.145);
    add(plume, new THREE.SphereGeometry(0.052, 6, 5), clothDark, 0, 0.018, 0.220);
    add(plume, new THREE.SphereGeometry(0.043, 6, 5), clothMat, 0, -0.025, 0.275);

    knight.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      plume: plume,
      shield: shield
    };
    knight.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    knight.userData.setFaceplate = setFaceplate;
    return knight;
  }

  return { buildKnight: buildKnight };
}));
