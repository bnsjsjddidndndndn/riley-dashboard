// Hovering ghost player character — chunky low-poly, flat-shaded, code-built.
// Same visual language as explorer_model.js / trex_model.js: faceted
// geometry, simple flat materials, no textures, no external assets.
//
// Look: the iOS ghost emoji — a rounded white sheet with a domed top, a
// wavy/scalloped bottom edge, two black oval eyes, and one open smiling
// mouth (dark oval with a lighter inner shape).
//
// Usage (browser, after THREE is loaded):
//   var ghost = buildGhost(THREE);
//   scene.add(ghost);
//   // Bob it: ghost.userData.body.position.y = baseY + Math.sin(t) * 0.08;
// Node:
//   var buildGhost = require('./ghost_model').buildGhost;
//
// Conventions: forward is -Z (face on the -Z side), NO legs — the body
// hovers, with its wavy bottom edge around y = 0.40 and total height
// ~1.5 units (y ≈ 0.40 to ≈ 1.90). The whole ghost lives inside
// userData.body (a Group) so a preview can bob it up and down; the face
// pieces live in userData.head so the face can turn/tilt separately.
//
// NOTE on coplanar faces: every piece is deliberately offset slightly
// proud of its neighbors. No two meshes share an exact face plane —
// flush faces flicker-fight (the z-fighting that once hit the board's
// ground and the T-Rex's brow), so the eyes/mouth sit proud of the sheet
// front and the scallops bulge proud of the sheet sides.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.buildGhost = factory().buildGhost;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function buildGhost(THREE) {
    function mat(color) {
      return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    }

    // Palette.
    var sheetMat = mat(0xf8f8f5); // white sheet body
    var darkMat = mat(0x1a1a1a);  // eyes, mouth opening
    var innerMat = mat(0xd97a7a); // lighter inner mouth

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }

    var ghost = new THREE.Group();

    // Body group: contains the whole ghost, so bobbing this group bobs
    // everything (sheet + face) together.
    var body = new THREE.Group();
    ghost.add(body);

    // ---------- Sheet: domed top over a straight-sided skirt ----------
    // Dome: low-segment sphere, squashed vertically, centred where the
    // skirt tops out so the two overlap (no flush seam). Top ≈ 1.90.
    add(body, new THREE.SphereGeometry(0.52, 10, 7), sheetMat,
      0, 1.45, 0, 0, 0, 0, 1, 0.87, 1);
    // Skirt: faceted cylinder from y ≈ 0.58 up to y ≈ 1.45, radius a
    // touch inside the dome (0.50 vs 0.52) so it never shares the dome's
    // silhouette plane.
    add(body, new THREE.CylinderGeometry(0.50, 0.50, 0.87, 10), sheetMat,
      0, 1.015, 0);

    // ---------- Wavy / scalloped bottom edge ----------
    // 8 squashed spheres ringing the skirt's foot. Each bottoms out at
    // y ≈ 0.40 (0.58 − 0.18); between neighbours the edge rises to
    // y ≈ 0.54, giving the sheet its wave. Their outer extent (≈ 0.56)
    // sits proud of the skirt sides (0.50) so the scallops read clearly.
    var i, angle, sx, sz;
    for (i = 0; i < 8; i++) {
      angle = (i / 8) * Math.PI * 2 + 0.3;
      sx = Math.cos(angle) * 0.38;
      sz = Math.sin(angle) * 0.34;
      add(body, new THREE.SphereGeometry(0.18, 8, 6), sheetMat, sx, 0.58, sz);
    }

    // ---------- Face (group pivoted near the face centre, y = 1.17) ----------
    // Front of the sheet is z = -0.50; every face piece is centred at
    // z ≤ -0.52 so it sits proud of the sheet, never flush with it.
    var head = new THREE.Group();
    head.position.set(0, 1.17, 0);
    body.add(head);

    // ----- Face plates (snap-on expression groups; one visible at a time).
    // The ghost face lives on the sheet: every plate is drawn in the
    // same sheet-face language — dark ovals and seg arcs sitting proud
    // of the sheet front (z = -0.50), features centred at z ≤ -0.52.
    // seg(): a thick dark box stretched between two points at z = -0.535.
    function seg(parent, x1, y1, x2, y2, thick) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy);
      return add(parent, new THREE.BoxGeometry(len, thick || 0.03, 0.03), darkMat,
        (x1 + x2) / 2, (y1 + y2) / 2, -0.535, 0, 0, Math.atan2(dy, dx));
    }

    // NEUTRAL — the original face, parts unmoved, just parented to the
    // plate group instead of the head. Zero visual change.
    var faceNeutral = new THREE.Group();
    faceNeutral.name = 'FACEPLATE_NEUTRAL';
    head.add(faceNeutral);
    // Two black oval eyes: tall spheres, flattened in Z.
    add(faceNeutral, new THREE.SphereGeometry(0.11, 8, 6), darkMat,
      -0.20, 0.15, -0.52, 0, 0, 0, 0.75, 1.25, 0.45);
    add(faceNeutral, new THREE.SphereGeometry(0.11, 8, 6), darkMat,
      0.20, 0.15, -0.52, 0, 0, 0, 0.75, 1.25, 0.45);

    // Open smiling mouth: dark oval, flattened in Z, front at ≈ -0.577.
    add(faceNeutral, new THREE.SphereGeometry(0.13, 8, 6), darkMat,
      0, -0.15, -0.525, 0, 0, 0, 0.95, 1.15, 0.40);
    // Lighter inner mouth, set a touch lower and 0.015 proud of the
    // dark oval's front (≈ -0.592) so it reads without z-fighting.
    add(faceNeutral, new THREE.SphereGeometry(0.08, 8, 6), innerMat,
      0, -0.19, -0.56, 0, 0, 0, 0.85, 0.90, 0.40);

    // HAPPY — big arc eyes (^^) and a bigger, wider open smile in the
    // same dark-oval + inner-mouth language, thrown bold for TV.
    var faceHappy = new THREE.Group();
    faceHappy.name = 'FACEPLATE_HAPPY';
    faceHappy.visible = false;
    head.add(faceHappy);
    seg(faceHappy, -0.268, 0.118, -0.20, 0.198, 0.035);
    seg(faceHappy, -0.20, 0.198, -0.132, 0.118, 0.035);
    seg(faceHappy, 0.132, 0.118, 0.20, 0.198, 0.035);
    seg(faceHappy, 0.20, 0.198, 0.268, 0.118, 0.035);
    add(faceHappy, new THREE.SphereGeometry(0.145, 8, 6), darkMat,
      0, -0.17, -0.53, 0, 0, 0, 1.1, 1.2, 0.40);
    add(faceHappy, new THREE.SphereGeometry(0.09, 8, 6), innerMat,
      0, -0.215, -0.565, 0, 0, 0, 0.9, 0.95, 0.40);

    // SAD — droopy flattened eye ovals (outer ends dropped), a seg
    // frown, and one pale-blue tear under the left eye.
    var tearMat = mat(0x6fa8dc);
    var faceSad = new THREE.Group();
    faceSad.name = 'FACEPLATE_SAD';
    faceSad.visible = false;
    head.add(faceSad);
    add(faceSad, new THREE.SphereGeometry(0.11, 8, 6), darkMat,
      -0.20, 0.095, -0.52, 0, 0, 0.30, 0.78, 0.60, 0.45);
    add(faceSad, new THREE.SphereGeometry(0.11, 8, 6), darkMat,
      0.20, 0.095, -0.52, 0, 0, -0.30, 0.78, 0.60, 0.45);
    seg(faceSad, -0.095, -0.24, 0, -0.188, 0.032);
    seg(faceSad, 0, -0.188, 0.095, -0.24, 0.032);
    add(faceSad, new THREE.SphereGeometry(0.022, 6, 5), tearMat, -0.20, -0.045, -0.53, 0, 0, 0, 1, 1.7, 0.7);

    function setFaceplate(name) {
      faceNeutral.visible = (name === 'neutral');
      faceHappy.visible = (name === 'happy');
      faceSad.visible = (name === 'sad');
    }

    ghost.userData = {
      body: body,
      head: head
    };
    ghost.userData.faceplates = { neutral: faceNeutral, happy: faceHappy, sad: faceSad };
    ghost.userData.setFaceplate = setFaceplate;
    return ghost;
  }

  return { buildGhost: buildGhost };
}));
