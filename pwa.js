(function () {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js", {
      scope: "/",
      updateViaCache: "none"
    }).catch((error) => {
      console.error("[SmartCouture] Service Worker registration failed", error?.name || "Error");
    });
  }, { once: true });
})();
