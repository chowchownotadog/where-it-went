import { expect, test } from "bun:test";

import { addCategory, type Bill, type Expense, calc, CATEGORIES, editBill, migrateCategories, monthStats, parseCSV, renameCategory, suggestCategory, toCSV } from "./model";

const ex = (date: string, sgd: number, category = "Lunch", extra: Partial<Expense> = {}): Expense => ({
  id: date + sgd, date, sgd, category, note: "", ...extra,
});
const bill = (amount: number, paid: string[], extra: Partial<Bill> = {}): Bill => ({
  id: "b" + amount, name: "Rent", amount, dueDay: 1, month: 0, start: "2026-01", paid, ...extra,
});

test("spent = expenses up to today + paid bills; committed adds unpaid bills and future-dated; left = budget − committed", () => {
  const s = monthStats(
    {
      expenses: [ex("2026-12-10", 100), ex("2026-12-25", 20), ex("2026-12-28", 50), ex("2026-11-30", 999)],
      bills: [bill(800, ["2026-12"]), bill(60, [])],
      budgets: { "2026-12": 2000 },
      payday: 27,
    },
    "2026-12",
    "2026-12-25",
  );
  expect(s.spent).toBe(920);
  expect(s.unpaid).toBe(60);
  expect(s.later).toBe(50);
  expect(s.committed).toBe(1030);
  expect(s.left).toBe(970);
});

test("pace = budget × day ÷ days in month", () => {
  const s = monthStats({ expenses: [], bills: [], budgets: { "2026-12": 3100 }, payday: 27 }, "2026-12", "2026-12-25");
  expect(s.pace).toBe(2500);
  expect(s.perDayMonth).toBe(round(3100 / 7));
  expect(s.perDayPayday).toBe(1550);
});
const round = (n: number) => Math.round(n * 100) / 100;

test("budget is stored per month; a month without one takes the latest earlier budget", () => {
  const d = { expenses: [], bills: [], budgets: { "2026-10": 1800, "2026-12": 2000 }, payday: 27 };
  expect(monthStats(d, "2026-11", "2026-12-25").budget).toBe(1800);
  expect(monthStats(d, "2026-12", "2026-12-25").budget).toBe(2000);
});

test("editing a bill amount keeps the old amount for past months and uses the new one from this month", () => {
  const bills = editBill([bill(800, ["2026-11", "2026-12"])], "b800", { amount: 850 }, "2026-12", "new");
  const d = { expenses: [], bills, budgets: {}, payday: 27 };
  expect(monthStats(d, "2026-11", "2026-12-25").spent).toBe(800);
  expect(monthStats(d, "2026-12", "2026-12-25").spent).toBe(850);
  expect(monthStats(d, "2027-01", "2026-12-25").unpaid).toBe(850);
});

test("yearly bills count only in their month", () => {
  const d = { expenses: [], bills: [bill(120, [], { month: 3 })], budgets: {}, payday: 27 };
  expect(monthStats(d, "2026-12", "2026-12-25").unpaid).toBe(0);
  expect(monthStats(d, "2027-03", "2026-12-25").unpaid).toBe(120);
});

test("renaming a category renames past expenses", () => {
  const d = renameCategory(
    { categories: ["Lunch", "Taxi"], expenses: [ex("2026-01-01", 5, "Taxi")], limits: { Taxi: 100 }, types: {} },
    "Taxi",
    "Grab",
  );
  expect(d.expenses[0].category).toBe("Grab");
  expect(d.categories).toEqual(["Lunch", "Grab"]);
  expect(d.limits).toEqual({ Grab: 100 });
});

test("keypad maths", () => {
  expect(calc("12.5+3×2")).toBe(18.5);
  expect(calc("10−4÷2")).toBe(8);
  expect(calc("7+")).toBeNull();
  expect(calc("5÷0")).toBeNull();
});

test("note keywords suggest a category", () => {
  expect(suggestCategory("Grab to office", CATEGORIES)).toBe("Transport");
  expect(suggestCategory("kopi c", CATEGORIES)).toBe("Breakfast");
  expect(suggestCategory("rent", CATEGORIES)).toBe("Rent");
});

