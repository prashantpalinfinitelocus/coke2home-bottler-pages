/* /mfgaddress: plant tiles + search, View all table (with COPY buttons), brand trail.
   Data lives in data/*.json so it can be replaced without touching this file. */
(function () {
  "use strict";

  var version = (document.currentScript && document.currentScript.src.split("?v=")[1]) || "";
  var BRAND_URL = "https://www.coca-cola.com/in/en/brands/";
  var TILTS = [-12, 10, -9, 12, -14, 9];

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function getJSON(path) {
    return fetch(path + (version ? "?v=" + version : ""), { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error(path + " " + r.status);
      return r.json();
    });
  }

  /* ---------- copy to clipboard ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var t = el("textarea");
      t.value = text;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(t);
      ok ? resolve() : reject(new Error("copy failed"));
    });
  }
  function onCopy(btn, number, labelEl) {
    copyText(number).then(function () {
      btn.classList.add("is-done");
      labelEl.textContent = "Copied";
      $("copy-status").textContent = "FSSAI licence number " + number + " copied";
      setTimeout(function () {
        btn.classList.remove("is-done");
        labelEl.textContent = "Copy";
      }, 1600);
    }, function () {
      $("copy-status").textContent = "Could not copy. The number is " + number;
    });
  }

  /* ---------- plants ---------- */
  function plantCard(p) {
    var card = el("article", "plant-card");
    card.dataset.code = p.code;
    card.appendChild(el("p", "plant-card__code", p.code));
    card.appendChild(el("p", "plant-card__addr", p.address));
    var lic = el("p", "plant-card__lic");
    lic.appendChild(el("span", "plant-card__lic-label", "FSSAI Lic."));
    lic.appendChild(el("span", "plant-card__lic-no", p.fssai));
    card.appendChild(lic);
    return card;
  }

  function plantRow(p) {
    var tr = el("tr");
    var code = el("td");
    code.appendChild(el("span", "plant-table__code", p.code));
    tr.appendChild(code);
    tr.appendChild(el("td", "plant-table__addr", p.address));
    var lic = el("td");
    lic.appendChild(el("span", "plant-table__lic", p.fssai));
    var btn = el("button", "btn-copy");
    btn.type = "button";
    var label = el("span", null, "Copy");
    btn.appendChild(label);
    btn.appendChild(el("span", "visually-hidden", " FSSAI licence number " + p.fssai));
    btn.addEventListener("click", function () { onCopy(btn, p.fssai, label); });
    lic.appendChild(btn);
    tr.appendChild(lic);
    return tr;
  }

  /* Plant code = first three characters of the batch number on the can (CQCC-24: search by plant code only).
     A pasted batch number (longer than 3) falls back to its first three characters. */
  function findPlants(plants, raw) {
    var q = raw.toUpperCase().replace(/\s+/g, "");
    if (!q) return plants;
    var byCode = plants.filter(function (p) { return p.code.indexOf(q) === 0; });
    if (byCode.length) return byCode;
    if (q.length > 3) {
      var head = q.slice(0, 3);
      var batch = plants.filter(function (p) { return p.code === head; });
      if (batch.length) return batch;
    }
    return [];
  }

  function initPlants(plants) {
    var list = $("plant-list");
    var empty = $("plant-empty");
    var cards = plants.map(plantCard);
    cards.forEach(function (c) { list.appendChild(c); });
    var rows = $("plant-rows");
    plants.forEach(function (p) { rows.appendChild(plantRow(p)); });

    var input = $("plant-q");
    function apply() {
      var raw = input.value;
      var hits = findPlants(plants, raw);
      var codes = {};
      hits.forEach(function (p) { codes[p.code] = true; });
      var filtering = raw.trim() !== "";
      cards.forEach(function (c) {
        var on = !!codes[c.dataset.code];
        c.hidden = !on;
        c.classList.toggle("is-match", filtering && on && hits.length <= 2);
      });
      list.scrollLeft = 0;
      if (!hits.length) {
        empty.textContent = "No plant found for “" + raw.trim() + "”. Check the first three characters of the batch number printed on the bottom of your can.";
        empty.hidden = false;
        list.hidden = true;
      } else {
        empty.hidden = true;
        list.hidden = false;
      }
    }
    input.addEventListener("input", apply);
    dragScroll(list);
    $("plant-search").addEventListener("submit", function (e) { e.preventDefault(); apply(); input.blur(); });
  }

  /* The design shows no scrollbar: let mouse users drag the card row (touch and trackpads scroll natively). */
  function dragScroll(row) {
    var startX = 0, startLeft = 0, dragging = false, moved = false;
    row.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft;
    });
    window.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) { moved = true; row.style.scrollSnapType = "none"; row.style.cursor = "grabbing"; }
      if (moved) row.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!dragging) return;
      dragging = false; row.style.scrollSnapType = ""; row.style.cursor = "";
    });
    row.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  function initDialog() {
    var dlg = $("plant-dialog");
    var opener = $("view-all");
    function open() {
      if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
      document.documentElement.style.overflow = "hidden";
      dlg.querySelector(".table-dialog__scroll").focus(); // no focus ring on tap; Tab reaches ×, Esc closes
    }
    function close() {
      if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
    }
    opener.addEventListener("click", open);
    $("plant-dialog-close").addEventListener("click", close);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener("close", function () {
      document.documentElement.style.overflow = "";
      opener.focus();
    });
  }

  /* ---------- brand trail ---------- */
  function brandItem(b, i, decorative) {
    var a = el("a", "brand");
    a.href = BRAND_URL + b.slug;
    a.target = "_blank";
    a.rel = "noopener";
    a.style.setProperty("--brand", b.color);
    a.style.setProperty("--tilt", TILTS[i % TILTS.length] + "deg");
    if (decorative) { a.tabIndex = -1; a.setAttribute("aria-hidden", "true"); }
    else a.setAttribute("aria-label", b.name + " (opens in a new tab)");
    var mark = el("span", "brand__mark");
    mark.appendChild(el("span", "brand__circle"));
    var bottle = el("span", "brand__bottle");
    var img = el("img");
    img.src = "img/brands/" + b.slug + ".webp";
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    bottle.appendChild(img);
    mark.appendChild(bottle);
    mark.appendChild(el("span", "brand__cta", "Explore"));
    a.appendChild(mark);
    var name = el("span", "brand__name", b.name);
    name.appendChild(el("sup", null, "®"));
    a.appendChild(name);
    return a;
  }

  function initTrail(cfg) {
    var rows = document.querySelectorAll(".trail__row");
    var half = Math.ceil(cfg.brands.length / cfg.rows);
    var sets = [cfg.brands.slice(0, half), cfg.brands.slice(half)];

    function build() {
      Array.prototype.forEach.call(rows, function (row, r) {
        var track = row.querySelector(".trail__track");
        track.textContent = "";
        sets[r].forEach(function (b, i) { track.appendChild(brandItem(b, i + r * 3, false)); });
        var setWidth = track.scrollWidth;
        // Repeat the set until one copy can scroll fully past the screen without showing a gap.
        var copies = Math.max(2, Math.ceil(window.innerWidth / setWidth) + 1);
        for (var c = 1; c < copies; c++) {
          sets[r].forEach(function (b, i) { track.appendChild(brandItem(b, i + r * 3, true)); });
        }
        track.style.setProperty("--set", setWidth + "px");
        track.style.setProperty("--loop", cfg.secondsPerLoop + "s");
      });
    }
    build();
    var lastW = window.innerWidth, t;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        if (Math.abs(window.innerWidth - lastW) > 40) { lastW = window.innerWidth; build(); }
      }, 200);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  }

  function fail(err) {
    if (window.console) console.error(err);
    var empty = $("plant-empty");
    empty.textContent = "The plant list could not be loaded. Please refresh the page.";
    empty.hidden = false;
  }

  getJSON("data/plants.json").then(function (d) { initPlants(d.plants); }).catch(fail);
  getJSON("data/brands.json").then(initTrail).catch(function (e) { if (window.console) console.error(e); });
  initDialog();
})();
