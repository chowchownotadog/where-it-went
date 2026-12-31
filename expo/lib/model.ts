// Money rules and data shapes. Pure: no react-native imports, so `bun test` covers it.

export type Expense = {
  id: string;
  /** Local day, "2026-12-25". */
  date: string;
  sgd: number;
  category: string;
  note: string;
  /** RM paid, when the expense was in ringgit; `sgd` holds the conversion at the entry rate. */
  myr?: number;
  photo?: string;
};

export type Bill = {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  /** 0 = every month; 1-12 = once a year in that month. */
  month: number;
  /** First month it applies, "2026-12". */
  start: string;
  end?: string;
  /** Months ticked as paid, "2026-12". */
  paid: string[];
};

export type Goal = { id: string; name: string; target: number; saved: number };
export type CatType = "Must" | "Need" | "Want";

export type Data = {
  v: 1;
  expenses: Expense[];
  bills: Bill[];
  goals: Goal[];
  budgets: Record<string, number>;
  limits: Record<string, number>;
  types: Record<string, CatType>;
  categories: string[];
  /** 2 once the saved categories are on the current list. */
  cats?: 2;
  /** MYR for 1 SGD, and the day it was set. */
  fx: { rate: number; date: string };
  gross: number;
  payday: number;
  remind: { bills: boolean; nightly: boolean; budget: boolean };
  sample: boolean;
};

export const CATEGORIES = [
  "Breakfast", "Lunch", "Dinner", "Supper", "Snacks & Drinks", "Grocery", "Rent", "Parents", "Subscriptions",
  "Transport", "Health", "Personal", "Shopping", "Electronics", "Entertainment", "Belanja", "Gifts", "Travel",
  "Toiletry", "Others", "Clothes",
];

export const DEFAULT_TYPES: Record<string, CatType> = {
  Rent: "Must", Grocery: "Must", Transport: "Must", Health: "Must", Parents: "Must", Bills: "Must",
  Breakfast: "Need", Lunch: "Need", Dinner: "Need", Toiletry: "Need", Personal: "Need",
};

export const typeOf = (d: Pick<Data, "types">, cat: string): CatType => d.types[cat] ?? DEFAULT_TYPES[cat] ?? "Want";

/** The first category list, and where its dropped names went. Names not listed here stay as they are. */
const OLD_CATEGORIES = [
  "Bills", "Breakfast", "Lunch", "Dinner", "Snacks", "Food", "Eating out", "Grocery", "Transport", "Taxi", "Car",
  "Phone", "Communications", "Clothes", "Shopping", "Electronics", "Entertainment", "Gifts", "Gym", "Haircut",
  "Health", "Travel", "House", "Toiletry", "请吃", "Others",
];
const MOVED: Record<string, string> = {
  Snacks: "Snacks & Drinks", 请吃: "Belanja", Taxi: "Transport", Car: "Transport",
  Phone: "Subscriptions", Communications: "Subscriptions", Gym: "Personal", Haircut: "Personal",
};

/**
 * Brings data saved with the first category list onto the current one. Past expenses keep their meaning:
 * moved names follow MOVED, and any other name still in use stays at the end of the list.
 */
export function migrateCategories<T extends Pick<Data, "categories" | "expenses" | "limits" | "types" | "cats">>(d: T): T {
  if (d.cats === 2) return d;
  const to = (c: string) => MOVED[c] ?? c;
  const expenses = d.expenses.map((e) => (MOVED[e.category] ? { ...e, category: MOVED[e.category] } : e));
  const limits: Record<string, number> = {};
  for (const [c, v] of Object.entries(d.limits)) limits[to(c)] = round2((limits[to(c)] ?? 0) + v);
  const types: Record<string, CatType> = {};
  for (const [c, v] of Object.entries(d.types)) types[to(c)] ??= v;
  const own = d.categories.filter((c) => !OLD_CATEGORIES.includes(c));
  const extra = [...own, ...expenses.map((e) => e.category), ...Object.keys(limits)].filter((c) => !CATEGORIES.includes(c));
  return { ...d, cats: 2, categories: [...CATEGORIES, ...new Set(extra)], expenses, limits, types };
}

