function pauseOffscreenMotion() {
  if (!("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
    }
  });
  document.querySelectorAll(".hero, .photo-rail").forEach((section) => observer.observe(section));
}

async function preparePhoto(image: HTMLImageElement) {
  image.loading = "eager";
  // A failed request should never leave the rest of the slideshow frozen.
  await image.decode().catch(() => undefined);
}

async function initPhotoMarquee() {
  const rail = document.querySelector<HTMLElement>(".photo-rail");
  const track = rail?.querySelector<HTMLElement>(".photo-track");
  const firstSet = track?.querySelector<HTMLElement>(".photo-track-set");
  if (!rail || !track || !firstSet) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compact = window.matchMedia("(max-width: 720px)");
  const syncSpeed = () => {
    const width = firstSet.getBoundingClientRect().width;
    const duration = compact.matches ? Math.max(58, width / 34) : Math.max(62, width / 42);
    track.style.setProperty("--photo-marquee-duration", `${duration.toFixed(2)}s`);
  };

  if (typeof ResizeObserver === "function") {
    new ResizeObserver(syncSpeed).observe(firstSet);
  } else {
    window.addEventListener("resize", syncSpeed);
  }

  const images = Array.from(track.querySelectorAll("img"));
  const bounds = rail.getBoundingClientRect();
  const initial = images.filter((image) => {
    const { left, right } = image.getBoundingClientRect();
    return left < bounds.right && right > bounds.left;
  });
  syncSpeed();

  if (!("IntersectionObserver" in window)) {
    await Promise.all(images.map(preparePhoto));
  } else {
    await Promise.all(initial.map(preparePhoto));
    let upcoming: IntersectionObserver;
    const observeUpcoming = () => {
      upcoming?.disconnect();
      // The rail clips the animation. In reduced motion the track itself scrolls,
      // and a swipe can cover more than one photo before a download completes.
      const options = reducedMotion.matches
        ? { root: track, rootMargin: "0px 800px" }
        : { root: rail, rootMargin: "0px 400px 0px 0px" };
      upcoming = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          void preparePhoto(entry.target as HTMLImageElement);
        }
      }, options);
      for (const image of images) {
        if (image.loading === "lazy") upcoming.observe(image);
      }
    };
    observeUpcoming();
    reducedMotion.addEventListener("change", observeUpcoming);
  }

  track.classList.add("is-ready");
}

pauseOffscreenMotion();
// WebKit can run this module before the homepage stylesheet has applied.
// Measuring then would put every slide in the first visible batch.
requestAnimationFrame(initPhotoMarquee);

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;

  // Replay the entrance on history navigation without forcing a layout per element.
  for (const animation of document.querySelector(".hero-inner")?.getAnimations({ subtree: true }) ?? []) {
    if (animation instanceof CSSAnimation && animation.animationName === "fadeUp") {
      animation.currentTime = 0;
      animation.play();
    }
  }
});
