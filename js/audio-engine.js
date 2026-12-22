/* ============================================================
   AUDIO-ENGINE.JS: everything about sound, nothing about the page

   Sound travels through this chain:

   <audio> -> 10 EQ filters -> analyser -> balance -> volume -> speakers
                               (feeds the visualizer)

   The rest of the site listens for news with AudioEngine.on(name, fn):
     "state"        "stopped" | "playing" | "paused" | "error"
     "track"        index of the newly loaded track
     "time"         position or length changed
     "duration"     (index, seconds) once a track's length is known
     "playlistend"  the last track finished
   ============================================================ */

const AudioEngine = (() => {

  const EQ_BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000]; // Hz
  const EQ_RANGE = 12; // dB, up and down

  const audio = new Audio();
  audio.preload = "metadata"; // fetch the length now, the music only when needed

  let tracks = [];
  let index = 0;
  let state = "stopped";

  // Web Audio parts. They stay null until unlock() runs.
  let context = null;
  let filters = [];
  let analyser = null;
  let panner = null;
  let volumeNode = null;

  // Current settings, remembered even before the audio parts exist
  let volume = 0.8;                         // 0 to 1
  let balance = 0;                          // -1 (left) to 1 (right)
  let eqOn = true;
  const eqGains = EQ_BANDS.map(() => 0);    // dB per band

  /* ---------- Tiny event system ---------- */
  const listeners = {};
  function on(name, fn) { (listeners[name] = listeners[name] || []).push(fn); }
  function emit(name, ...details) { (listeners[name] || []).forEach(fn => fn(...details)); }

  function setState(next) {
    if (next === state) return;
    state = next;
    emit("state", state);
  }

  /* ---------- Setup ---------- */

  function init(trackList) {
    tracks = trackList;
    load(0);
    tracks.forEach(readDuration);
  }

  // Find a track's length for the playlist without downloading the whole song
  function readDuration(track, i) {
    if (!track.src) return;
    const probe = new Audio();
    probe.preload = "metadata";
    probe.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(probe.duration)) emit("duration", i, probe.duration);
    });
    probe.src = track.src;
  }

  // Must be called from a click or tap: phones block sound until then.
  function unlock() {
    if (!context) buildGraph();
    resumeContext();
  }

  function buildGraph() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return; // very old browser: plain playback still works

    // On newer iPhones, treat this as music so the silent switch doesn't mute it
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* optional */ }

    context = new Context();

    filters = EQ_BANDS.map(frequency => {
      const filter = context.createBiquadFilter();
      filter.type = "peaking";
      filter.frequency.value = frequency;
      filter.Q.value = 1.1;
      return filter;
    });

    analyser = context.createAnalyser();
    panner = context.createStereoPanner();
    volumeNode = context.createGain();

    // Connect each part to the next one in line
    const chain = [context.createMediaElementSource(audio), ...filters, analyser, panner, volumeNode, context.destination];
    for (let i = 0; i < chain.length - 1; i++) chain[i].connect(chain[i + 1]);

    applyVolume();
    applyBalance();
    applyEq();
  }

  function resumeContext() {
    if (context && context.state !== "running") context.resume().catch(() => {});
  }

  // Phone calls and app switching can pause the audio system: wake it on return
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state === "playing") resumeContext();
  });

  /* ---------- Playback ---------- */

  function load(i) {
    index = i;
    setState("stopped");
    audio.src = tracks[i].src || "";
    audio.load();
    emit("track", index);
    emit("time");
  }

  function play() {
    resumeContext();
    if (audio.error) audio.load(); // try again after a failed load
    // A failed play() is reported by the "error" event below
    const started = audio.play();
    if (started) started.catch(() => {});
  }

  // Like the classic players: pressing pause again resumes
  function pause() {
    if (state === "playing") audio.pause();
    else if (state === "paused") play();
  }

  function stop() {
    if (state !== "error") setState("stopped");
    audio.pause();
    if (audio.readyState > 0) audio.currentTime = 0;
    emit("time");
  }

  function playTrack(i) {
    load(i);
    play();
  }

  // Previous/next wrap around, and keep playing only if music was playing
  function skip(step) {
    const wasPlaying = !audio.paused;
    load((index + step + tracks.length) % tracks.length);
    if (wasPlaying) play();
  }

  // position: 0 (start) to 1 (end)
  function seek(position) {
    const length = getDuration();
    if (length) audio.currentTime = position * length;
  }

  function getDuration() {
    return Number.isFinite(audio.duration) ? audio.duration : 0;
  }

  /* ---------- News from the <audio> element ---------- */

  audio.addEventListener("play", () => {
    if (!audio.paused && !audio.error) setState("playing");
  });

  // Also catches pauses from headphones or the phone's lock screen
  audio.addEventListener("pause", () => {
    if (audio.paused && !audio.ended && state === "playing") setState("paused");
  });

  audio.addEventListener("ended", () => {
    if (index < tracks.length - 1) {
      playTrack(index + 1);
    } else {
      stop();
      emit("playlistend");
    }
  });

  // Missing or broken file: report it, keep everything else working
  audio.addEventListener("error", () => {
    if (audio.error) setState("error");
  });

  ["timeupdate", "seeked", "durationchange"].forEach(name =>
    audio.addEventListener(name, () => emit("time")));

  /* ---------- Volume, balance, EQ ---------- */

  // Glide to the new value over a few milliseconds so sliders don't crackle
  function glide(param, value) { param.setTargetAtTime(value, context.currentTime, 0.015); }

  function applyVolume() {
    // Squaring makes the slider feel even to the ear.
    const loudness = volume * volume;
    // A gain node is used because iPhones ignore audio.volume.
    if (context) glide(volumeNode.gain, loudness);
    else audio.volume = loudness;
  }

  function applyBalance() { if (context) glide(panner.pan, balance); }

  function applyEq() {
    filters.forEach((filter, i) => glide(filter.gain, eqOn ? eqGains[i] : 0));
  }

  function setVolume(value) { volume = value; applyVolume(); }
  function setBalance(value) { balance = value; applyBalance(); }
  function setEqBand(band, db) { eqGains[band] = db; applyEq(); }
  function setEqOn(isOn) { eqOn = isOn; applyEq(); }

  /* ---------- Button click sound (made from scratch, no file) ---------- */

  function playClick() {
    if (!context) return;
    const now = context.currentTime;
    const tone = context.createOscillator();
    const level = context.createGain();
    tone.type = "square";
    tone.frequency.setValueAtTime(1800, now);
    tone.frequency.exponentialRampToValueAtTime(400, now + 0.03);
    level.gain.setValueAtTime(0.05, now);
    level.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    tone.connect(level).connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.05);
  }

  /* ---------- What other files may use ---------- */
  return {
    EQ_BANDS, EQ_RANGE,
    on, init, unlock,
    play, pause, stop, playTrack, seek,
    next: () => skip(1),
    previous: () => skip(-1),
    setVolume, setBalance, setEqBand, setEqOn,
    playClick,
    getAnalyser: () => analyser,
    getState: () => state,
    getIndex: () => index,
    getTime: () => audio.currentTime,
    getDuration
  };
})();
