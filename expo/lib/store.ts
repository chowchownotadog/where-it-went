import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import {
  addCategory, addMonths, type Bill, type CatType, type Data, dayKey, editBill, type Expense, type Goal, migrateCategories, monthStats,
  renameCategory, round2, ymOf,
} from "./model";
import { emptyData, sampleData } from "./sample";

const KEY = "pocketpace.data.v1";
export const todayKey = () => dayKey(new Date());

let data: Data = sampleData(todayKey());
let loaded = false;
let month = ymOf(todayKey());
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function set(next: Data) {
  data = next;
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
}

/** Saved or restored data: missing fields filled in, categories brought onto the current list. */
const fromSaved = (saved: Data): Data => migrateCategories({ ...emptyData(todayKey()), ...saved, cats: saved.cats });

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) data = fromSaved(JSON.parse(raw) as Data);
  })
  .catch(() => {})
  .finally(() => {
    loaded = true;
    emit();
  });

export const useData = () => useSyncExternalStore(subscribe, () => data, () => data);
export const useLoaded = () => useSyncExternalStore(subscribe, () => loaded, () => loaded);
/** The month the Home, Calendar and Insights tabs are looking at. */
export const useMonth = () => useSyncExternalStore(subscribe, () => month, () => month);
export const getData = () => data;

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const actions = {
  setMonth(ym: string) {
    month = ym;
    emit();
  },
  shiftMonth(n: number) {
    month = addMonths(month, n);
    emit();
  },
  /** Adds an expense; returns 80 or 100 when it takes this month's budget past that mark. */
  addExpense(e: Omit<Expense, "id">): { id: string; crossed?: 80 | 100 } {
    const id = uid();
    const today = todayKey();
    const ym = ymOf(e.date);
    const before = monthStats(data, ym, today).used;
    set({ ...data, expenses: [...data.expenses, { ...e, sgd: round2(e.sgd), id }] });
    const after = monthStats(data, ym, today).used;
    const crossed = ym !== ymOf(today) || !data.remind.budget ? undefined
      : before < 1 && after >= 1 ? 100 : before < 0.8 && after >= 0.8 ? 80 : undefined;
    return { id, crossed };
  },
  addExpenses(list: Omit<Expense, "id">[]) {
    set({ ...data, expenses: [...data.expenses, ...list.map((e) => ({ ...e, id: uid() }))] });
  },
  updateExpense(id: string, patch: Omit<Expense, "id">) {
    set({ ...data, expenses: data.expenses.map((e) => (e.id === id ? { ...patch, sgd: round2(patch.sgd), id } : e)) });
  },
  removeExpense(id: string) {
    set({ ...data, expenses: data.expenses.filter((e) => e.id !== id) });
  },
  restoreExpense(e: Expense) {
    set({ ...data, expenses: [...data.expenses, e] });
  },
  addBill(b: Omit<Bill, "id">) {
    const id = uid();
    set({ ...data, bills: [...data.bills, { ...b, id }] });
    return id;
  },
  editBill(id: string, patch: Partial<Omit<Bill, "id" | "paid">>) {
    set({ ...data, bills: editBill(data.bills, id, patch, ymOf(todayKey()), uid()) });
  },
  /** Stops a bill from this month on; earlier months keep it. */
  stopBill(id: string) {
    const ym = ymOf(todayKey());
    set({
      ...data,
      bills: data.bills.flatMap((b) =>
        b.id !== id ? [b] : b.start >= ym ? [] : [{ ...b, end: addMonths(ym, -1), paid: b.paid.filter((p) => p < ym) }],
      ),
    });
  },
  removeBill(id: string) {
    set({ ...data, bills: data.bills.filter((b) => b.id !== id) });
  },
  togglePaid(id: string, ym: string) {
    set({
      ...data,
      bills: data.bills.map((b) =>
        b.id !== id ? b : { ...b, paid: b.paid.includes(ym) ? b.paid.filter((p) => p !== ym) : [...b.paid, ym] },
      ),
    });
  },
  setBudget(ym: string, amount: number) {
    set({ ...data, budgets: { ...data.budgets, [ym]: amount } });
  },
  setGross(gross: number) {
    set({ ...data, gross });
  },
  setPayday(payday: number) {
    set({ ...data, payday });
  },
  setRate(rate: number) {
    set({ ...data, fx: { rate, date: todayKey() } });
  },
  setRemind(patch: Partial<Data["remind"]>) {
    set({ ...data, remind: { ...data.remind, ...patch } });
  },
  setLimit(category: string, limit: number) {
    const { [category]: _, ...rest } = data.limits;
    set({ ...data, limits: limit > 0 ? { ...rest, [category]: limit } : rest });
  },
  setType(category: string, type: CatType) {
    set({ ...data, types: { ...data.types, [category]: type } });
  },
  addCategory(name: string) {
    const categories = addCategory(data.categories, name);
    if (categories !== data.categories) set({ ...data, categories });
    return categories !== data.categories;
  },
  removeCategory(name: string) {
    set({ ...data, categories: data.categories.filter((c) => c !== name) });
  },
  renameCategory(from: string, to: string) {
    const next = renameCategory(data, from, to);
    if (next !== data) set(next);
    return next !== data;
  },
  saveGoal(goal: Omit<Goal, "id"> & { id?: string }) {
    const id = goal.id ?? uid();
    const next = { ...goal, id };
    set({ ...data, goals: goal.id ? data.goals.map((g) => (g.id === id ? next : g)) : [...data.goals, next] });
  },
  removeGoal(id: string) {
    set({ ...data, goals: data.goals.filter((g) => g.id !== id) });
  },
  restoreGoal(goal: Goal) {
    set({ ...data, goals: [...data.goals, goal] });
  },
  clear() {
    set(emptyData(todayKey(), data));
  },
  replaceAll(next: Data) {
    set({ ...fromSaved(next), sample: false });
  },
};
