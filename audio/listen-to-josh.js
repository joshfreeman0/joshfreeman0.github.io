(function () {
  function formatTime(seconds, round) {
    if (!isFinite(seconds) || seconds < 0) seconds = 0;
    var whole = round ? Math.round(seconds) : Math.floor(seconds);
    var minutes = Math.floor(whole / 60);
    var rest = whole % 60;
    return minutes + ":" + String(rest).padStart(2, "0");
  }

  function init(root) {
    var audio = root.querySelector("audio");
    var button = root.querySelector(".jf-listen-btn");
    var label = root.querySelector(".jf-listen-label");
    var bar = root.querySelector(".jf-listen-bar");
    var time = root.querySelector(".jf-listen-time");
    var progress = root.querySelector(".jf-listen-progress");
    var fallback = root.querySelector(".jf-listen-fallback");
    if (!audio || !button || !label || !bar || !time) return;

    var failed = false;
    var hinted = Number(root.getAttribute("data-duration") || 0);
    var ticker = 0;

    function startTicker() {
      stopTicker();
      ticker = window.setInterval(sync, 200);
    }

    function stopTicker() {
      if (!ticker) return;
      window.clearInterval(ticker);
      ticker = 0;
    }

    function duration() {
      if (isFinite(audio.duration) && audio.duration > 0) return audio.duration;
      return hinted > 0 ? hinted : 0;
    }

    function idleLabel() {
      return "Listen to Josh · " + formatTime(duration(), true);
    }

    function showFallback() {
      if (failed) return;
      failed = true;
      root.classList.add("is-error");
      root.classList.remove("is-playing");
      button.disabled = true;
      button.setAttribute("aria-pressed", "false");
      label.textContent = "Audio unavailable";
      button.setAttribute("aria-label", "Audio unavailable");
      if (fallback) fallback.hidden = false;
    }

    function sync() {
      if (failed) return;
      var total = duration();
      var current = audio.currentTime || 0;
      var ratio = total ? Math.min(1, current / total) : 0;
      var playing = !audio.paused && !audio.ended;
      bar.style.width = (ratio * 100).toFixed(2) + "%";
      if (progress) {
        progress.setAttribute("aria-valuemin", "0");
        progress.setAttribute("aria-valuemax", "100");
        progress.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
      }
      time.textContent = formatTime(current) + " / " + formatTime(total, true);
      root.classList.toggle("is-playing", playing);
      button.setAttribute("aria-pressed", playing ? "true" : "false");
      if (playing) {
        label.textContent = "Pause";
        button.setAttribute("aria-label", "Pause");
      } else {
        label.textContent = idleLabel();
        button.setAttribute("aria-label", idleLabel());
      }
    }

    audio.addEventListener("loadedmetadata", sync);
    audio.addEventListener("durationchange", sync);
    audio.addEventListener("timeupdate", sync);
    audio.addEventListener("play", function () {
      startTicker();
      sync();
    });
    audio.addEventListener("pause", function () {
      stopTicker();
      sync();
    });
    audio.addEventListener("ended", function () {
      stopTicker();
      audio.currentTime = 0;
      sync();
    });
    audio.addEventListener("error", function () {
      stopTicker();
      showFallback();
    });

    button.addEventListener("click", function () {
      if (failed) return;
      if (audio.paused || audio.ended) {
        var playAttempt = audio.play();
        if (playAttempt && typeof playAttempt.catch === "function") {
          playAttempt.catch(function () {
            if (audio.error) showFallback();
          });
        }
      } else {
        audio.pause();
      }
    });

    if (progress) {
      progress.addEventListener("click", function (event) {
        var total = duration();
        if (!total || failed) return;
        var rect = progress.getBoundingClientRect();
        if (!rect.width) return;
        var ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        audio.currentTime = ratio * total;
        sync();
      });
    }

    if (audio.error) showFallback();
    else sync();
  }

  function boot() {
    document.querySelectorAll(".jf-listen").forEach(init);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
