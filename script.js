/*
 * The story is driven by the scroll position. The book stays pinned to the
 * window while a tall track scrolls past it, and every frame is worked out
 * from how far down the track we are: the page turning, the words being
 * written, the pencil lines, the objects, the light on the desk.
 */
(() => {
  const root = document.documentElement;
  const track = document.getElementById("book-view");
  const stage = track.querySelector(".stage");
  const book = document.getElementById("book");
  const leaves = [...book.querySelectorAll(".leaf")];
  const lights = [...stage.querySelectorAll("[data-light]")];
  const where = document.getElementById("where");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const line = document.getElementById("line");
  const note = document.getElementById("note");
  const noteBody = document.getElementById("note-body");
  const backToBook = document.querySelector("a.resume-only");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const EMAIL = "mei.tzu.en@gmail.com";
  const PAGE_RATIO = 0.74;
  const last = leaves.length - 1;

  // Page ids move to data-page so the browser never tries to jump to them.
  const ids = leaves.map((leaf) => leaf.id);
  leaves.forEach((leaf) => {
    leaf.dataset.page = leaf.id;
    leaf.removeAttribute("id");
  });

  // Which light falls on the desk at which page. In between, they cross-fade.
  const DAY = [
    [0, "morning"],
    [5, "morning"],
    [7, "noon"],
    [8, "noon"],
    [10, "dusk"],
    [12, "dusk"],
    [14, "lamp"],
    [20, "lamp"],
    [21, "morning"],
  ];

  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const ease = (t) => t * t * (3 - 2 * t);

  /* ---------- Language ---------- */

  const isEn = () => root.dataset.lang === "en";
  const showsResume = () => root.classList.contains("show-resume");

  function rememberLang() {
    try {
      localStorage.setItem("preferredLang", isEn() ? "en" : "zh");
    } catch (e) {
      /* storage blocked: the choice lasts for this visit only */
    }
  }

  function setLang(lang) {
    root.dataset.lang = lang;
    root.lang = lang === "en" ? "en" : "zh-Hant";
    rememberLang();
    refreshLabels();
    if (!showsResume()) layout();
  }

  function visibleText(el) {
    const match = el.querySelector(`[lang="${isEn() ? "en" : "zh-Hant"}"]`);
    return (match || el).textContent.trim();
  }

  function refreshLabels() {
    document.title = isEn()
      ? "A story half written | Jamie Mei"
      : "寫到一半的故事 | 梅祖恩 Jamie Mei";
    updateMail();
    // A picture of an object says little to a screen reader, so name it.
    book.querySelectorAll("[data-note]").forEach((obj) => {
      const job = document.querySelector(`[data-job="${obj.dataset.note}"] h3`);
      const name = visibleText(job);
      obj.setAttribute(
        "aria-label",
        isEn() ? `Open the notes from ${name}` : `打開${name}的紀錄`,
      );
    });
  }

  /* ---------- The script: what happens at which scroll position ---------- */

  let single = false; // one page at a time on small screens
  let steps = []; // one entry per spread (or per page when single)
  let height = 0; // height of the stage
  let current = -1; // step on view

  const TEXT = "h2, .prose, .epigraph .hand, .project h3, .project p";
  const THINGS =
    ".obj, .caption, .art, .photo, .visit, .toc li, .skills dt, .skills dd, .paper-lines, .contact";

  // Everything on a page that appears bit by bit, in reading order.
  function itemsOn(leaf) {
    return [...leaf.querySelectorAll(`${TEXT}, ${THINGS}`)]
      .filter((el) => el.getClientRects().length)
      .map((el) => {
        if (!el.matches(TEXT) || !window.Highlight) {
          return { el, weight: el.matches(".obj, .art, .photo") ? 26 : 9 };
        }
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const nodes = [];
        let length = 0;
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.data.trim()) continue;
          if (!node.parentElement.getClientRects().length) continue;
          nodes.push({ node, from: length, to: length + node.length });
          length += node.length;
        }
        const lines = [...el.querySelectorAll("u")].map((u) => {
          const own = nodes.filter((n) => u.contains(n.node));
          return { u, from: own[0]?.from ?? 0, to: own.at(-1)?.to ?? 0 };
        });
        // Latin text has about three times as many letters per idea.
        return {
          el,
          nodes,
          length,
          lines,
          weight: length * (isEn() ? 0.4 : 1),
        };
      });
  }

  function layout() {
    // Remember the place in the story, not the pixel.
    const old = steps[current];
    const place = old && {
      page: old.pages[0],
      part: clamp((scrollY - old.start) / (old.land - old.start || 1)),
    };

    single = innerWidth < 860 || innerHeight < 540;
    book.classList.toggle("single", single);
    height = stage.clientHeight;
    const space = { w: stage.clientWidth - 40, h: height - 130 };
    let w;
    let h;
    if (single) {
      w = Math.min(space.w, 560);
      h = Math.min(space.h, w * 1.9);
    } else {
      h = Math.min(space.h, 860, space.w / 2 / PAGE_RATIO);
      w = h * PAGE_RATIO;
    }
    book.style.setProperty("--pw", `${Math.floor(w)}px`);
    book.style.setProperty("--ph", `${Math.floor(h)}px`);

    const groups = single
      ? leaves.map((_, i) => [i])
      : leaves.flatMap((_, i) => (i === 0 ? [[0]] : i % 2 ? [[i, i + 1]] : []));
    let y = 0;
    steps = groups.map((pages, s) => {
      const items = pages.flatMap((i) => itemsOn(leaves[i]));
      const total = items.reduce((sum, item) => sum + item.weight, 0) || 1;
      let sum = 0;
      items.forEach((item) => {
        item.from = sum / total;
        sum += item.weight;
        item.to = sum / total;
      });
      const turn = s ? height * (single ? 0.55 : 0.8) : 0;
      const read = s ? height * clamp(total * 0.006, 0.45, 1.5) : 0;
      const hold = height * (single ? 0.25 : 0.4);
      const start = y;
      const write = start + turn * 0.8; // the pen starts as the page settles
      const land = write + read;
      y = s === groups.length - 1 ? land : land + hold;
      return { pages, items, start, turn, write, read, land };
    });
    track.style.height = `${Math.ceil(y + height)}px`;

    if (place) {
      const s = stepOf(place.page);
      const step = steps[s];
      jump(step.start + (step.land - step.start) * place.part);
    }
  }

  const stepOf = (page) => steps.findIndex((s) => s.pages.includes(page));

  /* ---------- Drawing one moment of the story ---------- */

  const unwritten = window.Highlight && new Highlight();
  const fresh = window.Highlight && new Highlight();
  if (unwritten) {
    CSS.highlights.set("unwritten", unwritten);
    CSS.highlights.set("fresh", fresh);
  }

  function range(a, aOffset, b, bOffset) {
    const r = new Range();
    r.setStart(a, aOffset);
    r.setEnd(b, bOffset);
    return r;
  }

  function at(item, offset) {
    const hit = item.nodes.find((n) => offset < n.to) || item.nodes.at(-1);
    return [hit.node, clamp(offset - hit.from, 0, hit.node.length)];
  }

  function drawItem(item, t) {
    const p = clamp((t - item.from) / (item.to - item.from));
    if (!item.nodes) {
      const { style } = item.el;
      style.visibility = p > 0 ? "" : "hidden";
      style.opacity = p < 1 ? p : "";
      style.transform = p < 1 ? `translateY(${(1 - ease(p)) * 1.4}em)` : "";
      return;
    }
    if (!item.nodes.length) return;
    const cut = Math.round(p * item.length);
    item.lines.forEach(({ u, from, to }) =>
      u.style.setProperty("--u", clamp((cut - from) / (to - from || 1))),
    );
    if (cut >= item.length) return;
    const end = item.nodes.at(-1).node;
    const soft = Math.min(item.length, cut + 2);
    if (cut > 0) fresh.add(range(...at(item, cut), ...at(item, soft)));
    unwritten.add(range(...at(item, cut ? soft : 0), end, end.length));
  }

  function pose(leaf, angle) {
    leaf.style.transform = angle === null ? "" : `rotateY(${angle}deg)`;
    // Paper edge-on to the light darkens as it lifts.
    leaf.style.filter =
      angle === null
        ? ""
        : `brightness(${1 - 0.28 * Math.sin((Math.abs(angle) * Math.PI) / 180)})`;
    leaf.classList.toggle("turning", angle !== null);
  }

  function draw(y) {
    let s = steps.findLastIndex((step) => y >= step.start);
    s = Math.max(0, s);
    const step = steps[s];
    const before = steps[s - 1];
    let t = step.turn ? clamp((y - step.start) / step.turn) : 1;
    let c = step.read ? clamp((y - step.write) / step.read) : 1;
    if (calm.matches) {
      t = t < 0.5 ? 0 : 1;
      c = 1;
    }
    const open = s === 0 ? 0 : s === 1 ? ease(t) : 1;
    const angle = -180 * ease(t);
    const moving = before && t < 1;

    leaves.forEach((leaf, i) => {
      const here =
        step.pages.includes(i) || (moving && before.pages.includes(i));
      leaf.classList.toggle("on", Boolean(here));
      pose(leaf, null);
    });
    if (moving) {
      // One sheet moves: a right-hand page with a left-hand page on its back.
      pose(leaves[before.pages.at(-1)], angle);
      if (!single) pose(leaves[step.pages[0]], angle + 180);
    }

    if (unwritten) {
      unwritten.clear();
      fresh.clear();
    }
    if (before) before.items.forEach((item) => drawItem(item, 1));
    step.items.forEach((item) => drawItem(item, c));
    // On short screens the page itself moves up while it is being read.
    step.pages.forEach((i) => {
      const inner = leaves[i].firstElementChild;
      inner.scrollTop = (inner.scrollHeight - inner.clientHeight) * ease(c);
    });

    const from = before ? before.pages[0] : 0;
    const pageNow = from + (step.pages[0] - from) * ease(t);
    book.style.setProperty("--open", single ? 1 : open);
    book.style.setProperty("--read", pageNow / last);
    book.classList.toggle("closed", open === 0);
    light(pageNow, y);

    const shown = t < 0.5 ? s - 1 : s;
    if (shown !== current) arrive(Math.max(0, shown));
  }

  function light(pageNow, y) {
    const next = Math.max(
      1,
      DAY.findIndex(([p]) => p >= pageNow),
    );
    const [p0, a] = DAY[pageNow >= DAY.at(-1)[0] ? DAY.length - 1 : next - 1];
    const [p1, b] = DAY[pageNow >= DAY.at(-1)[0] ? DAY.length - 1 : next];
    const mix = p1 > p0 ? clamp((pageNow - p0) / (p1 - p0)) : 1;
    lights.forEach((el) => {
      const name = el.dataset.light;
      el.style.opacity = (name === a ? 1 - mix : 0) + (name === b ? mix : 0);
    });
    // The sun keeps moving, so the shadows drift a little all the way through.
    const drift = calm.matches ? 0 : (y / (track.offsetHeight || 1)) * 9 - 4.5;
    stage.style.setProperty("--drift", `${drift.toFixed(2)}%`);
  }

  // A new step is on view: update the words around the book.
  let hashTimer = 0;
  function arrive(s) {
    current = s;
    const { pages } = steps[s];
    prevBtn.disabled = s === 0;
    nextBtn.disabled = s === steps.length - 1;
    where.textContent = placeName(pages);
    backToBook.href = `#${ids[pages[0]]}`;
    clearTimeout(hashTimer);
    const asked = location.hash;
    hashTimer = setTimeout(() => {
      // A link followed in the meantime must not be overwritten.
      if (showsResume() || location.hash !== asked) return;
      const hash = s ? `#${ids[pages[0]]}` : location.pathname;
      history.replaceState(null, "", hash + (s ? "" : location.search));
    }, 250);
  }

  function placeName(pages) {
    if (pages[0] === 0) return isEn() ? "Cover" : "封面";
    // The nearest heading at or before this page names the place.
    for (let i = pages.at(-1); i > 0; i--) {
      const heading = leaves[i].querySelector("h2");
      if (heading) return visibleText(heading);
    }
    return isEn() ? "Opening page" : "扉頁";
  }

  /* ---------- Following the scroll ---------- */

  let shownY = 0; // trails the real position a little, which smooths wheel steps
  let frame = 0;
  let ride = null; // a scroll we are doing on the reader's behalf

  function tick(now) {
    frame = 0;
    if (showsResume() || !steps.length) return;
    if (ride) {
      const t = clamp((now - ride.began) / ride.ms);
      scrollTo(0, ride.from + (ride.to - ride.from) * ease(t));
      if (t === 1) ride = null;
    }
    const gap = scrollY - shownY;
    shownY = calm.matches || Math.abs(gap) < 0.5 ? scrollY : shownY + gap * 0.2;
    draw(shownY);
    if (ride || shownY !== scrollY) wake();
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function jump(y) {
    ride = null;
    scrollTo(0, y);
    shownY = scrollY;
    draw(shownY);
    wake();
  }

  function rideTo(y, ms) {
    if (calm.matches) return jump(y);
    ride = { from: scrollY, to: y, ms, began: performance.now() };
    wake();
  }

  function goToStep(s) {
    s = clamp(s, 0, steps.length - 1);
    goal = s;
    const far = Math.abs(s - current) > 1;
    // Far away: open the book there, then let the page write itself.
    if (far && s) jump(steps[s].start + steps[s].turn);
    rideTo(steps[s].land, far ? 1300 : s > current ? 2000 : 1100);
  }

  let goal = 0;
  const turn = (direction) => goToStep((ride ? goal : current) + direction);

  /* ---------- Plain resume and links ---------- */

  const OLD_IDS = { home: "cover", about: "prologue" }; // the previous site

  function pageFromHash() {
    const id = location.hash.slice(1);
    return Math.max(0, ids.indexOf(OLD_IDS[id] || id));
  }

  function route(instant) {
    const wasResume = showsResume();
    root.classList.toggle("show-resume", location.hash === "#resume");
    if (showsResume()) {
      ride = null;
      scrollTo(0, 0);
      return;
    }
    if (wasResume || !steps.length) {
      steps = [];
      layout();
    }
    const s = stepOf(pageFromHash());
    if (instant || wasResume) {
      current = -1;
      jump(steps[s].land);
    } else {
      goToStep(s);
    }
  }

  function updateMail() {
    const subject = isEn() ? "The next chapter" : "下一章";
    const body = line.value.trim();
    document.getElementById("send-line").href =
      `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}` +
      (body ? `&body=${encodeURIComponent(body)}` : "");
    line.parentElement.classList.toggle("filled", line.value !== "");
  }

  /* ---------- Events ---------- */

  addEventListener("scroll", wake, { passive: true });
  // The reader always wins over a scroll of ours.
  ["wheel", "touchstart", "mousedown"].forEach((type) =>
    addEventListener(type, () => (ride = null), { passive: true }),
  );

  prevBtn.addEventListener("click", () => turn(-1));
  nextBtn.addEventListener("click", () => turn(1));
  book.querySelector("[data-next]").addEventListener("click", () => turn(1));
  document.querySelector("[data-goto]").addEventListener("click", (e) => {
    goToStep(stepOf(ids.indexOf(e.currentTarget.dataset.goto)));
  });
  book.querySelector(".toc").addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    goToStep(stepOf(ids.indexOf(link.hash.slice(1))));
  });
  document
    .getElementById("lang-toggle")
    .addEventListener("click", () => setLang(isEn() ? "zh" : "en"));
  // The simple version reads the same setting, so it opens in the same language.
  document
    .getElementById("classic-link")
    .addEventListener("click", rememberLang);
  document.getElementById("print").addEventListener("click", () => print());
  line.addEventListener("input", updateMail);

  book.addEventListener("click", (e) => {
    const obj = e.target.closest("[data-note]");
    if (!obj) return;
    const job = document.querySelector(`[data-job="${obj.dataset.note}"]`);
    noteBody.replaceChildren(
      ...[...job.children].map((n) => n.cloneNode(true)),
    );
    noteBody.querySelector("h3").id = "note-title";
    note.showModal();
  });
  note.addEventListener("click", (e) => {
    if (e.target === note) note.close(); // the backdrop
  });

  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (note.open || showsResume() || e.target === line) return;
    if (e.key === "ArrowRight") turn(1);
    else if (e.key === "ArrowLeft") turn(-1);
    else {
      if (e.key !== "Enter" && e.key !== "Tab") ride = null;
      return;
    }
    e.preventDefault();
  });

  let touch = null;
  book.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      touch =
        e.touches.length === 1 && e.target !== line
          ? { x: t.clientX, y: t.clientY }
          : null;
    },
    { passive: true },
  );
  book.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      turn(dx < 0 ? 1 : -1);
    }
  });

  addEventListener("hashchange", () => route(false));
  calm.addEventListener("change", wake);
  // The stage only changes size for real resizes, not for a phone's address bar.
  new ResizeObserver(() => {
    if (showsResume() || !steps.length) return;
    if (stage.clientHeight === height && !widthChanged()) return;
    layout();
  }).observe(stage);

  let lastWidth = innerWidth;
  function widthChanged() {
    const changed = innerWidth !== lastWidth;
    lastWidth = innerWidth;
    return changed;
  }

  /* ---------- Start ---------- */

  history.scrollRestoration = "manual";
  refreshLabels();
  route(true);
  // Text measures differently once the real fonts are in.
  document.fonts.ready.then(() => {
    if (!showsResume()) layout();
  });
})();
