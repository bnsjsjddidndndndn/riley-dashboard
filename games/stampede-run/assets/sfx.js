/* ================================================================
   SFX — the shared sound engine for Trivia Party.
   ONE engine for every piece; games plug in by name, never new
   audio code. Source of truth: ~/workspace/trivia-party/sound/sfx.js
   Pieces will embed a byte copy (same pattern as the CPU brain).

   v2: EVERY set in the engine is now "golden" — layered, shaped,
   varied per play. Stampede Run, Hot Bomb, Firefly Night, Totem
   Heads and Bumper Ball were rebuilt first; Kraken Crash and
   Sun Spot were born golden at their builds; the universal kit,
   the menus and every remaining game set were completed in the
   same style afterward. Every original v1 recipe is preserved
   alongside as <name>_v1 for A/B comparison on the test page.

   Nearly every sound is synthesized in code with the Web Audio
   API — oscillators, noise buffers, filters, envelopes. The
   ordered exceptions are real recordings embedded as base64 and
   decoded in memory (meteor_rumble, kraken_roar,
   kraken_telegraph, and the bat material inside cave_ambience /
   night_bed) — still ZERO network requests.

   SOUND PASS (2026-11-02): the judged 2026-11-01 redo winners
   were promoted into the registry at their final slots
   (meteor_rumble = the FAINT take; kraken_roar /
   kraken_telegraph, snowroll_buzzer, cave_ambience, lava_bed,
   night_bed), the podium themes were registered (spring_theme
   existed composed but uninstalled; harvest_theme /
   golden_theme are the judged redo beds; christmas_theme
   stays out until judged), and stampede_roar's tail was
   trimmed (~0.35 s of trailing near-silence cut to ~0.05 s). The AudioContext is created /
   resumed on the first user gesture (browser autoplay rules) and
   every call fails silently if audio is unavailable.

   API:
     SFX.play(name [, opts])        fire a one-shot sound
       opts.vol    volume multiplier (default 1)
       opts.pitch  playback pitch multiplier (default 1)
       opts.power  0..1 intensity (e.g. Bumper Ball bump charge)
       opts.tier   "plain" | "silver" | "gold" (Target Gallery hit)
       opts.gold   true for gold variants (leaf ring)
       opts.step   0..9 sequence step (Totem note pitch)
     SFX.ambience(name)             start a looping ambience bed
     SFX.ambience(name, false)      stop that bed
     SFX.stopAmbience()             stop all beds
     SFX.setVolume(0..1)            master volume
     SFX.mute() / SFX.unmute() / SFX.toggleMute() / SFX.isMuted()
     SFX.unlock()                   force-create/resume the context
     SFX.state()                    "running" | "suspended" | "unavailable"
     SFX.list()                     { sounds: [...], ambience: [...] }

   INVENTORY (keyed by the events the shipped games actually have):
     Universal kit + menus + the built minigames. Kraken Crash's set
     was made at its build, born golden like the five rebuilt sets.
     Sun Spot's set was likewise made at its build, born golden.
     The trivia family was composed for the trivia segment
     (2026-11-01), verdicted good on the test board exactly as
     composed, and promoted into the registry unchanged.
     The four trivia beds were composed the same day as
     candidates in the same style; Ty picked trivia_bed_pizz
     (pizzicato) to install in the trivia test, and all four
     were registered unchanged.
   ================================================================ */
