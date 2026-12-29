/**
 * Central dark editorial food photography for every section of the Cooking App.
 * Swap any URL here to update imagery across the entire app in one place.
 */
export const IMAGES = {
  // Home hero: custom-generated moody overhead feast
  hero: "/images/hero-kitchen.jpg",
  // Cooking Assistant & Pantry: custom-generated dark marble ingredients
  assistant: "/images/assistant-ingredients.jpg",
  // Explore Recipes: dark moody bowl of ramen
  explore: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1400&q=80&auto=format&fit=crop",
  // Create a Dish: gourmet smash burger on dark wood
  create: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=1400&q=80&auto=format&fit=crop",
  // Saved Recipes: black-plate pasta dish
  saved: "https://images.unsplash.com/photo-1621996346565-e3d5d6281298?w=1400&q=80&auto=format&fit=crop",
  // Cooking History: decadent dark chocolate dessert
  history: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=1400&q=80&auto=format&fit=crop",
  // Ingredients Database: fresh produce on dark wood board
  ingredients: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1400&q=80&auto=format&fit=crop",
  // Admin Dashboard: dramatic sliced steak & shadows
  admin: "https://images.unsplash.com/photo-1603048588665-791ca8aea617?w=1400&q=80&auto=format&fit=crop",
  // Settings: moody dim-lit dessert & plating
  settings: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=1400&q=80&auto=format&fit=crop",
  // Neutral editorial backdrop for dishes that don't have an uploaded photo yet
  neutralDish: "/images/assistant-ingredients.jpg",
};

/**
 * Returns a matching cover photo for a dish when no real photo is uploaded yet.
 * Falls back to a neutral ingredients backdrop instead of showing a wrong dish.
 */
export function getDishCoverImage(title = "", categoryName = "") {
  const hay = `${title} ${categoryName}`.toLowerCase();

  if (/(burger|sandwich|slider|patty)/.test(hay)) {
    return "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&q=80&auto=format&fit=crop";
  }
  if (/(pasta|spaghetti|mac|penne|lasagna|alfredo|fettuccine)/.test(hay)) {
    return "https://images.unsplash.com/photo-1621996346565-e3d5d6281298?w=900&q=80&auto=format&fit=crop";
  }
  if (/(ramen|noodle|soup|pho|stew|broth)/.test(hay)) {
    return "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=900&q=80&auto=format&fit=crop";
  }
  if (/(steak|beef|ribeye|grill|bbq|roast)/.test(hay)) {
    return "https://images.unsplash.com/photo-1544025162-d76694265947?w=900&q=80&auto=format&fit=crop";
  }
  if (/(pancake|waffle|breakfast|toast|brunch)/.test(hay)) {
    return "https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=900&q=80&auto=format&fit=crop";
  }
  if (/(cake|dessert|chocolate|brownie|cookie|sweet|pie|pastry)/.test(hay)) {
    return "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=900&q=80&auto=format&fit=crop";
  }
  if (/(salad|vegan|veggie|vegetable|bowl)/.test(hay)) {
    return "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900&q=80&auto=format&fit=crop";
  }

  return IMAGES.neutralDish;
}
