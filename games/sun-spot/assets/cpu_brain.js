/* ================================================================
   CPU BRAIN v1 — the shared, knob-driven CPU brain for Trivia Party.
   ONE brain for every piece; difficulty is knobs, never new code.
   Source of truth: ~/workspace/trivia-party/ai/cpu_brain.js
   Pieces embed a byte copy as assets/cpu_brain.js (see characters/PLUG.md).

   API:
     var brain = CpuBrain.create("test" | "easy" | "normal" | "hard" [, overrides]);
     var out = brain.think(dt, ctx);   // call once per frame per CPU player
       ctx = {
         x, z,                          // the CPU player's position
         target:  {x, z} | null,        // a single goal point (may move)
         targets: [{x, z, score}] | null,// candidate goals; brain picks by score/smarts
         hazard:  {x, z, r} | null,     // a point to flee (r = danger radius)
         roamRadius: number,            // wander bounds around (0,0) when no goal
         engageRange: number            // optional: distance at which the action engages
       }
       out = { ax, ay, a }              // steering vector (pre-normalized by speedScale)
                                        // + action button held
   Behavior core: SEEK a goal point, FLEE a hazard point, WANDER when
   goalless, ENGAGE (hold the action) near the goal. Difficulty knobs:
     reactionDelay — seconds between decisions; the brain steers at a
                     snapshot of the world taken on each decision tick.
     mistakeRate   — probability a decision is a blunder (random goal).
     targetSmarts  — probability of picking the best-scored target;
                     also scales hazard-flee strength and aim quality.
     speedScale    — steering magnitude.
     actionRate    — probability an in-range decision starts an engage.
   ================================================================ */