/** Breakfast, Lunch, Dinner or Supper by the hour of the day (0-23). */
export const mealAt = (hour: number) =>
  hour < 4 ? "Supper" : hour < 11 ? "Breakfast" : hour < 16 ? "Lunch" : hour < 22 ? "Dinner" : "Supper";

/** Stands for the meal at the time of entry: a dish can be any meal. */
const MEAL = "*meal";

/** Whole words or phrases, any letter case, with an optional plural s: "grab|touch ?n ?go". */
const words = (list: string) => new RegExp(`\\b(?:${list})s?\\b`, "i");

/** Snacks whose names contain a dish word; checked before the dishes, with spaces and punctuation removed. */
const SNACKS_FIRST = /currypuff|karipap|oldchangkee|icecream|aiskrim|icekacang|aiskacang|tauhuay|tauhuey|taufufa|bubbletea|milktea/;

/** Dishes and eateries of Singapore and Malaysia, matched with spaces and punctuation removed: "Char siew fan", "Charsiewfan", "McDonald's". */
const DISHES = new RegExp(
  [
    // eateries
    "mcd|mcdonald|macdonald|kfc|burgerking|jollibee|mosburger|subway|texaschicken|4fingers|popeyes|pizzahut|dominos|marrybrown|ramly|ramlee|nandos",
    "saizeriya|sukiya|yoshinoya|pepperlunch|sushiking|sushiro|genkisushi|haidilao|dintaifung|crystaljade|swensen|astons|stuffd|wokhey|pastamania|soupspoon",
    "oldtown|papparich|paparich|secretrecipe|toastbox|yakun|kopitiam|koufu|foodrepublic|foodjunction|hawker|foodcourt|warung|restoran|restaurant|kedaimakan",
    "grabfood|foodpanda|deliveroo|shopeefood",
    // rice
    "chickenrice|duckrice|friedrice|claypot|caifan|caipng|chapfan|zapfan|mixedrice|economicrice|economyrice|charsiew|charsiu|chasiew|siewyoke|siuyuk|roastpork|roastduck|roastmeat",
    "nasilemak|nasigoreng|nasikandar|nasipadang|nasiayam|nasicampur|nasikerabu|nasikukus|briyani|biryani|biriyani|porridge|congee|bubur",
    // noodles
    "hakkamee|wantonmee|wantanmee|wonton|wantan|banmian|panmee|bakchor|hokkienmee|prawnmee|lormee|currymee|kolomee|yeemee",
    "meegoreng|meerebus|meesiam|meepok|meesoto|meehoon|beehoon|bihun|mihun|laksa|kwayteow|kueyteow|kuayteow|koayteow|kwaychap|horfun|hofun|cheecheongfun",
    // the rest
    "yongtaufoo|yongtaufu|yongtauhu|fishsoup|fishball|bakkutteh|satay|dimsum|popiah|carrotcake|chaitowkway|orluak|orhluak|oysteromelette|chweekueh|rojak|lontong",
    "prata|roticanai|thosai|tosai|chapati|murtabak|tandoori|ayampenyet|ikanbakar|rendang|sambal|tomyam|tomyum|padthai|kimchi|bibimbap|donburi|sushi|pizza|burger",
    "friedchicken|chickenchop|fishandchips|fishnchips|westernfood|malatang|malaxiangguo|malahotpot|zichar|tzechar|daichow|steamboat|hotpot|bbq|dabao|tapau|tapao|bungkus",
  ].join("|"),
);
/** Short dish words that only count as whole words, so "meeting", "phone" and "camera men" stay out. */
const DISH_WORDS =
  /mee\b|\b(?:mian|rice|noodles?|nasi|soup|sup|mala|curry|kari|makan|mamak|ayam|ikan|udon|soba|ramen|pasta|pho|naan|dosai?|bento|bcm|ytf|bkt|ckt|ccf|mlxg)\b/i;

