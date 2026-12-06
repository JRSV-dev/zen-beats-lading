// ============================================================================
// BEAT STORE & PORTFÓLIO — APP.JS
// Carrega config.json + beats/beats.json (com fallback local) e opera em USD
// ============================================================================

let PRODUCER_CONFIG = FALLBACK_CONFIG.producer;
let YOUTUBE_SYNC = FALLBACK_CONFIG.youtubeSync;
let LICENSES = FALLBACK_CONFIG.licenses;
let BEATS = FALLBACK_BEATS;
let ytApiReady = false;

window.onYouTubeIframeAPIReady = function () {
  ytApiReady = true;
};

const state = {
  search: "",
  genre: "All",
  bpmRange: "all",
  sortBy: "featured",
  currentBeatId: null,
  isPlaying: false,
  volume: 0.8,
  modalBeatId: null,
  modalLicenseId: "padrao"
};

// ============================================================================
// CARREGAMENTO DOS ARQUIVOS JSON DE CONFIGURAÇÃO + YOUTUBE CHANNEL SYNC
// ============================================================================
function extractYouTubeId(input) {
  if (!input) return "";
  if (/^[a-zA-Z0-9_-]{11}$/.test(input.trim())) return input.trim();
  const match = input.match(/(?:v=|youtu\.be\/|youtube\.com\/(?:embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : "";
}

function parseBeatFromYouTubeTitle(rawTitle) {
  let clean = rawTitle.replace(/\[.*?\]|\(.*?\)/g, " ").trim();

  // Extrai BPM (ex: 140 BPM, 140BPM, 120PM)
  let bpm = 130;
  const bpmMatch = rawTitle.match(/(\d{2,3})\s*(?:BPM|PM)\b/i);
  if (bpmMatch) {
    bpm = Number(bpmMatch[1]);
    clean = clean.replace(bpmMatch[0], " ");
  }

  // Extrai nota musical (ex: F#m, Em, Cm, Dm, Am, Bb, G, F)
  let key = "—";
  const keyMatch = rawTitle.match(/(?:^|[\s\-_|([])([A-G](?:#|b)?m?)(?=$|[\s\-_|)\]]|\d)/);
  if (keyMatch) {
    key = keyMatch[1];
  }

  // Limpa sufixos comuns de YouTube type beat
  clean = clean
    .replace(/\b(?:free|type beat|beat|prod\.?\s*by\s*zen|prod\.?\s*zen|instrumental)\b/gi, " ")
    .replace(/[|\-_/]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  const lower = rawTitle.toLowerCase();
  let genre = "Trap";
  if (lower.includes("drill")) genre = "Drill";
  else if (lower.includes("r&b") || lower.includes("rnb")) genre = "R&B";
  else if (lower.includes("boom bap") || lower.includes("boombap")) genre = "Boom Bap";
  else if (lower.includes("afro") || lower.includes("funk")) genre = "Afro / Funk";

  return {
    title: clean || rawTitle.slice(0, 32),
    bpm,
    key,
    genre
  };
}

async function fetchYouTubeChannelBeats(ytConfig) {
  if (!ytConfig || !ytConfig.enabled || !ytConfig.apiKey) return null;

  const key = ytConfig.apiKey.trim();
  let uploadsPlaylistId = "";
  let channelId = (ytConfig.channelId || "").trim();

  // Resolve Channel ID via @handle se channelId não foi informado
  if (!channelId && ytConfig.channelHandle) {
    const handle = ytConfig.channelHandle.replace(/^@/, "");
    const chRes = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&forHandle=${encodeURIComponent(handle)}&key=${encodeURIComponent(key)}`
    );
    if (chRes.ok) {
      const chData = await chRes.json();
      const item = chData.items && chData.items[0];
      if (item) {
        channelId = item.id;
        uploadsPlaylistId = item.contentDetails?.relatedPlaylists?.uploads || "";
      }
    }
  } else if (channelId) {
    const chRes = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${encodeURIComponent(channelId)}&key=${encodeURIComponent(key)}`
    );
    if (chRes.ok) {
      const chData = await chRes.json();
      uploadsPlaylistId = chData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads || "";
    }
  }

  if (!uploadsPlaylistId) return null;

  const maxResults = ytConfig.maxResults || 25;
  const plRes = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=${maxResults}&playlistId=${encodeURIComponent(uploadsPlaylistId)}&key=${encodeURIComponent(key)}`
  );
  if (!plRes.ok) return null;

  const plData = await plRes.json();
  const items = plData.items || [];

  return items
    .filter((it) => it.contentDetails?.videoId)
    .map((it, idx) => {
      const videoId = it.contentDetails.videoId;
      const rawTitle = it.snippet?.title || `Beat ${idx + 1}`;
      const parsed = parseBeatFromYouTubeTitle(rawTitle);
      const thumb =
        it.snippet?.thumbnails?.maxres?.url ||
        it.snippet?.thumbnails?.high?.url ||
        it.snippet?.thumbnails?.medium?.url ||
        "";

      return {
        id: `yt-${videoId}`,
        title: parsed.title,
        genre: parsed.genre,
        bpm: parsed.bpm,
        key: parsed.key,
        duration: "—",
        mood: "YouTube Release",
        tags: [parsed.genre, `${parsed.bpm} BPM`, parsed.key !== "—" ? parsed.key : "Beat"].filter(Boolean),
        coverGradient: ["#ff5a1f", "#181818"],
        thumbnail: thumb,
        youtubeId: videoId,
        exclusiveSold: false,
        featured: idx === 0
      };
    });
}

async function loadExternalConfigs() {
  if (window.location.protocol === "file:") {
    // Em file:// o navegador bloqueia fetch() por CORS; usa beats-data.js direto sem gerar erro.
    return;
  }

  try {
    const [configRes, beatsRes] = await Promise.all([
      fetch("config.json", { cache: "no-store" }),
      fetch("beats/beats.json", { cache: "no-store" })
    ]);

    if (configRes.ok) {
      const cfg = await configRes.json();
      if (cfg.producer) PRODUCER_CONFIG = cfg.producer;
      if (cfg.youtubeSync) YOUTUBE_SYNC = cfg.youtubeSync;
      if (Array.isArray(cfg.licenses) && cfg.licenses.length > 0) LICENSES = cfg.licenses;
    }

    // Se houver API Key do YouTube configurada, puxa automaticamente do canal @ZenOnTheBeat1
    const ytBeats = await fetchYouTubeChannelBeats(YOUTUBE_SYNC).catch(() => null);
    if (ytBeats && ytBeats.length > 0) {
      BEATS = ytBeats;
      return;
    }

    if (beatsRes.ok) {
      const beatsJson = await beatsRes.json();
      if (Array.isArray(beatsJson) && beatsJson.length > 0) BEATS = beatsJson;
    }
  } catch (err) {
    console.info("Using local fallback configuration.");
  }
}

// ============================================================================
// MOTOR DE ÁUDIO HÍBRIDO (ARQUIVO NA PASTA beats/ + SINTETIZADOR DEMO)
// ============================================================================
function encodeMediaPath(path) {
  if (!path) return "";
  return encodeURI(path).replace(/#/g, "%23");
}

class BeatPlayerEngine {
  constructor() {
    this.videoEl = null;
    this.ytWrapperEl = null;
    this.ytPlayer = null;
    this.ytTimer = null;
    this.audio = new Audio();
    this.audio.volume = state.volume;
    this.mode = "idle"; // "youtube" | "video" | "audio" | "synth" | "idle"
    this.audioCtx = null;
    this.synthTimer = null;
    this.progressTimer = null;
    this.step = 0;
    this.synthElapsed = 0;
    this.synthDuration = 30;
    this.onEndedCallback = null;
    this.onProgressCallback = null;
    this.onDurationCallback = null;

    this.audio.addEventListener("timeupdate", () => {
      if (this.mode === "audio" && this.onProgressCallback) {
        const dur = this.audio.duration || 1;
        this.onProgressCallback(this.audio.currentTime, dur);
      }
    });

    this.audio.addEventListener("ended", () => {
      if (this.mode === "audio" && this.onEndedCallback) {
        this.onEndedCallback();
      }
    });
  }

  attachMediaElements(videoEl, ytWrapperEl) {
    this.videoEl = videoEl;
    this.ytWrapperEl = ytWrapperEl;
    this.videoEl.volume = state.volume;

    this.videoEl.addEventListener("timeupdate", () => {
      if (this.mode === "video" && this.onProgressCallback) {
        const dur = this.videoEl.duration || 1;
        this.onProgressCallback(this.videoEl.currentTime, dur);
      }
    });

    this.videoEl.addEventListener("loadedmetadata", () => {
      if (this.mode === "video" && this.onDurationCallback && this.videoEl.duration) {
        this.onDurationCallback(this.videoEl.duration);
      }
    });

    this.videoEl.addEventListener("ended", () => {
      if (this.mode === "video" && this.onEndedCallback) {
        this.onEndedCallback();
      }
    });
  }

  setVolume(vol) {
    state.volume = vol;
    this.audio.volume = vol;
    if (this.videoEl) this.videoEl.volume = vol;
    if (this.ytPlayer && typeof this.ytPlayer.setVolume === "function") {
      this.ytPlayer.setVolume(Math.round(vol * 100));
    }
  }

  playYouTube(videoId) {
    return new Promise((resolve, reject) => {
      if (window.location.protocol === "file:") {
        showToast("Open via abrir-site.bat (http://localhost:3000) to play YouTube videos.");
        reject(new Error("YouTube embed requires http:// or https://"));
        return;
      }
      if (!window.YT || !window.YT.Player || (!ytApiReady && !window.YT.loaded)) {
        reject(new Error("YouTube API not ready"));
        return;
      }
      if (this.ytWrapperEl) this.ytWrapperEl.classList.remove("hidden");

      const startProgressLoop = () => {
        clearInterval(this.ytTimer);
        this.ytTimer = setInterval(() => {
          if (this.mode !== "youtube" || !this.ytPlayer) return;
          const cur = this.ytPlayer.getCurrentTime?.() || 0;
          const dur = this.ytPlayer.getDuration?.() || 0;
          if (dur > 0 && this.onDurationCallback) this.onDurationCallback(dur);
          if (this.onProgressCallback) this.onProgressCallback(cur, dur || 1);
        }, 250);
      };

      if (this.ytPlayer && typeof this.ytPlayer.loadVideoById === "function") {
        this.ytPlayer.loadVideoById(videoId);
        this.ytPlayer.setVolume(Math.round(state.volume * 100));
        this.mode = "youtube";
        startProgressLoop();
        resolve("youtube");
        return;
      }

      this.ytPlayer = new window.YT.Player("yt-player-frame", {
        videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          origin: window.location.origin
        },
        events: {
          onReady: (e) => {
            e.target.setVolume(Math.round(state.volume * 100));
            e.target.playVideo();
            this.mode = "youtube";
            startProgressLoop();
            resolve("youtube");
          },
          onStateChange: (e) => {
            if (e.data === window.YT.PlayerState.ENDED && this.onEndedCallback) {
              this.onEndedCallback();
            }
          },
          onError: () => {
            reject(new Error("YouTube playback error"));
          }
        }
      });
    });
  }

  async playBeat(beat) {
    this.stop();
    this.synthElapsed = 0;
    this.step = 0;

    const ytId = extractYouTubeId(beat.youtubeId || beat.youtubeUrl);
    if (ytId) {
      try {
        return await this.playYouTube(ytId);
      } catch (err) {
        if (this.ytWrapperEl) this.ytWrapperEl.classList.add("hidden");
      }
    }

    if (beat.videoFile && this.videoEl) {
      try {
        this.videoEl.src = encodeMediaPath(beat.videoFile);
        this.videoEl.classList.remove("hidden");
        await this.videoEl.play();
        this.mode = "video";
        return "video";
      } catch (err) {
        this.videoEl.classList.add("hidden");
      }
    }

    const audioSrc = beat.audioFile || beat.audioUrl;
    if (audioSrc) {
      try {
        this.audio.src = encodeMediaPath(audioSrc);
        await this.audio.play();
        this.mode = "audio";
        return "audio";
      } catch (err) {
        // Fallback to demo synth
      }
    }

    this.startSynth(beat);
    this.mode = "synth";
    return "synth";
  }

  pause() {
    if (this.mode === "youtube" && this.ytPlayer?.pauseVideo) {
      this.ytPlayer.pauseVideo();
    } else if (this.mode === "video" && this.videoEl) {
      this.videoEl.pause();
    } else if (this.mode === "audio") {
      this.audio.pause();
    } else if (this.mode === "synth") {
      this.stopSynthTimers();
    }
  }

  resume(beat) {
    if (this.mode === "youtube" && this.ytPlayer?.playVideo) {
      this.ytPlayer.playVideo();
    } else if (this.mode === "video" && this.videoEl) {
      this.videoEl.play().catch(() => {});
    } else if (this.mode === "audio") {
      this.audio.play().catch(() => {});
    } else if (this.mode === "synth") {
      this.startSynth(beat, true);
    }
  }

  stop() {
    clearInterval(this.ytTimer);
    if (this.ytPlayer?.stopVideo) {
      try { this.ytPlayer.stopVideo(); } catch {}
    }
    if (this.ytWrapperEl) this.ytWrapperEl.classList.add("hidden");

    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.currentTime = 0;
      this.videoEl.classList.add("hidden");
    }
    this.audio.pause();
    this.audio.currentTime = 0;
    this.stopSynthTimers();
    this.mode = "idle";
  }

  seek(percent) {
    if (this.mode === "youtube" && this.ytPlayer?.getDuration) {
      const dur = this.ytPlayer.getDuration();
      if (dur > 0) this.ytPlayer.seekTo((percent / 100) * dur, true);
    } else if (this.mode === "video" && this.videoEl && this.videoEl.duration) {
      this.videoEl.currentTime = (percent / 100) * this.videoEl.duration;
    } else if (this.mode === "audio" && this.audio.duration) {
      this.audio.currentTime = (percent / 100) * this.audio.duration;
    } else if (this.mode === "synth") {
      this.synthElapsed = (percent / 100) * this.synthDuration;
      if (this.onProgressCallback) {
        this.onProgressCallback(this.synthElapsed, this.synthDuration);
      }
    }
  }

  stopSynthTimers() {
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.progressTimer) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  startSynth(beat, isResume = false) {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }
    if (!isResume) {
      this.synthElapsed = 0;
      this.step = 0;
    }

    const sixteenthMs = (60 / beat.bpm / 4) * 1000;
    const preset = beat.synthPreset || { baseFreq: 55, style: "trap" };

    this.synthTimer = setInterval(() => {
      const now = this.audioCtx.currentTime;
      const s = this.step % 16;

      if (s === 0 || s === 6 || (preset.style === "trap" && s === 10) || (preset.style === "afro" && (s === 3 || s === 10))) {
        this.triggerKick(now);
      }
      if (s === 4 || s === 12) {
        this.triggerSnare(now);
      }
      if (s % 2 === 0 || (preset.style === "trap" && (s === 7 || s === 15))) {
        this.triggerHat(now);
      }
      if (s === 0 || s === 6 || s === 10) {
        const freq = s === 10 ? preset.baseFreq * 1.189 : preset.baseFreq;
        this.triggerBass(now, freq);
      }

      this.step++;
    }, sixteenthMs);

    this.progressTimer = setInterval(() => {
      this.synthElapsed += 0.25;
      if (this.onProgressCallback) {
        this.onProgressCallback(this.synthElapsed, this.synthDuration);
      }
      if (this.synthElapsed >= this.synthDuration) {
        this.stopSynthTimers();
        if (this.onEndedCallback) this.onEndedCallback();
      }
    }, 250);
  }

  triggerKick(time) {
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);
    gain.gain.setValueAtTime(0.55 * state.volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(gain).connect(this.audioCtx.destination);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  triggerSnare(time) {
    const bufferSize = this.audioCtx.sampleRate * 0.12;
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.audioCtx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1100;

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.26 * state.volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    noise.connect(filter).connect(gain).connect(this.audioCtx.destination);
    noise.start(time);
  }

  triggerHat(time) {
    const bufferSize = this.audioCtx.sampleRate * 0.04;
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.audioCtx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6500;

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.09 * state.volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    noise.connect(filter).connect(gain).connect(this.audioCtx.destination);
    noise.start(time);
  }

  triggerBass(time, freq) {
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.28 * state.volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
    osc.connect(gain).connect(this.audioCtx.destination);
    osc.start(time);
    osc.stop(time + 0.36);
  }
}

const player = new BeatPlayerEngine();

// ============================================================================
// UTILITÁRIOS
// ============================================================================
function formatTime(sec) {
  if (!sec || Number.isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function formatDateUS(isoDate) {
  if (!isoDate) {
    const now = new Date();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const y = now.getFullYear();
    return `${m}/${d}/${y}`;
  }
  const [y, m, d] = isoDate.split("-");
  return `${m}/${d}/${y}`;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

function getBeatById(id) {
  return BEATS.find((b) => b.id === id) || BEATS[0];
}

function getLicenseById(id) {
  return LICENSES.find((l) => l.id === id) || LICENSES[1] || LICENSES[0];
}

function getFilteredBeats() {
  const q = state.search.trim().toLowerCase();
  const filtered = BEATS.filter((beat) => {
    const tags = Array.isArray(beat.tags) ? beat.tags : [];
    const matchesSearch =
      !q ||
      beat.title.toLowerCase().includes(q) ||
      beat.genre.toLowerCase().includes(q) ||
      (beat.mood || "").toLowerCase().includes(q) ||
      tags.some((t) => t.toLowerCase().includes(q));

    const matchesGenre = state.genre === "All" || beat.genre === state.genre;

    let matchesBpm = true;
    if (state.bpmRange === "slow") matchesBpm = beat.bpm <= 100;
    else if (state.bpmRange === "mid") matchesBpm = beat.bpm > 100 && beat.bpm <= 135;
    else if (state.bpmRange === "fast") matchesBpm = beat.bpm >= 136;

    return matchesSearch && matchesGenre && matchesBpm;
  });

  filtered.sort((a, b) => {
    if (state.sortBy === "bpm-asc") return a.bpm - b.bpm;
    if (state.sortBy === "bpm-desc") return b.bpm - a.bpm;
    if (state.sortBy === "name") return a.title.localeCompare(b.title);
    return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
  });

  return filtered;
}

// ============================================================================
// RENDERIZAÇÃO DE PRODUTOR, HERO E RODAPÉ
// ============================================================================
function renderProducerInfo() {
  document.getElementById("nav-producer-name").textContent = PRODUCER_CONFIG.artistName;
  document.getElementById("footer-producer-name").textContent = PRODUCER_CONFIG.artistName;
  document.getElementById("footer-tagline").textContent = PRODUCER_CONFIG.tagline;
  document.getElementById("hero-bio").textContent = PRODUCER_CONFIG.bio;
  document.getElementById("stat-total-beats").textContent = BEATS.length;

  const featured = BEATS.find((b) => b.featured) || BEATS[0];
  if (featured) {
    const grad = featured.coverGradient || ["#7c5cff", "#1e1b4b"];
    document.getElementById("featured-title").textContent = featured.title;
    document.getElementById("featured-bpm").textContent = `${featured.bpm} BPM • ${featured.key}`;
    document.getElementById("featured-mood").textContent = `${featured.genre} • ${featured.mood || ""}`;
    document.getElementById("featured-cover").style.background = `linear-gradient(135deg, ${grad[0]}, ${grad[1]})`;

    document.getElementById("featured-play-btn").onclick = () => togglePlayBeat(featured.id);
    document.getElementById("featured-license-btn").onclick = () => openLicenseModal(featured.id);
  }

  const socialEl = document.getElementById("footer-social-links");
  const links = [
    { label: "Instagram", url: PRODUCER_CONFIG.instagram },
    { label: "YouTube", url: PRODUCER_CONFIG.youtube },
    { label: "Spotify", url: PRODUCER_CONFIG.spotify },
    { label: "Email", url: PRODUCER_CONFIG.email ? `mailto:${PRODUCER_CONFIG.email}` : "" }
  ];
  socialEl.innerHTML = links
    .filter((l) => l.url)
    .map((l) => `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label}</a>`)
    .join("");
}

// ============================================================================
// RENDERIZAÇÃO DO CATÁLOGO
// ============================================================================
function renderGenreChips() {
  const genres = ["All", ...new Set(BEATS.map((b) => b.genre))];
  const container = document.getElementById("genre-chips");
  container.innerHTML = genres
    .map(
      (g) =>
        `<button type="button" class="chip ${state.genre === g ? "active" : ""}" data-genre="${g}">${g}</button>`
    )
    .join("");

  container.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.genre = btn.dataset.genre;
      renderGenreChips();
      renderBeatsList();
    });
  });
}

function renderBeatsList() {
  const listEl = document.getElementById("beats-list");
  const emptyEl = document.getElementById("empty-state");
  const beats = getFilteredBeats();

  if (beats.length === 0) {
    listEl.innerHTML = "";
    emptyEl.classList.remove("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  const minLicense = LICENSES[0];
  const minPrice = minLicense ? minLicense.priceUSDText : "$29.99";

  listEl.innerHTML = beats
    .map((beat) => {
      const isCurrent = state.currentBeatId === beat.id;
      const playSymbol = isCurrent && state.isPlaying ? "⏸" : "▶";
      const grad = beat.coverGradient || ["#7c5cff", "#1e1b4b"];
      const tags = Array.isArray(beat.tags) ? beat.tags : [];
      const playBg = beat.thumbnail
        ? `background-image: linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.45)), url('${beat.thumbnail}')`
        : `background: linear-gradient(135deg, ${grad[0]}, ${grad[1]})`;
      return `
        <div class="beat-row ${isCurrent ? "is-active" : ""}" data-beat-id="${beat.id}">
          <div class="beat-main">
            <button type="button" class="beat-play-btn" data-action="play" data-id="${beat.id}"
              style="${playBg}"
              aria-label="Play ${beat.title}">
              ${playSymbol}
            </button>
            <div class="beat-title-wrap">
              <div class="beat-title-line">
                <strong>${beat.title}</strong>
                ${beat.exclusiveSold ? `<span class="badge-sold">Exclusive Sold</span>` : ""}
              </div>
              <div class="beat-tags">
                ${tags.map((tag) => `<span class="tag-pill">${tag}</span>`).join("")}
              </div>
            </div>
          </div>

          <div class="beat-genre">${beat.genre}</div>
          <div class="beat-bpm">${beat.bpm} BPM • ${beat.key}</div>
          <div class="beat-duration">${beat.duration || "—"}</div>

          <div class="beat-actions">
            <button type="button" class="btn btn-outline btn-sm" data-action="contract" data-id="${beat.id}">
              Agreement
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-action="license" data-id="${beat.id}" ${beat.exclusiveSold ? "disabled" : ""}>
              ${beat.exclusiveSold ? "Unavailable" : `License • ${minPrice}`}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-action='play']").forEach((btn) => {
    btn.addEventListener("click", () => togglePlayBeat(btn.dataset.id));
  });

  listEl.querySelectorAll("[data-action='license']").forEach((btn) => {
    btn.addEventListener("click", () => openLicenseModal(btn.dataset.id));
  });

  listEl.querySelectorAll("[data-action='contract']").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("contract-beat-select").value = btn.dataset.id;
      renderContractDocument();
      document.getElementById("contrato").scrollIntoView({ behavior: "smooth" });
    });
  });
}

