(function () {
  "use strict";

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  function setNav(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.textContent = open ? "Close" : "Menu";
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setNav(!nav.classList.contains("is-open"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setNav(false);
        toggle.focus();
      }
    });
  }

  var grid = document.querySelector("[data-project-grid]");
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(":scope > li"));
    var buttons = Array.prototype.slice.call(document.querySelectorAll("button[data-filter]"));
    var regionButtons = Array.prototype.slice.call(document.querySelectorAll("button[data-region]"));
    var countEl = document.getElementById("project-count");
    var nounEl = document.getElementById("project-noun");
    var live = document.getElementById("filter-status");
    var emptyEl = document.getElementById("project-empty");
    var labels = { all: "projects", concept: "concepts", restoration: "restorations", study: "studies" };
    var region = "all";

    function readFilter() {
      var value = new URLSearchParams(window.location.search).get("filter");
      if (value === "concept" || value === "restoration" || value === "study") return value;
      return "all";
    }

    function readRegion() {
      var value = new URLSearchParams(window.location.search).get("region");
      if (value === "new-england" || value === "london" || value === "uk" || value === "mid-atlantic") return value;
      return "all";
    }

    function apply(filter, nextRegion, updateUrl) {
      region = nextRegion || "all";
      var shown = 0;
      cards.forEach(function (card) {
        var catOk = filter === "all" || card.getAttribute("data-category") === filter;
        var tokens = (card.getAttribute("data-region") || "").split(/\s+/);
        var regionOk = region === "all" || tokens.indexOf(region) !== -1;
        var match = catOk && regionOk;
        card.hidden = !match;
        if (match) shown += 1;
      });
      buttons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === filter ? "true" : "false");
      });
      regionButtons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-region") === region ? "true" : "false");
      });
      var noun = labels[filter] || "projects";
      if (countEl) countEl.textContent = String(shown);
      if (nounEl) nounEl.textContent = noun;
      if (live) live.textContent = shown + " " + noun;
      if (emptyEl) emptyEl.hidden = shown !== 0;
      if (filter === "all") document.documentElement.removeAttribute("data-project-filter");
      else document.documentElement.setAttribute("data-project-filter", filter);
      if (region === "all") document.documentElement.removeAttribute("data-region-filter");
      else document.documentElement.setAttribute("data-region-filter", region);
      if (updateUrl) {
        var url = new URL(window.location.href);
        if (filter === "all") url.searchParams.delete("filter");
        else url.searchParams.set("filter", filter);
        if (region === "all") url.searchParams.delete("region");
        else url.searchParams.set("region", region);
        history.replaceState(null, "", url.pathname + url.search + "#projects");
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(btn.getAttribute("data-filter"), region, true);
      });
    });

    regionButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var current = "all";
        buttons.forEach(function (filterBtn) {
          if (filterBtn.getAttribute("aria-pressed") === "true") current = filterBtn.getAttribute("data-filter");
        });
        apply(current, btn.getAttribute("data-region"), true);
      });
    });

    document.querySelectorAll("a[data-filter-link]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        apply(link.getAttribute("data-filter-link"), "all", true);
        var section = document.getElementById("projects");
        if (section) {
          var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          section.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        }
        setNav(false);
      });
    });

    apply(readFilter(), readRegion(), false);
  }

  var topicGrid = document.querySelector("[data-topic-grid]");
  if (topicGrid) {
    var topicCards = Array.prototype.slice.call(topicGrid.querySelectorAll(":scope > li"));
    var topicButtons = Array.prototype.slice.call(document.querySelectorAll("button[data-topic]"));
    var topicCount = document.getElementById("topic-count");
    var topicNoun = document.getElementById("topic-noun");
    var topicLive = document.getElementById("topic-status");

    function applyTopic(topic) {
      var shown = 0;
      topicCards.forEach(function (card) {
        var match = topic === "all" || card.getAttribute("data-topic") === topic;
        card.hidden = !match;
        if (match) shown += 1;
      });
      topicButtons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-topic") === topic ? "true" : "false");
      });
      var noun = shown === 1 ? "concept" : "concepts";
      if (topicCount) topicCount.textContent = String(shown);
      if (topicNoun) topicNoun.textContent = noun;
      if (topicLive) topicLive.textContent = shown + " " + noun;
    }

    topicButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTopic(btn.getAttribute("data-topic"));
      });
    });
  }

  var briefInput = document.getElementById("brief-search");
  var briefGrid = document.querySelector("[data-brief-grid]");
  if (briefInput && briefGrid) {
    var briefCards = Array.prototype.slice.call(briefGrid.querySelectorAll(":scope > li"));
    var briefCount = document.getElementById("brief-count");
    var briefNoun = document.getElementById("brief-noun");
    var briefLive = document.getElementById("brief-status");
    var briefEmpty = document.getElementById("brief-empty");

    function applyBrief() {
      var query = briefInput.value.trim().toLowerCase();
      var shown = 0;
      briefCards.forEach(function (card) {
        var hay = (card.getAttribute("data-search") || "").toLowerCase();
        var match = !query || hay.indexOf(query) !== -1;
        card.hidden = !match;
        if (match) shown += 1;
      });
      var noun = shown === 1 ? "brief" : "briefs";
      if (briefCount) briefCount.textContent = String(shown);
      if (briefNoun) briefNoun.textContent = noun;
      if (briefLive) briefLive.textContent = shown + " " + noun;
      if (briefEmpty) briefEmpty.hidden = shown !== 0;
    }

    briefInput.addEventListener("input", applyBrief);
  }

  var dialog = document.getElementById("lightbox");
  var triggers = Array.prototype.slice.call(document.querySelectorAll("a.zoom-open"));
  if (!dialog || !triggers.length) return;

  var stage = dialog.querySelector(".lb-stage");
  var img = dialog.querySelector(".lb-img");
  var cap = dialog.querySelector(".lb-caption");
  var credit = dialog.querySelector(".lb-credit");
  var count = dialog.querySelector(".lb-count");
  var zoomBtn = dialog.querySelector("[data-lb='zoom']");
  var index = 0;
  var lastTrigger = null;
  var zoomed = false;
  var swipeX = null;
  var swiped = false;

  function dataFor(i) {
    var el = triggers[i];
    return {
      src: el.getAttribute("href"),
      caption: el.getAttribute("data-caption") || "",
      creditText: el.getAttribute("data-credit") || ""
    };
  }

  function setZoom(on) {
    zoomed = on;
    stage.classList.toggle("is-zoomed", on);
    zoomBtn.setAttribute("aria-pressed", on ? "true" : "false");
    zoomBtn.textContent = on ? "Fit" : "Zoom";
    if (!on) {
      img.style.width = "";
      img.style.height = "";
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
      return;
    }
    function sizeIt() {
      var naturalW = img.naturalWidth || 1200;
      var naturalH = img.naturalHeight || 800;
      var w = naturalW;
      if (w <= stage.clientWidth && naturalH <= stage.clientHeight) {
        w = Math.round(naturalW * 2);
      }
      img.style.width = w + "px";
      img.style.height = "auto";
      requestAnimationFrame(function () {
        stage.scrollLeft = Math.max(0, (stage.scrollWidth - stage.clientWidth) / 2);
        stage.scrollTop = Math.max(0, (stage.scrollHeight - stage.clientHeight) / 2);
      });
    }
    if (img.complete && img.naturalWidth) sizeIt();
    else img.addEventListener("load", sizeIt, { once: true });
  }

  function show(i) {
    index = (i + triggers.length) % triggers.length;
    var data = dataFor(index);
    setZoom(false);
    img.alt = data.caption || "Project image";
    img.src = data.src;
    cap.textContent = data.caption;
    credit.textContent = data.creditText;
    credit.hidden = !data.creditText;
    count.textContent = (index + 1) + " of " + triggers.length;
  }

  function openAt(i, trigger) {
    lastTrigger = trigger || null;
    show(i);
    if (!dialog.open) dialog.showModal();
  }

  triggers.forEach(function (el, i) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      openAt(i, el);
    });
  });

  dialog.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-lb]");
    if (!btn) return;
    var action = btn.getAttribute("data-lb");
    if (action === "close") dialog.close();
    else if (action === "next") show(index + 1);
    else if (action === "prev") show(index - 1);
    else if (action === "zoom") setZoom(!zoomed);
  });

  img.addEventListener("click", function () {
    if (swiped) {
      swiped = false;
      return;
    }
    setZoom(!zoomed);
  });

  stage.addEventListener("touchstart", function (e) {
    if (zoomed || !e.changedTouches || !e.changedTouches[0]) return;
    swipeX = e.changedTouches[0].clientX;
  }, { passive: true });

  stage.addEventListener("touchend", function (e) {
    if (swipeX == null || zoomed || !e.changedTouches || !e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - swipeX;
    swipeX = null;
    if (Math.abs(dx) > 48) {
      swiped = true;
      show(dx < 0 ? index + 1 : index - 1);
    }
  }, { passive: true });

  dialog.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" && !zoomed) {
      e.preventDefault();
      show(index + 1);
    } else if (e.key === "ArrowLeft" && !zoomed) {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      setZoom(true);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      setZoom(false);
    }
  });

  dialog.addEventListener("close", function () {
    setZoom(false);
    img.removeAttribute("src");
    if (lastTrigger) lastTrigger.focus();
  });
})();
