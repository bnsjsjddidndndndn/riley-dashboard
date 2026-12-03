// Caveman player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the board's characters (e.g. explorer_model.js):
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var caveman = buildCaveman(THREE);
//   scene.add(caveman);
// Node:
//   var buildCaveman = require('./caveman_model').buildCaveman;
//
// Conventions: forward is -Z (matches the Explorer and the T-Rex),
// feet at y = 0, and the articulated limb groups are exposed on userData
// for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip).
// Swing an arm/leg by rotating its group. The club is a child of armR so
// it swings with the right arm; the hair and beard are children of the
// head group so they follow head turns.
//
// NOTE on coplanar faces: every decorative piece sits slightly proud of
// the surface it sits on (offset by ~0.005–0.015). Flush faces
// flicker-fight (the same z-fighting that once hit the board's ground
// and the T-Rex's brow), so nothing here shares an exact face plane
// with its neighbor.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildCaveman = factory().buildCaveman;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildCaveman(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0x9a6a44);    // warm medium brown skin
    var skinDark = mat(0x7a5233);   // darker skin (feet shading, ears)
    var tunicMat = mat(0xc19a5b);   // tan animal skin
    var tunicDark = mat(0x8a6a3b);  // darker tan (skirt, sleeve trim)
    var spotMat = mat(0x5e4126);    // dark brown hide spots
    var hairMat = mat(0x2b1d12);    // shaggy dark brown-black hair/beard
    var boneMat = mat(0xefe6cc);    // bone necklace, bone toggle
    var clubMat = mat(0x6b4a26);    // wooden club
    var clubDark = mat(0x4e3318);   // club knob shading
    var darkMat = mat(0x1a1a1a);    // eyes, mouth

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var caveman = new THREE.Group();

    // ---------- Legs (groups pivoted at the hip, y = 0.92) ----------
    // Bare legs and feet: thigh, calf, then a flat foot reaching
    // forward (-Z) with proud toe boxes on its front face.
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.14 * side, 0.92, 0);
      caveman.add(leg);
      add(leg, new THREE.BoxGeometry(0.18, 0.34, 0.20), skinMat, 0, -0.17, 0);
      add(leg, new THREE.BoxGeometry(0.15, 0.34, 0.17), skinMat, 0, -0.51, 0);
      // Ankle band: the calf used to end at world 0.24 while the foot top
      // sat at 0.10, leaving a 0.14 floating gap. This band bridges calf
      // to foot, embedded 0.02 into each, and sits PROUD of both (x
      // +/-0.095 vs calf +/-0.075 and foot +/-0.08) — a clear step join,
      // never a shared or hairline plane.
      add(leg, new THREE.BoxGeometry(0.19, 0.18, 0.21), skinMat, 0, -0.75, -0.04);
      add(leg, new THREE.BoxGeometry(0.16, 0.10, 0.32), skinMat, 0, -0.87, -0.04);
      add(leg, new THREE.BoxGeometry(0.17, 0.05, 0.33), skinDark, 0, -0.895, -0.04);
      add(leg, new THREE.BoxGeometry(0.035, 0.05, 0.06), skinMat, -0.055, -0.86, -0.215);
      add(leg, new THREE.BoxGeometry(0.035, 0.05, 0.06), skinMat, 0, -0.86, -0.225);
      add(leg, new THREE.BoxGeometry(0.035, 0.05, 0.06), skinMat, 0.055, -0.86, -0.215);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Pelvis + tunic skirt ----------
    add(caveman, new THREE.BoxGeometry(0.36, 0.20, 0.26), tunicMat, 0, 1.00, 0);
    // Skirt fringe: jagged hide panels hanging below the tunic waist,
    // each slightly proud of the pelvis faces and at varied depths.
    add(caveman, new THREE.BoxGeometry(0.10, 0.16, 0.03), tunicMat, -0.12, 0.86, -0.145);
    add(caveman, new THREE.BoxGeometry(0.10, 0.20, 0.03), tunicDark, 0, 0.84, -0.145);
    add(caveman, new THREE.BoxGeometry(0.10, 0.16, 0.03), tunicMat, 0.12, 0.86, -0.145);
    add(caveman, new THREE.BoxGeometry(0.03, 0.16, 0.10), tunicDark, -0.195, 0.86, 0);
    add(caveman, new THREE.BoxGeometry(0.03, 0.16, 0.10), tunicMat, 0.195, 0.86, 0);
    add(caveman, new THREE.BoxGeometry(0.12, 0.16, 0.03), tunicMat, -0.06, 0.86, 0.145);
    add(caveman, new THREE.BoxGeometry(0.12, 0.20, 0.03), tunicDark, 0.08, 0.84, 0.145);
    // Hide spots on the skirt front (proud of the fringe faces).
    add(caveman, new THREE.BoxGeometry(0.05, 0.05, 0.02), spotMat, -0.12, 0.88, -0.165);
    // Skirt spot nudged to x 0.02: its old +x face (0.05) sat exactly on
    // the fringe panel's +x face and flickered from the side.
    add(caveman, new THREE.BoxGeometry(0.04, 0.04, 0.02), spotMat, 0.02, 0.82, -0.165);

    // ---------- Torso (animal-skin tunic) ----------
    add(caveman, new THREE.BoxGeometry(0.60, 0.48, 0.34), tunicMat, 0, 1.34, 0);
    // Ragged tunic hem: uneven hide edge below the torso box.
    add(caveman, new THREE.BoxGeometry(0.14, 0.10, 0.36), tunicDark, -0.16, 1.08, 0);
    add(caveman, new THREE.BoxGeometry(0.14, 0.14, 0.36), tunicMat, 0.02, 1.06, 0);
    add(caveman, new THREE.BoxGeometry(0.14, 0.10, 0.36), tunicDark, 0.19, 1.08, 0);
    // Spotted pattern: flat dark patches proud of every tunic face.
    // Front (-Z face at -0.17): patches centred at -0.185, so each sits
    // 0.005 inside the tunic and 0.015 proud of it — never flush.
    // Torso spot pushed to z -0.19: its old front face (-0.195) sat
    // exactly on the beard's front face where they overlap and flickered.
    add(caveman, new THREE.BoxGeometry(0.10, 0.08, 0.02), spotMat, -0.18, 1.46, -0.19);
    add(caveman, new THREE.BoxGeometry(0.07, 0.10, 0.02), spotMat, 0.10, 1.38, -0.185);
    add(caveman, new THREE.BoxGeometry(0.06, 0.06, 0.02), spotMat, 0.20, 1.50, -0.185);
    add(caveman, new THREE.BoxGeometry(0.08, 0.05, 0.02), spotMat, -0.05, 1.22, -0.185);
    // Back (+Z face at +0.17).
    add(caveman, new THREE.BoxGeometry(0.09, 0.09, 0.02), spotMat, -0.14, 1.44, 0.185);
    add(caveman, new THREE.BoxGeometry(0.08, 0.06, 0.02), spotMat, 0.12, 1.30, 0.185);
    add(caveman, new THREE.BoxGeometry(0.06, 0.08, 0.02), spotMat, 0.02, 1.52, 0.185);
    // Sides (faces at +/-0.30).
    add(caveman, new THREE.BoxGeometry(0.02, 0.08, 0.09), spotMat, -0.315, 1.40, 0.02);
    add(caveman, new THREE.BoxGeometry(0.02, 0.06, 0.07), spotMat, 0.315, 1.46, -0.04);
    // Shoulder strap: diagonal hide strip across the chest, proud of
    // the front face, with a bone toggle. At z -0.195 the strap embeds
    // 0.01 into any spot patch it crosses (faces -0.205/-0.185 vs the
    // spots' -0.195/-0.175: no shared plane) — the old z -0.185 shared
    // BOTH z-planes with a spot it overlapped and flickered.
    add(caveman, new THREE.BoxGeometry(0.10, 0.42, 0.02), tunicDark, -0.12, 1.38, -0.195, 0, 0, 0.45);
    add(caveman, new THREE.CylinderGeometry(0.028, 0.028, 0.12, 6), boneMat, -0.02, 1.28, -0.20, Math.PI / 2, 0, 0.45);

    // ---------- Neck + bone necklace ----------
    add(caveman, new THREE.CylinderGeometry(0.09, 0.10, 0.10, 7), skinMat, 0, 1.60, 0);
    // Six small bone pieces ringed around the neck at radius ~0.16,
    // each rotated to face outward; the cord sits just above them.
    var necklaceAngles = [0.35, 1.05, 1.85, 2.65, 3.55, 4.45, 5.45];
    for (var i = 0; i < necklaceAngles.length; i++) {
      var a = necklaceAngles[i];
      var nx = Math.sin(a) * 0.16;
      var nz = Math.cos(a) * 0.16;
      add(caveman, new THREE.BoxGeometry(0.055, 0.09, 0.035), boneMat,
        nx, 1.565, nz, 0, a, i % 2 ? 0.18 : -0.18);
    }
    add(caveman, new THREE.CylinderGeometry(0.155, 0.155, 0.015, 10), tunicDark, 0, 1.615, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.50) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.34 * side, 1.50, 0);
      caveman.add(arm);
      // Short tunic sleeve, then bare forearm and hand.
      add(arm, new THREE.BoxGeometry(0.15, 0.22, 0.16), tunicMat, 0, -0.11, 0);
      add(arm, new THREE.BoxGeometry(0.02, 0.07, 0.06), spotMat, 0.085 * side, -0.10, -0.085);
      // Forearm lengthened 0.26 -> 0.28 (center -0.34 -> -0.35, top stays
      // -0.21): its old bottom (-0.47) faced the hand top (-0.475) across
      // a 0.005 hairline gap that shimmered. Bottom now -0.49, embedded
      // 0.015 into the hand — a clean overlap step, no facing gap.
      add(arm, new THREE.BoxGeometry(0.13, 0.28, 0.14), skinMat, 0, -0.35, 0);
      add(arm, new THREE.BoxGeometry(0.14, 0.13, 0.15), skinMat, 0, -0.54, 0);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Wooden club in the right hand (child of armR so it swings).
    // The club rides in a group pivoted at the grip and pitched
    // forward (rotation.x past vertical, the Fairy wand precedent)
    // so the heavy end is held UP and out in front of him instead of
    // dangling point-down past his fist. Piece offsets inside the
    // group are the old arm-local positions relative to the pivot,
    // so the shaft keeps its slight forward angle, the knob rides at
    // its far end, and the grip collar still rings the shaft right
    // where it leaves the fist — all proud of the hand box, never
    // flush with it (the wrist-flicker fix).
    var club = new THREE.Group();
    club.position.set(0.005, -0.58, -0.03);
    club.rotation.x = Math.PI / 2 + 0.3;
    armR.add(club);
    add(club, new THREE.CylinderGeometry(0.035, 0.045, 0.46, 7), clubMat, 0.005, -0.14, -0.04, 0.18, 0, 0.08);
    add(club, new THREE.SphereGeometry(0.085, 7, 6), clubDark, 0.025, -0.39, -0.085);
    add(club, new THREE.SphereGeometry(0.06, 7, 6), clubMat, 0.025, -0.36, -0.08);
    add(club, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 7), clubDark, -0.005, -0.03, 0);

    // ---------- Head (group pivoted at the neck, y = 1.58) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.58, 0);
    caveman.add(head);
    add(head, new THREE.BoxGeometry(0.32, 0.32, 0.30), skinMat, 0, 0.10, 0);
    // Heavy brow ridge, proud of the face. Round 2: the old top (0.205)
    // sat only 0.01 below the hair cap bottom (0.215) and still flickered
    // at glancing angles, and the tilted hair tufts' lower corners dipped
    // into the brow's top corners. Brow dropped to y 0.16 (top 0.19, a
    // 0.025 gap to the cap) and the tufts lifted to y 0.26 (bottoms
    // 0.205, a 0.015 gap to the brow top) — no near-plane pair left.
    add(head, new THREE.BoxGeometry(0.26, 0.06, 0.05), skinDark, 0, 0.16, -0.16);
    // ----- Face plates (snap-on expression groups; one visible at a time).
    // seg(): a thin dark box stretched between two points — draws arc
    // eyes on the face plane (z = -0.17) and the mouth on the beard
    // front (z = -0.205), in the same flat box language as the face.
    function seg(parent, x1, y1, x2, y2, z, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.02, 0.02), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, z, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original face, parts unmoved, just parented to the
    // plate group instead of the head. Zero visual change. (The skin
    // brow ridge and the nose stay common to all plates.)
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, -0.08, 0.13, -0.165);
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, 0.08, 0.13, -0.165);
    add(head, new THREE.BoxGeometry(0.06, 0.07, 0.06), skinMat, 0, 0.06, -0.175);
    add(faceNeutral, new THREE.BoxGeometry(0.10, 0.03, 0.02), darkMat, 0, -0.035, -0.165);

    // HAPPY — closed arc eyes and a wide grin drawn on the beard.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.037, 0.118, ex2, 0.152, -0.17, 0.022);
      seg(faceHappy, ex2, 0.152, ex2 + 0.037, 0.118, -0.17, 0.022);
    });
    seg(faceHappy, -0.075, -0.005, -0.038, -0.03, -0.205, 0.022);
    seg(faceHappy, -0.038, -0.03, 0, -0.038, -0.205, 0.022);
    seg(faceHappy, 0, -0.038, 0.038, -0.03, -0.205, 0.022);
    seg(faceHappy, 0.038, -0.03, 0.075, -0.005, -0.205, 0.022);

    // SAD — droopy sagging closed eyes, a frown on the beard, and one
    // pale-blue tear on the cheek above the beard line.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.036, 0.138, ex2, 0.116, -0.17, 0.022);
      seg(faceSad, ex2, 0.116, ex2 + 0.036, 0.138, -0.17, 0.022);
    });
    seg(faceSad, -0.07, -0.04, -0.035, -0.022, -0.205, 0.022);
    seg(faceSad, -0.035, -0.022, 0, -0.016, -0.205, 0.022);
    seg(faceSad, 0, -0.016, 0.035, -0.022, -0.205, 0.022);
    seg(faceSad, 0.035, -0.022, 0.07, -0.04, -0.205, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.095, 0.058, -0.172, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.04, 0.09, 0.06), skinDark, -0.175, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.09, 0.06), skinDark, 0.175, 0.10, 0);
    // Shaggy hair: cap on top, long mass down the back, side tufts —
    // every piece offset proud of the skull faces.
    add(head, new THREE.BoxGeometry(0.36, 0.09, 0.34), hairMat, 0, 0.26, 0.005);
    add(head, new THREE.BoxGeometry(0.34, 0.30, 0.07), hairMat, 0, 0.10, 0.175);
    // Side tufts pulled to z 0.00: their old back faces (0.15) sat exactly
    // on the skull's back face and flickered from behind.
    add(head, new THREE.BoxGeometry(0.05, 0.22, 0.28), hairMat, -0.175, 0.14, 0.00);
    add(head, new THREE.BoxGeometry(0.05, 0.22, 0.28), hairMat, 0.175, 0.14, 0.00);
    add(head, new THREE.BoxGeometry(0.10, 0.08, 0.10), hairMat, -0.13, 0.26, -0.10, 0, 0, 0.35);
    add(head, new THREE.BoxGeometry(0.10, 0.08, 0.10), hairMat, 0.13, 0.26, -0.10, 0, 0, -0.35);
    // Full beard: covers chin and jaw, front face proud of the face.
    add(head, new THREE.BoxGeometry(0.28, 0.16, 0.06), hairMat, 0, -0.035, -0.165);
    add(head, new THREE.BoxGeometry(0.10, 0.12, 0.05), hairMat, -0.14, 0.02, -0.15, 0, 0, 0.15);
    add(head, new THREE.BoxGeometry(0.10, 0.12, 0.05), hairMat, 0.14, 0.02, -0.15, 0, 0, -0.15);

    caveman.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR
    };
    caveman.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    caveman.userData.setFaceplate = setFaceplate;
    return caveman;
  }

  return { buildCaveman: buildCaveman };
}));
