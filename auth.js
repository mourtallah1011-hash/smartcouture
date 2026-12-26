/* SAMA ATELIER — Contrôleur UI d'authentification Supabase */
(function () {
  const AUTH_VIEWS = ["login", "signup", "forgot", "reset", "verify"];
  let pendingEmailMemory = "";
  const startupStartedAt = Date.now();
  let startupDismissal;
  let redirectingToDashboard = false;

  function splashMinimum() {
    try {
      if (sessionStorage.getItem("sama_splash")) return 300;
      sessionStorage.setItem("sama_splash", "1");
    } catch (_) {}
    return 3000;
  }

  let splashDuration = null;

  function dismissStartupScreen() {
    if (splashDuration === null) splashDuration = splashMinimum();
    if (!window.SMARTCOUTURE_LOGIN_PAGE) return Promise.resolve();
    if (startupDismissal) return startupDismissal;

    const remaining = Math.max(0, splashDuration - (Date.now() - startupStartedAt));
    startupDismissal = new Promise((resolve) => {
      setTimeout(() => {
        const screen = document.getElementById("scStartupScreen");
        if (!screen) {
          resolve();
          return;
        }
        screen.classList.add("is-leaving");
        setTimeout(() => {
          screen.remove();
          resolve();
        }, 340);
      }, remaining);
    });
    return startupDismissal;
  }

  function rememberPendingEmail(email) {
    pendingEmailMemory = email;
    try { sessionStorage.setItem("smartcouture_pending_email", email); } catch (_) {}
  }

  function getPendingEmail() {
    try {
      return sessionStorage.getItem("smartcouture_pending_email") || pendingEmailMemory;
    } catch (_) {
      return pendingEmailMemory;
    }
  }

  function clearPendingEmail() {
    pendingEmailMemory = "";
    try { sessionStorage.removeItem("smartcouture_pending_email"); } catch (_) {}
  }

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
          const status = window.__SmartCoutureGatewayStatus;
          const message = status?.missing?.length
            ? `Variables Vercel manquantes : ${status.missing.join(", ")}.`
            : status?.problem || "Le client Supabase n'a pas pu être initialisé. Recharge la page et vérifie ta connexion.";
          this.showAlert("verify", message, "error");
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
        const status = window.__SmartCoutureGatewayStatus;
        const message = status?.missing?.length
          ? `Variables Vercel manquantes : ${status.missing.join(", ")}. Ajoute-les pour Production puis redéploie.`
          : status?.problem || "Le client Supabase n'a pas pu être initialisé. Recharge la page et vérifie ta connexion.";
        this.showAlert(this.activeView, message, "error");
      } catch (err) {
        console.warn("[SmartCouture] Auth request failed", {
          code: err?.code || null,
          kind: err?.kind || null,
          status: err?.status || null,
          name: err?.name || "Error"
        });
        this.showAlert(this.activeView, err?.message || "Une erreur est survenue.", "error");
      } finally {
        this.setLoading(form, false);
      }
    }
  };

  function buildAuthMarkup() {
    return `
      <div class="sc-auth-overlay" id="scAuthOverlay" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Authentification SAMA ATELIER">
        <div class="sc-auth-shell">
          <button type="button" class="sc-auth-close" id="scAuthClose" aria-label="Fermer">
            <i data-lucide="x" class="ico"></i>
          </button>

          <aside class="sc-auth-hero">
            <div>
              <div class="sc-auth-brand"><img src="/branding/sama-atelier-sombre.svg" alt="SAMA ATELIER" width="180" height="87"></div>
              <p class="sc-auth-tagline">Espace client & atelier. Suivez vos commandes, mesures et essayages en toute clarté.</p>
              <div class="sc-auth-perks">
                <div>• Accès unifié aux fiches et suivis de tenues</div>
                <div>• Accès sécurisé par Supabase Auth</div>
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
                <span>J’accepte les conditions d’utilisation et la politique de confidentialité de SAMA ATELIER.</span>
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
    const details = window.SmartCoutureAuthErrors?.describe(error);
    const result = new Error(details?.message || error?.message || "La demande d'authentification a échoué.");
    result.kind = details?.kind || "unknown";
    result.code = error?.code;
    return result;
  }

  async function syncServerSession(session) {
    let response;
    try {
      response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access_token: session?.access_token || null,
          expires_at: session?.expires_at || null
        })
      });
    } catch (error) {
      throw authError(error);
    }
    if (!response.ok) {
      let payload = {};
      try { payload = await response.json(); } catch (_) {}
      if (payload.missing?.length) {
        throw new Error(`Configuration Vercel incomplète : ajoute ${payload.missing.join(" et ")} dans les variables d'environnement Production.`);
      }
      if (payload.problem) {
        throw new Error(`Configuration du gateway Supabase incorrecte : ${payload.problem}`);
      }
      throw new Error(payload.message || `Le gateway de session a répondu HTTP ${response.status}. Vérifie les variables Vercel et le déploiement.`);
    }
  }

  async function startAuth() {
    SmartCoutureAuthUI.init();
    const statusOptions = { cache: "no-store" };
    // Délai maximal : un réseau bloqué ne doit pas retenir l'écran de démarrage.
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) statusOptions.signal = AbortSignal.timeout(8000);
    const gatewayStatusPromise = fetch("/api/auth-status", statusOptions)
      .then((response) => response.json())
      .catch((error) => {
        console.error("[SmartCouture] Gateway status check failed", error?.name || "Error");
        return { configured: false, problem: "La fonction Vercel /api/auth-status est inaccessible." };
      });
    const client = await window.supabaseReady;
    if (!client) {
      SmartCoutureAuthUI.adapter = null;
      if (window.SMARTCOUTURE_LOGIN_PAGE) {
        SmartCoutureAuthUI.open("login");
        const gatewayStatus = await gatewayStatusPromise;
        window.__SmartCoutureGatewayStatus = gatewayStatus;
        const cause = window.__supabaseStatus?.error;
        const message = cause
          ? `Initialisation du client Supabase impossible (${cause}). Recharge la page et vérifie le chargement de la bibliothèque et l'accès réseau.`
          : "Le client Supabase n'a pas pu être initialisé. Vérifie que le site est servi par Vercel et que la bibliothèque est chargée.";
        SmartCoutureAuthUI.showAlert("login", message, "error");
        await dismissStartupScreen();
      }
      return null;
    }
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw authError(sessionError);
    window.__SmartCoutureUser = sessionData.session?.user || null;
    // Un refus du serveur ne doit pas laisser le formulaire de connexion inutilisable.
    let sessionSyncError = null;
    try {
      await syncServerSession(sessionData.session);
    } catch (error) {
      if (!window.SMARTCOUTURE_LOGIN_PAGE) throw error;
      sessionSyncError = error;
    }

    const redirectUrl = (path) => window.SmartCoutureAuthErrors.redirectUrl(path, window.location);
    const callbackParams = new URLSearchParams(window.location.search);
    const isRecoveryCallback = () =>
      callbackParams.get("auth") === "reset" ||
      window.location.hash.includes("type=recovery");
    const hasCallbackError = Boolean(callbackParams.get("error_code") || callbackParams.get("error") || callbackParams.get("error_description"));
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
    if (window.SMARTCOUTURE_LOGIN_PAGE && sessionData.session && !sessionSyncError && !isRecoveryCallback() && !hasCallbackError) {
      redirectingToDashboard = true;
      // Session déjà ouverte : laisser le splash visible avant le tableau de bord.
      if (splashDuration === null) splashDuration = splashMinimum();
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, splashDuration - (Date.now() - startupStartedAt))));
      window.location.replace("/dashboard");
      return client;
    }

    // Ne pas retarder le formulaire si la vérification du serveur est lente.
    gatewayStatusPromise.then((status) => { window.__SmartCoutureGatewayStatus = status; });
    const gatewayStatus = await Promise.race([
      gatewayStatusPromise,
      new Promise((resolve) => setTimeout(() => resolve(null), 700))
    ]);

    SmartCoutureAuthUI.adapter = {
      async login({ email, password }) {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) {
          const details = window.SmartCoutureAuthErrors?.describe(error);
          if (details?.kind === "unconfirmed") {
            rememberPendingEmail(email);
            return { view: "verify", message: details.message };
          }
          throw authError(error);
        }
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
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return {
            view: "login",
            message: "Cette adresse est déjà associée à un compte. Connecte-toi ou utilise « Mot de passe oublié »."
          };
        }
        if (data.session) {
          window.__SmartCoutureUser = data.session.user;
          await syncServerSession(data.session);
          window.location.assign("/dashboard");
          return null;
        }
        rememberPendingEmail(email);
        return {
          view: "verify",
          message: "La demande d'inscription a été acceptée. Vérifie ta boîte de réception et les courriers indésirables pour l'e-mail de confirmation."
        };
      },
      async verify({ code }) {
        const email = getPendingEmail();
        if (!email) throw new Error("L'adresse e-mail d'inscription n'est plus disponible. Recommencez ou utilisez le lien reçu par e-mail.");
        const { data, error } = await client.auth.verifyOtp({ email, token: code, type: "signup" });
        if (error) throw authError(error);
        if (!data.session) throw new Error("La confirmation n'a pas créé de session. Connectez-vous pour continuer.");
        window.__SmartCoutureUser = data.session.user;
        await syncServerSession(data.session);
        clearPendingEmail();
        window.location.assign("/dashboard");
      },
      async resend() {
        const email = getPendingEmail();
        if (!email) throw new Error("Aucune inscription en attente. Recommencez depuis la création de compte.");
        const { error } = await client.auth.resend({ type: "signup", email, options: { emailRedirectTo: redirectUrl("/?auth=confirm") } });
        if (error) throw authError(error);
        return { message: "Supabase a accepté la demande de renvoi. Vérifie ta boîte de réception et les courriers indésirables." };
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

    const callbackErrorCode = callbackParams.get("error_code") || callbackParams.get("error");
    const callbackErrorDescription = callbackParams.get("error_description");
    if (window.SMARTCOUTURE_LOGIN_PAGE) {
      if (isRecoveryCallback()) {
        SmartCoutureAuthUI.open("reset");
      } else {
        SmartCoutureAuthUI.open("login");
      }
      if (gatewayStatus && !gatewayStatus.configured) {
        const detail = gatewayStatus.missing?.length
          ? `Variables Vercel manquantes : ${gatewayStatus.missing.join(", ")}. Ajoute-les pour Production puis redéploie.`
          : gatewayStatus.problem || "Le gateway Supabase n'est pas configuré.";
        SmartCoutureAuthUI.showAlert("login", detail, "error");
      }
      if (callbackErrorCode || callbackErrorDescription) {
        const details = window.SmartCoutureAuthErrors?.describe({
          code: callbackErrorCode,
          message: callbackErrorDescription
        });
        const view = details?.kind === "expired_link" || details?.kind === "unconfirmed" ? "verify" : "login";
        SmartCoutureAuthUI.open(view);
        SmartCoutureAuthUI.showAlert(view, details?.message || "Le lien d'authentification n'a pas pu être validé.", "error");
      }
      if (sessionSyncError) SmartCoutureAuthUI.showAlert("login", sessionSyncError.message, "error");
      await dismissStartupScreen();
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
      if (event === "PASSWORD_RECOVERY") {
        SmartCoutureAuthUI.open("reset");
        return;
      }
      if (session && window.SMARTCOUTURE_LOGIN_PAGE && !isRecoveryCallback() && !hasCallbackError && !redirectingToDashboard) {
        redirectingToDashboard = true;
        syncServerSession(session)
          .then(() => window.location.replace("/dashboard"))
          .catch((error) => {
            console.error("[SmartCouture] Server session sync failed", error?.message);
            SmartCoutureAuthUI.showAlert("login", error.message, "error");
          });
      } else {
        syncServerSession(session).catch((error) => {
          console.error("[SmartCouture] Server session sync failed", error?.message);
        });
      }
    });
    return client;
  }

  window.SmartCoutureAuthReady = startAuth().catch((error) => {
    console.error("[SmartCouture] Initialisation de l'authentification impossible", error);
    if (window.SMARTCOUTURE_LOGIN_PAGE) {
      SmartCoutureAuthUI.open("login");
      SmartCoutureAuthUI.showAlert("login", error.message, "error");
      dismissStartupScreen();
    }
    return null;
  });
})();