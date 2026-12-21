/*
  MULERS — shop settings.
  Change these values to update the whole site; nothing else needs editing.
*/
window.MULERS_CONFIG = {
  productName: "The Mulers Clog",
  colourName: "Black Jacquard",

  // Price in naira, as a number (e.g. 45000). Leave null until the price is set.
  price: null,
  currency: "NGN",

  // Sizes offered at checkout. Replace with the real size run.
  sizes: ["EU 38", "EU 39", "EU 40", "EU 41", "EU 42", "EU 43", "EU 44", "EU 45", "EU 46"],

  // Paystack PUBLIC key (starts with pk_live_ or pk_test_). Never put the secret key here.
  // While empty, checkout collects the order details but explains that payment is being set up.
  paystackPublicKey: "",
};
