// Cowgirl player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as the other Trivia Party character models:
// faceted geometry, simple flat materials, no textures, no external assets.
//
// Usage (browser, after THREE is loaded):
//   var cowgirl = buildCowgirl(THREE);
//   scene.add(cowgirl);
// Node:
//   var buildCowgirl = require('./cowgirl_model').buildCowgirl;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated groups
// are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip),
//   userData.hat.
// She reads as a girl in cow apparel by silhouette and detail: two long
// braids (children of the head group), a cow-print vest — white panels
// carrying irregular black patches — a skirt, a neck bandana and tall
// boots, all under a wide cowboy hat.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildCowgirl = factory().buildCowgirl;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildCowgirl(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xeab98c);    // sun-kissed light skin
    var hairMat = mat(0x6e4520);    // warm brown hair
    var hairDark = mat(0x54331a);   // darker brown (braid shading)
    var hatMat = mat(0xc9a15f);     // tan cowboy hat
    var hatDark = mat(0xa87f42);    // hat band and shading
    var shirtMat = mat(0xefa4b8);   // soft pink shirt
    var vestMat = mat(0xf8f5ee);    // white vest (the cow-print base)
    var patchMat = mat(0x1c1a17);   // near-black cow patches
    var skirtMat = mat(0x3d5a80);   // denim skirt
    var skirtDark = mat(0x2f4562);  // darker denim (hem, shading)
    var bandanaMat = mat(0xc93a32); // red neck bandana
    var bootMat = mat(0x7a4a26);    // brown boots
    var bootDark = mat(0x5d3820);   // boot feet and heels
    var goldMat = mat(0xe3b93c);    // belt buckle
    var darkMat = mat(0x2a2018);    // eyes, brows, mouth
    var cheekMat = mat(0xf0a184);   // warm cheeks

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var cg = new THREE.Group();
    var body = new THREE.Group();
    cg.add(body);

    // ---------- Legs (groups pivoted at the hip, y = 0.80) ----------
    // Bare thigh above a tall boot: shaft, foot and a small heel whose
    // base lands exactly on y = 0.
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.13 * side, 0.80, 0);
      cg.add(leg);
      add(leg, new THREE.BoxGeometry(0.15, 0.30, 0.16), skinMat, 0, -0.15, 0);
      add(leg, new THREE.BoxGeometry(0.155, 0.42, 0.175), bootMat, 0, -0.49, 0);
      add(leg, new THREE.BoxGeometry(0.16, 0.05, 0.185), bootDark, 0, -0.315, 0);
      add(leg, new THREE.BoxGeometry(0.165, 0.10, 0.29), bootDark, 0, -0.75, -0.045);
      add(leg, new THREE.BoxGeometry(0.15, 0.08, 0.09), bootDark, 0, -0.76, 0.075);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Body: skirt, belt, shirt and cow-print vest ----------
    // Denim skirt from waist (1.10) to hem (0.72).
    add(body, new THREE.CylinderGeometry(0.27, 0.46, 0.38, 12), skirtMat, 0, 0.91, 0);
    add(body, new THREE.CylinderGeometry(0.462, 0.482, 0.07, 12), skirtDark, 0, 0.745, 0);
    // Belt and buckle over the waist.
    add(body, new THREE.CylinderGeometry(0.283, 0.283, 0.07, 12), bootDark, 0, 1.115, 0);
    add(body, new THREE.BoxGeometry(0.10, 0.06, 0.028), goldMat, 0, 1.115, -0.288);
    // Pink shirt block.
    add(body, new THREE.BoxGeometry(0.44, 0.34, 0.30), shirtMat, 0, 1.29, 0);
    // Vest: white front panels either side of the shirt opening, side
    // wraps and a back panel — every panel proud of the shirt block.
    add(body, new THREE.BoxGeometry(0.145, 0.33, 0.032), vestMat, -0.14, 1.29, -0.163);
    add(body, new THREE.BoxGeometry(0.145, 0.33, 0.032), vestMat, 0.14, 1.29, -0.163);
    add(body, new THREE.BoxGeometry(0.032, 0.33, 0.28), vestMat, -0.228, 1.29, 0);
    add(body, new THREE.BoxGeometry(0.032, 0.33, 0.28), vestMat, 0.228, 1.29, 0);
    add(body, new THREE.BoxGeometry(0.42, 0.33, 0.032), vestMat, 0, 1.29, 0.163);
    // Cow patches: irregular black blobs sitting proud on the vest
    // panels — front left, front right, both sides and the back.
    add(body, new THREE.BoxGeometry(0.075, 0.10, 0.014), patchMat, -0.155, 1.36, -0.182, 0, 0, 0.3);
    add(body, new THREE.BoxGeometry(0.055, 0.045, 0.014), patchMat, -0.115, 1.205, -0.182, 0, 0, -0.4);
    add(body, new THREE.BoxGeometry(0.06, 0.085, 0.014), patchMat, 0.15, 1.235, -0.182, 0, 0, 0.9);
    add(body, new THREE.BoxGeometry(0.045, 0.04, 0.014), patchMat, 0.125, 1.395, -0.182, 0, 0, 0.2);
    add(body, new THREE.BoxGeometry(0.014, 0.09, 0.07), patchMat, -0.247, 1.33, 0.03, 0, 0, 0.4);
    add(body, new THREE.BoxGeometry(0.014, 0.065, 0.055), patchMat, 0.247, 1.26, -0.04, 0, 0, -0.6);
    add(body, new THREE.BoxGeometry(0.11, 0.08, 0.014), patchMat, -0.09, 1.345, 0.182, 0, 0, -0.25);
    add(body, new THREE.BoxGeometry(0.07, 0.105, 0.014), patchMat, 0.115, 1.225, 0.182, 0, 0, 0.5);
    // Shoulders in shirt pink, over the vest's top edge.
    add(body, new THREE.SphereGeometry(0.095, 7, 6), shirtMat, -0.26, 1.425, 0);
    add(body, new THREE.SphereGeometry(0.095, 7, 6), shirtMat, 0.26, 1.425, 0);
    // Bandana: a red ring at the neck, a knot, and a pointed bib.
    add(body, new THREE.CylinderGeometry(0.105, 0.115, 0.055, 10), bandanaMat, 0, 1.455, 0);
    add(body, new THREE.CylinderGeometry(0.03, 0.155, 0.15, 4), bandanaMat, 0, 1.375, -0.175, 0.15, Math.PI / 4, 0);
    add(body, new THREE.SphereGeometry(0.038, 6, 5), bandanaMat, 0.06, 1.435, -0.135);
    // Neck.
    add(body, new THREE.CylinderGeometry(0.07, 0.08, 0.10, 7), skinMat, 0, 1.475, 0);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.40) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.325 * side, 1.40, 0);
      cg.add(arm);
      // Pink sleeve, white vest cuff, forearm and hand.
      add(arm, new THREE.BoxGeometry(0.15, 0.17, 0.165), shirtMat, 0, -0.075, 0);
      add(arm, new THREE.BoxGeometry(0.16, 0.05, 0.175), vestMat, 0, -0.175, 0);
      add(arm, new THREE.BoxGeometry(0.115, 0.22, 0.125), skinMat, 0, -0.30, 0);
      add(arm, new THREE.SphereGeometry(0.058, 6, 5), skinMat, 0, -0.445, -0.005);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // ---------- Head (group pivoted at the neck, y = 1.48) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.48, 0);
    cg.add(head);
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
    // Lash flicks at the outer eye corners.
    add(faceNeutral, new THREE.BoxGeometry(0.035, 0.016, 0.016), darkMat, -0.125, 0.185, -0.162, 0, 0, 0.5);
    add(faceNeutral, new THREE.BoxGeometry(0.035, 0.016, 0.016), darkMat, 0.125, 0.185, -0.162, 0, 0, -0.5);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, -0.08, 0.225, -0.17);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, 0.08, 0.225, -0.17);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, -0.115, 0.07, -0.155);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, 0.115, 0.07, -0.155);
    // Freckles across the cheeks.
    add(head, new THREE.SphereGeometry(0.011, 5, 4), hairDark, -0.095, 0.095, -0.163);
    add(head, new THREE.SphereGeometry(0.011, 5, 4), hairDark, -0.135, 0.075, -0.152);
    add(head, new THREE.SphereGeometry(0.011, 5, 4), hairDark, 0.095, 0.095, -0.163);
    add(head, new THREE.SphereGeometry(0.011, 5, 4), hairDark, 0.135, 0.075, -0.152);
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
    seg(faceHappy, -0.118, 0.233, -0.042, 0.253, 0.02);
    seg(faceHappy, 0.042, 0.253, 0.118, 0.233, 0.02);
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
    seg(faceSad, -0.118, 0.211, -0.042, 0.263, 0.02);
    seg(faceSad, 0.042, 0.263, 0.118, 0.211, 0.02);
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
    // Hair: cap, fringe and a back fall between the braids.
    add(head, new THREE.BoxGeometry(0.34, 0.12, 0.32), hairMat, 0, 0.295, 0.005);
    add(head, new THREE.BoxGeometry(0.36, 0.06, 0.10), hairMat, 0, 0.27, -0.14);
    add(head, new THREE.BoxGeometry(0.26, 0.34, 0.06), hairMat, 0, 0.02, 0.175);

    // Two long braids (children of head): stacked, alternating-shade
    // beads running down the front of each shoulder, red ties at the
    // ends and a little tail spike below each tie.
    function buildBraid(side) {
      var ys = [0.06, -0.045, -0.15, -0.255];
      for (var i = 0; i < ys.length; i++) {
        add(head, new THREE.SphereGeometry(0.052, 6, 5), i % 2 ? hairDark : hairMat,
          0.205 * side, ys[i], -0.085 - i * 0.012, 0, 0, 0, 1, 1.15, 1);
      }
      add(head, new THREE.BoxGeometry(0.055, 0.035, 0.055), bandanaMat, 0.205 * side, -0.325, -0.125);
      add(head, new THREE.ConeGeometry(0.032, 0.09, 5), hairDark, 0.205 * side, -0.385, -0.132, Math.PI, 0, 0);
    }
    buildBraid(-1);
    buildBraid(1);

    // ---------- Cowboy hat (child of head) ----------
    var hat = new THREE.Group();
    hat.position.set(0, 0.315, 0.005);
    hat.rotation.x = 0.045;
    head.add(hat);
    // Wide brim with curled-up sides, a dark band and a pinched crown.
    add(hat, new THREE.CylinderGeometry(0.345, 0.345, 0.035, 14), hatMat, 0, 0, 0);
    add(hat, new THREE.BoxGeometry(0.16, 0.032, 0.30), hatMat, -0.315, 0.028, 0, 0, 0, 0.38);
    add(hat, new THREE.BoxGeometry(0.16, 0.032, 0.30), hatMat, 0.315, 0.028, 0, 0, 0, -0.38);
    add(hat, new THREE.CylinderGeometry(0.20, 0.205, 0.05, 12), hatDark, 0, 0.035, 0);
    add(hat, new THREE.CylinderGeometry(0.155, 0.185, 0.15, 10), hatMat, 0, 0.105, 0);
    add(hat, new THREE.BoxGeometry(0.07, 0.10, 0.05), hatDark, -0.075, 0.115, -0.155, -0.25, 0, 0.18);
    add(hat, new THREE.BoxGeometry(0.07, 0.10, 0.05), hatDark, 0.075, 0.115, -0.155, -0.25, 0, -0.18);
    add(hat, new THREE.BoxGeometry(0.05, 0.035, 0.02), goldMat, 0, 0.035, -0.207);

    cg.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      hat: hat
    };
    cg.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    cg.userData.setFaceplate = setFaceplate;
    return cg;
  }

  return { buildCowgirl: buildCowgirl };
}));