const KEYWORDS: [RegExp, string][] = [
  [/breakfast|sarapan/i, "Breakfast"],
  [/lunch/i, "Lunch"],
  [/supper/i, "Supper"],
  [/dinner/i, "Dinner"],
  [DISH_WORDS, MEAL],
  [words("grab|gojek|tada|ryde|maxim|indrive|taxi|teksi|cab|comfortdelgro|cdg|mrt|lrt|ktm|ets|monorail|rapid ?kl|bus|bas|train|ferry|ez-?link|simplygo|touch ?n ?go|tng|smart ?tag|vep|petrol|minyak|diesel|shell|petronas|caltex|esso|spc|sinopec|bhp|parking|car ?park|toll|tol|erp|causeway|bluesg|getgo|anywheel|car wash"), "Transport"],
  [words("kopi|teh|toast|kaya|roti|half boiled eggs?"), "Breakfast"],
  [words("rent|rental|sewa|landlord"), "Rent"],
  [/爸|妈/, "Parents"],
  [words("parent|mum|mom|mummy|mama|mother|dad|daddy|papa|father|ibu|ayah|allowance"), "Parents"],
  [words("singtel|starhub|m1|simba|giga|circles(?:\\.life)?|maxis|hotlink|celcom|digi|u ?mobile|unifi|astro|netflix|spotify|disney|icloud|google one|youtube|chatgpt|amazon prime|prime video|subscription|wifi|broadband|phone bill|mobile plan|data plan|prepaid|postpaid|top ?up|reload"), "Subscriptions"],
  [words("bubble tea|boba|bbt|koi|liho|gong ?cha|chagee|chicha|each a cup|playmade|tealive|zus|starbucks|luckin|coffee bean|coffee|milo|100 ?plus|snack|chips|drink|minum|dessert|cendol|chendol|abc|kueh|kuih|gelato|llaollao|breadtalk|bakery|donut|doughnut|waffle|cake|chocolate|sweets?"), "Snacks & Drinks"],
  [words("ntuc|fairprice|finest|giant|sheng siong|cold storage|redmart|donki|grocer|grocery|groceries|market|supermarket|pasar|aeon|jaya|lotus'?s?|tesco|mydin|econsave|speedmart|kk ?mart|7[- ]?eleven|7-?11|cheers|family ?mart|egg|milk|vegetable|sayur|fruit|buah"), "Grocery"],
  [words("movie|cinema|gv|golden village|cathay|shaw|tgv|gsc|game|steam|concert|karaoke|ktv|kbox|bowling|arcade|timezone|zoo|uss|sentosa|genting"), "Entertainment"],
  [words("gym|fitness|activesg|yoga|pilates|hair|haircut|barber|salon|spa|massage|urut|facial|nail|manicure|laundry|dobi"), "Personal"],
  [words("shampoo|conditioner|soap|sabun|body ?wash|toothpaste|toothbrush|ubat gigi|tissue|toilet (?:paper|roll)|deodorant|razor|shaver|detergent|sanitary|pad|lotion|sunscreen|facial wash|cleanser"), "Toiletry"],
  [words("clinic|klinik|polyclinic|hospital|doctor|dr|gp|pharma|pharmacy|farmasi|guardian|watsons|unity|caring|dental|dentist|medicine|ubat|panadol|tcm|sinseh|physio|vitamin|supplement|vaccine|check ?up|optical|spectacle|contact lens"), "Health"],
  [words("uniqlo|zara|h&m|padini|cotton on|giordano|shein|nike|adidas|skechers|bata|shirt|t-?shirt|shoe|kasut|pants|seluar|jeans|dress|baju|jacket|sock|shorts"), "Clothes"],
  [words("laptop|charger|cable|earbud|earphone|headphone|airpods|power ?bank|phone case|mouse|keyboard|monitor|adapter|battery|ssd|iphone|samsung|challenger|harvey norman|courts|best denki|senheng"), "Electronics"],
  [words("shopee|lazada|amazon|taobao|temu|tiktok shop|carousell|qoo10|ikea|daiso|mr ?diy|miniso|kaison|eco ?shop|decathlon|mustafa"), "Shopping"],
  [words("gift|hadiah|ang ?bao|ang ?pao|ang ?pow|hong ?bao|red packet|duit raya|present|birthday|wedding|hamper"), "Gifts"],
  [words("flight|hotel|hostel|airbnb|agoda|klook|scoot|airasia|sia|firefly|batik air|jetstar|luggage|passport|travel insurance|changi|klia|tour"), "Travel"],
  [/请/, "Belanja"],
  [words("treat|belanja"), "Belanja"],
];

