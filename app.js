/**
 * ==============================================================================
 * BIRTHDAY SURPRISE WEBSITE - COMPLETE APPLICATION LOGIC
 * ==============================================================================
 * Features:
 * - State machine navigation between 4 interactive stages
 * - Draggable Polaroid photo gallery with elastic boundary constraint & depth layering
 * - Interactive 4-question Friendship Quiz with immediate feedback & scoring
 * - Multi-burst fireworks confetti engine (custom WebGL/Canvas physics)
 * - Animated unrolling vintage parchment letter
 * - Web Audio API synthesizer for sound effects (correct, wrong, chime, ambient melody)
 * - Live personalization drawer for custom name, photos, and messages
 */

// ==============================================================================
// 1. EDITABLE CONTENT CONSTANTS (Customize your surprise here!)
// ==============================================================================
const DEFAULT_NAME = "Bestie";

const POLAROIDS = [
  {
    id: "photo-1",
    caption: "where it all began",
    image: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=500&q=80",
    rotation: -4,
    x: 40,
    y: 35,
    pinType: "pin" // 'pin' or 'tape'
  },
  {
    id: "photo-2",
    caption: "late night chaos",
    image: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=500&q=80",
    rotation: 5,
    x: 210,
    y: 90,
    pinType: "tape"
  },
  {
    id: "photo-3",
    caption: "best day ever",
    image: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=500&q=80",
    rotation: -2,
    x: 390,
    y: 25,
    pinType: "pin"
  },
  {
    id: "photo-4",
    caption: "our unofficial HQ",
    image: "https://images.unsplash.com/photo-1543807535-eceef0bc6599?auto=format&fit=crop&w=500&q=80",
    rotation: 6,
    x: 560,
    y: 110,
    pinType: "tape"
  },
  {
    id: "photo-5",
    caption: "still laughing",
    image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=500&q=80",
    rotation: -5,
    x: 710,
    y: 45,
    pinType: "pin"
  }
];

const QUESTIONS = [
  {
    topic: "Origin",
    question: "Where did we first meet or hang out together?",
    options: [
      "School / college",
      "Through a mutual friend",
      "At work",
      "Online"
    ],
    correctIndex: 0
  },
  {
    topic: "Habits",
    question: "If we plan to meet at 6:00 PM, what time do you actually show up?",
    options: [
      "5:45 PM (suspiciously early)",
      "6:00 PM sharp",
      "6:30 PM",
      "7:15 PM, with an excuse"
    ],
    correctIndex: 3
  },
  {
    topic: "Food",
    question: "What is our default, non-negotiable food or drink order?",
    options: [
      "Chai and snacks",
      "Pizza",
      "Biryani",
      "Coffee and fries"
    ],
    correctIndex: 0
  },
  {
    topic: "Crisis",
    question: "Who is the first person to panic when a plan goes completely wrong?",
    options: [
      "You",
      "Me",
      "Both of us, instantly",
      "Neither, we just laugh"
    ],
    correctIndex: 2
  }
];

const LETTER_TITLE = "Happy Birthday!";
const LETTER_PARAGRAPHS = [
  "I wanted to do something a little different this year, so here we are: a tiny corner of the internet that exists only for you.",
  "Thank you for every late arrival, every inside joke, and every time you showed up when it actually mattered. You make ordinary days feel like stories worth telling.",
  "I hope this year is kind to you, loud with laughter, and full of the things you have been quietly wishing for.",
  "Now go eat some cake. You earned it."
];
const LETTER_SIGNOFF = "With all my love,";
const LETTER_SENDER = "Your friend";

