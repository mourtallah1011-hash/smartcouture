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

/* SAMA ATELIER — une photo différente à chaque ouverture. */
(function () {
  const screen = document.getElementById("scStartupScreen");
  if (!screen) return;
  const photos = [
    ["couturiere-foulard", "50% 25%"],
    ["mains-machine", "40% 40%"],
    ["aiguille", "50% 55%"],
    ["atelier-equipe", "50% 60%"],
    ["coupe-tissu", "45% 50%"],
    ["piquage", "50% 55%"],
    ["tenues", "50% 45%"]
  ];
  let index = 0;
  try {
    index = (Number(localStorage.getItem("sama_photo")) || 0) % photos.length;
    localStorage.setItem("sama_photo", String(index + 1));
  } catch (_) {}
  const [name, position] = photos[index];
  const url = `/photos/${name}.jpg`;
  const box = document.createElement("div");
  box.className = "sama-photo";
  box.setAttribute("aria-hidden", "true");
  box.style.setProperty("--photo", `url("${url}")`);
  box.style.setProperty("--position", position);
  const image = new Image();
  image.alt = "";
  image.onload = () => box.classList.add("is-ready");
  image.src = url;
  box.appendChild(image);
  screen.prepend(box);
})();