/**
 * The category a note points to (Grab → Transport, kopi → Breakfast, rent → Rent), if the list still has it.
 * A meal word wins; a dish or eatery (Mcd, wanton mee) points to the meal at `hour`.
 */
export function suggestCategory(note: string, categories: string[], hour = new Date().getHours()): string | undefined {
  if (!note.trim()) return undefined;
  const squashed = note.toLowerCase().replace(/[^a-z0-9]/g, "");
  const target =
    KEYWORDS.slice(0, 4).find(([re]) => re.test(note))?.[1] ??
    (SNACKS_FIRST.test(squashed) ? "Snacks & Drinks" : DISHES.test(squashed) ? MEAL : KEYWORDS.find(([re]) => re.test(note))?.[1]);
  const cat = target === MEAL ? mealAt(hour) : target;
  if (cat && categories.includes(cat)) return cat;
  return categories.find((c) => c.toLowerCase() === note.trim().toLowerCase());
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const two = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const ymOf = (date: string) => date.slice(0, 7);
export const parseDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d || 1);
};
export function daysInMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
export function addMonths(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
}
export function addDays(key: string, n: number) {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export const daysBetween = (a: string, b: string) =>
  Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const shortMonth = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];
export const shortDay = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

export function money(n: number, digits = 2) {
  const neg = n < 0;
  const [int, frac] = Math.abs(n).toFixed(digits).split(".");
  return `${neg ? "-" : ""}$${int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${frac ? `.${frac}` : ""}`;
}

/** Bills that fall in a month: started, not ended, and (monthly or that month of the year). */
export function billsFor(bills: Bill[], ym: string) {
  const m = Number(ym.slice(5, 7));
  return bills.filter((b) => b.start <= ym && (!b.end || b.end >= ym) && (b.month === 0 || b.month === m));
}
export const billDue = (b: Bill, ym: string) => `${ym}-${two(Math.min(b.dueDay, daysInMonth(ym)))}`;

/** A month's budget; a month without its own takes the latest earlier one. */
export function budgetFor(budgets: Record<string, number>, ym: string) {
  if (budgets[ym] != null) return budgets[ym];
  const earlier = Object.keys(budgets).filter((k) => k < ym).sort();
  return earlier.length ? budgets[earlier[earlier.length - 1]] : 0;
}

/** Days from today up to (not including) the next payday. */
export function daysToPayday(today: string, payday: number) {
  const ym = ymOf(today);
  const day = Number(today.slice(8, 10));
  const due = Math.min(payday, daysInMonth(ym));
  if (day < due) return due - day;
  const next = addMonths(ym, 1);
  return daysBetween(today, `${next}-${two(Math.min(payday, daysInMonth(next)))}`);
}

export function monthStats(d: Pick<Data, "expenses" | "bills" | "budgets" | "payday">, ym: string, today: string) {
  const budget = budgetFor(d.budgets, ym);
  let spentExpenses = 0;
  let later = 0;
  for (const e of d.expenses) {
    if (ymOf(e.date) !== ym) continue;
    if (e.date <= today) spentExpenses += e.sgd;
    else later += e.sgd;
  }
  let paidBills = 0;
  let unpaid = 0;
  for (const b of billsFor(d.bills, ym)) {
    if (b.paid.includes(ym)) paidBills += b.amount;
    else unpaid += b.amount;
  }
  const spent = round2(spentExpenses + paidBills);
  const committed = round2(spent + unpaid + later);
  const left = round2(budget - committed);
  const days = daysInMonth(ym);
  const thisMonth = ymOf(today);
  const day = ym < thisMonth ? days : ym > thisMonth ? 0 : Number(today.slice(8, 10));
  const pace = round2((budget * day) / days);
  const daysLeft = ym === thisMonth ? days - day + 1 : ym > thisMonth ? days : 0;
  return {
    budget,
    spent,
    paidBills: round2(paidBills),
    unpaid: round2(unpaid),
    later: round2(later),
    committed,
    left,
    pace,
    day,
    daysLeft,
    perDayMonth: daysLeft > 0 ? round2(left / daysLeft) : 0,
    perDayPayday: ym === thisMonth ? round2(left / Math.max(1, daysToPayday(today, d.payday))) : 0,
    used: budget > 0 ? committed / budget : 0,
  };
}