// ==============================================================================
// 2. WEB AUDIO SYNTHESIZER (Sounds, melodies & chimes)
// ==============================================================================
class SoundManager {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.isPlayingMelody = false;
    this.melodyTimer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playTone(freq, type = "sine", duration = 0.25, volume = 0.15) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  playCorrectChime() {
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, "triangle", 0.35, 0.2), idx * 80);
    });
  }

  playWrongBuzzer() {
    this.playTone(220, "sawtooth", 0.25, 0.18);
    setTimeout(() => this.playTone(185, "sawtooth", 0.35, 0.2), 120);
  }

  playPopSound() {
    this.playTone(880, "sine", 0.1, 0.12);
  }

  playCelebrationFanfare() {
    const fanfare = [
      { f: 523.25, d: 0.18 },
      { f: 659.25, d: 0.18 },
      { f: 783.99, d: 0.25 },
      { f: 1046.50, d: 0.5 }
    ];
    let time = 0;
    fanfare.forEach(item => {
      setTimeout(() => this.playTone(item.f, "triangle", item.d, 0.22), time);
      time += item.d * 1000 + 40;
    });
  }

  toggleMusic(buttonEl) {
    this.init();
    this.isMuted = !this.isMuted;

    const iconPlay = document.getElementById("music-icon-playing");
    const iconMuted = document.getElementById("music-icon-muted");

    if (this.isMuted) {
      if (iconPlay) iconPlay.classList.add("hidden");
      if (iconMuted) iconMuted.classList.remove("hidden");
      this.stopMelody();
    } else {
      if (iconPlay) iconPlay.classList.remove("hidden");
      if (iconMuted) iconMuted.classList.add("hidden");
      this.startMelody();
    }
  }

  startMelody() {
    if (this.isPlayingMelody || this.isMuted) return;
    this.isPlayingMelody = true;
    
    // Gentle lofi birthday melody notes: C4, C4, D4, C4, F4, E4
    const notes = [261.63, 261.63, 293.66, 261.63, 349.23, 329.63];
    let step = 0;

    this.melodyTimer = setInterval(() => {
      if (this.isMuted) return;
      this.playTone(notes[step % notes.length], "sine", 0.45, 0.08);
      step++;
    }, 900);
  }

  stopMelody() {
    this.isPlayingMelody = false;
    if (this.melodyTimer) {
      clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
  }
}

const sounds = new SoundManager();

// ==============================================================================
// 3. CANVAS CONFETTI & FIREWORKS SYSTEM
// ==============================================================================
class ConfettiEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
    this.particles = [];
    this.animationFrame = null;
    this.isRunning = false;

    this.resize = this.resize.bind(this);
    window.addEventListener("resize", this.resize);
    this.resize();
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  createBurst(originX, originY, count = 75) {
    const colors = ["#f43f5e", "#d946ef", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 12 + 5;
      this.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: Math.random() * 9 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 12,
        opacity: 1,
        decay: Math.random() * 0.015 + 0.008,
        shape: Math.random() > 0.4 ? "rect" : "circle"
      });
    }

    if (!this.isRunning) {
      this.isRunning = true;
      this.loop();
    }
  }

  fireworksSequence(durationMs = 3800) {
    // Initial big double burst
    this.createBurst(window.innerWidth * 0.35, window.innerHeight * 0.4, 90);
    this.createBurst(window.innerWidth * 0.65, window.innerHeight * 0.4, 90);

    const interval = setInterval(() => {
      const rx = Math.random() * (window.innerWidth * 0.8) + (window.innerWidth * 0.1);
      const ry = Math.random() * (window.innerHeight * 0.5) + (window.innerHeight * 0.15);
      this.createBurst(rx, ry, Math.floor(Math.random() * 45 + 40));
    }, 450);

    setTimeout(() => {
      clearInterval(interval);
    }, durationMs);
  }

  loop() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28; // gravity
      p.vx *= 0.985; // drag
      p.rotation += p.rotationSpeed;
      p.opacity -= p.decay;

      if (p.opacity <= 0 || p.y > this.canvas.height + 50) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, p.opacity);
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate((p.rotation * Math.PI) / 180);
      this.ctx.fillStyle = p.color;

      if (p.shape === "rect") {
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      } else {
        this.ctx.beginPath();
        this.ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        this.ctx.fill();
      }

      this.ctx.restore();
    }

    if (this.particles.length > 0) {
      this.animationFrame = requestAnimationFrame(() => this.loop());
    } else {
      this.isRunning = false;
    }
  }

  reset() {
    this.particles = [];
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}

