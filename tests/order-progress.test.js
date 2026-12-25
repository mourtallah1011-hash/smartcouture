const assert = require("node:assert/strict");
const { test } = require("node:test");
const { STAGES, getStageIndex } = require("../order-progress");

test("order progress maps existing statuses to the four real stages", () => {
  assert.equal(STAGES.length, 4);
  assert.deepEqual(
    ["Nouvelle commande", "Commande validée", "En confection", "Commande terminée", "Livrée"]
      .map(getStageIndex),
    [0, 1, 2, 3, 3]
  );
  assert.equal(getStageIndex("Annulée"), null);
  assert.equal(getStageIndex("unknown"), null);
});
