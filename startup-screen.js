/* SmartCouture — filet de sécurité : l'écran de démarrage ne doit jamais bloquer la connexion. */
(function () {
  const RECOVERY_DELAY_MS = 10000;
  const screen = document.getElementById("scStartupScreen");
  const recovery = document.getElementById("scStartupRecovery");
  if (!screen || !recovery) return;

  document.getElementById("scStartupReload").onclick = () => window.location.reload();
  document.getElementById("scStartupContinue").onclick = () => {
    if (!window.SmartCoutureAuthUI) {
      window.location.reload();
      return;
    }
    window.SmartCoutureAuthUI.open("login");
    screen.remove();
  };

  setTimeout(() => {
    if (screen.isConnected && !screen.classList.contains("is-leaving")) recovery.hidden = false;
  }, RECOVERY_DELAY_MS);
})();