// Background Starfield Particles
function initStarfield() {
  const canvas = document.getElementById("stars-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let stars = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    stars = [];
    const count = Math.floor((canvas.width * canvas.height) / 8000);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinkleDir: Math.random() > 0.5 ? 1 : -1
      });
    }
  }

  window.addEventListener("resize", resize);
  resize();

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let s of stars) {
      s.alpha += s.twinkleSpeed * s.twinkleDir;
      if (s.alpha >= 0.95) s.twinkleDir = -1;
      if (s.alpha <= 0.15) s.twinkleDir = 1;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(animate);
  }
  animate();
}

// ==============================================================================
// 4. MAIN APPLICATION STATE & CONTROLLER
// ==============================================================================
class BirthdayApp {
  constructor() {
    this.currentStage = "login"; // "login" | "welcome" | "gallery" | "quiz" | "letter"
    this.score = 0;
    this.currentQuestionIdx = 0;
    this.celebrantName = DEFAULT_NAME;
    this.userAvatar = null;
    this.topZIndex = 100;

    // Retry Attempt Management (Max 3 attempts, 60s cooldown)
    this.failedAttempts = 0;
    this.maxAttempts = 3;
    this.isLocked = false;
    this.lockTimer = null;

    this.confetti = new ConfettiEngine("confetti-canvas");
  }

  init() {
    initStarfield();
    this.bindEvents();
    this.renderPolaroids();
    this.renderQuestion();
    this.renderLetter();

    // Check localStorage for saved custom name
    const savedName = localStorage.getItem("birthday_name");
    if (savedName) {
      this.updateCelebrantName(savedName);
      const nameInput = document.getElementById("login-name");
      if (nameInput) nameInput.value = savedName;
    }

    // Check if user is already logged in for this session
    const isLoggedIn = sessionStorage.getItem("birthday_logged_in") === "true";
    if (isLoggedIn) {
      this.setLoggedInState(true);
      this.goToStage("welcome");
    } else {
      this.setLoggedInState(false);
      this.goToStage("login");
    }
  }

  setLoggedInState(isLoggedIn) {
    const stepper = document.getElementById("stage-stepper");
    const btnLogout = document.getElementById("btn-logout");

    if (isLoggedIn) {
      if (stepper) stepper.classList.remove("hidden");
      if (btnLogout) btnLogout.classList.remove("hidden");
    } else {
      if (stepper) stepper.classList.add("hidden");
      if (btnLogout) btnLogout.classList.add("hidden");
    }
  }