(function (global) {
  "use strict";

  var ctx = null, master = null, noiseBuf = null;
  var masterVol = 0.9, muted = false, curVolScale = 1;
  var amb = {};            // name -> { stop: fn }
  var gestureHooked = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
      return ctx;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    try {
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 22;
      comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.24;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : masterVol;
      master.connect(comp); comp.connect(ctx.destination);
      // Shared generated-impulse reverb bus (golden helpers send here)
      verbIn = ctx.createGain(); verbIn.gain.value = 0.9;
      var verb = ctx.createConvolver(); verb.buffer = makeIR(1.5, 2.6);
      verbIn.connect(verb); verb.connect(master);
      // 2s white-noise buffer, shared by every noise-based sound
      var len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; return null; }
    return ctx;
  }

  function hookGesture() {
    if (gestureHooked) return; gestureHooked = true;
    var kick = function () { ensure(); };
    try {
      ["pointerdown", "touchstart", "keydown", "mousedown"].forEach(function (ev) {
        global.addEventListener(ev, kick, { passive: true });
      });
    } catch (e) {}
  }
  hookGesture();

  function now() { return ctx ? ctx.currentTime : 0; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------- synthesis helpers ---------- */

  // One oscillator voice with a pitch ramp + gain envelope.
  // o: {f, f2, type, t (start offset), dur, vol, curve ("exp"|"lin")}
  function tone(o) {
    if (!ctx) return;
    var t0 = now() + (o.t || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    var f = o.f * (o.pitch || 1);
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(Math.max(20, f), t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2 * (o.pitch || 1)), t0 + o.dur);
    var v = o.vol * (o.volScale || 1) * curVolScale;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.a || 0.006));
    if (o.curve === "lin") g.gain.linearRampToValueAtTime(0.0001, t0 + o.dur);
    else g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + o.dur + 0.05);
  }

  // One filtered-noise voice. o: {dur, vol, type (filter), f, f2, q, t, loop, rate}
  function noise(o) {
    if (!ctx || !noiseBuf) return null;
    var t0 = now() + (o.t || 0);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = !!o.loop;
    src.playbackRate.value = o.rate || 1;
    var flt = ctx.createBiquadFilter();
    flt.type = o.type || "lowpass";
    flt.frequency.setValueAtTime(o.f || 1200, t0);
    if (o.f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t0 + o.dur);
    flt.Q.value = o.q || 0.8;
    var g = ctx.createGain();
    var v = o.vol * (o.volScale || 1) * curVolScale;
    if (o.loop) {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.a || 0.4));
    } else {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.a || 0.008));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    }
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(t0, Math.random() * 1.5);
    if (!o.loop) src.stop(t0 + o.dur + 0.05);
    return { src: src, gain: g, filter: flt };
  }

  /* ---------- golden helpers (v2) ----------
     Extended voices used by the rebuilt game sets: layering, real
     attack transients, a generated-impulse reverb, stereo width,
     tremolo / vibrato, soft distortion, per-play jitter. The v1
     helpers above are untouched — untouched games sound as before. */
  var verbIn = null;

  function makeIR(dur, decayPow) {
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decayPow);
      }
    }
    return buf;
  }
  function distCurve(k) {
    var n = 256, curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return curve;
  }
  // tone() fields + {jitter, am:{rate,depth}, fm:{rate,depth}, dist 0..1, verb 0..1, pan -1..1}
  function voice(o, dest) {
    if (!ctx) return;
    var t0 = now() + (o.t || 0);
    var p = (o.pitch || 1) * (o.jitter ? rand(1 - o.jitter, 1 + o.jitter) : 1);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(Math.max(20, o.f * p), t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2 * p), t0 + o.dur);
    var v = o.vol * (o.volScale || 1) * curVolScale;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.a || 0.005));
    if (o.curve === "lin") g.gain.linearRampToValueAtTime(0.0001, t0 + o.dur);
    else g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    var head = osc;
    if (o.dist) {
      var sh = ctx.createWaveShaper();
      sh.curve = distCurve(o.dist * 60); sh.oversample = "2x";
      osc.connect(sh); head = sh;
    }
    head.connect(g);
    var tail = g;
    if (o.pan && ctx.createStereoPanner) {
      var pn = ctx.createStereoPanner(); pn.pan.value = o.pan;
      g.connect(pn); tail = pn;
    }
    tail.connect(dest || master);
    if (o.verb && verbIn) {
      var gv = ctx.createGain(); gv.gain.value = o.verb;
      g.connect(gv); gv.connect(verbIn);
    }
    if (o.am) {
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = o.am.rate || 10;
      lg.gain.value = v * (o.am.depth || 0.3);
      lfo.connect(lg); lg.connect(g.gain);
      lfo.start(t0); lfo.stop(t0 + o.dur + 0.05);
    }
    if (o.fm) {
      var fl = ctx.createOscillator(), fg = ctx.createGain();
      fl.frequency.value = o.fm.rate || 6;
      fg.gain.value = o.fm.depth || 8;
      fl.connect(fg); fg.connect(osc.frequency);
      fl.start(t0); fl.stop(t0 + o.dur + 0.05);
    }
    osc.start(t0); osc.stop(t0 + o.dur + 0.05);
  }
  // noise() fields + {jitter, am:{rate,depth}, verb 0..1, pan -1..1}
  function nz(o) {
    if (!ctx || !noiseBuf) return null;
    var t0 = now() + (o.t || 0);
    var jp = o.jitter ? rand(1 - o.jitter, 1 + o.jitter) : 1;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = false;
    src.playbackRate.value = (o.rate || 1) * jp;
    var flt = ctx.createBiquadFilter();
    flt.type = o.type || "lowpass";
    flt.frequency.setValueAtTime(Math.max(30, (o.f || 1200) * jp), t0);
    if (o.f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2 * jp), t0 + (o.f2t || o.dur));
    flt.Q.value = o.q || 0.8;
    var g = ctx.createGain();
    var v = o.vol * (o.volScale || 1) * curVolScale;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.a || 0.006));
    if (o.curve === "lin") g.gain.linearRampToValueAtTime(0.0001, t0 + o.dur);
    else g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(flt); flt.connect(g);
    var tail = g;
    if (o.pan && ctx.createStereoPanner) {
      var pn = ctx.createStereoPanner(); pn.pan.value = o.pan;
      g.connect(pn); tail = pn;
    }
    tail.connect(master);
    if (o.verb && verbIn) {
      var gv = ctx.createGain(); gv.gain.value = o.verb;
      g.connect(gv); gv.connect(verbIn);
    }
    if (o.am) {
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = o.am.rate || 10;
      lg.gain.value = v * (o.am.depth || 0.3);
      lfo.connect(lg); lg.connect(g.gain);
      lfo.start(t0); lfo.stop(t0 + o.dur + 0.05);
    }
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + o.dur + 0.05);
    return { src: src, gain: g, filter: flt };
  }

  // A looping bed's output gain, for fade-in/out management.
  function bedGain(vol) {
    var g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), now() + 0.6);
    g.connect(master);
    return g;
  }
  function bedStop(nodes, timers) {
    return function () {
      var t = now();
      nodes.forEach(function (n) {
        try {
          if (n.gain) { n.gain.gain.cancelScheduledValues(t); n.gain.gain.setValueAtTime(n.gain.gain.value, t); n.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); }
        } catch (e) {}
        try { if (n.src) n.src.stop(t + 0.45); } catch (e) {}
        try { if (n.stop) n.stop(t + 0.45); } catch (e) {}
      });
      (timers || []).forEach(function (id) { clearInterval(id); clearTimeout(id); });
    };
  }
  // Looped noise routed into an arbitrary destination (bed sub-mix).
  function loopNoise(dest, o) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = o.rate || 1;
    var flt = ctx.createBiquadFilter();
    flt.type = o.type || "lowpass"; flt.frequency.value = o.f || 800; flt.Q.value = o.q || 0.6;
    var g = ctx.createGain(); g.gain.value = o.vol;
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(now(), Math.random() * 1.5);
    return { src: src, gain: g, filter: flt };
  }
  // Looped oscillator routed into a destination (hum / drone voices).
  function loopTone(dest, o) {
    var osc = ctx.createOscillator();
    osc.type = o.type || "sine"; osc.frequency.value = o.f;
    var g = ctx.createGain(); g.gain.value = o.vol;
    osc.connect(g); g.connect(dest);
    osc.start(now());
    return { src: osc, gain: g };
  }

  /* ================================================================
     ONE-SHOT SOUNDS. Each entry is fn(opts). Keyed by event names
     the games actually fire (confirmed against shipped sources).
     ================================================================ */
  var SOUNDS = {

    /* ---------- Universal kit (golden rebuild; v1 kept as _v1) ---------- */
    ui_click: function () {
      // A real button: fingertip snap, a short woody body tick, and
      // the faintest spring ring as the switch settles.
      nz({ dur: 0.025, vol: 0.16, type: "bandpass", f: 2500, q: 1.6, jitter: 0.06 });
      voice({ f: 660, f2: 470, type: "square", dur: 0.055, vol: 0.07, a: 0.002, jitter: 0.03 });
      voice({ f: 2350, type: "sine", dur: 0.05, vol: 0.018, t: 0.006, jitter: 0.04, verb: 0.1 });
      nz({ dur: 0.03, vol: 0.045, type: "highpass", f: 3400, jitter: 0.05 });
    },
    ui_click_v1: function () {
      tone({ f: 660, f2: 520, type: "square", dur: 0.06, vol: 0.10 });
      noise({ dur: 0.03, vol: 0.05, type: "highpass", f: 3000 });
    },
    ui_confirm: function () {
      // Two warm notes rising — mallet-soft attacks, a shared room
      // tail, and one sparkle partial crowning the second note.
      voice({ f: 523, type: "triangle", dur: 0.16, vol: 0.15, a: 0.004, jitter: 0.006, verb: 0.14 });
      voice({ f: 1047, type: "sine", dur: 0.1, vol: 0.035, a: 0.004, jitter: 0.006 });
      voice({ f: 784, type: "triangle", dur: 0.22, vol: 0.15, t: 0.07, a: 0.004, jitter: 0.006, verb: 0.16 });
      voice({ f: 1568, type: "sine", dur: 0.14, vol: 0.04, t: 0.07, a: 0.004, jitter: 0.006, verb: 0.1 });
      nz({ dur: 0.05, vol: 0.015, type: "bandpass", f: 3000, q: 2, t: 0.002, jitter: 0.05 });
    },
    ui_confirm_v1: function () {
      tone({ f: 523, type: "triangle", dur: 0.09, vol: 0.16 });
      tone({ f: 784, type: "triangle", dur: 0.14, vol: 0.16, t: 0.07 });
    },
    ui_back: function () {
      // The confirm played in retreat: the same two voices stepping
      // down, softer and shorter — you're leaving, not arriving.
      voice({ f: 784, type: "triangle", dur: 0.13, vol: 0.125, a: 0.004, jitter: 0.006, verb: 0.12 });
      voice({ f: 523, type: "triangle", dur: 0.18, vol: 0.125, t: 0.06, a: 0.004, jitter: 0.006, verb: 0.14 });
      voice({ f: 1047, type: "sine", dur: 0.09, vol: 0.028, t: 0.06, a: 0.004, jitter: 0.006 });
    },
    ui_back_v1: function () {
      tone({ f: 784, type: "triangle", dur: 0.08, vol: 0.14 });
      tone({ f: 523, type: "triangle", dur: 0.12, vol: 0.14, t: 0.06 });
    },
    player_join: function () {
      // A seat claimed: three rising notes with a soft pop on the
      // last one, like a cork of welcome.
      [392, 523, 659].forEach(function (f, i) {
        voice({ f: f, type: "triangle", dur: 0.16, vol: 0.135, t: i * 0.06, a: 0.004, jitter: 0.007, verb: 0.13 });
        voice({ f: f * 2, type: "sine", dur: 0.09, vol: 0.03, t: i * 0.06, a: 0.004, jitter: 0.007 });
      });
      nz({ dur: 0.03, vol: 0.05, type: "bandpass", f: 1500, q: 1.8, t: 0.12, jitter: 0.05 });
      voice({ f: 1319, type: "sine", dur: 0.2, vol: 0.035, t: 0.13, a: 0.005, verb: 0.2 });
    },
    player_join_v1: function () {
      tone({ f: 392, type: "triangle", dur: 0.08, vol: 0.15 });
      tone({ f: 523, type: "triangle", dur: 0.08, vol: 0.15, t: 0.06 });
      tone({ f: 659, type: "triangle", dur: 0.14, vol: 0.17, t: 0.12 });
    },
    ready_up: function () {
      // The ladder everyone knows, given wood and air: four mallet
      // notes climbing, each with its octave ghost, shimmer on top.
      [523, 587, 659, 784].forEach(function (f, i) {
        voice({ f: f, type: "triangle", dur: 0.18, vol: 0.085, t: i * 0.055, a: 0.005, jitter: 0.006, verb: 0.08 });
        voice({ f: f * 2, type: "sine", dur: 0.1, vol: 0.02, t: i * 0.055, a: 0.003, jitter: 0.006 });
      });
      voice({ f: 3520, type: "sine", dur: 0.22, vol: 0.016, t: 0.17, a: 0.01, am: { rate: 19, depth: 0.5 }, jitter: 0.01, verb: 0.18 });
    },
    ready_up_v1: function () {
      [523, 587, 659, 784].forEach(function (f, i) {
        tone({ f: f, type: "triangle", dur: 0.12, vol: 0.15, t: i * 0.055 });
      });
    },
    countdown_beep: function () {
      // A beep with a body: fundamental + third harmonic under a
      // hair of click, squared edges softened so it reads clean
      // on a TV across the room.
      voice({ f: 440, type: "sine", dur: 0.13, vol: 0.16, a: 0.003, jitter: 0.004 });
      voice({ f: 880, type: "sine", dur: 0.09, vol: 0.05, a: 0.003, jitter: 0.004 });
      voice({ f: 1320, type: "triangle", dur: 0.05, vol: 0.02, a: 0.002 });
      nz({ dur: 0.015, vol: 0.03, type: "bandpass", f: 2600, q: 2, jitter: 0.05 });
    },
    countdown_beep_v1: function () {
      tone({ f: 440, type: "square", dur: 0.11, vol: 0.13 });
    },
    countdown_go: function () {
      // GO: the beep grown up — octave stack, driven edge, a rush
      // of air behind it, and a sub thump you feel in the couch.
      voice({ f: 880, type: "square", dur: 0.34, vol: 0.085, a: 0.003, dist: 0.2, jitter: 0.003, verb: 0.1 });
      voice({ f: 880, type: "sine", dur: 0.36, vol: 0.13, a: 0.003, jitter: 0.003 });
      voice({ f: 1320, type: "triangle", dur: 0.32, vol: 0.085, a: 0.003, jitter: 0.003, verb: 0.12 });
      voice({ f: 110, type: "sine", dur: 0.3, vol: 0.09, a: 0.004, jitter: 0.005 });
      nz({ dur: 0.22, vol: 0.05, type: "highpass", f: 4200, a: 0.01, jitter: 0.03, verb: 0.1 });
    },
    countdown_go_v1: function () {
      tone({ f: 880, type: "square", dur: 0.34, vol: 0.16 });
      tone({ f: 1320, type: "triangle", dur: 0.34, vol: 0.10 });
      noise({ dur: 0.2, vol: 0.05, type: "highpass", f: 4000 });
    },
    results_jingle: function () {
      // Four notes up the scale with mallet warmth and room, then
      // the little crown note and a breath of sparkle dust.
      [523, 659, 784, 1047].forEach(function (f, i) {
        voice({ f: f, type: "triangle", dur: 0.26, vol: 0.14, t: i * 0.11, a: 0.004, jitter: 0.006, verb: 0.16 });
        voice({ f: f * 2, type: "sine", dur: 0.13, vol: 0.032, t: i * 0.11, a: 0.004, jitter: 0.006 });
      });
      voice({ f: 1319, type: "sine", dur: 0.44, vol: 0.09, t: 0.44, a: 0.005, jitter: 0.005, verb: 0.22 });
      voice({ f: 2637, type: "sine", dur: 0.3, vol: 0.025, t: 0.46, a: 0.006, verb: 0.25 });
      nz({ dur: 0.3, vol: 0.012, type: "highpass", f: 7000, t: 0.44, a: 0.05 });
    },
    results_jingle_v1: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        tone({ f: f, type: "triangle", dur: 0.22, vol: 0.16, t: i * 0.11 });
      });
      tone({ f: 1319, type: "sine", dur: 0.4, vol: 0.10, t: 0.44 });
    },
    coin: function (o) {
      // The arcade two-tone, struck in real metal: inharmonic
      // partials on both notes so it pings instead of beeping.
      var p = (o && o.pitch) || 1;
      voice({ f: 988 * p, type: "square", dur: 0.07, vol: 0.055, a: 0.002, jitter: 0.005 });
      voice({ f: 988 * p, type: "sine", dur: 0.09, vol: 0.085, a: 0.002, jitter: 0.005, verb: 0.08 });
      voice({ f: 988 * 2.76 * p, type: "sine", dur: 0.05, vol: 0.02, a: 0.002 });
      voice({ f: 1319 * p, type: "square", dur: 0.2, vol: 0.05, t: 0.06, a: 0.002, jitter: 0.005 });
      voice({ f: 1319 * p, type: "sine", dur: 0.24, vol: 0.085, t: 0.06, a: 0.002, jitter: 0.005, verb: 0.1 });
      voice({ f: 1319 * 2.76 * p, type: "sine", dur: 0.12, vol: 0.018, t: 0.06, a: 0.002 });
      nz({ dur: 0.015, vol: 0.025, type: "bandpass", f: 3600, q: 2, jitter: 0.05 });
    },
    coin_v1: function (o) {
      var p = (o && o.pitch) || 1;
      tone({ f: 988 * p, type: "square", dur: 0.07, vol: 0.11 });
      tone({ f: 1319 * p, type: "square", dur: 0.22, vol: 0.11, t: 0.06 });
    },
    win_fanfare: function () {
      // A pocket brass section: three hits then the held chord,
      // lightly driven saws + triangle warmth + the crowd-noise
      // sparkle on the resolution.
      [523, 523, 523, 659, 784, 1047].forEach(function (f, i) {
        var last = i === 5;
        voice({ f: f, type: "sawtooth", dur: last ? 0.55 : 0.14, vol: 0.048, t: i * 0.115, a: 0.006, dist: 0.22, jitter: 0.004, verb: 0.14 });
        voice({ f: f, type: "triangle", dur: last ? 0.55 : 0.14, vol: 0.085, t: i * 0.115, a: 0.006, jitter: 0.004, verb: 0.12 });
        voice({ f: f * 2, type: "sine", dur: last ? 0.4 : 0.1, vol: 0.025, t: i * 0.115, a: 0.006, jitter: 0.004 });
      });
      voice({ f: 262, type: "triangle", dur: 0.6, vol: 0.11, t: 0.46, a: 0.008, jitter: 0.004, verb: 0.14 });
      voice({ f: 131, type: "sine", dur: 0.6, vol: 0.07, t: 0.46, a: 0.008 });
      nz({ dur: 0.42, vol: 0.035, type: "highpass", f: 5000, t: 0.46, a: 0.03, verb: 0.18 });
    },
    win_fanfare_v1: function () {
      [523, 523, 523, 659, 784, 1047].forEach(function (f, i) {
        tone({ f: f, type: "square", dur: i === 5 ? 0.5 : 0.13, vol: 0.11, t: i * 0.115 });
      });
      tone({ f: 262, type: "triangle", dur: 0.55, vol: 0.12, t: 0.46 });
      noise({ dur: 0.4, vol: 0.04, type: "highpass", f: 5000, t: 0.46 });
    },
    lose_sting: function () {
      // Three steps down into the minor, the last one sagging —
      // vibrato arriving late like the note gives up.
      voice({ f: 392, type: "triangle", dur: 0.2, vol: 0.135, a: 0.005, jitter: 0.005, verb: 0.12 });
      voice({ f: 370, type: "triangle", dur: 0.2, vol: 0.135, t: 0.16, a: 0.005, jitter: 0.005, verb: 0.12 });
      voice({ f: 349, f2: 344, type: "triangle", dur: 0.4, vol: 0.135, t: 0.32, a: 0.005, fm: { rate: 5.5, depth: 3 }, jitter: 0.005, verb: 0.14 });
      voice({ f: 196, type: "sine", dur: 0.42, vol: 0.06, t: 0.32, a: 0.006, verb: 0.1 });
      nz({ dur: 0.1, vol: 0.012, type: "lowpass", f: 900, t: 0.3, a: 0.02 });
    },
    lose_sting_v1: function () {
      tone({ f: 392, type: "triangle", dur: 0.18, vol: 0.15 });
      tone({ f: 370, type: "triangle", dur: 0.18, vol: 0.15, t: 0.16 });
      tone({ f: 349, type: "triangle", dur: 0.34, vol: 0.15, t: 0.32 });
    },
    elim_sting: function () {
      // The floor drops out: a driven saw dive, the crash of air
      // after it, and a sub thud where the player used to be.
      voice({ f: 220, f2: 52, type: "sawtooth", dur: 0.42, vol: 0.115, a: 0.004, dist: 0.4, jitter: 0.01, verb: 0.12 });
      voice({ f: 110, f2: 30, type: "sine", dur: 0.48, vol: 0.15, a: 0.004, jitter: 0.008 });
      nz({ dur: 0.3, vol: 0.1, type: "lowpass", f: 900, f2: 140, a: 0.004, jitter: 0.03, verb: 0.1 });
      nz({ dur: 0.06, vol: 0.07, type: "bandpass", f: 1800, q: 1.2, a: 0.002, jitter: 0.04 });
      voice({ f: 64, f2: 34, type: "sine", dur: 0.3, vol: 0.12, t: 0.3, a: 0.004, verb: 0.14 });
    },
    elim_sting_v1: function () {
      tone({ f: 220, f2: 55, type: "sawtooth", dur: 0.42, vol: 0.14 });
      noise({ dur: 0.3, vol: 0.10, type: "lowpass", f: 900, f2: 150 });
    },

    /* ---------- Menus (golden rebuild; v1 kept as _v1) ---------- */
    menu_hover: function () {
      // A feather tick — just enough to know the menu heard you:
      // one high partial, gone before it lands.
      voice({ f: 1245, type: "sine", dur: 0.05, vol: 0.046, a: 0.002, jitter: 0.01, verb: 0.08 });
      nz({ dur: 0.015, vol: 0.016, type: "bandpass", f: 3100, q: 2, jitter: 0.06 });
    },
    menu_hover_v1: function () {
      tone({ f: 920, type: "sine", dur: 0.045, vol: 0.05 });
    },
    menu_start: function () {
      // The curtain rising: a five-note climb that opens into a
      // warm chord swell, sparkle poured over the arrival.
      [262, 392, 523, 659, 784].forEach(function (f, i) {
        voice({ f: f, type: "triangle", dur: 0.32, vol: 0.115, t: i * 0.07, a: 0.005, jitter: 0.005, verb: 0.15 });
        voice({ f: f * 2, type: "sine", dur: 0.18, vol: 0.028, t: i * 0.07, a: 0.005, jitter: 0.005 });
      });
      [1047, 1319, 1568].forEach(function (f) {
        voice({ f: f, type: "sine", dur: 0.5, vol: 0.045, t: 0.36, a: 0.01, jitter: 0.004, verb: 0.22 });
      });
      voice({ f: 523, type: "triangle", dur: 0.52, vol: 0.07, t: 0.36, a: 0.01, verb: 0.18 });
      nz({ dur: 0.35, vol: 0.032, type: "highpass", f: 4600, t: 0.3, a: 0.04, verb: 0.15 });
    },
    menu_start_v1: function () {
      [262, 392, 523, 659, 784].forEach(function (f, i) {
        tone({ f: f, type: "triangle", dur: 0.3, vol: 0.14, t: i * 0.07 });
      });
      tone({ f: 1047, type: "triangle", dur: 0.5, vol: 0.15, t: 0.36 });
      noise({ dur: 0.35, vol: 0.04, type: "highpass", f: 4500, t: 0.3 });
    },

    /* ---------- Stampede Run (golden rebuild; v1 kept as _v1) ---------- */
    stampede_roar: function () {
      // Sound fix (2026-11-03): the verdicted REDO 5 real-recording mix
      // (lion / tiger / alligator / elephant) promoted from the tester;
      // plays from SAMPLES like the engine's other recordings.
      return playSample("stampede_roar", { vol: 0.95, verb: 0.14 });
    },
    stampede_roar_v1: function () {
      tone({ f: 82, f2: 55, type: "sawtooth", dur: 0.9, vol: 0.26, a: 0.05 });
      tone({ f: 110, f2: 73, type: "sawtooth", dur: 0.9, vol: 0.16, a: 0.05 });
      noise({ dur: 0.85, vol: 0.20, type: "lowpass", f: 500, f2: 220, a: 0.05 });
      tone({ f: 65, f2: 41, type: "sine", dur: 0.95, vol: 0.24, a: 0.04 });
    },
    stampede_chomp: function () {
      // Double teeth-clack, then the meat of the bite lands under it.
      nz({ dur: 0.035, vol: 0.22, type: "bandpass", f: 2600, q: 1.4, jitter: 0.08 });
      nz({ dur: 0.03, vol: 0.14, type: "bandpass", f: 3300, q: 1.4, t: 0.045, jitter: 0.08 });
      voice({ f: 175, f2: 56, type: "sine", dur: 0.20, vol: 0.32, a: 0.003, jitter: 0.03 });
      nz({ dur: 0.20, vol: 0.17, type: "lowpass", f: 950, f2: 280, a: 0.004, jitter: 0.05, verb: 0.08 });
      nz({ dur: 0.16, vol: 0.10, type: "lowpass", f: 1500, f2: 320, t: 0.02, a: 0.004, jitter: 0.05 });
      // Bone-crunch crackle as the jaws close through.
      for (var i = 0; i < 4; i++) {
        nz({ dur: 0.025, vol: rand(0.07, 0.14), type: "bandpass", f: rand(1500, 2400), q: 2.5, t: 0.03 + i * 0.035 + rand(0, 0.012) });
      }
      // Wet smack on release.
      nz({ dur: 0.07, vol: 0.07, type: "bandpass", f: 620, q: 2, t: 0.13, jitter: 0.06 });
    },
    stampede_chomp_v1: function () {
      noise({ dur: 0.1, vol: 0.22, type: "lowpass", f: 700 });
      tone({ f: 160, f2: 60, type: "sine", dur: 0.16, vol: 0.22 });
      noise({ dur: 0.08, vol: 0.14, type: "bandpass", f: 1800, t: 0.05 });
    },

    /* ---------- Meteor Shower (golden rebuild; v1 kept as _v1) ---------- */
    meteor_whistle: function () {
      // It falls for over half a second and you hear all of it:
      // the whistle dives with vibrato widening as it nears, air
      // tearing around it, a hot shimmer riding the top.
      var f0 = rand(1500, 1900);
      voice({ f: f0, f2: 310, type: "sine", dur: 0.66, vol: 0.105, a: 0.09, fm: { rate: 26, depth: 26 }, jitter: 0.01, verb: 0.06 });
      voice({ f: f0 * 2.02, f2: 660, type: "sine", dur: 0.6, vol: 0.028, a: 0.12, fm: { rate: 31, depth: 30 }, jitter: 0.01 });
      nz({ dur: 0.62, vol: 0.055, type: "bandpass", f: 900, f2: 2600, q: 1.1, a: 0.16, jitter: 0.03 });
      nz({ dur: 0.4, vol: 0.02, type: "highpass", f: 5200, t: 0.2, a: 0.12, jitter: 0.03 });
    },
    meteor_whistle_v1: function () {
      tone({ f: rand(1500, 1900), f2: 320, type: "sine", dur: 0.62, vol: 0.12, a: 0.1 });
    },
    meteor_boom: function () {
      // Sky first, ground second: the crack of displaced air, a
      // chest-deep sub drop, the roar of the fireball's tail, then
      // hot debris pattering down into open-air reverb.
      nz({ dur: 0.05, vol: 0.24, type: "highpass", f: 1400, a: 0.002, jitter: 0.03 });
      nz({ dur: 0.08, vol: 0.14, type: "bandpass", f: 2600, q: 0.8, a: 0.002, jitter: 0.03 });
      voice({ f: 118, f2: 27, type: "sine", dur: 0.85, vol: 0.36, a: 0.003, dist: 0.16, jitter: 0.02, verb: 0.14 });
      nz({ dur: 0.8, vol: 0.29, type: "lowpass", f: 2900, f2: 110, a: 0.003, jitter: 0.02, verb: 0.1 });
      nz({ dur: 0.4, vol: 0.15, type: "bandpass", f: 430, q: 0.7, t: 0.01, jitter: 0.03 });
      voice({ f: 58, f2: 29, type: "triangle", dur: 1.05, vol: 0.17, t: 0.03, verb: 0.12 });
      for (var i = 0; i < 6; i++) {
        nz({ dur: 0.03, vol: rand(0.015, 0.04), type: "bandpass", f: rand(1400, 3000), q: 2, t: rand(0.3, 0.85), pan: rand(-0.6, 0.6) });
      }
    },
    meteor_boom_v1: function () {
      tone({ f: 120, f2: 30, type: "sine", dur: 0.7, vol: 0.34 });
      noise({ dur: 0.65, vol: 0.30, type: "lowpass", f: 2600, f2: 120, a: 0.004 });
      noise({ dur: 0.25, vol: 0.16, type: "bandpass", f: 700, q: 0.6 });
    },
    meteor_rumble: function () {
      return playSample("meteor_rumble", { vol: 0.95, verb: 0.12 });
    },
    meteor_rumble_v1: function () {
      noise({ dur: 1.6, vol: 0.20, type: "lowpass", f: 160, a: 0.12 });
      tone({ f: 48, type: "sine", dur: 1.6, vol: 0.14, a: 0.12 });
    },

    /* ---------- Bumper Ball (golden rebuild; v1 kept as _v1) ---------- */
    bumper_charge: function (o) {
      // Dragon Ball Z aura power-up: fire body + lightning crackle +
      // rising energy hum. opts.power (0..1) sets how far the charge
      // climbs; no opts = the full ramp. Pure SFX — no voices.
      var pw = (o && typeof o.power === "number") ? Math.min(1, Math.max(0.15, o.power)) : 1;
      var dur = 0.75 + pw * 0.45;
      // Fire body — filtered noise swelling upward, flame-licked by a
      // fast tremolo so it churns instead of hissing flat.
      nz({ dur: dur, vol: 0.15 + pw * 0.05, type: "lowpass", f: 260, f2: 900 + pw * 1400, a: dur * 0.55, am: { rate: 13, depth: 0.35 }, jitter: 0.03, verb: 0.10 });
      nz({ dur: dur * 0.9, vol: 0.05, type: "bandpass", f: 700, f2: 2600, q: 1.3, t: dur * 0.15, a: dur * 0.5, am: { rate: 17, depth: 0.4 }, jitter: 0.04 });
      // Energy hum — driven saw climbing with the charge + sub weight.
      voice({ f: 52, f2: 52 + pw * 165, type: "sawtooth", dur: dur, vol: 0.075, a: dur * 0.4, dist: 0.35, am: { rate: 29, depth: 0.3 }, jitter: 0.01 });
      voice({ f: 38, f2: 38 + pw * 55, type: "sine", dur: dur, vol: 0.085, a: dur * 0.3, jitter: 0.01 });
      // Charging whine — a thin harmonic thread rising an octave-plus.
      voice({ f: 420, f2: 420 + pw * 1250, type: "sine", dur: dur * 0.92, vol: 0.028, a: dur * 0.5, fm: { rate: 9, depth: 6 }, t: dur * 0.08 });
      // Lightning crackle — sparse arcs early, dense and bright late.
      var n = Math.round(9 + pw * 15);
      for (var i = 0; i < n; i++) {
        var lt = Math.pow(i / n, 1.35) * dur * 0.96 + rand(0, 0.02);
        nz({ dur: rand(0.012, 0.03), vol: rand(0.03, 0.06) + (i / n) * 0.065, type: "bandpass", f: rand(1600, 2600) + (i / n) * 3000, q: 3.5, t: lt, pan: rand(-0.5, 0.5) });
      }
      // Two bigger arc-snaps arcing down through the body.
      for (var j = 0; j < 2; j++) {
        nz({ dur: 0.09, vol: 0.05, type: "bandpass", f: 3400, f2: 800, q: 5, t: dur * rand(0.45, 0.85) });
      }
      // Peak fizz as the charge tops out.
      nz({ dur: dur * 0.22, vol: 0.045, type: "highpass", f: 5200, t: dur * 0.78, a: dur * 0.12, jitter: 0.03 });
    },
    bumper_charge_v1: function () {
      tone({ f: 110, f2: 440, type: "sawtooth", dur: 0.9, vol: 0.07, a: 0.02 });
      tone({ f: 220, f2: 880, type: "sine", dur: 0.9, vol: 0.09, a: 0.02 });
    },
    bumper_bump: function (o) {
      var p = (o && typeof o.power === "number") ? Math.min(1, Math.max(0, o.power)) : 0.5;
      // Impact crack + body thump scale with the charge behind the hit.
      nz({ dur: 0.05, vol: 0.10 + p * 0.16, type: "lowpass", f: 2400, a: 0.002, jitter: 0.05 });
      voice({ f: 165 - p * 45, f2: 52, type: "sine", dur: 0.24 + p * 0.16, vol: 0.17 + p * 0.25, a: 0.003, dist: p * 0.25, jitter: 0.03 });
      // Rubber-ball squeeze — a band sweep that gives it bounce, not rock.
      nz({ dur: 0.13 + p * 0.05, vol: 0.08 + p * 0.09, type: "bandpass", f: 850 + p * 250, f2: 280, q: 1.6, jitter: 0.04 });
      voice({ f: 285 + p * 430, type: "triangle", dur: 0.09, vol: 0.05 + p * 0.05, jitter: 0.03 });
      // Full-power hits get a sub-boom tail and room.
      if (p >= 0.75) {
        voice({ f: 72, f2: 34, type: "sine", dur: 0.42, vol: 0.15, t: 0.015, verb: 0.16 });
        nz({ dur: 0.3, vol: 0.06, type: "lowpass", f: 500, f2: 120, t: 0.02, verb: 0.2 });
      }
    },
    bumper_bump_v1: function (o) {
      var p = (o && typeof o.power === "number") ? Math.min(1, Math.max(0, o.power)) : 0.5;
      var v = 0.12 + p * 0.24;
      tone({ f: 150 - p * 40, f2: 55, type: "sine", dur: 0.22 + p * 0.12, vol: v });
      noise({ dur: 0.12 + p * 0.08, vol: v * 0.7, type: "lowpass", f: 1400, f2: 300 });
      tone({ f: 300 + p * 500, type: "triangle", dur: 0.09, vol: v * 0.4 });
    },
    bumper_boost: function () {
      // Two-stage rush: the launch whoosh overtakes into an energy tear.
      nz({ dur: 0.38, vol: 0.175, type: "bandpass", f: 420, f2: 3300, q: 1.1, a: 0.03, jitter: 0.03, verb: 0.07 });
      nz({ dur: 0.3, vol: 0.075, type: "lowpass", f: 300, f2: 1050, a: 0.04, jitter: 0.03 });
      voice({ f: 185, f2: 540, type: "triangle", dur: 0.32, vol: 0.095, a: 0.02, jitter: 0.02, verb: 0.06 });
      nz({ dur: 0.2, vol: 0.04, type: "highpass", f: 3200, t: 0.12, jitter: 0.04 });
      voice({ f: 740, f2: 1180, type: "sine", dur: 0.16, vol: 0.028, t: 0.1, jitter: 0.02 });
    },
    bumper_boost_v1: function () {
      noise({ dur: 0.32, vol: 0.14, type: "bandpass", f: 500, f2: 2600, q: 1.2 });
      tone({ f: 196, f2: 392, type: "triangle", dur: 0.3, vol: 0.10 });
    },
    bumper_fall: function () {
      // Cartoon fall — the pitch drops away with a growing wobble,
      // wind rising, then the landing (and its little echo-bounce).
      voice({ f: 980, f2: 165, type: "sine", dur: 0.55, vol: 0.105, a: 0.02, fm: { rate: 13, depth: 26 }, jitter: 0.01 });
      nz({ dur: 0.5, vol: 0.055, type: "bandpass", f: 1250, f2: 320, q: 1.2, a: 0.08, jitter: 0.03 });
      voice({ f: 125, f2: 46, type: "sine", dur: 0.22, vol: 0.21, t: 0.52, a: 0.003, verb: 0.08 });
      nz({ dur: 0.12, vol: 0.11, type: "lowpass", f: 750, t: 0.52, verb: 0.06 });
      voice({ f: 110, f2: 50, type: "sine", dur: 0.13, vol: 0.08, t: 0.68, a: 0.003 });
    },
    bumper_fall_v1: function () {
      tone({ f: 900, f2: 180, type: "sine", dur: 0.5, vol: 0.12 });
      tone({ f: 130, f2: 50, type: "sine", dur: 0.2, vol: 0.2, t: 0.48 });
      noise({ dur: 0.14, vol: 0.1, type: "lowpass", f: 800, t: 0.48 });
    },

    /* ---------- Color Claim (golden rebuild; v1 kept as _v1) ---------- */
    claim_pop: function () {
      // A tile claimed under your feet: springy pitch-up blip,
      // the click of the tile seating, and its soft settle thud.
      voice({ f: 480, f2: 920, type: "sine", dur: 0.09, vol: 0.14, a: 0.003, jitter: 0.03, verb: 0.06 });
      nz({ dur: 0.025, vol: 0.075, type: "bandpass", f: 2300, q: 1.8, jitter: 0.05 });
      voice({ f: 210, f2: 120, type: "triangle", dur: 0.07, vol: 0.075, t: 0.012, a: 0.003, jitter: 0.03 });
      nz({ dur: 0.04, vol: 0.03, type: "lowpass", f: 800, t: 0.02, jitter: 0.04 });
    },
    claim_pop_v1: function () {
      tone({ f: 500, f2: 880, type: "sine", dur: 0.09, vol: 0.15 });
      noise({ dur: 0.04, vol: 0.06, type: "bandpass", f: 2200 });
    },
    claim_flip: function () {
      // A tile flipping over: the lift whoosh, the papery flutter
      // of its face turning, then the flat slap of it landing.
      nz({ dur: 0.09, vol: 0.085, type: "bandpass", f: 850, f2: 2500, q: 1.6, a: 0.02, am: { rate: 34, depth: 0.4 }, jitter: 0.03 });
      voice({ f: 330, f2: 640, type: "triangle", dur: 0.09, vol: 0.075, a: 0.004, jitter: 0.03 });
      nz({ dur: 0.05, vol: 0.07, type: "lowpass", f: 1100, t: 0.085, a: 0.002, jitter: 0.04 });
      voice({ f: 175, f2: 95, type: "sine", dur: 0.08, vol: 0.09, t: 0.085, a: 0.002, jitter: 0.03 });
    },
    claim_flip_v1: function () {
      noise({ dur: 0.1, vol: 0.09, type: "bandpass", f: 900, f2: 2400, q: 1.5 });
      tone({ f: 340, f2: 620, type: "triangle", dur: 0.09, vol: 0.09 });
    },
    claim_tick: function () {
      // Tally tick with a woody knock inside it — counting that
      // sounds like abacus beads, not a stopwatch.
      nz({ dur: 0.02, vol: 0.10, type: "bandpass", f: 1750, q: 2.6, jitter: 0.06 });
      voice({ f: 1180, type: "square", dur: 0.035, vol: 0.05, a: 0.002, jitter: 0.02 });
      voice({ f: 2360, type: "sine", dur: 0.04, vol: 0.024, a: 0.002, jitter: 0.02 });
    },
    claim_tick_v1: function () {
      tone({ f: 1180, type: "square", dur: 0.04, vol: 0.07 });
    },

    /* ---------- Mudslide (golden rebuild; v1 kept as _v1) ---------- */
    mudslide_rumble: function () {
      // A hillside coming down: grinding low roar chopped by
      // tumbling, sub weight under it, rocks clattering in the
      // flow and mud gulping at the edges.
      nz({ dur: 1.3, vol: 0.22, type: "lowpass", f: 300, f2: 110, a: 0.07, am: { rate: 6.5, depth: 0.3 }, jitter: 0.02, verb: 0.06 });
      voice({ f: 54, type: "sine", dur: 1.3, vol: 0.155, a: 0.07, am: { rate: 3.2, depth: 0.25 }, jitter: 0.01 });
      nz({ dur: 1.1, vol: 0.06, type: "bandpass", f: 620, q: 1.1, t: 0.05, a: 0.1, am: { rate: 9, depth: 0.35 }, jitter: 0.03 });
      for (var i = 0; i < 7; i++) {
        nz({ dur: 0.03, vol: rand(0.02, 0.05), type: "bandpass", f: rand(900, 2100), q: 2.2, t: rand(0.1, 1.15), pan: rand(-0.5, 0.5) });
      }
      voice({ f: 130, f2: 60, type: "sine", dur: 0.16, vol: 0.05, t: 0.7, a: 0.02, jitter: 0.03 });
    },
    mudslide_rumble_v1: function () {
      noise({ dur: 1.25, vol: 0.24, type: "lowpass", f: 300, f2: 120, a: 0.08 });
      tone({ f: 55, type: "sine", dur: 1.25, vol: 0.16, a: 0.08 });
    },
    mudslide_rollby: function () {
      // A boulder rolling past the camera: the rumble swells in,
      // dopplers down as it passes, and every bounce lands a
      // ground thud — near, nearer, gone.
      nz({ dur: 0.85, vol: 0.15, type: "bandpass", f: 240, f2: 880, q: 1.3, a: 0.22, jitter: 0.02, pan: -0.35 });
      nz({ dur: 0.8, vol: 0.095, type: "bandpass", f: 880, f2: 240, q: 1.3, t: 0.3, a: 0.1, jitter: 0.02, pan: 0.35 });
      voice({ f: 68, f2: 44, type: "sine", dur: 0.85, vol: 0.115, a: 0.18, jitter: 0.01 });
      [0.12, 0.38, 0.62].forEach(function (tt, i) {
        voice({ f: 95 - i * 12, f2: 45, type: "sine", dur: 0.13, vol: 0.1 - i * 0.018, t: tt, a: 0.003, jitter: 0.02, pan: -0.3 + i * 0.3 });
        nz({ dur: 0.05, vol: 0.045 - i * 0.008, type: "lowpass", f: 700, t: tt, jitter: 0.03 });
      });
    },
    mudslide_rollby_v1: function () {
      noise({ dur: 0.8, vol: 0.16, type: "bandpass", f: 260, f2: 900, q: 1.4, a: 0.25 });
      noise({ dur: 0.8, vol: 0.10, type: "bandpass", f: 900, f2: 260, q: 1.4, t: 0.28 });
      tone({ f: 70, f2: 45, type: "sine", dur: 0.8, vol: 0.12, a: 0.2 });
    },
    mudslide_ko: function () {
      // Knocked out by debris: the thud, the wet mud splat over
      // it, and one dazed little whistle as the stars come out.
      voice({ f: 138, f2: 44, type: "sine", dur: 0.3, vol: 0.25, a: 0.003, jitter: 0.02, verb: 0.06 });
      nz({ dur: 0.2, vol: 0.20, type: "lowpass", f: 1000, f2: 190, a: 0.003, jitter: 0.03 });
      nz({ dur: 0.26, vol: 0.07, type: "bandpass", f: 480, f2: 200, q: 1, t: 0.03, a: 0.01, jitter: 0.04 });
      voice({ f: 640, f2: 190, type: "sine", dur: 0.24, vol: 0.06, t: 0.04, a: 0.01, fm: { rate: 11, depth: 20 }, jitter: 0.02 });
      nz({ dur: 0.03, vol: 0.05, type: "bandpass", f: 2000, q: 2, a: 0.002, jitter: 0.05 });
    },
    mudslide_ko_v1: function () {
      tone({ f: 140, f2: 45, type: "sine", dur: 0.3, vol: 0.26 });
      noise({ dur: 0.18, vol: 0.18, type: "lowpass", f: 1000, f2: 200 });
      tone({ f: 620, f2: 180, type: "sine", dur: 0.22, vol: 0.06, t: 0.03 });
    },

    /* ---------- Heaven's Leaf (golden rebuild; v1 kept as _v1) ---------- */
    leaf_flutter: function () {
      // A leaf worrying the air: papery flutters that stutter
      // like a real leaf catching and losing the wind, drifting
      // gently across the stereo field.
      var p = rand(-0.3, 0.3);
      nz({ dur: 0.26, vol: 0.06, type: "bandpass", f: 1900, f2: 3100, q: 2.2, a: 0.05, am: { rate: 23, depth: 0.55 }, jitter: 0.04, pan: p });
      nz({ dur: 0.18, vol: 0.042, type: "bandpass", f: 2700, f2: 1700, q: 2.2, t: 0.13, a: 0.04, am: { rate: 29, depth: 0.5 }, jitter: 0.04, pan: -p * 0.6 });
      nz({ dur: 0.1, vol: 0.02, type: "highpass", f: 4200, t: 0.05, a: 0.03, jitter: 0.03 });
    },
    leaf_flutter_v1: function () {
      noise({ dur: 0.28, vol: 0.07, type: "bandpass", f: 1800, f2: 3200, q: 2, a: 0.06 });
      noise({ dur: 0.2, vol: 0.05, type: "bandpass", f: 2600, f2: 1600, q: 2, t: 0.14 });
    },
    leaf_ring: function (o) {
      // Through a ring: a bell with glass in its family. Normal
      // rings chime two notes; gold rings open the full triad
      // and let the sparkle fall slowly.
      if (o && o.gold) {
        [1047, 1319, 1568].forEach(function (f, i) {
          voice({ f: f, type: "sine", dur: 0.34, vol: 0.115, t: i * 0.05, a: 0.003, jitter: 0.006, verb: 0.3 });
          voice({ f: f * 2.76, type: "sine", dur: 0.14, vol: 0.028, t: i * 0.05, a: 0.003, jitter: 0.006 });
        });
        voice({ f: 3136, type: "sine", dur: 0.4, vol: 0.03, t: 0.14, a: 0.005, verb: 0.35 });
        nz({ dur: 0.25, vol: 0.014, type: "highpass", f: 6800, t: 0.03, a: 0.04 });
      } else {
        voice({ f: 784, type: "sine", dur: 0.24, vol: 0.11, a: 0.003, jitter: 0.006, verb: 0.24 });
        voice({ f: 784 * 2.76, type: "sine", dur: 0.1, vol: 0.024, a: 0.003, jitter: 0.006 });
        voice({ f: 1047, type: "sine", dur: 0.28, vol: 0.1, t: 0.05, a: 0.003, jitter: 0.006, verb: 0.26 });
        voice({ f: 1047 * 2.76, type: "sine", dur: 0.11, vol: 0.02, t: 0.05, a: 0.003, jitter: 0.006 });
      }
    },
    leaf_ring_v1: function (o) {
      if (o && o.gold) {
        [1047, 1319, 1568].forEach(function (f, i) {
          tone({ f: f, type: "sine", dur: 0.24, vol: 0.13, t: i * 0.05 });
        });
      } else {
        tone({ f: 784, type: "sine", dur: 0.16, vol: 0.12 });
        tone({ f: 1047, type: "sine", dur: 0.2, vol: 0.11, t: 0.05 });
      }
    },
    leaf_tick: function () {
      // Fix round (sound fixes): reconceived from scratch. The old
      // one was a noise tap + a pure high sine ping — a clock tick,
      // machinery. A leaf tick is foliage: a leaf edge flicking
      // past, a dry snap and a papery brush. No pure tones at all.
      var p = rand(-0.2, 0.2);
      // The flick — a fast downward bandpass sweep, like a leaf
      // edge snapping past a twig.
      nz({ dur: 0.05, vol: 0.055, type: "bandpass", f: 3400, f2: 1750, q: 2.4, a: 0.003, jitter: 0.07, pan: p });
      // The brush — a papery shimmer tail as the leaf settles.
      nz({ dur: 0.09, vol: 0.02, type: "bandpass", f: 1500, q: 1.4, t: 0.014, a: 0.01, am: { rate: 31, depth: 0.5 }, jitter: 0.06, pan: p * 0.6 });
      // The body — one soft low thock buried under the flick so it
      // lands as a tick, round and woody, never a ping.
      voice({ f: 715, f2: 530, type: "triangle", dur: 0.05, vol: 0.024, a: 0.002, jitter: 0.03, pan: p });
    },
    leaf_tick_v1: function () {
      tone({ f: 1568, type: "sine", dur: 0.05, vol: 0.07 });
    },

    /* ---------- Totem Heads (golden rebuild; v1 kept as _v1) ----------
       Events confirmed in the shipped game: startDisplayStep()
       lights one head's eyes per sequence step; doTap(seat, key)
       is a player's head-button tap; a wrong tap misses the turn;
       endTurn()/startRound() close each round. */
    totem_note: function (o) {
      // Pentatonic ladder — each sequence step is a carved-wood mallet
      // chime: mallet transient, fundamental body, woody partials, air.
      var scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
      var step = (o && typeof o.step === "number") ? Math.abs(Math.floor(o.step)) % scale.length : 0;
      var f = scale[step];
      nz({ dur: 0.03, vol: 0.05, type: "bandpass", f: f * 2, q: 2, jitter: 0.03 });
      voice({ f: f, type: "sine", dur: 0.55, vol: 0.165, a: 0.003, jitter: 0.008, verb: 0.16 });
      voice({ f: f * 3.98, type: "sine", dur: 0.13, vol: 0.042, a: 0.002, jitter: 0.008 });
      voice({ f: f * 2.0, type: "sine", dur: 0.22, vol: 0.05, a: 0.002, jitter: 0.008 });
      voice({ f: f / 2, type: "triangle", dur: 0.3, vol: 0.05, a: 0.003, jitter: 0.008 });
    },
    totem_note_v1: function (o) {
      // Pentatonic ladder — each sequence step is a wooden chime.
      var scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
      var step = (o && typeof o.step === "number") ? Math.abs(Math.floor(o.step)) % scale.length : 0;
      var f = scale[step];
      tone({ f: f, type: "sine", dur: 0.5, vol: 0.16 });
      tone({ f: f * 2.76, type: "sine", dur: 0.14, vol: 0.05 });
      tone({ f: f / 2, type: "triangle", dur: 0.3, vol: 0.06 });
    },
    totem_tap: function () {
      // Knocking on the head itself — woody knock over a click transient.
      nz({ dur: 0.05, vol: 0.17, type: "bandpass", f: 920, q: 3.5, jitter: 0.05, verb: 0.05 });
      voice({ f: 615, f2: 375, type: "sine", dur: 0.06, vol: 0.14, a: 0.002, jitter: 0.03 });
      nz({ dur: 0.018, vol: 0.07, type: "highpass", f: 2800, jitter: 0.05 });
    },
    totem_tap_v1: function () {
      tone({ f: 700, f2: 500, type: "triangle", dur: 0.07, vol: 0.13 });
      noise({ dur: 0.03, vol: 0.05, type: "highpass", f: 2500 });
    },
    totem_match: function () {
      // Correct — a warm rising triad with a sparkle on top.
      [659, 784, 988].forEach(function (f, i) {
        voice({ f: f, type: "triangle", dur: 0.3, vol: 0.125, t: i * 0.055, a: 0.004, jitter: 0.006, verb: 0.18 });
        voice({ f: f * 2, type: "sine", dur: 0.18, vol: 0.03, t: i * 0.055, jitter: 0.006 });
      });
      voice({ f: 1976, type: "sine", dur: 0.24, vol: 0.045, t: 0.13, a: 0.005, verb: 0.25 });
      nz({ dur: 0.2, vol: 0.018, type: "bandpass", f: 2600, q: 1.5, t: 0.02, a: 0.05 });
    },
    totem_match_v1: function () {
      [659, 784, 988].forEach(function (f, i) {
        tone({ f: f, type: "triangle", dur: 0.18, vol: 0.14, t: i * 0.06 });
      });
    },
    totem_miss: function () {
      // Wrong — a muted wooden thunk and a sour, sagging tone under it.
      voice({ f: 152, f2: 68, type: "sine", dur: 0.22, vol: 0.175, a: 0.003, jitter: 0.02 });
      nz({ dur: 0.08, vol: 0.095, type: "bandpass", f: 480, q: 2, jitter: 0.04, verb: 0.04 });
      voice({ f: 198, f2: 178, type: "triangle", dur: 0.2, vol: 0.065, t: 0.01, jitter: 0.01 });
      voice({ f: 187, f2: 165, type: "triangle", dur: 0.2, vol: 0.05, t: 0.03, jitter: 0.01 });
    },
    totem_miss_v1: function () {
      tone({ f: 196, f2: 130, type: "square", dur: 0.2, vol: 0.10 });
      noise({ dur: 0.12, vol: 0.08, type: "lowpass", f: 700 });
    },
    totem_round: function () {
      // Round complete — a three-note mallet motif over a soft drum.
      voice({ f: 118, f2: 58, type: "sine", dur: 0.24, vol: 0.10, a: 0.003 });
      [523, 784, 1047].forEach(function (f, i) {
        voice({ f: f, type: "sine", dur: 0.34, vol: 0.125, t: i * 0.1, a: 0.003, jitter: 0.006, verb: 0.18 });
        voice({ f: f * 3.98, type: "sine", dur: 0.1, vol: 0.03, t: i * 0.1, jitter: 0.006 });
      });
      nz({ dur: 0.03, vol: 0.04, type: "bandpass", f: 1600, q: 2, jitter: 0.03 });
    },
    totem_round_v1: function () {
      tone({ f: 523, type: "triangle", dur: 0.14, vol: 0.14 });
      tone({ f: 784, type: "triangle", dur: 0.26, vol: 0.14, t: 0.1 });
    },

    /* ---------- Target Gallery (golden rebuild; v1 kept as _v1) ---------- */
    target_shoot: function () {
      // A crossbow loosed: the string's twang (a pluck that sags
      // as it rings), the prod's wooden thunk, the bolt's click
      // leaving the rail.
      voice({ f: 340, f2: 130, type: "triangle", dur: 0.14, vol: 0.13, a: 0.002, fm: { rate: 42, depth: 40 }, jitter: 0.02 });
      nz({ dur: 0.07, vol: 0.15, type: "bandpass", f: 2500, q: 2.6, a: 0.002, jitter: 0.04 });
      voice({ f: 150, f2: 70, type: "sine", dur: 0.1, vol: 0.13, a: 0.002, jitter: 0.02 });
      nz({ dur: 0.045, vol: 0.09, type: "highpass", f: 2100, t: 0.02, a: 0.002, jitter: 0.04 });
      nz({ dur: 0.03, vol: 0.05, type: "bandpass", f: 3400, q: 2, t: 0.045, jitter: 0.05 });
    },
    target_shoot_v1: function () {
      noise({ dur: 0.09, vol: 0.16, type: "bandpass", f: 2600, q: 3 });
      tone({ f: 220, f2: 90, type: "square", dur: 0.08, vol: 0.08 });
      noise({ dur: 0.05, vol: 0.1, type: "highpass", f: 2000, t: 0.02 });
    },
    target_whoosh: function () {
      // The bolt in flight: air rising past the fletching, which
      // flutters at speed — a fast tremolo on the rush — and a
      // stereo sweep as it crosses the gallery.
      nz({ dur: 0.19, vol: 0.085, type: "bandpass", f: 900, f2: 3500, q: 2.1, a: 0.03, am: { rate: 47, depth: 0.35 }, jitter: 0.03, pan: -0.3 });
      nz({ dur: 0.14, vol: 0.05, type: "bandpass", f: 2400, f2: 3900, q: 2.4, t: 0.05, a: 0.03, jitter: 0.03, pan: 0.3 });
    },
    target_whoosh_v1: function () {
      noise({ dur: 0.18, vol: 0.09, type: "bandpass", f: 900, f2: 3400, q: 2 });
    },
    target_hit: function (o) {
      // What the bolt hits decides the metal: plain is painted
      // wood (knock + low ding), silver is a true bell, gold is
      // a small cascade with dust on it.
      var tier = (o && o.tier) || "plain";
      nz({ dur: 0.03, vol: 0.07, type: "bandpass", f: 1500, q: 1.8, jitter: 0.04 });
      if (tier === "gold") {
        [1319, 1568, 2093].forEach(function (f, i) {
          voice({ f: f, type: "sine", dur: 0.3, vol: 0.105, t: i * 0.045, a: 0.002, jitter: 0.006, verb: 0.24 });
          voice({ f: f * 2.76, type: "sine", dur: 0.12, vol: 0.024, t: i * 0.045, a: 0.002, jitter: 0.006 });
        });
        nz({ dur: 0.2, vol: 0.016, type: "highpass", f: 6600, t: 0.04, a: 0.03 });
      } else if (tier === "silver") {
        voice({ f: 1175, type: "sine", dur: 0.26, vol: 0.11, a: 0.002, jitter: 0.006, verb: 0.2 });
        voice({ f: 1175 * 2.76, type: "sine", dur: 0.11, vol: 0.026, a: 0.002, jitter: 0.006 });
        voice({ f: 1568, type: "sine", dur: 0.24, vol: 0.09, t: 0.05, a: 0.002, jitter: 0.006, verb: 0.2 });
      } else {
        voice({ f: 880, type: "sine", dur: 0.16, vol: 0.11, a: 0.002, jitter: 0.008, verb: 0.12 });
        voice({ f: 340, f2: 180, type: "triangle", dur: 0.07, vol: 0.08, a: 0.002, jitter: 0.02 });
        nz({ dur: 0.045, vol: 0.055, type: "bandpass", f: 1650, q: 1.6, jitter: 0.04 });
      }
    },
    target_hit_v1: function (o) {
      var tier = (o && o.tier) || "plain";
      if (tier === "gold") {
        [1319, 1568, 2093].forEach(function (f, i) {
          tone({ f: f, type: "sine", dur: 0.22, vol: 0.12, t: i * 0.045 });
        });
      } else if (tier === "silver") {
        tone({ f: 1175, type: "sine", dur: 0.18, vol: 0.12 });
        tone({ f: 1568, type: "sine", dur: 0.2, vol: 0.1, t: 0.05 });
      } else {
        tone({ f: 880, type: "sine", dur: 0.12, vol: 0.12 });
        noise({ dur: 0.05, vol: 0.06, type: "bandpass", f: 1600 });
      }
    },
    target_bullseye: function () {
      // Dead center earns the jingle: four bright notes up, each
      // with its bell partial, and a confetti hiss over the top.
      [988, 1319, 1568, 2093].forEach(function (f, i) {
        voice({ f: f, type: "square", dur: 0.15, vol: 0.042, t: i * 0.05, a: 0.002, jitter: 0.005, verb: 0.14 });
        voice({ f: f, type: "sine", dur: 0.2, vol: 0.075, t: i * 0.05, a: 0.002, jitter: 0.005, verb: 0.18 });
        voice({ f: f * 2.76, type: "sine", dur: 0.08, vol: 0.018, t: i * 0.05, a: 0.002, jitter: 0.005 });
      });
      nz({ dur: 0.25, vol: 0.02, type: "highpass", f: 6000, t: 0.12, a: 0.04, verb: 0.2 });
    },
    target_bullseye_v1: function () {
      [988, 1319, 1568, 2093].forEach(function (f, i) {
        tone({ f: f, type: "square", dur: 0.16, vol: 0.08, t: i * 0.05 });
      });
    },
    target_reload: function () {
      // The mechanism worked by hand: bolt drawn (ratchet ticks),
      // seated with a clack, and the latch snapping home with a
      // small ring of steel.
      for (var i = 0; i < 3; i++) {
        nz({ dur: 0.018, vol: 0.05, type: "bandpass", f: 2100 - i * 250, q: 2.5, t: i * 0.035, jitter: 0.05 });
      }
      nz({ dur: 0.05, vol: 0.12, type: "bandpass", f: 1750, q: 2.2, t: 0.11, a: 0.002, jitter: 0.04 });
      nz({ dur: 0.05, vol: 0.13, type: "bandpass", f: 1150, q: 2.2, t: 0.2, a: 0.002, jitter: 0.04 });
      voice({ f: 520, f2: 780, type: "triangle", dur: 0.07, vol: 0.065, t: 0.27, a: 0.002, jitter: 0.02 });
      voice({ f: 2760, type: "sine", dur: 0.09, vol: 0.02, t: 0.27, a: 0.002, jitter: 0.02, verb: 0.15 });
    },
    target_reload_v1: function () {
      noise({ dur: 0.05, vol: 0.11, type: "bandpass", f: 1800, q: 2 });
      noise({ dur: 0.05, vol: 0.13, type: "bandpass", f: 1200, q: 2, t: 0.09 });
      tone({ f: 500, f2: 760, type: "triangle", dur: 0.06, vol: 0.07, t: 0.17 });
    },

    /* ---------- Hot Bomb (golden rebuild; v1 kept as _v1) ---------- */
    bomb_toss: function () {
      // The bomb arcs: the whoosh rises with it, falls as it drops,
      // and the lit fuse crackles the whole way across.
      nz({ dur: 0.17, vol: 0.145, type: "bandpass", f: 620, f2: 2500, q: 1.6, a: 0.07, jitter: 0.03, verb: 0.06 });
      nz({ dur: 0.19, vol: 0.13, type: "bandpass", f: 2350, f2: 720, q: 1.6, t: 0.15, a: 0.04, jitter: 0.03, verb: 0.06 });
      voice({ f: 760, f2: 1420, type: "sine", dur: 0.16, vol: 0.03, a: 0.05, jitter: 0.02 });
      for (var i = 0; i < 5; i++) {
        nz({ dur: 0.015, vol: rand(0.02, 0.05), type: "highpass", f: 4800, t: rand(0.03, 0.28) });
      }
    },
    bomb_toss_v1: function () {
      noise({ dur: 0.3, vol: 0.13, type: "bandpass", f: 600, f2: 2400, q: 1.6, a: 0.08 });
    },
    bomb_catch: function () {
      // Caught in two hands — soft body thump, fabric, a faint ring
      // of hot metal settling.
      voice({ f: 205, f2: 84, type: "sine", dur: 0.12, vol: 0.245, a: 0.003, jitter: 0.03, verb: 0.05 });
      nz({ dur: 0.06, vol: 0.125, type: "lowpass", f: 950, a: 0.003, jitter: 0.05 });
      nz({ dur: 0.03, vol: 0.05, type: "bandpass", f: 1550, q: 2, t: 0.012, jitter: 0.05 });
      voice({ f: 2350, type: "triangle", dur: 0.05, vol: 0.022, t: 0.008, jitter: 0.02 });
    },
    bomb_catch_v1: function () {
      tone({ f: 240, f2: 110, type: "sine", dur: 0.1, vol: 0.17 });
      noise({ dur: 0.05, vol: 0.09, type: "lowpass", f: 1100 });
    },
    bomb_sizzle: function () {
      // A burning fuse is restless: layered hiss strata that breathe
      // against each other, spat sparks, a low fizz underneath.
      nz({ dur: 1.45, vol: 0.062, type: "highpass", f: 5300, a: 0.03, am: { rate: 7.3, depth: 0.35 }, jitter: 0.02 });
      nz({ dur: 1.3, vol: 0.042, type: "bandpass", f: 3300, q: 1.6, t: 0.12, a: 0.05, am: { rate: 11.7, depth: 0.4 }, jitter: 0.02 });
      nz({ dur: 1.2, vol: 0.02, type: "bandpass", f: 880, q: 3, t: 0.05, a: 0.06 });
      for (var i = 0; i < 15; i++) {
        nz({ dur: rand(0.012, 0.03), vol: rand(0.018, 0.055), type: "bandpass", f: rand(2200, 5400), q: 2.5, t: rand(0.02, 1.35), pan: rand(-0.4, 0.4) });
      }
      voice({ f: 2350, f2: 3550, type: "sine", dur: 1.25, vol: 0.010, t: 0.1, fm: { rate: 23, depth: 60 } });
    },
    bomb_sizzle_v1: function () {
      noise({ dur: 1.4, vol: 0.075, type: "highpass", f: 5200, a: 0.03 });
      noise({ dur: 0.9, vol: 0.05, type: "bandpass", f: 3400, q: 2, t: 0.3 });
      tone({ f: 2400, f2: 3600, type: "sine", dur: 1.2, vol: 0.012, t: 0.1 });
    },
    bomb_boom: function () {
      // Crack, chest-hit, then debris raining into a vault-sized tail.
      nz({ dur: 0.055, vol: 0.28, type: "highpass", f: 1250, a: 0.002, jitter: 0.03 });
      nz({ dur: 0.09, vol: 0.16, type: "bandpass", f: 2900, q: 0.8, a: 0.002, jitter: 0.03 });
      voice({ f: 138, f2: 26, type: "sine", dur: 1.0, vol: 0.38, a: 0.003, dist: 0.18, jitter: 0.02, verb: 0.25 });
      nz({ dur: 1.05, vol: 0.315, type: "lowpass", f: 3100, f2: 95, a: 0.003, jitter: 0.02, verb: 0.2 });
      nz({ dur: 0.5, vol: 0.16, type: "bandpass", f: 420, q: 0.7, t: 0.01, jitter: 0.03 });
      voice({ f: 66, f2: 31, type: "triangle", dur: 1.25, vol: 0.19, t: 0.03, verb: 0.2 });
      // Debris puffs settling after the blast.
      nz({ dur: 0.22, vol: 0.07, type: "lowpass", f: 520, t: 0.28, a: 0.02, verb: 0.3 });
      nz({ dur: 0.3, vol: 0.05, type: "lowpass", f: 380, t: 0.5, a: 0.03, verb: 0.3 });
      nz({ dur: 0.4, vol: 0.032, type: "lowpass", f: 300, t: 0.78, a: 0.04, verb: 0.3 });
    },
    bomb_boom_v1: function () {
      tone({ f: 130, f2: 28, type: "sine", dur: 0.85, vol: 0.36 });
      noise({ dur: 0.8, vol: 0.32, type: "lowpass", f: 3200, f2: 100, a: 0.003 });
      noise({ dur: 0.2, vol: 0.18, type: "highpass", f: 1500 });
      tone({ f: 70, f2: 34, type: "triangle", dur: 1.0, vol: 0.2, t: 0.03 });
    },

    /* ---------- Snowroll (golden rebuild; v1 kept as _v1) ---------- */
    snowroll_crunch: function () {
      // One crunch of packed snow: a burst of icy grains at
      // slightly different pitches, the squeak snow makes under
      // pressure, and the soft pack of it settling.
      for (var i = 0; i < 5; i++) {
        nz({ dur: 0.045, vol: rand(0.045, 0.085), type: "bandpass", f: rand(800, 1500), q: 1.3, t: i * rand(0.018, 0.03), jitter: 0.05 });
      }
      voice({ f: rand(1150, 1400), f2: 700, type: "sine", dur: 0.11, vol: 0.022, a: 0.008, jitter: 0.03 });
      nz({ dur: 0.13, vol: 0.09, type: "lowpass", f: 900, f2: 350, t: 0.02, a: 0.006, jitter: 0.03 });
      nz({ dur: 0.08, vol: 0.03, type: "highpass", f: 3400, t: 0.03, jitter: 0.04 });
    },
    snowroll_crunch_v1: function () {
      noise({ dur: 0.16, vol: 0.11, type: "bandpass", f: rand(700, 1100), q: 1.1 });
      noise({ dur: 0.1, vol: 0.07, type: "highpass", f: 3000, t: 0.04 });
    },
    snowroll_tick: function () {
      // The ball grows by a pat: a soft snow pat under a bright
      // little tick — accumulation you can hear.
      nz({ dur: 0.05, vol: 0.075, type: "lowpass", f: 850, a: 0.003, jitter: 0.04 });
      voice({ f: 1320, type: "sine", dur: 0.05, vol: 0.062, a: 0.002, jitter: 0.01, verb: 0.1 });
      nz({ dur: 0.03, vol: 0.04, type: "bandpass", f: 2100, q: 2, jitter: 0.05 });
    },
    snowroll_tick_v1: function () {
      tone({ f: 1320, type: "sine", dur: 0.045, vol: 0.06 });
      noise({ dur: 0.03, vol: 0.04, type: "bandpass", f: 2000 });
    },
    snowroll_bonk: function () {
      // Stun bonk, full cartoon: the pitch-drop head bonk, a
      // burst of snow off the impact, and the little circling
      // stars chiming as the world spins.
      voice({ f: 320, f2: 125, type: "square", dur: 0.14, vol: 0.07, a: 0.002, jitter: 0.02 });
      voice({ f: 185, f2: 76, type: "sine", dur: 0.2, vol: 0.16, a: 0.002, jitter: 0.02, verb: 0.06 });
      nz({ dur: 0.12, vol: 0.08, type: "lowpass", f: 1300, f2: 400, a: 0.003, jitter: 0.04 });
      [1568, 1175, 1568, 2093].forEach(function (f, i) {
        voice({ f: f, type: "sine", dur: 0.09, vol: 0.038, t: 0.06 + i * 0.07, a: 0.003, jitter: 0.01, verb: 0.2, pan: Math.sin(i * 1.7) * 0.4 });
      });
    },
    snowroll_bonk_v1: function () {
      tone({ f: 320, f2: 130, type: "square", dur: 0.14, vol: 0.13 });
      tone({ f: 180, f2: 80, type: "sine", dur: 0.18, vol: 0.17 });
      [1568, 1175, 1568].forEach(function (f, i) {
        tone({ f: f, type: "sine", dur: 0.07, vol: 0.05, t: 0.05 + i * 0.06 });
      });
    },
    snowroll_chunk: function () {
      // A chunk torn off the ball: the crack of it parting, the
      // pieces tumbling away through powder, the hollow thud of
      // what's left landing.
      nz({ dur: 0.04, vol: 0.09, type: "bandpass", f: 1250, q: 1.6, a: 0.002, jitter: 0.05 });
      nz({ dur: 0.22, vol: 0.14, type: "lowpass", f: 1500, f2: 280, a: 0.004, jitter: 0.03 });
      [0.06, 0.13, 0.21].forEach(function (tt, i) {
        nz({ dur: 0.07, vol: 0.07 - i * 0.018, type: "bandpass", f: 950 - i * 180, q: 1.2, t: tt, jitter: 0.04, pan: rand(-0.4, 0.4) });
      });
      voice({ f: 195, f2: 68, type: "sine", dur: 0.2, vol: 0.115, a: 0.003, jitter: 0.02 });
      nz({ dur: 0.18, vol: 0.03, type: "highpass", f: 3800, t: 0.05, a: 0.02 });
    },
    snowroll_chunk_v1: function () {
      noise({ dur: 0.22, vol: 0.16, type: "lowpass", f: 1500, f2: 300 });
      noise({ dur: 0.12, vol: 0.1, type: "bandpass", f: 900, t: 0.05 });
      tone({ f: 200, f2: 70, type: "sine", dur: 0.2, vol: 0.13 });
    },
    snowroll_buzzer: function () {
      function stab(t, dur, vol, settle) {
        [146.83, 220.00, 293.66, 349.23].forEach(function (f, i) {
          voice({ f: f, f2: settle ? f * 0.992 : 0, type: "sawtooth", dur: dur, vol: vol * (i === 0 ? 1 : 0.7), t: t, a: 0.008, dist: 0.22, am: { rate: 5.4, depth: 0.07 }, verb: 0.12 });
        });
        voice({ f: 73.42, f2: settle ? 72.8 : 0, type: "sine", dur: dur, vol: vol * 0.95, t: t, a: 0.006 });
        voice({ f: 587.33, type: "square", dur: 0.03, vol: 0.012, t: t, a: 0.002 });
      }
      stab(0, 0.16, 0.07, false);
      stab(0.24, 0.16, 0.08, false);
      stab(0.48, 0.9, 0.095, true);
    },
    snowroll_buzzer_v1: function () {
      tone({ f: 185, type: "square", dur: 0.55, vol: 0.14 });
      tone({ f: 233, type: "square", dur: 0.55, vol: 0.10 });
    },

    /* ---------- Capture the Gem (golden rebuild; v1 kept as _v1) ---------- */
    gem_pickup: function () {
      // A gem taken in a cave: glassy partials climbing, a soft
      // scoop of cloth under it, and the cave's own reverb
      // answering the sparkle.
      [1568, 2093, 2637].forEach(function (f, i) {
        voice({ f: f, type: "sine", dur: 0.22, vol: 0.078, t: i * 0.04, a: 0.002, jitter: 0.008, verb: 0.35 });
        voice({ f: f * 2.76, type: "sine", dur: 0.09, vol: 0.02, t: i * 0.04, a: 0.002, jitter: 0.008 });
      });
      nz({ dur: 0.1, vol: 0.035, type: "lowpass", f: 900, a: 0.004, jitter: 0.04 });
      nz({ dur: 0.14, vol: 0.032, type: "highpass", f: 6200, a: 0.01, verb: 0.25 });
    },
    gem_pickup_v1: function () {
      [1568, 2093, 2637].forEach(function (f, i) {
        tone({ f: f, type: "sine", dur: 0.16, vol: 0.09, t: i * 0.04 });
      });
      noise({ dur: 0.12, vol: 0.04, type: "highpass", f: 6000 });
    },
    gem_steal: function () {
      // Snatched: a quick grab-thump, the sparkle glissando
      // reversing direction as the gem changes hands, and the
      // little whoosh of it being pulled away.
      voice({ f: 175, f2: 78, type: "sine", dur: 0.14, vol: 0.20, a: 0.002, jitter: 0.02, verb: 0.08 });
      nz({ dur: 0.09, vol: 0.13, type: "lowpass", f: 1050, a: 0.002, jitter: 0.04 });
      nz({ dur: 0.13, vol: 0.05, type: "bandpass", f: 2400, f2: 900, q: 1.6, t: 0.02, a: 0.01, jitter: 0.03 });
      voice({ f: 1568, f2: 2093, type: "sine", dur: 0.1, vol: 0.05, t: 0.05, a: 0.003, jitter: 0.01, verb: 0.25 });
      voice({ f: 1047, type: "sine", dur: 0.1, vol: 0.055, t: 0.03, a: 0.003, jitter: 0.01, verb: 0.2 });
    },
    gem_steal_v1: function () {
      tone({ f: 180, f2: 80, type: "sine", dur: 0.14, vol: 0.19 });
      noise({ dur: 0.09, vol: 0.12, type: "lowpass", f: 1000 });
      tone({ f: 1047, type: "sine", dur: 0.1, vol: 0.07, t: 0.06 });
    },
    gem_score: function () {
      // Home: the ladder climbs with cave sparkle on every step
      // and a warm root underneath — a small fanfare for a
      // small cave.
      [784, 988, 1175, 1568].forEach(function (f, i) {
        voice({ f: f, type: "triangle", dur: 0.26, vol: 0.115, t: i * 0.06, a: 0.003, jitter: 0.006, verb: 0.3 });
        voice({ f: f * 2, type: "sine", dur: 0.12, vol: 0.028, t: i * 0.06, a: 0.003, jitter: 0.006 });
      });
      voice({ f: 392, type: "sine", dur: 0.4, vol: 0.05, a: 0.005, verb: 0.25 });
      voice({ f: 3136, type: "sine", dur: 0.3, vol: 0.022, t: 0.2, a: 0.005, verb: 0.35 });
    },
    gem_score_v1: function () {
      [784, 988, 1175, 1568].forEach(function (f, i) {
        tone({ f: f, type: "triangle", dur: 0.2, vol: 0.13, t: i * 0.06 });
      });
    },
    gem_spawn: function () {
      // A new gem wakes in the dark: twinkles falling then
      // rising, shimmer over the top, and one cave drip placing
      // the sound in its world.
      [2093, 1760, 2093, 2637].forEach(function (f, i) {
        voice({ f: f, type: "sine", dur: 0.2, vol: 0.06, t: i * 0.07, a: 0.003, jitter: 0.008, verb: 0.35 });
        voice({ f: f * 2.76, type: "sine", dur: 0.08, vol: 0.015, t: i * 0.07, a: 0.003, jitter: 0.008 });
      });
      nz({ dur: 0.32, vol: 0.026, type: "highpass", f: 7000, a: 0.03, verb: 0.2 });
      voice({ f: 1340, f2: 660, type: "sine", dur: 0.13, vol: 0.03, t: 0.3, a: 0.004, verb: 0.3 });
    },
    gem_spawn_v1: function () {
      [2093, 1760, 2093, 2637].forEach(function (f, i) {
        tone({ f: f, type: "sine", dur: 0.14, vol: 0.07, t: i * 0.07 });
      });
      noise({ dur: 0.3, vol: 0.03, type: "highpass", f: 7000 });
    },

    /* ---------- Crumbling Floor (golden rebuild; v1 kept as _v1) ---------- */
    crumble_crack: function () {
      // Stone deciding to fail: three crack volleys, each lower
      // and busier than the last, dust shaking loose between
      // them, and a deep groan under the final break.
      [[2400, 2], [1500, 3], [820, 4]].forEach(function (grp, gi) {
        for (var i = 0; i < grp[1]; i++) {
          nz({ dur: 0.035, vol: rand(0.06, 0.11), type: "bandpass", f: grp[0] * rand(0.85, 1.15), q: 2.2, t: gi * 0.1 + i * rand(0.02, 0.045), jitter: 0.05 });
        }
        nz({ dur: 0.06, vol: 0.04, type: "lowpass", f: 700, t: gi * 0.1 + 0.02, jitter: 0.04 });
      });
      voice({ f: 92, f2: 52, type: "sine", dur: 0.22, vol: 0.07, t: 0.19, a: 0.006, jitter: 0.02 });
    },
    crumble_crack_v1: function () {
      noise({ dur: 0.07, vol: 0.14, type: "bandpass", f: 2400, q: 2 });
      noise({ dur: 0.09, vol: 0.12, type: "bandpass", f: 1500, q: 2, t: 0.08 });
      noise({ dur: 0.14, vol: 0.13, type: "bandpass", f: 800, q: 1.5, t: 0.19 });
    },
    crumble_fall: function () {
      // The tile goes: the parting crack, stone and dust falling
      // away under a dropping tone, the landing thud below, and
      // two pebble bounces skittering after it.
      nz({ dur: 0.04, vol: 0.1, type: "bandpass", f: 1700, q: 2, a: 0.002, jitter: 0.05 });
      nz({ dur: 0.45, vol: 0.12, type: "lowpass", f: 2100, f2: 240, a: 0.01, jitter: 0.02 });
      voice({ f: 295, f2: 68, type: "sine", dur: 0.45, vol: 0.082, a: 0.006, jitter: 0.01 });
      nz({ dur: 0.3, vol: 0.035, type: "bandpass", f: 600, f2: 1500, q: 1, t: 0.05, a: 0.08, jitter: 0.03 });
      voice({ f: 105, f2: 48, type: "sine", dur: 0.16, vol: 0.13, t: 0.42, a: 0.003, jitter: 0.02 });
      nz({ dur: 0.1, vol: 0.1, type: "lowpass", f: 620, t: 0.42, a: 0.003, jitter: 0.03 });
      nz({ dur: 0.03, vol: 0.045, type: "bandpass", f: 1300, q: 2, t: 0.56, jitter: 0.05 });
      nz({ dur: 0.025, vol: 0.03, type: "bandpass", f: 1100, q: 2, t: 0.66, jitter: 0.05 });
    },
    crumble_fall_v1: function () {
      noise({ dur: 0.45, vol: 0.13, type: "lowpass", f: 2000, f2: 250 });
      tone({ f: 300, f2: 70, type: "sine", dur: 0.45, vol: 0.09 });
      noise({ dur: 0.12, vol: 0.12, type: "lowpass", f: 600, t: 0.42 });
    },
    crumble_jump: function () {
      // A spring off breaking stone: the push-off grit, a rising
      // elastic tone, and the little rush of air at the top.
      voice({ f: 300, f2: 675, type: "sine", dur: 0.17, vol: 0.13, a: 0.004, fm: { rate: 18, depth: 8 }, jitter: 0.01 });
      nz({ dur: 0.09, vol: 0.06, type: "bandpass", f: 1150, f2: 2700, q: 1.4, a: 0.02, jitter: 0.03 });
      nz({ dur: 0.04, vol: 0.05, type: "lowpass", f: 800, a: 0.002, jitter: 0.04 });
      voice({ f: 600, type: "triangle", dur: 0.08, vol: 0.04, t: 0.02, a: 0.004, jitter: 0.01 });
    },
    crumble_jump_v1: function () {
      tone({ f: 300, f2: 660, type: "sine", dur: 0.16, vol: 0.11 });
      noise({ dur: 0.08, vol: 0.05, type: "bandpass", f: 1200, f2: 2600 });
    },
    crumble_splash: function () {
      // Into the lava: a thick splash that glugs instead of
      // splashing, bubbles bursting fat and slow, and the
      // sizzle of stone meeting melt.
      nz({ dur: 0.42, vol: 0.18, type: "bandpass", f: 880, f2: 380, q: 0.9, a: 0.008, jitter: 0.02, verb: 0.06 });
      voice({ f: 480, f2: 85, type: "sine", dur: 0.36, vol: 0.11, a: 0.006, jitter: 0.01 });
      [0.05, 0.16, 0.28].forEach(function (tt, i) {
        voice({ f: rand(180, 300), f2: 70, type: "sine", dur: 0.14, vol: 0.05 - i * 0.01, t: tt, a: 0.008, am: { rate: 22, depth: 0.4 }, jitter: 0.03 });
      });
      nz({ dur: 0.5, vol: 0.085, type: "highpass", f: 4200, t: 0.04, a: 0.02, jitter: 0.02 });
      nz({ dur: 0.06, vol: 0.05, type: "bandpass", f: 600, q: 1.2, t: 0.1, jitter: 0.04 });
      voice({ f: 120, f2: 55, type: "sine", dur: 0.25, vol: 0.08, t: 0.02, a: 0.005 });
    },
    crumble_splash_v1: function () {
      noise({ dur: 0.4, vol: 0.2, type: "bandpass", f: 900, f2: 400, q: 0.8, a: 0.01 });
      tone({ f: 500, f2: 90, type: "sine", dur: 0.35, vol: 0.12 });
      noise({ dur: 0.5, vol: 0.1, type: "highpass", f: 4000, t: 0.05 });
    },

    /* ---------- Firefly Night (golden rebuild; v1 kept as _v1) ---------- */
    firefly_pop: function () {
      // A bubble-pop with a glow inside it: pitch-blip pop, then the
      // firefly's light chimes softly as it settles.
      voice({ f: 520, f2: 1240, type: "sine", dur: 0.075, vol: 0.185, a: 0.003, jitter: 0.05, verb: 0.15 });
      nz({ dur: 0.03, vol: 0.055, type: "bandpass", f: 2500, q: 1.8, jitter: 0.05 });
      voice({ f: 1568, type: "sine", dur: 0.28, vol: 0.05, t: 0.03, a: 0.006, jitter: 0.02, verb: 0.3 });
      voice({ f: 2093, type: "sine", dur: 0.2, vol: 0.024, t: 0.045, a: 0.006, jitter: 0.02, verb: 0.3 });
    },
    firefly_pop_v1: function () {
      tone({ f: 620, f2: 1150, type: "sine", dur: 0.08, vol: 0.15 });
      noise({ dur: 0.03, vol: 0.06, type: "bandpass", f: 2600 });
    },
    firefly_jar: function () {
      // Glass, honestly: inharmonic partials decaying at their own
      // rates, a tink transient, and a softer bounce-ping after.
      nz({ dur: 0.025, vol: 0.055, type: "bandpass", f: 3900, q: 2.5, jitter: 0.03 });
      voice({ f: 1319, type: "sine", dur: 0.5, vol: 0.105, a: 0.002, jitter: 0.012, verb: 0.3 });
      voice({ f: 1319 * 2.76, type: "sine", dur: 0.26, vol: 0.042, a: 0.002, jitter: 0.012, verb: 0.25 });
      voice({ f: 1319 * 5.4, type: "sine", dur: 0.13, vol: 0.016, a: 0.002, jitter: 0.012 });
      voice({ f: 659, type: "sine", dur: 0.3, vol: 0.038, a: 0.003, jitter: 0.012, verb: 0.2 });
      voice({ f: 1568, type: "sine", dur: 0.3, vol: 0.045, t: 0.07, a: 0.003, jitter: 0.015, verb: 0.3 });
      voice({ f: 1568 * 2.76, type: "sine", dur: 0.15, vol: 0.016, t: 0.07, jitter: 0.015 });
    },
    firefly_jar_v1: function () {
      tone({ f: 1568, type: "sine", dur: 0.3, vol: 0.11 });
      tone({ f: 2093, type: "sine", dur: 0.22, vol: 0.07, t: 0.03 });
      tone({ f: 1175, type: "sine", dur: 0.18, vol: 0.05, t: 0.06 });
    },
    firefly_sparkle: function () {
      // A little pentatonic gliss with fairy-dust shimmer over it —
      // the stagger and pitch breathe a touch differently each play.
      var base = [1760, 2093, 2349, 2637, 3136];
      base.forEach(function (f, i) {
        voice({ f: f, type: "sine", dur: 0.24, vol: 0.068, t: i * 0.048 + rand(0, 0.008), a: 0.004, jitter: 0.015, verb: 0.35 });
      });
      voice({ f: 4186, type: "sine", dur: 0.34, vol: 0.02, t: 0.05, am: { rate: 21, depth: 0.5 }, verb: 0.3 });
      nz({ dur: 0.3, vol: 0.013, type: "highpass", f: 7200, t: 0.02, a: 0.04 });
    },
    firefly_sparkle_v1: function () {
      [1760, 2217, 2637, 3520].forEach(function (f, i) {
        tone({ f: f, type: "sine", dur: 0.14, vol: 0.08, t: i * 0.05 });
      });
    },

    /* ---------- Kraken Crash (born golden at its build) ---------- */
    kraken_telegraph: function () {
      return playSample("kraken_telegraph", { vol: 0.95, verb: 0.12 });
    },
    kraken_slam: function () {
      // A tree-trunk of wet muscle hitting a wooden deck: crack,
      // chest-thump, the deck groaning under it, water bursting
      // outward, then drips raining back down.
      nz({ dur: 0.05, vol: 0.26, type: "highpass", f: 1100, a: 0.002, jitter: 0.03 });
      nz({ dur: 0.1, vol: 0.15, type: "bandpass", f: 2400, q: 0.9, a: 0.002, jitter: 0.03 });
      voice({ f: 128, f2: 27, type: "sine", dur: 0.85, vol: 0.36, a: 0.003, dist: 0.2, jitter: 0.02, verb: 0.18 });
      nz({ dur: 0.7, vol: 0.28, type: "lowpass", f: 2600, f2: 120, a: 0.003, jitter: 0.02, verb: 0.12 });
      // Timber stress: the deck beams complain in two voices.
      voice({ f: 196, f2: 88, type: "sawtooth", dur: 0.4, vol: 0.05, a: 0.01, fm: { rate: 13, depth: 30 }, jitter: 0.03, verb: 0.15 });
      voice({ f: 147, f2: 73, type: "sawtooth", dur: 0.5, vol: 0.038, t: 0.03, a: 0.01, fm: { rate: 9, depth: 22 }, verb: 0.15 });
      // The splash skirt around the impact.
      nz({ dur: 0.45, vol: 0.13, type: "bandpass", f: 850, f2: 300, q: 0.8, t: 0.02, a: 0.01, jitter: 0.03, verb: 0.1 });
      for (var i = 0; i < 9; i++) {
        nz({ dur: 0.04, vol: rand(0.015, 0.045), type: "bandpass", f: rand(1500, 3400), q: 2, t: rand(0.25, 0.75), pan: rand(-0.6, 0.6) });
      }
    },
    kraken_splash: function () {
      // A tentacle breaking the surface (or sliding back under):
      // water heaves up, folds over, and settles with droplet rain.
      nz({ dur: 0.55, vol: 0.16, type: "bandpass", f: 420, f2: 1250, q: 1.1, a: 0.07, jitter: 0.03, verb: 0.08 });
      nz({ dur: 0.6, vol: 0.13, type: "bandpass", f: 1500, f2: 480, q: 1.2, t: 0.18, a: 0.05, jitter: 0.03, verb: 0.08 });
      nz({ dur: 0.3, vol: 0.07, type: "lowpass", f: 700, a: 0.02, jitter: 0.02 });
      for (var i = 0; i < 8; i++) {
        nz({ dur: 0.03, vol: rand(0.012, 0.035), type: "bandpass", f: rand(1900, 3600), q: 2.2, t: rand(0.3, 0.8), pan: rand(-0.55, 0.55) });
      }
    },
    kraken_pickup_nugget: function () {
      // Solid gold going into the sack: a heavy little clink with
      // real metal partials and a soft sack thud under it.
      nz({ dur: 0.02, vol: 0.05, type: "bandpass", f: 3400, q: 2.5, jitter: 0.04 });
      voice({ f: 1568, type: "triangle", dur: 0.16, vol: 0.11, a: 0.002, jitter: 0.03, verb: 0.12 });
      voice({ f: 1568 * 1.51, type: "sine", dur: 0.1, vol: 0.05, a: 0.002, jitter: 0.03 });
      voice({ f: 1568 * 2.32, type: "sine", dur: 0.06, vol: 0.026, a: 0.002, jitter: 0.03 });
      voice({ f: 2093, type: "triangle", dur: 0.12, vol: 0.07, t: 0.035, a: 0.002, jitter: 0.03, verb: 0.12 });
      voice({ f: 190, f2: 95, type: "sine", dur: 0.07, vol: 0.07, t: 0.01, a: 0.002, jitter: 0.02 });
    },
    kraken_pickup_gem: function () {
      // A cut gem sings higher and longer than gold: glassy
      // inharmonic partials and a sparkle gliss over the top.
      nz({ dur: 0.02, vol: 0.04, type: "bandpass", f: 4600, q: 3, jitter: 0.03 });
      voice({ f: 2093, type: "sine", dur: 0.42, vol: 0.095, a: 0.002, jitter: 0.012, verb: 0.3 });
      voice({ f: 2093 * 2.76, type: "sine", dur: 0.22, vol: 0.038, a: 0.002, jitter: 0.012, verb: 0.25 });
      voice({ f: 2093 * 5.4, type: "sine", dur: 0.11, vol: 0.014, a: 0.002, jitter: 0.012 });
      voice({ f: 2637, type: "sine", dur: 0.3, vol: 0.055, t: 0.05, a: 0.003, jitter: 0.015, verb: 0.3 });
      voice({ f: 3136, type: "sine", dur: 0.24, vol: 0.04, t: 0.095, a: 0.003, jitter: 0.015, verb: 0.3 });
    },
    kraken_hit: function () {
      // The slam connects with YOU: wet slap, body thump, and the
      // breath knocked out — a short downward gasp of noise.
      nz({ dur: 0.07, vol: 0.2, type: "lowpass", f: 1600, a: 0.002, jitter: 0.03 });
      voice({ f: 165, f2: 55, type: "sine", dur: 0.3, vol: 0.3, a: 0.002, dist: 0.15, jitter: 0.02, verb: 0.1 });
      nz({ dur: 0.22, vol: 0.1, type: "bandpass", f: 700, f2: 240, q: 1, t: 0.02, a: 0.01, jitter: 0.03 });
      voice({ f: 520, f2: 210, type: "triangle", dur: 0.16, vol: 0.05, t: 0.01, a: 0.004, jitter: 0.03 });
    },
    kraken_spill: function () {
      // Your treasure bursting across the deck: a scatter-cascade
      // of clinks and chimes rolling outward, high pieces first.
      voice({ f: 150, f2: 70, type: "sine", dur: 0.12, vol: 0.14, a: 0.002, jitter: 0.02 });
      var n = 9;
      for (var i = 0; i < n; i++) {
        var tt = 0.03 + i * rand(0.035, 0.06);
        var pan = rand(-0.7, 0.7);
        if (i % 3 === 2) {   // a gem among the gold
          voice({ f: 2093 * rand(0.94, 1.06), type: "sine", dur: 0.28, vol: 0.055, t: tt, a: 0.002, pan: pan, verb: 0.25 });
          voice({ f: 2093 * 2.76 * rand(0.96, 1.04), type: "sine", dur: 0.14, vol: 0.02, t: tt, a: 0.002, pan: pan });
        } else {
          voice({ f: 1568 * rand(0.9, 1.12), type: "triangle", dur: 0.13, vol: 0.075, t: tt, a: 0.002, pan: pan, verb: 0.12 });
          nz({ dur: 0.018, vol: 0.03, type: "bandpass", f: rand(2800, 3800), q: 2.5, t: tt, pan: pan });
        }
      }
      nz({ dur: 0.3, vol: 0.04, type: "lowpass", f: 600, t: 0.05, a: 0.02 });
    },
    kraken_roar: function () {
      return playSample("kraken_roar", { vol: 0.95, verb: 0.14 });
    },

    /* ---------- Sun Spot (born golden at its build) ---------- */
    sunspot_tick: function (opts) {
      // A skate edge ticking on hard ice: a tiny steel scrape with
      // a glassy ping riding it. opts.power scales the bite.
      var pw = (opts && typeof opts.power === "number") ? Math.min(1, Math.max(0, opts.power)) : 0.5;
      nz({ dur: 0.07, vol: 0.045 + pw * 0.05, type: "bandpass", f: rand(2600, 3400), q: 1.6, a: 0.002, jitter: 0.05 });
      nz({ dur: 0.12, vol: 0.018 + pw * 0.02, type: "highpass", f: 5200, a: 0.004, jitter: 0.04 });
      voice({ f: rand(3100, 3600), type: "sine", dur: 0.06, vol: 0.012 + pw * 0.012, a: 0.002, jitter: 0.03 });
    },
    sunspot_skid: function () {
      // A hard carve: the edge bites and sings downward as the
      // slide scrubs speed, with a soft body of displaced snow.
      nz({ dur: 0.34, vol: 0.105, type: "bandpass", f: 1900, f2: 620, q: 1.3, a: 0.012, jitter: 0.03, verb: 0.06 });
      nz({ dur: 0.2, vol: 0.05, type: "bandpass", f: 3400, f2: 1500, q: 2, t: 0.02, a: 0.008, jitter: 0.04 });
      voice({ f: 240, f2: 130, type: "triangle", dur: 0.22, vol: 0.02, a: 0.01, jitter: 0.02 });
    },
    sunspot_warn: function (opts) {
      // Frost crackling over a body: tiny ice pops that multiply
      // and brighten as the freeze nears (opts.power 0..1), with a
      // low creak groaning under them once it's serious.
      var pw = (opts && typeof opts.power === "number") ? Math.min(1, Math.max(0, opts.power)) : 0.4;
      var n = 3 + Math.round(pw * 8);
      for (var i = 0; i < n; i++) {
        nz({ dur: 0.025, vol: rand(0.015, 0.035) + pw * 0.03, type: "bandpass", f: rand(1900, 3300) + pw * 1400, q: 3, t: rand(0, 0.16 + pw * 0.1), pan: rand(-0.5, 0.5), jitter: 0.05 });
      }
      if (pw > 0.45) {
        voice({ f: rand(140, 190), f2: 90, type: "sawtooth", dur: 0.22, vol: 0.012 + pw * 0.02, a: 0.03, fm: { rate: 9, depth: 16 }, jitter: 0.03 });
      }
      nz({ dur: 0.2, vol: 0.012 + pw * 0.016, type: "highpass", f: 6000, a: 0.03, jitter: 0.03 });
    },
    sunspot_freeze: function () {
      // The freeze itself: one great crack, the cold slamming
      // home, then crystals growing — high inharmonic pings
      // settling one by one into stillness while frost hisses
      // over the surface.
      nz({ dur: 0.05, vol: 0.24, type: "highpass", f: 1300, a: 0.002, jitter: 0.03 });
      nz({ dur: 0.16, vol: 0.16, type: "bandpass", f: 900, f2: 260, q: 1.1, a: 0.003, jitter: 0.03 });
      voice({ f: 190, f2: 42, type: "sine", dur: 0.5, vol: 0.3, a: 0.003, dist: 0.15, jitter: 0.02, verb: 0.14 });
      var base = rand(2350, 2650);
      [1, 1.51, 2.28, 2.99, 4.16].forEach(function (m, i) {
        voice({ f: base * m, type: "sine", dur: 0.5 - i * 0.05, vol: 0.05 / (1 + i * 0.5), t: 0.05 + i * 0.075, a: 0.002, jitter: 0.008, verb: 0.35 });
      });
      for (var i = 0; i < 7; i++) {
        nz({ dur: 0.03, vol: rand(0.014, 0.034), type: "bandpass", f: rand(2400, 4600), q: 3, t: 0.1 + rand(0, 0.5), pan: rand(-0.6, 0.6), jitter: 0.04 });
      }
      nz({ dur: 0.65, vol: 0.045, type: "highpass", f: 6800, t: 0.03, a: 0.06, verb: 0.2 });
    },
    sunspot_buzzer: function () {
      // The 30-second horn: a frosty two-tone blast — detuned
      // triangles over a low root, with a breath of wind noise.
      [392, 392 * 1.007, 523.25].forEach(function (f) {
        voice({ f: f, type: "triangle", dur: 0.66, vol: 0.07, a: 0.012, jitter: 0.004, verb: 0.12 });
      });
      voice({ f: 196, type: "sine", dur: 0.66, vol: 0.06, a: 0.012, verb: 0.1 });
      nz({ dur: 0.6, vol: 0.03, type: "bandpass", f: 1100, q: 0.8, a: 0.02, jitter: 0.02 });
    },

    /* ---------- Trivia (trivia segment family; composed 2026-11-01
       for the beats every trivia format shares — Standard Multiple
       Choice first, later formats call the same names. Composed as
       candidates on the sound test board; Ty verdicted all ten good
       exactly as composed and they were promoted into the engine
       unchanged. Every sound is composed from notes in the recipe
       style — no noise, no whooshes, no collages.) ---------- */
    trivia_print: function () {
      // One letter landing: a short muted wooden pluck with a
      // whisper of ring, kept quiet and dry so it can fire once
      // per character without wearing out its welcome.
      voice({ f: 1568, f2: 1180, type: "triangle", dur: 0.05, vol: 0.055, a: 0.002, jitter: 0.05 });
      voice({ f: 3136, type: "sine", dur: 0.028, vol: 0.012, a: 0.002, jitter: 0.05 });
    },
    trivia_category: function () {
      // The category lands: two bright mallet notes a fifth
      // apart and a sparkle on top — a quiz-show doorbell,
      // major and confident.
      voice({ f: 659, type: "triangle", dur: 0.16, vol: 0.13, a: 0.003, jitter: 0.005, verb: 0.12 });
      voice({ f: 1319, type: "sine", dur: 0.09, vol: 0.03, a: 0.003, jitter: 0.005 });
      voice({ f: 988, type: "triangle", dur: 0.3, vol: 0.13, t: 0.09, a: 0.003, jitter: 0.005, verb: 0.14 });
      voice({ f: 1976, type: "sine", dur: 0.2, vol: 0.032, t: 0.09, a: 0.003, jitter: 0.005, verb: 0.12 });
      voice({ f: 2637, type: "sine", dur: 0.24, vol: 0.014, t: 0.12, a: 0.006, am: { rate: 16, depth: 0.4 }, verb: 0.18 });
    },
    trivia_select: function () {
      // A fingertip on glass: one short high blip with a fast
      // little lift at the end — bright, not needy.
      voice({ f: 1175, f2: 1568, type: "sine", dur: 0.08, vol: 0.1, a: 0.002, jitter: 0.008, verb: 0.06 });
      voice({ f: 2349, type: "sine", dur: 0.045, vol: 0.022, a: 0.002, jitter: 0.008 });
    },
    trivia_lock: function () {
      // Locked in: two firm notes a fourth apart, the second
      // landing a touch stronger — decision made.
      voice({ f: 587, type: "triangle", dur: 0.09, vol: 0.14, a: 0.002, jitter: 0.004, verb: 0.08 });
      voice({ f: 1175, type: "sine", dur: 0.05, vol: 0.03, a: 0.002, jitter: 0.004 });
      voice({ f: 880, type: "triangle", dur: 0.1, vol: 0.15, t: 0.055, a: 0.002, jitter: 0.004, verb: 0.1 });
      voice({ f: 1760, type: "sine", dur: 0.07, vol: 0.032, t: 0.055, a: 0.002, jitter: 0.004 });
    },
    trivia_tick: function () {
      // The clock, neutral: a dry mid-pitch tick with almost
      // no tail — present, never alarming.
      voice({ f: 1047, f2: 880, type: "triangle", dur: 0.045, vol: 0.075, a: 0.0015, jitter: 0.01 });
      voice({ f: 2093, type: "sine", dur: 0.02, vol: 0.014, a: 0.0015, jitter: 0.01 });
    },
    trivia_correct: function () {
      // Right answer: a C-major arpeggio climbing with mallet
      // warmth, crowned by a held sparkle — yes, and yes again.
      [523, 659, 784, 1047].forEach(function (f, i) {
        voice({ f: f, type: "triangle", dur: 0.24, vol: 0.13, t: i * 0.075, a: 0.003, jitter: 0.005, verb: 0.15 });
        voice({ f: f * 2, type: "sine", dur: 0.12, vol: 0.03, t: i * 0.075, a: 0.003, jitter: 0.005 });
      });
      voice({ f: 1568, type: "sine", dur: 0.26, vol: 0.05, t: 0.3, a: 0.005, jitter: 0.004, verb: 0.22 });
      voice({ f: 3136, type: "sine", dur: 0.2, vol: 0.014, t: 0.32, a: 0.008, am: { rate: 18, depth: 0.45 }, verb: 0.2 });
    },
    trivia_wrong: function () {
      // Wrong: two low steps down (E4 to C4), the second one
      // sagging as it dies — composed tones, no buzzer: just
      // the floor of the chord giving way.
      voice({ f: 330, type: "triangle", dur: 0.17, vol: 0.14, a: 0.004, jitter: 0.004, verb: 0.1 });
      voice({ f: 165, type: "sine", dur: 0.17, vol: 0.06, a: 0.004, verb: 0.08 });
      voice({ f: 262, f2: 254, type: "triangle", dur: 0.26, vol: 0.14, t: 0.13, a: 0.004, fm: { rate: 5, depth: 2.5 }, jitter: 0.004, verb: 0.12 });
      voice({ f: 131, type: "sine", dur: 0.28, vol: 0.06, t: 0.13, a: 0.005, verb: 0.1 });
    },
    trivia_reveal: function () {
      // The reveal: a smooth oscillator glide up a full octave
      // landing on a soft major chord hit that rings out —
      // curtain up.
      voice({ f: 523, f2: 1047, type: "sine", dur: 0.28, vol: 0.11, a: 0.01, jitter: 0.002, verb: 0.12 });
      voice({ f: 1047, f2: 2093, type: "sine", dur: 0.24, vol: 0.03, t: 0.03, a: 0.01, verb: 0.1 });
      [1047, 1319, 1568].forEach(function (f) {
        voice({ f: f, type: "triangle", dur: 0.34, vol: 0.075, t: 0.27, a: 0.004, jitter: 0.004, verb: 0.2 });
      });
      voice({ f: 523, type: "triangle", dur: 0.36, vol: 0.07, t: 0.27, a: 0.004, verb: 0.18 });
    },
    trivia_next: function () {
      // Next question: a quick two-note turnaround, each note
      // gliding up through its step — the page turning itself.
      voice({ f: 784, f2: 988, type: "triangle", dur: 0.13, vol: 0.11, a: 0.003, jitter: 0.005, verb: 0.08 });
      voice({ f: 988, f2: 1319, type: "triangle", dur: 0.17, vol: 0.11, t: 0.1, a: 0.003, jitter: 0.005, verb: 0.1 });
      voice({ f: 2637, type: "sine", dur: 0.12, vol: 0.018, t: 0.14, a: 0.005, verb: 0.14 });
    },
    trivia_golden: function () {
      // A GOLDEN question: a pocket coronation — three rising
      // brass-leaning hits into a held major chord, with high
      // sparkle partials raining over the resolution.
      [523, 659, 784].forEach(function (f, i) {
        voice({ f: f, type: "sawtooth", dur: 0.13, vol: 0.04, t: i * 0.09, a: 0.005, dist: 0.18, jitter: 0.003, verb: 0.14 });
        voice({ f: f, type: "triangle", dur: 0.15, vol: 0.085, t: i * 0.09, a: 0.005, jitter: 0.003, verb: 0.12 });
        voice({ f: f * 2, type: "sine", dur: 0.09, vol: 0.022, t: i * 0.09, a: 0.005, jitter: 0.003 });
      });
      [1047, 1319, 1568].forEach(function (f) {
        voice({ f: f, type: "triangle", dur: 0.52, vol: 0.06, t: 0.27, a: 0.006, jitter: 0.003, verb: 0.2 });
        voice({ f: f, type: "sawtooth", dur: 0.4, vol: 0.022, t: 0.27, a: 0.006, dist: 0.15, jitter: 0.003, verb: 0.16 });
      });
      voice({ f: 262, type: "triangle", dur: 0.54, vol: 0.09, t: 0.27, a: 0.006, verb: 0.16 });
      [2093, 2637, 3136].forEach(function (f, i) {
        voice({ f: f, type: "sine", dur: 0.3, vol: 0.016, t: 0.3 + i * 0.07, a: 0.008, am: { rate: 15 + i * 3, depth: 0.5 }, jitter: 0.004, verb: 0.24 });
      });
    }
  };

  /* ================================================================
     AMBIENCE BEDS. Each entry is fn() -> stop function. Loops are
     seamless (looped buffers / continuous oscillators / schedulers)
     and every bed fades out cleanly on stop.
     ================================================================ */
  function padTone(dest, f, t0, dur, vol, type) {
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || "triangle"; osc.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.45);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.45, dur - 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(dest);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  // A short pluck routed into a bed's own gain: fast attack,
  // clean exponential decay — padTone's short-envelope sibling.
  function pluck(dest, f, t0, dur, vol, type) {
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || "triangle"; osc.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(dest);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  /* ---------- composed drum voices (oscillators only) ---------- */
  // Kick: a sine dropping through the floor, plus a tiny
  // triangle click for the beater's attack.
  function kick(t, vol) {
    voice({ f: 155, f2: 50, type: "sine", dur: 0.13, vol: vol, t: t, a: 0.002 });
    voice({ f: 880, type: "triangle", dur: 0.015, vol: vol * 0.25, t: t, a: 0.001 });
  }
  // Hat: two inharmonic sine partials, short — a metallic
  // tick with no noise in it anywhere.
  function hat(t, vol, open) {
    var dur = open ? 0.09 : 0.035;
    voice({ f: 6790, type: "sine", dur: dur, vol: vol, t: t, a: 0.001 });
    voice({ f: 9120, type: "sine", dur: dur * 0.7, vol: vol * 0.55, t: t, a: 0.001 });
  }
  // Pop: the backbeat — a tonal body thump with a bright
  // little snap on top, standing in for a snare/clap.
  function pop(t, vol) {
    voice({ f: 196, f2: 150, type: "triangle", dur: 0.09, vol: vol, t: t, a: 0.002 });
    voice({ f: 1560, type: "sine", dur: 0.03, vol: vol * 0.5, t: t, a: 0.001 });
    voice({ f: 2350, type: "sine", dur: 0.02, vol: vol * 0.28, t: t + 0.012, a: 0.001 });
  }


  /* ---------- theme voices for the promoted podium/night beds
     (the judged candidates' own helper set, verbatim; kickTo /
     pluckTo are the candidates' dest-routed variants — the
     engine's own kick / pluck above keep their signatures) ---------- */
function bassNote(dest, f, t, vol, dur) {
    voice({ f: f, type: "triangle", dur: dur || 0.5, vol: vol, t: t, a: 0.005, verb: 0.08 }, dest);
    voice({ f: f * 2, type: "sine", dur: (dur || 0.5) * 0.6, vol: vol * 0.22, t: t, a: 0.005 }, dest);
  }
function padBar(dest, freqs, bar, vol) {
    freqs.forEach(function (f) {
      padTone(dest, f, now() + 0.03, bar, vol || 0.011);
      padTone(dest, f * 2, now() + 0.03, bar, (vol || 0.011) * 0.23, "sine");
    });
  }
function kickTo(dest, t, vol, f0, f1) {
    voice({ f: f0 || 110, f2: f1 || 46, type: "sine", dur: 0.34, vol: vol, t: t, a: 0.002 }, dest);
  }
function tickV(dest, t, vol, f) {
    voice({ f: f || 6800, f2: (f || 6800) * 0.72, type: "triangle", dur: 0.035, vol: vol, t: t, a: 0.001 }, dest);
  }
function bell(dest, f, t, vol, dur) {
    voice({ f: f, type: "sine", dur: dur || 1.6, vol: vol, t: t, a: 0.002, verb: 0.4 }, dest);
    voice({ f: f * 2.76, type: "sine", dur: (dur || 1.6) * 0.4, vol: vol * 0.3, t: t, a: 0.002, verb: 0.4 }, dest);
  }
function pluckTo(dest, f, t, vol, dur) {
    voice({ f: f, type: "triangle", dur: dur || 0.52, vol: vol, t: t, a: 0.003, verb: 0.22 }, dest);
    voice({ f: f, type: "sine", dur: (dur || 0.52) * 0.9, vol: vol * 0.54, t: t, a: 0.003, verb: 0.22 }, dest);
    voice({ f: f * 2, type: "sine", dur: Math.min(dur || 0.52, 0.32), vol: vol * 0.22, t: t, a: 0.003, verb: 0.28 }, dest);
  }
// The candidates' tom: a sine drop with a triangle partial
// riding it (verbatim; no engine helper shares this name).
function tom(dest, t, vol, f0, f1, dur) {
          voice({ f: f0, f2: f1, type: "sine", dur: dur || 0.6, vol: vol, t: t, a: 0.003 }, dest);
          voice({ f: f0 * 1.5, f2: f1 * 1.5, type: "triangle", dur: (dur || 0.6) * 0.5, vol: vol * 0.3, t: t, a: 0.003 }, dest);
        }

  /* ---------- recorded samples (Ty's ordered exceptions) ----------
     Embedded base64, decoded in memory on first use; zero
     network requests. meteor_rumble = the judged FAINT take;
     kraken_roar / kraken_telegraph = the judged redo mixes;
     bat_chirp / bat_calls = the sparse real-bat material the
     cave and night beds fire through batTimer. */
var SAMPLES = {
    meteor_rumble: { b64: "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wYSN+VBAgaGX2SwyZQwMGjlsoYGDRy9WBg45H8v0jVlBAqh6sFBAnQy+yWf//5MoYKDCOWyhgYMIHnqF2JGCzMVFG1CwqGfxVuLC7KxVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//twxLcD0ll+vEwYcYAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7csRtA8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV", bytes: 13524 },
    kraken_roar: { b64: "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XKLITEFNRTMuMTAwqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//twxMMD1V2c2Eywx8gAADSAAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==", bytes: 32035 },
    kraken_telegraph: { b64: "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9JCoNJoGhCJZR6QqCwa2RDcCI1Ulm3BUUkqqFm4obVQpNIcWazyIRS5aUsRNfx8UiElWnGlaXahSUvXKGUNTUv/6v+dJdVR1E7AwFUMtbt9X///zKrqrKpClipkCkjT7RYGrfuNdXMguEr5nAIBBM/aa8T/v07MQgaGZyHojMWMuymap72WVa7YvsokJYPkZkiXZWbFIDB4ndsn/+3DE54CRMUEYrTEryjQn4p2mGXg1NjIhOGyUiRkoWOGyVEvko1VweytNlEk25qNTyVaysmwaQlkpwnjStbK8lGEo1W1cGkJY6u6Xutissmkuw9lZNxhSyofrDWOJDAnL6TBaTaxxIaDrHL7ZZUcS0Mj////NVlL7D/8mv5rHEgQWIssE0LVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tyxO4AEDFvDuwkccKgvNuBpI65VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+3DEbYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tyxG0DwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+3DEbYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tyxG0DwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", bytes: 25436 },
    bat_chirp: { b64: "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u6ldb++H6b6iuvbGA0nx7l9PC5AekZnu1RFfvXVJsz1jzu/ZZcu6/nn6HCUwk2reJkjcQQIl9lSOhaU6izIMHowwlHZl/QMAx8uQU4l1I/2aszeSZM3fDjQ9m5fqs1Hmy1bnKTdx6TVs+1OFkv/1fsL/ffqnnVa/s32Uyae1zm8cudEV//tSxNcACjEDKyBgaYFTkCTkjBpIMzc0yBc/kuv69KGsakqkDs8tTV+YCpAVoxZBVUFZhhzjS2p0o2qqq9y1JpSnDjesra//+1JmsEkgI/ZX126VKVKtPBXWZER4yeQq/clz3AEzJNhpY3LEcShIK0xBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQEY1hqjBaTUvWfHiPkqgnDkPYeAaAFB4QxsIyZUtavXJn1Yypyo7aX/+1LE4YIKvIMjIWEOwU+XY5gcodiSyW69jI6zFRyuUMHGFFYyOyf//ZP+69blT6puUMCHBMpLf7qfdtUlKb//tiYrjKDTHNyklUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsTqg8xs3RIEZHJJUhbhQDwOEFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxNADy4k06iGwUMgAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", bytes: 8168 },
    bat_calls: { b64: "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qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7UsTlgEmAgxzAGefBsykh4GeOyaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//tSxOcDC3D9BgC8cMlNpJnEJI7Iqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=", bytes: 14855 },
    stampede_roar: { b64: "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qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//twxG2DwAABpAAAACAAADSAAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7csRtA8AAAaQAAAAgAAA0gAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTEFNRTMuMTAwqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//twxG2DwAABpAAAACAAADSAAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7csRtA8AAAaQAAAAgAAA0gAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTEFNRTMuMTAwqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//twxG2DwAABpAAAACAAADSAAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7csRtA8AAAaQAAAAgAAA0gAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTEFNRTMuMTAwqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//twxG2DwAABpAAAACAAADSAAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==" }
  }
function b64Bytes(b64) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
function requestSample(key, cb) {
    var s = SAMPLES[key];
    if (!s) return;
    if (s.buf) { cb(s.buf); return; }
    if (s.failed) return;
    s.waiters = s.waiters || [];
    s.waiters.push(cb);
    if (s.decoding) return;
    s.decoding = true;
    try {
      var bytes = b64Bytes(s.b64);
      ctx.decodeAudioData(bytes.buffer.slice(0), function (b) {
        s.buf = b;
        var w = s.waiters; s.waiters = [];
        w.forEach(function (f) { try { f(b); } catch (e) {} });
      }, function () { s.failed = true; s.waiters = []; });
    } catch (e) { s.failed = true; s.waiters = []; }
  }
function playSample(key, o) {
    if (!ensure()) return false;
    o = o || {};
    requestSample(key, function (b) {
      try {
        var src = ctx.createBufferSource(); src.buffer = b;
        var g = ctx.createGain();
        g.gain.value = (o.vol != null ? o.vol : 0.95) * curVolScale;
        src.connect(g);
        var tail = g;
        if (o.pan && ctx.createStereoPanner) {
          var pn = ctx.createStereoPanner(); pn.pan.value = o.pan;
          g.connect(pn); tail = pn;
        }
        tail.connect(o.dest || master);
        if (o.verb && verbIn) {
          var send = ctx.createGain(); send.gain.value = o.verb;
          g.connect(send); send.connect(verbIn);
        }
        src.start();
      } catch (e) {}
    });
    return true;
  }
function batTimer(dest, timers, minMs, maxMs, vol, verbAmt, firstMs) {
    var id = setTimeout(function () {
      var key = Math.random() < 0.55 ? "bat_chirp" : "bat_calls";
      playSample(key, { vol: vol * rand(0.8, 1.15), pan: rand(-0.7, 0.7), dest: dest, verb: verbAmt });
      batTimer(dest, timers, minMs, maxMs, vol, verbAmt, 0);
    }, firstMs || rand(minMs, maxMs));
    timers.push(id);
  }

  var AMBIENCE = {

    /* ---------- PGP rooms (PGP sound pass) ----------
       One bed per pre-game room, each built like its room feels:
       warm and close for the living room, aired metal for the
       station, bright murmur for the game-show studio, calm
       water for the open-ocean room. */

    /* Test PGP — the Cozy Living Room: a warm, close room tone.
       Soft low air, a faint warm hum under it, a wall clock
       ticking each second, and a hearth crackling now and then. */
    living_room: function () {
      var out = bedGain(0.8);
      // The room's air: low, warm, barely moving.
      var air = loopNoise(out, { f: 220, vol: 0.020, rate: 0.35 });
      var lfoA = ctx.createOscillator(), lgA = ctx.createGain();
      lfoA.frequency.value = 0.06; lgA.gain.value = 45;
      lfoA.connect(lgA); lgA.connect(air.filter.frequency); lfoA.start(now());
      // Warmth under the air: two quiet sines, a fifth apart.
      var hum = loopTone(out, { f: 110, vol: 0.005 });
      var hum2 = loopTone(out, { f: 165, vol: 0.0025 });
      // The wall clock: a tick each second, tock answering it —
      // tiny wood-and-metal clicks, panned a touch left.
      var tickHigh = true;
      function tick() {
        voice({ f: tickHigh ? 2050 : 1720, type: "sine", dur: 0.03, vol: 0.012, a: 0.002, pan: -0.25 });
        nz({ dur: 0.015, vol: 0.006, type: "bandpass", f: tickHigh ? 3400 : 2900, q: 3, pan: -0.25 });
        tickHigh = !tickHigh;
      }
      var ivTick = setInterval(tick, 1000);
      // The hearth: soft crackle pops in little clusters, and now
      // and then a log settling with a deeper thunk.
      function crackle() {
        if (Math.random() < 0.3) return;
        var n = 2 + Math.floor(Math.random() * 4);
        for (var i = 0; i < n; i++) {
          nz({ dur: 0.02, vol: rand(0.004, 0.014), type: "bandpass", f: rand(1400, 3600), q: 2.5, t: i * rand(0.03, 0.09), pan: rand(-0.2, 0.2) });
        }
        if (Math.random() < 0.18) {
          voice({ f: rand(120, 150), f2: 70, type: "sine", dur: 0.16, vol: 0.012, a: 0.01, t: 0.05 });
          nz({ dur: 0.12, vol: 0.008, type: "lowpass", f: 500, t: 0.05 });
        }
      }
      var ivFire = setInterval(crackle, 1400);
      return bedStop([{ gain: out }, air, hum, hum2, { src: lfoA }], [ivTick, ivFire]);
    },

    /* PGP One — Space: the station's quiet hum, aired metal.
       A low electrical hum with its octave, ventilation breathing
       slowly overhead, and a console that chirps softly now and
       then, far down the module. */
    space_station: function () {
      var out = bedGain(0.85);
      // The hum: mains-low fundamentals, steady and calm.
      var hum = loopTone(out, { f: 60, type: "sine", vol: 0.016 });
      var hum2 = loopTone(out, { f: 120, type: "sine", vol: 0.008 });
      var hum3 = loopTone(out, { f: 180, type: "triangle", vol: 0.0025 });
      // Air handling: a broad soft rush whose breath swells and
      // eases on a slow ~9s cycle, its filter wandering with it.
      var air = loopNoise(out, { type: "bandpass", f: 480, q: 0.45, vol: 0.020, rate: 0.5 });
      var lfoA = ctx.createOscillator(), lgA = ctx.createGain();
      lfoA.frequency.value = 0.11; lgA.gain.value = 0.007;
      lfoA.connect(lgA); lgA.connect(air.gain.gain); lfoA.start(now());
      var lfoF = ctx.createOscillator(), lgF = ctx.createGain();
      lfoF.frequency.value = 0.07; lgF.gain.value = 150;
      lfoF.connect(lgF); lgF.connect(air.filter.frequency); lfoF.start(now());
      // A finer hiss of vents, high and thin.
      var vent = loopNoise(out, { type: "highpass", f: 5200, vol: 0.0016, rate: 0.8 });
      // The console: a soft two-note chirp now and then, distant.
      function chirp() {
        if (Math.random() < 0.35) return;
        var f = [880, 1046.5, 1174.7][Math.floor(Math.random() * 3)];
        var pan = rand(-0.5, 0.5);
        voice({ f: f, type: "sine", dur: 0.09, vol: 0.010, a: 0.01, pan: pan, verb: 0.25 });
        voice({ f: f * 1.335, type: "sine", dur: 0.12, vol: 0.008, t: 0.13, a: 0.01, pan: pan, verb: 0.25 });
      }
      var ivChirp = setInterval(chirp, 6500);
      // A servo stirring somewhere, rarely: a tiny rising whir.
      function servo() {
        if (Math.random() < 0.55) return;
        voice({ f: rand(300, 420), f2: rand(560, 760), type: "triangle", dur: 0.32, vol: 0.006, a: 0.06, pan: rand(-0.6, 0.6), verb: 0.2 });
      }
      var ivServo = setInterval(servo, 11000);
      return bedStop([{ gain: out }, hum, hum2, hum3, air, vent, { src: lfoA }, { src: lfoF }], [ivChirp, ivServo]);
    },

    /* PGP Two — Game Show: a bright studio room tone. A low,
       expectant audience murmur that breathes and swells, bright
       air above it, and now and then a ripple of applause that
       never quite breaks out. */
    game_show: function () {
      var out = bedGain(0.85);
      // The murmur: two formant bands of noise, detuned, wandering
      // slowly against each other — a crowd talking under its
      // breath, no words in it.
      var murmur = loopNoise(out, { type: "bandpass", f: 820, q: 1.1, vol: 0.016, rate: 0.65 });
      var lfoM = ctx.createOscillator(), lgM = ctx.createGain();
      lfoM.frequency.value = 0.13; lgM.gain.value = 260;
      lfoM.connect(lgM); lgM.connect(murmur.filter.frequency); lfoM.start(now());
      var murmur2 = loopNoise(out, { type: "bandpass", f: 1250, q: 1.4, vol: 0.009, rate: 0.8 });
      var lfoM2 = ctx.createOscillator(), lgM2 = ctx.createGain();
      lfoM2.frequency.value = 0.09; lgM2.gain.value = 0.0035;
      lfoM2.connect(lgM2); lgM2.connect(murmur2.gain.gain); lfoM2.start(now());
      // Bright studio air: a whisper of high hiss from the lights.
      var air = loopNoise(out, { type: "highpass", f: 6800, vol: 0.0014, rate: 0.9 });
      // A warm, bright pad sitting far under the murmur.
      var pad = loopTone(out, { f: 220, type: "triangle", vol: 0.0035 });
      var pad2 = loopTone(out, { f: 330, type: "sine", vol: 0.002 });
      // The swell: every so often the murmur rises like the crowd
      // expects something, then settles again.
      function swell() {
        if (Math.random() < 0.3) return;
        var t = now();
        try {
          murmur.gain.gain.cancelScheduledValues(t);
          murmur.gain.gain.setValueAtTime(murmur.gain.gain.value, t);
          murmur.gain.gain.linearRampToValueAtTime(0.030, t + rand(0.7, 1.2));
          murmur.gain.gain.linearRampToValueAtTime(0.016, t + rand(2.2, 3.2));
        } catch (e) {}
      }
      var ivSwell = setInterval(swell, 8000);
      // A ripple of applause, rare and restrained: a few soft
      // claps scattered in the crowd, then gone.
      function ripple() {
        if (Math.random() < 0.6) return;
        var n = 4 + Math.floor(Math.random() * 5);
        for (var i = 0; i < n; i++) {
          nz({ dur: 0.035, vol: rand(0.004, 0.010), type: "bandpass", f: rand(1500, 2400), q: 1.1, t: i * rand(0.05, 0.13), pan: rand(-0.6, 0.6) });
        }
      }
      var ivRipple = setInterval(ripple, 15000);
      return bedStop([{ gain: out }, murmur, murmur2, air, pad, pad2, { src: lfoM }, { src: lfoM2 }], [ivSwell, ivRipple]);
    },

    /* PGP Three — Open Ocean: the room rides on open water, but
       this is the calm anchorage, not Kraken's hunting sea — a
       slower, softer swell, water patting gently below, a light
       breeze, a gull now and then, and a far-off buoy bell.
       A separate recipe from kraken_ocean, not a reuse of it. */
    open_ocean: function () {
      var out = bedGain(0.85);
      // The swell: broad sea noise breathing on a slow ~16s
      // cycle, gentler and lower than Kraken's sea.
      var swell = loopNoise(out, { f: 240, vol: 0.055, rate: 0.38 });
      var lfoS = ctx.createOscillator(), lgS = ctx.createGain();
      lfoS.frequency.value = 0.062; lgS.gain.value = 0.020;
      lfoS.connect(lgS); lgS.connect(swell.gain.gain); lfoS.start(now());
      var lfoF = ctx.createOscillator(), lgF = ctx.createGain();
      lfoF.frequency.value = 0.062; lgF.gain.value = 80;
      lfoF.connect(lgF); lgF.connect(swell.filter.frequency); lfoF.start(now());
      // Water patting below the room: small, quick, close.
      var lap = loopNoise(out, { type: "bandpass", f: 540, q: 0.7, vol: 0.013, rate: 0.8 });
      var lfoL = ctx.createOscillator(), lgL = ctx.createGain();
      lfoL.frequency.value = 0.4; lgL.gain.value = 0.005;
      lfoL.connect(lgL); lgL.connect(lap.gain.gain); lfoL.start(now());
      // The breeze: thin air moving slowly past.
      var breeze = loopNoise(out, { type: "bandpass", f: 380, q: 0.5, vol: 0.009, rate: 0.55 });
      function gull() {
        if (Math.random() < 0.5) return;
        // One gull, far off and in no hurry — softer and rarer
        // than the cries over Kraken's ship.
        var base = rand(1180, 1420), pan = rand(-0.65, 0.65);
        voice({ f: base, f2: base * 0.66, type: "sine", dur: 0.34, vol: 0.010, a: 0.06, fm: { rate: 22, depth: 46 }, pan: pan, verb: 0.3 });
      }
      var ivGull = setInterval(gull, 9000);
      function buoy() {
        if (Math.random() < 0.4) return;
        // A navigation buoy somewhere out in the swell: one low
        // bell note, sometimes answered by a second.
        var pan = rand(-0.5, 0.5);
        voice({ f: 392, type: "sine", dur: 1.4, vol: 0.011, a: 0.01, pan: pan, verb: 0.4 });
        voice({ f: 392 * 2.76, type: "sine", dur: 0.5, vol: 0.003, a: 0.01, pan: pan, verb: 0.4 });
        if (Math.random() < 0.5) {
          voice({ f: 392, type: "sine", dur: 1.4, vol: 0.009, t: 1.7, a: 0.01, pan: pan, verb: 0.4 });
        }
      }
      var ivBuoy = setInterval(buoy, 14000);
      return bedStop([{ gain: out }, swell, lap, breeze, { src: lfoS }, { src: lfoF }, { src: lfoL }], [ivGull, ivBuoy]);
    },

    /* Menus: a catchy mid-range GROOVE (fix round — replaces the
       golden pad wash at Ty's order: an actual beat, a tune you can
       hum, everything living in the middle — not bass-heavy, not
       high/Mario-bright). 112 BPM, C–G–Am–F, melody 440–659 Hz. */
    menu_music: function () {
      var out = bedGain(0.85);
      var SPB = 60 / 112;                 // seconds per beat
      var BAR = SPB * 4;                  // seconds per bar
      // Chord triads kept in one tight mid register (262–440 Hz);
      // bass roots are short quiet plucks — pulse, not weight.
      var CH = [
        [261.6, 329.6, 392.0],            // C
        [246.9, 293.7, 392.0],            // G
        [261.6, 329.6, 440.0],            // Am
        [261.6, 349.2, 440.0]             // F
      ];
      var RT = [130.8, 98.0, 110.0, 87.3]; // C3 G2 A2 F2
      // The hook: [16th-step, freq, dur] per bar — a fixed tune,
      // not random plucks, so it sticks. Peaks at 659 Hz.
      var MEL = [
        [[0, 659, 0.42], [4, 523, 0.42], [8, 587, 0.2], [10, 659, 0.2], [12, 587, 0.5]],
        [[0, 587, 0.42], [4, 494, 0.42], [8, 587, 0.42], [12, 659, 0.5]],
        [[0, 523, 0.42], [4, 440, 0.42], [8, 523, 0.42], [12, 587, 0.5]],
        [[0, 659, 0.42], [4, 587, 0.42], [8, 523, 0.42], [12, 587, 0.9]]
      ];
      var air = loopNoise(out, { type: "highpass", f: 6200, vol: 0.001, rate: 0.7 });
      var step = 0;
      function tick() {
        var s16 = step % 16, bar = Math.floor(step / 16) % 4;
        var ch = CH[bar], t = 0.02;
        if (s16 === 0) {
          // Warm pad under the bar + root pluck to open it.
          ch.forEach(function (f) { padTone(out, f, now() + 0.03, BAR, 0.016); });
          voice({ f: RT[bar], type: "triangle", dur: 0.24, vol: 0.055, t: t, a: 0.004 });
        }
        if (s16 === 8) voice({ f: RT[bar], type: "triangle", dur: 0.22, vol: 0.045, t: t, a: 0.004 });
        if (s16 === 14 && bar % 2 === 1) voice({ f: RT[bar] * 1.5, type: "triangle", dur: 0.16, vol: 0.036, t: t, a: 0.004 });
        // The beat: soft kick on the quarters, pop on 2 & 4,
        // a whisper of hat on the off-8ths. All felt, none heavy.
        if (s16 % 4 === 0) voice({ f: 150, f2: 65, type: "sine", dur: 0.11, vol: 0.05, t: t, a: 0.002 });
        if (s16 === 4 || s16 === 12) {
          nz({ dur: 0.07, vol: 0.026, type: "bandpass", f: 1700, q: 1.2, t: t });
          voice({ f: 210, type: "triangle", dur: 0.05, vol: 0.018, t: t, a: 0.002 });
        }
        if (s16 % 4 === 2) nz({ dur: 0.03, vol: 0.0035, type: "highpass", f: 6800, t: t });
        // Chord stabs — syncopated, plucky, mid-register.
        if (s16 === 0 || s16 === 7 || s16 === 8) {
          ch.forEach(function (f) {
            voice({ f: f, type: "triangle", dur: 0.3, vol: 0.028, t: t, a: 0.004, verb: 0.15 });
            voice({ f: f * 2, type: "sine", dur: 0.18, vol: 0.007, t: t, a: 0.004, verb: 0.15 });
          });
        }
        // The hook.
        MEL[bar].forEach(function (n) {
          if (n[0] === s16) {
            voice({ f: n[1], type: "triangle", dur: n[2], vol: 0.05, t: t, a: 0.005, verb: 0.25 });
            voice({ f: n[1] * 2, type: "sine", dur: n[2] * 0.6, vol: 0.01, t: t, a: 0.005, verb: 0.25 });
          }
        });
        step++;
      }
      tick();
      var iv = setInterval(tick, SPB * 250);
      return bedStop([{ gain: out }, air], [iv]);
    },
    menu_music_v1: function () {
      var out = bedGain(0.85);
      var chords = [
        [220.0, 261.6, 329.6], [174.6, 220.0, 261.6],
        [196.0, 246.9, 293.7], [164.8, 196.0, 246.9]
      ];
      var scale = [440, 523, 587, 659, 784, 880];
      var ci = 0, step = 0;
      function schedule() {
        var t0 = now() + 0.05;
        if (step % 4 === 0) {
          var ch = chords[ci % chords.length]; ci++;
          ch.forEach(function (f) {
            padTone(out, f, t0, 2.4, 0.055);
            padTone(out, f * 2.005, t0, 2.4, 0.016, "sine");
          });
          padTone(out, ch[0] / 2, t0, 2.4, 0.05, "sine");
        }
        if (Math.random() < 0.4) {
          padTone(out, scale[Math.floor(Math.random() * scale.length)], t0, 0.5, 0.035, "sine");
        }
        step++;
      }
      schedule();
      var iv = setInterval(schedule, 550);
      return bedStop([{ gain: out }], [iv]);
    },

    /* Stampede Run: a herd at distance — irregular clusters of
       layered thuds that drift nearer and farther (golden rebuild) */
    stampede_stomps: function () {
      var out = bedGain(0.9);
      var timers = [];
      function thud(vol) {
        var t0 = now();
        var osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(rand(88, 102), t0);
        osc.frequency.exponentialRampToValueAtTime(rand(34, 42), t0 + 0.15);
        g.gain.setValueAtTime(vol, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
        osc.connect(g); g.connect(out); osc.start(t0); osc.stop(t0 + 0.24);
        // Dirt crunch on top of the weight.
        var src = ctx.createBufferSource();
        src.buffer = noiseBuf; src.loop = false; src.playbackRate.value = rand(0.8, 1.1);
        var flt = ctx.createBiquadFilter();
        flt.type = "lowpass"; flt.frequency.value = rand(420, 560);
        var ng = ctx.createGain();
        ng.gain.setValueAtTime(vol * 0.4, t0);
        ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
        src.connect(flt); flt.connect(ng); ng.connect(out);
        src.start(t0, Math.random() * 1.5); src.stop(t0 + 0.12);
      }
      function cluster() {
        var n = 3 + Math.floor(Math.random() * 3);       // 3–5 hoofbeats
        var gap = rand(95, 150);                          // gallop spacing
        var base = rand(0.13, 0.24);                      // nearer / farther
        for (var i = 0; i < n; i++) {
          (function (dt, v) { timers.push(setTimeout(function () { thud(v); }, dt)); })(i * gap + rand(0, 18), base * rand(0.8, 1.15));
        }
        timers.push(setTimeout(cluster, n * gap + rand(260, 560)));
      }
      cluster();
      return bedStop([{ gain: out }], timers);
    },
    stampede_stomps_v1: function () {
      var out = bedGain(0.9);
      function thud() {
        var t0 = now();
        var osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(95, t0);
        osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.16);
        g.gain.setValueAtTime(0.22, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        osc.connect(g); g.connect(out); osc.start(t0); osc.stop(t0 + 0.25);
      }
      thud();
      var iv = setInterval(thud, 520);
      return bedStop([{ gain: out }], [iv]);
    },

    /* Stampede Run: survival dread — rumble, a slow heartbeat swell,
       and thin wind over the top (golden rebuild) */
    stampede_tension: function () {
      var out = bedGain(0.7);
      var SPB = 60 / 132, BAR = SPB * 4;
      var BARS = [
        { root: 73.42, fifth: 110.00, pad: null, stage: 0 },   // Dm
        { root: 73.42, fifth: 110.00, pad: null, stage: 0 },   // Dm
        { root: 58.27, fifth: 87.31, pad: null, stage: 1 },    // Bb
        { root: 58.27, fifth: 87.31, pad: null, stage: 1 },    // Bb
        { root: 49.00, fifth: 73.42, pad: [196.00, 233.08, 293.66], stage: 2, mel: [[0, 466.16, 2], [2, 587.33, 2]] },  // Gm
        { root: 49.00, fifth: 73.42, pad: [196.00, 233.08, 293.66], stage: 2, mel: [[0, 587.33, 2], [2, 523.25, 1], [3, 466.16, 1]] }, // Gm
        { root: 55.00, fifth: 82.41, pad: [110.00, 138.59, 164.81], stage: 3 },  // A
        { root: 55.00, fifth: 82.41, pad: [110.00, 138.59, 164.81], stage: 3 }   // A
      ];
      var beat = 0;
      function tickFn() {
        var barIdx = Math.floor(beat / 4) % 8;
        var bib = beat % 4;
        var bar = BARS[barIdx];
        var t = 0.02;
        var eighth = (beat * 2) % 8;
        // The pulse: eighth notes, root — climbing to
        // the octave on the stage-1 pattern, root/fifth
        // alternation at stage 3.
        var pf = bar.root;
        if (bar.stage === 1 && eighth % 4 === 3) pf = bar.root * 2;
        if (bar.stage === 3 && eighth % 2 === 1) pf = bar.fifth;
        var pv = bar.stage === 0 ? 0.045 : 0.055;
        voice({ f: pf, type: "triangle", dur: 0.19, vol: pv, t: t, a: 0.003 }, out);
        voice({ f: pf, type: "triangle", dur: 0.19, vol: pv, t: t + SPB / 2, a: 0.003 }, out);
        if (bib === 0) {
          // The heartbeat: lub-dub, written into beat 1.
          kickTo(out, t, 0.24, 92, 40);
          kickTo(out, t + 0.17, 0.17, 84, 38);
          if (bar.pad) padBar(out, bar.pad, BAR, 0.009);
        }
        if (bar.stage >= 1 && (bib === 0 || bib === 2)) {
          tom(out, t + 0.03, 0.16, 130, 62, 0.4);
        }
        if (bar.mel && bib === 0) {
          bar.mel.forEach(function (n) {
            voice({ f: n[1], type: "sawtooth", dur: n[2] * SPB * 0.94, vol: 0.02, t: t + n[0] * SPB, a: 0.06, verb: 0.25, dist: 0.2, am: { rate: 5.5, depth: 0.25 } }, out);
            voice({ f: n[1] / 2, type: "triangle", dur: n[2] * SPB * 0.94, vol: 0.016, t: t + n[0] * SPB, a: 0.06, verb: 0.2 }, out);
          });
        }
        if (bar.stage === 3 && barIdx === 6 && bib === 2) {
          // The dyad creeps in: E5 + A5, trembling.
          voice({ f: 659.25, type: "sawtooth", dur: SPB * 2 * 0.95, vol: 0.011, t: t, a: 0.2, verb: 0.3, dist: 0.25, am: { rate: 9, depth: 0.45 } }, out);
          voice({ f: 880.00, type: "sawtooth", dur: SPB * 2 * 0.95, vol: 0.009, t: t, a: 0.2, verb: 0.3, dist: 0.25, am: { rate: 9.7, depth: 0.45 } }, out);
        }
        if (bar.stage === 3 && barIdx === 7) {
          if (bib === 0) {
            voice({ f: 659.25, type: "sawtooth", dur: BAR * 0.9, vol: 0.012, t: t, a: 0.15, verb: 0.3, dist: 0.25, am: { rate: 9, depth: 0.45 } }, out);
            voice({ f: 880.00, type: "sawtooth", dur: BAR * 0.9, vol: 0.01, t: t, a: 0.15, verb: 0.3, dist: 0.25, am: { rate: 9.7, depth: 0.45 } }, out);
          }
          if (bib === 3) {
            // The last beat: the dyad falls, a tom lands.
            voice({ f: 659.25, f2: 440.00, type: "sawtooth", dur: SPB * 0.95, vol: 0.012, t: t, a: 0.02, verb: 0.3, dist: 0.25 }, out);
            tom(out, t, 0.2, 120, 55, 0.5);
          }
        }
        beat = (beat + 1) % 32;
      }
      tickFn();
      var iv = setInterval(tickFn, SPB * 1000);
      return bedStop([{ gain: out }], [iv]);
    },
    stampede_tension_v1: function () {
      var out = bedGain(0.8);
      var n = loopNoise(out, { f: 130, vol: 0.16, rate: 0.5 });
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.09; lg.gain.value = 0.07;
      lfo.connect(lg); lg.connect(n.gain.gain); lfo.start(now());
      return bedStop([{ gain: out }, n, { src: lfo }], []);
    },

    /* Heaven's Leaf: wind in two breathing bands + leaf rustles (golden rebuild; v1 kept as _v1) */
    leaf_wind: function () {
      var out = bedGain(0.8);
      // Two bands of wind breathing against each other — one low
      // and slow, one thinner that wanders higher in the gusts.
      var n = loopNoise(out, { type: "bandpass", f: 480, q: 0.7, vol: 0.07, rate: 0.7 });
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.07; lg.gain.value = 260;
      lfo.connect(lg); lg.connect(n.filter.frequency); lfo.start(now());
      var lfo2 = ctx.createOscillator(), lg2 = ctx.createGain();
      lfo2.frequency.value = 0.045; lg2.gain.value = 0.024;
      lfo2.connect(lg2); lg2.connect(n.gain.gain); lfo2.start(now());
      var hi = loopNoise(out, { type: "bandpass", f: 1150, q: 0.9, vol: 0.016, rate: 0.9 });
      var lfo3 = ctx.createOscillator(), lg3 = ctx.createGain();
      lfo3.frequency.value = 0.11; lg3.gain.value = 340;
      lfo3.connect(lg3); lg3.connect(hi.filter.frequency); lfo3.start(now());
      // Leaves riding the gusts: brief dry rustles up high.
      var iv = setInterval(function () {
        if (Math.random() < 0.55) {
          nz({ dur: rand(0.25, 0.5), vol: rand(0.008, 0.018), type: "bandpass", f: rand(2100, 3200), q: 1.8, a: 0.09, am: { rate: 19, depth: 0.5 }, pan: rand(-0.6, 0.6) });
        }
      }, 2900);
      return bedStop([{ gain: out }, n, hi, { src: lfo }, { src: lfo2 }, { src: lfo3 }], [iv]);
    },
    leaf_wind_v1: function () {
      var out = bedGain(0.8);
      var n = loopNoise(out, { type: "bandpass", f: 480, q: 0.7, vol: 0.075, rate: 0.7 });
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.07; lg.gain.value = 260;
      lfo.connect(lg); lg.connect(n.filter.frequency); lfo.start(now());
      var lfo2 = ctx.createOscillator(), lg2 = ctx.createGain();
      lfo2.frequency.value = 0.045; lg2.gain.value = 0.025;
      lfo2.connect(lg2); lg2.connect(n.gain.gain); lfo2.start(now());
      return bedStop([{ gain: out }, n, { src: lfo }, { src: lfo2 }], []);
    },

    /* Hot Bomb: the vault — mains hum stack, still air, sparse
       metallic ticks and distant machinery (golden rebuild) */
    vault_ambience: function () {
      var out = bedGain(0.85);
      var h1 = loopTone(out, { f: 60, vol: 0.015 });
      var h2 = loopTone(out, { f: 120, vol: 0.008 });
      var h3 = loopTone(out, { f: 180, vol: 0.0035 });
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.13; lg.gain.value = 0.003;
      lfo.connect(lg); lg.connect(h2.gain.gain); lfo.start(now());
      var air = loopNoise(out, { f: 240, vol: 0.013, rate: 0.4 });
      var iv = setInterval(function () {
        if (Math.random() < 0.45) {
          // A relay or clock tick somewhere in the dark.
          tone({ f: rand(1900, 2600), type: "sine", dur: 0.04, vol: 0.014 });
          noise({ dur: 0.02, vol: 0.008, type: "bandpass", f: rand(2600, 3400), q: 3 });
        }
      }, 1500);
      var iv2 = setInterval(function () {
        if (Math.random() < 0.3) {
          // Distant vault machinery clunk, felt more than heard.
          tone({ f: rand(82, 98), f2: 48, type: "sine", dur: 0.22, vol: 0.028, a: 0.006 });
          noise({ dur: 0.1, vol: 0.01, type: "lowpass", f: 420, t: 0.01 });
        }
      }, 5200);
      return bedStop([{ gain: out }, h1, h2, h3, air, { src: lfo }], [iv, iv2]);
    },
    vault_ambience_v1: function () {
      var out = bedGain(0.8);
      var h1 = loopTone(out, { f: 60, vol: 0.016 });
      var h2 = loopTone(out, { f: 120, vol: 0.009 });
      var iv = setInterval(function () {
        if (Math.random() < 0.5) tone({ f: rand(1800, 2600), type: "sine", dur: 0.05, vol: 0.02 });
      }, 1700);
      return bedStop([{ gain: out }, h1, h2], [iv]);
    },

    /* Capture the Gem: cave air + drips with echo (golden rebuild; v1 kept as _v1) */
    cave_ambience: function () {
      var out = bedGain(0.8);
      function drip() {
        var f = rand(1200, 1520), p = rand(-0.45, 0.45);
        voice({ f: f, f2: f * 0.52, type: "sine", dur: 0.14, vol: 0.055, a: 0.003, pan: p, verb: 0.4 });
        voice({ f: f * 0.99, f2: f * 0.5, type: "sine", dur: 0.16, vol: 0.02, t: 0.17, a: 0.004, pan: -p * 0.7, verb: 0.45 });
        voice({ f: f * 1.01, f2: f * 0.53, type: "sine", dur: 0.18, vol: 0.008, t: 0.36, a: 0.005, pan: p * 0.4, verb: 0.45 });
      }
      drip();
      var iv = setInterval(drip, 2600);
      var timers = [iv];
      batTimer(out, timers, 6000, 13000, 0.5, 0.35, 3400);
      return bedStop([{ gain: out }], timers);
    },
    cave_ambience_v1: function () {
      var out = bedGain(0.8);
      var n = loopNoise(out, { f: 300, vol: 0.028, rate: 0.4 });
      var iv = setInterval(function () {
        tone({ f: rand(1200, 1500), f2: 620, type: "sine", dur: 0.14, vol: 0.07 });
        tone({ f: 900, f2: 500, type: "sine", dur: 0.2, vol: 0.03, t: 0.18 });
      }, 2600);
      return bedStop([{ gain: out }, n], [iv]);
    },

    /* Crumbling Floor: lava — deep rumble, fat bubbles, crust ticks (golden rebuild; v1 kept as _v1) */
    lava_bed: function () {
      var out = bedGain(0.85);
      var iv = setInterval(function () {
        var f0 = rand(120, 330);
        voice({ f: f0, f2: f0 * 0.33, type: "sine", dur: rand(0.13, 0.32), vol: rand(0.042, 0.072), a: 0.012, jitter: 0.04, pan: rand(-0.35, 0.35), verb: 0.1 });
        if (Math.random() < 0.45) nz({ dur: 0.09, vol: 0.024, type: "bandpass", f: rand(480, 900), q: 1.2, jitter: 0.04 });
        if (Math.random() < 0.13) {
          voice({ f: 92, f2: 36, type: "sine", dur: 0.45, vol: 0.082, a: 0.02, jitter: 0.02, verb: 0.12 });
          nz({ dur: 0.3, vol: 0.019, type: "lowpass", f: 370, t: 0.05, a: 0.03 });
        }
        if (Math.random() < 0.2) {
          nz({ dur: 0.025, vol: 0.012, type: "bandpass", f: rand(1500, 2400), q: 2.5, pan: rand(-0.5, 0.5), verb: 0.15 });
        }
        if (Math.random() < 0.1) {
          [0.12, 0.24, 0.38].forEach(function (dt, i) {
            voice({ f: rand(200, 300), f2: 80, type: "sine", dur: 0.1, vol: 0.026 - i * 0.006, t: dt, a: 0.008, jitter: 0.04 });
          });
        }
      }, 420);
      var pulseSeq = [38.89, 38.89, 29.14, 49.00];
      var pulseStep = 0;
      function pulse() {
        var f = pulseSeq[pulseStep % 4]; pulseStep++;
        voice({ f: f, type: "sine", dur: 1.5, vol: 0.05, a: 0.5, verb: 0.05 });
        voice({ f: f * 2, type: "triangle", dur: 1.1, vol: 0.011, a: 0.4 });
      }
      pulse();
      var ivP = setInterval(pulse, 2400);
      return bedStop([{ gain: out }], [iv, ivP]);
    },
    lava_bed_v1: function () {
      var out = bedGain(0.85);
      var n = loopNoise(out, { f: 110, vol: 0.15, rate: 0.45 });
      var iv = setInterval(function () {
        var f0 = rand(140, 320);
        tone({ f: f0, f2: f0 * 0.35, type: "sine", dur: rand(0.12, 0.3), vol: 0.07 });
        if (Math.random() < 0.4) noise({ dur: 0.1, vol: 0.03, type: "bandpass", f: rand(500, 900) });
      }, 420);
      return bedStop([{ gain: out }, n], [iv]);
    },

    /* Firefly Night: a cricket chorus (two voices, different trees),
       soft wind, a rare owl, firefly shimmer (golden rebuild) */
    night_bed: function () {
      var out = bedGain(0.8);
      function chirper(base, pulses, vol, restChance) {
        return function () {
          if (Math.random() < restChance) return;
          var f = base * rand(0.97, 1.03);
          for (var i = 0; i < pulses; i++) {
            tone({ f: f, type: "sine", dur: 0.045, vol: vol * rand(0.85, 1.1), t: i * 0.075 });
          }
        };
      }
      var chirpA = chirper(4300, 3, 0.014, 0.3), chirpB = chirper(5150, 2, 0.0075, 0.35);
      chirpA();
      var ivA = setInterval(chirpA, 1250);
      var ivB = setInterval(chirpB, 1850);
      var ivOwl = setInterval(function () {
        if (Math.random() < 0.22) {
          tone({ f: 342, f2: 302, type: "sine", dur: 0.17, vol: 0.009, a: 0.03 });
          tone({ f: 336, f2: 298, type: "sine", dur: 0.2, vol: 0.008, t: 0.34, a: 0.03 });
        }
      }, 10000);
      var ivGlow = setInterval(function () {
        if (Math.random() < 0.35) {
          tone({ f: rand(2500, 2750), f2: rand(3200, 3500), type: "sine", dur: 0.3, vol: 0.006, a: 0.09 });
        }
      }, 4700);
      var SPB = 60 / 63, BAR = SPB * 4;
      var BARS = [
        { mel: [587.33, null, 698.46, null], root: 73.42, fifth: 110.00, pad: [146.83, 174.61, 220.00] },
        { mel: [880.00, null, 698.46, null], root: 58.27, fifth: 87.31, pad: [116.54, 146.83, 174.61] },
        { mel: [440.00, null, 523.25, null], root: 87.31, fifth: 130.81, pad: [174.61, 220.00, 261.63] },
        { mel: [659.25, null, null, null], root: 65.41, fifth: 98.00, pad: [130.81, 164.81, 196.00] },
        { mel: [587.33, null, 698.46, null], root: 73.42, fifth: 110.00, pad: [146.83, 174.61, 220.00] },
        { mel: [880.00, null, 783.99, null], root: 58.27, fifth: 87.31, pad: [116.54, 146.83, 174.61] },
        { mel: [698.46, null, 659.25, null], root: 65.41, fifth: 98.00, pad: [130.81, 164.81, 196.00] },
        { mel: [587.33, null, null, null], root: 73.42, fifth: 110.00, pad: [146.83, 174.61, 220.00] }
      ];
      var beat = 0;
      function tickFn() {
        var barIdx = Math.floor(beat / 4) % 8;
        var bib = beat % 4;
        var bar = BARS[barIdx];
        var t = 0.02;
        if (bib === 0) {
          padBar(out, bar.pad, BAR, 0.009);
          kickTo(out, t, 0.15, 75, 42);
          bassNote(out, bar.root, t, 0.04, 0.5);
        }
        if (bib === 2) bassNote(out, bar.fifth, t, 0.03, 0.45);
        var mf = bar.mel[bib];
        if (mf) pluckTo(out, mf, t, 0.045, barIdx === 7 && bib === 0 ? SPB * 2 * 0.95 : 0.55);
        beat = (beat + 1) % 32;
      }
      tickFn();
      var ivBeat = setInterval(tickFn, SPB * 1000);
      var timers = [ivA, ivB, ivOwl, ivGlow, ivBeat];
      batTimer(out, timers, 9000, 17000, 0.32, 0.08, 5200);
      return bedStop([{ gain: out }], timers);
    },
    night_bed_v1: function () {
      var out = bedGain(0.85);
      var wind = loopNoise(out, { type: "bandpass", f: 380, q: 0.6, vol: 0.03, rate: 0.6 });
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.05; lg.gain.value = 130;
      lfo.connect(lg); lg.connect(wind.filter.frequency); lfo.start(now());
      function chirp() {
        var base = rand(4100, 4500);
        for (var i = 0; i < 3; i++) {
          tone({ f: base, type: "sine", dur: 0.045, vol: 0.028, t: i * 0.075 });
        }
      }
      chirp();
      var iv = setInterval(chirp, 1150);
      return bedStop([{ gain: out }, wind, { src: lfo }], [iv]);
    },

    /* Snowroll: the ball rolling — layered snow crunch (golden rebuild; v1 kept as _v1) */
    snowroll_roll: function () {
      var out = bedGain(0.85);
      // The ball rolling, heard close: a granular crunch band
      // chopped by the rotation, a finer icy layer above it,
      // loose grains ticking off, and the odd squeak of snow
      // packing tighter.
      var n = loopNoise(out, { type: "bandpass", f: 850, q: 0.9, vol: 0.095, rate: 0.9 });
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 2.6; lg.gain.value = 0.033;
      lfo.connect(lg); lg.connect(n.gain.gain); lfo.start(now());
      var fine = loopNoise(out, { type: "bandpass", f: 1650, q: 1.1, vol: 0.026, rate: 1.1 });
      var lfo2 = ctx.createOscillator(), lg2 = ctx.createGain();
      lfo2.frequency.value = 4.1; lg2.gain.value = 0.011;
      lfo2.connect(lg2); lg2.connect(fine.gain.gain); lfo2.start(now());
      var iv = setInterval(function () {
        if (Math.random() < 0.65) {
          nz({ dur: 0.05, vol: rand(0.02, 0.038), type: "bandpass", f: rand(900, 1700), q: 1.3, pan: rand(-0.3, 0.3) });
        }
        if (Math.random() < 0.09) {
          voice({ f: rand(1350, 1750), f2: 950, type: "sine", dur: 0.1, vol: 0.011, a: 0.01, jitter: 0.03 });
        }
      }, 210);
      return bedStop([{ gain: out }, n, fine, { src: lfo }, { src: lfo2 }], [iv]);
    },
    snowroll_roll_v1: function () {
      var out = bedGain(0.85);
      var n = loopNoise(out, { type: "bandpass", f: 850, q: 0.9, vol: 0.10, rate: 0.9 });
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 2.6; lg.gain.value = 0.035;
      lfo.connect(lg); lg.connect(n.gain.gain); lfo.start(now());
      var iv = setInterval(function () {
        noise({ dur: 0.05, vol: 0.035, type: "bandpass", f: rand(900, 1600) });
      }, 240);
      return bedStop([{ gain: out }, n, { src: lfo }], [iv]);
    },

    /* Kraken Crash: open sea around a wooden ship — swell rolling
       under the hull, water lapping the planks, gulls crying
       overhead, the timbers creaking as she rides, and now and
       then something very large breathing far off (golden) */
    kraken_ocean: function () {
      var out = bedGain(0.9);
      // The swell: broad lowpassed sea noise, swelling on a slow
      // ~11s breath, its filter opening as each wave passes.
      var swell = loopNoise(out, { f: 300, vol: 0.085, rate: 0.42 });
      var lfoS = ctx.createOscillator(), lgS = ctx.createGain();
      lfoS.frequency.value = 0.09; lgS.gain.value = 0.035;
      lfoS.connect(lgS); lgS.connect(swell.gain.gain); lfoS.start(now());
      var lfoF = ctx.createOscillator(), lgF = ctx.createGain();
      lfoF.frequency.value = 0.09; lgF.gain.value = 130;
      lfoF.connect(lgF); lgF.connect(swell.filter.frequency); lfoF.start(now());
      // Lap and slap against the hull — a brighter, quicker layer.
      var lap = loopNoise(out, { type: "bandpass", f: 620, q: 0.8, vol: 0.026, rate: 0.85 });
      var lfoL = ctx.createOscillator(), lgL = ctx.createGain();
      lfoL.frequency.value = 0.55; lgL.gain.value = 0.011;
      lfoL.connect(lgL); lgL.connect(lap.gain.gain); lfoL.start(now());
      // Wind over the water, thin and slow-moving.
      var wind = loopNoise(out, { type: "bandpass", f: 420, q: 0.5, vol: 0.014, rate: 0.6 });
      function gull() {
        if (Math.random() < 0.3) return;
        var base = rand(1250, 1550), pan = rand(-0.6, 0.6), n = 2 + Math.floor(Math.random() * 2);
        for (var i = 0; i < n; i++) {
          voice({ f: base * rand(0.97, 1.03), f2: base * 0.62, type: "sine", dur: 0.28, vol: 0.016, t: i * 0.34, a: 0.05, fm: { rate: 26, depth: 60 }, pan: pan, verb: 0.2 });
        }
      }
      var ivGull = setInterval(gull, 3800);
      function creak() {
        if (Math.random() < 0.25) return;
        // A timber working in the swell: slow groan, woody FM wobble.
        voice({ f: rand(88, 130), f2: rand(60, 84), type: "sawtooth", dur: rand(0.5, 0.9), vol: 0.016, a: 0.09, fm: { rate: rand(6, 10), depth: 18 }, pan: rand(-0.4, 0.4), verb: 0.1 });
        nz({ dur: 0.2, vol: 0.006, type: "bandpass", f: rand(500, 900), q: 2, a: 0.05 });
      }
      var ivCreak = setInterval(creak, 2900);
      function distant() {
        if (Math.random() < 0.55) return;
        // Something enormous, far off: a breath of sub-bass and
        // moving water, felt at the edge of hearing.
        voice({ f: 44, f2: 30, type: "sine", dur: 2.4, vol: 0.028, a: 0.5, verb: 0.2 });
        nz({ dur: 2.2, vol: 0.014, type: "lowpass", f: 260, a: 0.5, verb: 0.2 });
      }
      var ivFar = setInterval(distant, 13000);
      return bedStop([{ gain: out }, swell, lap, wind, { src: lfoS }, { src: lfoF }, { src: lfoL }], [ivGull, ivCreak, ivFar]);
    },

    /* Halloween Podium: the spooky theme — a composed tune,
       not a texture. D minor, 3/4, ~100 BPM, an 8-bar seamless
       loop, one chord per bar: Dm, Dm, Gm, A7, Dm, Bb, Gm, A7.
       A music-box melody (one note per beat, fast-decay
       sine/triangle with a quiet octave-up shimmer) over a
       quiet plucked bass (root on beat 1, fifth on beat 3) and
       one soft pad chord per bar underneath. No wind, no noise
       wash. Master kept modest (0.55) on purpose: it sits under
       the ceremony and never argues with the fanfares.
       (Promoted from the tester-page candidate Ty approved
       by ear 2026-10-30.) */
    spooky_theme: function () {
      var out = bedGain(0.55);
      var SPB = 60 / 100;                 // seconds per beat (~100 BPM)
      var BAR = SPB * 3;                  // 3/4: three beats per bar
      // Per bar: melody [beat1, beat2, beat3] (Hz), bass root +
      // fifth (D2/D3 register), pad triad under the melody.
      // Bar 8's melody is [D5, null, A4]: D5 is held across
      // beats 1–2 (no new attack on beat 2), A4 is the pickup.
      var BARS = [
        { mel: [440.00, 587.33, 698.46], root: 73.42, fifth: 110.00, pad: [146.83, 174.61, 220.00] },  // Dm: A4 D5 F5
        { mel: [659.25, 698.46, 587.33], root: 73.42, fifth: 110.00, pad: [146.83, 174.61, 220.00] },  // Dm: E5 F5 D5
        { mel: [587.33, 466.16, 392.00], root: 98.00, fifth: 146.83, pad: [196.00, 233.08, 293.66] },  // Gm: D5 Bb4 G4
        { mel: [440.00, 554.37, 659.25], root: 110.00, fifth: 164.81, pad: [220.00, 277.18, 329.63] }, // A7: A4 C#5 E5
        { mel: [698.46, 659.25, 587.33], root: 73.42, fifth: 110.00, pad: [146.83, 174.61, 220.00] },  // Dm: F5 E5 D5
        { mel: [587.33, 698.46, 466.16], root: 116.54, fifth: 174.61, pad: [233.08, 293.66, 349.23] }, // Bb: D5 F5 Bb4
        { mel: [466.16, 440.00, 554.37], root: 98.00, fifth: 146.83, pad: [196.00, 233.08, 293.66] },  // Gm: Bb4 A4 C#5
        { mel: [587.33, null, 440.00], root: 110.00, fifth: 164.81, pad: [220.00, 277.18, 329.63] }    // A7: D5 held, A4 pickup
      ];
      var beat = 0;                       // 0..23 across the loop
      function tick() {
        var barIdx = Math.floor(beat / 3) % 8;
        var beatInBar = beat % 3;
        var bar = BARS[barIdx];
        var t = 0.02;
        if (beatInBar === 0) {
          // Harmony: one soft pad chord for the whole bar,
          // clearly underneath the melody.
          bar.pad.forEach(function (f) {
            padTone(out, f, now() + 0.03, BAR, 0.011);
            padTone(out, f * 2, now() + 0.03, BAR, 0.0025, "sine");
          });
          // Bass: the chord root, a short quiet pluck.
          voice({ f: bar.root, type: "triangle", dur: 0.5, vol: 0.055, t: t, a: 0.005, verb: 0.08 });
          voice({ f: bar.root * 2, type: "sine", dur: 0.3, vol: 0.012, t: t, a: 0.005 });
        }
        if (beatInBar === 2) {
          // Bass: the fifth answers on beat 3.
          voice({ f: bar.fifth, type: "triangle", dur: 0.45, vol: 0.042, t: t, a: 0.005, verb: 0.08 });
        }
        // Melody: the music box. Beat 2 of bar 8 is the held
        // D5 ringing through — no new note is struck.
        var mf = bar.mel[beatInBar];
        if (mf) {
          var held = (barIdx === 7 && beatInBar === 0);
          var dur = held ? SPB * 2 * 0.95 : 0.55;
          voice({ f: mf, type: "triangle", dur: dur, vol: 0.065, t: t, a: 0.003, verb: 0.22 });
          voice({ f: mf, type: "sine", dur: dur * 0.9, vol: 0.035, t: t, a: 0.003, verb: 0.22 });
          // A quiet octave-up shimmer decaying off each note.
          voice({ f: mf * 2, type: "sine", dur: Math.min(dur, 0.32), vol: 0.014, t: t, a: 0.003, verb: 0.28 });
        }
        beat = (beat + 1) % 24;
      }
      tick();
      var iv = setInterval(tick, SPB * 1000);
      return bedStop([{ gain: out }], [iv]);
    },

    /* Sun Spot: a moonlit winter night over the ice — slow wind
       breathing over snow, the beam's faint crystalline hum,
       distant lake-ice cracks settling in the cold, a rare owl,
       and now and then a penguin's soft squawk out of the dark.
       No crickets (that's Firefly's summer night) (golden) */
    sunspot_night: function () {
      var out = bedGain(0.9);
      // Wind over snow: a band of air wandering in pitch and
      // swelling on a slow, irregular breath.
      var wind = loopNoise(out, { type: "bandpass", f: 340, q: 0.55, vol: 0.03, rate: 0.55 });
      var lfoW = ctx.createOscillator(), lgW = ctx.createGain();
      lfoW.frequency.value = 0.07; lgW.gain.value = 105;
      lfoW.connect(lgW); lgW.connect(wind.filter.frequency); lfoW.start(now());
      var lfoG = ctx.createOscillator(), lgG = ctx.createGain();
      lfoG.frequency.value = 0.045; lgG.gain.value = 0.009;
      lfoG.connect(lgG); lgG.connect(wind.gain.gain); lfoG.start(now());
      // The hush under the wind: low, soft, barely there.
      var sub = loopNoise(out, { f: 150, vol: 0.016, rate: 0.4 });
      // The beam's hum: two quiet sines an octave apart with a
      // slow tremolo on the fundamental — moonlight, audible.
      var hum = loopTone(out, { f: 196, vol: 0.0075 });
      var hum2 = loopTone(out, { f: 392.5, vol: 0.0035 });
      var lfoH = ctx.createOscillator(), lgH = ctx.createGain();
      lfoH.frequency.value = 0.6; lgH.gain.value = 0.0035;
      lfoH.connect(lgH); lgH.connect(hum.gain.gain); lfoH.start(now());
      function iceCrack() {
        if (Math.random() < 0.25) return;
        // A distant sheet of ice settling: a tick, then a low sigh.
        var pan = rand(-0.7, 0.7);
        nz({ dur: 0.03, vol: rand(0.012, 0.028), type: "bandpass", f: rand(1500, 2800), q: 3, pan: pan });
        nz({ dur: 0.1, vol: 0.01, type: "bandpass", f: rand(500, 800), f2: 220, q: 1.4, t: 0.03, pan: pan });
      }
      var ivCrack = setInterval(iceCrack, 4600);
      function owl() {
        if (Math.random() < 0.55) return;
        var f = rand(340, 390), pan2 = rand(-0.5, 0.5);
        voice({ f: f, type: "sine", dur: 0.22, vol: 0.02, a: 0.05, pan: pan2, verb: 0.3 });
        voice({ f: f * 0.94, type: "sine", dur: 0.34, vol: 0.02, t: 0.38, a: 0.05, pan: pan2, verb: 0.3 });
      }
      var ivOwl = setInterval(owl, 11500);
      function squawk() {
        if (Math.random() < 0.6) return;
        // A penguin, far off and unbothered by the cold.
        var f0 = rand(620, 760);
        voice({ f: f0, f2: f0 * 0.72, type: "sawtooth", dur: 0.16, vol: 0.008, a: 0.02, fm: { rate: 30, depth: 90 }, pan: rand(-0.65, 0.65), verb: 0.2 });
      }
      var ivSq = setInterval(squawk, 9200);
      return bedStop([{ gain: out }, wind, sub, hum, hum2, { src: lfoW }, { src: lfoG }, { src: lfoH }], [ivCrack, ivOwl, ivSq]);
    },

    /* ---------- Trivia beds (composed 2026-11-01) ----------
       Four beds for the trivia segment, composed as candidates
       in the same recipe style and heard on the test board;
       Ty picked the pizzicato to run under the questions in
       the trivia test, and all four registered unchanged.
       Every one is a seamless scheduler loop with a real beat —
       composed bass lines, chord stabs and pads, and drum
       voices synthesized from oscillators. No noise anywhere. */

    /* GAME-SHOW GROOVE — 116 BPM, C major, 4/4.
       C7 – F7 – C7 – G7 under a syncopated funk bass, bright
       chord stabs on the offbeats, a brassy little lead motif,
       kick on 1 and the and-of-3, pops on 2 and 4, hats all
       the way through. Loop: 32 eighth-steps ≈ 8.28 s. */
    trivia_bed_show: function () {
      var out = bedGain(0.85);
      var SPB = 60 / 116, STEP = SPB / 2;
      var BARS = [
        { bass: [65.41, 0, 130.81, 0, 98.00, 0, 116.54, 130.81], chord: [261.63, 329.63, 392.00], mel: [659.25, 0, 587.33, 523.25, 0, 587.33, 0, 0] },
        { bass: [87.31, 0, 174.61, 0, 130.81, 0, 155.56, 174.61], chord: [349.23, 440.00, 523.25], mel: [698.46, 0, 659.25, 587.33, 0, 523.25, 587.33, 0] },
        { bass: [65.41, 0, 130.81, 0, 98.00, 0, 116.54, 146.83], chord: [261.63, 329.63, 392.00], mel: [0, 0, 0, 0, 0, 0, 783.99, 698.46] },
        { bass: [98.00, 0, 196.00, 0, 146.83, 0, 174.61, 123.47], chord: [246.94, 293.66, 349.23], mel: [659.25, 0, 587.33, 523.25, 587.33, 0, 659.25, 0] }
      ];
      var step = 0;
      function tick() {
        var bar = BARS[Math.floor(step / 8) % 4], s = step % 8, t = 0.02;
        var bf = bar.bass[s];
        if (bf) {
          voice({ f: bf, type: "triangle", dur: 0.24, vol: 0.095, t: t, a: 0.004 });
          voice({ f: bf, type: "sine", dur: 0.2, vol: 0.04, t: t, a: 0.004 });
        }
        if (s === 0 || s === 3 || s === 4) kick(t, 0.13);
        if (s === 2 || s === 6) pop(t, 0.095);
        hat(t, s % 2 ? 0.014 : 0.022, s === 7);
        if (s === 1 || s === 4 || s === 6) {
          bar.chord.forEach(function (f) {
            voice({ f: f, type: "triangle", dur: 0.13, vol: 0.026, t: t, a: 0.003 });
            voice({ f: f * 2, type: "sine", dur: 0.08, vol: 0.009, t: t, a: 0.003 });
          });
        }
        var mf = bar.mel[s];
        if (mf) {
          voice({ f: mf, type: "triangle", dur: 0.24, vol: 0.05, t: t, a: 0.003, verb: 0.1 });
          voice({ f: mf, type: "sawtooth", dur: 0.17, vol: 0.014, t: t, a: 0.003, dist: 0.12, verb: 0.08 });
          voice({ f: mf * 2, type: "sine", dur: 0.1, vol: 0.011, t: t, a: 0.003 });
        }
        step = (step + 1) % 32;
      }
      tick();
      var iv = setInterval(tick, STEP * 1000);
      return bedStop([{ gain: out }], [iv]);
    },

    /* LOUNGE QUIZ — 84 BPM, F major, 4/4 with swung eighths.
       Fmaj7 – Em7 – Dm7 – Cmaj7: warm tremolo pads, a walking
       bass with chromatic approaches, a soft two-and-four
       groove, and a mellow vibrato lead that takes its time.
       Loop: 16 beats ≈ 11.43 s. */
    trivia_bed_lounge: function () {
      var out = bedGain(0.8);
      var SPB = 60 / 84, BAR = SPB * 4;
      var BARS = [
        { root: 87.31, fifth: 130.81, appr: 164.81, pad: [174.61, 220.00, 261.63, 329.63], mel: [[0, 440.00, 1.6], [2.62, 523.25, 0.9]] },
        { root: 82.41, fifth: 123.47, appr: 146.83, pad: [164.81, 196.00, 246.94, 293.66], mel: [[1, 392.00, 1.2], [3, 493.88, 0.8]] },
        { root: 73.42, fifth: 110.00, appr: 130.81, pad: [146.83, 174.61, 220.00, 261.63], mel: [[0, 349.23, 1.8], [2.62, 440.00, 0.9]] },
        { root: 65.41, fifth: 98.00, appr: 123.47, pad: [130.81, 164.81, 196.00, 246.94], mel: [[0, 329.63, 1.4], [2, 392.00, 1.2], [3.62, 440.00, 0.6]] }
      ];
      var beat = 0;
      function tick() {
        var barIdx = Math.floor(beat / 4) % 4, bib = beat % 4, bar = BARS[barIdx], t = 0.02;
        if (bib === 0) {
          bar.pad.forEach(function (f) {
            padTone(out, f, now() + 0.03, BAR, 0.0095);
            padTone(out, f * 2, now() + 0.03, BAR, 0.0022, "sine");
          });
          bar.mel.forEach(function (ev) {
            var mt = t + ev[0] * SPB, dur = ev[2] * SPB * 0.95;
            voice({ f: ev[1], type: "sine", dur: dur, vol: 0.05, t: mt, a: 0.01, fm: { rate: 5, depth: 3.5 }, verb: 0.16 });
            voice({ f: ev[1], type: "triangle", dur: dur, vol: 0.028, t: mt, a: 0.01, fm: { rate: 5, depth: 3.5 }, verb: 0.12 });
          });
          voice({ f: bar.root, type: "triangle", dur: 0.6, vol: 0.08, t: t, a: 0.005, verb: 0.06 });
          voice({ f: bar.root, type: "sine", dur: 0.5, vol: 0.038, t: t, a: 0.005 });
        }
        if (bib === 2) {
          voice({ f: bar.fifth, type: "triangle", dur: 0.5, vol: 0.07, t: t, a: 0.005, verb: 0.06 });
        }
        if (bib === 3) {
          voice({ f: bar.appr, type: "triangle", dur: 0.38, vol: 0.062, t: t, a: 0.005 });
        }
        if (bib === 0 || bib === 2) kick(t, 0.075);
        hat(t, 0.009, false);
        hat(t + SPB * 0.62, 0.013, false);
        if (bib === 0 || bib === 2) {
          voice({ f: 6590, type: "sine", dur: 0.07, vol: 0.005, t: t, a: 0.002 });
        }
        beat = (beat + 1) % 16;
      }
      tick();
      var iv = setInterval(tick, SPB * 1000);
      return bedStop([{ gain: out }], [iv]);
    },

    /* ARCADE PULSE — 132 BPM, A minor, 4/4.
       Am – F – C – G under a driving sixteenth arpeggio,
       a pulsing octave bass, four-on-the-floor kick, and a
       square-wave lead with composed echo repeats.
       Loop: 64 sixteenth-steps ≈ 7.27 s. */
    trivia_bed_arcade: function () {
      var out = bedGain(0.85);
      var SPB = 60 / 132, S16 = SPB / 4;
      var BARS = [
        { root: 110.00, tones: [220.00, 261.63, 329.63, 440.00], mel: [[0, 440.00], [4, 523.25], [8, 659.25], [12, 880.00]] },
        { root: 87.31, tones: [174.61, 220.00, 261.63, 349.23], mel: [[0, 698.46], [6, 659.25], [10, 587.33]] },
        { root: 130.81, tones: [261.63, 329.63, 392.00, 523.25], mel: [[0, 659.25], [4, 783.99], [8, 659.25], [12, 523.25]] },
        { root: 98.00, tones: [196.00, 246.94, 293.66, 392.00], mel: [[0, 783.99], [6, 698.46], [10, 587.33], [14, 493.88]] }
      ];
      var BMULT = [1, 1, 2, 1, 1, 2, 1, 1.5];
      var step = 0;
      function tick() {
        var bar = BARS[Math.floor(step / 16) % 4], s = step % 16, t = 0.02;
        var af = bar.tones[s % 4];
        voice({ f: af, type: "square", dur: 0.095, vol: 0.024, t: t, a: 0.002, dist: 0.08 });
        voice({ f: af, type: "sine", dur: 0.07, vol: 0.01, t: t, a: 0.002 });
        if (s % 2 === 0) {
          var bf = bar.root * BMULT[s / 2];
          voice({ f: bf, type: "triangle", dur: 0.16, vol: 0.088, t: t, a: 0.003 });
          voice({ f: bf, type: "sine", dur: 0.13, vol: 0.04, t: t, a: 0.003 });
        }
        if (s % 4 === 0) kick(t, 0.125);
        if (s === 4 || s === 12) pop(t, 0.08);
        if (s % 4 === 2) hat(t, 0.013, false);
        else if (s % 2 === 1) hat(t, 0.005, false);
        for (var i = 0; i < bar.mel.length; i++) {
          if (bar.mel[i][0] === s) {
            var mf = bar.mel[i][1];
            voice({ f: mf, type: "square", dur: 0.16, vol: 0.038, t: t, a: 0.003, verb: 0.08 });
            voice({ f: mf, type: "square", dur: 0.13, vol: 0.018, t: t + 3 * S16, a: 0.003, verb: 0.1 });
            voice({ f: mf, type: "square", dur: 0.1, vol: 0.009, t: t + 6 * S16, a: 0.003, verb: 0.12 });
          }
        }
        step = (step + 1) % 64;
      }
      tick();
      var iv = setInterval(tick, S16 * 1000);
      return bedStop([{ gain: out }], [iv]);
    },

    /* PIZZICATO — 100 BPM, G major, 3/4.
       G – Em – C – D under plucked-string chord ticks (the
       oom-pah-pah turned into pizzicato), a soft plucked
       bass, and a mallet melody that keeps asking little
       questions — the last bar rises and doesn't resolve.
       Loop: 12 beats = 7.2 s. (Ty's pick: installed in the
       trivia test.) */
    trivia_bed_pizz: function () {
      var out = bedGain(0.85);
      var SPB = 60 / 100;
      var BARS = [
        { bass: 98.00, chord: [196.00, 246.94, 293.66], mel: [[0, 587.33], [1, 493.88], [2, 392.00]] },
        { bass: 82.41, chord: [164.81, 196.00, 246.94], mel: [[0, 659.25], [1, 587.33], [2, 493.88]] },
        { bass: 65.41, chord: [130.81, 164.81, 196.00], mel: [[0, 523.25], [1, 440.00], [2, 392.00]] },
        { bass: 73.42, chord: [146.83, 185.00, 220.00], mel: [[0, 440.00], [1, 493.88], [2, 587.33]] }
      ];
      var beat = 0;
      function tick() {
        var barIdx = Math.floor(beat / 3) % 4, bib = beat % 3, bar = BARS[barIdx], t = 0.02;
        var t0 = now() + t;
        if (bib === 0) {
          voice({ f: bar.bass, type: "triangle", dur: 0.32, vol: 0.09, t: t, a: 0.004 });
          voice({ f: bar.bass, type: "sine", dur: 0.26, vol: 0.045, t: t, a: 0.004 });
          pluck(out, bar.chord[0], t0, 0.16, 0.045);
          bar.mel.forEach(function (ev) {
            var mt = t + ev[0] * SPB;
            voice({ f: ev[1], type: "sine", dur: 0.3, vol: 0.052, t: mt, a: 0.003, verb: 0.14 });
            voice({ f: ev[1] * 2, type: "sine", dur: 0.16, vol: 0.015, t: mt, a: 0.003, verb: 0.12 });
            voice({ f: ev[1], type: "triangle", dur: 0.2, vol: 0.018, t: mt, a: 0.003 });
          });
        }
        if (bib === 1) pluck(out, bar.chord[1], t0, 0.15, 0.042);
        if (bib === 2) {
          pluck(out, bar.chord[2], t0, 0.15, 0.042);
          pluck(out, bar.chord[1] * 2, t0, 0.11, 0.011, "sine");
          if (barIdx === 1 || barIdx === 3) {
            pluck(out, bar.chord[2] * 2, t0 + SPB * 0.5, 0.1, 0.013, "sine");
          }
        }
        beat = (beat + 1) % 12;
      }
      tick();
      var iv = setInterval(tick, SPB * 1000);
      return bedStop([{ gain: out }], [iv]);
    }
,

    /* ---------- Podium themes (sound pass, 2026-11-02) ----------
       spring_theme existed as a composed candidate and was
       simply never installed; harvest_theme + golden_theme are
       the judged 2026-11-01 redo winners, promoted unchanged.
       christmas_theme stays OUT until Ty judges it. */
    spring_theme: function () {
      var out = bedGain(0.55);
      var SPB = 60 / 112;               // seconds per beat (~112 BPM)
      var BAR = SPB * 4;                // 4/4: four beats per bar
      // Per bar: melody [beat1..beat4] (Hz, null = rest /
      // held), bass root + fifth, pad triad.
      var BARS = [
        { mel: [493.88, 587.33, 783.99, 587.33], root: 98.00, fifth: 146.83, pad: [196.00, 246.94, 293.66] },   // G:  B4 D5 G5 D5
        { mel: [659.25, 587.33, 493.88, 587.33], root: 98.00, fifth: 146.83, pad: [196.00, 246.94, 293.66] },   // G:  E5 D5 B4 D5
        { mel: [659.25, 783.99, 659.25, 523.25], root: 130.81, fifth: 196.00, pad: [261.63, 329.63, 392.00] },  // C:  E5 G5 E5 C5
        { mel: [587.33, 739.99, 880.00, 739.99], root: 146.83, fifth: 220.00, pad: [293.66, 369.99, 440.00] },  // D7: D5 F#5 A5 F#5
        { mel: [783.99, 659.25, 587.33, 493.88], root: 98.00, fifth: 146.83, pad: [196.00, 246.94, 293.66] },   // G:  G5 E5 D5 B4
        { mel: [659.25, 783.99, 987.77, 783.99], root: 82.41, fifth: 123.47, pad: [164.81, 196.00, 246.94] },   // Em: E5 G5 B5 G5
        { mel: [659.25, 587.33, 523.25, 587.33], root: 130.81, fifth: 196.00, pad: [261.63, 329.63, 392.00] },  // C:  E5 D5 C5 D5
        { mel: [587.33, null, 440.00, 493.88], root: 146.83, fifth: 220.00, pad: [293.66, 369.99, 440.00] }     // D7: D5 held, A4 B4 pickup
      ];
      var beat = 0;                     // 0..31 across the loop
      function tick() {
        var barIdx = Math.floor(beat / 4) % 8;
        var beatInBar = beat % 4;
        var bar = BARS[barIdx];
        var t = 0.02;
        if (beatInBar === 0) {
          bar.pad.forEach(function (f) {
            padTone(out, f, now() + 0.03, BAR, 0.011);
            padTone(out, f * 2, now() + 0.03, BAR, 0.0025, "sine");
          });
          voice({ f: bar.root, type: "triangle", dur: 0.5, vol: 0.055, t: t, a: 0.005, verb: 0.08 });
          voice({ f: bar.root * 2, type: "sine", dur: 0.3, vol: 0.012, t: t, a: 0.005 });
        }
        if (beatInBar === 2) {
          voice({ f: bar.fifth, type: "triangle", dur: 0.45, vol: 0.042, t: t, a: 0.005, verb: 0.08 });
        }
        var mf = bar.mel[beatInBar];
        if (mf) {
          var held = (barIdx === 7 && beatInBar === 0);
          var dur = held ? SPB * 2 * 0.95 : 0.52;
          voice({ f: mf, type: "triangle", dur: dur, vol: 0.065, t: t, a: 0.003, verb: 0.22 });
          voice({ f: mf, type: "sine", dur: dur * 0.9, vol: 0.035, t: t, a: 0.003, verb: 0.22 });
          voice({ f: mf * 2, type: "sine", dur: Math.min(dur, 0.32), vol: 0.014, t: t, a: 0.003, verb: 0.28 });
        }
        beat = (beat + 1) % 32;
      }
      tick();
      var iv = setInterval(tick, SPB * 1000);
      return bedStop([{ gain: out }], [iv]);
    },
    harvest_theme: function () {
      var out = bedGain(0.55);
      var SPB = 60 / 96, BAR = SPB * 4;
      var BARS = [
        { mel: [587.33, 440.00, 493.88, 440.00], root: 73.42, fifth: 110.00, pad: [146.83, 185.00, 220.00] },
        { mel: [493.88, 587.33, 659.25, 587.33], root: 98.00, fifth: 146.83, pad: [196.00, 246.94, 293.66] },
        { mel: [739.99, 880.00, 739.99, 587.33], root: 73.42, fifth: 110.00, pad: [146.83, 185.00, 220.00] },
        { mel: [659.25, 587.33, 523.25, 587.33], root: 110.00, fifth: 164.81, pad: [220.00, 277.18, 329.63] },
        { mel: [880.00, 739.99, 659.25, 587.33], root: 73.42, fifth: 110.00, pad: [146.83, 185.00, 220.00] },
        { mel: [659.25, 587.33, 493.88, 440.00], root: 61.74, fifth: 92.50, pad: [123.47, 146.83, 185.00] },
        { mel: [587.33, 493.88, 440.00, 493.88], root: 98.00, fifth: 146.83, pad: [196.00, 246.94, 293.66] },
        { mel: [523.25, null, 440.00, 493.88], root: 110.00, fifth: 164.81, pad: [220.00, 277.18, 329.63] }
      ];
      var beat = 0;
      function tickFn() {
        var barIdx = Math.floor(beat / 4) % 8;
        var bib = beat % 4;
        var bar = BARS[barIdx];
        var t = 0.02;
        if (bib === 0) {
          padBar(out, bar.pad, BAR, 0.012);
          bassNote(out, bar.root, t, 0.05, 0.5);
          if (barIdx % 2 === 0) kickTo(out, t, 0.07, 110, 46);
        }
        if (bib === 2) bassNote(out, bar.fifth, t, 0.038, 0.45);
        if (barIdx % 2 === 1 && bib === 3) tickV(out, t + SPB * 0.5, 0.005, 6600);
        var mf = bar.mel[bib];
        if (mf) {
          var held = (barIdx === 7 && bib === 1);
          pluckTo(out, mf, t, 0.05, held ? SPB * 2 * 0.95 : 0.55);
        }
        beat = (beat + 1) % 32;
      }
      tickFn();
      var iv = setInterval(tickFn, SPB * 1000);
      return bedStop([{ gain: out }], [iv]);
    },
    golden_theme: function () {
      var out = bedGain(0.55);
      var SPB = 60 / 116, BAR = SPB * 4;
      var BARS = [
        { mel: [523.25, 659.25, 783.99, 659.25], root: 65.41, fifth: 98.00, pad: [261.63, 329.63, 392.00] },
        { mel: [698.46, 783.99, 880.00, 783.99], root: 87.31, fifth: 130.81, pad: [174.61, 220.00, 261.63] },
        { mel: [783.99, 880.00, 1046.50, 880.00], root: 65.41, fifth: 98.00, pad: [261.63, 329.63, 392.00] },
        { mel: [783.99, 987.77, 880.00, 783.99], root: 98.00, fifth: 146.83, pad: [196.00, 246.94, 293.66] },
        { mel: [880.00, 1046.50, 1318.51, 1046.50], root: 110.00, fifth: 164.81, pad: [220.00, 261.63, 329.63] },
        { mel: [1046.50, 880.00, 698.46, 880.00], root: 87.31, fifth: 130.81, pad: [174.61, 220.00, 261.63] },
        { mel: [783.99, 880.00, 1046.50, 1318.51], root: 65.41, fifth: 98.00, pad: [261.63, 329.63, 392.00] },
        { mel: [1567.98, null, 1318.51, 1046.50], root: 98.00, fifth: 146.83, pad: [196.00, 246.94, 293.66] }
      ];
      var beat = 0;
      function tickFn() {
        var barIdx = Math.floor(beat / 4) % 8;
        var bib = beat % 4;
        var bar = BARS[barIdx];
        var t = 0.02;
        if (bib === 0) {
          padBar(out, bar.pad, BAR, 0.011);
          bassNote(out, bar.root, t, 0.05, 0.5);
          kickTo(out, t, 0.09, 110, 46);
        }
        if (bib === 2) bassNote(out, bar.fifth, t, 0.038, 0.45);
        if (barIdx % 2 === 1) tickV(out, t + SPB * 0.5, 0.006, 7200);
        if (barIdx >= 6 && bib === 0) {
          [0, 1, 2, 3].forEach(function (i) {
            pluckTo(out, bar.pad[i % 3] * 4, t + i * SPB * 0.5, 0.016, 0.3);
          });
        }
        var mf = bar.mel[bib];
        if (mf) {
          var held = (barIdx === 7 && bib === 1);
          pluckTo(out, mf, t, 0.055, held ? SPB * 2 * 0.95 : 0.55);
          if (bib === 0 && (barIdx === 2 || barIdx === 4 || barIdx === 6)) {
            bell(out, mf, t, 0.02, 1.8);
          }
        }
        beat = (beat + 1) % 32;
      }
      tickFn();
      var iv = setInterval(tickFn, SPB * 1000);
      return bedStop([{ gain: out }], [iv]);
    }
  };

  /* ================================================================
     PUBLIC API — every call is safe: never throws, silent if the
     browser has no audio or the context can't start yet.
     ================================================================ */
  var SFX = {
    VERSION: 2,

    play: function (name, opts) {
      try {
        if (!ensure()) return false;
        var fn = SOUNDS[name];
        if (!fn) return false;
        var prev = curVolScale;
        if (opts && typeof opts.vol === "number") {
          curVolScale = Math.min(2, Math.max(0, opts.vol));
        }
        try { fn(opts || {}); } finally { curVolScale = prev; }
        return true;
      } catch (e) { return false; }
    },

    ambience: function (name, on) {
      try {
        if (on === false) {
          if (amb[name]) { try { amb[name].stop(); } catch (e) {} delete amb[name]; }
          return true;
        }
        if (amb[name]) return true;               // already running
        if (!ensure()) return false;
        var start = AMBIENCE[name];
        if (!start) return false;
        amb[name] = { stop: start() };
        return true;
      } catch (e) { return false; }
    },

    stopAmbience: function (name) {
      if (name) { SFX.ambience(name, false); return; }
      for (var k in amb) SFX.ambience(k, false);
    },

    setVolume: function (v) {
      masterVol = Math.min(1, Math.max(0, v));
      if (master && ctx) {
        try { master.gain.setTargetAtTime(muted ? 0 : masterVol, ctx.currentTime, 0.03); } catch (e) {}
      }
    },
    volume: function () { return masterVol; },

    mute: function () {
      muted = true;
      if (master && ctx) { try { master.gain.setTargetAtTime(0, ctx.currentTime, 0.02); } catch (e) {} }
    },
    unmute: function () {
      muted = false;
      if (master && ctx) { try { master.gain.setTargetAtTime(masterVol, ctx.currentTime, 0.02); } catch (e) {} }
    },
    toggleMute: function () { if (muted) SFX.unmute(); else SFX.mute(); return muted; },
    isMuted: function () { return muted; },

    unlock: function () { return !!ensure(); },
    state: function () {
      if (!ctx) {
        var AC = global.AudioContext || global.webkitAudioContext;
        return AC ? "suspended" : "unavailable";
      }
      return ctx.state;
    },
    list: function () {
      return {
        sounds: Object.keys(SOUNDS).sort(),
        ambience: Object.keys(AMBIENCE).sort()
      };
    }
  };

  global.SFX = SFX;
  if (typeof module !== "undefined" && module.exports) module.exports = SFX;
})(typeof window !== "undefined" ? window : globalThis);