/** Spent per category in a month: expenses up to today, with paid bills under Bills. */
export function byCategory(d: Pick<Data, "expenses" | "bills">, ym: string, today: string) {
  const out: Record<string, number> = {};
  for (const e of d.expenses) {
    if (ymOf(e.date) === ym && e.date <= today) out[e.category] = (out[e.category] ?? 0) + e.sgd;
  }
  const paid = billsFor(d.bills, ym).filter((b) => b.paid.includes(ym)).reduce((s, b) => s + b.amount, 0);
  if (paid) out.Bills = (out.Bills ?? 0) + paid;
  return Object.entries(out)
    .map(([category, total]) => ({ category, total: round2(total) }))
    .sort((a, b) => b.total - a.total);
}

/** Unpaid bills due from today through the next `days` days. */
export function upcomingBills(bills: Bill[], today: string, days = 30) {
  const end = addDays(today, days);
  const out: { bill: Bill; due: string; ym: string }[] = [];
  for (const ym of [ymOf(today), addMonths(ymOf(today), 1), addMonths(ymOf(today), 2)]) {
    for (const bill of billsFor(bills, ym)) {
      const due = billDue(bill, ym);
      if (due >= today && due <= end && !bill.paid.includes(ym)) out.push({ bill, due, ym });
    }
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}

/**
 * Edit a bill. A new amount applies from `ym` on: earlier months keep the old amount, because the old bill ends
 * the month before and a copy with the new amount starts at `ym`.
 */
export function editBill(bills: Bill[], id: string, patch: Partial<Omit<Bill, "id" | "paid">>, ym: string, newId: string) {
  const old = bills.find((b) => b.id === id);
  if (!old) return bills;
  const amountChanged = patch.amount != null && patch.amount !== old.amount;
  if (!amountChanged || old.start >= ym) return bills.map((b) => (b.id === id ? { ...b, ...patch } : b));
  const closed: Bill = { ...old, end: addMonths(ym, -1), paid: old.paid.filter((p) => p < ym) };
  const next: Bill = { ...old, ...patch, id: newId, start: ym, paid: old.paid.filter((p) => p >= ym) };
  return bills.flatMap((b) => (b.id === id ? [closed, next] : [b]));
}

/** Adds a category at the end of the list; blank names and names already there (any letter case) are refused. */
export function addCategory(categories: string[], raw: string) {
  const name = raw.trim();
  if (!name || categories.some((c) => c.toLowerCase() === name.toLowerCase())) return categories;
  return [...categories, name];
}

/** Renames a category everywhere: the list, past expenses, its limit and its type. */
export function renameCategory<T extends Pick<Data, "categories" | "expenses" | "limits" | "types">>(d: T, from: string, to: string): T {
  const name = to.trim();
  if (!name || name === from || d.categories.includes(name)) return d;
  const move = <V,>(rec: Record<string, V>) => {
    const { [from]: v, ...rest } = rec;
    return v === undefined ? rec : { ...rest, [name]: v };
  };
  return {
    ...d,
    categories: d.categories.map((c) => (c === from ? name : c)),
    expenses: d.expenses.map((e) => (e.category === from ? { ...e, category: name } : e)),
    limits: move(d.limits),
    types: move(d.types),
  };
}

/** The expenses logged most often in the last 90 days: same category, note and amount. */
export function quickAdds(expenses: Expense[], today: string, max = 4) {
  const from = addDays(today, -90);
  const groups = new Map<string, { count: number; last: Expense }>();
  for (const e of expenses) {
    if (e.date < from || e.date > today) continue;
    const key = `${e.category}|${e.note.trim().toLowerCase()}|${e.myr ?? ""}|${e.sgd}`;
    const g = groups.get(key);
    if (g) {
      g.count += 1;
      if (e.date > g.last.date) g.last = e;
    } else groups.set(key, { count: 1, last: e });
  }
  return [...groups.values()]
    .filter((g) => g.count >= 2)
    .sort((a, b) => b.count - a.count || b.last.date.localeCompare(a.last.date))
    .slice(0, max)
    .map((g) => g.last);
}

/** Wallet totals for a month: SGD paid in dollars, and ringgit paid with its dollar value. */
export function wallets(expenses: Expense[], ym: string, today: string) {
  let sgd = 0, rm = 0, rmSgd = 0;
  for (const e of expenses) {
    if (ymOf(e.date) !== ym || e.date > today) continue;
    if (e.myr != null) {
      rm += e.myr;
      rmSgd += e.sgd;
    } else sgd += e.sgd;
  }
  return { sgd: round2(sgd), rm: round2(rm), rmSgd: round2(rmSgd) };
}

/** Keypad maths: "12.5+3×2" → 18.5. × and ÷ bind tighter than + and −. Returns null while unfinished. */
export function calc(expr: string): number | null {
  const tokens = expr.replace(/\s/g, "").match(/\d*\.?\d+|[+\-−×÷*/]/g);
  if (!tokens || tokens.join("") !== expr.replace(/\s/g, "")) return null;
  const terms: number[] = [];
  let op = "+";
  for (let i = 0; i < tokens.length; i += 2) {
    const n = Number(tokens[i]);
    if (Number.isNaN(n)) return null;
    if (op === "+") terms.push(n);
    else if (op === "-" || op === "−") terms.push(-n);
    else if (op === "×" || op === "*") terms.push(terms.pop()! * n);
    else {
      if (n === 0) return null;
      terms.push(terms.pop()! / n);
    }
    const next = tokens[i + 1];
    if (next === undefined) break;
    if (i + 2 >= tokens.length) return null;
    op = next;
  }
  const total = round2(terms.reduce((s, t) => s + t, 0));
  return Number.isFinite(total) ? total : null;
}

const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const dmy = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;

export const CSV_HEADER = "date,account,category,amount,currency,converted amount,currency,description";

/** One row per expense: dd/MM/yyyy, negative = expense, amount in the currency paid and its SGD value. */
export function toCSV(expenses: Expense[]) {
  const rows = [...expenses]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) =>
      [
        dmy(e.date),
        e.myr != null ? "MYR" : "SGD",
        csvCell(e.category),
        (-(e.myr ?? e.sgd)).toFixed(2),
        e.myr != null ? "MYR" : "SGD",
        (-e.sgd).toFixed(2),
        "SGD",
        csvCell(e.note),
      ].join(","),
    );
  return [CSV_HEADER, ...rows].join("\n");
}

