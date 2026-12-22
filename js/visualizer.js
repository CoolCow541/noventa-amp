/* ============================================================
   VISUALIZER.JS: spectrum bars, swappable

   To use your own visualizer, replace this file. The rest of the
   site only needs an object called Visualizer with:

     init(canvas, analyser)  called once, after the start click
                             (analyser is null in very old browsers)
     start()                 music started playing
     stop()                  music paused or stopped
     draw()                  paint one frame

   Colors come from the --vis-... values in skin.css.
   ============================================================ */

const Visualizer = (() => {

  const BAR_COUNT = 18;
  const LOWEST = 50;         // Hz, left edge
  const HIGHEST = 16000;     // Hz, right edge
  const BAR_FALL = 0.05;     // how fast bars drop, per frame
  const PEAK_FALL = 0.012;   // how fast the little caps drop, per frame

  let canvas, paint, analyser, data;
  let colors = {};
  let playing = false;
  let frame = 0;             // 0 = animation is not running

  const bars = new Array(BAR_COUNT).fill(0);   // heights, 0 to 1
  const peaks = new Array(BAR_COUNT).fill(0);

  function init(canvasElement, analyserNode) {
    canvas = canvasElement;
    paint = canvas.getContext("2d");
    analyser = analyserNode;
    if (analyser) {
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.75;
      analyser.minDecibels = -80;
      analyser.maxDecibels = -15;
      data = new Uint8Array(analyser.frequencyBinCount);
    }
    readColors();
    draw();
    window.addEventListener("resize", () => { if (!frame) draw(); });
  }

  function readColors() {
    const style = getComputedStyle(canvas);
    colors = {
      top: style.getPropertyValue("--vis-bar-top").trim(),
      bottom: style.getPropertyValue("--vis-bar-bottom").trim(),
      peak: style.getPropertyValue("--vis-peak").trim()
    };
  }

  function start() {
    playing = true;
    readColors();
    if (!frame) frame = requestAnimationFrame(loop);
  }

  // The loop keeps running until the bars have settled to zero
  function stop() { playing = false; }

  function loop() {
    update();
    draw();
    const moving = playing || peaks.some(peak => peak > 0) || bars.some(bar => bar > 0);
    frame = moving ? requestAnimationFrame(loop) : 0;
  }

  // Work out the new bar heights
  function update() {
    if (playing && analyser) analyser.getByteFrequencyData(data);

    for (let i = 0; i < BAR_COUNT; i++) {
      const level = playing && analyser ? readBar(i) : 0;
      bars[i] = Math.max(level, bars[i] - BAR_FALL, 0);         // jump up, fall gently
      peaks[i] = Math.max(bars[i], peaks[i] - PEAK_FALL, 0);
    }
  }

  // Loudest value in this bar's slice of the spectrum. Slices get wider
  // towards the right, which matches how we hear pitch.
  function readBar(i) {
    const hzPerStep = analyser.context.sampleRate / analyser.fftSize;
    const edge = n => LOWEST * Math.pow(HIGHEST / LOWEST, n / BAR_COUNT);
    const from = Math.floor(edge(i) / hzPerStep);
    const to = Math.max(from + 1, Math.floor(edge(i + 1) / hzPerStep));
    let loudest = 0;
    for (let n = from; n < to && n < data.length; n++) loudest = Math.max(loudest, data[n]);
    return loudest / 255;
  }

  function draw() {
    // Match the canvas to its size on screen, so it stays sharp on phones
    const scale = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    paint.clearRect(0, 0, width, height);
    if (!width || !height) return;

    const slot = width / BAR_COUNT;
    const barWidth = Math.max(1, slot * 0.75);
    const capHeight = Math.max(1, Math.round(2 * scale));

    const gradient = paint.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, colors.top || "white");
    gradient.addColorStop(1, colors.bottom || "white");

    for (let i = 0; i < BAR_COUNT; i++) {
      const x = i * slot;
      const barHeight = bars[i] * (height - capHeight);
      paint.fillStyle = gradient;
      paint.fillRect(x, height - barHeight, barWidth, barHeight);
      if (peaks[i] > 0) {
        paint.fillStyle = colors.peak || "white";
        paint.fillRect(x, height - peaks[i] * (height - capHeight) - capHeight, barWidth, capHeight);
      }
    }
  }

  return { init, start, stop, draw };
})();
