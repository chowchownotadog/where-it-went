import type { AndroidSymbol, SFSymbol } from "expo-symbols";

// One symbol per category: SF on iPhone, Material on Android and in Quick view.
const ICONS: Record<string, [string, string]> = {
  Bills: ["doc.text", "receipt_long"],
  Breakfast: ["cup.and.saucer", "coffee"],
  Lunch: ["takeoutbag.and.cup.and.straw", "lunch_dining"],
  Dinner: ["fork.knife", "dinner_dining"],
  Snacks: ["popcorn", "cookie"],
  Food: ["fork.knife.circle", "restaurant"],
  "Eating out": ["wineglass", "restaurant_menu"],
  Grocery: ["cart", "shopping_cart"],
  Transport: ["tram", "directions_bus"],
  Taxi: ["car.side", "local_taxi"],
  Car: ["car", "directions_car"],
  Phone: ["iphone", "smartphone"],
  Communications: ["wifi", "wifi"],
  Clothes: ["tshirt", "checkroom"],
  Shopping: ["bag", "shopping_bag"],
  Electronics: ["desktopcomputer", "devices"],
  Entertainment: ["film", "movie"],
  Gifts: ["gift", "redeem"],
  Gym: ["dumbbell", "fitness_center"],
  Haircut: ["scissors", "content_cut"],
  Health: ["cross.case", "medical_services"],
  Travel: ["airplane", "flight"],
  House: ["house", "home"],
  Toiletry: ["shower", "soap"],
  请吃: ["person.2", "group"],
  Others: ["ellipsis.circle", "more_horiz"],
  Supper: ["moon.stars", "bedtime"],
  "Snacks & Drinks": ["popcorn", "local_cafe"],
  Rent: ["house", "home"],
  Parents: ["figure.2.and.child.holdinghands", "family_restroom"],
  Subscriptions: ["arrow.triangle.2.circlepath", "autorenew"],
  Personal: ["person", "person"],
  Belanja: ["person.2", "group"],
};

export function catSymbol(category: string) {
  const [ios, android] = ICONS[category] ?? ["tag", "sell"];
  return { ios: ios as SFSymbol, android: android as AndroidSymbol, web: android as AndroidSymbol };
}

function hue(category: string) {
  let h = 0;
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.charCodeAt(i)) % 360;
  return h;
}
/** Category hues share one lightness and saturation, so none shouts. */
export const catColor = (category: string, dark = false) => `hsl(${hue(category)}, ${dark ? 45 : 48}%, ${dark ? 62 : 44}%)`;
export const catTint = (category: string, dark = false) => `hsla(${hue(category)}, 48%, ${dark ? 62 : 44}%, ${dark ? 0.2 : 0.13})`;

export const AMBER = { light: "#b45309", dark: "#f5b04a" } as const;
/** The note-green surface: the hero and the add screen. White text sits on both. */
export const GREEN = { light: "#0a7a4a", dark: "#0d5c3a" } as const;
