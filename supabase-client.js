window.supabaseReady = (async () => {
  const supabaseUrl = "https://kanojofqjquyzlfqfxuz.supabase.co";
  const publishableKey = "sb_publishable_yrO5VDiN2FraboazyxboKw_rL4OkOIC";
  const memoryStorage = new Map();
  const authStorage = {
    getItem(key) {
      try {
        const value = window.localStorage.getItem(key);
        if (value !== null) {
          memoryStorage.set(key, value);
          return value;
        }
      } catch (_) {}
      return memoryStorage.get(key) ?? null;
    },
    setItem(key, value) {
      memoryStorage.set(key, value);
      try { window.localStorage.setItem(key, value); } catch (_) {}
    },
    removeItem(key) {
      memoryStorage.delete(key);
      try { window.localStorage.removeItem(key); } catch (_) {}
    }
  };

  if (!window.supabase?.createClient) {
    window.__supabaseStatus = { configured: false, error: "Bibliothèque Supabase non chargée" };
    console.error("[SmartCouture] Bibliothèque Supabase non chargée");
    return null;
  }

  try {
    const client = window.supabase.createClient(supabaseUrl, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        storage: authStorage
      }
    });
    window.supabaseClient = client;

    const { data, error } = await client.auth.getSession();
    window.__supabaseStatus = {
      configured: true,
      sessionPresent: Boolean(data?.session),
      sessionError: error?.message || null
    };
    window.dispatchEvent(new CustomEvent("smartcouture:supabase-ready", {
      detail: { client, status: window.__supabaseStatus }
    }));
    return client;
  } catch (error) {
    window.__supabaseStatus = { configured: false, error: error.message };
    console.error("[SmartCouture] Initialisation Supabase impossible", error);
    return null;
  }
})();
