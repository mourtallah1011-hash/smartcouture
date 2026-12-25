(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SmartCoutureOrderProgress = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  const STAGES = [
    "Commande reçue",
    "Mesures et préparation",
    "Couture en cours",
    "Terminée"
  ];
  const STATUS_STAGE = {
    "Nouvelle commande": 0,
    "Commande validée": 1,
    "En confection": 2,
    "Commande terminée": 3,
    Livrée: 3
  };

  function getStageIndex(status) {
    return Object.hasOwn(STATUS_STAGE, status) ? STATUS_STAGE[status] : null;
  }

  return { STAGES, getStageIndex };
});