// ============================================================================
// RENDERIZAÇÃO DE LICENÇAS E TABELA DE PREÇOS (USD)
// ============================================================================
function renderLicenses() {
  const grid = document.getElementById("licenses-grid");
  const tbody = document.getElementById("license-table-body");
  const minLicense = LICENSES[0];

  document.querySelectorAll(".dynamic-min-price").forEach((el) => {
    el.textContent = minLicense ? minLicense.priceUSDText : "$29.99";
  });

  grid.innerHTML = LICENSES.map((lic) => {
    const badgeHtml = lic.badge
      ? `<span class="license-badge ${lic.popular ? "" : "optional"}">${lic.badge}</span>`
      : "";

    return `
      <div class="license-card ${lic.popular ? "popular" : ""}">
        ${badgeHtml}
        <h3>${lic.number}. ${lic.name}</h3>
        <div class="license-price">${lic.priceUSDText}</div>
        <div class="license-alt-price">PayPal / Wise Checkout (USD)</div>
        <ul class="license-features">
          ${lic.features.map((f) => `<li>${f}</li>`).join("")}
        </ul>
        <button type="button" class="btn ${lic.popular ? "btn-primary" : "btn-secondary"} full-width" data-pick-license="${lic.id}">
          Select ${lic.name}
        </button>
      </div>
    `;
  }).join("");

  grid.querySelectorAll("[data-pick-license]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const firstAvailableBeat = BEATS.find((b) => !b.exclusiveSold) || BEATS[0];
      openLicenseModal(firstAvailableBeat.id, btn.dataset.pickLicense);
    });
  });

  tbody.innerHTML = LICENSES.map((lic) => {
    const sub = lic.badge ? `<span class="table-sub">(${lic.badge})</span>` : "";
    return `
      <tr class="${lic.popular ? "row-popular" : ""}">
        <td><strong>${lic.number}. ${lic.name}</strong>${sub}</td>
        <td>${lic.files}</td>
        <td>${lic.limitsSummary}</td>
        <td><strong>${lic.priceUSDText}</strong></td>
      </tr>
    `;
  }).join("");
}

