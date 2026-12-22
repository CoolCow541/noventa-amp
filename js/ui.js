/* ============================================================
   UI.JS: connects the buttons and display to the audio engine
   ============================================================ */

(() => {
  const $ = id => document.getElementById(id);

  // A typo in config.js would stop everything, so say so on screen
  if (typeof CONFIG === "undefined" || !CONFIG.tracks || !CONFIG.tracks.length) {
    $("start-text").textContent = "SETTINGS ERROR";
    $("start-note").textContent = "Check js/config.js for a missing quote or comma.";
    $("start-note").hidden = false;
    return;
  }

  const tracks = CONFIG.tracks;

  /* ---------- Small helpers ---------- */

  // 83 -> "01:23"
  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const pad = n => String(n).padStart(2, "0");
    return pad(Math.floor(total / 60)) + ":" + pad(total % 60);
  }

  // Create an element with a class and text in one line
  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  const trackName = i => (tracks[i].artist || CONFIG.artist) + " - " + tracks[i].title;
  const isPreview = i => tracks[i].type === "preview";

  /* ---------- Start screen ---------- */

  $("player-name").textContent = CONFIG.playerName;
  document.title = CONFIG.playerName;

  // Profile picture: start screen and browser tab icon. Hidden if missing.
  if (CONFIG.profileImage) {
    const picture = $("start-image");
    picture.addEventListener("load", () => {
      picture.hidden = false;
      $("tab-icon").href = picture.src;
    });
    picture.src = CONFIG.profileImage;
  }

  // Browsers silence processed audio when a page is opened by double-clicking it
  if (location.protocol === "file:") {
    $("start-note").textContent = "Preview note: sound won't work when this file is opened directly. Double-click \"Preview NOVENTA AMP\" instead.";
    $("start-note").hidden = false;
  }

  $("start").addEventListener("click", () => {
    AudioEngine.unlock();
    Visualizer.init($("visualizer"), AudioEngine.getAnalyser());
    document.body.classList.add("is-started");
    $("stage").inert = false;
    $("btn-play").focus({ preventScroll: true });
  }, { once: true });

  /* ---------- Main controls ---------- */

  function onControl(id, action) {
    $(id).addEventListener("click", () => {
      if (CONFIG.clickSounds) AudioEngine.playClick();
      action();
    });
  }
  onControl("btn-prev", AudioEngine.previous);
  onControl("btn-play", AudioEngine.play);
  onControl("btn-pause", AudioEngine.pause);
  onControl("btn-stop", AudioEngine.stop);
  onControl("btn-next", AudioEngine.next);

  /* ---------- Sliders ---------- */

  // iPhones only let you drag a slider's handle. This makes a tap anywhere
  // on the slider work too. Mouse and keyboard use the browser's own behavior.
  function enableTouch(slider) {
    const vertical = slider.classList.contains("slider-vertical");
    let dragging = false;

    function moveTo(event) {
      const box = slider.getBoundingClientRect();
      const position = vertical
        ? (box.bottom - event.clientY) / box.height
        : (event.clientX - box.left) / box.width;
      const min = Number(slider.min), max = Number(slider.max);
      slider.value = min + Math.min(1, Math.max(0, position)) * (max - min);
      slider.dispatchEvent(new Event("input"));
    }
    function finish() {
      if (!dragging) return;
      dragging = false;
      slider.dispatchEvent(new Event("change"));
    }

    slider.addEventListener("touchstart", event => event.preventDefault(), { passive: false });
    slider.addEventListener("pointerdown", event => {
      if (event.pointerType !== "touch" || slider.disabled) return;
      dragging = true;
      slider.setPointerCapture(event.pointerId);
      moveTo(event);
    });
    slider.addEventListener("pointermove", event => { if (dragging) moveTo(event); });
    slider.addEventListener("pointerup", finish);
    slider.addEventListener("pointercancel", finish);
  }

  /* ---------- Time display and seek bar ---------- */

  const seekBar = $("seek");
  let showRemaining = false;
  let seeking = false; // true while the seek bar is being dragged

  function showTime() {
    const length = AudioEngine.getDuration();
    const failed = AudioEngine.getState() === "error";

    seekBar.disabled = failed || !length;
    if (!seeking) seekBar.value = length ? (AudioEngine.getTime() / length) * 1000 : 0;

    // While dragging, show the time you would jump to
    const time = seeking ? (seekBar.value / 1000) * length : AudioEngine.getTime();
    let text = formatTime(time);
    if (showRemaining && length) text = "-" + formatTime(length - time);
    if (failed) text = "--:--";

    // Only touch the page when the text really changed
    if ($("time-value").textContent !== text) $("time-value").textContent = text;
    seekBar.setAttribute("aria-valuetext", formatTime(time) + " of " + formatTime(length));
  }

  $("time").addEventListener("click", () => {
    showRemaining = !showRemaining;
    $("time-label").textContent = showRemaining
      ? "Remaining time, press to show elapsed"
      : "Elapsed time, press to show remaining";
    showTime();
  });

  seekBar.addEventListener("input", () => { seeking = true; showTime(); });
  function finishSeek() {
    if (!seeking) return;
    AudioEngine.seek(seekBar.value / 1000);
    seeking = false;
    showTime();
  }
  seekBar.addEventListener("change", finishSeek);
  // "change" is skipped if you drag away and back to the same spot, so check on release too
  seekBar.addEventListener("pointerup", () => setTimeout(finishSeek));
  enableTouch(seekBar);

  /* ---------- Volume and balance ---------- */

  const volume = $("volume");
  volume.addEventListener("input", () => AudioEngine.setVolume(volume.value / 100));
  AudioEngine.setVolume(volume.value / 100);
  enableTouch(volume);

  const balance = $("balance");
  function updateBalance() {
    if (Math.abs(balance.value) < 10) balance.value = 0; // snap to center
    const amount = Number(balance.value);
    balance.setAttribute("aria-valuetext",
      amount === 0 ? "Center" : Math.abs(amount) + "% " + (amount < 0 ? "left" : "right"));
    AudioEngine.setBalance(amount / 100);
  }
  balance.addEventListener("input", updateBalance);
  updateBalance();
  enableTouch(balance);

  /* ---------- Equalizer ---------- */

  const bandSliders = AudioEngine.EQ_BANDS.map((hz, i) => {
    const name = hz >= 1000 ? hz / 1000 + "K" : String(hz);
    const slider = make("input", "slider slider-vertical");
    slider.type = "range";
    slider.min = -AudioEngine.EQ_RANGE;
    slider.max = AudioEngine.EQ_RANGE;
    slider.step = 1;
    slider.value = 0;
    slider.setAttribute("aria-label", hz + " hertz");
    slider.setAttribute("aria-orientation", "vertical");
    slider.addEventListener("input", () => {
      slider.setAttribute("aria-valuetext", slider.value + " decibels");
      AudioEngine.setEqBand(i, Number(slider.value));
    });
    enableTouch(slider);

    const band = make("div", "eq-band");
    band.append(slider, make("span", "", name));
    $("eq-bands").append(band);
    return slider;
  });

  let eqOn = true;
  $("eq-power").addEventListener("click", () => {
    eqOn = !eqOn;
    AudioEngine.setEqOn(eqOn);
    $("eq-power").textContent = eqOn ? "ON" : "OFF";
    $("eq-power").setAttribute("aria-pressed", eqOn);
  });

  $("eq-reset").addEventListener("click", () => {
    bandSliders.forEach(slider => {
      slider.value = 0;
      slider.dispatchEvent(new Event("input"));
    });
  });

  // Phones: show or hide the EQ and balance
  $("eq-toggle").addEventListener("click", () => {
    const open = $("eq-panel").classList.toggle("is-open");
    $("eq-toggle").setAttribute("aria-expanded", open);
  });

  /* ---------- Marquee ---------- */

  const marquee = document.querySelector(".marquee");

  function setMarquee(text, scrolls) {
    marquee.classList.toggle("is-static", !scrolls);
    marquee.style.setProperty("--marquee-time", Math.max(8, text.length * 0.3) + "s");
    marquee.querySelectorAll(".marquee-copy").forEach(copy => { copy.textContent = text; });
  }

  function showTrackText() {
    const i = AudioEngine.getIndex();
    if (AudioEngine.getState() === "error") {
      setMarquee("FILE NOT FOUND", false);
      $("announcer").textContent = trackName(i) + ": file not found";
    } else {
      setMarquee((i + 1) + ". " + trackName(i) + (isPreview(i) ? " [PREVIEW]" : ""), true);
      $("announcer").textContent = trackName(i) + (isPreview(i) ? ", preview" : "");
    }
  }

  /* ---------- Small readouts on the display ---------- */

  const kbps = tracks.map(() => "--");

  function showInfo() {
    const i = AudioEngine.getIndex();
    $("info-track").textContent = i + 1;
    $("info-kbps").textContent = kbps[i];
    $("info-type").textContent = isPreview(i) ? "PREVIEW" : "FULL";
  }

  // Sound quality = file size / length. Shows "--" if the size isn't available.
  async function measureKbps(i, seconds) {
    try {
      const reply = await fetch(tracks[i].src, { method: "HEAD" });
      const bytes = Number(reply.headers.get("content-length"));
      if (!reply.ok || !bytes) return;
      const measured = bytes * 8 / seconds / 1000;
      // Cover art inside an MP3 adds a little, so settle on the nearest standard value
      const standard = [96, 128, 160, 192, 224, 256, 320]
        .find(rate => Math.abs(measured - rate) / rate < 0.05);
      kbps[i] = String(standard || Math.round(measured));
      showInfo();
    } catch (e) { /* only a readout: leave it as "--" */ }
  }

  /* ---------- Cover image: simply hidden if missing ---------- */

  const cover = $("cover");
  cover.addEventListener("load", () => { cover.hidden = false; });
  cover.addEventListener("error", () => { cover.hidden = true; });

  function showCover(i) {
    cover.hidden = true;
    if (tracks[i].cover) cover.src = tracks[i].cover;
    else cover.removeAttribute("src");
  }

  /* ---------- Phone lock screen: title, artist and cover of the current song ---------- */

  function showOnLockScreen(i) {
    if (!("mediaSession" in navigator) || !window.MediaMetadata) return; // older browsers
    navigator.mediaSession.metadata = new MediaMetadata({
      title: tracks[i].title,
      artist: tracks[i].artist || CONFIG.artist,
      artwork: tracks[i].cover ? [{ src: tracks[i].cover }] : []
    });
  }

  /* ---------- Playlist ---------- */

  const playlistItems = tracks.map((track, i) => {
    const button = make("button", "track");
    button.type = "button";
    button.append(make("span", "track-title", (i + 1) + ". " + trackName(i)));
    if (isPreview(i)) button.append(make("span", "track-tag", "PREVIEW"));
    const duration = make("span", "track-duration", "--:--");
    button.append(duration);
    button.addEventListener("click", () => AudioEngine.playTrack(i));

    const row = make("li");
    row.append(button);
    $("playlist").append(row);
    return { button, duration };
  });

  /* ---------- Links ---------- */

  const linkButtons = [
    ["presave", "PRE-SAVE"],
    ["spotify", "SPOTIFY"],
    ["appleMusic", "APPLE MUSIC"],
    ["socials", "SOCIALS"],
    ["emailSignup", "JOIN EMAIL LIST"]
  ].map(([key, label]) => {
    let url = ((CONFIG.links && CONFIG.links[key]) || "").trim();
    let button;
    if (url) {
      if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = "https://" + url; // forgive a missing https://
      button = make("a", "button link-button", label);
      button.href = url;
      button.target = "_blank";
      button.rel = "noopener noreferrer";
    } else {
      button = make("button", "button link-button", label);
      button.type = "button";
      button.disabled = true;
      button.append(make("span", "link-note", "COMING SOON"));
    }
    $("links").append(button);
    return button;
  });
  const presaveButton = linkButtons[0];

  /* ---------- Backgrounds ---------- */

  const layers = document.querySelectorAll(".bg-layer");
  let frontLayer = 0;
  let shownBackground = "";
  let backgroundRequest = 0; // ignores slow images from a track you already left

  // Try the track's image, then the default, then leave the plain page color
  function showBackground(i) {
    const request = ++backgroundRequest;
    const choices = [tracks[i].background, CONFIG.defaultBackground].filter(Boolean);

    function tryNext() {
      if (request !== backgroundRequest) return;
      const path = choices.shift();
      if (!path) { fadeTo(""); return; }
      const image = new Image();
      image.onload = () => { if (request === backgroundRequest) fadeTo(image.src); };
      image.onerror = tryNext;
      image.src = path;
    }
    tryNext();
  }

  function fadeTo(url) {
    if (url === shownBackground) return;
    shownBackground = url;
    layers[frontLayer].classList.remove("is-visible");
    if (!url) return;
    frontLayer = 1 - frontLayer;
    layers[frontLayer].style.backgroundImage = "url(" + JSON.stringify(url) + ")";
    layers[frontLayer].classList.add("is-visible");
  }

  /* ---------- React to news from the engine ---------- */

  AudioEngine.on("track", i => {
    seeking = false;
    playlistItems.forEach((item, n) => {
      if (n === i) item.button.setAttribute("aria-current", "true");
      else item.button.removeAttribute("aria-current");
    });
    showTrackText();
    showInfo();
    showCover(i);
    showOnLockScreen(i);
    showBackground(i);
  });

  let hadError = false;
  AudioEngine.on("state", state => {
    $("player").dataset.state = state;

    if (state === "playing") {
      Visualizer.start();
      presaveButton.classList.remove("is-highlighted");
    } else {
      Visualizer.stop();
    }

    // Swap the marquee only when an error starts or clears
    if (hadError !== (state === "error")) {
      hadError = state === "error";
      showTrackText();
    }
    showTime();
  });

  AudioEngine.on("time", showTime);
  AudioEngine.on("duration", (i, seconds) => {
    playlistItems[i].duration.textContent = formatTime(seconds);
    measureKbps(i, seconds);
  });
  AudioEngine.on("playlistend", () => presaveButton.classList.add("is-highlighted"));

  AudioEngine.init(tracks);
})();
