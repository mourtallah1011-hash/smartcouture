(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SmartCoutureLibrary = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  const BUCKET = "library-assets";
  const SIGNED_URL_TTL_SECONDS = 3600;
  const PAGE_SIZE = 100;

  async function load(client, userId) {
    const itemsPromise = (async () => {
      const items = [];
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error } = await client.from("library_items")
          .select("id,title,storage_path,style,description,reference,occasion,image_source,image_license,sort_order,created_at,library_categories(name,audience,sort_order)")
          .eq("is_published", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);
        if (error) throw new Error(`Chargement de la bibliothèque commune impossible : ${error.message}`);
        items.push(...(data || []));
        if (!data || data.length < PAGE_SIZE) return items;
      }
    })();
    const favoritesPromise = client.from("library_favorites")
        .select("item_id")
        .eq("user_id", userId);
    const [rows, { data: favorites, error: favoriteError }] = await Promise.all([itemsPromise, favoritesPromise]);
    if (favoriteError) throw new Error(`Chargement des favoris impossible : ${favoriteError.message}`);

    const paths = [...new Set(rows.map((item) => item.storage_path).filter(Boolean))];
    const signedUrlsByPath = new Map();
    for (let offset = 0; offset < paths.length; offset += PAGE_SIZE) {
      const { data: signedUrls, error } = await client.storage.from(BUCKET)
        .createSignedUrls(paths.slice(offset, offset + PAGE_SIZE), SIGNED_URL_TTL_SECONDS);
      if (error) throw new Error(`Chargement des photos du catalogue impossible : ${error.message}`);
      for (const entry of signedUrls || []) {
        if (entry.signedUrl) signedUrlsByPath.set(entry.path, entry.signedUrl);
      }
    }

    return {
      items: rows.map((item) => {
        const category = Array.isArray(item.library_categories)
          ? item.library_categories[0]
          : item.library_categories;
        const photoUrl = signedUrlsByPath.get(item.storage_path) || "";
        return {
          id: item.id,
          name: item.title,
          morph: category?.audience || "",
          category: category?.name || "",
          categorySortOrder: category?.sort_order || 0,
          style: item.style || "",
          description: item.description || "",
          occasion: item.occasion || "",
          imageSource: item.image_source || "",
          imageLicense: item.image_license || "",
          ref: item.reference || "",
          sortOrder: item.sort_order || 0,
          createdAt: item.created_at,
          storagePath: item.storage_path,
          photoUrl,
          photos: photoUrl ? [photoUrl] : [],
          origin: "shared"
        };
      }),
      favoriteIds: new Set((favorites || []).map((favorite) => favorite.item_id))
    };
  }

  async function setFavorite(client, userId, itemId, isFavorite) {
    const query = client.from("library_favorites");
    const result = isFavorite
      ? await query.insert({ user_id: userId, item_id: itemId })
      : await query.delete().eq("user_id", userId).eq("item_id", itemId);
    if (result.error) throw new Error(`Mise à jour du favori impossible : ${result.error.message}`);
  }

  return { load, setFavorite };
});
