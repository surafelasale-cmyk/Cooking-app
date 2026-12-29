/**
 * Natural Ethiopian Amharic names for common dishes, categories, ingredients,
 * difficulties, and kitchen units when the site is switched to Amharic (am).
 */

const EXACT_TERMS = {
  // Categories
  breakfast: "ቁርስ",
  lunch: "ምሳ",
  dinner: "እራት",
  snacks: "መክሰስ",
  snack: "መክሰስ",
  desserts: "ጣፋጭ ምግብ",
  dessert: "ጣፋጭ ምግብ",
  drinks: "መጠጥ",
  drink: "መጠጥ",
  vegan: "የጾም",
  "quick meals": "ፈጣን ምግብ",
  "quick meal": "ፈጣን ምግብ",
  general: "የተለያየ",
  signature: "ልዩ",
  uncategorized: "ያልተመደበ",

  // Difficulty
  easy: "ቀላል",
  medium: "መካከለኛ",
  hard: "ከባድ",

  // Kitchen units
  g: "ግራም",
  kg: "ኪሎ",
  ml: "ሚሊ",
  l: "ሊትር",
  tsp: "የሻይ ማንኪያ",
  tbsp: "የሾርባ ማንኪያ",
  cup: "ኩባያ",
  cups: "ኩባያ",
  piece: "ፍሬ",
  pieces: "ፍሬ",
  slice: "ቁራጭ",
  slices: "ቁራጭ",
  pinch: "ቁንጥጫ",
  clove: "ራስ/ፍሬ",
  servings: "ሰው",

  // Common ingredients
  flour: "ዱቄት",
  "all purpose flour": "የፍርኖ ዱቄት",
  "all-purpose flour": "የፍርኖ ዱቄት",
  milk: "ወተት",
  egg: "እንቁላል",
  eggs: "እንቁላል",
  sugar: "ስኳር",
  "brown sugar": "ቡኒ ስኳር",
  salt: "ጨው",
  pepper: "ቁንዶ በርበሬ",
  "black pepper": "ቁንዶ በርበሬ",
  "chili powder": "በርበሬ",
  berbere: "በርበሬ",
  butter: "ቅቤ",
  oil: "ዘይት",
  "olive oil": "የወይራ ዘይት",
  water: "ውሃ",
  "baking powder": "ቤኪንግ ፓውደር",
  "baking soda": "ቤኪንግ ሶዳ",
  yeast: "እርሾ",
  vanilla: "ቫኒላ",
  "vanilla extract": "ቫኒላ",
  honey: "ማር",
  onion: "ሽንኩርት",
  "red onion": "ቀይ ሽንኩርት",
  "spring onion": "ባሮ ሽንኩርት",
  scallion: "ባሮ ሽንኩርት",
  garlic: "ነጭ ሽንኩርት",
  ginger: "ዝንጅብል",
  tomato: "ቲማቲም",
  tomatoes: "ቲማቲም",
  potato: "ድንች",
  potatoes: "ድንች",
  carrot: "ካሮት",
  carrots: "ካሮት",
  cabbage: "ጎመን",
  spinach: "ቆስጣ",
  lettuce: "ሰላጣ",
  chili: "ሚጥሚጣ/ቃሪያ",
  "green chili": "ቃሪያ",
  lemon: "ሎሚ",
  lime: "ሎሚ",
  banana: "ሙዝ",
  apple: "አፕል",
  avocado: "አቮካዶ",
  chicken: "ዶሮ",
  beef: "የበሬ ሥጋ",
  "ground beef": "የተፈጨ ሥጋ",
  "beef patty": "የበርገር ሥጋ",
  "chicken patty": "የዶሮ በርገር",
  lamb: "የበግ ሥጋ",
  fish: "ዓሳ",
  cheese: "አይብ",
  yogurt: "እርጎ",
  cream: "ክሬም",
  rice: "ሩዝ",
  bread: "ዳቦ",
  "burger bun": "የበርገር ዳቦ",
  pasta: "ፓስታ",
  spaghetti: "ስፓጌቲ",
  macaroni: "መኮሮኒ",
  chocolate: "ቸኮሌት",
  cocoa: "ኮኮዋ",
  cinnamon: "ቀረፋ",
  beans: "ባቄላ",
  lentils: "ምስር",
  chickpeas: "ሽምብራ",
  coffee: "ቡና",
  tea: "ሻይ",

  // Common dishes & versions
  pancake: "ፓንኬክ",
  pancakes: "ፓንኬክ",
  "classic pancake": "የተለመደ ፓንኬክ",
  "classic pancakes": "የተለመደ ፓንኬክ",
  burger: "በርገር",
  "classic burger": "መደበኛ በርገር",
  "cheese burger": "ቺዝ በርገር",
  cheeseburger: "ቺዝ በርገር",
  "spicy burger": "የሚያቃጥል በርገር",
  "chicken burger": "የዶሮ በርገር",
  pizza: "ፒዛ",
  omelette: "ኦምሌት",
  omelet: "ኦምሌት",
  cake: "ኬክ",
  salad: "ሰላጣ",
  soup: "ሾርባ",
  sandwich: "ሳንድዊች",
  ramen: "ራመን",
  steak: "ስቴክ",
  classic: "መደበኛ",
  spicy: "የሚያቃጥል",
  sweet: "ጣፋጭ",
  simple: "ቀላል",
};

