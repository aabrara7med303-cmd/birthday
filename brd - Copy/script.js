document.addEventListener("DOMContentLoaded", () => {
  const systemScreen = document.getElementById("system-interface");
  const celebrationScreen = document.getElementById("celebration-screen");
  const messageScreen = document.getElementById("message-screen");

  const initiateBtn = document.getElementById("initiate-btn");
  const blowBtn = document.getElementById("blow-btn");

  const audio = document.getElementById("birthday-audio");
  const plane = document.getElementById("ascii-plane");
  const heartTrail = document.getElementById("heart-trail");
  const cake = document.getElementById("cake-container");
  const candles = document.getElementById("candles");

  const heartsContainer = document.getElementById("digital-hearts-container");

  let flightRunning = false;
  let smokeTimer = null;
  let flightAnim = null;

  // ===== Helpers =====
  const show = (el) => el.classList.add("active");
  const hide = (el) => el.classList.remove("active");

  function safePlayAudio() {
    // autoplay will only work after a user gesture (button click) -> this is OK
    audio.currentTime = 0;
    audio.loop = false; // IMPORTANT: we want "ended" to fire
    return audio.play().catch(() => {
      // If user device blocks it anyway, we fallback: show blow button after 12s
      setTimeout(() => (blowBtn.style.display = "block"), 12000);
    });
  }

  // Heart param points (for the smoke to form a real heart)
  function heartPoints(count, centerX, centerY, scale) {
    // classic heart curve
    // x = 16 sin^3(t)
    // y = 13 cos(t) - 5 cos(2t) - 2 cos(3t) - cos(4t)
    const pts = [];
    for (let i = 0; i < count; i++) {
      const t = (Math.PI * 2 * i) / count;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t);

      pts.push({
        x: centerX + x * scale,
        y: centerY - y * scale, // minus to flip
      });
    }
    return pts;
  }

  function createSmokeDot(x, y, char = "•") {
    const dot = document.createElement("span");
    dot.className = "smoke-dot";
    dot.textContent = char;
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    heartTrail.appendChild(dot);

    // fade out if never used
    dot.animate(
      [{ opacity: 0.95 }, { opacity: 0 }],
      { duration: 7000, easing: "ease", fill: "forwards" }
    );

    // cleanup later
    setTimeout(() => dot.remove(), 8000);
    return dot;
  }

  function planeTailPosition() {
    const pr = plane.getBoundingClientRect();
    // tail-ish point (left & mid)
    const x = pr.left + pr.width * 0.12;
    const y = pr.top + pr.height * 0.55;

    const hr = heartTrail.getBoundingClientRect();
    return { x: x - hr.left, y: y - hr.top };
  }

  // ===== Flight animation (responsive landing beside cake) =====
  function startFlight() {
    if (flightRunning) return;
    flightRunning = true;

    plane.style.opacity = 1;

    // compute landing spot beside cake (no overlap)
    const sceneRect = celebrationScreen.querySelector(".birthday-scene").getBoundingClientRect();
    const cakeRect = cake.getBoundingClientRect();
    const planeRect = plane.getBoundingClientRect();

    // landing: to the left of cake with some margin
    const landingX =
      (cakeRect.left - sceneRect.left) - (planeRect.width * 0.92) - 24;

    // clamp so it stays inside
    const endX = Math.max(24, Math.min(landingX, sceneRect.width - planeRect.width - 24));

    // set start point (off-screen left)
    const startX = -planeRect.width - 60;
    const startY = sceneRect.height * 0.18;

    // mid arc
    const midX = sceneRect.width * 0.52;
    const midY = sceneRect.height * 0.05;

    // end point near cake but a bit above then "land"
    const endY = sceneRect.height * 0.42;

    // Use Web Animations API for accurate positions
    flightAnim = plane.animate(
      [
        { transform: `translate(${startX}px, ${startY}px)` },
        { transform: `translate(${midX}px, ${midY}px)` },
        { transform: `translate(${endX}px, ${endY}px)` },
      ],
      { duration: 8500, easing: "ease-in-out", fill: "forwards" }
    );

    // Smoke strategy:
    // Phase A (0-3.2s): normal trailing dots behind plane
    // Phase B (3.2s-7.5s): dots fly into a HEART shape in the air
    const scene = celebrationScreen.querySelector(".birthday-scene");
    const hr = heartTrail.getBoundingClientRect();
    const sr = scene.getBoundingClientRect();

    const heartCenterX = (sr.width * 0.40);
    const heartCenterY = (sr.height * 0.30);
    const targets = heartPoints(36, heartCenterX, heartCenterY, Math.min(sr.width, sr.height) * 0.012);

    let targetIndex = 0;
    const startTime = performance.now();

    smokeTimer = setInterval(() => {
      const now = performance.now();
      const elapsed = now - startTime;

      const tail = planeTailPosition();
      const dot = createSmokeDot(tail.x, tail.y, "•");

      // After 3.2s, start snapping dots into the heart outline
      if (elapsed > 3200 && elapsed < 7500) {
        const t = targets[targetIndex % targets.length];
        targetIndex++;

        dot.animate(
          [
            { transform: "translate(-50%, -50%) scale(1)", opacity: 0.9 },
            { transform: `translate(${t.x - tail.x}px, ${t.y - tail.y}px) scale(1.08)`, opacity: 0.95 },
          ],
          { duration: 1200, easing: "cubic-bezier(.2,.9,.2,1)", fill: "forwards" }
        );
      }
    }, 120);

    // stop smoke at end
    setTimeout(() => {
      clearInterval(smokeTimer);
      smokeTimer = null;
    }, 8600);

    // Show blow button when SONG ends (best behavior)
    // If song duration is long, button waits correctly.
  }

  // ===== Hearts background on message screen =====
  function startDigitalHearts() {
    heartsContainer.innerHTML = "";
    const count = 26;
    for (let i = 0; i < count; i++) {
      const h = document.createElement("span");
      h.className = "digital-heart";
      h.textContent = Math.random() > 0.5 ? "♡" : "♥";
      h.style.left = `${Math.random() * window.innerWidth}px`;
      h.style.fontSize = `${(Math.random() * 1.6 + 0.9).toFixed(2)}rem`;
      h.style.animationDelay = `-${Math.random() * 14}s`;
      heartsContainer.appendChild(h);
    }
  }

  // ===== Screen Flow =====
  initiateBtn.addEventListener("click", async () => {
    hide(systemScreen);
    show(celebrationScreen);

    // Start audio + flight
    await safePlayAudio();
    startFlight();

    // If audio ends -> show blow button
    // (If audio fails, safePlayAudio fallback will show after 12s)
  });

  audio.addEventListener("ended", () => {
    blowBtn.style.display = "block";
  });

  blowBtn.addEventListener("click", () => {
    // turn off flames
    candles.classList.add("blown");
    blowBtn.style.display = "none";

    // stop audio if still playing
    audio.pause();
    audio.currentTime = 0;

    // move to final message screen
    setTimeout(() => {
      hide(celebrationScreen);
      show(messageScreen);
      startDigitalHearts();
    }, 900);
  });

  // Recalculate flight landing if user rotates / resizes mid-way
  window.addEventListener("resize", () => {
    // we won't restart mid-flight; but if not started, nothing needed
  });
});