// ============================================================================
// GERADOR E VISUALIZADOR DE CONTRATO
// ============================================================================
function populateContractSelects() {
  const beatSelect = document.getElementById("contract-beat-select");
  beatSelect.innerHTML = BEATS.map((b) => `<option value="${b.id}">${b.title} (${b.bpm} BPM • ${b.genre})</option>`).join("");

  const licSelect = document.getElementById("contract-license-select");
  licSelect.innerHTML = LICENSES.filter((l) => !l.isExclusive)
    .map((l) => `<option value="${l.id}">${l.contractTitle} — ${l.priceUSDText}</option>`)
    .join("");
  licSelect.value = "padrao";

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("contract-date-input").value = today;
}

function getContractData() {
  const artistInput = document.getElementById("contract-artist-input").value.trim();
  const beatId = document.getElementById("contract-beat-select").value;
  const licenseId = document.getElementById("contract-license-select").value;
  const dateIso = document.getElementById("contract-date-input").value;

  const beat = getBeatById(beatId);
  const license = getLicenseById(licenseId);

  const artistDisplay = artistInput || "[Artist Legal / Stage Name]";
  const dateDisplay = formatDateUS(dateIso);
  const valueDisplay = license.priceUSDText;

  const producerCredit = PRODUCER_CONFIG.artistName.toLowerCase().startsWith("prod.")
    ? PRODUCER_CONFIG.artistName
    : `Prod. ${PRODUCER_CONFIG.artistName}`;

  return {
    dateDisplay,
    producerFullAndArtist: PRODUCER_CONFIG.fullName === PRODUCER_CONFIG.artistName
      ? PRODUCER_CONFIG.artistName
      : `${PRODUCER_CONFIG.fullName} / ${PRODUCER_CONFIG.artistName}`,
    producerArtist: PRODUCER_CONFIG.artistName,
    producerCredit,
    artistDisplay,
    beatTitle: beat.title,
    licenseTitle: license.contractTitle,
    valueDisplay,
    streamsLimit: license.streamsLimit,
    videosLimit: license.videosLimit
  };
}

