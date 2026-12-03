// Steampunk Inventor player character — chunky low-poly, flat-shaded,
// code-built. Same visual language as the other Trivia Party character
// models: faceted geometry, simple flat materials, no textures, no
// external assets.
//
// Look: cream blouse under a brown leather corset, teal skirt, tall
// boots, a tool belt with pouches and a hanging gear, brass goggles
// resting on her forehead, auburn hair in a bun, and a steel wrench
// gripped in her right hand.
//
// Usage (browser, after THREE is loaded):
//   var steampunk = buildSteampunk(THREE);
//   scene.add(steampunk);
// Node:
//   var buildSteampunk = require('./steampunk_model').buildSteampunk;
//
// Conventions: forward is -Z, feet at y = 0, and the articulated groups
// are exposed on userData for animation:
//   userData.head, userData.armL, userData.armR (pivot at shoulder),
//   userData.legL, userData.legR (pivot at hip),
//   userData.wrench, userData.goggles.
// She is a WALKER, so — like every other walker in the cast — her
// userData deliberately does NOT expose a body group: only floaters
// (Ghost, Volt) do, and drivers classify anyone exposing one as a
// floater. The wrench is a child of the right arm group and the
// goggles are a child of the head group, so both follow their pivots.
//
// Decorative pieces sit slightly proud of their neighbours. No piece
// shares an exact face plane with the surface behind it.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildSteampunk = factory().buildSteampunk;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildSteampunk(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var skinMat = mat(0xf2c9a0);     // light warm skin (same as Princess)
    var hairMat = mat(0x7a3b1e);     // auburn hair
    var hairDark = mat(0x552812);    // darker auburn (bun, ends)
    var blouseMat = mat(0xf1e3c8);   // cream blouse
    var corsetMat = mat(0x6b4226);   // brown leather corset
    var corsetDark = mat(0x4c2c16);  // corset shading and belt
    var brassMat = mat(0xd9a441);    // brass fittings and gears
    var copperMat = mat(0xb87333);   // copper accents
    var skirtMat = mat(0x27635e);    // deep teal skirt
    var skirtDark = mat(0x1b4743);   // skirt shading, trousers
    var bootMat = mat(0x503218);     // tall boots
    var steelMat = mat(0xb9c0c7);    // wrench steel
    var steelDark = mat(0x747d86);   // wrench shading
    var glassMat = mat(0x46606e);    // goggle lenses
    var darkMat = mat(0x241a12);     // eyes, brows, mouth
    var cheekMat = mat(0xe58a6a);    // warm cheeks

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    // A little brass gear: a faceted hub ringed with eight teeth and a
    // dark axle dot. Built flat in XY so it can be pinned to a chest,
    // belt or strap like a badge.
    function buildGear(r) {
      var gear = new THREE.Group();
      add(gear, new THREE.CylinderGeometry(r, r, 0.026, 8), brassMat, 0, 0, 0, Math.PI / 2, 0, 0);
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        add(gear, new THREE.BoxGeometry(r * 0.42, r * 0.42, 0.026), brassMat,
          Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0, 0, 0, a);
      }
      add(gear, new THREE.CylinderGeometry(r * 0.34, r * 0.34, 0.032, 8), corsetDark, 0, 0, 0, Math.PI / 2, 0, 0);
      return gear;
    }

    var inv = new THREE.Group();
    var body = new THREE.Group();
    inv.add(body);

    // ---------- Legs (groups pivoted at the hip, y = 0.80) ----------
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(0.13 * side, 0.80, 0);
      inv.add(leg);
      // Trouser thigh above a tall leather boot.
      add(leg, new THREE.BoxGeometry(0.15, 0.30, 0.16), skirtDark, 0, -0.15, 0);
      add(leg, new THREE.BoxGeometry(0.158, 0.44, 0.168), bootMat, 0, -0.47, 0);
      // Brass boot buckle, proud of the boot front.
      add(leg, new THREE.BoxGeometry(0.07, 0.055, 0.022), brassMat, 0, -0.38, -0.092);
      // Boot foot: its base lands exactly on y = 0.
      add(leg, new THREE.BoxGeometry(0.165, 0.10, 0.27), bootMat, 0, -0.75, -0.04);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // ---------- Body: skirt, corset, blouse, tool belt ----------
    // Skirt flare from waist (1.11) down to hem (0.75).
    add(body, new THREE.CylinderGeometry(0.26, 0.44, 0.36, 12), skirtMat, 0, 0.93, 0);
    add(body, new THREE.CylinderGeometry(0.445, 0.465, 0.06, 12), skirtDark, 0, 0.765, 0);
    // Corset with a darker front panel, brass lacing strips and a row
    // of brass studs down the front.
    add(body, new THREE.BoxGeometry(0.42, 0.36, 0.29), corsetMat, 0, 1.26, 0);
    add(body, new THREE.BoxGeometry(0.30, 0.32, 0.024), corsetDark, 0, 1.26, -0.148);
    add(body, new THREE.BoxGeometry(0.028, 0.30, 0.026), brassMat, -0.085, 1.26, -0.158);
    add(body, new THREE.BoxGeometry(0.028, 0.30, 0.026), brassMat, 0.085, 1.26, -0.158);
    for (var s = 0; s < 3; s++) {
      add(body, new THREE.SphereGeometry(0.020, 6, 5), copperMat, 0, 1.37 - s * 0.11, -0.168);
    }
    // Cream blouse above the corset, and the neck.
    add(body, new THREE.BoxGeometry(0.40, 0.11, 0.28), blouseMat, 0, 1.475, 0);
    add(body, new THREE.CylinderGeometry(0.07, 0.08, 0.10, 7), skinMat, 0, 1.53, 0);
    // Chest gear badge, pinned over her left side.
    var chestGear = buildGear(0.052);
    chestGear.position.set(-0.125, 1.345, -0.168);
    body.add(chestGear);
    // Tool belt over the skirt waist: pouches front-left and front-
    // right, a brass buckle, and a small gear hanging at her right hip.
    add(body, new THREE.BoxGeometry(0.47, 0.095, 0.335), corsetDark, 0, 1.065, 0);
    add(body, new THREE.BoxGeometry(0.095, 0.065, 0.028), brassMat, 0, 1.065, -0.178);
    add(body, new THREE.BoxGeometry(0.115, 0.135, 0.065), corsetMat, -0.165, 1.02, -0.165, 0.06, 0, 0);
    add(body, new THREE.BoxGeometry(0.105, 0.115, 0.065), corsetMat, 0.17, 1.03, -0.16, -0.05, 0, 0);
    add(body, new THREE.BoxGeometry(0.125, 0.028, 0.075), brassMat, -0.165, 0.945, -0.165);
    var beltGear = buildGear(0.042);
    beltGear.position.set(0.245, 1.0, -0.09);
    beltGear.rotation.y = -0.5;
    body.add(beltGear);

    // ---------- Arms (groups pivoted at the shoulder, y = 1.44) ----------
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(0.315 * side, 1.44, 0);
      inv.add(arm);
      // Cream puff sleeve, leather cuff, bare forearm and hand.
      add(arm, new THREE.SphereGeometry(0.098, 7, 6), blouseMat, 0, -0.03, 0);
      add(arm, new THREE.BoxGeometry(0.115, 0.20, 0.125), blouseMat, 0, -0.155, 0);
      add(arm, new THREE.BoxGeometry(0.135, 0.065, 0.145), corsetMat, 0, -0.285, 0);
      add(arm, new THREE.BoxGeometry(0.105, 0.17, 0.115), skinMat, 0, -0.40, 0);
      add(arm, new THREE.SphereGeometry(0.058, 6, 5), skinMat, 0, -0.52, -0.005);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Wrench (child of armR): a steel handle gripped in the hand, with
    // an open crescent jaw at the top end. The wrench group is pitched
    // forward (rotation.x = -(π/2) + 0.3) and seated forward in the
    // fist, so the jaw points out in front of her (-Z) and slightly
    // up — held out, the same fix the Fairy's wand got — instead of
    // hanging down the front of her skirt.
    var wrench = new THREE.Group();
    wrench.position.set(0, -0.49, -0.15);
    wrench.rotation.x = -(Math.PI / 2) + 0.3;
    armR.add(wrench);
    add(wrench, new THREE.BoxGeometry(0.048, 0.30, 0.048), steelMat, 0, -0.08, 0);
    add(wrench, new THREE.TorusGeometry(0.058, 0.021, 6, 12, Math.PI * 1.45), steelDark,
      0, 0.115, 0, 0, 0, 2.35);
    add(wrench, new THREE.SphereGeometry(0.030, 6, 5), steelMat, 0, -0.245, 0);

    // ---------- Head (group pivoted at the neck, y = 1.54) ----------
    var head = new THREE.Group();
    head.position.set(0, 1.54, 0);
    inv.add(head);
    add(head, new THREE.BoxGeometry(0.32, 0.32, 0.30), skinMat, 0, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.06, 0.08, 0.06), skinMat, 0, 0.08, -0.17);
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
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, -0.08, 0.14, -0.16);
    add(faceNeutral, new THREE.SphereGeometry(0.028, 6, 5), darkMat, 0.08, 0.14, -0.16);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, -0.08, 0.205, -0.17);
    add(faceNeutral, new THREE.BoxGeometry(0.07, 0.02, 0.02), darkMat, 0.08, 0.205, -0.17);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, -0.115, 0.05, -0.155);
    add(head, new THREE.SphereGeometry(0.035, 6, 5), cheekMat, 0.115, 0.05, -0.155);
    add(faceNeutral, new THREE.BoxGeometry(0.085, 0.02, 0.02), darkMat, 0, 0.0, -0.16);

    // HAPPY — closed arc eyes (^^), brows raised with the inner ends up,
    // and a wide upturned smile. Same dark parts, bolder throws so the
    // read survives TV distance.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceHappy, ex2 - 0.037, 0.128, ex2, 0.162, 0.022);
      seg(faceHappy, ex2, 0.162, ex2 + 0.037, 0.128, 0.022);
    });
    seg(faceHappy, -0.118, 0.213, -0.042, 0.233, 0.02);
    seg(faceHappy, 0.042, 0.233, 0.118, 0.213, 0.02);
    seg(faceHappy, -0.068, 0.012, -0.035, -0.014, 0.022);
    seg(faceHappy, -0.035, -0.014, 0, -0.022, 0.022);
    seg(faceHappy, 0, -0.022, 0.035, -0.014, 0.022);
    seg(faceHappy, 0.035, -0.014, 0.068, 0.012, 0.022);

    // SAD — steep worried brows (inner ends high, outer ends dropped),
    // droopy sagging closed eyes, a downturned frown, and one pale-blue
    // tear under the left eye.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    seg(faceSad, -0.118, 0.191, -0.042, 0.243, 0.02);
    seg(faceSad, 0.042, 0.243, 0.118, 0.191, 0.02);
    [-0.08, 0.08].forEach(function (ex2) {
      seg(faceSad, ex2 - 0.036, 0.148, ex2, 0.126, 0.022);
      seg(faceSad, ex2, 0.126, ex2 + 0.036, 0.148, 0.022);
    });
    seg(faceSad, -0.063, -0.02, -0.031, -0.002, 0.022);
    seg(faceSad, -0.031, -0.002, 0, 0.004, 0.022);
    seg(faceSad, 0, 0.004, 0.031, -0.002, 0.022);
    seg(faceSad, 0.031, -0.002, 0.063, -0.02, 0.022);
    add(faceSad, new THREE.SphereGeometry(0.02, 6, 5), tearMat, -0.088, 0.052, -0.16, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, -0.17, 0.10, 0);
    add(head, new THREE.BoxGeometry(0.04, 0.08, 0.06), skinMat, 0.17, 0.10, 0);
    // Hair: cap, fringe, side locks and a back panel; the bun sits up
    // top behind the goggles.
    add(head, new THREE.BoxGeometry(0.34, 0.12, 0.32), hairMat, 0, 0.275, 0.005);
    add(head, new THREE.BoxGeometry(0.36, 0.06, 0.10), hairMat, 0, 0.25, -0.14);
    add(head, new THREE.BoxGeometry(0.06, 0.22, 0.10), hairMat, -0.185, 0.14, -0.02);
    add(head, new THREE.BoxGeometry(0.06, 0.22, 0.10), hairMat, 0.185, 0.14, -0.02);
    add(head, new THREE.BoxGeometry(0.34, 0.28, 0.07), hairMat, 0, 0.09, 0.17);
    add(head, new THREE.SphereGeometry(0.105, 7, 6), hairMat, 0, 0.345, 0.065);
    add(head, new THREE.SphereGeometry(0.048, 6, 5), hairDark, 0, 0.295, 0.105);

    // Goggles (child of head): a leather strap band around the head at
    // forehead height, with two brass-rimmed lenses resting proud at
    // the front — pushed up, not over the eyes.
    var goggles = new THREE.Group();
    goggles.position.set(0, 0.295, 0);
    goggles.rotation.x = -0.18;
    head.add(goggles);
    add(goggles, new THREE.BoxGeometry(0.345, 0.055, 0.315), corsetDark, 0, 0, 0.008);
    add(goggles, new THREE.CylinderGeometry(0.055, 0.055, 0.038, 10), brassMat, -0.088, 0.005, -0.158, Math.PI / 2, 0, 0);
    add(goggles, new THREE.CylinderGeometry(0.055, 0.055, 0.038, 10), brassMat, 0.088, 0.005, -0.158, Math.PI / 2, 0, 0);
    add(goggles, new THREE.CylinderGeometry(0.042, 0.042, 0.042, 10), glassMat, -0.088, 0.005, -0.162, Math.PI / 2, 0, 0);
    add(goggles, new THREE.CylinderGeometry(0.042, 0.042, 0.042, 10), glassMat, 0.088, 0.005, -0.162, Math.PI / 2, 0, 0);
    add(goggles, new THREE.BoxGeometry(0.055, 0.022, 0.03), copperMat, 0, 0.005, -0.158);

    inv.userData = {
      head: head,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      wrench: wrench,
      goggles: goggles
    };
    inv.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    inv.userData.setFaceplate = setFaceplate;
    return inv;
  }

  return { buildSteampunk: buildSteampunk };
}));
