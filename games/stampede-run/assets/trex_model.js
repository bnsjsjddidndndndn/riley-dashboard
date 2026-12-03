// Chunky low-poly T-Rex — standalone Three.js model module.
// POLISH ROUND 1 (Stampede Run, cosmetic only): much denser detail —
// full tooth rows, cheek + nasal sculpting, throat pouch, shoulder and
// thigh muscle masses, a full dorsal plate ridge down the tail, bigger
// claws. Same base colors (the game recolors by exact hex), same jaw /
// head userData hooks, same overall envelope (~4.8 long x ~2.5 tall).
//
// Visual style matches the code-built dinosaurs in the Trivia Party board
// preview: faceted low-poly geometry, flat-shaded simple materials, chunky
// proportions. No external assets, no textures, no image files.
//
// WALK FIX (Stampede Run): the hind legs are now built on hip -> knee ->
// foot pivot chains (the articulation ported from the T-Rex Walk
// Preview's buildTrexArticulated) and trex.userData.updateWalk(dt,
// groundSpeed) drives a real alternating stride from the rex's actual
// ground speed. Every mesh is the SAME geometry in the SAME place at
// zero pivot rotation — the look, proportions and triangle count are
// unchanged; only the legs move. Pivots are Groups (no new geometry).
//
// Usage (browser, after THREE is loaded):
//   const trex = buildTrex(THREE);
//   scene.add(trex);
//   // Snap the jaw: trex.userData.jaw.rotation.x = -0.35 (open) / 0 (closed)
//   // Walk: call trex.userData.updateWalk(dt, groundSpeed) every frame.
//
// Orientation: forward is -Z (head at -Z, tail at +Z), feet at y ~= 0.
// Overall size: ~4.8 long (Z) x ~2.5 tall (Y) x ~1.2 wide (X).
// The jaw is a hinged group so animation code can open/close it later.