function buildContractPlainText(d) {
  return `NON-EXCLUSIVE INSTRUMENTAL (BEAT) LICENSE AGREEMENT

Date: ${d.dateDisplay}
Producer (Licensor): ${d.producerFullAndArtist}
Artist (Licensee): ${d.artistDisplay}
Licensed Beat: "${d.beatTitle}"
License Tier: ${d.licenseTitle}
Fee Paid: ${d.valueDisplay}

1. GRANT OF NON-EXCLUSIVE RIGHTS
The Producer grants the Artist the non-exclusive right to use the instrumental above to record vocals and create 1 (one) new musical composition ("New Song"). Because this is a non-exclusive license, the Producer retains the right to license the same instrumental to other artists.

2. DISTRIBUTION & STREAMING LIMITS
This license authorizes the release of the New Song on digital platforms (Spotify, Apple Music, Deezer, YouTube, etc.) and live performances, subject to the following caps:
• Audio Streams Cap: Up to ${d.streamsLimit} streams.
• Monetized Music Videos: Up to ${d.videosLimit} music video(s) on YouTube.
• Upon reaching the contracted stream limit, the Artist must purchase a license upgrade or exclusive rights.

3. MANDATORY CREDITS
The Artist agrees to credit the Producer on all digital releases and promotional materials as follows: "(${d.producerCredit})".

4. COPYRIGHT & ROYALTIES (PUBLISHING)
• The Producer retains 100% ownership and copyright of the original instrumental file.
• For the New Song (lyrics + instrumental), publishing/composition royalties shall be split 30% to the Producer and 70% to the Artist (and any lyric co-writers).

5. RESTRICTIONS (CONTENT ID)
Reselling, transferring, or sublicensing the isolated instrumental to third parties is strictly prohibited. The Artist is NOT authorized to register the song with YouTube Content ID or similar automated claiming systems, as doing so would interfere with the rights of other non-exclusive licensees.

6. TERM
This agreement takes effect upon confirmation of full payment and remains valid indefinitely, provided the limits in Clause 2 are respected.

Digital Signature / Acceptance:
Producer: ${d.producerArtist}
Artist: ${d.artistDisplay}`;
}

