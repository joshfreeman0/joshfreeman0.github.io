(function () {
  var player = document.getElementById("suno-player");
  var nowPlaying = document.getElementById("now-playing");
  var prevBtn = document.getElementById("prev-btn");
  var nextBtn = document.getElementById("next-btn");
  var playBtn = document.getElementById("play-btn");
  var list = document.getElementById("song-list");
  var sharedBtn = document.getElementById("play-shared");
  var songs = [];
  var shared = null;
  var index = 0;

  function setNow(text) {
    if (nowPlaying) nowPlaying.textContent = text;
  }

  function markCurrent() {
    if (!list) return;
    var items = list.querySelectorAll("li");
    for (var i = 0; i < items.length; i++) {
      if (i === index) items[i].classList.add("is-current");
      else items[i].classList.remove("is-current");
    }
  }

  function loadEmbed(song) {
    if (!player || !song) return;
    player.src = song.embed;
    player.title = song.label + " on Suno";
  }

  function showSong(nextIndex) {
    if (!songs.length) return;
    index = (nextIndex + songs.length) % songs.length;
    var song = songs[index];
    setNow((index + 1) + " / " + songs.length + " · " + song.label);
    markCurrent();
    loadEmbed(song);
    if (player && player.scrollIntoView) {
      player.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function playShared() {
    if (!shared) return;
    index = -1;
    markCurrent();
    setNow("Shared song · " + shared.label);
    loadEmbed(shared);
  }

  if (prevBtn) prevBtn.addEventListener("click", function () { showSong(index < 0 ? songs.length - 1 : index - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { showSong(index < 0 ? 0 : index + 1); });
  if (playBtn) playBtn.addEventListener("click", function () { showSong(0); });
  if (sharedBtn) sharedBtn.addEventListener("click", playShared);
  if (list) {
    list.addEventListener("click", function (event) {
      var btn = event.target.closest(".song-play");
      if (!btn) return;
      showSong(Number(btn.getAttribute("data-index") || 0));
    });
  }

  fetch("/suno/songs.json", { credentials: "same-origin" })
    .then(function (r) {
      if (!r.ok) throw new Error("songs " + r.status);
      return r.json();
    })
    .then(function (data) {
      songs = Array.isArray(data.songs) ? data.songs : [];
      shared = data.shared_unlisted || null;
      if (songs.length) showSong(0);
    })
    .catch(function () {
      setNow("Playlist data could not be loaded. Song links below still open Suno.");
    });
})();
