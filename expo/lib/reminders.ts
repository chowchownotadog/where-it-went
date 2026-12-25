import { useMemo } from "react";

import { addDays, money, parseDay, upcomingBills } from "./model";
import { defineNotifications } from "./os/notifications";
import { todayKey, useData } from "./store";

const reminders = defineNotifications({
  bill: { label: "Bill reminders" },
  nightly: { label: "Nothing logged today" },
});

/** Keeps the phone's pending reminders equal to what the bills and settings say. */
export function useReminders() {
  const d = useData();
  const today = todayKey();
  const planned = useMemo(() => {
    const list: Parameters<typeof reminders.useSchedule>[0] = [];
    if (d.remind.bills) {
      for (const { bill, due, ym } of upcomingBills(d.bills, today, 30)) {
        const at = parseDay(addDays(due, -1));
        at.setHours(9, 0, 0, 0);
        if (at.getTime() > Date.now())
          list.push({ id: `bill-${bill.id}-${ym}`, kind: "bill", title: `${bill.name} due tomorrow`, body: money(bill.amount), at });
      }
    }
    if (d.remind.nightly) {
      const logged = d.expenses.some((e) => e.date === today);
      list.push({
        id: "nightly",
        kind: "nightly",
        title: "Nothing logged today",
        body: "Add today's spending?",
        at: { daily: { hour: 21, minute: 0 }, ...(logged ? { from: parseDay(addDays(today, 1)) } : {}) },
      });
    }
    return list;
  }, [d.remind.bills, d.remind.nightly, d.bills, d.expenses, today]);
  reminders.useSchedule(planned);
}
