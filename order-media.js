(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SmartCoutureOrderMedia = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  const EXTENSIONS = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  async function uploadFabricPhoto(client, userId, trackingToken, file) {
    if (!file) return null;
    const extension = EXTENSIONS[file.type];
    if (!extension) throw new Error("La photo du tissu doit être au format JPEG, PNG ou WebP.");
    if (file.size > MAX_IMAGE_BYTES) throw new Error("La photo du tissu ne peut pas dépasser 8 Mo.");
    if (!userId || !trackingToken) throw new Error("Session ou référence de commande manquante pour la photo privée.");

    const path = `${userId}/orders/${trackingToken}/fabric.${extension}`;
    const { data, error } = await client.storage.from("user-files").upload(path, file, {
      contentType: file.type,
      upsert: false
    });
    if (error) throw new Error(`Téléversement privé de la photo du tissu impossible : ${error.message}`);

    const objectPath = data?.path || path;
    const { error: recordError } = await client.from("user_files").insert({
      owner_id: userId,
      project_id: null,
      bucket_id: "user-files",
      object_path: objectPath,
      mime_type: file.type,
      size_bytes: file.size
    });
    if (recordError) {
      throw new Error(`La photo a été téléversée dans le stockage privé, mais son enregistrement sécurisé a échoué : ${recordError.message}`);
    }

    return { path: objectPath, name: file.name || `Tissu ${trackingToken}` };
  }

  return { uploadFabricPhoto };
});