function renderContractDocument() {
  const d = getContractData();
  const docEl = document.getElementById("contract-document");

  docEl.innerHTML = `
    <div class="contract-doc-title">NON-EXCLUSIVE INSTRUMENTAL (BEAT) LICENSE AGREEMENT</div>

    <div class="contract-meta-grid">
      <div><strong>Date:</strong> <span class="contract-highlight">${d.dateDisplay}</span></div>
      <div><strong>Producer (Licensor):</strong> ${d.producerFullAndArtist}</div>
      <div><strong>Artist (Licensee):</strong> <span class="contract-highlight">${d.artistDisplay}</span></div>
      <div><strong>Licensed Beat:</strong> "<span class="contract-highlight">${d.beatTitle}</span>"</div>
      <div><strong>License Tier:</strong> <span class="contract-highlight">${d.licenseTitle}</span></div>
      <div><strong>Fee Paid:</strong> <span class="contract-highlight">${d.valueDisplay}</span></div>
    </div>

    <div class="contract-clause">
      <h4>1. GRANT OF NON-EXCLUSIVE RIGHTS</h4>
      <p>The Producer grants the Artist the non-exclusive right to use the instrumental above to record vocals and create 1 (one) new musical composition ("New Song"). Because this is a non-exclusive license, the Producer retains the right to license the same instrumental to other artists.</p>
    </div>

    <div class="contract-clause">
      <h4>2. DISTRIBUTION &amp; STREAMING LIMITS</h4>
      <p>This license authorizes the release of the New Song on digital platforms (Spotify, Apple Music, Deezer, YouTube, etc.) and live performances, subject to the following caps:</p>
      <ul>
        <li><strong>Audio Streams Cap:</strong> Up to <span class="contract-highlight">${d.streamsLimit}</span> streams.</li>
        <li><strong>Monetized Music Videos:</strong> Up to <span class="contract-highlight">${d.videosLimit}</span> music video(s) on YouTube.</li>
        <li>Upon reaching the contracted stream limit, the Artist must purchase a license upgrade or exclusive rights.</li>
      </ul>
    </div>

    <div class="contract-clause">
      <h4>3. MANDATORY CREDITS</h4>
      <p>The Artist agrees to credit the Producer on all digital releases and promotional materials as follows: <strong>"(${d.producerCredit})"</strong>.</p>
    </div>

    <div class="contract-clause">
      <h4>4. COPYRIGHT &amp; ROYALTIES (PUBLISHING)</h4>
      <ul>
        <li>The Producer retains 100% ownership and copyright of the original instrumental file.</li>
        <li>For the New Song (lyrics + instrumental), publishing/composition royalties shall be split <strong>30% to the Producer and 70% to the Artist</strong> (and any lyric co-writers).</li>
      </ul>
    </div>

    <div class="contract-clause">
      <h4>5. RESTRICTIONS (CONTENT ID)</h4>
      <p>Reselling, transferring, or sublicensing the isolated instrumental to third parties is strictly prohibited. The Artist is <strong>NOT authorized</strong> to register the song with YouTube Content ID or similar automated claiming systems, as doing so would interfere with the rights of other non-exclusive licensees.</p>
    </div>

    <div class="contract-clause">
      <h4>6. TERM</h4>
      <p>This agreement takes effect upon confirmation of full payment and remains valid indefinitely, provided the limits in Clause 2 are respected.</p>
    </div>

    <div class="contract-signatures">
      <div class="signature-box">
        <span>Digital Signature — Producer</span>
        <strong>${d.producerArtist}</strong>
      </div>
      <div class="signature-box">
        <span>Digital Signature — Artist</span>
        <strong>${d.artistDisplay}</strong>
      </div>
    </div>
  `;
}

