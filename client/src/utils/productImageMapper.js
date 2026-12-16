import productImageMap from "../data/product-image-map.json";
import { resolveBackendAssetUrl } from "../services/api";

const DESCRIPTION_FALLBACK_RULES = [
  ["/images/products/textiles-hot-water-bottle.jpg", ["HOT WATER BOTTLE"]],
  ["/images/products/textiles-hand-warmers.jpg", ["HAND WARMER", "CUSHION", "BLANKET", "APRON", "TOWEL", "SCARF", "MITT", "GLOVE", "SOCK", "FELT", "KNIT", "FABRIC"]],
  ["/images/products/christmas-seasonal.jpg", ["CHRISTMAS", "XMAS", "SANTA", "REINDEER", "SNOWMAN", "ADVENT", "TREE", "BAUBLE", "WREATH", "BUNTING", "GARLAND", "FESTIVE", "NOEL"]],
  ["/images/products/gifts-wrapping.jpg", ["GIFT BAG", "GIFT WRAP", "WRAPPING", "GIFT BOX", "RIBBON", "GIFT TAG", "TISSUE PAPER", "PARTY BAG", "CONFETTI"]],
  ["/images/products/tea-sets-cups-mugs.jpg", ["TEACUP", "TEA CUP", "SAUCER", "TEAPOT", "TEA SET", "MUG", "COFFEE", "ESPRESSO", "COASTER", "MILK JUG"]],
  ["/images/products/kitchenware-baking.jpg", ["CAKE CASE", "CAKE STAND", "CAKESTAND", "BAKING", "CUPCAKE", "MUFFIN", "PASTRY", "WHISK", "COOKIE", "CUTTER", "ROLLING PIN", "SPATULA", "DOILY", "DOILIES"]],
  ["/images/products/glassware-tableware.jpg", ["GLASS", "TUMBLER", "JUG", "PITCHER", "BOTTLE", "CARAFE", "WINE", "CHAMPAGNE", "GOBLET", "PLATE", "CUTLERY", "FORK", "SPOON", "NAPKIN", "SERVING", "TRAY"]],
  ["/images/products/ceramic-kitchen-bowl.jpg", ["BOWL", "TIN", "JAR", "CASSEROLE", "CANISTER", "PEPPER", "SALT", "SUGAR", "BUTTER DISH", "BREAD BIN", "EGG CUP"]],
  ["/images/products/candles-lighting.jpg", ["CANDLE", "T-LIGHT", "TEALIGHT", "LANTERN", "LAMP", "LIGHT", "CHANDELIER", "NIGHTLIGHT", "WICK", "TORCH"]],
  ["/images/products/bags-handbags-totes.jpg", ["BAG", "TOTE", "SHOPPER", "HANDBAG", "PURSE", "WALLET", "POUCH", "BACKPACK", "LUNCH", "RUCKSACK", "LUGGAGE", "SATCHEL"]],
  ["/images/products/toys-teddy-bears.jpg", ["TOY", "TEDDY", "BEAR", "PUZZLE", "GAME", "DOLL", "PLAY", "CHILD", "KIDS", "SPACEBOY", "DINOSAUR", "SKULL", "MARBLE", "BALLOON", "YOYO", "CAR", "TRAIN"]],
  ["/images/products/jewellery-accessories.svg", ["NECKLACE", "BRACELET", "EARRING", "RING", "BROOCH", "PENDANT", "CHARM", "JEWELLERY", "JEWELRY", "HAIR", "CLIP", "KEYRING", "KEY RING", "BADGE"]],
  ["/images/products/storage-baskets.jpg", ["BASKET", "BOX", "STORAGE", "ORGANISER", "ORGANIZER", "TRINKET", "DRAWER", "HANGER", "HOOK", "RACK", "CRATE", "CASE", "CHEST", "CABINET", "BIN"]],
  ["/images/products/mirrors-wall-art.jpg", ["MIRROR", "CLOCK", "WALL", "SIGN", "PLAQUE", "POSTER", "ART", "CHALKBOARD", "BLACKBOARD"]],
  ["/images/products/wall-art-heart.jpg", ["HEART", "FRAME", "PHOTO", "PICTURE", "WALL HANGING", "TASSEL"]],
  ["/images/products/bird-ornament.jpg", ["ORNAMENT", "BIRD", "BUTTERFLY", "FIGURINE", "DECORATION", "VASE", "FLOWER", "ROSE", "BELL", "ANGEL", "OWL", "RABBIT", "DUCK"]],
  ["/images/products/stationery-craft.jpg", ["CARD", "NOTEBOOK", "PEN", "PENCIL", "STICKER", "TAPE", "PAPER", "STAMP", "ENVELOPE", "BOOK", "DIARY", "CALENDAR", "JOURNAL", "CRAFT", "CHALK", "ERASER", "TAG"]],
  ["/images/products/garden-terracotta.svg", ["GARDEN", "PLANT", "POT", "HERB", "WATERING", "SEED", "DOORMAT", "OUTDOOR", "PATIO", "SHED", "FEEDER", "PLANTER"]],
];

export function getCategoryImage(categoryName) {
  return (
    productImageMap.byCategory?.[categoryName] ||
    "/images/categories/home-decor-and-lighting.jpg"
  );
}

/**
 * Resolve product image with strict priority:
 * 1. Existing valid product.imageUrl (including admin-uploaded /uploads/... paths)
 * 2. StockCode lookup in product-image-map.json
 * 3. Product Description keyword lookup
 * 4. Category-level fallback image
 */
export function resolveProductImage(product) {
  if (!product) return "/images/categories/home-decor-and-lighting.jpg";

  const rawUrl = typeof product.imageUrl === "string" ? product.imageUrl.trim() : "";
  if (rawUrl && (rawUrl.startsWith("http") || rawUrl.startsWith("/"))) {
    return resolveBackendAssetUrl(rawUrl);
  }

  const code = String(product.stockCode || "").trim().toUpperCase();
  if (code && productImageMap.byStockCode?.[code]?.image) {
    return productImageMap.byStockCode[code].image;
  }

  const normalized = `${product.name || ""} ${product.description || ""}`.toUpperCase();
  for (const [imgPath, kws] of DESCRIPTION_FALLBACK_RULES) {
    if (kws.some((kw) => normalized.includes(kw))) {
      return imgPath;
    }
  }

  return getCategoryImage(product.categoryName || product.category);
}

export function getImageMappingStats() {
  return productImageMap.stats;
}
