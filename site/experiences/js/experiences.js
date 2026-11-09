/* /experiences: promo cards and the "Watch. Sip. Repeat." YouTube carousel (CQCC-39).
   Videos load as youtube-nocookie iframes only when played, so no YouTube requests happen before a click. */
(function () {
  "use strict";

  var version = (document.currentScript && document.currentScript.src.split("?v=")[1]) || "";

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

  /* Card = image (with the promotion's disclaimer, as drawn in Figma) and the title below it (Campaign page V1). */
  function initPromos(promos) {
    var list = $("promo-list");
    promos.forEach(function (p) {
      var li = el("li");
      if (p.mobileOrder) li.style.setProperty("--m-order", p.mobileOrder);
      var a = el("a", "promo");
      a.href = p.url;
      a.target = "_blank";
      a.rel = "noopener";
      var frame = el("span", "promo__img");
      var img = el("img");
      img.src = p.img;
      /* 8x copy for zoomed-in viewing: browsers pick it only when the card needs more than 4x pixels
         (e.g. page zoom), so normal page weight is unchanged and the printed disclaimer stays sharp. */
      img.srcset = p.img + " 1432w, " + p.img.replace(/\.webp$/, "-8x.webp") + " 2864w";
      img.sizes = "(min-width: 768px) 358px, calc((100vw - 48px) / 2)";
      img.alt = "";
      img.width = 714;
      img.height = 402;
      img.loading = "lazy";
      frame.appendChild(img);
      a.appendChild(frame);
      var title = el("p", "promo__title");
      var brand = el("span", "promo__brand", p.brand);
      brand.appendChild(el("span", "promo__reg", "®"));
      title.appendChild(brand);
      title.appendChild(document.createTextNode(" " + p.name));
      title.appendChild(el("span", "visually-hidden", " (opens in a new tab)"));
      a.appendChild(title);
      li.appendChild(a);
      list.appendChild(li);
    });
  }


  function initCarousel(videos, start) {
    var stage = $("carousel-stage");
    var dots = $("carousel-dots");
    var n = videos.length;
    var current = start % videos.length;
    var swiped = false;
    var slides = videos.map(function (v, i) {
      var s = el("div", "slide");
      s.setAttribute("role", "group");
      s.setAttribute("aria-roledescription", "slide");
      s.setAttribute("aria-label", (i + 1) + " of " + n + ": " + v.title);
      var poster = el("button", "slide__poster");
      poster.type = "button";
      poster.setAttribute("aria-label", "Play " + v.title);
      var img = el("img");
      img.src = v.img;
      img.alt = "";
      img.loading = i === current ? "eager" : "lazy";
      img.draggable = false;
      poster.appendChild(img);
      var play = el("img", "slide__play");
      play.src = "img/icon-play.svg";
      play.alt = "";
      poster.appendChild(play);
      poster.addEventListener("click", function () {
        if (swiped) { swiped = false; return; }
        if (i !== current) { go(i); return; }
        playVideo(s, v);
      });
      s.appendChild(poster);
      stage.appendChild(s);

      var d = el("button", "carousel__dot");
      d.type = "button";
      d.setAttribute("aria-label", "Show " + v.title);
      d.appendChild(el("span"));
      d.addEventListener("click", function () { go(i); });
      dots.appendChild(d);
      return s;
    });

    function playVideo(slide, v) {
      if (slide.querySelector("iframe")) return;
      var f = el("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(v.id) + "?autoplay=1&rel=0&playsinline=1";
      f.title = v.title;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      slide.appendChild(f);
      slide.classList.add("is-playing");
      f.focus();
    }
    function stopVideo(slide) {
      var f = slide.querySelector("iframe");
      if (f) slide.removeChild(f);
      slide.classList.remove("is-playing");
    }

    function layout() {
      slides.forEach(function (s, i) {
        var rel = (i - current + n) % n;
        s.classList.remove("is-active", "is-prev", "is-next", "is-hidden");
        if (rel === 0) s.classList.add("is-active");
        else if (rel === 1) s.classList.add("is-next");
        else if (rel === n - 1) s.classList.add("is-prev");
        else s.classList.add("is-hidden");
        if (rel !== 0) stopVideo(s);
        s.setAttribute("aria-hidden", rel === 0 ? "false" : "true");
        s.querySelector(".slide__poster").tabIndex = rel === 0 ? 0 : -1;
      });
      Array.prototype.forEach.call(dots.children, function (d, i) {
        d.setAttribute("aria-current", i === current ? "true" : "false");
      });
    }
    function go(i) {
      current = (i + n) % n;
      layout();
    }

    // Drag (touch / pen / mouse) and trackpad swipe: the slides follow the pointer, then snap — one slide past
    // the threshold, otherwise back (QA BUG-EXP-001). Small movements stay clicks.
    function setDrag(px) {
      stage.classList.toggle("is-dragging", px !== 0);
      stage.style.setProperty("--drag", px + "px");
    }
    function threshold() { return Math.min(80, stage.offsetWidth * 0.1); }
    function settle(dx) {
      setDrag(0);
      if (Math.abs(dx) >= threshold()) go(current + (dx < 0 ? 1 : -1));
    }
    var drag = null;
    stage.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      drag = { x: e.clientX, dx: 0, on: false };
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag) return;
      drag.dx = e.clientX - drag.x;
      if (!drag.on && Math.abs(drag.dx) > 6) {
        drag.on = true;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
      }
      if (drag.on) setDrag(drag.dx);
    });
    function endDrag(e, cancelled) {
      var d = drag;
      drag = null;
      if (!d) return;
      if (!cancelled) d.dx = e.clientX - d.x; // also counts a swipe whose move events were dropped
      if (!d.on && (cancelled || Math.abs(d.dx) <= 6)) return;
      swiped = true;
      setTimeout(function () { swiped = false; }, 50);
      settle(cancelled ? 0 : d.dx);
    }
    stage.addEventListener("pointerup", function (e) { endDrag(e, false); });
    stage.addEventListener("pointercancel", function (e) { endDrag(e, true); });
    stage.addEventListener("dragstart", function (e) { e.preventDefault(); });
    // A trackpad swipe ends in a glide of shrinking events. After a slide change the glide is ignored, but events
    // that grow again (a new swipe during the glide) or a pause start the next swipe — so swipes never get stuck.
    var wheel = { acc: 0, locked: false, last: 0, at: 0, idle: null };
    stage.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      var d = e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.offsetWidth : 1), a = Math.abs(d);
      clearTimeout(wheel.idle);
      wheel.idle = setTimeout(function () {
        wheel.locked = false;
        wheel.last = 0;
        if (wheel.acc) { wheel.acc = 0; setDrag(0); }
      }, 120);
      if (wheel.locked && a > wheel.last * 1.5 + 2 && Date.now() - wheel.at > 200) wheel.locked = false;
      wheel.last = a;
      if (wheel.locked) return;
      wheel.acc += d;
      setDrag(-wheel.acc);
      if (Math.abs(wheel.acc) >= threshold()) {
        var dir = wheel.acc > 0 ? 1 : -1;
        wheel.acc = 0;
        wheel.locked = true;
        wheel.at = Date.now();
        setDrag(0);
        go(current + dir);
      }
    }, { passive: false });
    $("carousel").addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { go(current + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { go(current - 1); e.preventDefault(); }
    });
    layout();
  }

  getJSON("data/promos.json").then(function (d) { initPromos(d.promos); }).catch(function (e) { if (window.console) console.error(e); });
  getJSON("data/videos.json").then(function (d) { initCarousel(d.videos, d.start || 0); }).catch(function (e) { if (window.console) console.error(e); });
})();