// ============================================================================
// CONTROLE DO PLAYER
// ============================================================================
async function togglePlayBeat(beatId) {
  const beat = getBeatById(beatId);

  if (state.currentBeatId === beatId) {
    if (state.isPlaying) {
      player.pause();
      state.isPlaying = false;
    } else {
      player.resume(beat);
      state.isPlaying = true;
    }
    updatePlayerUI();
    return;
  }

  state.currentBeatId = beatId;
  state.isPlaying = true;
  updatePlayerUI();
  const mode = await player.playBeat(beat);
  updatePlayerUI(mode);
}

function playAdjacentBeat(direction) {
  const list = getFilteredBeats();
  if (!list.length) return;
  const idx = list.findIndex((b) => b.id === state.currentBeatId);
  const nextIdx = idx === -1 ? 0 : (idx + direction + list.length) % list.length;
  togglePlayBeat(list[nextIdx].id);
}

function updatePlayerUI(modeLabel) {
  const bar = document.getElementById("audio-player-bar");
  const featuredCover = document.getElementById("featured-cover");
  const featuredPlayBtn = document.getElementById("featured-play-btn");
  const activeBeat = state.currentBeatId
    ? getBeatById(state.currentBeatId)
    : BEATS.find((b) => b.featured) || BEATS[0];

  if (state.currentBeatId) {
    const beat = getBeatById(state.currentBeatId);
    const grad = beat.coverGradient || ["#7c5cff", "#1e1b4b"];
    bar.classList.remove("hidden");
    document.getElementById("player-title").textContent = beat.title;
    const suffix = modeLabel === "synth" || player.mode === "synth" ? "Demo Preview" : beat.genre;
    document.getElementById("player-subtitle").textContent = `${beat.bpm} BPM • ${beat.key} • ${suffix}`;
    document.getElementById("player-cover").style.background = `linear-gradient(135deg, ${grad[0]}, ${grad[1]})`;
    document.getElementById("main-play-btn").textContent = state.isPlaying ? "⏸" : "▶";
  }

  if (activeBeat) {
    const grad = activeBeat.coverGradient || ["#7c5cff", "#1e1b4b"];
    document.getElementById("featured-title").textContent = activeBeat.title;
    document.getElementById("featured-bpm").textContent = `${activeBeat.bpm} BPM • ${activeBeat.key}`;
    document.getElementById("featured-mood").textContent = `${activeBeat.genre} • ${activeBeat.mood || ""}`;
    featuredCover.style.background = `linear-gradient(135deg, ${grad[0]}, ${grad[1]})`;
    document.getElementById("featured-play-btn").onclick = () => togglePlayBeat(activeBeat.id);
    document.getElementById("featured-license-btn").onclick = () => openLicenseModal(activeBeat.id);

    const isPlayingActive = state.currentBeatId === activeBeat.id && state.isPlaying;
    const hasVideo = (player.mode === "video" || player.mode === "youtube") && state.currentBeatId === activeBeat.id;
    featuredCover.classList.toggle("is-playing", isPlayingActive);
    featuredCover.classList.toggle("has-video", hasVideo);
    featuredPlayBtn.innerHTML = `<span class="play-icon">${isPlayingActive ? "⏸" : "▶"}</span>`;
  }

  renderBeatsList();
}

