(function () {
  "use strict";

  // Set this to your PC's local IP or VPS URL (e.g. http://192.168.1.50:8000)
  var API_BASE = "http://YOUR_SERVER_IP:8000";

  // Register Samsung Tizen remote media keys
  var MEDIA_KEYS = [
    "MediaPlayPause",
    "MediaPlay",
    "MediaPause",
    "MediaStop",
    "MediaFastForward",
    "MediaRewind"
  ];
  if (window.tizen && window.tizen.tvinputdevice && window.tizen.tvinputdevice.registerKey) {
    for (var k = 0; k < MEDIA_KEYS.length; k++) {
      try {
        window.tizen.tvinputdevice.registerKey(MEDIA_KEYS[k]);
      } catch (e) {}
    }
  }

  // State
  var state = {
    view: "browse", // "browse" | "detail" | "player"
    category: "all", // "all" | "movies" | "shows"
    videos: [],
    heroVideo: null,
    detailVideo: null,
    focusEl: null,
    lastBrowseFocus: null,
    hudTimer: null,
    lastSavedTime: 0
  };

  // DOM references
  var els = {
    navButtons: document.querySelectorAll(".nav-btn"),
    mainContent: document.getElementById("main-content"),
    statusBox: document.getElementById("status-box"),
    statusTitle: document.getElementById("status-title"),
    statusMsg: document.getElementById("status-msg"),
    retryBtn: document.getElementById("retry-btn"),
    hero: document.getElementById("hero"),
    heroMeta: document.getElementById("hero-meta"),
    heroTitle: document.getElementById("hero-title"),
    heroDesc: document.getElementById("hero-desc"),
    heroPlayBtn: document.getElementById("hero-play-btn"),
    heroInfoBtn: document.getElementById("hero-info-btn"),
    rowsContainer: document.getElementById("rows-container"),
    detailModal: document.getElementById("detail-modal"),
    detailPoster: document.getElementById("detail-poster"),
    detailTitle: document.getElementById("detail-title"),
    detailMeta: document.getElementById("detail-meta"),
    detailDesc: document.getElementById("detail-desc"),
    detailPlayBtn: document.getElementById("detail-play-btn"),
    detailBackBtn: document.getElementById("detail-back-btn"),
    episodesWrap: document.getElementById("episodes-wrap"),
    episodesList: document.getElementById("episodes-list"),
    playerOverlay: document.getElementById("player-overlay"),
    playerVideo: document.getElementById("player-video"),
    playerHud: document.getElementById("player-hud"),
    playerTitle: document.getElementById("player-title"),
    playerBarFill: document.getElementById("player-bar-fill"),
    playerTime: document.getElementById("player-time"),
    playerHint: document.getElementById("player-hint"),
    playerBadge: document.getElementById("player-badge")
  };

  function apiUrl(path) {
    if (!path) return "";
    if (path.indexOf("http://") === 0 || path.indexOf("https://") === 0) {
      return path;
    }
    return API_BASE + (path.charAt(0) === "/" ? path : "/" + path);
  }

  function formatDuration(sec) {
    if (!sec || sec <= 0) return "";
    var hrs = Math.floor(sec / 3600);
    var mins = Math.floor((sec % 3600) / 60);
    if (hrs > 0) return hrs + "h " + mins + "m";
    return Math.max(1, mins) + "m";
  }

  function formatClock(sec) {
    if (!sec || isNaN(sec) || sec < 0) return "0:00";
    var total = Math.floor(sec);
    var hrs = Math.floor(total / 3600);
    var mins = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
    return hrs > 0 ? hrs + ":" + pad(mins) + ":" + pad(s) : mins + ":" + pad(s);
  }

  function getProgress(videoId) {
    try {
      var raw = localStorage.getItem("juvies_prog_" + videoId);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveProgress(videoId, currentTime, duration) {
    if (!duration || duration <= 0) return;
    try {
      localStorage.setItem(
        "juvies_prog_" + videoId,
        JSON.stringify({ currentTime: currentTime, duration: duration })
      );
    } catch (e) {}
  }

  function httpGetJson(url, onSuccess, onError) {
    var xhr = new XMLHttpRequest();
    xhr.timeout = 8000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            onSuccess(JSON.parse(xhr.responseText));
          } catch (e) {
            onError("Invalid JSON response from server.");
          }
        } else {
          onError("Server returned HTTP " + xhr.status);
        }
      }
    };
    xhr.ontimeout = function () {
      onError("Connection timed out (" + API_BASE + ")");
    };
    xhr.onerror = function () {
      onError("Cannot reach backend at " + API_BASE);
    };
    xhr.open("GET", url, true);
    xhr.send();
  }

  // Focus management
  function getActiveContainer() {
    if (state.view === "detail") return els.detailModal;
    return document.body;
  }

  function getFocusables() {
    var root = getActiveContainer();
    var all = root.querySelectorAll(".focusable");
    var visible = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (state.view === "browse" && (els.detailModal.contains(el) || els.playerOverlay.contains(el))) {
        continue;
      }
      if (el.offsetWidth > 0 && el.offsetHeight > 0) {
        visible.push(el);
      }
    }
    return visible;
  }

  function setFocus(el) {
    if (!el) return;
    if (state.focusEl) {
      state.focusEl.classList.remove("focused");
    }
    state.focusEl = el;
    el.classList.add("focused");

    // Scroll into view inside horizontal row and vertical page
    if (el.scrollIntoView) {
      try {
        el.scrollIntoView({ block: "nearest", inline: "center" });
      } catch (e) {
        el.scrollIntoView(false);
      }
    }

    // Update Hero spotlight when hovering a poster card
    if (el.dataset && el.dataset.videoId) {
      var vid = findVideoById(parseInt(el.dataset.videoId, 10));
      if (vid) updateHero(vid);
    }
  }

  function findNextFocus(dir) {
    var list = getFocusables();
    if (list.length === 0) return null;
    if (!state.focusEl || list.indexOf(state.focusEl) === -1) {
      return list[0];
    }

    var cur = state.focusEl.getBoundingClientRect();
    var cx = cur.left + cur.width / 2;
    var cy = cur.top + cur.height / 2;

    var best = null;
    var bestScore = 1e12;

    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === state.focusEl) continue;
      var r = el.getBoundingClientRect();
      var x = r.left + r.width / 2;
      var y = r.top + r.height / 2;
      var dx = x - cx;
      var dy = y - cy;
      var primary = 0;
      var secondary = 0;

      if (dir === "right") {
        if (dx <= 10) continue;
        primary = dx;
        secondary = Math.abs(dy);
      } else if (dir === "left") {
        if (dx >= -10) continue;
        primary = -dx;
        secondary = Math.abs(dy);
      } else if (dir === "down") {
        if (dy <= 10) continue;
        primary = dy;
        secondary = Math.abs(dx);
      } else if (dir === "up") {
        if (dy >= -10) continue;
        primary = -dy;
        secondary = Math.abs(dx);
      }

      var score = primary + secondary * 2.8;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }

  function findVideoById(id) {
    for (var i = 0; i < state.videos.length; i++) {
      if (state.videos[i].id === id) return state.videos[i];
    }
    return null;
  }

  // Rendering
  function updateHero(video) {
    if (!video) return;
    state.heroVideo = video;
    var bg = video.backdrop_url || video.poster_url || apiUrl(video.thumb_url);
    els.hero.style.backgroundImage = bg ? 'url("' + bg + '")' : "none";
    els.heroTitle.textContent = video.title || "Untitled";

    var parts = [];
    if (video.release_year) parts.push(video.release_year);
    var dur = formatDuration(video.duration);
    if (dur) parts.push(dur);
    if (video.genres) parts.push(video.genres);
    els.heroMeta.textContent = parts.join("  •  ");
    els.heroDesc.textContent = video.description || "";
  }

  function buildRow(title, items) {
    if (!items || items.length === 0) return null;

    var section = document.createElement("section");
    section.className = "row-section";

    var h2 = document.createElement("h2");
    h2.className = "row-title";
    h2.textContent = title;
    section.appendChild(h2);

    var track = document.createElement("div");
    track.className = "row-track";

    for (var i = 0; i < items.length; i++) {
      var v = items[i];
      var card = document.createElement("div");
      card.className = "poster-card focusable";
      card.dataset.videoId = String(v.id);
      card.dataset.action = "detail";

      var posterSrc = v.poster_url || apiUrl(v.thumb_url);
      if (posterSrc) {
        var img = document.createElement("img");
        img.className = "poster-img";
        img.src = posterSrc;
        img.alt = v.title;
        img.onerror = (function (c, titleText) {
          return function () {
            this.style.display = "none";
            var fb = document.createElement("div");
            fb.className = "poster-fallback";
            fb.textContent = titleText;
            c.insertBefore(fb, c.firstChild);
          };
        })(card, v.title);
        card.appendChild(img);
      } else {
        var fb = document.createElement("div");
        fb.className = "poster-fallback";
        fb.textContent = v.title;
        card.appendChild(fb);
      }

      if (v.episode_count && v.episode_count > 1) {
        var badge = document.createElement("div");
        badge.className = "ep-badge";
        badge.textContent = v.episode_count + " EP";
        card.appendChild(badge);
      }

      var overlay = document.createElement("div");
      overlay.className = "poster-overlay";

      var pTitle = document.createElement("div");
      pTitle.className = "poster-title";
      pTitle.textContent = v.title;
      overlay.appendChild(pTitle);

      var subParts = [];
      if (v.release_year) subParts.push(v.release_year);
      var dur = formatDuration(v.duration);
      if (dur) subParts.push(dur);
      var pSub = document.createElement("div");
      pSub.className = "poster-sub";
      pSub.textContent = subParts.join(" • ");
      overlay.appendChild(pSub);

      card.appendChild(overlay);

      var prog = getProgress(v.id);
      if (prog && prog.duration > 0 && prog.currentTime > 5) {
        var pct = Math.min(100, Math.round((prog.currentTime / prog.duration) * 100));
        var barBg = document.createElement("div");
        barBg.className = "progress-bar-bg";
        var barFill = document.createElement("div");
        barFill.className = "progress-bar-fill";
        barFill.style.width = pct + "%";
        barBg.appendChild(barFill);
        card.appendChild(barBg);
      }

      track.appendChild(card);
    }

    section.appendChild(track);
    return section;
  }

  function renderCatalog() {
    els.statusBox.classList.add("hidden");
    els.hero.classList.remove("hidden");
    els.rowsContainer.innerHTML = "";

    if (state.videos.length === 0) {
      els.hero.classList.add("hidden");
      showStatus("Library is empty", "Send a video to your Telegram bot to populate Juvies.");
      return;
    }

    updateHero(state.videos[0]);

    var movies = [];
    var shows = [];
    var genreMap = {};

    for (var i = 0; i < state.videos.length; i++) {
      var v = state.videos[i];
      if (v.series_key) {
        shows.push(v);
      } else {
        movies.push(v);
      }
      if (v.genres) {
        var firstGenre = v.genres.split(",")[0].trim();
        if (firstGenre) {
          if (!genreMap[firstGenre]) genreMap[firstGenre] = [];
          genreMap[firstGenre].push(v);
        }
      }
    }

    var row1 = buildRow("Recently Added", state.videos.slice(0, 16));
    if (row1) els.rowsContainer.appendChild(row1);

    if (state.category === "all") {
      var rowMovies = buildRow("Movies", movies.slice(0, 16));
      if (rowMovies) els.rowsContainer.appendChild(rowMovies);
      var rowShows = buildRow("TV Shows", shows.slice(0, 16));
      if (rowShows) els.rowsContainer.appendChild(rowShows);
    }

    var genreKeys = Object.keys(genreMap);
    var addedGenres = 0;
    for (var g = 0; g < genreKeys.length && addedGenres < 4; g++) {
      var key = genreKeys[g];
      if (genreMap[key].length >= 2) {
        var gRow = buildRow(key, genreMap[key].slice(0, 16));
        if (gRow) {
          els.rowsContainer.appendChild(gRow);
          addedGenres++;
        }
      }
    }

    // Focus first poster card
    var firstCard = els.rowsContainer.querySelector(".poster-card");
    if (firstCard) {
      setFocus(firstCard);
    } else {
      setFocus(els.heroPlayBtn);
    }
  }

  function showStatus(title, msg) {
    els.hero.classList.add("hidden");
    els.rowsContainer.innerHTML = "";
    els.statusTitle.textContent = title;
    els.statusMsg.textContent = msg;
    els.statusBox.classList.remove("hidden");
    setFocus(els.retryBtn);
  }

  function loadCatalog(category) {
    state.category = category || "all";

    for (var i = 0; i < els.navButtons.length; i++) {
      var btn = els.navButtons[i];
      if (btn.dataset.category === state.category) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    }

    showStatus("Loading Juvies…", "Fetching your library from " + API_BASE);

    var url = API_BASE + "/api/videos?limit=60";
    if (state.category === "movies" || state.category === "shows") {
      url += "&kind=" + state.category;
    }

    httpGetJson(
      url,
      function (data) {
        state.videos = data.items || [];
        renderCatalog();
      },
      function (err) {
        showStatus("Cannot connect to Juvies", err + " — Make sure your PC backend is running.");
      }
    );
  }

  // Detail modal
  function openDetail(videoId) {
    state.lastBrowseFocus = state.focusEl;
    state.view = "detail";
    els.detailModal.classList.remove("hidden");
    els.detailTitle.textContent = "Loading…";
    els.detailMeta.textContent = "";
    els.detailDesc.textContent = "";
    els.episodesWrap.classList.add("hidden");
    els.episodesList.innerHTML = "";
    setFocus(els.detailPlayBtn);

    httpGetJson(
      API_BASE + "/api/videos/" + videoId,
      function (video) {
        state.detailVideo = video;
        els.detailPoster.src = video.poster_url || apiUrl(video.thumb_url) || "";
        els.detailTitle.textContent = video.title || "Untitled";

        var meta = [];
        if (video.release_year) meta.push(video.release_year);
        var dur = formatDuration(video.duration);
        if (dur) meta.push(dur);
        if (video.genres) meta.push(video.genres);
        els.detailMeta.textContent = meta.join("  •  ");
        els.detailDesc.textContent = video.description || "No synopsis available.";

        var prog = getProgress(video.id);
        els.detailPlayBtn.textContent =
          prog && prog.currentTime > 10
            ? "▶  Resume (" + formatClock(prog.currentTime) + ")"
            : "▶  Play Now";

        var eps = video.episodes || [];
        if (eps.length > 1) {
          els.episodesWrap.classList.remove("hidden");
          els.episodesList.innerHTML = "";
          for (var i = 0; i < eps.length; i++) {
            var ep = eps[i];
            var btn = document.createElement("div");
            btn.className = "episode-btn focusable";
            btn.dataset.action = "play-episode";
            btn.dataset.videoId = String(ep.id);
            btn.dataset.streamUrl = ep.stream_url;
            btn.dataset.title = ep.title;

            var tag = "";
            if (ep.season != null && ep.episode != null) {
              tag = "S" + (ep.season < 10 ? "0" + ep.season : ep.season) +
                    "E" + (ep.episode < 10 ? "0" + ep.episode : ep.episode);
            } else {
              tag = "EP " + (i + 1);
            }
            btn.innerHTML = '<span class="episode-tag">' + tag + '</span>' + (ep.title || "");
            els.episodesList.appendChild(btn);
          }
        }
        setFocus(els.detailPlayBtn);
      },
      function (err) {
        els.detailTitle.textContent = "Error loading title";
        els.detailDesc.textContent = err;
        setFocus(els.detailBackBtn);
      }
    );
  }

  function closeDetail() {
    els.detailModal.classList.add("hidden");
    state.view = "browse";
    if (state.lastBrowseFocus) {
      setFocus(state.lastBrowseFocus);
    }
  }

  // Video Player
  function showHud() {
    els.playerHud.classList.remove("hud-hidden");
    if (state.hudTimer) clearTimeout(state.hudTimer);
    state.hudTimer = setTimeout(function () {
      if (!els.playerVideo.paused) {
        els.playerHud.classList.add("hud-hidden");
      }
    }, 3500);
  }

  function showPlayerBadge(text) {
    els.playerBadge.textContent = text;
    els.playerBadge.classList.remove("hidden");
  }

  function hidePlayerBadge() {
    els.playerBadge.classList.add("hidden");
  }

  function openPlayer(video) {
    if (!video || !video.stream_url) return;
    state.view = "player";
    state.playingVideo = video;
    els.playerTitle.textContent = video.title || "Playing";
    els.playerBarFill.style.width = "0%";
    els.playerTime.textContent = "0:00 / 0:00";
    els.playerOverlay.classList.remove("hidden");
    showHud();
    showPlayerBadge("Loading video…");

    var v = els.playerVideo;
    v.src = apiUrl(video.stream_url);
    v.load();

    var prog = getProgress(video.id);
    v.onloadedmetadata = function () {
      if (prog && prog.currentTime > 5 && prog.currentTime < (v.duration || 0) * 0.95) {
        v.currentTime = prog.currentTime;
      }
      var playPromise = v.play();
      if (playPromise && playPromise.catch) {
        playPromise.catch(function () {});
      }
    };
    v.onplaying = function () {
      hidePlayerBadge();
      showHud();
    };
    v.onwaiting = function () {
      showPlayerBadge("Buffering…");
    };
    v.onpause = function () {
      showPlayerBadge("Paused");
      showHud();
      if (state.playingVideo) {
        saveProgress(state.playingVideo.id, v.currentTime, v.duration);
      }
    };
    v.onerror = function () {
      showPlayerBadge("Playback error — press Back");
    };
    v.ontimeupdate = function () {
      var dur = v.duration || video.duration || 0;
      var cur = v.currentTime || 0;
      if (dur > 0) {
        els.playerBarFill.style.width = Math.min(100, (cur / dur) * 100) + "%";
      }
      els.playerTime.textContent = formatClock(cur) + " / " + formatClock(dur);
      var now = Date.now();
      if (now - state.lastSavedTime > 4000 && state.playingVideo) {
        state.lastSavedTime = now;
        saveProgress(state.playingVideo.id, cur, dur);
      }
    };
  }

  function closePlayer() {
    var v = els.playerVideo;
    if (state.playingVideo && v.currentTime > 0) {
      saveProgress(state.playingVideo.id, v.currentTime, v.duration || state.playingVideo.duration);
    }
    v.pause();
    v.removeAttribute("src");
    v.load();
    els.playerOverlay.classList.add("hidden");
    state.view = els.detailModal.classList.contains("hidden") ? "browse" : "detail";
  }

  function activateFocused() {
    var el = state.focusEl;
    if (!el) return;
    var action = el.dataset.action;

    if (action === "category") {
      loadCatalog(el.dataset.category);
    } else if (action === "retry") {
      loadCatalog(state.category);
    } else if (action === "detail") {
      openDetail(parseInt(el.dataset.videoId, 10));
    } else if (action === "hero-play") {
      if (state.heroVideo) openPlayer(state.heroVideo);
    } else if (action === "hero-info") {
      if (state.heroVideo) openDetail(state.heroVideo.id);
    } else if (action === "detail-play") {
      if (state.detailVideo) openPlayer(state.detailVideo);
    } else if (action === "detail-back") {
      closeDetail();
    } else if (action === "play-episode") {
      openPlayer({
        id: parseInt(el.dataset.videoId, 10),
        title: el.dataset.title,
        stream_url: el.dataset.streamUrl
      });
    }
  }

  // Global TV Remote & Keyboard Handler
  window.addEventListener("keydown", function (e) {
    var code = e.keyCode;
    var isBack = code === 10009 || code === 8 || code === 27;

    if (state.view === "player") {
      var v = els.playerVideo;
      if (isBack || code === 413) { // Back or MediaStop
        e.preventDefault();
        closePlayer();
      } else if (code === 13 || code === 32 || code === 10252) { // Enter / Space / PlayPause
        e.preventDefault();
        if (v.paused) v.play(); else v.pause();
        showHud();
      } else if (code === 415) { // MediaPlay
        e.preventDefault();
        v.play();
        showHud();
      } else if (code === 19) { // MediaPause
        e.preventDefault();
        v.pause();
        showHud();
      } else if (code === 39 || code === 417) { // Right / FastForward
        e.preventDefault();
        v.currentTime = Math.min(v.duration || 0, v.currentTime + 15);
        showHud();
      } else if (code === 37 || code === 412) { // Left / Rewind
        e.preventDefault();
        v.currentTime = Math.max(0, v.currentTime - 15);
        showHud();
      }
      return;
    }

    if (isBack) {
      e.preventDefault();
      if (state.view === "detail") {
        closeDetail();
      } else if (window.tizen && window.tizen.application) {
        try {
          window.tizen.application.getCurrentApplication().exit();
        } catch (err) {}
      }
      return;
    }

    if (code === 37) { // Left
      e.preventDefault();
      setFocus(findNextFocus("left"));
    } else if (code === 38) { // Up
      e.preventDefault();
      setFocus(findNextFocus("up"));
    } else if (code === 39) { // Right
      e.preventDefault();
      setFocus(findNextFocus("right"));
    } else if (code === 40) { // Down
      e.preventDefault();
      setFocus(findNextFocus("down"));
    } else if (code === 13) { // Enter / OK
      e.preventDefault();
      activateFocused();
    }
  });

  // Boot
  loadCatalog("all");
})();
