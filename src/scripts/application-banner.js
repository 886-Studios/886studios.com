const applicationBanner = document.querySelector("[data-application-banner]");
const applicationBannerClose = document.querySelector(
  "[data-application-banner-close]",
);
const storageKey = "886-launchpad-rebrand-banner-dismissed";

try {
  if (window.sessionStorage.getItem(storageKey) === "true") {
    applicationBanner?.setAttribute("hidden", "");
  }
} catch {
  // The announcement remains visible when storage is unavailable.
}

applicationBannerClose?.addEventListener("click", () => {
  if (!applicationBanner) return;

  applicationBanner.hidden = true;

  try {
    window.sessionStorage.setItem(storageKey, "true");
  } catch {
    // Dismissing still works for the current page when storage is unavailable.
  }
});
