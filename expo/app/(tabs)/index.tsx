import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Bar, CatIcon, Donut, ExpenseRow, Group, IconBtn, MonthSwitcher, Num, SectionTitle, useTabInsets } from "@/components/app";
import { BillRow } from "@/components/bills";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { AMBER, catColor, GREEN } from "@/lib/cats";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { billsFor, byCategory, money, monthStats, quickAdds, shortDay, shortMonth, upcomingBills, wallets, ymOf } from "@/lib/model";
import { actions, todayKey, useData, useMonth } from "@/lib/store";
import { tabAction } from "@/lib/tabs";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <View className="flex-1 items-center py-item">
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
      <Num className="text-[15px] font-semibold" style={tone ? { color: tone } : undefined}>
        {value}
      </Num>
    </View>
  );
}

export default function Home() {
  const d = useData();
  const ym = useMonth();
  const today = todayKey();
  const c = useThemeColors();
  const scheme = useAppColorScheme();
  const pad = useTabInsets();
  const toast = useToast();

  const s = useMemo(() => monthStats(d, ym, today), [d, ym, today]);
  const cats = useMemo(() => byCategory(d, ym, today), [d, ym, today]);
  const recent = useMemo(
    () => d.expenses.filter((e) => ymOf(e.date) === ym).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 6),
    [d.expenses, ym],
  );
  const quick = useMemo(() => quickAdds(d.expenses, today), [d.expenses, today]);
  const upcoming = useMemo(() => upcomingBills(d.bills, today, 30), [d.bills, today]);
  const bills = useMemo(() => billsFor(d.bills, ym).sort((a, b) => a.dueDay - b.dueDay), [d.bills, ym]);
  const w = useMemo(() => wallets(d.expenses, ym, today), [d.expenses, ym, today]);
  const current = ym === ymOf(today);
  const catTotal = cats.reduce((sum, x) => sum + x.total, 0);
  const top = cats.slice(0, 6);
  const diff = d.gross - s.committed;

  const quickAdd = (e: (typeof quick)[number]) => {
    const { id, crossed } = actions.addExpense({ date: today, sgd: e.sgd, category: e.category, note: e.note, ...(e.myr != null ? { myr: e.myr } : {}) });
    success();
    toast.show({
      message: crossed ? `Budget ${crossed}% used` : `Added ${money(e.sgd)} · ${e.note || e.category}`,
      action: { label: "Undo", onPress: () => actions.removeExpense(id) },
    });
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { paddingHorizontal: 16 }, pad]} showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between" style={{ marginHorizontal: -8 }}>
          <MonthSwitcher />
          <View className="flex-row">
            <IconBtn sf="magnifyingglass" label="Search" onPress={() => router.push("/search")} />
            <IconBtn sf="gearshape" label="Settings" onPress={() => router.push("/settings")} />
          </View>
        </View>

        <View className="mt-stack rounded-hero p-margin" style={{ backgroundColor: GREEN[scheme] }}>
          <Text className="text-[15px] font-medium text-white/80">Left</Text>
          <Num className="font-bold text-white" style={{ fontSize: 52, lineHeight: 62, letterSpacing: -1.5 }} numberOfLines={1} adjustsFontSizeToFit>
            {money(s.left)}
          </Num>
          <View className="mt-item">
            <Bar value={s.used} color="#ffffff" track="rgba(255,255,255,0.28)" height={10} tick={s.budget ? s.pace / s.budget : undefined} />
          </View>
          <Num className="mt-stack text-[13px] text-white/80">
            {Math.round(s.used * 100)}% of {money(s.budget, 0)}
          </Num>
          {current ? (
            <View className="mt-inset flex-row gap-item">
              <View className="flex-1">
                <Num className="text-[22px] font-semibold text-white">{money(s.perDayMonth)}</Num>
                <Text className="text-[13px] text-white/80">/day to month end</Text>
              </View>
              <View className="flex-1">
                <Num className="text-[22px] font-semibold text-white">{money(s.perDayPayday)}</Num>
                <Text className="text-[13px] text-white/80">/day to payday · {d.payday}th</Text>
              </View>
            </View>
          ) : null}
        </View>

        <Group className="mt-item flex-row">
          <Stat label="Spent" value={money(s.spent, 0)} />
          <Stat label="Unpaid" value={money(s.unpaid, 0)} />
          <Stat label="Later" value={money(s.later, 0)} />
          <Stat label="Pace" value={money(s.pace, 0)} tone={s.spent > s.pace ? AMBER[scheme] : undefined} />
        </Group>

        <Button className="mt-item min-h-[52px] rounded-full" onPress={() => router.push("/expense")}>
          + Add expense
        </Button>

        {quick.length ? (
          <>
            <SectionTitle>Quick add</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
              {quick.map((e) => (
                <Pressable
                  key={e.id}
                  onPress={() => quickAdd(e)}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${e.note || e.category} ${money(e.sgd)} today`}
                  className="min-h-[52px] flex-row items-center gap-stack rounded-full bg-card py-1 pl-1.5 pr-inset active:bg-secondary"
                >
                  <CatIcon category={e.category} size={40} />
                  <View>
                    <Text className="text-[15px] font-medium">{e.note || e.category}</Text>
                    <Num className="text-[13px] text-muted-foreground">{money(e.sgd)}</Num>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        <SectionTitle>{`Pay · ${d.payday}th`}</SectionTitle>
        <Group className="flex-row">
          <Stat label="Gross" value={money(d.gross, 0)} />
          <Stat label="Spent + bills" value={money(s.committed, 0)} />
          <Stat label="Difference" value={money(diff, 0)} tone={diff < 0 ? c.destructive : c.primary} />
        </Group>

        <SectionTitle>Categories</SectionTitle>
        <Group className="p-inset">
          {cats.length ? (
            <View className="flex-row items-center gap-inset">
              <Donut parts={[...top.map((x) => ({ color: catColor(x.category, scheme === "dark"), value: x.total })), ...(cats.length > 6 ? [{ color: c.mutedForeground, value: cats.slice(6).reduce((sum, x) => sum + x.total, 0) }] : [])]}>
                <Num className="text-[17px] font-semibold">{money(catTotal, 0)}</Num>
                <Text className="text-[13px] text-muted-foreground">{shortMonth(ym)}</Text>
              </Donut>
              <View className="flex-1">
                {top.map((x) => (
                  <Pressable
                    key={x.category}
                    onPress={() => router.push({ pathname: "/category", params: { name: x.category } })}
                    accessibilityRole="button"
                    accessibilityLabel={`${x.category}, ${Math.round((x.total / catTotal) * 100)} percent`}
                    className="min-h-[44px] flex-row items-center gap-stack active:opacity-60"
                    style={{ marginVertical: -5 }}
                  >
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: catColor(x.category, scheme === "dark") }} />
                    <Text className="flex-1 text-[15px]" numberOfLines={1}>
                      {x.category}
                    </Text>
                    <Num className="text-[15px] font-medium">{Math.round((x.total / catTotal) * 100)}%</Num>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <Text className="text-[15px] text-muted-foreground">Nothing spent yet</Text>
          )}
        </Group>

        <SectionTitle action="All" onAction={() => router.push("/search")}>
          Recent
        </SectionTitle>
        <Group>
          {recent.length ? (
            recent.map((e, i) => <ExpenseRow key={e.id} expense={e} last={i === recent.length - 1} />)
          ) : (
            <Text className="p-inset text-[15px] text-muted-foreground">No expenses this month</Text>
          )}
        </Group>

        {upcoming.length ? (
          <>
            <SectionTitle>Upcoming · 30 days</SectionTitle>
            <Group className="px-inset">
              {upcoming.map(({ bill, due }, i) => (
                <View key={bill.id + due} className={cn("min-h-[48px] flex-row items-center gap-item", i < upcoming.length - 1 && "border-b-hairline border-border")}>
                  <Num className="w-[56px] text-[15px] text-muted-foreground">{shortDay(due)}</Num>
                  <Text className="flex-1 text-[17px]" numberOfLines={1}>
                    {bill.name}
                  </Text>
                  <Num className="text-[17px] font-medium">{money(bill.amount)}</Num>
                </View>
              ))}
            </Group>
          </>
        ) : null}

        <SectionTitle action="Add" onAction={() => router.push("/bill")}>
          Bills
        </SectionTitle>
        <Group>
          {bills.length ? (
            bills.map((b, i) => <BillRow key={b.id} bill={b} ym={ym} last={i === bills.length - 1} />)
          ) : (
            <Text className="p-inset text-[15px] text-muted-foreground">No bills this month</Text>
          )}
        </Group>
        <Button variant="ghost" className="mt-stack" onPress={() => router.push("/bills")}>
          All bills
        </Button>

        <SectionTitle>Wallets</SectionTitle>
        <Group className="flex-row">
          <View className="flex-1 p-inset">
            <Text className="text-[13px] text-muted-foreground">SGD</Text>
            <Num className="text-[22px] font-semibold">{money(w.sgd)}</Num>
          </View>
          <View className="flex-1 p-inset">
            <Text className="text-[13px] text-muted-foreground">MYR</Text>
            <Num className="text-[22px] font-semibold">RM {w.rm.toFixed(2)}</Num>
            <Num className="text-[13px] text-muted-foreground">{money(w.rmSgd)}</Num>
          </View>
        </Group>

        {d.sample ? (
          <View className="mt-group flex-row items-center justify-between">
            <Text className="flex-1 text-[15px] text-muted-foreground">Example data</Text>
            <Button variant="tinted" onPress={() => actions.clear()}>
              Clear
            </Button>
          </View>
        ) : null}
      </ScrollView>
      <TabActionFab action={tabAction} />
    </View>
  );
}
