// Roller Derby Girl player character — chunky low-poly, flat-shaded,
// code-built. Same visual language as the other Trivia Party character
// models: faceted geometry, simple flat materials, no textures, no
// external assets.
//
// Look: hot-pink jersey with a white chest band and number plate, navy
// shorts, black elbow and knee pads, a pink helmet with a white stripe
// and a ponytail out the back, and white quad roller skates with pink
// wheels under each boot.
//
// Usage (browser, after THREE is loaded):
//   var derby = buildDerby(THREE);
//   scene.add(derby);
// Node:
//   var buildDerby = require('./derby_model').buildDerby;
//
// Conventions: forward is -Z, feet at y = 0 (the skate wheels' bottoms
// land exactly on y = 0), and the articulated groups are exposed on
// userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip), userData.ponytail.
// She is a WALKER, so — like every other walker in the cast — her
// userData deliberately does NOT expose a body group: only floaters
// (Ghost, Volt) do, and drivers classify anyone exposing one as a
// floater. The ponytail and helmet are children of the head group.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildDerby = factory().buildDerby;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildDerby(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xc98a5b);     // warm tan skin
    var hairMat = mat(0x2e1c10);     // dark brown hair
    var hairDark = mat(0x1c110a);    // deepest hair shading
    var jerseyMat = mat(0xe0447c);   // hot pink jersey and helmet
    var jerseyDark = mat(0xb02a5c);  // jersey shading
    var whiteMat = mat(0xf7f3ea);    // chest band, number plate
    var shortsMat = mat(0x26354e);   // navy shorts
    var shortsDark = mat(0x1a2536);  // shorts shading
    var padMat = mat(0x2b2b30);      // elbow and knee pads
    var bootMat = mat(0xf2efe8);     // white skate boots
    var steelMat = mat(0x9aa2ab);    // skate plates
    var wheelMat = mat(0xd0342c);    // red-pink wheels
    var darkMat = mat(0x201a16);     // eyes, brows, mouth
    var cheekMat = mat(0xe58a6a);    // warm cheeks

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var derby = new THREE.Group();
    var body = new THREE.Group();
    derby.add(body);

    // ---------- Legs (groups pivoted at the hip, y = 0.80) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.13 * side, 0.80, 0);
      derby.add(leg);
      // Shorts thigh, bare leg, knee pad and calf.
      add(leg, new THREE.BoxGeometry(0.16, 0.20, 0.17), shortsMat, 0, -0.10, 0);
      add(leg, new THREE.BoxGeometry(0.145, 0.17, 0.155), skinMat, 0, -0.275, 0);
      // Knee pad: a flattened dome over the knee with a strap behind.
      add(leg, new THREE.SphereGeometry(0.095, 7, 6), padMat, 0, -0.425, -0.048, 0, 0, 0, 1, 0.85, 0.62);
      add(leg, new THREE.BoxGeometry(0.15, 0.055, 0.145), padMat, 0, -0.425, 0.028);
      add(leg, new THREE.BoxGeometry(0.13, 0.17, 0.14), skinMat, 0, -0.55, 0);
      // Skate: white boot, steel plate, and four wheels (two axles,
      // two wheels each) whose bottoms land exactly on y = 0.
      add(leg, new THREE.BoxGeometry(0.15, 0.115, 0.26), bootMat, 0, -0.688, -0.03);
      add(leg, new THREE.BoxGeometry(0.158, 0.045, 0.20), jerseyDark, 0, -0.66, -0.045);
      add(leg, new THREE.BoxGeometry(0.09, 0.032, 0.24), steelMat, 0, -0.757, -0.03);
      var wz = [-0.115, 0.055];
      for (var i = 0; i < 2; i++) {
        for (var j = 0; j < 2; j++) {
          add(leg, new THREE.CylinderGeometry(0.042, 0.042, 0.032, 9), wheelMat,
            (j === 0 ? -0.058 : 0.058), -0.758, wz[i], 0, 0, Math.PI / 2);
        }
      }
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Body: shorts and jersey ----------
    add(body, new THREE.BoxGeometry(0.42, 0.20, 0.29), shortsMat, 0, 0.90, 0);
    add(body, new THREE.BoxGeometry(0.175, 0.075, 0.19), shortsDark, -0.125, 0.815, 0);
    add(body, new THREE.BoxGeometry(0.175, 0.075, 0.19), shortsDark, 0.125, 0.815, 0);
    // Jersey with a proud white chest band and a number plate.
    add(body, new THREE.BoxGeometry(0.46, 0.38, 0.30), jerseyMat, 0, 1.19, 0);
    add(body, new THREE.BoxGeometry(0.472, 0.085, 0.312), whiteMat, 0, 1.245, 0);
    add(body, new THREE.BoxGeometry(0.17, 0.17, 0.024), whiteMat, 0, 1.245, -0.158);
    add(body, new THREE.BoxGeometry(0.105, 0.105, 0.026), jerseyDark, 0, 1.245, -0.162);
    // Neck.
    add(body, new THREE.CylinderGeometry(0.07, 0.08, 0.10, 7), skinMat, 0, 1.425, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.40) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.325 * side, 1.40, 0);
      derby.add(arm);
      // Short jersey sleeve, bare arm, elbow pad, wrist guard, hand.
      add(arm, new THREE.BoxGeometry(0.155, 0.145, 0.165), jerseyMat, 0, -0.055, 0);
      add(arm, new THREE.BoxGeometry(0.115, 0.20, 0.125), skinMat, 0, -0.215, 0);
      add(arm, new THREE.SphereGeometry(0.078, 7, 6), padMat, 0, -0.345, 0.012, 0, 0, 0, 1, 0.9, 1);
      add(arm, new THREE.BoxGeometry(0.105, 0.17, 0.115), skinMat, 0, -0.445, 0);
      add(arm, new THREE.BoxGeometry(0.128, 0.065, 0.138), padMat, 0, -0.555, 0);
      add(arm, new THREE.SphereGeometry(0.058, 6, 5), skinMat, 0, -0.625, -0.005);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // ---------- Head (group pivoted at the neck, y = 1.46) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.46, 0);
    derby.add(head);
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
    // Big grin.
    add(faceNeutral, new THREE.BoxGeometry(0.12, 0.026, 0.02), darkMat, 0, 0.02, -0.16);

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
    seg(faceHappy, -0.085, 0.032, -0.044, 0.006, 0.022);
    seg(faceHappy, -0.044, 0.006, 0, -0.002, 0.022);
    seg(faceHappy, 0, -0.002, 0.044, 0.006, 0.022);
    seg(faceHappy, 0.044, 0.006, 0.085, 0.032, 0.022);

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
    seg(faceSad, -0.078, 0, -0.039, 0.018, 0.022);
    seg(faceSad, -0.039, 0.018, 0, 0.024, 0.022);
    seg(faceSad, 0, 0.024, 0.039, 0.018, 0.022);
    seg(faceSad, 0.039, 0.018, 0.078, 0, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.072, -0.16, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, -0.17, 0.12, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, 0.17, 0.12, 0);
    // Hair at the sides and back, below the helmet line.
    add(head, new THREE.BoxGeometry(0.05, 0.20, 0.10), hairMat, -0.185, 0.10, -0.01);
    add(head, new THREE.BoxGeometry(0.05, 0.20, 0.10), hairMat, 0.185, 0.10, -0.01);
    add(head, new THREE.BoxGeometry(0.34, 0.24, 0.06), hairMat, 0, 0.10, 0.165);

    // Ponytail (child of head): jersey-pink tie, a tapered fall arcing
    // out from under the helmet's back, and a rounded end chunk.
    var ponytail = new THREE.Group();
    ponytail.position.set(0, 0.235, 0.135);
    head.add(ponytail);
    add(ponytail, new THREE.SphereGeometry(0.048, 6, 5), jerseyMat, 0, 0, 0);
    add(ponytail, new THREE.CylinderGeometry(0.046, 0.078, 0.40, 7), hairMat, 0, -0.175, 0.075, 0.40, 0, 0);
    add(ponytail, new THREE.SphereGeometry(0.078, 6, 5), hairDark, 0, -0.36, 0.155);
    add(ponytail, new THREE.BoxGeometry(0.095, 0.15, 0.05), hairMat, 0, -0.09, 0.04, 0.30, 0, 0);

    // Helmet (child of head): a squashed dome over the hair, a darker
    // rim band, a white stripe over the top, and a chin strap.
    add(head, new THREE.SphereGeometry(0.205, 9, 6), jerseyMat, 0, 0.245, 0, 0, 0, 0, 1, 0.78, 1);
    add(head, new THREE.CylinderGeometry(0.208, 0.214, 0.05, 12), jerseyDark, 0, 0.195, 0);
    add(head, new THREE.BoxGeometry(0.065, 0.028, 0.37), whiteMat, 0, 0.385, 0, 0.06, 0, 0);
    add(head, new THREE.BoxGeometry(0.02, 0.10, 0.03), padMat, -0.155, -0.015, -0.10);
    add(head, new THREE.BoxGeometry(0.02, 0.10, 0.03), padMat, 0.155, -0.015, -0.10);
    add(head, new THREE.BoxGeometry(0.20, 0.018, 0.024), padMat, 0, -0.062, -0.125);

    derby.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      ponytail: ponytail
    };
    derby.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    derby.userData.setFaceplate = setFaceplate;
    return derby;
  }

  return { buildDerby: buildDerby };
}));
