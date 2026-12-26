(function () {
  "use strict";

  const portfolio = window.PORTFOLIO || { works: [] };
  const works = Array.isArray(portfolio.works) ? portfolio.works : [];
  const byId = new Map(works.map((work) => [work.id, work]));

  const grid = document.getElementById("works-grid");
  const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
  const dialog = document.getElementById("player");
  const video = document.getElementById("player-video");
  const closeButton = dialog ? dialog.querySelector(".player__close") : null;
  const prevButton = document.getElementById("player-prev");
  const nextButton = document.getElementById("player-next");
  const badge = document.getElementById("player-badge");
  const counter = document.getElementById("player-index");
  const totalCounter = document.getElementById("player-total");
  const titleEl = document.getElementById("player-title");
  const descEl = document.getElementById("player-desc");
  const tagsEl = document.getElementById("player-tags");
  const formatEl = document.getElementById("player-format");
  const durationEl = document.getElementById("player-duration");
  const playerInner = dialog ? dialog.querySelector(".player__inner") : null;

  let currentIndex = -1;
  let lastTrigger = null;
  let revealObserver = null;

  const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13l10-6.5z" fill="currentColor"/></svg>';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function pad(num) {
    return String(num).padStart(2, "0");
  }

  function renderWorks() {
    if (!grid) return;

    const fragment = document.createDocumentFragment();

    works.forEach((work, index) => {
      const article = el("article", [
        "work",
        work.orientation === "portrait" ? "work--portrait" : "work--landscape",
        work.size === "wide" ? "work--wide" : "",
        "reveal"
      ].filter(Boolean).join(" "));
      article.dataset.cat = work.cat;
      article.dataset.id = work.id;
      article.dataset.orientation = work.orientation;
      article.style.setProperty("--i", String(Math.min(index, 5)));

      const link = el("a", "work__link");
      link.href = work.video;
      link.dataset.open = work.id;
      link.setAttribute("aria-label", "播放" + work.catLabel + "作品：" + work.title);
      link.style.setProperty("--i", String(index));

      const poster = el("img", "work__poster");
      poster.src = work.poster;
      poster.alt = work.title + " 封面";
      poster.loading = "eager";
      poster.decoding = "sync";
      if (work.orientation === "portrait") {
        poster.width = 720;
        poster.height = 1280;
      } else {
        poster.width = 1280;
        poster.height = 720;
      }

      const shade = el("span", "work__shade");
      shade.setAttribute("aria-hidden", "true");

      const top = el("span", "work__top");
      const badgeEl = el("span", "badge badge--" + work.cat, work.catLabel);
      const numEl = el("span", "work__num", work.num);
      top.append(badgeEl, numEl);

      const play = el("span", "work__play");
      play.setAttribute("aria-hidden", "true");
      play.innerHTML = playIcon;

      const bottom = el("div", "work__bottom" + (work.orientation === "portrait" ? " work__bottom--portrait" : ""));
      const heading = el("h3", "work__title", work.title);
      const meta = el("div", "work__meta");
      meta.append(el("span", "", work.format), el("i", ""), el("span", "", work.duration));
      bottom.append(heading, meta);

      link.append(poster, shade, top, play, bottom);
      article.append(link);
      fragment.append(article);
    });

    grid.replaceChildren(fragment);
  }

  function updateRevealTargets() {
    const targets = document.querySelectorAll(".reveal:not(.is-in)");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((node) => node.classList.add("is-in"));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    }

    targets.forEach((node) => revealObserver.observe(node));
  }

  function filterWorks(filter) {
    const cards = Array.from(grid.querySelectorAll(".work"));
    let visible = 0;
    let portraits = 0;

    cards.forEach((card) => {
      const show = filter === "all" || card.dataset.cat === filter;
      card.hidden = !show;
      if (show) {
        visible += 1;
        if (card.dataset.orientation === "portrait") portraits += 1;
        card.classList.add("is-in");
      }
    });

    grid.dataset.filter = filter;
    grid.classList.toggle("is-single", visible === 1);
    grid.classList.toggle("is-portrait-quad", portraits === 4);
    filterButtons.forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function populateModal(work) {
    if (!work) return;

    dialog.classList.toggle("is-portrait", work.orientation === "portrait");
    dialog.dataset.orientation = work.orientation;
    dialog.dataset.work = work.id;

    badge.className = "badge badge--" + work.cat;
    badge.textContent = work.catLabel;
    counter.textContent = work.num;
    if (totalCounter) totalCounter.textContent = pad(works.length);
    titleEl.textContent = work.title;
    descEl.textContent = work.description;
    formatEl.textContent = work.format;
    durationEl.textContent = work.duration;

    tagsEl.replaceChildren();
    (work.tags || []).forEach((tag) => tagsEl.append(el("span", "", tag)));

    video.pause();
    video.setAttribute("poster", work.poster);
    video.src = work.video;
    video.load();
  }

  function playCurrent() {
    if (!video) return;
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {});
    }
  }

  function openWork(id, options) {
    const work = byId.get(id);
    if (!work || !dialog) return;

    const index = works.findIndex((item) => item.id === id);
    if (index < 0) return;

    if (!dialog.open) {
      lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      document.body.classList.add("modal-open");
    }

    currentIndex = index;
    populateModal(work);

    if (!options || options.updateHash !== false) {
      try {
        history.replaceState(null, "", "#" + work.id);
      } catch (error) {
        /* ignore history errors on unusual origins */
      }
    }

    if (playerInner) playerInner.scrollTop = 0;
    document.querySelector(".player__info").scrollTop = 0;

    window.setTimeout(playCurrent, 80);
  }

  function closeDialog() {
    if (dialog && dialog.open) dialog.close();
  }

  function navigate(direction) {
    if (!works.length || currentIndex < 0) return;
    const nextIndex = (currentIndex + direction + works.length) % works.length;
    openWork(works[nextIndex].id);
  }

  function handleDialogClose() {
    document.body.classList.remove("modal-open");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.removeAttribute("poster");
      video.load();
    }
    if (dialog) {
      dialog.classList.remove("is-portrait");
      delete dialog.dataset.orientation;
      delete dialog.dataset.work;
    }
    currentIndex = -1;

    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (error) {
      /* ignore */
    }

    if (lastTrigger && document.contains(lastTrigger)) {
      lastTrigger.focus({ preventScroll: true });
    }
    lastTrigger = null;
  }

  function initHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;
    const update = () => header.classList.toggle("is-scrolled", window.scrollY > 14);
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function updateCounts() {
    const total = works.length;

    filterButtons.forEach((button) => {
      const filter = button.dataset.filter || "all";
      const count = filter === "all" ? total : works.filter((work) => work.cat === filter).length;
      const countEl = button.querySelector("span");
      if (countEl) countEl.textContent = pad(count);
    });

    const headingCount = document.querySelector("#works-title .count");
    if (headingCount) headingCount.textContent = pad(total);

    const navCount = document.querySelector(".nav a[href='#works'] sup");
    if (navCount) navCount.textContent = pad(total);
  }

  function initFilters() {
    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const filter = button.dataset.filter || "all";
        if (button.classList.contains("is-active")) return;
        filterWorks(filter);
      });
    });
  }

  function initDialog() {
    if (!dialog) return;

    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target.closest("[data-open]") : null;
      if (!target) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openWork(target.dataset.open);
    });

    if (closeButton) closeButton.addEventListener("click", closeDialog);
    if (prevButton) prevButton.addEventListener("click", () => navigate(-1));
    if (nextButton) nextButton.addEventListener("click", () => navigate(1));

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog();
    });

    dialog.addEventListener("close", handleDialogClose);

    dialog.addEventListener("keydown", (event) => {
      const active = document.activeElement;
      if (active === video) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigate(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        navigate(1);
      }
    });

    if (location.hash) {
      const id = location.hash.slice(1);
      if (byId.has(id)) {
        window.setTimeout(() => openWork(id, { updateHash: false }), 80);
      }
    }

    window.addEventListener("hashchange", () => {
      const id = location.hash.slice(1);
      if (byId.has(id)) {
        openWork(id, { updateHash: false });
      } else if (!id && dialog.open) {
        closeDialog();
      }
    });
  }

  renderWorks();
  updateCounts();
  updateRevealTargets();
  filterWorks("all");
  initFilters();
  initDialog();
  initHeader();
})();