player.onProgressCallback = (current, total) => {
  document.getElementById("current-time").textContent = formatTime(current);
  document.getElementById("total-time").textContent = formatTime(total);
  const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0;
  document.getElementById("progress-slider").value = pct;
};

player.onDurationCallback = (dur) => {
  if (state.currentBeatId) {
    const beat = getBeatById(state.currentBeatId);
    if (beat && (!beat.duration || beat.duration === "—")) {
      beat.duration = formatTime(dur);
      renderBeatsList();
    }
  }
};

player.onEndedCallback = () => {
  state.isPlaying = false;
  updatePlayerUI();
};

// ============================================================================
// MODAL DE COMPRA / LICENCIAMENTO
// ============================================================================
function openLicenseModal(beatId, preselectedLicenseId = "padrao") {
  state.modalBeatId = beatId;
  state.modalLicenseId = preselectedLicenseId;

  const beat = getBeatById(beatId);
  document.getElementById("modal-beat-title").textContent = beat.title;
  document.getElementById("modal-beat-meta").textContent = `${beat.genre} • ${beat.bpm} BPM • ${beat.key}`;
  document.getElementById("modal-artist-name").value =
    document.getElementById("contract-artist-input").value;

  renderModalLicenses();
  document.getElementById("license-modal").classList.remove("hidden");
}

function closeLicenseModal() {
  document.getElementById("license-modal").classList.add("hidden");
}

