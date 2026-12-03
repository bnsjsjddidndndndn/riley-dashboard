// Mummy player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as explorer_model.js and the board's dinosaurs:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var mummy = buildMummy(THREE);
//   scene.add(mummy);
// Node:
//   var buildMummy = require('./mummy_model').buildMummy;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated limb
// groups are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip).
// Swing an arm/leg by rotating its group. The arms are posed bent
// forward in the classic mummy stance (upper arm down, forearm reaching
// forward), and the eyes are bright flat discs — no lights needed.
//
// NOTE on coplanar faces: every wrap/strip is deliberately offset a
// touch proud of the surface it sits on (slightly larger in at least
// one axis, or embedded so its faces land inside its neighbor, never
// exactly on it). Flush faces flicker-fight (the same z-fighting that
// once hit the board's ground and the T-Rex's brow), so nothing here
// shares an exact face plane with its neighbor.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildMummy = factory().buildMummy;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildMummy(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette: off-white / tan bandages with slight strip-to-strip
    // variation, plus a shadow tan and the glowing eyes.
    var band1 = mat(0xe8ddc0);   // pale bandage
    var band2 = mat(0xded2ae);   // mid bandage
    var band3 = mat(0xcfc09a);   // darker tan bandage
    var band4 = mat(0xf2ead2);   // lightest bandage
    var shadowMat = mat(0xb8a67e); // shadowed bandage (soles, gaps)
    var eyeMat = mat(0xccff33);  // glowing lime-yellow eyes (flat bright)
    var darkMat = mat(0x2a2418); // mouth, eye sockets

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var mum = new THREE.Group();

    // ---------- Legs (groups pivoted at the hip, y = 0.88) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.14 * side, 0.88, 0);
      mum.add(leg);
      // Thigh core + wraps (wraps 0.02 wider/deeper: proud, never flush).
      add(leg, new THREE.BoxGeometry(0.18, 0.38, 0.20), band2, 0, -0.19, 0);
      add(leg, new THREE.BoxGeometry(0.20, 0.07, 0.22), band1, 0, -0.10, 0);
      add(leg, new THREE.BoxGeometry(0.20, 0.07, 0.22), band3, 0, -0.26, 0);
      // Shin core overlaps the thigh bottom by 0.01 (embedded, not abutting).
      add(leg, new THREE.BoxGeometry(0.16, 0.34, 0.18), band1, 0, -0.54, 0);
      add(leg, new THREE.BoxGeometry(0.18, 0.07, 0.20), band4, 0, -0.52, 0);
      add(leg, new THREE.BoxGeometry(0.18, 0.07, 0.20), band2, 0, -0.66, 0);
      add(leg, new THREE.BoxGeometry(0.17, 0.05, 0.19), band3, 0, -0.73, 0);
      // Foot: bandaged foot reaching forward (-Z), sole underneath.
      // Widened to 0.19 so its side faces (+/-0.095) sit proud of the
      // shin wrap above it (+/-0.085) — audit catch, same defect class.
      add(leg, new THREE.BoxGeometry(0.19, 0.14, 0.30), band2, 0, -0.79, -0.03);
      add(leg, new THREE.BoxGeometry(0.18, 0.04, 0.32), shadowMat, 0, -0.86, -0.03);
      // Toe cap widened to 0.20 so its side faces sit proud of the sole
      // below it (0.18 wide) — audit catch, same defect class.
      add(leg, new THREE.BoxGeometry(0.20, 0.05, 0.06), band4, 0, -0.82, -0.185);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Pelvis + torso ----------
    // Pelvis bottom (0.87) embeds 0.01 into the thigh tops (0.88).
    add(mum, new THREE.BoxGeometry(0.36, 0.20, 0.26), band2, 0, 0.97, 0);
    add(mum, new THREE.BoxGeometry(0.38, 0.07, 0.28), band1, 0, 0.94, 0);
    add(mum, new THREE.BoxGeometry(0.38, 0.07, 0.28), band3, 0, 1.04, 0);
    // Torso core overlaps the pelvis top (1.07) by 0.03.
    add(mum, new THREE.BoxGeometry(0.58, 0.44, 0.30), band1, 0, 1.32, 0);
    add(mum, new THREE.BoxGeometry(0.60, 0.08, 0.32), band2, 0, 1.18, 0);
    add(mum, new THREE.BoxGeometry(0.60, 0.08, 0.32), band4, 0, 1.30, 0);
    // Shoulder-height chest wrap nudged to y 1.415: its old top (1.46)
    // sat exactly on the upper-arm cores' top plane and flickered at
    // the shoulders.
    add(mum, new THREE.BoxGeometry(0.60, 0.08, 0.32), band3, 0, 1.415, 0);
    add(mum, new THREE.BoxGeometry(0.60, 0.06, 0.32), band1, 0, 1.52, 0);
    // Diagonal chest sash (rotated, so no face can sit flush in x/y —
    // but rotation about z keeps its z-faces planar. Round 2: the old
    // 0.34 depth put its z-faces at +/-0.17, EXACTLY on the bottom head
    // wrap's z-faces (+/-0.17) where the sash meets the neck, front and
    // back — that was the neck flicker. Now 0.38 deep (+/-0.19), a clear
    // 0.02 proud of the head wrap on both sides.
    add(mum, new THREE.BoxGeometry(0.12, 0.46, 0.38), band4, 0, 1.32, 0, 0, 0, 0.45);
    // Shoulder wraps, slightly proud of the torso top corners.
    add(mum, new THREE.BoxGeometry(0.16, 0.05, 0.34), band2, -0.30, 1.50, 0);
    add(mum, new THREE.BoxGeometry(0.16, 0.05, 0.34), band2, 0.30, 1.50, 0);
    // Neck, reaching up into the head group.
    add(mum, new THREE.BoxGeometry(0.16, 0.10, 0.16), band3, 0, 1.56, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.46) ----------
    // Classic mummy pose: upper arm hangs down, forearm reaches forward
    // (-Z) at chest height, hands in front of the body.
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.34 * side, 1.46, 0);
      mum.add(arm);
      add(arm, new THREE.BoxGeometry(0.14, 0.30, 0.15), band2, 0, -0.15, 0);
      add(arm, new THREE.BoxGeometry(0.16, 0.07, 0.17), band1, 0, -0.10, 0);
      // Lower wrap nudged to -0.215: its old bottom (-0.255) sat exactly
      // on the forearm wrap's top plane and flickered at the elbow.
      add(arm, new THREE.BoxGeometry(0.16, 0.07, 0.17), band3, 0, -0.215, 0);
      // Elbow wrap widened to 0.17 x 0.18 so it sits proud of both the
      // upper-arm core (0.14 x 0.15) and the forearm wraps (0.15 wide) —
      // the old 0.15 width shared x-planes with a forearm wrap.
      add(arm, new THREE.BoxGeometry(0.17, 0.06, 0.18), band4, 0, -0.31, 0);
      // Forearm horizontal, forward: z spans -0.32 to +0.02, overlapping
      // the elbow wrap; hand overlaps the forearm front by 0.02.
      add(arm, new THREE.BoxGeometry(0.13, 0.13, 0.34), band1, 0, -0.33, -0.15);
      add(arm, new THREE.BoxGeometry(0.15, 0.15, 0.09), band2, 0, -0.33, -0.20);
      add(arm, new THREE.BoxGeometry(0.15, 0.15, 0.09), band3, 0, -0.33, -0.06);
      add(arm, new THREE.BoxGeometry(0.14, 0.12, 0.16), band4, 0, -0.33, -0.38);
      add(arm, new THREE.BoxGeometry(0.15, 0.05, 0.17), band2, 0, -0.36, -0.38);
      // Tattered loose strip dangling off the outer elbow.
      add(arm, new THREE.BoxGeometry(0.05, 0.14, 0.02), band4, 0.09 * side, -0.20, 0, 0, 0, -0.4 * side);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // ---------- Tattered loose strips on the torso ----------
    add(mum, new THREE.BoxGeometry(0.06, 0.22, 0.02), band4, -0.32, 1.25, -0.05, 0, 0, 0.30);
    add(mum, new THREE.BoxGeometry(0.05, 0.18, 0.02), band1, 0.33, 1.18, 0.08, 0, 0, -0.40);
    add(mum, new THREE.BoxGeometry(0.05, 0.16, 0.02), band3, 0.15, 1.05, -0.20, 0.40, 0, 0);

    // ---------- Head (group pivoted at the neck, y = 1.52) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.52, 0);
    mum.add(head);
    // Core: y -0.04 to 0.28 (world 1.48 to 1.80).
    add(head, new THREE.BoxGeometry(0.30, 0.32, 0.28), band1, 0, 0.12, 0);
    // Bottom head wrap widened to 0.34 x 0.34 and nudged to y 0.01: the
    // old 0.32 x 0.30 cross-section shared front/back planes with the
    // torso core and top/bottom planes with the top chest wrap.
    add(head, new THREE.BoxGeometry(0.34, 0.06, 0.34), band2, 0, 0.01, 0);
    add(head, new THREE.BoxGeometry(0.32, 0.07, 0.30), band3, 0, 0.22, 0);
    // Top wrap: y 0.28 to 0.32 -> world top 1.84, the model's peak.
    // Widened to 0.34 x 0.32 so it sits proud of the wrap below it
    // (0.32 x 0.30) — the old matching cross-section shared side faces
    // over their y-overlap and flickered.
    add(head, new THREE.BoxGeometry(0.34, 0.08, 0.32), band4, 0, 0.28, 0);
    // Bandaged nose, proud of the face (face front is z = -0.14).
    // Nudged to y 0.09 so its bottom (world 1.57) clears the bottom head
    // wrap's top (1.56) by 0.01 instead of sitting exactly on it.
    add(head, new THREE.BoxGeometry(0.06, 0.08, 0.06), band2, 0, 0.09, -0.16);
    // Dark eye sockets, then glowing discs proud of them (eye front
    // -0.175, socket front -0.16, head front -0.14: no shared plane).
    // Sockets moved to z -0.155: their backs (-0.145) now clear the head
    // front (-0.14) by 0.005 — the old -0.15 put the socket backs exactly
    // on the head's front plane and flickered.
    // ----- Face plates (snap-on expression groups; one visible at a time).
    // seg(): a thin box stretched between two points on the face plane
    // (z = -0.17), in darkMat or in the glowing eyeMat — draws the arc
    // eyes in the same flat language as the neutral smile strips.
    function seg(parent, x1, y1, x2, y2, material, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.02, 0.02), material,
        (x1 + x2) / 2, (y1 + y2) / 2, -0.17, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original face, parts unmoved, just parented to the
    // plate group instead of the head. Zero visual change.
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    add(faceNeutral, new THREE.BoxGeometry(0.09, 0.09, 0.02), darkMat, -0.08, 0.14, -0.155);
    add(faceNeutral, new THREE.BoxGeometry(0.09, 0.09, 0.02), darkMat, 0.08, 0.14, -0.155);
    add(faceNeutral, new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), eyeMat, -0.08, 0.14, -0.165, Math.PI / 2, 0, 0);
    add(faceNeutral, new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), eyeMat, 0.08, 0.14, -0.165, Math.PI / 2, 0, 0);
    // Friendly little smile: two short angled strips on the face.
    add(faceNeutral, new THREE.BoxGeometry(0.05, 0.02, 0.02), darkMat, -0.04, 0.03, -0.155, 0, 0, 0.30);
    add(faceNeutral, new THREE.BoxGeometry(0.05, 0.02, 0.02), darkMat, 0.04, 0.03, -0.155, 0, 0, -0.30);

    // HAPPY — the dark sockets stay, the glowing eyes close into arcs,
    // and the little strip smile grows wider and steeper.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    add(faceHappy, new THREE.BoxGeometry(0.09, 0.09, 0.02), darkMat, -0.08, 0.14, -0.155);
    add(faceHappy, new THREE.BoxGeometry(0.09, 0.09, 0.02), darkMat, 0.08, 0.14, -0.155);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.037, 0.128, ex2, 0.162, eyeMat, 0.022);
      seg(faceHappy, ex2, 0.162, ex2 + 0.037, 0.128, eyeMat, 0.022);
    });
    add(faceHappy, new THREE.BoxGeometry(0.07, 0.022, 0.02), darkMat, -0.048, 0.032, -0.16, 0, 0, 0.42);
    add(faceHappy, new THREE.BoxGeometry(0.07, 0.022, 0.02), darkMat, 0.048, 0.032, -0.16, 0, 0, -0.42);
    add(faceHappy, new THREE.BoxGeometry(0.05, 0.02, 0.02), darkMat, 0, 0.006, -0.16);

    // SAD — glowing eyes sagging closed on the sockets, the smile
    // strips flipped to a frown, and one pale-blue tear.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    add(faceSad, new THREE.BoxGeometry(0.09, 0.09, 0.02), darkMat, -0.08, 0.14, -0.155);
    add(faceSad, new THREE.BoxGeometry(0.09, 0.09, 0.02), darkMat, 0.08, 0.14, -0.155);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.036, 0.148, ex2, 0.126, eyeMat, 0.022);
      seg(faceSad, ex2, 0.126, ex2 + 0.036, 0.148, eyeMat, 0.022);
    });
    add(faceSad, new THREE.BoxGeometry(0.06, 0.02, 0.02), darkMat, -0.045, 0.012, -0.16, 0, 0, -0.42);
    add(faceSad, new THREE.BoxGeometry(0.06, 0.02, 0.02), darkMat, 0.045, 0.012, -0.16, 0, 0, 0.42);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.05, -0.165, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    // Bandaged ears.
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), band3, -0.16, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), band3, 0.16, 0.10, 0);
    // Tattered loose strip off the side of the head.
    add(head, new THREE.BoxGeometry(0.05, 0.16, 0.02), band1, -0.18, 0.05, 0.05, 0, 0, 0.50);

    mum.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR
    };
    mum.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    mum.userData.setFaceplate = setFaceplate;
    return mum;
  }

  return { buildMummy: buildMummy };
}));
