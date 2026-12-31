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

/** Dishes and eateries, matched with spaces and punctuation removed: "Char siew fan", "Charsiewfan", "McDonald's". */
const DISHES =
  /mcd|mcdonald|macdonald|kfc|burgerking|jollibee|mosburger|subway|texaschicken|4fingers|charsiew|charsiu|chasiew|hakkamee|wantonmee|wantanmee|wonton|wantan|banmian|panmee|bakchor|bcm|chickenrice|duckrice|caifan|caipng|mixedrice|economicrice|nasilemak|nasigoreng|nasikandar|nasipadang|nasikerabu|meegoreng|meerebus|meesiam|meepok|meehoon|hokkienmee|prawnmee|lormee|currymee|laksa|kwayteow|kueyteow|kwaychap|horfun|beehoon|mihun|yongtaufoo|ytf|fishsoup|bakkutteh|porridge|congee|satay|dimsum|popiah|carrotcake|chaitowkway|ramen|sushi|pasta|pizza|burger|briyani|biryani|malatang|malaxiangguo|malahotpot|zichar|tzechar|steamboat|hotpot|bbq|hawker|foodcourt|grabfood|foodpanda|deliveroo/;
const DISH_WORDS = /mee\b|\b(mian|rice|noodles?|nasi|soup|mala|curry)\b/i;

const KEYWORDS: [RegExp, string][] = [
  [/breakfast/i, "Breakfast"],
  [/lunch/i, "Lunch"],
  [/supper/i, "Supper"],
  [/dinner/i, "Dinner"],
  [DISH_WORDS, MEAL],
  [/grab|gojek|tada|taxi|cab|ryde|mrt|bus|ez-?link|simplygo|train|lrt|petrol|parking|toll|erp/i, "Transport"],
  [/kopi|teh|toast|kaya|roti/i, "Breakfast"],
  [/rent|landlord/i, "Rent"],
  [/parents|mum|mom|dad|allowance/i, "Parents"],
  [/ntuc|fairprice|giant|sheng siong|cold storage|grocer|market|aeon|jaya/i, "Grocery"],
  [/singtel|starhub|m1|simba|netflix|spotify|disney|icloud|youtube|subscription|wifi|broadband/i, "Subscriptions"],
  [/movie|cinema|game|concert/i, "Entertainment"],
  [/gym|fitness|yoga|hair|barber/i, "Personal"],
  [/clinic|doctor|pharma|guardian|watsons|dental/i, "Health"],
  [/shopee|lazada|amazon|taobao/i, "Shopping"],
  [/uniqlo|shirt|shoes|zara/i, "Clothes"],
  [/bubble tea|bbt|snack|koi|liho|chips|drink|coffee|starbucks/i, "Snacks & Drinks"],
  [/gift|angbao|ang pao|present/i, "Gifts"],
  [/flight|hotel|airbnb|scoot|airasia/i, "Travel"],
  [/treat|belanja|请/i, "Belanja"],
  [/shampoo|soap|toothpaste|tissue/i, "Toiletry"],
  [/laptop|charger|cable|earbuds/i, "Electronics"],
];

/**
 * The category a note points to (Grab → Transport, kopi → Breakfast, rent → Rent), if the list still has it.
 * A meal word wins; a dish or eatery (Mcd, wanton mee) points to the meal at `hour`.
 */
export function suggestCategory(note: string, categories: string[], hour = new Date().getHours()): string | undefined {
  if (!note.trim()) return undefined;
  const named = KEYWORDS.slice(0, 4).find(([re]) => re.test(note));
  const dish = !named && DISHES.test(note.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const hit = named ?? (dish ? ([DISHES, MEAL] as const) : KEYWORDS.find(([re]) => re.test(note)));
  const target = hit?.[1] === MEAL ? mealAt(hour) : hit?.[1];
  if (target && categories.includes(target)) return target;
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