function buildTrex(THREE) {
  var mat = function (color) {
    return new THREE.MeshStandardMaterial({
      color: color,
      flatShading: true,
      roughness: 1,
      metalness: 0
    });
  };

  var bodyMat = mat(0x6f7d46); // muted green-brown
  var bellyMat = mat(0xcbb98a); // pale tan belly
  var darkMat = mat(0x3f4a2c); // dark green-brown (spikes, back)
  var boneMat = mat(0xf2ead2); // teeth and claws
  var blackMat = mat(0x1c1c1c); // eyes, nostrils

  var trex = new THREE.Group();

  function add(parent, geo, material, x, y, z, rx, ry, rz, sx, sy, sz) {
    var m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    parent.add(m);
    return m;
  }
  function pivot(parent, x, y, z) {
    var g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  // ---- Body: chunky low-segment sphere, squashed ----
  add(trex, new THREE.SphereGeometry(0.8, 7, 5), bodyMat,
    0, 1.5, 0.1, 0, 0, 0, 0.72, 0.68, 1.15);
  // Belly patch, slightly forward and low so it reads from the side.
  add(trex, new THREE.SphereGeometry(0.8, 7, 5), bellyMat,
    0, 1.32, -0.15, 0, 0, 0, 0.58, 0.52, 0.95);
  // Shoulder muscle masses where the body meets the neck.
  add(trex, new THREE.SphereGeometry(0.42, 7, 5), bodyMat, 0.34, 1.62, -0.52, 0, 0, 0, 0.8, 0.9, 1);
  add(trex, new THREE.SphereGeometry(0.42, 7, 5), bodyMat, -0.34, 1.62, -0.52, 0, 0, 0, 0.8, 0.9, 1);
  // Hip muscle masses over the leg tops.
  add(trex, new THREE.SphereGeometry(0.46, 7, 5), bodyMat, 0.4, 1.5, 0.32, 0, 0, 0, 0.75, 0.95, 1.05);
  add(trex, new THREE.SphereGeometry(0.46, 7, 5), bodyMat, -0.4, 1.5, 0.32, 0, 0, 0, 0.75, 0.95, 1.05);

  // ---- Neck: short, leaning forward into the head ----
  add(trex, new THREE.CylinderGeometry(0.42, 0.52, 0.55, 7), bodyMat,
    0, 1.85, -0.72, -0.35, 0, 0);
  // Neck fold + pale throat pouch hanging under the jaw line.
  add(trex, new THREE.CylinderGeometry(0.46, 0.5, 0.22, 7), bodyMat,
    0, 1.68, -0.62, -0.35, 0, 0);
  add(trex, new THREE.SphereGeometry(0.4, 7, 5), bellyMat,
    0, 1.52, -0.78, 0, 0, 0, 0.62, 0.55, 0.9);

  // ---- Head group (hinge point at the neck) ----
  var head = new THREE.Group();
  head.position.set(0, 2.12, -1.05);
  trex.add(head);

  // Big skull — the widest single part of the animal.
  add(head, new THREE.BoxGeometry(1.45, 0.72, 0.95), bodyMat, 0, 0.05, -0.1);
  // Snout, jutting forward and slightly down.
  add(head, new THREE.BoxGeometry(0.82, 0.48, 0.75), bodyMat, 0, -0.08, -0.72);
  // Chunky brow ridge. NOTE: its top must sit PROUD of the skull top (skull top
  // is y=0.41); an earlier y=0.32 put the brow top exactly flush with the skull
  // top, and the coplanar faces flicker-fought (the "glitching eyebrow").
  add(head, new THREE.BoxGeometry(1.25, 0.18, 0.3), darkMat, 0, 0.37, -0.45);
  // Small brow horns above the eyes + a nasal ridge down the snout.
  add(head, new THREE.ConeGeometry(0.07, 0.16, 5), darkMat, 0.52, 0.46, -0.42);
  add(head, new THREE.ConeGeometry(0.07, 0.16, 5), darkMat, -0.52, 0.46, -0.42);
  add(head, new THREE.BoxGeometry(0.3, 0.12, 0.62), darkMat, 0, 0.22, -0.78);
  // Cheek slabs at the jaw hinge, widening the rear skull.
  add(head, new THREE.BoxGeometry(0.18, 0.42, 0.5), bodyMat, 0.68, -0.05, 0.08);
  add(head, new THREE.BoxGeometry(0.18, 0.42, 0.5), bodyMat, -0.68, -0.05, 0.08);
  // Eyes, set into the sides of the wide skull.
  add(head, new THREE.SphereGeometry(0.09, 6, 5), blackMat, 0.66, 0.18, -0.42);
  add(head, new THREE.SphereGeometry(0.09, 6, 5), blackMat, -0.66, 0.18, -0.42);
  // Nostrils on the snout front.
  add(head, new THREE.SphereGeometry(0.04, 5, 4), blackMat, 0.18, 0.02, -1.1);
  add(head, new THREE.SphereGeometry(0.04, 5, 4), blackMat, -0.18, 0.02, -1.1);
  // Upper teeth: a full row of cones pointing down along the snout,
  // longest mid-row, plus a small front pair (the snout front is z=-1.1).
  [[-0.32, 0.10], [-0.52, 0.15], [-0.72, 0.18], [-0.9, 0.15], [-1.04, 0.11]].forEach(function (tz) {
    add(head, new THREE.ConeGeometry(0.05, tz[1], 5), boneMat, 0.3, -0.33 - (tz[1] - 0.14) / 2, tz[0], Math.PI, 0, 0);
    add(head, new THREE.ConeGeometry(0.05, tz[1], 5), boneMat, -0.3, -0.33 - (tz[1] - 0.14) / 2, tz[0], Math.PI, 0, 0);
  });
  add(head, new THREE.ConeGeometry(0.04, 0.1, 5), boneMat, 0.12, -0.33, -1.08, Math.PI, 0, 0);
  add(head, new THREE.ConeGeometry(0.04, 0.1, 5), boneMat, -0.12, -0.33, -1.08, Math.PI, 0, 0);

  // ---- Jaw group: hinged at the rear so it can snap open/closed ----
  var jaw = new THREE.Group();
  jaw.position.set(0, -0.22, 0.18);
  head.add(jaw);
  add(jaw, new THREE.BoxGeometry(0.78, 0.26, 0.95), bellyMat, 0, -0.08, -0.55);
  // Chin block at the jaw tip + side plates thickening the hinge.
  add(jaw, new THREE.BoxGeometry(0.6, 0.2, 0.24), bellyMat, 0, -0.1, -1.06);
  add(jaw, new THREE.BoxGeometry(0.14, 0.3, 0.4), bodyMat, 0.36, 0.0, -0.12);
  add(jaw, new THREE.BoxGeometry(0.14, 0.3, 0.4), bodyMat, -0.36, 0.0, -0.12);
  // Lower teeth pointing up: a full row that interlocks with the uppers.
  [[-0.34, 0.09], [-0.55, 0.13], [-0.76, 0.14], [-0.95, 0.1]].forEach(function (tz) {
    add(jaw, new THREE.ConeGeometry(0.045, tz[1], 5), boneMat, 0.27, 0.05 + tz[1] / 2, tz[0]);
    add(jaw, new THREE.ConeGeometry(0.045, tz[1], 5), boneMat, -0.27, 0.05 + tz[1] / 2, tz[0]);
  });

  // ---- Tiny arms: the signature. Upper arm, forearm, two-fingered hand ----
  [1, -1].forEach(function (side) {
    var x = 0.58 * side;
    add(trex, new THREE.BoxGeometry(0.14, 0.34, 0.14), bodyMat, x, 1.45, -0.8, -0.6, 0, 0);
    add(trex, new THREE.BoxGeometry(0.11, 0.26, 0.11), bodyMat, x, 1.28, -0.95, -1.1, 0, 0);
    add(trex, new THREE.ConeGeometry(0.035, 0.12, 4), boneMat, x - 0.03, 1.18, -1.05, -1.9, 0, 0);
    add(trex, new THREE.ConeGeometry(0.035, 0.12, 4), boneMat, x + 0.03, 1.18, -1.05, -1.9, 0, 0);
  });

  // ---- Thick hind legs with feet — ARTICULATED (walk fix) ----
  // The same meshes as before, with the same geometry, materials and
  // rotations, but parented into a hip -> knee -> foot pivot chain.
  // Each mesh's local offset is (original position - pivot position),
  // so at zero pivot rotation every mesh's world transform is IDENTICAL
  // to the old bolted-on legs: the standing silhouette does not change
  // by a single vertex.
  //   hip pivot  (x, 1.32, 0.18)             — top of the thigh
  //   knee pivot hip + (0, -0.52, -0.06)     — world (x, 0.80, 0.12)
  //   foot pivot knee + (0, -0.58, -0.14)    — world (x, 0.22, -0.02)
  var legs = {};
  [1, -1].forEach(function (side) {
    var x = 0.48 * side;
    var hip = pivot(trex, x, 1.32, 0.18);
    add(hip, new THREE.BoxGeometry(0.46, 0.8, 0.55), bodyMat, 0, -0.30, 0);
    // Muscular thigh bulge rides the hip.
    add(hip, new THREE.SphereGeometry(0.34, 7, 5), bodyMat, 0, -0.14, -0.02, 0, 0, 0, 0.72, 1, 0.95);
    var knee = pivot(hip, 0, -0.52, -0.06);
    add(knee, new THREE.BoxGeometry(0.32, 0.6, 0.34), bodyMat, 0, -0.30, 0);
    // Knee block on the shin.
    add(knee, new THREE.BoxGeometry(0.36, 0.24, 0.3), bodyMat, 0, -0.18, -0.18);
    var foot = pivot(knee, 0, -0.58, -0.14);
    add(foot, new THREE.BoxGeometry(0.42, 0.2, 0.72), bodyMat, 0, -0.10, -0.06);
    // Three toe claws pointing forward, longer and heavier than before.
    [-0.13, 0, 0.13].forEach(function (dx) {
      add(foot, new THREE.ConeGeometry(0.085, 0.3, 5), boneMat,
        dx, -0.12, -0.50, -Math.PI / 2, 0, 0);
    });
    // One rear dewclaw per foot.
    add(foot, new THREE.ConeGeometry(0.06, 0.18, 5), boneMat, 0, -0.10, 0.36, Math.PI / 2, 0, 0);
    legs[side > 0 ? 'R' : 'L'] = { hip: hip, knee: knee, foot: foot };
  });

  // ---- Long tapering tail, thick at the body, thin at the tip ----
  add(trex, new THREE.CylinderGeometry(0.06, 0.55, 1.8, 7), bodyMat,
    0, 1.62, 1.75, Math.PI / 2, 0, 0);
  // Tail muscle rings: two sleeves that thicken the base and mid tail.
  add(trex, new THREE.CylinderGeometry(0.4, 0.48, 0.5, 7), bodyMat,
    0, 1.64, 1.15, Math.PI / 2, 0, 0);
  add(trex, new THREE.CylinderGeometry(0.2, 0.3, 0.55, 7), bodyMat,
    0, 1.63, 1.95, Math.PI / 2, 0, 0);

  // ---- Dorsal ridge: a full row of plates from neck to tail tip,
  // ---- tallest over the hips, shrinking down the tail ----
  [[-0.72, 0.24, 1.98], [-0.4, 0.3, 2.05], [0.1, 0.32, 2.1], [0.6, 0.3, 2.0],
   [1.05, 0.24, 1.98], [1.5, 0.19, 1.95], [1.95, 0.15, 1.9], [2.35, 0.11, 1.82]].forEach(function (sp) {
    add(trex, new THREE.ConeGeometry(0.11, sp[1], 5), darkMat, 0, sp[2], sp[0]);
  });
  // Flank studs: a broken second row of small plates on each side.
  [-0.25, 0.35, 0.95].forEach(function (z) {
    add(trex, new THREE.ConeGeometry(0.07, 0.16, 4), darkMat, 0.52, 1.86, z, 0, 0, -0.5);
    add(trex, new THREE.ConeGeometry(0.07, 0.16, 4), darkMat, -0.52, 1.86, z, 0, 0, 0.5);
  });

  // Animation hooks for later use (jaw snap, head turns).
  trex.userData.jaw = jaw;
  trex.userData.head = head;

  // ---- Walk cycle (Stampede Run walk fix) ----
  // Joint layout and gait character ported from the T-Rex Walk
  // Preview's articulated model: an alternating stride, the knee
  // folding only while the leg swings forward, the foot rolling
  // through stance with a toe-off lift at the end (the preview's
  // -0.55 * (hip - bend) + push foot curve). The stride phase
  // advances by DISTANCE TRAVELLED, not by the clock: one full cycle
  // (two steps) covers strideLen of ground, where strideLen is the
  // ankle's own sweep — the ankle hangs ANKLE_DROP below the hip
  // pivot (0.52 thigh + 0.58 shin) and sits 0.20 ahead of the hip
  // line (the pivots' z offsets), so the straight leg rakes forward
  // by CHAIN_RAKE and the ankle's fore-aft sweep per step is
  // 2 * ANKLE_DROP * sin(hipAmp). Inside the cycle the hip drive is
  // phase-warped: during stance the ANKLE's angle sweeps so the
  // ankle itself travels linearly from plant to liftoff — the
  // planted foot moves backward through the body at exactly ground
  // speed for the whole step, no skating or sliding — and the
  // swing back is eased (smoothstep) with the knee folded for
  // clearance. Hip amplitude grows from the preview's walk
  // (0.52 rad at its 2.07 u/s reference) to a full run (0.78 rad)
  // as ground speed rises, lengthening the stride instead of just
  // spinning the legs faster.
  var ANKLE_DROP = 1.10;     // hip pivot -> ankle pivot, vertical (0.52 + 0.58)
  var CHAIN_RAKE = Math.atan2(0.20, 1.10); // straight leg's rest rake (rad)
  var WALK_HIP_AMP = 0.52;   // rad, at the walk reference speed
  var RUN_HIP_AMP = 0.78;    // rad, at full run speed
  var WALK_REF_SPEED = 2.07; // the preview walk cycle's matched ground speed
  var RUN_REF_SPEED = 12.98; // Stampede's grind pace: full run amp from here up
  function strideLen(amp) { return 4 * ANKLE_DROP * Math.sin(amp); }
  var walkState = { phase: 0, weight: 0, amp: WALK_HIP_AMP };
  trex.userData.legs = legs;
  trex.userData.walkState = walkState;
  // updateWalk(dt, groundSpeed): call every frame with the rex's real
  // ground speed in world units/second. groundSpeed <= 0 eases the
  // legs back to the standing rest pose — never marching in place.
  trex.userData.updateWalk = function (dt, groundSpeed) {
    var st = walkState;
    var target = groundSpeed > 0.05 ? 1 : 0;
    var dw = dt / 0.25;      // full blend in ~0.25 s either way
    st.weight += Math.max(-dw, Math.min(dw, target - st.weight));
    var ampT = WALK_HIP_AMP;
    if (groundSpeed > WALK_REF_SPEED) {
      var k = Math.min(1, (groundSpeed - WALK_REF_SPEED) / (RUN_REF_SPEED - WALK_REF_SPEED));
      ampT = WALK_HIP_AMP + (RUN_HIP_AMP - WALK_HIP_AMP) * k;
    }
    st.amp = ampT;
    if (groundSpeed > 0.05 && dt > 0) {
      st.phase += (groundSpeed * dt / strideLen(st.amp)) * Math.PI * 2;
    }
    var w = st.weight;
    var sinAmp = Math.sin(st.amp);
    var pair = [
      { leg: legs.R, ph: st.phase },
      { leg: legs.L, ph: st.phase + Math.PI }
    ];
    for (var i = 0; i < 2; i++) {
      var L = pair[i];
      // Leg cycle position: u = 0 at plant (foot down at the front),
      // u = 0.5 at liftoff, u = 1 at the next plant.
      var u = ((L.ph - Math.PI / 2) / (Math.PI * 2)) % 1;
      if (u < 0) u += 1;
      var hipA, bend, push;
      if (u < 0.5) {
        // STANCE: the ankle's own angle (hip + chain rake) sweeps so
        // the ankle travels linearly front -> back at exactly ground
        // speed — the planted foot stays planted.
        var ws = u * 2;
        var sinT = Math.sin(st.amp + CHAIN_RAKE) * (1 - ws)
                 - Math.sin(st.amp - CHAIN_RAKE) * ws;
        hipA = Math.asin(Math.max(-1, Math.min(1, sinT))) - CHAIN_RAKE;
        bend = 0;
        var pk = (ws - 0.7) / 0.3;   // toe-off lift in the last of stance
        push = pk > 0 ? 0.30 * pk * pk : 0;
      } else {
        // SWING: eased return to the front, knee folded for clearance.
        var wg = u * 2 - 1;
        var sm = wg * wg * (3 - 2 * wg);
        hipA = Math.asin(sinAmp * (2 * sm - 1));
        bend = 0.85 * Math.pow(Math.sin(Math.PI * wg), 1.3);
        push = 0;
      }
      L.leg.hip.rotation.x = hipA * w;
      L.leg.knee.rotation.x = -bend * w;
      L.leg.foot.rotation.x = (-0.55 * (hipA - bend) + push) * w;
    }
  };

  return trex;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildTrex: buildTrex };
}
if (typeof window !== 'undefined') {
  window.buildTrex = buildTrex;
}