function renderModalLicenses() {
  const container = document.getElementById("modal-license-options");

  container.innerHTML = LICENSES.map((lic) => {
    const selected = state.modalLicenseId === lic.id ? "selected" : "";
    return `
      <button type="button" class="modal-license-opt ${selected}" data-modal-lic="${lic.id}">
        <strong>${lic.number}. ${lic.name}</strong>
        <span>${lic.priceUSDText}</span>
        <small>${lic.limitsSummary}</small>
      </button>
    `;
  }).join("");

  container.querySelectorAll("[data-modal-lic]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.modalLicenseId = btn.dataset.modalLic;
      renderModalLicenses();
    });
  });

  const selectedLic = getLicenseById(state.modalLicenseId);
  const payBox = document.getElementById("modal-payment-box");
  payBox.innerHTML = `
    <strong>International Payment (USD):</strong> ${selectedLic.priceUSDText}<br />
    PayPal: <a href="${PRODUCER_CONFIG.paypalLink}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:var(--accent);">${PRODUCER_CONFIG.paypalLink}</a>
    ${PRODUCER_CONFIG.wiseTag ? `<br />Wise: <a href="${PRODUCER_CONFIG.wiseTag}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:var(--accent);">${PRODUCER_CONFIG.wiseTag}</a>` : ""}
  `;
}

function sendWhatsAppOrder(beatId, licenseId, artistName) {
  const beat = getBeatById(beatId);
  const lic = getLicenseById(licenseId);
  const artist = artistName || "Not provided";

  const text = encodeURIComponent(
    `Hi ${PRODUCER_CONFIG.artistName}! I'd like to license the beat "${beat.title}" (${beat.bpm} BPM).\n` +
      `• License: ${lic.contractTitle}\n` +
      `• Price: ${lic.priceUSDText}\n` +
      `• Artist (for agreement): ${artist}\n` +
      `How can we proceed with payment and file delivery?`
  );

  window.open(`https://wa.me/${PRODUCER_CONFIG.whatsappNumber}?text=${text}`, "_blank", "noopener,noreferrer");
}

// ============================================================================
// EVENTOS E INICIALIZAÇÃO
// ============================================================================
function initEvents() {
  document.getElementById("search-input").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderBeatsList();
  });

  document.getElementById("bpm-filter").addEventListener("change", (e) => {
    state.bpmRange = e.target.value;
    renderBeatsList();
  });

  document.getElementById("sort-select").addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderBeatsList();
  });

  document.getElementById("reset-filters-btn").addEventListener("click", () => {
    state.search = "";
    state.genre = "All";
    state.bpmRange = "all";
    state.sortBy = "featured";
    document.getElementById("search-input").value = "";
    document.getElementById("bpm-filter").value = "all";
    document.getElementById("sort-select").value = "featured";
    renderGenreChips();
    renderBeatsList();
  });

  // Player controls
  document.getElementById("main-play-btn").addEventListener("click", () => {
    if (state.currentBeatId) togglePlayBeat(state.currentBeatId);
  });
  document.getElementById("prev-btn").addEventListener("click", () => playAdjacentBeat(-1));
  document.getElementById("next-btn").addEventListener("click", () => playAdjacentBeat(1));
  document.getElementById("progress-slider").addEventListener("input", (e) => {
    player.seek(Number(e.target.value));
  });
  document.getElementById("volume-slider").addEventListener("input", (e) => {
    player.setVolume(Number(e.target.value));
  });
  document.getElementById("player-license-btn").addEventListener("click", () => {
    if (state.currentBeatId) openLicenseModal(state.currentBeatId);
  });
  document.getElementById("player-video-btn").addEventListener("click", () => {
    document.getElementById("featured-cover").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // Contrato controls
  ["contract-artist-input", "contract-beat-select", "contract-license-select", "contract-date-input"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderContractDocument);
    document.getElementById(id).addEventListener("change", renderContractDocument);
  });

  document.getElementById("copy-contract-btn").addEventListener("click", async () => {
    const text = buildContractPlainText(getContractData());
    try {
      await navigator.clipboard.writeText(text);
      showToast("Agreement copied to clipboard!");
    } catch {
      showToast("Could not copy automatically.");
    }
  });

  document.getElementById("print-contract-btn").addEventListener("click", () => {
    window.print();
  });

  document.getElementById("whatsapp-contract-btn").addEventListener("click", () => {
    const beatId = document.getElementById("contract-beat-select").value;
    const licId = document.getElementById("contract-license-select").value;
    const artist = document.getElementById("contract-artist-input").value.trim();
    sendWhatsAppOrder(beatId, licId, artist);
  });

  // Modal controls
  document.getElementById("modal-close-btn").addEventListener("click", closeLicenseModal);
  document.getElementById("license-modal").addEventListener("click", (e) => {
    if (e.target.id === "license-modal") closeLicenseModal();
  });

  document.getElementById("modal-fill-contract-btn").addEventListener("click", () => {
    const artist = document.getElementById("modal-artist-name").value.trim();
    if (artist) document.getElementById("contract-artist-input").value = artist;
    if (state.modalBeatId) document.getElementById("contract-beat-select").value = state.modalBeatId;
    if (state.modalLicenseId && state.modalLicenseId !== "exclusiva") {
      document.getElementById("contract-license-select").value = state.modalLicenseId;
    }
    renderContractDocument();
    closeLicenseModal();
    document.getElementById("contrato").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("modal-view-contract-link").addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("modal-fill-contract-btn").click();
  });

  document.getElementById("modal-whatsapp-btn").addEventListener("click", () => {
    if (!document.getElementById("modal-accept-terms").checked) {
      showToast("Please accept the license agreement terms to continue.");
      return;
    }
    const artist = document.getElementById("modal-artist-name").value.trim();
    sendWhatsAppOrder(state.modalBeatId, state.modalLicenseId, artist);
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  player.attachMediaElements(
    document.getElementById("beat-video-player"),
    document.getElementById("yt-player-wrapper")
  );
  await loadExternalConfigs();
  renderProducerInfo();
  renderGenreChips();
  renderBeatsList();
  renderLicenses();
  populateContractSelects();
  renderContractDocument();
  initEvents();
});
