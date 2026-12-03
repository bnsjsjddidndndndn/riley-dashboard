// Goat models — reusable animal asset for Trivia Party (first used by the
// Totem Memory minigame; built to be reused by a future animal map).
// Chunky low-poly, flat-shaded, code-built — same visual language as the
// character models (explorer_model.js) and the T-Rex (trex_model.js):
// faceted geometry, simple flat materials, no textures, no external assets.
//
// THREE TYPES, visibly different at a glance:
//   nubian   — tall, warm tan with white patches, LONG floppy ears hanging
//              beside the face, a convex "roman" nose, swept-back horns.
//   longhair — shaggy off-white/grey coat: a fringe of fur tufts over the
//              back, sides and legs, a long beard, curved horns.
//   pygmy    — small and stocky (0.68 scale), dark charcoal coat, pale
//              belly, short upright ears, short straight horns.
//
// Usage (browser, after THREE is loaded):
//   var goat = GoatModels.buildGoat(THREE, 'nubian');
//   scene.add(goat);
//   GoatModels.GOATS  // [{ key, name, builder }, ...] all three
// Node:
//   var GoatModels = require('./goat_models');
//
// Conventions: forward is -Z (house convention), feet at y = 0, origin on
// the ground between the hooves. Animation pivots are exposed on userData:
//   userData.head  — head+neck group, pivot at the neck base. Pitch it
//                    down (rotation.x negative tips the face down toward
//                    -Z... see note) for grazing and HEAD-BUTTS.
//   userData.legFL / legFR / legBL / legBR — leg groups, pivot at the
//                    hip/shoulder; swing rotation.x for a walk cycle.
//   userData.tail  — tail group at the rump; wag rotation.y / rotation.x.
//   userData.earL / userData.earR — ear groups where the type has them.
//   userData.body  — the whole-animal group (bob it for walk bounce).
// Head-butt recipe (game-side): pitch userData.head down fast while the
// goat lunges forward a step, then recover. Graze: slow head pitch down,
// hold, small side-to-side yaw (rotation.y) nibbling.

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    var api = factory();
    root.GoatModels = api;
    root.buildGoat = api.buildGoat;
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function mat(THREE, color) {
    return new THREE.MeshStandardMaterial({
      color: color, flatShading: true, roughness: 1, metalness: 0
    });
  }

  // Shared scaffolding: body group, four pivot legs, neck+head group, tail.
  // cfg: { scale, bodyColor, bellyColor, legColor, bodyLen, bodyH, shoulderY }
  function scaffold(THREE, cfg) {
    var g = new THREE.Group();
    var body = new THREE.Group();
    g.add(body);
    g.userData.body = body;

    var bodyMat = mat(THREE, cfg.bodyColor);
    var bellyMat = mat(THREE, cfg.bellyColor);
    var legMat = mat(THREE, cfg.legColor);
    var darkMat = mat(THREE, 0x2b2320);

    function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.rotation.set(rx || 0, ry || 0, rz || 0);
      m.scale.set(sx || 1, sy || 1, sz || 1);
      parent.add(m);
      return m;
    }
    g.userData._add = add;
    g.userData._mats = { body: bodyMat, belly: bellyMat, leg: legMat, dark: darkMat };

    // Torso: chunky squashed sphere + a slightly lower belly shell.
    add(body, new THREE.SphereGeometry(0.5, 7, 5), bodyMat,
      0, cfg.shoulderY, 0.02, 0, 0, 0, 0.62, cfg.bodyH, cfg.bodyLen);
    add(body, new THREE.SphereGeometry(0.5, 7, 5), bellyMat,
      0, cfg.shoulderY - 0.07, 0.0, 0, 0, 0, 0.55, cfg.bodyH * 0.88, cfg.bodyLen * 0.94);

    // Legs: pivot groups at hip/shoulder height so rotation.x swings them.
    var legGeo = new THREE.BoxGeometry(0.11, cfg.shoulderY, 0.13);
    function leg(x, z) {
      var pivot = new THREE.Group();
      pivot.position.set(x, cfg.shoulderY, z);
      var m = new THREE.Mesh(legGeo, legMat);
      m.position.set(0, -cfg.shoulderY / 2, 0);
      pivot.add(m);
      var hoof = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.17), darkMat);
      hoof.position.set(0, -cfg.shoulderY + 0.035, -0.02);
      pivot.add(hoof);
      body.add(pivot);
      return pivot;
    }
    g.userData.legFL = leg(-0.17, -0.30);
    g.userData.legFR = leg(0.17, -0.30);
    g.userData.legBL = leg(-0.17, 0.32);
    g.userData.legBR = leg(0.17, 0.32);

    // Neck + head: pivot at the neck base, front-top of the torso.
    var headG = new THREE.Group();
    headG.position.set(0, cfg.shoulderY + 0.18, -0.42);
    body.add(headG);
    g.userData.head = headG;
    // Neck: angled box rising forward out of the torso.
    add(headG, new THREE.BoxGeometry(0.20, 0.42, 0.24), bodyMat,
      0, 0.08, -0.05, 0.5, 0, 0);

    // Tail: short pivot at the rump.
    var tail = new THREE.Group();
    tail.position.set(0, cfg.shoulderY + 0.12, 0.50);
    add(tail, new THREE.BoxGeometry(0.09, 0.30, 0.09), bodyMat, 0, 0.10, 0.03, -0.5, 0, 0);
    body.add(tail);
    g.userData.tail = tail;

    if (cfg.scale && cfg.scale !== 1) g.scale.setScalar(cfg.scale);
    return g;
  }

  // Head furniture shared by all types: skull, snout, eyes, horns.
  // cfg: { snoutLen, snoutDrop, hornColor, hornLen, hornCurve, eyeColor }
  function furnishHead(THREE, g, cfg) {
    var add = g.userData._add;
    var mats = g.userData._mats;
    var headG = g.userData.head;
    var hornMat = mat(THREE, cfg.hornColor);
    var eyeMat = mat(THREE, 0x14100e);

    // Skull.
    add(headG, new THREE.BoxGeometry(0.30, 0.30, 0.34), mats.body, 0, 0.30, -0.16);
    // Snout: box stepping down/forward off the skull front.
    add(headG, new THREE.BoxGeometry(0.20, 0.20, cfg.snoutLen), mats.belly,
      0, 0.30 - cfg.snoutDrop, -0.16 - cfg.snoutLen / 2 - 0.10, cfg.snoutTilt || 0, 0, 0);
    // Nose tip + nostrils.
    add(headG, new THREE.BoxGeometry(0.16, 0.09, 0.06), mats.dark,
      0, 0.30 - cfg.snoutDrop - 0.02, -0.30 - cfg.snoutLen, 0, 0, 0);
    // Eyes: small dark boxes proud of the skull sides.
    add(headG, new THREE.BoxGeometry(0.05, 0.07, 0.07), eyeMat, -0.16, 0.36, -0.24);
    add(headG, new THREE.BoxGeometry(0.05, 0.07, 0.07), eyeMat, 0.16, 0.36, -0.24);
    // Horns: stacked shrinking boxes arcing back over the skull.
    for (var s = -1; s <= 1; s += 2) {
      var horn = new THREE.Group();
      horn.position.set(s * 0.10, 0.46, -0.10);
      var seg = 3;
      for (var i = 0; i < seg; i++) {
        var t = i / seg;
        var sz = cfg.hornLen * (1 - t * 0.55);
        add(horn, new THREE.BoxGeometry(0.07 - t * 0.03, 0.09, 0.07 - t * 0.03), hornMat,
          0, i * cfg.hornLen * 0.55, i * i * cfg.hornCurve, -cfg.hornCurve * 0.9, 0, s * 0.15)
          .position.z = i * i * cfg.hornCurve;
      }
      headG.add(horn);
    }
    return headG;
  }

  function ear(THREE, g, side, len, drop, matColor, flop) {
    var add = g.userData._add;
    var pivot = new THREE.Group();
    pivot.position.set(side * 0.16, 0.40, -0.14);
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.09, len, 0.13), mat(THREE, matColor));
    m.position.set(side * (flop ? 0.03 : 0.06), -drop, 0);
    m.rotation.z = side * (flop ? 0.25 : 0.9);
    pivot.add(m);
    g.userData.head.add(pivot);
    return pivot;
  }

  // ---- NUBIAN — long floppy ears, roman nose, tan + white patches -------
  function buildNubianGoat(THREE) {
    var g = scaffold(THREE, {
      scale: 1, bodyColor: 0xa9743f, bellyColor: 0xd9c39a, legColor: 0x8a5a30,
      bodyLen: 1.06, bodyH: 0.62, shoulderY: 0.78
    });
    var add = g.userData._add;
    var patchMat = mat(THREE, 0xe8ddc8);
    // White patches: one on the flank, one blaze down the back.
    add(g.userData.body, new THREE.SphereGeometry(0.5, 6, 4), patchMat,
      0.24, 0.82, 0.10, 0, 0, 0.4, 0.30, 0.34, 0.44);
    add(g.userData.body, new THREE.BoxGeometry(0.16, 0.06, 0.62), patchMat, 0, 1.06, 0.05);
    furnishHead(THREE, g, {
      snoutLen: 0.30, snoutDrop: 0.10, snoutTilt: 0.35,   // convex roman nose
      hornColor: 0x6e5136, hornLen: 0.30, hornCurve: 0.16
    });
    // The ears ARE the Nubian silhouette: long, wide, hanging straight down.
    g.userData.earL = ear(THREE, g, -1, 0.46, 0.20, 0x8a5a30, true);
    g.userData.earR = ear(THREE, g, 1, 0.46, 0.20, 0x8a5a30, true);
    // Small beard.
    add(g.userData.head, new THREE.BoxGeometry(0.07, 0.16, 0.05),
      mat(THREE, 0xd9c39a), 0, 0.02, -0.38);
    g.userData.goatType = 'nubian';
    return g;
  }

  // ---- LONGHAIR — shaggy coat fringe, long beard, curved horns ---------
  function buildLonghairGoat(THREE) {
    var g = scaffold(THREE, {
      scale: 1.04, bodyColor: 0xcfc8bb, bellyColor: 0xbdb4a2, legColor: 0xa89e8b,
      bodyLen: 1.10, bodyH: 0.66, shoulderY: 0.76
    });
    var add = g.userData._add;
    var furMat = mat(THREE, 0xe2dccf);
    var body = g.userData.body;
    // Fur fringe: rows of angled tufts hanging off the back and both flanks.
    var tuftGeo = new THREE.ConeGeometry(0.07, 0.30, 4);
    for (var i = 0; i < 9; i++) {
      var z = -0.42 + i * 0.11;
      add(body, tuftGeo, furMat, -0.30, 0.86, z, 0, 0, 0.7);
      add(body, tuftGeo, furMat, 0.30, 0.86, z, 0, 0, -0.7);
      add(body, tuftGeo, furMat, 0, 1.10, z, 0.3, 0, 0);
    }
    // Leg fringe.
    [g.userData.legFL, g.userData.legFR, g.userData.legBL, g.userData.legBR].forEach(function (lg) {
      var t = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), furMat);
      t.position.set(0, -0.42, 0); t.rotation.x = Math.PI;
      lg.add(t);
    });
    furnishHead(THREE, g, {
      snoutLen: 0.24, snoutDrop: 0.05, snoutTilt: 0.1,
      hornColor: 0x8a7a5f, hornLen: 0.36, hornCurve: 0.30
    });
    // Hairy forelock between the horns + the long beard.
    add(g.userData.head, new THREE.ConeGeometry(0.10, 0.26, 4), furMat, 0, 0.52, -0.14, 0.4, 0, 0);
    add(g.userData.head, new THREE.BoxGeometry(0.08, 0.30, 0.06), furMat, 0, -0.02, -0.36);
    // Short ears poking out sideways through the hair.
    g.userData.earL = ear(THREE, g, -1, 0.16, 0.02, 0xbdb4a2, false);
    g.userData.earR = ear(THREE, g, 1, 0.16, 0.02, 0xbdb4a2, false);
    g.userData.goatType = 'longhair';
    return g;
  }

  // ---- PYGMY — small, stocky, dark coat, upright ears ------------------
  function buildPygmyGoat(THREE) {
    var g = scaffold(THREE, {
      scale: 0.68, bodyColor: 0x4c4642, bellyColor: 0xcfc4b2, legColor: 0x3a3532,
      bodyLen: 1.16, bodyH: 0.72, shoulderY: 0.74
    });
    furnishHead(THREE, g, {
      snoutLen: 0.20, snoutDrop: 0.03, snoutTilt: 0.05,
      hornColor: 0x2e2a27, hornLen: 0.20, hornCurve: 0.05
    });
    // Short upright ears.
    g.userData.earL = ear(THREE, g, -1, 0.15, -0.04, 0x4c4642, false);
    g.userData.earR = ear(THREE, g, 1, 0.15, -0.04, 0x4c4642, false);
    // White socks.
    var sockMat = mat(THREE, 0xcfc4b2);
    [g.userData.legFL, g.userData.legFR, g.userData.legBL, g.userData.legBR].forEach(function (lg) {
      var s = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.15), sockMat);
      s.position.set(0, -0.68, 0);
      lg.add(s);
    });
    g.userData.goatType = 'pygmy';
    return g;
  }

  var GOATS = [
    { key: 'nubian',   name: 'Nubian',   builder: buildNubianGoat },
    { key: 'longhair', name: 'Longhair', builder: buildLonghairGoat },
    { key: 'pygmy',    name: 'Pygmy',    builder: buildPygmyGoat }
  ];

  function buildGoat(THREE, key) {
    for (var i = 0; i < GOATS.length; i++) {
      if (GOATS[i].key === key) return GOATS[i].builder(THREE);
    }
    return GOATS[0].builder(THREE);
  }

  return {
    buildGoat: buildGoat,
    buildNubianGoat: buildNubianGoat,
    buildLonghairGoat: buildLonghairGoat,
    buildPygmyGoat: buildPygmyGoat,
    GOATS: GOATS
  };
}));
