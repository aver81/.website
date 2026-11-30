(function () {
  var root = document.documentElement;
  var track = document.getElementById("track");
  var stage = document.getElementById("stage");
  var chrome = document.querySelector(".chrome");
  var toggle = document.getElementById("motion-toggle");
  var pageNum = document.getElementById("page-num");
  var pageName = document.getElementById("page-name");
  var sheets = Array.prototype.slice.call(document.querySelectorAll(".sheet"));
  var swatches = Array.prototype.slice.call(document.querySelectorAll("[data-theme-set]"));
  var THEMES = ["slate", "harbor", "graphite", "ink"];

  var titles = ["Entry", "Future Today", "Mu Sigma", "Prototype"];
  var railList = document.getElementById("rail-list");
  var railProgress = document.getElementById("rail-progress");
  var railItems = [];

  // Scroll distances are in viewport heights. Reading travel is 1:1 with
  // the overflow, so the page plane stays still while the text moves.
  var FLY_VH = 0.68;
  var LEAD_VH = 0.42;
  var TAIL_VH = 0.28;
  var SHORT_HOLD_VH = 0.78;
  var Z_FAR = 1180;
  var Z_NEAR = 400;

  var segments = sheets.map(function (page) {
    return {
      page: page,
      frame: page.querySelector(".sheet-frame"),
      body: page.querySelector(".sheet-body"),
      overflow: 0,
      lead: 0,
      travel: 0,
      tail: 0,
      hold: 0,
      fly: 0,
      _t: "",
      _o: "",
      _h: null,
      _y: null
    };
  });

  var total = 1;
  var flying = false;
  var active = 0;
  var raf = 0;
  var lastW = window.innerWidth;
  var lastH = window.innerHeight;

  function isFly() {
    return root.classList.contains("fly");
  }

  function smoother(t) {
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function syncChrome() {
    var height = chrome.offsetHeight;
    root.style.setProperty("--chrome", height + "px");
    root.style.setProperty("--vh", window.innerHeight + "px");
  }

  function contentOverflow(seg) {
    var body = seg.body;
    var prevMin = body.style.minHeight;
    var prevJustify = body.style.justifyContent;
    body.style.minHeight = "0px";
    body.style.justifyContent = "flex-start";
    var overflow = body.scrollHeight - seg.frame.clientHeight;
    body.style.minHeight = prevMin;
    body.style.justifyContent = prevJustify;
    if (overflow < 4) overflow = 0;
    return Math.round(Math.max(0, overflow));
  }

  function measure() {
    syncChrome();
    var vh = window.innerHeight;
    var fly = Math.round(vh * FLY_VH);
    var leadLong = Math.round(vh * LEAD_VH);
    var tail = Math.round(vh * TAIL_VH);
    var shortHold = Math.round(vh * SHORT_HOLD_VH);

    segments.forEach(function (seg, i) {
      var overflow = contentOverflow(seg);
      seg.page.classList.toggle("has-overflow", overflow > 0);
      seg.overflow = overflow;
      if (overflow > 0) {
        seg.lead = leadLong;
        seg.travel = overflow;
        seg.tail = tail;
      } else {
        seg.lead = shortHold;
        seg.travel = 0;
        seg.tail = 0;
      }
      seg.hold = seg.lead + seg.travel + seg.tail;
      seg.fly = i === segments.length - 1 ? 0 : fly;
    });

    total = segments.reduce(function (sum, seg) {
      return sum + seg.hold + seg.fly;
    }, 0);

    if (isFly()) track.style.height = total + window.innerHeight + "px";
    layoutRail();
  }

  function sectionStart(i) {
    if (!isFly()) {
      var top = sheets[i].getBoundingClientRect().top + window.scrollY - chrome.offsetHeight - 16;
      return Math.max(0, top);
    }
    var dest = 0;
    for (var k = 0; k < i; k++) dest += segments[k].hold + segments[k].fly;
    return dest;
  }

  function scrollSpan() {
    if (isFly()) return Math.max(1, total);
    return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  function layoutRail() {
    if (!railItems.length) return;
    var span = scrollSpan();
    var height = railList.clientHeight || 1;
    var pad = 10;
    var usable = Math.max(1, height - pad * 2);
    for (var i = 0; i < railItems.length; i++) {
      var t = sectionStart(i) / span;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      railItems[i].parentNode.style.top = pad + t * usable + "px";
    }
    setProgress();
  }

  function setProgress() {
    if (!railProgress || !railItems.length) return;
    var span = scrollSpan();
    var y = window.scrollY;
    if (y < 0) y = 0;
    var p = y / span;
    if (p < 0) p = 0;
    if (p > 1) p = 1;
    railProgress.style.height = (p * 100).toFixed(2) + "%";
  }

  function readY(seg, local) {
    if (seg.travel <= 0) return 0;
    var into = local - seg.lead;
    if (into <= 0) return 0;
    if (into >= seg.travel) return -seg.overflow;
    return -Math.round(into);
  }

  function applySheet(seg, z, opacity, drift) {
    var transform = z === 0 && drift === 0 ? "none" : "translate3d(0," + drift + "px," + z + "px)";
    var o = opacity <= 0.012 ? "0" : opacity >= 0.995 ? "1" : opacity.toFixed(3);
    var hidden = o === "0";
    if (seg._t !== transform) {
      seg._t = transform;
      seg.page.style.transform = transform;
    }
    if (seg._o !== o) {
      seg._o = o;
      seg.page.style.opacity = o;
    }
    if (seg._h !== hidden) {
      seg._h = hidden;
      seg.page.style.visibility = hidden ? "hidden" : "visible";
      seg.page.setAttribute("aria-hidden", hidden ? "true" : "false");
      seg.page.style.pointerEvents = hidden ? "none" : "auto";
    }
  }

  function applyBody(seg, y) {
    if (seg._y === y) return;
    seg._y = y;
    seg.body.style.transform = y === 0 ? "none" : "translate3d(0," + y + "px,0)";
  }

  function setMore(seg, show) {
    if (seg._more === show) return;
    seg._more = show;
    seg.page.classList.toggle("has-more", show);
  }

  function setActive(i) {
    if (active !== i) {
      active = i;
      pageNum.textContent = i < 9 ? "0" + (i + 1) : String(i + 1);
      pageName.textContent = titles[i];
    }
    for (var n = 0; n < railItems.length; n++) {
      railItems[n].setAttribute("aria-current", n === i ? "true" : "false");
    }
  }

  function goTo(i) {
    if (i < 0) i = 0;
    if (i > segments.length - 1) i = segments.length - 1;
    window.scrollTo(0, sectionStart(i));
    if (isFly()) update();
    else setActive(i);
    setProgress();
    try {
      history.replaceState(null, "", "#" + sheets[i].id);
    } catch (err) {}
  }

  function settle(i, local) {
    if (flying) {
      flying = false;
      stage.classList.remove("is-flying");
    }
    setActive(i);
    for (var j = 0; j < segments.length; j++) {
      var seg = segments[j];
      if (j === i) {
        var y = readY(seg, local);
        applySheet(seg, 0, 1, 0);
        applyBody(seg, y);
        setMore(seg, seg.overflow > 0 && -y < seg.overflow - 2);
      } else if (j < i) {
        applySheet(seg, Z_NEAR, 0, 0);
        applyBody(seg, 0);
        setMore(seg, false);
      } else {
        applySheet(seg, -Z_FAR, 0, 0);
        applyBody(seg, 0);
        setMore(seg, false);
      }
    }
  }

  function flyBetween(i, e) {
    if (!flying) {
      flying = true;
      stage.classList.add("is-flying");
    }
    setActive(e < 0.46 ? i : i + 1);

    // The page in front leaves over the first half. The next page then
    // finishes the approach on its own, so it can settle without a ghost over the type.
    var leaveT = (e - 0.02) / 0.46;
    if (leaveT < 0) leaveT = 0;
    if (leaveT > 1) leaveT = 1;
    var leave = leaveT * leaveT * (3 - 2 * leaveT);
    var zOut = Math.round(220 * leave);
    var drift = Math.round(-84 * leave);
    var oOut = 1 - leave;
    var zIn = Math.round(-Z_FAR * (1 - e));
    var oIn = (e - 0.18) / 0.34;
    if (oIn < 0) oIn = 0;
    if (oIn > 1) oIn = 1;

    for (var j = 0; j < segments.length; j++) {
      var seg = segments[j];
      setMore(seg, false);
      if (j === i) {
        applySheet(seg, zOut, oOut, drift);
        applyBody(seg, seg.overflow ? -seg.overflow : 0);
      } else if (j === i + 1) {
        applySheet(seg, zIn, oIn, 0);
        applyBody(seg, 0);
      } else if (j < i) {
        applySheet(seg, Z_NEAR, 0, 0);
        applyBody(seg, 0);
      } else {
        applySheet(seg, -Z_FAR, 0, 0);
        applyBody(seg, 0);
      }
    }
  }

  function update() {
    raf = 0;
    if (!isFly()) return;
    var y = window.scrollY;
    if (y < 0) y = 0;
    var cursor = 0;
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      var holdEnd = cursor + seg.hold;
      if (y < holdEnd || seg.fly === 0) {
        settle(i, y - cursor);
        return;
      }
      var flyEnd = holdEnd + seg.fly;
      if (y < flyEnd) {
        flyBetween(i, smoother((y - holdEnd) / seg.fly));
        return;
      }
      cursor = flyEnd;
    }
    var last = segments.length - 1;
    settle(last, segments[last].hold);
  }

  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (isFly()) update();
      setProgress();
    });
  }

  function clearSheets() {
    flying = false;
    stage.classList.remove("is-flying");
    segments.forEach(function (seg) {
      seg.page.style.transform = "";
      seg.page.style.opacity = "";
      seg.page.style.visibility = "";
      seg.page.style.pointerEvents = "";
      seg.page.removeAttribute("aria-hidden");
      seg.body.style.transform = "";
      seg._t = "";
      seg._o = "";
      seg._h = null;
      seg._y = null;
    });
  }

  function syncToggle() {
    var fly = isFly();
    toggle.setAttribute("aria-pressed", fly ? "false" : "true");
  }

  function setMode(fly, persist) {
    var keep = active;
    if (keep < 0) keep = 0;
    if (persist) {
      try {
        sessionStorage.setItem("av-layout", fly ? "fly" : "straight");
      } catch (err) {}
    }
    if (fly) root.classList.add("fly");
    else root.classList.remove("fly");
    syncToggle();

    if (!fly) {
      track.style.height = "";
      clearSheets();
      var seg = segments[keep];
      var top = seg.page.getBoundingClientRect().top + window.scrollY - chrome.offsetHeight - 16;
      window.scrollTo(0, Math.max(0, top));
      setActive(keep);
      layoutRail();
      return;
    }

    clearSheets();
    measure();
    var dest = 0;
    for (var i = 0; i < keep; i++) dest += segments[i].hold + segments[i].fly;
    window.scrollTo(0, dest);
    update();
    layoutRail();
  }

  toggle.addEventListener("click", function () {
    setMode(!isFly(), true);
  });

  function setTheme(name, persist) {
    if (THEMES.indexOf(name) < 0) name = "slate";
    root.setAttribute("data-theme", name);
    swatches.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-theme-set") === name ? "true" : "false");
    });
    if (persist) {
      try {
        sessionStorage.setItem("av-theme", name);
      } catch (err) {}
    }
    requestAnimationFrame(function () {
      measure();
      if (isFly()) update();
      layoutRail();
    });
  }

  swatches.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setTheme(btn.getAttribute("data-theme-set"), true);
    });
  });
  setTheme(root.getAttribute("data-theme") || "slate", false);

  window.addEventListener("scroll", onScroll, { passive: true });

  window.addEventListener("resize", function () {
    var w = window.innerWidth;
    var h = window.innerHeight;
    if (w === lastW && Math.abs(h - lastH) < 80) return;
    var fraction = total > 0 ? window.scrollY / total : 0;
    lastW = w;
    lastH = h;
    measure();
    if (isFly()) {
      window.scrollTo(0, Math.max(0, Math.min(total - 1, fraction * total)));
      update();
    }
    layoutRail();
  });

  if (window.IntersectionObserver) {
    var watcher = new IntersectionObserver(
      function (entries) {
        if (isFly()) return;
        var best = null;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          if (!best || entry.intersectionRatio > best.intersectionRatio) best = entry;
        });
        if (!best) return;
        var idx = sheets.indexOf(best.target);
        if (idx >= 0) setActive(idx);
      },
      { threshold: [0.35, 0.55, 0.75] }
    );
    sheets.forEach(function (sheet) {
      watcher.observe(sheet);
    });
  }

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  function onMotionChange() {
    var saved = null;
    try {
      saved = sessionStorage.getItem("av-layout");
    } catch (err) {}
    if (saved) return;
    setMode(!motionQuery.matches, false);
  }
  if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);

  try {
    history.scrollRestoration = "manual";
  } catch (err) {}

  if (railList) {
    titles.forEach(function (title, i) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rail-item";
      btn.setAttribute("aria-current", i === 0 ? "true" : "false");
      var label = document.createElement("span");
      label.className = "rail-label";
      label.textContent = title;
      var tick = document.createElement("span");
      tick.className = "rail-tick";
      tick.setAttribute("aria-hidden", "true");
      btn.appendChild(label);
      btn.appendChild(tick);
      btn.addEventListener("click", function () {
        goTo(i);
      });
      li.appendChild(btn);
      railList.appendChild(li);
      railItems.push(btn);
    });
  }

  syncToggle();
  measure();
  if (isFly()) update();
  layoutRail();
  root.classList.add("is-ready");

  var hash = location.hash.replace("#", "");
  if (hash) {
    var jump = sheets.findIndex(function (sheet) { return sheet.id === hash; });
    if (jump >= 0) goTo(jump);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      var y = window.scrollY;
      measure();
      if (!isFly()) return;
      if (Math.abs(window.scrollY - y) < 2) update();
    });
  }
})();