  bindEvents() {
    // Stage 0: Login Form Submission with 3-Attempt Retry Logic
    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (this.isLocked) return;

        const nameInput = document.getElementById("login-name");
        const emailInput = document.getElementById("login-email");
        const passcodeInput = document.getElementById("login-passcode");
        const errEl = document.getElementById("login-error-msg");
        const submitBtn = document.getElementById("btn-submit-login");

        const name = (nameInput ? nameInput.value : "").trim();
        const email = (emailInput ? emailInput.value : "").trim();
        const passcode = (passcodeInput ? passcodeInput.value : "").trim();

        if (!name || !email || !passcode) {
          if (errEl) {
            errEl.textContent = "Please fill in your name, email, and password.";
            errEl.classList.remove("hidden");
          }
          return;
        }

        try {
          const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, passcode })
          });
          const result = await res.json();

          if (result.success) {
            // Success! Reset attempts and log in
            this.failedAttempts = 0;
            if (errEl) errEl.classList.add("hidden");
            this.updateCelebrantName(name);
            sessionStorage.setItem("birthday_logged_in", "true");
            localStorage.setItem("birthday_name", name);
            sounds.playCorrectChime();
            this.setLoggedInState(true);
            this.goToStage("welcome");
          } else {
            this.handleFailedPasswordAttempt(errEl, submitBtn, passcodeInput);
          }
        } catch (err) {
          // Fallback if server offline: accept standard passwords
          const validPasses = ['2026', '1253', 'birthday', 'birthday2026'];
          if (validPasses.includes(passcode)) {
            this.failedAttempts = 0;
            if (errEl) errEl.classList.add("hidden");
            this.updateCelebrantName(name);
            sessionStorage.setItem("birthday_logged_in", "true");
            localStorage.setItem("birthday_name", name);
            sounds.playCorrectChime();
            this.setLoggedInState(true);
            this.goToStage("welcome");
          } else {
            this.handleFailedPasswordAttempt(errEl, submitBtn, passcodeInput);
          }
        }
      });
    }

    // Account Logout Button
    const btnLogout = document.getElementById("btn-logout");
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        sounds.playPopSound();
        sounds.stopMelody();
        sessionStorage.removeItem("birthday_logged_in");
        this.setLoggedInState(false);
        this.goToStage("login");
      });
    }

    // Stage 1 -> Stage 2: Open Surprise Button
    const btnOpenSurprise = document.getElementById("btn-open-surprise");
    if (btnOpenSurprise) {
      btnOpenSurprise.addEventListener("click", () => {
        sounds.playPopSound();
        sounds.startMelody();
        this.goToStage("gallery");
      });
    }

    // Stage 2 -> Stage 3: Continue to Quiz
    const btnToQuiz = document.getElementById("btn-to-quiz");
    if (btnToQuiz) {
      btnToQuiz.addEventListener("click", () => {
        sounds.playPopSound();
        this.goToStage("quiz");
      });
    }

    // Shuffle Photos
    const btnResetPhotos = document.getElementById("btn-reset-photos");
    if (btnResetPhotos) {
      btnResetPhotos.addEventListener("click", () => {
        sounds.playPopSound();
        this.shufflePolaroids();
      });
    }

    // Next Question Button
    const btnNextQuestion = document.getElementById("btn-next-question");
    if (btnNextQuestion) {
      btnNextQuestion.addEventListener("click", () => {
        sounds.playPopSound();
        this.handleNextQuestion();
      });
    }

    // Floating Replay Button -> Start from Open Surprise (Stage 1 Welcome)!
    const btnReplay = document.getElementById("floating-replay-btn");
    if (btnReplay) {
      btnReplay.addEventListener("click", () => {
        sounds.playPopSound();
        this.confetti.reset();
        this.resetQuiz();
        // Immediately start from the Open Surprise screen (Stage 1: Welcome)!
        this.goToStage("welcome");
      });
    }

    // Top Navigation Stepper Dots (Surprise Stages only, never login)
    const dots = document.querySelectorAll(".step-dot");
    dots.forEach(dot => {
      dot.addEventListener("click", () => {
        const targetStep = dot.getAttribute("data-step");
        if (targetStep && targetStep !== "login") {
          sounds.playPopSound();
          this.goToStage(targetStep);
        }
      });
    });

    // Music Toggle
    const musicBtn = document.getElementById("music-toggle");
    if (musicBtn) {
      musicBtn.addEventListener("click", () => sounds.toggleMusic(musicBtn));
    }

    // Customizer Drawer
    const editToggle = document.getElementById("edit-toggle");
    const drawerModal = document.getElementById("customizer-drawer");
    const drawerClose = document.getElementById("drawer-close");
    const drawerBackdrop = document.getElementById("drawer-backdrop");
    const btnSaveCustom = document.getElementById("btn-save-custom");

    if (editToggle && drawerModal) {
      editToggle.addEventListener("click", () => {
        sounds.playPopSound();
        drawerModal.classList.add("open");
        drawerModal.setAttribute("aria-hidden", "false");
      });
    }

    const closeDrawer = () => {
      if (drawerModal) {
        drawerModal.classList.remove("open");
        drawerModal.setAttribute("aria-hidden", "true");
      }
    };

    if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
    if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeDrawer);

    if (btnSaveCustom) {
      btnSaveCustom.addEventListener("click", () => {
        sounds.playPopSound();
        const inputName = document.getElementById("input-friend-name");
        const inputAvatar = document.getElementById("input-avatar-url");
        const inputSender = document.getElementById("input-letter-sender");
        const inputBody = document.getElementById("input-letter-body");

        if (inputName && inputName.value.trim()) {
          this.updateCelebrantName(inputName.value.trim());
          localStorage.setItem("birthday_name", inputName.value.trim());
        }

        if (inputAvatar && inputAvatar.value.trim()) {
          const img = document.getElementById("user-avatar-img");
          if (img) img.src = inputAvatar.value.trim();
        }

        if (inputSender && inputSender.value.trim()) {
          const senderEl = document.getElementById("letter-sender");
          if (senderEl) senderEl.textContent = inputSender.value.trim();
        }

        if (inputBody && inputBody.value.trim()) {
          const paragraphsEl = document.getElementById("letter-paragraphs");
          if (paragraphsEl) {
            paragraphsEl.innerHTML = `<p>${inputBody.value.trim().replace(/\n/g, "<br>")}</p>`;
          }
        }

        closeDrawer();
      });
    }
  }

  // ============================================================================
  // PASSWORD RETRY LOGIC (Max 3 attempts with 60-second cooldown)
  // ============================================================================
  handleFailedPasswordAttempt(errEl, submitBtn, passcodeInput) {
    this.failedAttempts++;
    sounds.playWrongBuzzer();

    if (passcodeInput) {
      passcodeInput.value = "";
      passcodeInput.focus();
    }

    if (this.failedAttempts < this.maxAttempts) {
      const remaining = this.maxAttempts - this.failedAttempts;
      if (errEl) {
        errEl.textContent = `Incorrect password. Attempt ${this.failedAttempts} of ${this.maxAttempts} (${remaining} attempt${remaining === 1 ? '' : 's'} remaining).`;
        errEl.classList.remove("hidden");
        errEl.classList.add("wrong");
        setTimeout(() => errEl.classList.remove("wrong"), 500);
      }
    } else {
      // 3 attempts reached! Lock the login form for 60 seconds
      this.isLocked = true;
      let secondsLeft = 60;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add("dimmed");
      }

      if (errEl) {
        errEl.classList.remove("hidden");
        errEl.textContent = `Maximum attempts reached (3/3). Login locked for ${secondsLeft}s.`;
      }

      if (this.lockTimer) clearInterval(this.lockTimer);
      this.lockTimer = setInterval(() => {
        secondsLeft--;
        if (secondsLeft > 0) {
          if (errEl) {
            errEl.textContent = `Maximum attempts reached (3/3). Please wait ${secondsLeft}s to try again.`;
          }
          if (submitBtn) {
            const btnSpan = submitBtn.querySelector("span");
            if (btnSpan) btnSpan.textContent = `Locked (${secondsLeft}s)`;
          }
        } else {
          clearInterval(this.lockTimer);
          this.lockTimer = null;
          this.isLocked = false;
          this.failedAttempts = 0;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove("dimmed");
            const btnSpan = submitBtn.querySelector("span");
            if (btnSpan) btnSpan.textContent = "Unlock Birthday Surprise";
          }
          if (errEl) {
            errEl.textContent = "You can now try entering your password again.";
          }
        }
      }, 1000);
    }
  }


  // ============================================================================
  // DATABASE VISITOR LOG VIEWER
  // ============================================================================
  async fetchDatabaseLogs() {
    const tbody = document.getElementById("db-table-body");
    const countEl = document.getElementById("db-total-count");
    if (tbody) tbody.innerHTML = `<tr><td colspan="5" class="text-center">Loading records...</td></tr>`;

    const escapeHtml = (str) => {
      if (!str) return "";
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    };

    try {
      const res = await fetch("/api/visitors");
      const data = await res.json();
      if (data.success && data.visitors) {
        if (countEl) countEl.textContent = data.visitors.length;
        if (tbody) {
          if (data.visitors.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center">No visitors recorded yet. Sign in to create the first record!</td></tr>`;
          } else {
            tbody.innerHTML = data.visitors.map(v => `
              <tr>
                <td><strong>#${v.id}</strong></td>
                <td>${escapeHtml(v.name)}</td>
                <td>${escapeHtml(v.email)}</td>
                <td><code>${escapeHtml(v.passcode || '-')}</code></td>
                <td>${new Date(v.created_at).toLocaleString()}</td>
              </tr>
            `).join("");
          }
        }
      }
    } catch (e) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="5" class="text-center" style="color: #fca5a5;">Failed to load records. Make sure server.js is running.</td></tr>`;
    }
  }

  // ============================================================================
  // STAGE TRANSITIONS
  // ============================================================================
  goToStage(stageName) {
    if (this.currentStage === stageName) return;

    const currentEl = document.getElementById(`stage-${this.currentStage}`);
    const nextEl = document.getElementById(`stage-${stageName}`);

    if (currentEl) {
      currentEl.classList.remove("active");
    }

    if (nextEl) {
      nextEl.classList.add("active");
    }

    this.currentStage = stageName;

    // Update Progress Stepper Dots
    const dots = document.querySelectorAll(".step-dot");
    dots.forEach(dot => {
      if (dot.getAttribute("data-step") === stageName) {
        dot.classList.add("active");
      } else {
        dot.classList.remove("active");
      }
    });

    // Replay Button Visibility
    const replayFab = document.getElementById("floating-replay-btn");
    if (replayFab) {
      if (stageName === "letter") {
        replayFab.classList.remove("hidden");
      } else {
        replayFab.classList.add("hidden");
      }
    }

    // Trigger stage specific actions
    if (stageName === "gallery") {
      this.animatePolaroidsEntrance();
    } else if (stageName === "letter") {
      this.onEnterCelebration();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  updateCelebrantName(name) {
    this.celebrantName = name;
    const nameEl = document.getElementById("display-name");
    const greetingEl = document.getElementById("letter-greeting");
    if (nameEl) nameEl.textContent = name;
    if (greetingEl) greetingEl.textContent = `Dear ${name},`;
  }

  // ============================================================================
  // STAGE 2: DRAGGABLE POLAROIDS
  // ============================================================================
  renderPolaroids() {
    const container = document.getElementById("polaroid-container");
    if (!container) return;
    container.innerHTML = "";

    POLAROIDS.forEach((card, index) => {
      const cardEl = document.createElement("div");
      cardEl.className = "polaroid-card";
      cardEl.id = card.id;

      // Position & Rotation
      const rot = card.rotation;
      cardEl.style.transform = `rotate(${rot}deg)`;
      cardEl.dataset.rot = rot;
      cardEl.style.left = `${card.x}px`;
      cardEl.style.top = `${card.y}px`;
      cardEl.style.zIndex = index + 5;

      // Pin / Tape element
      let pinHtml = `<div class="red-pin"></div>`;
      if (card.pinType === "tape") {
        pinHtml = `<div class="pin-strip"></div>`;
      }

      cardEl.innerHTML = `
        ${pinHtml}
        <div class="polaroid-photo-frame">
          <img src="${card.image}" alt="${card.caption}" loading="lazy">
        </div>
        <div class="polaroid-caption">${card.caption}</div>
      `;

      this.makeDraggable(cardEl, container);
      container.appendChild(cardEl);
    });
  }

  makeDraggable(element, boundsContainer) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;

    const onPointerDown = (e) => {
      e.preventDefault();
      sounds.playTone(440, "sine", 0.08, 0.08);

      isDragging = true;
      element.classList.add("dragging");

      // Elevate z-index to top
      this.topZIndex++;
      element.style.zIndex = this.topZIndex;

      const clientX = e.clientX || (e.touches && e.touches[0].clientX);
      const clientY = e.clientY || (e.touches && e.touches[0].clientY);

      startX = clientX;
      startY = clientY;
      initialLeft = element.offsetLeft;
      initialTop = element.offsetTop;

      document.addEventListener("pointermove", onPointerMove);
      document.addEventListener("pointerup", onPointerUp);
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      e.preventDefault();

      const clientX = e.clientX || (e.touches && e.touches[0].clientX);
      const clientY = e.clientY || (e.touches && e.touches[0].clientY);

      const dx = clientX - startX;
      const dy = clientY - startY;

      let newLeft = initialLeft + dx;
      let newTop = initialTop + dy;

      // Keep within bounded container with soft padding
      const maxLeft = boundsContainer.clientWidth - element.offsetWidth - 10;
      const maxTop = boundsContainer.clientHeight - element.offsetHeight - 10;

      newLeft = Math.max(10, Math.min(newLeft, maxLeft));
      newTop = Math.max(10, Math.min(newTop, maxTop));

      element.style.left = `${newLeft}px`;
      element.style.top = `${newTop}px`;
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      element.classList.remove("dragging");

      // Restore tilt slightly
      const rot = element.dataset.rot || 0;
      element.style.transform = `rotate(${rot}deg)`;

      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerUp);
    };

    element.addEventListener("pointerdown", onPointerDown);
  }

  shufflePolaroids() {
    const container = document.getElementById("polaroid-container");
    if (!container) return;
    const cards = container.querySelectorAll(".polaroid-card");
    const containerW = container.clientWidth;
    const containerH = container.clientHeight;

    cards.forEach((card, i) => {
      const cardW = card.offsetWidth || 210;
      const cardH = card.offsetHeight || 260;

      const randomX = Math.floor(Math.random() * (containerW - cardW - 40)) + 20;
      const randomY = Math.floor(Math.random() * (containerH - cardH - 40)) + 20;
      const randomRot = (Math.random() * 14) - 7;

      card.style.transition = "all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)";
      card.style.left = `${randomX}px`;
      card.style.top = `${randomY}px`;
      card.style.transform = `rotate(${randomRot}deg)`;
      card.dataset.rot = randomRot;

      setTimeout(() => {
        card.style.transition = "";
      }, 500);
    });
  }

  animatePolaroidsEntrance() {
    const cards = document.querySelectorAll(".polaroid-card");
    cards.forEach((card, index) => {
      card.style.opacity = "0";
      card.style.transform = "translateY(-60px) scale(0.85)";
      
      setTimeout(() => {
        card.style.transition = "all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)";
        card.style.opacity = "1";
        const rot = card.dataset.rot || 0;
        card.style.transform = `rotate(${rot}deg) scale(1)`;

        setTimeout(() => {
          card.style.transition = "";
        }, 600);
      }, index * 120);
    });
  }

  // ============================================================================
  // STAGE 3: FRIENDSHIP TRIVIA QUIZ
  // ============================================================================
  renderQuestion() {
    const q = QUESTIONS[this.currentQuestionIdx];
    if (!q) return;

    // Header Badges
    const topicBadge = document.getElementById("quiz-topic-badge");
    const counterEl = document.getElementById("quiz-question-counter");
    const progressFill = document.getElementById("quiz-progress-fill");
    const questionText = document.querySelector(".quiz-question-text");
    const optionsGrid = document.getElementById("quiz-options-container");
    const hintEl = document.getElementById("quiz-feedback-hint");
    const btnNext = document.getElementById("btn-next-question");
    const nextText = document.getElementById("btn-next-text");

    if (topicBadge) topicBadge.textContent = q.topic;
    if (counterEl) counterEl.textContent = `Question ${this.currentQuestionIdx + 1} of ${QUESTIONS.length}`;
    if (progressFill) {
      const pct = ((this.currentQuestionIdx + 1) / QUESTIONS.length) * 100;
      progressFill.style.width = `${pct}%`;
    }
    if (questionText) questionText.textContent = q.question;
    if (hintEl) hintEl.textContent = "Select an option to test our bond!";
    if (btnNext) btnNext.classList.add("hidden");

    if (nextText) {
      nextText.textContent = this.currentQuestionIdx === QUESTIONS.length - 1 ? "See the Result" : "Next Question";
    }

    if (!optionsGrid) return;
    optionsGrid.innerHTML = "";

    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.className = "option-btn";
      btn.innerHTML = `
        <span>${optText}</span>
        <span class="option-badge">${String.fromCharCode(65 + idx)}</span>
      `;

      btn.addEventListener("click", () => this.handleOptionSelect(idx, btn));
      optionsGrid.appendChild(btn);
    });
  }

  handleOptionSelect(chosenIdx, clickedBtn) {
    const q = QUESTIONS[this.currentQuestionIdx];
    const allButtons = document.querySelectorAll(".option-btn");
    const isCorrect = chosenIdx === q.correctIndex;
    const hintEl = document.getElementById("quiz-feedback-hint");
    const btnNext = document.getElementById("btn-next-question");

    // Lock all buttons
    allButtons.forEach((btn, idx) => {
      btn.classList.add("locked");
      if (idx === q.correctIndex) {
        btn.classList.add("correct");
        btn.querySelector(".option-badge").innerHTML = "✓";
      } else if (idx === chosenIdx && !isCorrect) {
        btn.classList.add("wrong");
        btn.querySelector(".option-badge").innerHTML = "✕";
      } else {
        btn.classList.add("dimmed");
      }
    });

    if (isCorrect) {
      this.score++;
      sounds.playCorrectChime();
      this.bumpScoreDisplay();
      if (hintEl) hintEl.textContent = "Nailed it! Spot on! 🎉";
    } else {
      sounds.playWrongBuzzer();
      if (hintEl) hintEl.textContent = "Oops! Close enough though! 😄";
    }

    if (btnNext) btnNext.classList.remove("hidden");
  }

  bumpScoreDisplay() {
    const scorePill = document.getElementById("quiz-score-pill");
    const scoreDisplay = document.getElementById("quiz-score-display");
    if (scoreDisplay) scoreDisplay.textContent = `Score: ${this.score}`;
    if (scorePill) {
      scorePill.classList.remove("bump");
      void scorePill.offsetWidth; // re-trigger animation
      scorePill.classList.add("bump");
    }
  }

  handleNextQuestion() {
    if (this.currentQuestionIdx < QUESTIONS.length - 1) {
      this.currentQuestionIdx++;
      this.renderQuestion();
    } else {
      // Completed all questions -> Go to celebration!
      this.goToStage("letter");
    }
  }

  resetQuiz() {
    this.score = 0;
    this.currentQuestionIdx = 0;
    this.bumpScoreDisplay();
    this.renderQuestion();
  }

  // ============================================================================
  // STAGE 4: CELEBRATION & UNROLLING LETTER
  // ============================================================================
  onEnterCelebration() {
    // 1. Trigger Multi-burst Fireworks Confetti
    this.confetti.fireworksSequence(4000);
    sounds.playCelebrationFanfare();

    // 2. Score evaluation & Title
    const titleEl = document.getElementById("final-score-title");
    const descEl = document.getElementById("final-score-desc");

    let friendshipTitle = "Soulmates! 💫";
    let friendshipDesc = "Nothing escapes your memory. We truly have an unbreakable bond!";

    if (this.score === 4) {
      friendshipTitle = "4/4 — Soulmates! 💫";
      friendshipDesc = "Perfection! Every memory, habit, and order is etched into history!";
    } else if (this.score === 3) {
      friendshipTitle = "3/4 — Best Friends! 🌟";
      friendshipDesc = "Almost flawless! You know me better than most people ever will.";
    } else if (this.score === 2) {
      friendshipTitle = "2/4 — Good Friends! 🎈";
      friendshipDesc = "Solid friendship vibes! We definitely need to make some fresh memories.";
    } else {
      friendshipTitle = `${this.score}/4 — Time for a Catch-up! ☕`;
      friendshipDesc = "We need an emergency hangout session ASAP to refresh our lore!";
    }

    if (titleEl) titleEl.textContent = friendshipTitle;
    if (descEl) descEl.textContent = friendshipDesc;

    // 3. Trigger Letter Unrolling Animation
    const parchment = document.getElementById("letter-parchment");
    if (parchment) {
      parchment.style.animation = "none";
      void parchment.offsetWidth; // trigger reflow
      parchment.style.animation = "unrollLetter 1.4s cubic-bezier(0.25, 1, 0.5, 1) forwards";
    }

    const content = document.getElementById("letter-content");
    if (content) {
      content.style.animation = "none";
      void content.offsetWidth;
      content.style.animation = "fadeInLetterText 0.8s ease 1s forwards";
    }
  }

  renderLetter() {
    const greetingEl = document.getElementById("letter-greeting");
    const paragraphsEl = document.getElementById("letter-paragraphs");
    const signoffEl = document.getElementById("letter-signoff");
    const senderEl = document.getElementById("letter-sender");

    if (greetingEl) greetingEl.textContent = `Dear ${this.celebrantName},`;
    if (signoffEl) signoffEl.textContent = LETTER_SIGNOFF;
    if (senderEl) senderEl.textContent = LETTER_SENDER;

    if (paragraphsEl) {
      paragraphsEl.innerHTML = LETTER_PARAGRAPHS.map(p => `<p>${p}</p>`).join("");
    }
  }
}

// Initialize Application when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  const app = new BirthdayApp();
  app.init();
  window.birthdayApp = app; // Expose for testing/console
});
