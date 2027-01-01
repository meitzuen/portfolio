(() => {
  const root = document.documentElement;
  const book = document.getElementById("book");
  const leaves = [...book.querySelectorAll(".leaf")];
  const where = document.getElementById("where");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const line = document.getElementById("line");
  const note = document.getElementById("note");
  const noteBody = document.getElementById("note-body");
  const backToBook = document.querySelector("a.resume-only");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const EMAIL = "mei.tzu.en@gmail.com";
  const TURN_MS = 900;
  const PAGE_RATIO = 0.74;
  const last = leaves.length - 1;

  let page = 0; // index of the page being read (the left one of a spread)
  let single = false; // one page at a time on small screens
  let turning = null; // animations of the page turn in progress

  /* ---------- Language ---------- */

  const isEn = () => root.dataset.lang === "en";
  const langAttr = () => (isEn() ? "en" : "zh-Hant");

  function setLang(lang) {
    root.dataset.lang = lang;
    root.lang = lang === "en" ? "en" : "zh-Hant";
    try {
      localStorage.setItem("preferredLang", lang);
    } catch (e) {
      /* storage blocked: the choice lasts for this visit only */
    }
    refreshLabels();
  }

  function refreshLabels() {
    document.title = isEn()
      ? "A story half written | Jamie Mei"
      : "寫到一半的故事 | 梅祖恩 Jamie Mei";
    where.textContent = placeName();
    updateMail();
    // An object's drawing says little to a screen reader, so name it.
    book.querySelectorAll("[data-note]").forEach((obj) => {
      const job = document.querySelector(`[data-job="${obj.dataset.note}"] h3`);
      const name = visibleText(job);
      obj.setAttribute(
        "aria-label",
        isEn() ? `Open the notes from ${name}` : `打開${name}的紀錄`,
      );
    });
  }

  function visibleText(el) {
    const match = el.querySelector(`[lang="${langAttr()}"]`);
    return (match || el).textContent.trim();
  }

  /* ---------- Where are we ---------- */

  // The pages on view when `p` is being read.
  function pagesAt(p) {
    if (single) return [p];
    if (p === 0) return [0];
    const left = p % 2 ? p : p - 1;
    return [left, left + 1].filter((i) => i <= last);
  }

  function placeName() {
    if (page === 0) return isEn() ? "Cover" : "封面";
    // The nearest heading at or before the current page names the place.
    for (let i = pagesAt(page).at(-1); i > 0; i--) {
      const heading = leaves[i].querySelector("h2");
      if (heading) return visibleText(heading);
    }
    return isEn() ? "Opening page" : "扉頁";
  }

  /* ---------- Turning pages ---------- */

  function settle() {
    if (turning) {
      turning.forEach((a) => a.cancel());
      turning = null;
    }
    const open = new Set(pagesAt(page));
    leaves.forEach((leaf, i) => {
      leaf.classList.remove("turning");
      leaf.classList.toggle("on", open.has(i));
    });
  }

  function goTo(target, { animate = true, hash = true } = {}) {
    target = Math.max(0, Math.min(last, target));
    settle(); // finish any turn still in progress
    const from = pagesAt(page);
    const to = pagesAt(target);
    const moved = from[0] !== to[0];
    const forward = to[0] > from[0];
    page = to[0];

    book.classList.toggle("closed", page === 0);
    book.style.setProperty("--read", page / last);
    prevBtn.disabled = page === 0;
    nextBtn.disabled = to.includes(last);
    where.textContent = placeName();
    if (hash) {
      // Keep the exact page asked for, so links to right-hand pages survive.
      history.replaceState(null, "", `#${leaves[target].id}`);
      backToBook.href = `#${leaves[target].id}`;
    }

    if (!moved || !animate || calm.matches) {
      settle();
      if (moved) leaves[page].querySelector(".in").scrollTop = 0;
      to.forEach((i) => write(leaves[i]));
      return;
    }

    to.forEach((i) => {
      leaves[i].classList.add("on");
      leaves[i].querySelector(".in").scrollTop = 0;
    });
    to.forEach((i) => write(leaves[i], TURN_MS * 0.6));

    const spin = (leaf, a, b) => {
      leaf.classList.add("turning");
      return leaf.animate(
        [
          { transform: `rotateY(${a}deg)`, filter: "brightness(1)" },
          {
            transform: `rotateY(${(a + b) / 2}deg)`,
            filter: "brightness(0.86)",
          },
          { transform: `rotateY(${b}deg)`, filter: "brightness(1)" },
        ],
        {
          duration: TURN_MS,
          easing: "cubic-bezier(0.45, 0.05, 0.3, 1)",
          fill: "both",
        },
      );
    };

    // One sheet moves: its front is a right-hand page, its back a left-hand one.
    const moves = [];
    if (single) {
      moves.push(
        forward ? spin(leaves[from[0]], 0, -180) : spin(leaves[to[0]], -180, 0),
      );
    } else if (forward) {
      moves.push(spin(leaves[from.at(-1)], 0, -180));
      moves.push(spin(leaves[to[0]], 180, 0));
    } else {
      moves.push(spin(leaves[from[0]], 0, 180));
      moves.push(spin(leaves[to.at(-1)], -180, 0));
    }
    turning = moves;
    moves[0].onfinish = () => {
      if (turning === moves) settle();
    };
  }

  function step(direction) {
    if (single) return goTo(page + direction);
    const open = pagesAt(page);
    goTo(direction > 0 ? open.at(-1) + 1 : open[0] - 1);
  }

  /* ---------- Words appear as if just written ---------- */

  const written = new WeakSet();

  function write(leaf, delay = 0) {
    if (written.has(leaf)) return;
    written.add(leaf);
    if (calm.matches) return;

    const parts = [...leaf.querySelectorAll(".write")].filter(
      (el) => el.offsetParent !== null,
    );
    const spans = [];
    const undo = [];
    parts.forEach((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes
        .filter((n) => n.data.trim() && n.parentElement.offsetParent !== null)
        .forEach((node) => {
          // Latin words stay whole so they never break mid-word.
          const bits = node.data.match(
            /[\x21-\x7e\u2019]+|\s+|[^\x21-\x7e\s]/g,
          );
          const group = document.createElement("span");
          bits.forEach((bit) => {
            if (!bit.trim()) return group.append(" ");
            const s = document.createElement("span");
            s.className = "ch";
            s.textContent = bit;
            spans.push(s);
            group.append(s);
          });
          node.replaceWith(group);
          undo.push(() => group.replaceWith(node));
        });
    });
    if (!spans.length) return;

    const stepMs = Math.min(38, 2200 / spans.length);
    spans.forEach((s, i) => {
      s.style.animationDelay = `${delay + i * stepMs}ms`;
    });
    // Put the plain text back, so copying and searching work normally.
    setTimeout(
      () => undo.forEach((f) => f()),
      delay + spans.length * stepMs + 400,
    );
  }

  /* ---------- Size ---------- */

  function fit() {
    const wasSingle = single;
    single = innerWidth < 860 || innerHeight < 540;
    const stage = book.parentElement;
    const space = {
      w: stage.clientWidth - 40,
      h: stage.clientHeight - 90,
    };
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
    book.classList.toggle("single", single);
    if (wasSingle !== single) goTo(page, { animate: false, hash: false });
  }

  /* ---------- Plain resume and links ---------- */

  function route({ animate = true } = {}) {
    const id = location.hash.slice(1);
    const showResume = id === "resume";
    const wasResume = root.classList.contains("show-resume");
    root.classList.toggle("show-resume", showResume);
    if (showResume) {
      scrollTo(0, 0);
      return;
    }
    if (wasResume) fit();
    const old = { home: "cover", about: "prologue" }; // links to the previous site
    const index = leaves.findIndex((leaf) => leaf.id === (old[id] || id));
    goTo(Math.max(0, index), {
      animate: animate && !wasResume,
      hash: index > 0,
    });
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

  prevBtn.addEventListener("click", () => step(-1));
  nextBtn.addEventListener("click", () => step(1));
  book.querySelector("[data-next]").addEventListener("click", () => step(1));
  document.querySelector("[data-goto]").addEventListener("click", (e) => {
    const id = e.currentTarget.dataset.goto;
    goTo(leaves.findIndex((leaf) => leaf.id === id));
  });
  document
    .getElementById("lang-toggle")
    .addEventListener("click", () => setLang(isEn() ? "zh" : "en"));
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
    if (note.open || root.classList.contains("show-resume")) return;
    if (e.target === line) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") step(1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") step(-1);
    else return;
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
      step(dx < 0 ? 1 : -1);
    }
  });

  addEventListener("hashchange", () => route());
  addEventListener("resize", () => {
    if (!root.classList.contains("show-resume")) fit();
  });

  /* ---------- Start ---------- */

  if (location.hash !== "#resume") fit();
  refreshLabels();
  route({ animate: false });
})();
