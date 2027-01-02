(function () {
  var input = document.getElementById("site-search");
  var status = document.getElementById("search-status");
  var results = document.getElementById("search-results");
  var sections = Array.prototype.slice.call(document.querySelectorAll("main section"));
  var featured = document.getElementById("featured");
  var index = [];

  function norm(s) {
    return String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function itemText(li) {
    return norm(li.textContent);
  }

  function filterLists(q) {
    var shown = 0;
    if (featured) featured.hidden = !!q;
    sections.forEach(function (section) {
      var items = section.querySelectorAll("li");
      var any = false;
      Array.prototype.forEach.call(items, function (li) {
        var match = !q || itemText(li).indexOf(q) !== -1;
        li.hidden = !match;
        if (match) {
          any = true;
          shown += 1;
        }
      });
      var headingMatch = !q || norm(section.textContent).indexOf(q) !== -1;
      section.hidden = q ? !(any || (headingMatch && items.length === 0)) : false;
      if (!q) {
        Array.prototype.forEach.call(items, function (li) { li.hidden = false; });
        section.hidden = false;
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll("main .group"), function (group) {
      group.hidden = !!q && !group.querySelector("li:not([hidden])");
    });
    return shown;
  }

  function score(entry, q, terms) {
    var title = norm(entry.title);
    var excerpt = norm(entry.excerpt);
    var keywords = norm(entry.keywords);
    var url = norm(entry.url);
    var hay = title + " " + excerpt + " " + keywords + " " + url;
    for (var i = 0; i < terms.length; i++) {
      if (hay.indexOf(terms[i]) === -1) return 0;
    }
    var s = 1;
    if (title.indexOf(q) !== -1) s += 8;
    if (title.indexOf(terms[0]) === 0) s += 4;
    if (url.indexOf(q) !== -1) s += 3;
    if (excerpt.indexOf(q) !== -1) s += 2;
    return s;
  }

  function renderResults(q) {
    results.innerHTML = "";
    if (!q) {
      filterLists("");
      results.hidden = true;
      status.textContent = "";
      return;
    }
    var terms = q.split(" ").filter(Boolean);
    var hits = [];
    for (var i = 0; i < index.length; i++) {
      var sc = score(index[i], q, terms);
      if (sc) hits.push({ entry: index[i], score: sc });
    }
    hits.sort(function (a, b) { return b.score - a.score || a.entry.title.localeCompare(b.entry.title); });
    hits = hits.slice(0, 25);

    var listShown = filterLists(q);
    if (!hits.length && !listShown) {
      status.textContent = "No matches for “" + input.value.trim() + "”.";
      results.hidden = true;
      return;
    }
    status.textContent = hits.length
      ? hits.length + " site match" + (hits.length === 1 ? "" : "es") + (listShown ? "; lists filtered below." : ".")
      : "Filtered the lists below.";

    if (!hits.length) {
      results.hidden = true;
      return;
    }
    var ul = document.createElement("ul");
    hits.forEach(function (hit) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = hit.entry.url;
      a.textContent = hit.entry.title;
      li.appendChild(a);
      if (hit.entry.excerpt) {
        var span = document.createElement("span");
        span.className = "desc";
        span.textContent = " (" + hit.entry.excerpt + ")";
        li.appendChild(span);
      }
      ul.appendChild(li);
    });
    results.appendChild(ul);
    results.hidden = false;
  }

  function onInput() {
    renderResults(norm(input.value));
  }

  if (!input) return;
  input.addEventListener("input", onInput);
  input.addEventListener("search", onInput);

  fetch("/simple-search-index.json", { credentials: "same-origin" })
    .then(function (r) {
      if (!r.ok) throw new Error("index " + r.status);
      return r.json();
    })
    .then(function (data) {
      index = Array.isArray(data) ? data : [];
      if (input.value) onInput();
    })
    .catch(function () {
      status.textContent = "Search index could not be loaded. The lists below still work.";
    });
})();
