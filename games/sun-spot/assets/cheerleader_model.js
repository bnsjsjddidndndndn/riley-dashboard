// Cheerleader player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the other Trivia Party character models:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var cheerleader = buildCheerleader(THREE);
//   scene.add(cheerleader);
// Node:
//   var buildCheerleader = require('./cheerleader_model').buildCheerleader;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated groups
// are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip),
//   userData.ponytail, userData.pomL, userData.pomR.
// The ponytail is a child of the head group and each pom-pom is a child
// of its arm group, so all of them follow their pivots when animated.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildCheerleader = factory().buildCheerleader;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildCheerleader(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xf2c9a0);    // light warm skin (same as Princess)
    var hairMat = mat(0x1d1712);    // near-black hair
    var hairDark = mat(0x0f0c09);   // deepest hair shading
    var topMat = mat(0xf7f3ea);     // white top
    var redMat = mat(0xd0342c);     // team red
    var redDark = mat(0xa8231f);    // pleat shading
    var navyMat = mat(0x24406e);    // team navy
    var sockMat = mat(0xfdf6ec);    // white socks
    var shoeMat = mat(0xf2efe8);    // white sneakers
    var darkMat = mat(0x201a16);    // eyes, brows, mouth
    var cheekMat = mat(0xe58a6a);   // warm cheeks

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var cl = new THREE.Group();
    var body = new THREE.Group();
    cl.add(body);

    // ---------- Legs (groups pivoted at the hip, y = 0.80) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.13 * side, 0.80, 0);
      cl.add(leg);
      add(leg, new THREE.BoxGeometry(0.15, 0.32, 0.16), skinMat, 0, -0.16, 0);
      add(leg, new THREE.BoxGeometry(0.13, 0.28, 0.14), skinMat, 0, -0.45, 0);
      // Sock, sneaker and a red sole whose base lands exactly on y = 0.
      add(leg, new THREE.BoxGeometry(0.145, 0.10, 0.155), sockMat, 0, -0.625, 0);
      add(leg, new THREE.BoxGeometry(0.165, 0.07, 0.27), shoeMat, 0, -0.735, -0.04);
      add(leg, new THREE.BoxGeometry(0.175, 0.03, 0.29), redMat, 0, -0.785, -0.04);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Body: pleated skirt and striped top ----------
    // Skirt flare from waist (1.09) to hem (0.75).
    add(body, new THREE.CylinderGeometry(0.26, 0.45, 0.34, 12), redMat, 0, 0.92, 0);
    // Pleats: thin vertical blades ringing the skirt, alternating shades
    // and standing proud of the skirt cone all the way round.
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2;
      add(body, new THREE.BoxGeometry(0.055, 0.30, 0.028), i % 2 ? redDark : redMat,
        Math.sin(a) * 0.385, 0.905, Math.cos(a) * 0.385, 0, a, 0);
    }
    add(body, new THREE.CylinderGeometry(0.272, 0.272, 0.07, 12), topMat, 0, 1.105, 0);
    add(body, new THREE.CylinderGeometry(0.452, 0.472, 0.06, 12), navyMat, 0, 0.765, 0);
    // Top: white block with proud red stripes across the front and a
    // navy V at the neckline.
    add(body, new THREE.BoxGeometry(0.44, 0.36, 0.30), topMat, 0, 1.28, 0);
    add(body, new THREE.BoxGeometry(0.40, 0.05, 0.024), redMat, 0, 1.175, -0.158);
    add(body, new THREE.BoxGeometry(0.40, 0.05, 0.024), redMat, 0, 1.245, -0.158);
    add(body, new THREE.BoxGeometry(0.16, 0.045, 0.026), navyMat, -0.075, 1.425, -0.155, 0, 0, 0.5);
    add(body, new THREE.BoxGeometry(0.16, 0.045, 0.026), navyMat, 0.075, 1.425, -0.155, 0, 0, -0.5);
    // Neck.
    add(body, new THREE.CylinderGeometry(0.07, 0.08, 0.10, 7), skinMat, 0, 1.465, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.40) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.325 * side, 1.40, 0);
      cl.add(arm);
      // Short red sleeve, bare arm, white wristband and hand.
      add(arm, new THREE.BoxGeometry(0.155, 0.15, 0.165), redMat, 0, -0.06, 0);
      add(arm, new THREE.BoxGeometry(0.115, 0.24, 0.125), skinMat, 0, -0.245, 0);
      add(arm, new THREE.BoxGeometry(0.135, 0.05, 0.145), sockMat, 0, -0.385, 0);
      add(arm, new THREE.SphereGeometry(0.058, 6, 5), skinMat, 0, -0.455, -0.005);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Pom-poms: a core ball plus a burst of short spikes in red, white
    // and navy — one pom per hand, each a child of its arm group.
    function buildPom(arm) {
      var pom = new THREE.Group();
      pom.position.set(0, -0.53, -0.02);
      arm.add(pom);
      var cols = [redMat, topMat, redMat, navyMat];
      add(pom, new THREE.SphereGeometry(0.082, 7, 6), redMat, 0, 0, 0);
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        add(pom, new THREE.ConeGeometry(0.034, 0.13, 5), cols[i % 4],
          Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0, 0, 0, a - Math.PI / 2);
      }
      add(pom, new THREE.ConeGeometry(0.034, 0.13, 5), topMat, 0, 0, -0.088, -Math.PI / 2, 0, 0);
      add(pom, new THREE.ConeGeometry(0.034, 0.13, 5), navyMat, 0, 0, 0.088, Math.PI / 2, 0, 0);
      add(pom, new THREE.ConeGeometry(0.032, 0.12, 5), redMat, 0.062, 0.062, -0.045, -0.8, 0, -0.8);
      add(pom, new THREE.ConeGeometry(0.032, 0.12, 5), topMat, -0.062, -0.062, -0.045, -0.8, 0, 2.35);
      add(pom, new THREE.ConeGeometry(0.032, 0.12, 5), topMat, -0.062, 0.062, 0.045, 0.8, 0, 0.8);
      add(pom, new THREE.ConeGeometry(0.032, 0.12, 5), redMat, 0.062, -0.062, 0.045, 0.8, 0, -2.35);
      return pom;
    }
    var pomL = buildPom(armL);
    var pomR = buildPom(armR);

    // ---------- Head (group pivoted at the neck, y = 1.46) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.46, 0);
    cl.add(head);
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
    // Big open smile.
    add(faceNeutral, new THREE.BoxGeometry(0.13, 0.028, 0.02), darkMat, 0, 0.015, -0.16);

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
    seg(faceHappy, -0.09, 0.027, -0.046, 0.001, 0.022);
    seg(faceHappy, -0.046, 0.001, 0, -0.007, 0.022);
    seg(faceHappy, 0, -0.007, 0.046, 0.001, 0.022);
    seg(faceHappy, 0.046, 0.001, 0.09, 0.027, 0.022);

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
    seg(faceSad, -0.083, -0.005, -0.042, 0.013, 0.022);
    seg(faceSad, -0.042, 0.013, 0, 0.019, 0.022);
    seg(faceSad, 0, 0.019, 0.042, 0.013, 0.022);
    seg(faceSad, 0.042, 0.013, 0.083, -0.005, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.072, -0.16, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, -0.17, 0.12, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, 0.17, 0.12, 0);
    // Hair: cap and a smooth front sweep; the ponytail does the talking.
    add(head, new THREE.BoxGeometry(0.34, 0.12, 0.32), hairMat, 0, 0.295, 0.005);
    add(head, new THREE.BoxGeometry(0.36, 0.06, 0.10), hairMat, 0, 0.27, -0.14);
    add(head, new THREE.BoxGeometry(0.05, 0.20, 0.09), hairMat, -0.185, 0.17, -0.01);
    add(head, new THREE.BoxGeometry(0.05, 0.20, 0.09), hairMat, 0.185, 0.17, -0.01);

    // High ponytail (child of head): red tie, a tapered fall of hair
    // arcing down the back, and a rounded end chunk.
    var ponytail = new THREE.Group();
    ponytail.position.set(0, 0.315, 0.115);
    head.add(ponytail);
    add(ponytail, new THREE.SphereGeometry(0.05, 6, 5), redMat, 0, 0, 0);
    add(ponytail, new THREE.CylinderGeometry(0.048, 0.082, 0.44, 7), hairMat, 0, -0.20, 0.085, 0.42, 0, 0);
    add(ponytail, new THREE.SphereGeometry(0.082, 6, 5), hairDark, 0, -0.415, 0.175);
    add(ponytail, new THREE.BoxGeometry(0.10, 0.16, 0.05), hairMat, 0, -0.10, 0.045, 0.30, 0, 0);

    cl.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      ponytail: ponytail,
      pomL: pomL,
      pomR: pomR
    };
    cl.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    cl.userData.setFaceplate = setFaceplate;
    return cl;
  }

  return { buildCheerleader: buildCheerleader };
}));