(function (global) {
  "use strict";

  var PRESETS = {
    // "test" reproduces the deliberately dumb solo-test fillers the
    // locked minigames shipped with: slow to react, frequent blunders,
    // weak fleeing, sloppy aim, charges at whoever with terrible judgment.
    test:   { reactionDelay: 0.50, mistakeRate: 0.35, targetSmarts: 0.15, speedScale: 0.70, actionRate: 0.80 },
    easy:   { reactionDelay: 0.35, mistakeRate: 0.25, targetSmarts: 0.35, speedScale: 0.85, actionRate: 0.70 },
    normal: { reactionDelay: 0.22, mistakeRate: 0.12, targetSmarts: 0.65, speedScale: 0.95, actionRate: 0.75 },
    hard:   { reactionDelay: 0.10, mistakeRate: 0.04, targetSmarts: 0.90, speedScale: 1.00, actionRate: 0.85 }
  };

  function rand(a, b) { return a + Math.random() * (b - a); }

  function create(presetName, overrides) {
    var knobs = {};
    var base = PRESETS[presetName] || PRESETS.test;
    for (var k in base) knobs[k] = base[k];
    if (overrides) for (var k2 in overrides) knobs[k2] = overrides[k2];

    var s = {
      knobs: knobs,
      preset: PRESETS[presetName] ? presetName : "test",
      decideT: 0,               // time until the next decision tick
      goalX: 0, goalZ: 0,       // snapshot goal point (set on decision ticks)
      hasGoal: false,
      wanderX: 0, wanderZ: 0, hasWander: false,
      engage: false, engageT: 0, restT: rand(0.4, 1.2),
      aimErr: 0
    };

    function pickGoal(ctx) {
      // Blunder: ignore everything and head somewhere random.
      if (Math.random() < knobs.mistakeRate) {
        var a = Math.random() * Math.PI * 2, r = Math.random() * (ctx.roamRadius || 6);
        s.goalX = Math.cos(a) * r; s.goalZ = Math.sin(a) * r; s.hasGoal = true;
        return;
      }
      var t = null;
      if (ctx.targets && ctx.targets.length) {
        if (Math.random() < knobs.targetSmarts) {
          t = ctx.targets[0];
          for (var i = 1; i < ctx.targets.length; i++)
            if (ctx.targets[i].score > t.score) t = ctx.targets[i];
        } else {
          t = ctx.targets[Math.floor(Math.random() * ctx.targets.length)];
        }
      } else if (ctx.target) {
        t = ctx.target;
      }
      if (t) { s.goalX = t.x; s.goalZ = t.z; s.hasGoal = true; }
      else s.hasGoal = false;
    }

    function think(dt, ctx) {
      var out = { ax: 0, ay: 0, a: false };
      s.decideT -= dt;

      // Engage bookkeeping (the action button): hold near the goal,
      // release, rest, repeat — cadence gated by the decision clock.
      if (s.engage) {
        s.engageT -= dt;
        if (s.engageT <= 0) { s.engage = false; s.restT = rand(0.9, 2.2); }
      } else if (s.restT > 0) {
        s.restT -= dt;
      }

      if (s.decideT <= 0) {
        s.decideT = knobs.reactionDelay * rand(0.8, 1.25);
        pickGoal(ctx);
        s.aimErr = rand(-1, 1) * (1 - knobs.targetSmarts) * 0.65;
        // Start an engage if we have a goal in range and feel like it.
        if (!s.engage && s.restT <= 0 && s.hasGoal) {
          var gd = Math.hypot(s.goalX - ctx.x, s.goalZ - ctx.z);
          var range = (typeof ctx.engageRange === "number") ? ctx.engageRange : 6;
          if (gd < range && Math.random() < knobs.actionRate) {
            s.engage = true;
            s.engageT = rand(2.0, 5.0);
          }
        }
        // Wander goal refresh.
        if (!s.hasGoal) {
          var wa = Math.random() * Math.PI * 2, wr = Math.random() * (ctx.roamRadius || 6);
          s.wanderX = Math.cos(wa) * wr; s.wanderZ = Math.sin(wa) * wr; s.hasWander = true;
        }
      }

      // Steering target: the snapshot goal, or the wander point.
      var tx = s.hasGoal ? s.goalX : s.wanderX;
      var tz = s.hasGoal ? s.goalZ : s.wanderZ;
      if (!s.hasGoal && !s.hasWander) return out;
      var dx = tx - ctx.x, dz = tz - ctx.z;
      var dd = Math.hypot(dx, dz);
      var ax = 0, ay = 0;
      if (dd > 0.4) {
        // Aim error rotates the seek direction (sloppy at low smarts).
        var ang = Math.atan2(dx, dz) + (s.engage ? s.aimErr : s.aimErr * 0.4);
        ax = Math.sin(ang); ay = Math.cos(ang);
      } else if (!s.hasGoal) {
        s.hasWander = false;   // arrived at the wander point; re-pick next tick
      }

      // Flee: blend away from the hazard when inside its radius.
      // Strength scales with smarts — the test brain barely bothers.
      if (ctx.hazard) {
        var hx = ctx.x - ctx.hazard.x, hz = ctx.z - ctx.hazard.z;
        var hd = Math.hypot(hx, hz);
        if (hd < ctx.hazard.r && hd > 0.001) {
          var w = (0.25 + 0.95 * knobs.targetSmarts) * (1 - hd / ctx.hazard.r);
          ax += (hx / hd) * w * 1.6; ay += (hz / hd) * w * 1.6;
        }
      }

      var m = Math.hypot(ax, ay);
      if (m > 0.001) {
        var cap = s.engage ? 1 : knobs.speedScale;
        if (m > cap) { ax = ax / m * cap; ay = ay / m * cap; }
      }
      out.ax = ax; out.ay = ay;
      out.a = s.engage;
      return out;
    }

    return { think: think, knobs: knobs, preset: s.preset };
  }

  var CpuBrain = { create: create, PRESETS: PRESETS, VERSION: 1 };
  global.CpuBrain = CpuBrain;
  if (typeof module !== "undefined" && module.exports) module.exports = CpuBrain;
})(typeof window !== "undefined" ? window : globalThis);
