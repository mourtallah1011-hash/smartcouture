/* SmartCouture — Contrôleur UI d'authentification Supabase */
(function () {
  const AUTH_VIEWS = ["login", "signup", "forgot", "reset", "verify"];

  const SmartCoutureAuthUI = {
    overlay: null,
    activeView: "login",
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
      if (window.SMARTCOUTURE_LOGIN_PAGE) return;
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
        if (password.length < 8) {
          this.showAlert("signup", "Le mot de passe doit contenir au moins 8 caractères.", "error");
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
        if (!this.adapter?.resend) {
          this.showAlert("verify", "Le service d'authentification est indisponible.", "error");
          return;
        }
        try {
          const result = await this.adapter.resend();
          this.showAlert("verify", result.message, "info");
        } catch (err) {
          this.showAlert("verify", err?.message || "Impossible de renvoyer l'e-mail.", "error");
        }
      });

      root.querySelectorAll("[data-provider]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.showAlert(
            this.activeView,
            `La connexion ${btn.dataset.provider} n'est pas configurée.`,
            "error"
          );
        });
      });
    },

    async dispatchPhase2(action, form, payload) {
      this.setLoading(form, true);
      try {
        if (this.adapter && typeof this.adapter[action] === "function") {
          const result = await this.adapter[action](payload);
          if (result?.view) this.setView(result.view);
          if (result?.message) this.showAlert(result.view || this.activeView, result.message, result.kind || "info");
          return;
        }
        this.showAlert(this.activeView, "Le service d'authentification est indisponible. Réessayez plus tard.", "error");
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
              <p class="sc-auth-sub">Saisissez le code à 6 chiffres reçu par e-mail ou ouvrez le lien de confirmation.</p>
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

  window.SmartCoutureAuthUI = SmartCoutureAuthUI;

  function authError(error) {
    if (!error) return new Error("Une erreur d'authentification inconnue est survenue.");
    return new Error(error.message || "La demande d'authentification a échoué.");
  }

  async function syncServerSession(session) {
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: session?.access_token || null })
    });
    if (!response.ok) {
      throw new Error(`Synchronisation de la session refusée (HTTP ${response.status}).`);
    }
  }

  async function startAuth() {
    SmartCoutureAuthUI.init();
    const client = await window.supabaseReady;
    if (!client) {
      SmartCoutureAuthUI.adapter = null;
      if (window.SMARTCOUTURE_LOGIN_PAGE) {
        SmartCoutureAuthUI.open("login");
        SmartCoutureAuthUI.showAlert("login", "Connexion au service d'authentification impossible.", "error");
      }
      return null;
    }
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw authError(sessionError);
    window.__SmartCoutureUser = sessionData.session?.user || null;
    await syncServerSession(sessionData.session);

    const redirectUrl = (path) => new URL(path, window.location.origin).href;
    const legacyTracking = window.location.hash.match(/^#suivi=(.+)$/);
    if (window.SMARTCOUTURE_LOGIN_PAGE && legacyTracking) {
      let token;
      try {
        token = decodeURIComponent(legacyTracking[1]);
      } catch {
        token = "";
      }
      if (token) {
        window.location.replace(`/suivi?token=${encodeURIComponent(token)}`);
        return client;
      }
    }

    SmartCoutureAuthUI.adapter = {
      async login({ email, password }) {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw authError(error);
        if (!data.session) throw new Error("Aucune session n'a été créée. Vérifiez votre adresse e-mail.");
        window.__SmartCoutureUser = data.session.user;
        await syncServerSession(data.session);
        window.location.assign("/dashboard");
      },
      async signup({ fullName, email, password }) {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: redirectUrl("/?auth=confirm")
          }
        });
        if (error) throw authError(error);
        if (data.session) {
          window.__SmartCoutureUser = data.session.user;
          await syncServerSession(data.session);
          window.location.assign("/dashboard");
          return null;
        }
        sessionStorage.setItem("smartcouture_pending_email", email);
        return {
          view: "verify",
          message: "Un e-mail de confirmation vient de vous être envoyé. Ouvrez son lien ou saisissez le code reçu."
        };
      },
      async verify({ code }) {
        const email = sessionStorage.getItem("smartcouture_pending_email");
        if (!email) throw new Error("L'adresse e-mail d'inscription n'est plus disponible. Recommencez ou utilisez le lien reçu par e-mail.");
        const { data, error } = await client.auth.verifyOtp({ email, token: code, type: "signup" });
        if (error) throw authError(error);
        if (!data.session) throw new Error("La confirmation n'a pas créé de session. Connectez-vous pour continuer.");
        window.__SmartCoutureUser = data.session.user;
        await syncServerSession(data.session);
        sessionStorage.removeItem("smartcouture_pending_email");
        window.location.assign("/dashboard");
      },
      async resend() {
        const email = sessionStorage.getItem("smartcouture_pending_email");
        if (!email) throw new Error("Aucune inscription en attente. Recommencez depuis la création de compte.");
        const { error } = await client.auth.resend({ type: "signup", email, options: { emailRedirectTo: redirectUrl("/?auth=confirm") } });
        if (error) throw authError(error);
        return { message: "Un nouvel e-mail de confirmation a été envoyé." };
      },
      async forgot({ email }) {
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl("/?auth=reset") });
        if (error) throw authError(error);
        return { message: "Si un compte correspond à cette adresse, un lien de récupération va être envoyé." };
      },
      async reset({ password }) {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw authError(error);
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw authError(sessionError);
        await syncServerSession(sessionData.session);
        window.location.assign("/dashboard");
      }
    };

    const isRecoveryCallback = () =>
      new URLSearchParams(window.location.search).get("auth") === "reset" ||
      window.location.hash.includes("type=recovery");
    if (window.SMARTCOUTURE_LOGIN_PAGE) {
      if (isRecoveryCallback()) {
        SmartCoutureAuthUI.open("reset");
      } else {
        SmartCoutureAuthUI.open("login");
      }
    }

    client.auth.onAuthStateChange((event, session) => {
      window.__SmartCoutureUser = session?.user || null;
      if (event === "SIGNED_OUT") {
        if (window.SMARTCOUTURE_LOGIN_PAGE || !window.__SmartCoutureSigningOut) {
          syncServerSession(null)
            .catch((error) => console.error("[SmartCouture] Effacement de la session serveur impossible", error))
            .finally(() => {
              if (!window.SMARTCOUTURE_LOGIN_PAGE && !window.__SmartCoutureSigningOut) {
                window.location.replace("/");
              }
            });
        }
        return;
      }
      syncServerSession(session).catch((error) => {
        console.error("[SmartCouture] Synchronisation de la session serveur impossible", error);
      });
      if (event === "PASSWORD_RECOVERY") {
        SmartCoutureAuthUI.open("reset");
        return;
      }
      if (window.SMARTCOUTURE_LOGIN_PAGE && session && event !== "PASSWORD_RECOVERY" && !isRecoveryCallback()) {
        window.location.replace("/dashboard");
      }
    });
    return client;
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.SmartCoutureAuthReady = startAuth().catch((error) => {
      console.error("[SmartCouture] Initialisation de l'authentification impossible", error);
      if (window.SMARTCOUTURE_LOGIN_PAGE) {
        SmartCoutureAuthUI.open("login");
        SmartCoutureAuthUI.showAlert("login", error.message, "error");
      }
      return null;
    });
  });
})();