function splitCSVLine(line: string) {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

/** Reads the export format back. Rows that are not expenses (positive amounts, bad dates) are skipped. */
export function parseCSV(text: string): Omit<Expense, "id">[] {
  const out: Omit<Expense, "id">[] = [];
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const c = splitCSVLine(raw);
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((c[0] ?? "").trim());
    if (!m) continue;
    const amount = Number(c[3]);
    const converted = Number(c[5]);
    if (!(amount < 0)) continue;
    const currency = (c[4] ?? "").trim().toUpperCase();
    const isMyr = currency === "MYR" || currency === "RM";
    const sgd = round2(Math.abs(Number.isFinite(converted) && converted !== 0 ? converted : amount));
    out.push({
      date: `${m[3]}-${two(Number(m[2]))}-${two(Number(m[1]))}`,
      sgd,
      category: (c[2] ?? "").trim() || "Others",
      note: (c[7] ?? "").trim(),
      ...(isMyr ? { myr: round2(Math.abs(amount)) } : {}),
    });
  }
  return out;
}

export function summaryText(d: Data, ym: string, today: string) {
  const s = monthStats(d, ym, today);
  const cats = byCategory(d, ym, today).slice(0, 5);
  return [
    `${monthName(ym)}`,
    `Budget ${money(s.budget)}`,
    `Spent ${money(s.spent)}`,
    `Unpaid bills ${money(s.unpaid)}`,
    `Left ${money(s.left)}`,
    "",
    ...cats.map((c) => `${c.category} ${money(c.total)}`),
  ].join("\n");
}

/** Must / Need / Want shares of a month's spending, in percent. */
export function typeSplit(d: Pick<Data, "expenses" | "bills" | "types">, ym: string, today: string) {
  const sums: Record<CatType, number> = { Must: 0, Need: 0, Want: 0 };
  for (const c of byCategory(d, ym, today)) sums[typeOf(d, c.category)] += c.total;
  const total = sums.Must + sums.Need + sums.Want;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  return { Must: pct(sums.Must), Need: pct(sums.Need), Want: pct(sums.Want), total: round2(total) };
}
