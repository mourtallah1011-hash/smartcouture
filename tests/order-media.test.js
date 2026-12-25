const assert = require("node:assert/strict");
const { test } = require("node:test");
const { uploadFabricPhoto } = require("../order-media");

function createClient({ uploadError = null, recordError = null } = {}) {
  const calls = [];
  return {
    calls,
    client: {
      storage: {
        from(bucket) {
          assert.equal(bucket, "user-files");
          return {
            async upload(path, file, options) {
              calls.push({ bucket, path, file, options });
              return { data: { path }, error: uploadError };
            }
          };
        }
      },
      from(table) {
        assert.equal(table, "user_files");
        return {
          async insert(row) {
            calls.push({ table, row });
            return { error: recordError };
          }
        };
      }
    }
  };
}

test("fabric photos are stored in the owner's private bucket with an RLS-scoped file record", async () => {
  const { client, calls } = createClient();
  const file = { type: "image/webp", size: 1024, name: "bazin.webp" };
  const result = await uploadFabricPhoto(client, "user-1", "trk-1", file);

  assert.equal(result.path, "user-1/orders/trk-1/fabric.webp");
  assert.equal(result.name, "bazin.webp");
  assert.equal(calls[0].options.upsert, false);
  assert.deepEqual(calls[1].row, {
    owner_id: "user-1",
    project_id: null,
    bucket_id: "user-files",
    object_path: result.path,
    mime_type: file.type,
    size_bytes: file.size
  });
});

test("fabric upload rejects unsupported or oversized images and reports registration errors", async () => {
  const { client } = createClient();
  await assert.rejects(uploadFabricPhoto(client, "user-1", "trk-1", { type: "image/svg+xml", size: 12 }), /JPEG, PNG ou WebP/);
  await assert.rejects(uploadFabricPhoto(client, "user-1", "trk-1", { type: "image/png", size: 9 * 1024 * 1024 }), /dépasser 8 Mo/);

  const failedRecord = createClient({ recordError: { message: "RLS denied" } });
  await assert.rejects(
    uploadFabricPhoto(failedRecord.client, "user-1", "trk-1", { type: "image/jpeg", size: 12, name: "tissu.jpg" }),
    /enregistrement sécurisé a échoué/
  );
});