const WORD_REPLACEMENTS = [
  [/\bclassic\b/gi, "መደበኛ"],
  [/\bspicy\b/gi, "የሚያቃጥል"],
  [/\bcheese\b/gi, "አይብ"],
  [/\bchicken\b/gi, "የዶሮ"],
  [/\bbeef\b/gi, "የበሬ"],
  [/\bchocolate\b/gi, "ቸኮሌት"],
  [/\bpancakes?\b/gi, "ፓንኬክ"],
  [/\bburgers?\b/gi, "በርገር"],
  [/\bpasta\b/gi, "ፓስታ"],
  [/\bsalad\b/gi, "ሰላጣ"],
  [/\bsoup\b/gi, "ሾርባ"],
  [/\bcake\b/gi, "ኬክ"],
  [/\bbread\b/gi, "ዳቦ"],
  [/\begg(s)?\b/gi, "እንቁላል"],
  [/\bmilk\b/gi, "ወተት"],
  [/\bflour\b/gi, "ዱቄት"],
  [/\bsugar\b/gi, "ስኳር"],
  [/\bsalt\b/gi, "ጨው"],
  [/\bbutter\b/gi, "ቅቤ"],
  [/\bwater\b/gi, "ውሃ"],
  [/\brecipe\b/gi, "አዘገጃጀት"],
  [/\bcopy\b/gi, "ቅጂ"],
];

/**
 * Translate a food name, ingredient, category, unit, or difficulty to natural
 * Amharic when locale === "am". Leaves unknown names intact (or partially translated).
 */
export function translateFoodText(text, locale = "en") {
  if (!text || locale !== "am") return text;
  const raw = String(text).trim();
  if (!raw) return text;

  const lower = raw.toLowerCase();
  if (EXACT_TERMS[lower]) return EXACT_TERMS[lower];

  // Try natural word-by-word replacement for compound titles like "Spicy Chicken Burger"
  let out = raw;
  for (const [pattern, replacement] of WORD_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function translateUnit(unit, locale = "en") {
  if (!unit || locale !== "am") return unit;
  return EXACT_TERMS[String(unit).trim().toLowerCase()] || unit;
}

export function translateDifficulty(difficulty, locale = "en") {
  if (!difficulty || locale !== "am") return difficulty;
  return EXACT_TERMS[String(difficulty).trim().toLowerCase()] || difficulty;
}