test("dishes and eateries suggest the meal at the time of entry; a meal word wins", () => {
  expect(suggestCategory("Mcd", CATEGORIES, 13)).toBe("Lunch");
  expect(suggestCategory("McDonald's", CATEGORIES, 19)).toBe("Dinner");
  expect(suggestCategory("Charsiewfan", CATEGORIES, 12)).toBe("Lunch");
  expect(suggestCategory("char siew fan", CATEGORIES, 12)).toBe("Lunch");
  expect(suggestCategory("Hakkamee", CATEGORIES, 8)).toBe("Breakfast");
  expect(suggestCategory("Wanton mee", CATEGORIES, 23)).toBe("Supper");
  expect(suggestCategory("mcd breakfast", CATEGORIES, 20)).toBe("Breakfast");
  expect(suggestCategory("Grab to office", CATEGORIES, 13)).toBe("Transport");
  expect(suggestCategory("meeting room", CATEGORIES, 13)).toBeUndefined();
});

test("common Singapore and Malaysia words suggest a category", () => {
  const at = (note: string, hour = 13) => suggestCategory(note, CATEGORIES, hour);
  expect(at("nasi lemak", 8)).toBe("Breakfast");
  expect(at("mamak", 23)).toBe("Supper");
  expect(at("roti canai", 20)).toBe("Dinner");
  expect(at("bak kut teh")).toBe("Lunch");
  expect(at("tapau cai png")).toBe("Lunch");
  expect(at("curry puff")).toBe("Snacks & Drinks");
  expect(at("Tealive")).toBe("Snacks & Drinks");
  expect(at("teh tarik")).toBe("Breakfast");
  expect(at("Touch n Go reload")).toBe("Transport");
  expect(at("Petronas")).toBe("Transport");
  expect(at("Lotus's")).toBe("Grocery");
  expect(at("99 Speedmart")).toBe("Grocery");
  expect(at("Maxis")).toBe("Subscriptions");
  expect(at("sewa")).toBe("Rent");
  expect(at("parents")).toBe("Parents");
  expect(at("klinik")).toBe("Health");
  expect(at("Watsons shampoo")).toBe("Toiletry");
  expect(at("Mr DIY")).toBe("Shopping");
  expect(at("baju raya")).toBe("Clothes");
  expect(at("angpow")).toBe("Gifts");
  expect(at("GSC")).toBe("Entertainment");
  expect(at("haircut")).toBe("Personal");
  expect(at("power bank")).toBe("Electronics");
  expect(at("AirAsia")).toBe("Travel");
  for (const plain of ["business card", "new phone", "chair", "camera men", "cabbage"]) expect(at(plain)).toBeUndefined();
});

test("the owner's category list, each name once", () => {
  expect(CATEGORIES).toEqual([
    "Breakfast", "Lunch", "Dinner", "Supper", "Snacks & Drinks", "Grocery", "Rent", "Parents", "Subscriptions",
    "Transport", "Health", "Personal", "Shopping", "Electronics", "Entertainment", "Belanja", "Gifts", "Travel",
    "Toiletry", "Others", "Clothes",
  ]);
});

test("data saved with the first list moves onto the new one without losing expenses", () => {
  const d = migrateCategories({
    categories: ["Lunch", "Taxi", "Food", "Pets"],
    expenses: [ex("2026-01-01", 5, "Taxi"), ex("2026-01-02", 8, "Food"), ex("2026-01-03", 3, "请吃")],
    limits: { Taxi: 60, Transport: 40 },
    types: { Gym: "Want" },
  });
  expect(d.expenses.map((e) => e.category)).toEqual(["Transport", "Food", "Belanja"]);
  expect(d.categories).toEqual([...CATEGORIES, "Pets", "Food"]);
  expect(d.limits).toEqual({ Transport: 100 });
  expect(d.types).toEqual({ Personal: "Want" });
  expect(migrateCategories(d)).toBe(d);
});

test("CSV keeps RM paid and its SGD value, dd/MM/yyyy, negative = expense", () => {
  const csv = toCSV([ex("2026-12-05", 9.09, "Dinner", { myr: 30, note: "nasi, lemak" })]);
  expect(csv.split("\n")[1]).toBe('05/12/2026,MYR,Dinner,-30.00,MYR,-9.09,SGD,"nasi, lemak"');
  const back = parseCSV(csv + "\n01/12/2026,SGD,Salary,3000.00,SGD,3000.00,SGD,pay");
  expect(back).toEqual([{ date: "2026-12-05", sgd: 9.09, category: "Dinner", note: "nasi, lemak", myr: 30 }]);
});

test("a new category joins the end of the list; blanks and repeats are refused", () => {
  expect(addCategory(["Lunch"], " Pets ")).toEqual(["Lunch", "Pets"]);
  expect(addCategory(["Lunch"], "lunch")).toEqual(["Lunch"]);
  expect(addCategory(["Lunch"], "  ")).toEqual(["Lunch"]);
});
