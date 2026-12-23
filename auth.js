/* SmartCouture — Contrôleur UI d'authentification (Phase 1 : interface uniquement) */
(function () {
  const AUTH_VIEWS = ["login", "signup", "forgot", "reset", "verify"];

  const SmartCoutureAuthUI = {
    overlay: null,
    activeView: "login",
    /** Hook réservé pour la Phase 2 (GitHub Copilot + Supabase Auth). */
    adapter: null,

    init(options = {}) {
      if (this.overlay) return;
      this.adapter = options.adapter || null;

      const host = document.createElement("div");
      host.innerHTML = buildAuthMarkup();
      document.body.appendChild(host.firstElementChild);

      this.overlay = document.getElementById("scAuthOverlay");
      this.bindEvents();
      this.setView("login");
      if (window.lucide?.createIcons) {
        try { window.lucide.createIcons(); } catch (_) {}
      }
    },

    open(view = "login") {
      if (!this.overlay) this.init();
      this.setView(AUTH_VIEWS.includes(view) ? view : "login");
      this.overlay.classList.add("is-open");
      this.overlay.setAttribute("aria-hidden", "false");
    },

    close() {
      if (!this.overlay) return;
      this.overlay.classList.remove("is-open");
      this.overlay.setAttribute("aria-hidden", "true");
    },

    setView(view) {
      this.activeView = view;
      this.clearAlerts();
      this.overlay.querySelectorAll(".sc-auth-view").forEach((el) => {
        el.classList.toggle("is-active", el.dataset.authView === view);
      });
    },

    setLoading(form, loading) {
      const btn = form?.querySelector(".sc-auth-submit");
      if (!btn) return;
      btn.disabled = loading;
      btn.classList.toggle("is-loading", loading);
    },

    showAlert(view, message, kind = "info") {
      const box = this.overlay?.querySelector(`[data-auth-alert="${view}"]`);
      if (!box) return;
      box.textContent = message;
      box.className = `sc-auth-alert is-visible is-${kind}`;
    },

    clearAlerts() {
      this.overlay?.querySelectorAll(".sc-auth-alert").forEach((box) => {
        box.textContent = "";
        box.className = "sc-auth-alert";
      });
    },

    bindEvents() {
      const root = this.overlay;

      root.querySelector("#scAuthClose")?.addEventListener("click", () => this.close());
      root.addEventListener("click", (e) => {
        if (e.target === root) this.close();
      });

      root.querySelectorAll("[data-auth-go]").forEach((btn) => {
        btn.addEventListener("click", () => this.setView(btn.dataset.authGo));
      });

      root.querySelectorAll(".sc-auth-eye").forEach((btn) => {
        btn.addEventListener("click", () => {
          const input = document.getElementById(btn.dataset.target);
          if (!input) return;
          const isPwd = input.type === "password";
          input.type = isPwd ? "text" : "password";
          btn.setAttribute("aria-pressed", String(isPwd));
        });
      });

      // Connexion
      root.querySelector("#scLoginForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = root.querySelector("#scLoginEmail").value.trim();
        const password = root.querySelector("#scLoginPassword").value;
        if (!email || !password) {
          this.showAlert("login", "Veuillez renseigner votre adresse e-mail et votre mot de passe.", "error");
          return;
        }
        await this.dispatchPhase2("login", e.currentTarget, { email, password });
      });

      // Inscription
      root.querySelector("#scSignupForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fullName = root.querySelector("#scSignupName").value.trim();
        const email = root.querySelector("#scSignupEmail").value.trim();
        const password = root.querySelector("#scSignupPassword").value;
        const confirm = root.querySelector("#scSignupConfirm").value;
        const accepted = root.querySelector("#scSignupTerms").checked;

        if (!fullName || !email || !password) {
          this.showAlert("signup", "Tous les champs obligatoires doivent être remplis.", "error");
          return;
        }
        if (password !== confirm) {
          this.showAlert("signup", "La confirmation du mot de passe ne correspond pas.", "error");
          return;
        }
        if (!accepted) {
          this.showAlert("signup", "Veuillez accepter les conditions d'utilisation pour continuer.", "error");
          return;
        }
        await this.dispatchPhase2("signup", e.currentTarget, { fullName, email, password });
      });

      // Récupération
      root.querySelector("#scForgotForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = root.querySelector("#scForgotEmail").value.trim();
        if (!email) {
          this.showAlert("forgot", "Saisissez l'adresse e-mail associée à votre compte.", "error");
          return;
        }
        await this.dispatchPhase2("forgot", e.currentTarget, { email });
      });

      // Réinitialisation
      root.querySelector("#scResetForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const password = root.querySelector("#scResetPassword").value;
        const confirm = root.querySelector("#scResetConfirm").value;
        if (!password || password.length < 8) {
          this.showAlert("reset", "Le nouveau mot de passe doit contenir au moins 8 caractères.", "error");
          return;
        }
        if (password !== confirm) {
          this.showAlert("reset", "Les deux mots de passe sont différents.", "error");
          return;
        }
        await this.dispatchPhase2("reset", e.currentTarget, { password });
      });

      // Vérification e-mail (OTP / renvoi)
      const otpInputs = [...root.querySelectorAll(".sc-auth-otp-input")];
      otpInputs.forEach((inp, idx) => {
        inp.addEventListener("input", () => {
          inp.value = inp.value.replace(/\D/g, "").slice(0, 1);
          if (inp.value && otpInputs[idx + 1]) otpInputs[idx + 1].focus();
        });
        inp.addEventListener("keydown", (ev) => {
          if (ev.key === "Backspace" && !inp.value && otpInputs[idx - 1]) otpInputs[idx - 1].focus();
        });
      });

      root.querySelector("#scVerifyForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const code = otpInputs.map((i) => i.value).join("");
        if (code.length < 6) {
          this.showAlert("verify", "Saisissez le code à 6 chiffres reçu par e-mail.", "error");
          return;
        }
        await this.dispatchPhase2("verify", e.currentTarget, { code });
      });

      root.querySelector("#scResendCodeBtn")?.addEventListener("click", async () => {
        this.showAlert(
          "verify",
          "En attente de connexion à Supabase Auth (Phase 2) : aucun e-mail n'a été envoyé.",
          "info"
        );
      });

      root.querySelectorAll("[data-provider]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.showAlert(
            this.activeView,
            `Connexion ${btn.dataset.provider} prête pour Supabase OAuth (Phase 2).`,
            "info"
          );
        });
      });
    },

    async dispatchPhase2(action, form, payload) {
      this.setLoading(form, true);
      try {
        if (this.adapter && typeof this.adapter[action] === "function") {
          await this.adapter[action](payload);
          return;
        }
        window.dispatchEvent(new CustomEvent("smartcouture:auth-intent", { detail: { action, payload } }));
        this.showAlert(
          this.activeView,
          "Interface prête (Phase 1) : branchez Supabase Auth en Phase 2 pour traiter cette demande.",
          "info"
        );
      } catch (err) {
        this.showAlert(this.activeView, err?.message || "Une erreur est survenue.", "error");
      } finally {
        this.setLoading(form, false);
      }
    }
  };

  function buildAuthMarkup() {
    return `
      <div class="sc-auth-overlay" id="scAuthOverlay" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Authentification SmartCouture">
        <div class="sc-auth-shell">
          <button type="button" class="sc-auth-close" id="scAuthClose" aria-label="Fermer">
            <i data-lucide="x" class="ico"></i>
          </button>

          <aside class="sc-auth-hero">
            <div>
              <div class="sc-auth-brand">SMARTCOUTURE</div>
              <p class="sc-auth-tagline">Espace client & atelier. Suivez vos commandes, mesures et essayages en toute clarté.</p>
              <div class="sc-auth-perks">
                <div>• Accès unifié aux fiches et suivis de tenues</div>
                <div>• Prêt pour Supabase Auth (Phase 2)</div>
                <div>• Studio 3D et outils existants inchangés</div>
              </div>
            </div>
          </aside>

          <div class="sc-auth-panel">
            <!-- 1. Connexion -->
            <form class="sc-auth-view is-active" id="scLoginForm" data-auth-view="login" novalidate>
              <h2 class="sc-auth-title">Connexion</h2>
              <p class="sc-auth-sub">Bon retour ! Connectez-vous pour continuer.</p>
              <div class="sc-auth-alert" data-auth-alert="login" role="alert"></div>

              <div class="sc-auth-field">
                <label for="scLoginEmail">Adresse e-mail</label>
                <div class="sc-auth-control">
                  <input id="scLoginEmail" type="email" autocomplete="email" placeholder="client@exemple.sn" required />
                </div>
              </div>

              <div class="sc-auth-field">
                <label for="scLoginPassword">Mot de passe</label>
                <div class="sc-auth-control">
                  <input id="scLoginPassword" type="password" autocomplete="current-password" placeholder="••••••••" required />
                  <button type="button" class="sc-auth-eye" data-target="scLoginPassword" aria-label="Afficher ou masquer le mot de passe" aria-pressed="false">
                    <i data-lucide="eye" class="ico"></i>
                  </button>
                </div>
              </div>

              <div class="sc-auth-row-end">
                <button type="button" class="sc-auth-link" data-auth-go="forgot">Mot de passe oublié ?</button>
              </div>

              <button type="submit" class="sc-auth-submit">
                <span class="sc-auth-spinner"></span>
                <span>Se connecter</span>
              </button>

              <div class="sc-auth-divider">Ou</div>
              <div class="sc-auth-providers">
                <button type="button" class="sc-auth-provider-btn" data-provider="facebook" aria-label="Facebook">f</button>
                <button type="button" class="sc-auth-provider-btn" data-provider="google" aria-label="Google">G</button>
                <button type="button" class="sc-auth-provider-btn" data-provider="apple" aria-label="Apple"></button>
              </div>

              <div class="sc-auth-footer">
                Pas encore de compte ? <button type="button" class="sc-auth-link" data-auth-go="signup">Créer un compte</button>
              </div>
            </form>

            <!-- 2. Création de compte -->
            <form class="sc-auth-view" id="scSignupForm" data-auth-view="signup" novalidate>
              <h2 class="sc-auth-title">Créer un compte</h2>
              <p class="sc-auth-sub">Renseignez vos informations pour préparer votre espace client.</p>
              <div class="sc-auth-alert" data-auth-alert="signup" role="alert"></div>

              <div class="sc-auth-field">
                <label for="scSignupName">Nom complet</label>
                <div class="sc-auth-control">
                  <input id="scSignupName" type="text" autocomplete="name" placeholder="Prénom et nom" required />
                </div>
              </div>

              <div class="sc-auth-field">
                <label for="scSignupEmail">Adresse e-mail</label>
                <div class="sc-auth-control">
                  <input id="scSignupEmail" type="email" autocomplete="email" placeholder="client@exemple.sn" required />
                </div>
              </div>

              <div class="sc-auth-field">
                <label for="scSignupPassword">Mot de passe</label>
                <div class="sc-auth-control">
                  <input id="scSignupPassword" type="password" autocomplete="new-password" placeholder="Minimum 8 caractères" required />
                  <button type="button" class="sc-auth-eye" data-target="scSignupPassword" aria-label="Afficher ou masquer le mot de passe" aria-pressed="false">
                    <i data-lucide="eye" class="ico"></i>
                  </button>
                </div>
              </div>

              <div class="sc-auth-field">
                <label for="scSignupConfirm">Confirmation du mot de passe</label>
                <div class="sc-auth-control">
                  <input id="scSignupConfirm" type="password" autocomplete="new-password" placeholder="Répéter le mot de passe" required />
                </div>
              </div>

              <label class="sc-auth-check">
                <input id="scSignupTerms" type="checkbox" required />
                <span>J’accepte les conditions d’utilisation et la politique de confidentialité de SmartCouture.</span>
              </label>

              <button type="submit" class="sc-auth-submit">
                <span class="sc-auth-spinner"></span>
                <span>Créer un compte</span>
              </button>

              <div class="sc-auth-footer">
                Déjà inscrit ? <button type="button" class="sc-auth-link" data-auth-go="login">Se connecter</button>
              </div>
            </form>

            <!-- 3. Récupération du mot de passe -->
            <form class="sc-auth-view" id="scForgotForm" data-auth-view="forgot" novalidate>
              <h2 class="sc-auth-title">Mot de passe oublié</h2>
              <p class="sc-auth-sub">Recevez un lien de récupération sur votre boîte e-mail.</p>
              <div class="sc-auth-alert" data-auth-alert="forgot" role="alert"></div>

              <div class="sc-auth-field">
                <label for="scForgotEmail">Adresse e-mail</label>
                <div class="sc-auth-control">
                  <input id="scForgotEmail" type="email" autocomplete="email" placeholder="client@exemple.sn" required />
                </div>
              </div>

              <button type="submit" class="sc-auth-submit">
                <span class="sc-auth-spinner"></span>
                <span>Envoyer le lien</span>
              </button>

              <div class="sc-auth-footer">
                <button type="button" class="sc-auth-link" data-auth-go="login">Retour à la connexion</button>
                · <button type="button" class="sc-auth-link" data-auth-go="reset">J’ai déjà un code</button>
              </div>
            </form>

            <!-- 4. Réinitialisation du mot de passe -->
            <form class="sc-auth-view" id="scResetForm" data-auth-view="reset" novalidate>
              <h2 class="sc-auth-title">Nouveau mot de passe</h2>
              <p class="sc-auth-sub">Choisissez un mot de passe sécurisé pour votre compte.</p>
              <div class="sc-auth-alert" data-auth-alert="reset" role="alert"></div>

              <div class="sc-auth-field">
                <label for="scResetPassword">Nouveau mot de passe</label>
                <div class="sc-auth-control">
                  <input id="scResetPassword" type="password" autocomplete="new-password" placeholder="Minimum 8 caractères" required />
                  <button type="button" class="sc-auth-eye" data-target="scResetPassword" aria-label="Afficher ou masquer le mot de passe" aria-pressed="false">
                    <i data-lucide="eye" class="ico"></i>
                  </button>
                </div>
              </div>

              <div class="sc-auth-field">
                <label for="scResetConfirm">Confirmer le mot de passe</label>
                <div class="sc-auth-control">
                  <input id="scResetConfirm" type="password" autocomplete="new-password" placeholder="Répéter le mot de passe" required />
                </div>
              </div>

              <button type="submit" class="sc-auth-submit">
                <span class="sc-auth-spinner"></span>
                <span>Réinitialiser le mot de passe</span>
              </button>

              <div class="sc-auth-footer">
                <button type="button" class="sc-auth-link" data-auth-go="login">Retour à la connexion</button>
              </div>
            </form>

            <!-- 5. Vérification de l'adresse e-mail -->
            <form class="sc-auth-view" id="scVerifyForm" data-auth-view="verify" novalidate>
              <h2 class="sc-auth-title">Vérifier l’e-mail</h2>
              <p class="sc-auth-sub">Saisissez le code à 6 chiffres envoyé à votre adresse e-mail.</p>
              <div class="sc-auth-alert" data-auth-alert="verify" role="alert"></div>

              <div class="sc-auth-otp-row">
                <input class="sc-auth-otp-input" inputmode="numeric" maxlength="1" aria-label="Chiffre 1" />
                <input class="sc-auth-otp-input" inputmode="numeric" maxlength="1" aria-label="Chiffre 2" />
                <input class="sc-auth-otp-input" inputmode="numeric" maxlength="1" aria-label="Chiffre 3" />
                <input class="sc-auth-otp-input" inputmode="numeric" maxlength="1" aria-label="Chiffre 4" />
                <input class="sc-auth-otp-input" inputmode="numeric" maxlength="1" aria-label="Chiffre 5" />
                <input class="sc-auth-otp-input" inputmode="numeric" maxlength="1" aria-label="Chiffre 6" />
              </div>

              <button type="submit" class="sc-auth-submit">
                <span class="sc-auth-spinner"></span>
                <span>Vérifier mon adresse</span>
              </button>

              <div class="sc-auth-footer">
                <button type="button" class="sc-auth-link" id="scResendCodeBtn">Renvoyer le code</button>
                · <button type="button" class="sc-auth-link" data-auth-go="login">Connexion</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  document.addEventListener("DOMContentLoaded", () => {
    SmartCoutureAuthUI.init();
  });

  window.SmartCoutureAuthUI = SmartCoutureAuthUI;
})();