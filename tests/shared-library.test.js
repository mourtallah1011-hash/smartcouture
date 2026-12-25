const assert = require("node:assert/strict");
const { test } = require("node:test");
const { load, setFavorite } = require("../shared-library");

function createClient({ items = [], favorites = [], signedUrls = [], error = null } = {}) {
  const calls = [];
  const tables = {
    library_items: { data: items, error },
    library_favorites: { data: favorites, error }
  };
  const client = {
    from(table) {
      calls.push({ table });
      return {
        select(columns) {
          calls.push({ table, columns });
          return this;
        },
        eq(column, value) {
          calls.push({ table, column, value });
          return this;
        },
        order(column, options) {
          calls.push({ table, column, options });
          return this;
        },
        range(from, to) {
          calls.push({ table, from, to });
          const result = tables[table];
          return Promise.resolve({
            ...result,
            data: Array.isArray(result.data) ? result.data.slice(from, to + 1) : result.data
          });
        },
        insert(row) {
          calls.push({ table, insert: row });
          return Promise.resolve({ error });
        },
        delete() {
          calls.push({ table, delete: true });
          return this;
        },
        then(resolve, reject) {
          return Promise.resolve(tables[table]).then(resolve, reject);
        }
      };
    },
    storage: {
      from(bucket) {
        assert.equal(bucket, "library-assets");
        return {
          async createSignedUrls(paths, ttl) {
            calls.push({ bucket, paths, ttl });
            return { data: signedUrls, error };
          }
        };
      }
    }
  };
  return { client, calls };
}

test("shared library maps published records and signs only their private storage paths", async () => {
  const { client, calls } = createClient({
    items: [{
      id: "model-1",
      title: "Grand boubou",
      storage_path: "catalog/model-1.webp",
      style: "Contemporain",
      description: "Description",
      reference: "REF-1",
      occasion: "Cérémonie",
      image_source: "Photo originale",
      image_license: "Propriétaire",
      library_categories: { name: "Boubous", audience: "Homme", sort_order: 2 }
    }],
    favorites: [{ item_id: "model-1" }],
    signedUrls: [{ path: "catalog/model-1.webp", signedUrl: "https://storage.test/photo?token=signed" }]
  });

  const result = await load(client, "user-1");
  assert.equal(result.items[0].name, "Grand boubou");
  assert.equal(result.items[0].morph, "Homme");
  assert.equal(result.items[0].categorySortOrder, 2);
  assert.equal(result.items[0].photoUrl, "https://storage.test/photo?token=signed");
  assert.equal(result.items[0].storagePath, "catalog/model-1.webp");
  assert.equal(result.items[0].imageSource, "Photo originale");
  assert.equal(result.items[0].imageLicense, "Propriétaire");
  assert.deepEqual([...result.favoriteIds], ["model-1"]);
  assert.ok(calls.some((call) => call.table === "library_items" && call.column === "is_published"));
  assert.ok(calls.some((call) => call.bucket === "library-assets" && call.ttl === 3600));
});

test("shared library reports database failures and scopes favorites to their user", async () => {
  const broken = createClient({ error: { message: "permission denied" } });
  await assert.rejects(load(broken.client, "user-1"), /permission denied/);

  const { client, calls } = createClient();
  await setFavorite(client, "user-1", "model-1", true);
  assert.ok(calls.some((call) => call.insert?.user_id === "user-1" && call.insert.item_id === "model-1"));

  await setFavorite(client, "user-1", "model-1", false);
  assert.ok(calls.some((call) => call.delete));
  assert.ok(calls.some((call) => call.column === "user_id" && call.value === "user-1"));
  assert.ok(calls.some((call) => call.column === "item_id" && call.value === "model-1"));
});

test("shared library reads and signs large catalogs in bounded pages", async () => {
  const items = Array.from({ length: 101 }, (_, index) => ({
    id: `model-${index}`,
    title: `Model ${index}`,
    storage_path: `catalog/model-${index}.webp`
  }));
  const signedUrls = items.map((item) => ({ path: item.storage_path, signedUrl: `https://storage.test/${item.id}` }));
  const { client, calls } = createClient({ items, signedUrls });
  const result = await load(client, "user-1");
  assert.equal(result.items.length, 101);
  assert.deepEqual(calls.filter((call) => call.from !== undefined).map(({ from, to }) => [from, to]), [[0, 99], [100, 199]]);
  assert.deepEqual(calls.filter((call) => call.bucket).map(({ paths }) => paths.length), [100, 1]);
});
