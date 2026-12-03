// Alien player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the other Trivia Party character models:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var alien = buildAlien(THREE);
//   scene.add(alien);
// Node:
//   var buildAlien = require('./alien_model').buildAlien;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated groups
// are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip).
// The oversized head and both antennae live in the head group, so the
// whole expression follows head turns.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildAlien = factory().buildAlien;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildAlien(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0x63c96b);    // bright alien green
    var skinDark = mat(0x439e4e);   // green shading
    var suitMat = mat(0x5367a6);    // blue-violet suit
    var suitDark = mat(0x35456f);   // suit shading and boots
    var silverMat = mat(0xc7ccd4);  // collar, panel, belt
    var tealMat = mat(0x43d6c2);    // suit lights and antenna bulbs
    var yellowMat = mat(0xf5d84c);   // secondary light
    var darkMat = mat(0x101216);    // huge eyes and mouth
    var whiteMat = mat(0xffffff);   // eye glints

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var alien = new THREE.Group();

    // ---------- Short legs (groups pivoted at the hip, y = 0.62) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.115 * side, 0.62, 0);
      alien.add(leg);
      add(leg, new THREE.BoxGeometry(0.145, 0.22, 0.15), suitDark, 0, -0.11, 0);
      add(leg, new THREE.BoxGeometry(0.155, 0.05, 0.16), silverMat, 0, -0.235, 0);
      add(leg, new THREE.BoxGeometry(0.125, 0.21, 0.13), skinMat, 0, -0.365, 0);
      add(leg, new THREE.BoxGeometry(0.165, 0.115, 0.26), suitDark, 0, -0.505, -0.035);
      add(leg, new THREE.BoxGeometry(0.175, 0.045, 0.28), suitMat, 0, -0.598, -0.035);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Small suited body ----------
    add(alien, new THREE.BoxGeometry(0.35, 0.18, 0.26), suitDark, 0, 0.715, 0);
    add(alien, new THREE.BoxGeometry(0.49, 0.42, 0.31), suitMat, 0, 0.995, 0);
    // Silver collar and belt, each proud of the suit.
    add(alien, new THREE.CylinderGeometry(0.145, 0.155, 0.075, 9), silverMat, 0, 1.215, 0);
    add(alien, new THREE.BoxGeometry(0.505, 0.055, 0.325), suitDark, 0, 0.815, 0);
    add(alien, new THREE.BoxGeometry(0.085, 0.045, 0.026), silverMat, 0, 0.815, -0.168);
    // Chest control panel and three friendly status lights.
    add(alien, new THREE.BoxGeometry(0.26, 0.19, 0.032), silverMat, 0, 1.015, -0.168);
    add(alien, new THREE.SphereGeometry(0.028, 6, 5), tealMat, -0.07, 1.045, -0.19);
    add(alien, new THREE.SphereGeometry(0.028, 6, 5), yellowMat, 0.07, 1.045, -0.19);
    add(alien, new THREE.BoxGeometry(0.13, 0.035, 0.026), suitDark, 0, 0.965, -0.19);
    // Back panel, proud of the suit's rear face.
    add(alien, new THREE.BoxGeometry(0.28, 0.24, 0.032), suitDark, 0, 1.01, 0.168);
    add(alien, new THREE.SphereGeometry(0.032, 6, 5), tealMat, 0, 1.03, 0.19);

    // ---------- Thin arms (groups pivoted at the shoulder, y = 1.13) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.285 * side, 1.13, 0);
      alien.add(arm);
      add(arm, new THREE.SphereGeometry(0.082, 6, 5), suitMat, 0, -0.025, 0);
      add(arm, new THREE.BoxGeometry(0.09, 0.24, 0.095), skinMat, 0, -0.145, 0);
      add(arm, new THREE.BoxGeometry(0.082, 0.22, 0.088), skinMat, 0, -0.355, 0);
      // Rounded palm, then exactly three slim fingers.
      add(arm, new THREE.SphereGeometry(0.068, 6, 5), skinDark, 0, -0.50, -0.005);
      add(arm, new THREE.BoxGeometry(0.026, 0.105, 0.028), skinMat, -0.043, -0.585, -0.008);
      add(arm, new THREE.BoxGeometry(0.026, 0.115, 0.028), skinMat, 0, -0.59, -0.012);
      add(arm, new THREE.BoxGeometry(0.026, 0.105, 0.028), skinMat, 0.043, -0.585, -0.008);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // ---------- Oversized head (group pivoted at the neck, y = 1.20) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.20, 0);
    alien.add(head);
    // Main cranium: a faceted sphere stretched taller and wider than the
    // body. The smaller lower sphere gives it a tapered alien jaw.
    add(head, new THREE.SphereGeometry(0.335, 8, 7), skinMat, 0, 0.29, 0, 0, 0, 0, 1.06, 1.18, 0.94);
    add(head, new THREE.SphereGeometry(0.225, 7, 6), skinMat, 0, 0.015, -0.015, 0, 0, 0, 0.92, 0.72, 0.82);
    // Cheek shading low on each side, proud of the cranium.
    add(head, new THREE.SphereGeometry(0.055, 6, 5), skinDark, -0.225, 0.055, -0.185);
    add(head, new THREE.SphereGeometry(0.055, 6, 5), skinDark, 0.225, 0.055, -0.185);
    // Huge tilted black eyes, with tiny white glints.
    // ----- Face plates (snap-on expression groups; one visible at a time).
    // seg(): a thick dark box stretched between two points on the
    // cranium surface — draws the big arc eyes and the frown (the
    // nostrils and cheek shading stay common to all plates).
    function seg(parent, x1, y1, x2, y2, z, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.03, 0.03), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, z, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original face, parts unmoved, just parented to the
    // plate group instead of the head. Zero visual change.
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    add(faceNeutral, new THREE.SphereGeometry(0.088, 7, 6), darkMat, -0.128, 0.305, -0.273, 0, 0, -0.28, 0.92, 1.38, 0.42);
    add(faceNeutral, new THREE.SphereGeometry(0.088, 7, 6), darkMat, 0.128, 0.305, -0.273, 0, 0, 0.28, 0.92, 1.38, 0.42);
    add(faceNeutral, new THREE.SphereGeometry(0.014, 5, 4), whiteMat, -0.155, 0.365, -0.315);
    add(faceNeutral, new THREE.SphereGeometry(0.014, 5, 4), whiteMat, 0.101, 0.365, -0.315);
    // Two nostril dots and a small, flat mouth.
    add(head, new THREE.SphereGeometry(0.011, 5, 4), skinDark, -0.026, 0.085, -0.302);
    add(head, new THREE.SphereGeometry(0.011, 5, 4), skinDark, 0.026, 0.085, -0.302);
    add(faceNeutral, new THREE.BoxGeometry(0.085, 0.016, 0.018), darkMat, 0, 0.018, -0.292);

    // HAPPY — the huge eyes close into big arcs and the mouth opens
    // into a wide dark oval grin.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    seg(faceHappy, -0.203, 0.272, -0.128, 0.348, -0.315, 0.03);
    seg(faceHappy, -0.128, 0.348, -0.053, 0.272, -0.315, 0.03);
    seg(faceHappy, 0.053, 0.272, 0.128, 0.348, -0.315, 0.03);
    seg(faceHappy, 0.128, 0.348, 0.203, 0.272, -0.315, 0.03);
    add(faceHappy, new THREE.SphereGeometry(0.052, 7, 6), darkMat, 0, 0.002, -0.298, 0, 0, 0, 1.35, 1.1, 0.4);

    // SAD — the eye ovals flattened and tilted hard (droopy), a small
    // downturned frown, and one pale-blue tear.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    add(faceSad, new THREE.SphereGeometry(0.088, 7, 6), darkMat, -0.128, 0.29, -0.273, 0, 0, 0.55, 0.92, 0.68, 0.42);
    add(faceSad, new THREE.SphereGeometry(0.088, 7, 6), darkMat, 0.128, 0.29, -0.273, 0, 0, -0.55, 0.92, 0.68, 0.42);
    seg(faceSad, -0.062, 0.028, -0.031, 0.044, -0.305, 0.02);
    seg(faceSad, -0.031, 0.044, 0, 0.05, -0.305, 0.02);
    seg(faceSad, 0, 0.05, 0.031, 0.044, -0.305, 0.02);
    seg(faceSad, 0.031, 0.044, 0.062, 0.028, -0.305, 0.02);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.148, 0.135, -0.30, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    // Small side ears / hearing discs.
    add(head, new THREE.CylinderGeometry(0.052, 0.052, 0.026, 8), skinDark, -0.335, 0.17, 0.01, 0, 0, Math.PI / 2);
    add(head, new THREE.CylinderGeometry(0.052, 0.052, 0.026, 8), skinDark, 0.335, 0.17, 0.01, 0, 0, Math.PI / 2);

    // ---------- Antennae (children of head) ----------
    function buildAntenna(side) {
      var antenna = new THREE.Group();
      antenna.position.set(0.145 * side, 0.625, 0.01);
      antenna.rotation.z = -0.24 * side;
      head.add(antenna);
      add(antenna, new THREE.CylinderGeometry(0.013, 0.017, 0.25, 6), skinDark, 0, 0.115, 0);
      add(antenna, new THREE.SphereGeometry(0.047, 7, 6), tealMat, 0, 0.265, 0);
      add(antenna, new THREE.SphereGeometry(0.016, 5, 4), whiteMat, -0.014 * side, 0.285, -0.038);
      return antenna;
    }
    var antennaL = buildAntenna(-1);
    var antennaR = buildAntenna(1);

    alien.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      antennaL: antennaL,
      antennaR: antennaR
    };
    alien.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    alien.userData.setFaceplate = setFaceplate;
    return alien;
  }

  return { buildAlien: buildAlien };
}));
