const CATEGORY_FALLBACKS = {
  "Home Decor & Lighting": "/images/products/home-decor-frame.jpg",
  "Kitchen & Dining": "/images/products/kitchen-teacup.jpg",
  "Bags & Accessories": "/images/products/bags-tote.jpg",
  "Gifts & Seasonal": "/images/products/gifts-seasonal.jpg",
  "Stationery & Craft": "/images/products/stationery-craft.svg",
  "Garden & Outdoor": "/images/products/garden-outdoor.jpg",
  "Storage & Organization": "/images/products/storage-box.svg",
  "Toys & Novelty": "/images/products/toys-novelty.jpg",
  "General Merchandise": "/images/products/general-merchandise.svg",
};

const KEYWORD_RULES = [
  {
    keywords: ["T-LIGHT", "TEALIGHT", "CANDLE", "LANTERN", "LAMP", "HEART", "CHANDELIER", "LIGHT"],
    image: "/images/products/home-decor-lantern.svg",
  },
  {
    keywords: ["FRAME", "MIRROR", "CLOCK", "ORNAMENT", "BIRD", "SIGN", "PLAQUE", "BUNTING", "GARLAND"],
    image: "/images/products/home-decor-frame.jpg",
  },
  {
    keywords: ["LUNCH BAG", "LUNCHBOX", "COOL BAG"],
    image: "/images/products/bags-lunch.svg",
  },
  {
    keywords: ["JUMBO BAG", "SHOPPER", "TOTE", "BAG", "PURSE", "WALLET", "BACKPACK", "POUCH", "UMBRELLA"],
    image: "/images/products/bags-tote.jpg",
  },
  {
    keywords: ["CAKE CASE", "BAKING", "CUPCAKE", "CAKESTAND", "PASTRY", "APRON", "CUTTER"],
    image: "/images/products/kitchen-baking.svg",
  },
  {
    keywords: ["MUG", "COFFEE", "TEAPOT", "TIN", "FLASK", "BOTTLE", "JUG"],
    image: "/images/products/kitchen-mug.svg",
  },
  {
    keywords: ["TEACUP", "TEA CUP", "SAUCER", "PLATE", "BOWL", "COASTER", "NAPKIN", "TRAY", "JAR"],
    image: "/images/products/kitchen-teacup.jpg",
  },
  {
    keywords: ["CHRISTMAS", "XMAS", "SANTA", "ADVENT", "GIFT", "WRAP", "RIBBON", "PARTY", "TREE"],
    image: "/images/products/gifts-seasonal.jpg",
  },
  {
    keywords: ["GARDEN", "PLANT", "POT", "FLOWER", "HERB", "WATERING", "DOORMAT", "SEED"],
    image: "/images/products/garden-outdoor.jpg",
  },
  {
    keywords: ["NOTEBOOK", "PEN", "PENCIL", "TAPE", "STICKER", "PAPER", "STAMP", "BOOK", "CRAFT", "CARD"],
    image: "/images/products/stationery-craft.svg",
  },
  {
    keywords: ["BOX", "TRINKET", "BASKET", "STORAGE", "HANGER", "HOOK", "RACK", "DRAWER", "CHEST"],
    image: "/images/products/storage-box.svg",
  },
  {
    keywords: ["TOY", "GAME", "PUZZLE", "DOLL", "TEDDY", "MINI", "BALLOON", "SPACEBOY"],
    image: "/images/products/toys-novelty.jpg",
  },
];

export function getCategoryImage(categoryName) {
  return CATEGORY_FALLBACKS[categoryName] || CATEGORY_FALLBACKS["General Merchandise"];
}

/**
 * Resolve product image following strict priority:
 * 1. Existing valid product imageUrl (including uploaded /uploads/... images)
 * 2. Product-name / description keyword match to curated studio imagery
 * 3. Category-based deterministic fallback image
 */
export function resolveProductImage(product) {
  if (!product) return CATEGORY_FALLBACKS["General Merchandise"];

  const rawUrl = typeof product.imageUrl === "string" ? product.imageUrl.trim() : "";
  if (rawUrl && (rawUrl.startsWith("http") || rawUrl.startsWith("/"))) {
    return rawUrl;
  }

  const normalized = `${product.name || ""} ${product.description || ""}`.toUpperCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return rule.image;
    }
  }

  return getCategoryImage(product.categoryName || product.category);
}
