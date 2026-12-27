import { addDays, addMonths, type Bill, CATEGORIES, type Data, type Expense, ymOf } from "./model";

/** Example data so every screen has a past on first launch; cleared in one tap from Home. */
export function sampleData(today: string): Data {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const expenses: Expense[] = [];
  let n = 0;
  const add = (date: string, sgd: number, category: string, note: string, myr?: number) =>
    expenses.push({ id: `s${n++}`, date, sgd, category, note, ...(myr != null ? { myr } : {}) });
  for (let back = 70; back >= 0; back--) {
    const date = addDays(today, -back);
    const dow = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getDay();
    const weekday = dow > 0 && dow < 6;
    if (back % 23 === 9) continue; // an off day
    if (back === 33 || back === 32) {
      // A weekend in JB, paid in ringgit.
      add(date, back === 33 ? 11.59 : 36.59, back === 33 ? "Dinner" : "Grocery", back === 33 ? "Nasi lemak JB" : "AEON Tebrau", back === 33 ? 38 : 120);
      continue;
    }
    if (weekday && rnd() < 0.85) add(date, 1.8, "Breakfast", "Kopi C");
    if (weekday) add(date, 2.14, "Transport", "MRT");
    if (rnd() < 0.8) add(date, [5.5, 6.5, 7.2, 8][Math.floor(rnd() * 4)], "Lunch", weekday ? "Cai fan" : "Chicken rice");
    if (rnd() < 0.45) add(date, [9.8, 12.5, 16][Math.floor(rnd() * 3)], "Dinner", "");
    if (dow === 6) add(date, 38 + Math.floor(rnd() * 24), "Grocery", "FairPrice");
    if (rnd() < 0.12) add(date, 14.6, "Transport", "Grab home");
    if (rnd() < 0.06) add(date, 24 + Math.floor(rnd() * 40), "Shopping", "Shopee");
    if (rnd() < 0.05) add(date, 5.9, "Snacks & Drinks", "Bubble tea");
  }
  add(addDays(today, 2), 68, "Entertainment", "Concert ticket");

  const ym = ymOf(today);
  const day = Number(today.slice(8, 10));
  const start = addMonths(ym, -3);
  const past = [addMonths(ym, -3), addMonths(ym, -2), addMonths(ym, -1)];
  const bill = (id: string, name: string, amount: number, dueDay: number, month = 0): Bill => ({
    id, name, amount, dueDay, month, start,
    paid: month === 0 ? [...past, ...(dueDay < day ? [ym] : [])] : [],
  });
  return {
    v: 1,
    expenses,
    bills: [
      bill("sb1", "Rent", 900, 1),
      bill("sb2", "Singtel", 28, 12),
      bill("sb3", "Spotify", 10.98, 20),
      bill("sb4", "Gym", 79, 28),
      bill("sb5", "Insurance", 480, 15, ((Number(ym.slice(5, 7)) + 1) % 12) + 1),
    ],
    goals: [
      { id: "sg1", name: "Japan trip", target: 3000, saved: 1250 },
      { id: "sg2", name: "Emergency fund", target: 10000, saved: 6400 },
    ],
    budgets: { [start]: 2400 },
    limits: { Lunch: 180, Transport: 120, Shopping: 100 },
    types: {},
    categories: CATEGORIES,
    fx: { rate: 3.28, date: addDays(today, -3) },
    gross: 4200,
    payday: 27,
    remind: { bills: false, nightly: false, budget: true },
    cats: 2,
    sample: true,
  };
}

export function emptyData(today: string, keep?: Data): Data {
  return {
    v: 1,
    expenses: [],
    bills: [],
    goals: [],
    budgets: {},
    limits: {},
    types: keep?.types ?? {},
    categories: keep?.categories ?? CATEGORIES,
    fx: keep?.fx ?? { rate: 3.28, date: today },
    gross: 0,
    payday: keep?.payday ?? 27,
    remind: keep?.remind ?? { bills: false, nightly: false, budget: true },
    cats: 2,
    sample: false,
  };
}
