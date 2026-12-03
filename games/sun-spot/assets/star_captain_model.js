// Star Captain player character — chunky low-poly, flat-shaded,
// code-built. Same visual language as the other Trivia Party character
// models: faceted geometry, simple flat materials, no textures, no
// external assets.
//
// Look: an original cosmic superhero in the classic archetype mould —
// a GOLD helmet with a navy star crest on the brow, a navy suit, a big
// GOLD starburst emblem on the chest, gold belt, cuffs and boots, and
// a navy cape with gold trim clasped at his shoulders. He does not
// walk: he hovers in a relaxed hero pose, arms akimbo (bent at real
// elbows, hands resting on his hips) and legs trailing back just
// slightly behind the hover line.
//
// Usage (browser, after THREE is loaded):
//   var capt = buildStarCaptain(THREE);
//   scene.add(capt);
// Node:
//   var buildStarCaptain = require('./star_captain_model').buildStarCaptain;
//
// Conventions: forward is -Z. Star Captain is a FLOATER like the
// Ghost — he has no walk cycle, so the whole hero lives inside
// userData.body (a Group) and userData.body is what drivers check to
// classify him as a floater (figure-8 hover sway). His trailing boots
// hover around y = 0.33 and his helmet tops out at ~2.0, in the
// Ghost's hover band. userData also exposes head, armL, armR, foreL,
// foreR, legL and legR (posed groups, children of body) for future
// animation.
//
// Pose notes (measured, not eyeballed): each leg group is pitched with
// rotation.x = -0.23 rad, which swings the boots BACK (+Z) — the
// measured foot-centre sweep is ~11° from vertical, a slight trail,
// not a sweep. (A positive rotation.x here pitches the feet FORWARD,
// which is exactly the fault this model replaces.) The arms are
// two-segment: the shoulder group angles the upper arm out and down,
// an elbow group bends the forearm back in (~102° at the elbow), and
// the fist lands on the hip line at about (±0.27, 1.20).
//
// NOTE on coplanar faces: every piece is deliberately offset slightly
// proud of its neighbours. No two meshes share an exact face plane —
// the starburst rays sit at staggered depths so they never z-fight
// each other or the chest plate behind them.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildStarCaptain = factory().buildStarCaptain;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildStarCaptain(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var suitMat = mat(0x1e2c52);   // navy suit
    var suitDark = mat(0x141f3d);  // navy shading, chest plate
    var goldMat = mat(0xf0b429);   // helmet, starburst, belt, cuffs, boots
    var goldDark = mat(0xc78f1d);  // gold shading
    var skinMat = mat(0xd9a066);   // warm skin
    var darkMat = mat(0x101018);   // eyes, brows, mouth

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    // A flat starburst emblem: thin gold rays fanned around a centre
    // disc, built in the XY plane facing -Z. `rays` is a list of
    // [angleDegFromUp, length, centreDistance]; ray depths stagger by
    // index so neighbouring pieces never share a face plane.
    function buildStarburst(rays, discR, material) {
      var star = new THREE.Group();
      for (var i = 0; i < rays.length; i++) {
        var a = rays[i][0] * Math.PI / 180;
        var len = rays[i][1], d = rays[i][2];
        add(star, new THREE.BoxGeometry(0.05, len, 0.024), material,
          Math.sin(a) * d, Math.cos(a) * d, -0.004 * i, 0, 0, -a);
      }
      add(star, new THREE.CylinderGeometry(discR, discR, 0.028, 10), material,
        0, 0, -0.004 * rays.length, Math.PI / 2, 0, 0);
      return star;
    }

    var capt = new THREE.Group();

    // Body group: contains the whole hero, so bobbing/swaying this
    // group moves everything (suit, helmet, posed arms) together —
    // the Ghost's floater contract.
    var body = new THREE.Group();
    capt.add(body);

    // ---------- Legs trailing back slightly (pivots at the hip, y = 1.10) ----------
    // rotation.x = -0.23 rad pitches the whole leg BACK: the boots
    // trail behind the hover line instead of dangling or sweeping
    // forward. The boot foot is a child of the leg, so it trails with
    // the leg.
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.105 * side, 1.10, 0.01);
      leg.rotation.x = -0.23;
      body.add(leg);
      add(leg, new THREE.BoxGeometry(0.17, 0.34, 0.19), suitMat, 0, -0.17, 0);
      add(leg, new THREE.BoxGeometry(0.15, 0.30, 0.17), suitMat, 0, -0.47, 0);
      // Gold boot: shaft and foot, tip bottoming out around y = 0.33.
      add(leg, new THREE.BoxGeometry(0.165, 0.16, 0.185), goldMat, 0, -0.665, -0.005);
      add(leg, new THREE.BoxGeometry(0.155, 0.09, 0.26), goldDark, 0, -0.735, -0.03);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Pelvis, torso, belt and starburst ----------
    add(body, new THREE.BoxGeometry(0.40, 0.20, 0.28), suitMat, 0, 1.16, 0);
    add(body, new THREE.BoxGeometry(0.56, 0.52, 0.34), suitMat, 0, 1.40, 0);
    // Slight chest plate, proud of the torso front and sides.
    add(body, new THREE.BoxGeometry(0.50, 0.30, 0.355), suitDark, 0, 1.475, -0.004);
    // Gold belt and buckle.
    add(body, new THREE.BoxGeometry(0.575, 0.085, 0.355), goldMat, 0, 1.075, 0);
    add(body, new THREE.BoxGeometry(0.10, 0.09, 0.028), goldDark, 0, 1.075, -0.183);
    // Gold starburst emblem on the chest, proud of the chest plate
    // (plate front z ≈ -0.182; the star group sits at z = -0.196).
    // The rays are sized to stay ON the plate (y 1.325-1.625): a longer
    // up-ray would climb off the plate and stripe the neck and chin.
    var chestStar = buildStarburst([
      [0, 0.18, 0.05], [180, 0.18, 0.05], [90, 0.22, 0.07], [-90, 0.22, 0.07],
      [45, 0.13, 0.05], [-45, 0.13, 0.05], [135, 0.13, 0.05], [-135, 0.13, 0.05]
    ], 0.050, goldMat);
    chestStar.position.set(0, 1.47, -0.196);
    body.add(chestStar);
    // Neck.
    add(body, new THREE.CylinderGeometry(0.075, 0.085, 0.10, 7), skinMat, 0, 1.685, 0);
    // Gold shoulder caps.
    add(body, new THREE.SphereGeometry(0.095, 7, 6), goldMat, -0.295, 1.615, 0, 0, 0, 0, 1, 0.72, 1);
    add(body, new THREE.SphereGeometry(0.095, 7, 6), goldMat, 0.295, 1.615, 0, 0, 0, 0, 1, 0.72, 1);

    // ---------- Cape (child of body, drapes behind: +Z) ----------
    // Two navy panels flaring gently backward, gold clasps at the
    // shoulders and a gold trim strip along the bottom edge. The
    // panels hang behind the torso (its back is z ≈ 0.18) and flare
    // back over the trailing legs; panel front faces stay at
    // z ≥ ~0.20 up high and z ≥ ~0.36 at the hem, so the cape clears
    // the akimbo arms (elbows out at ±0.53, z within ±0.09), the
    // torso, and the trailing boots (backs reach z ≈ 0.29) — all
    // verified by a numeric clearance audit over the sway cycle.
    var cape = new THREE.Group();
    body.add(cape);
    add(cape, new THREE.SphereGeometry(0.048, 7, 6), goldMat, -0.265, 1.585, 0.198);
    add(cape, new THREE.SphereGeometry(0.048, 7, 6), goldMat, 0.265, 1.585, 0.198);
    var capeTop = new THREE.Group();
    capeTop.position.set(0, 1.335, 0.248);
    capeTop.rotation.x = -0.10;
    cape.add(capeTop);
    add(capeTop, new THREE.BoxGeometry(0.60, 0.62, 0.034), suitMat, 0, 0, 0);
    var capeLow = new THREE.Group();
    capeLow.position.set(0, 0.725, 0.338);
    capeLow.rotation.x = -0.24;
    cape.add(capeLow);
    add(capeLow, new THREE.BoxGeometry(0.68, 0.62, 0.034), suitMat, 0, 0, 0);
    add(capeLow, new THREE.BoxGeometry(0.68, 0.055, 0.040), goldMat, 0, -0.298, -0.002);

    // ---------- Arms akimbo (shoulder pivots at y = 1.56) ----------
    // Two segments per arm. The shoulder group pitches the upper arm
    // out and down (rotation.z = side * 0.80, ~46°). The elbow group
    // bends the forearm back in toward the body (a further
    // -side * 1.78 rad), so the fist lands on the hip at about
    // (±0.27, 1.20) — hands on hips, elbows out.
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.335 * side, 1.56, 0);
      arm.rotation.z = side * 0.80;
      body.add(arm);
      // Upper arm (navy).
      add(arm, new THREE.BoxGeometry(0.155, 0.27, 0.165), suitMat, 0, -0.135, 0);
      // Elbow group at the end of the upper arm.
      var fore = new THREE.Group();
      fore.position.set(0, -0.27, 0);
      fore.rotation.z = -side * 1.78;
      arm.add(fore);
      // Forearm (navy), gold cuff at the wrist, then the fist.
      add(fore, new THREE.BoxGeometry(0.135, 0.25, 0.145), suitMat, 0, -0.115, 0);
      add(fore, new THREE.BoxGeometry(0.155, 0.07, 0.165), goldMat, 0, -0.245, 0);
      add(fore, new THREE.SphereGeometry(0.082, 6, 5), skinMat, 0, -0.315, -0.005);
      return { arm: arm, fore: fore };
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // ---------- Head (group pivoted at the neck, y = 1.64) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.64, 0);
    body.add(head);
    add(head, new THREE.BoxGeometry(0.32, 0.32, 0.30), skinMat, 0, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.06, 0.08, 0.06), skinMat, 0, 0.08, -0.17);
    // Determined eyes under angled hero brows.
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
    add(faceNeutral, new THREE.SphereGeometry(0.027, 6, 5), darkMat, -0.08, 0.135, -0.16);
    add(faceNeutral, new THREE.SphereGeometry(0.027, 6, 5), darkMat, 0.08, 0.135, -0.16);
    add(faceNeutral, new THREE.BoxGeometry(0.085, 0.024, 0.02), darkMat, -0.082, 0.185, -0.162, 0, 0, -0.28);
    add(faceNeutral, new THREE.BoxGeometry(0.085, 0.024, 0.02), darkMat, 0.082, 0.185, -0.162, 0, 0, 0.28);
    // Set jaw-line mouth.
    add(faceNeutral, new THREE.BoxGeometry(0.09, 0.02, 0.02), darkMat, 0, 0.005, -0.16);

    // HAPPY — closed arc eyes, the hero brows relaxed up and levelled,
    // and a confident upturned smile.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.037, 0.123, ex2, 0.157, 0.022);
      seg(faceHappy, ex2, 0.157, ex2 + 0.037, 0.123, 0.022);
    });
    add(faceHappy, new THREE.BoxGeometry(0.085, 0.024, 0.02), darkMat, -0.082, 0.198, -0.162, 0, 0, 0.12);
    add(faceHappy, new THREE.BoxGeometry(0.085, 0.024, 0.02), darkMat, 0.082, 0.198, -0.162, 0, 0, -0.12);
    seg(faceHappy, -0.07, 0.017, -0.036, -0.009, 0.022);
    seg(faceHappy, -0.036, -0.009, 0, -0.017, 0.022);
    seg(faceHappy, 0, -0.017, 0.036, -0.009, 0.022);
    seg(faceHappy, 0.036, -0.009, 0.07, 0.017, 0.022);

    // SAD — worried brows (inner ends up, the hero angle reversed),
    // droopy sagging closed eyes, a downturned frown, and one tear.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    add(faceSad, new THREE.BoxGeometry(0.085, 0.024, 0.02), darkMat, -0.082, 0.20, -0.162, 0, 0, 0.55);
    add(faceSad, new THREE.BoxGeometry(0.085, 0.024, 0.02), darkMat, 0.082, 0.20, -0.162, 0, 0, -0.55);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.036, 0.143, ex2, 0.121, 0.022);
      seg(faceSad, ex2, 0.121, ex2 + 0.036, 0.143, 0.022);
    });
    seg(faceSad, -0.064, -0.015, -0.032, 0.003, 0.022);
    seg(faceSad, -0.032, 0.003, 0, 0.009, 0.022);
    seg(faceSad, 0, 0.009, 0.032, 0.003, 0.022);
    seg(faceSad, 0.032, 0.003, 0.064, -0.015, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.047, -0.16, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, -0.17, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, 0.17, 0.10, 0);

    // ---------- Gold helmet ----------
    // Dome cap: a partial sphere (thetaLength 1.45 rad) whose rim sits
    // at brow height, so the face stays open below it.
    add(head, new THREE.SphereGeometry(0.215, 10, 7, 0, Math.PI * 2, 0, 1.45), goldMat,
      0, 0.185, 0.01, 0, 0, 0, 1, 0.80, 1);
    // Cheek guards down both sides and a full back panel.
    add(head, new THREE.BoxGeometry(0.05, 0.26, 0.27), goldMat, -0.175, 0.10, 0.01);
    add(head, new THREE.BoxGeometry(0.05, 0.26, 0.27), goldMat, 0.175, 0.10, 0.01);
    add(head, new THREE.BoxGeometry(0.33, 0.30, 0.06), goldMat, 0, 0.09, 0.165);
    // Centre ridge along the dome top.
    add(head, new THREE.BoxGeometry(0.05, 0.07, 0.30), goldDark, 0, 0.345, 0.01);
    // Navy star crest on the brow, tilted to hug the dome's slope and
    // sitting proud of its surface (dome front ≈ -0.196 at that height).
    var crest = buildStarburst([
      [0, 0.11, 0.045], [180, 0.09, 0.035], [90, 0.09, 0.035], [-90, 0.09, 0.035],
      [45, 0.06, 0.025], [-45, 0.06, 0.025], [135, 0.06, 0.025], [-135, 0.06, 0.025]
    ], 0.020, suitMat);
    crest.position.set(0, 0.235, -0.205);
    crest.rotation.x = -0.30;
    head.add(crest);

    capt.userData = {
      body: body,
      head: head,
      cape: cape,
      armL: armL.arm,
      armR: armR.arm,
      foreL: armL.fore,
      foreR: armR.fore,
      legL: legL,
      legR: legR
    };
    capt.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    capt.userData.setFaceplate = setFaceplate;
    return capt;
  }

  return { buildStarCaptain: buildStarCaptain };
}));
