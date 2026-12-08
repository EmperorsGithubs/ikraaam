(function () {
  // 0. Mühürlü Zarf Girişi (sorusuz, tek tıkla açılır)
  const gateOverlay = document.getElementById("gate-overlay");
  const gateEnvelope = document.getElementById("gate-envelope");
  const gateOpenBtn = document.getElementById("gate-open-btn");

  // 1. Animasyonlu Mavi Yıldızlı Gökyüzü
  const skyCanvas = document.getElementById("sky-canvas");
  const skyCtx = skyCanvas.getContext("2d");
  let stars = [];
  let shootingStars = [];

  function resizeSky() {
    skyCanvas.width = window.innerWidth;
    skyCanvas.height = window.innerHeight;
  }

  function createStar(palettes) {
    return {
      x: Math.random() * skyCanvas.width,
      y: Math.random() * skyCanvas.height,
      r: 0.7 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.08 - Math.random() * 0.18,
      baseAlpha: 0.22 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.025,
      color: palettes[Math.floor(Math.random() * palettes.length)],
      glow: Math.random() > 0.65
    };
  }

  function initSkyStars() {
    stars = [];
    const total = Math.min(110, Math.max(55, Math.floor((window.innerWidth * window.innerHeight) / 12000)));
    const palettes = ["147, 197, 253", "186, 230, 253", "96, 165, 250", "224, 242, 254"];
    for (let i = 0; i < total; i++) {
      stars.push(createStar(palettes));
    }
  }

  function maybeSpawnShootingStar() {
    if (shootingStars.length < 2 && Math.random() < 0.01) {
      shootingStars.push({
        x: Math.random() * skyCanvas.width * 0.85,
        y: Math.random() * skyCanvas.height * 0.4,
        vx: 5 + Math.random() * 3.5,
        vy: 2 + Math.random() * 1.8,
        len: 60 + Math.random() * 45,
        life: 1
      });
    }
  }

  function renderSky() {
    skyCtx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.phase += s.speed;
      s.x += s.vx;
      s.y += s.vy;

      if (s.y < -10) {
        s.y = skyCanvas.height + 10;
        s.x = Math.random() * skyCanvas.width;
      }
      if (s.x < -10) s.x = skyCanvas.width + 10;
      if (s.x > skyCanvas.width + 10) s.x = -10;

      const alpha = Math.max(0.08, Math.min(0.95, s.baseAlpha + Math.sin(s.phase) * 0.28));

      if (s.glow) {
        skyCtx.beginPath();
        skyCtx.arc(s.x, s.y, s.r * 3, 0, Math.PI * 2);
        skyCtx.fillStyle = "rgba(" + s.color + ", " + (alpha * 0.22) + ")";
        skyCtx.fill();
      }

      skyCtx.beginPath();
      skyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      skyCtx.fillStyle = "rgba(" + s.color + ", " + alpha + ")";
      skyCtx.fill();
    }

    maybeSpawnShootingStar();
    shootingStars = shootingStars.filter(function (st) {
      st.x += st.vx;
      st.y += st.vy;
      st.life -= 0.022;
      if (st.life <= 0) return false;

      const grad = skyCtx.createLinearGradient(st.x, st.y, st.x - st.len, st.y - st.len * 0.42);
      grad.addColorStop(0, "rgba(191, 219, 254, " + st.life + ")");
      grad.addColorStop(1, "rgba(96, 165, 250, 0)");

      skyCtx.strokeStyle = grad;
      skyCtx.lineWidth = 1.6;
      skyCtx.beginPath();
      skyCtx.moveTo(st.x, st.y);
      skyCtx.lineTo(st.x - st.len, st.y - st.len * 0.42);
      skyCtx.stroke();
      return true;
    });

    requestAnimationFrame(renderSky);
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("button, input, a, .polaroid-scene, .stationery, .ask-card, .tabs, .gate-envelope")) {
      return;
    }
    stars.push({
      x: e.clientX,
      y: e.clientY,
      r: 2.1,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.15,
      baseAlpha: 0.82,
      phase: 0,
      speed: 0.03,
      color: "186, 230, 253",
      glow: true
    });
    if (stars.length > 150) stars.shift();
  });

  resizeSky();
  initSkyStars();
  renderSky();
  window.addEventListener("resize", function () {
    resizeSky();
    initSkyStars();
  });

  // 2. Sağ Üst "Şarkımız" Butonu (Kaçak - Ölünür De)
  const ytFrame = document.getElementById("yt-frame");
  const songBtn = document.getElementById("song-btn");
  const songBtnLabel = document.getElementById("song-btn-label");
  let songLoaded = false;
  let songReady = false;
  let songPlaying = false;

  if (ytFrame) {
    ytFrame.addEventListener("load", function () {
      if (ytFrame.src && ytFrame.src !== "about:blank") {
        songReady = true;
      }
    });
  }

  function setSongUI(playing) {
    songPlaying = playing;
    songBtn.classList.toggle("is-playing", playing);
    songBtn.setAttribute("aria-pressed", String(playing));
    songBtnLabel.textContent = playing ? "Kaçak — Ölünür De" : "Şarkımız";
  }

  function sendYTCommand(func) {
    if (!ytFrame || !ytFrame.contentWindow) return;
    ytFrame.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: func, args: "" }),
      "*"
    );
  }

  function startSong() {
    if (!ytFrame || !ytFrame.dataset.src) return;
    if (!songLoaded) {
      ytFrame.src = ytFrame.dataset.src + "&autoplay=1";
      songLoaded = true;
      setSongUI(true);
    } else if (!songPlaying) {
      if (songReady) {
        sendYTCommand("playVideo");
      }
      setSongUI(true);
    }
  }

  function pauseSong() {
    if (!ytFrame || !songLoaded) return;
    if (songReady) {
      sendYTCommand("pauseVideo");
    }
    setSongUI(false);
  }

  songBtn.addEventListener("click", function () {
    if (!songPlaying) {
      startSong();
    } else {
      pauseSong();
    }
  });

  // 3. Kategori Sekmeleri (Anı / Mektup / Soru)
  const tabBtns = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".panel");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const target = btn.getAttribute("data-tab");
      tabBtns.forEach(function (b) {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      panels.forEach(function (p) {
        p.classList.toggle("is-active", p.id === "panel-" + target);
      });
    });
  });

  // 4. Polaroid çevirme
  const polaroidCard = document.getElementById("polaroid-card");
  function togglePolaroid() {
    const flipped = polaroidCard.classList.toggle("is-flipped");
    polaroidCard.setAttribute("aria-pressed", String(flipped));
  }
  polaroidCard.addEventListener("click", togglePolaroid);
  polaroidCard.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      togglePolaroid();
    }
  });

  // 4b. Anı sekmesindeki tatlı flörtöz notlar
  const flirtBtn = document.getElementById("flirt-btn");
  const flirtText = document.getElementById("flirt-text");
  const flirtLines = [
    "aynı sokakta ilk günümüz · 08.12.2026",
    "sesin gerçekten çok güzel, söylemeden geçemedim.",
    "oyundan çıktıktan sonra bile aklım sende kaldı.",
    "gülüşün cidden günün en iyi detayıydı.",
    "bu sayfayı gülümse diye yaptım, olduysa ne mutlu."
  ];
  let flirtIdx = 0;

  flirtBtn.addEventListener("click", function () {
    flirtIdx = (flirtIdx + 1) % flirtLines.length;
    flirtText.textContent = flirtLines[flirtIdx];
  });

  // 5. Mektup kalp damgası
  const stampBtn = document.getElementById("stamp-btn");
  const stampCountEl = document.getElementById("stamp-count");
  const stampMsgEl = document.getElementById("stamp-msg");
  let stampCount = 1;

  stampBtn.addEventListener("click", function (e) {
    stampCount += 1;
    stampCountEl.textContent = String(stampCount);
    if (stampCount === 3) {
      stampMsgEl.textContent = "bir tane daha :)";
    } else if (stampCount >= 6) {
      stampMsgEl.textContent = "hepsi senin olsun";
    }

    const rect = stampBtn.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top;

    for (let i = 0; i < 3; i++) {
      const h = document.createElement("span");
      h.className = "pop-heart";
      h.textContent = "💙";
      h.style.left = (x + (Math.random() * 34 - 17)) + "px";
      h.style.top = (y - 6) + "px";
      document.body.appendChild(h);
      setTimeout(function () {
        h.remove();
      }, 1150);
    }
  });

  // 6. Roblox avatar fallback'i
  document.querySelectorAll(".avatar-img").forEach(function (img) {
    img.addEventListener("error", function () {
      const parent = img.parentElement;
      const letter = img.getAttribute("data-fallback") || "R";
      img.remove();
      const span = document.createElement("span");
      span.className = "avatar-fallback";
      span.textContent = letter;
      parent.appendChild(span);
    });
  });

  // 7. Tatlı "Evet / Belki" Etkileşimi & Mavi Konfeti (mobil sınırlı kaçış)
  const askCard = document.getElementById("ask-card");
  const yesBtn = document.getElementById("yes-btn");
  const noBtn = document.getElementById("no-btn");
  const askResult = document.getElementById("ask-result");
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let animating = false;
  let dodgeCount = 0;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function acceptInvite() {
    askResult.textContent = "o zaman bu akşam yine bekliyorum seni 💙";
    noBtn.style.display = "none";
    yesBtn.textContent = "Anlaştık 💙";
    launchBlueConfetti();
  }

  function dodgeNoButton() {
    dodgeCount += 1;
    if (dodgeCount >= 4) {
      noBtn.style.transform = "translate(0px, 0px)";
      noBtn.textContent = "Tamam, konuşalım 💙";
      askResult.textContent = "kaçış yok demiştim :)";
      return;
    }

    const cardRect = askCard.getBoundingClientRect();
    const btnRect = noBtn.getBoundingClientRect();
    const maxRight = Math.max(12, cardRect.right - btnRect.right - 18);
    const maxLeft = Math.max(12, btnRect.left - cardRect.left - 18);

    const dx = maxRight > 28
      ? (18 + Math.random() * Math.min(48, maxRight - 10))
      : -(18 + Math.random() * Math.min(48, maxLeft));
    const dy = 10 + Math.random() * 14;
    noBtn.style.transform = "translate(" + Math.round(dx) + "px, " + Math.round(dy) + "px)";
  }

  noBtn.addEventListener("mouseenter", function () {
    if (dodgeCount < 4) dodgeNoButton();
  });

  noBtn.addEventListener("click", function () {
    if (dodgeCount >= 4) {
      acceptInvite();
      return;
    }
    dodgeNoButton();
    if (dodgeCount < 4) {
      askResult.textContent = "nazlanmak yok, kabul ettin sayıyorum :)";
    }
  });

  function launchBlueConfetti() {
    const colors = ["#2563eb", "#60a5fa", "#93c5fd", "#bfdbfe", "#1d4ed8"];
    const originX = window.innerWidth / 2;
    const originY = window.innerHeight * 0.55;
    for (let i = 0; i < 48; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
      const speed = 4 + Math.random() * 7;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 1
      });
    }
    if (!animating) {
      animating = true;
      requestAnimationFrame(drawConfetti);
    }
  }

  function drawConfetti() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(function (p) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.18;
      p.life -= 0.015;
      if (p.life <= 0) return false;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    if (particles.length > 0) {
      requestAnimationFrame(drawConfetti);
    } else {
      animating = false;
    }
  }

  yesBtn.addEventListener("click", acceptInvite);

  // 8. Zarf açma (tek tıkla açılır & şarkıyı başlatır)
  function openEnvelope() {
    gateEnvelope.classList.add("is-opening");
    startSong();
    setTimeout(function () {
      document.body.classList.remove("is-locked");
      gateOverlay.classList.add("is-unlocked");
    }, 450);
  }

  gateOpenBtn.addEventListener("click", openEnvelope);
})();
