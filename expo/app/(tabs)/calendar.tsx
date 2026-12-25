import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { ExpenseRow, MonthSwitcher, Num, useTabInsets } from "@/components/app";
import { TabActionFab } from "@/components/tab-action";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { daysInMonth, money, parseDay, shortDay, ymOf } from "@/lib/model";
import { todayKey, useData, useMonth } from "@/lib/store";
import { tabAction } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

export default function Calendar() {
  const d = useData();
  const ym = useMonth();
  const today = todayKey();
  const c = useThemeColors();
  const pad = useTabInsets();
  const [picked, setPicked] = useState(today);
  useEffect(() => {
    setPicked((p) => (ymOf(p) === ym ? p : ym === ymOf(today) ? today : `${ym}-01`));
  }, [ym, today]);

  const { totals, max, total } = useMemo(() => {
    const totals: Record<string, number> = {};
    let total = 0;
    for (const e of d.expenses) {
      if (ymOf(e.date) !== ym) continue;
      totals[e.date] = (totals[e.date] ?? 0) + e.sgd;
      total += e.sgd;
    }
    return { totals, total, max: Math.max(0, ...Object.values(totals)) };
  }, [d.expenses, ym]);

  const cells = useMemo(() => {
    const lead = (parseDay(`${ym}-01`).getDay() + 6) % 7;
    const days = Array.from({ length: daysInMonth(ym) }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
    return [...Array.from({ length: lead }, () => null), ...days];
  }, [ym]);

  const list = useMemo(() => d.expenses.filter((e) => e.date === picked).sort((a, b) => b.sgd - a.sgd), [d.expenses, picked]);

  const header = (
    <View>
      <View className="flex-row items-center justify-between" style={{ marginLeft: -8 }}>
        <MonthSwitcher />
        <View className="items-end">
          <Text className="text-[13px] text-muted-foreground">Month total</Text>
          <Num className="text-[17px] font-semibold">{money(total)}</Num>
        </View>
      </View>
      <View className="mt-item flex-row">
        {WEEK.map((w, i) => (
          <Text key={i} className="flex-1 text-center text-[13px] text-muted-foreground">
            {w}
          </Text>
        ))}
      </View>
      <View className="mt-inline flex-row flex-wrap">
        {cells.map((key, i) => {
          if (!key) return <View key={`e${i}`} style={{ width: `${100 / 7}%` }} />;
          const sum = totals[key] ?? 0;
          const heat = sum && max ? 0.14 + 0.76 * (sum / max) : 0;
          const strong = heat > 0.55;
          const selected = key === picked;
          return (
            <Pressable
              key={key}
              onPress={() => setPicked(key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${shortDay(key)}, ${sum ? money(sum) : "nothing spent"}`}
              style={{ width: `${100 / 7}%`, padding: 2 }}
            >
              <View
                className="min-h-[52px] items-center justify-center rounded-control"
                style={{ backgroundColor: c.card, borderWidth: 2, borderColor: selected ? c.foreground : "transparent", overflow: "hidden" }}
              >
                <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.primary, opacity: heat }} />
                <Num className="text-[15px] font-semibold" style={{ color: strong ? c.primaryForeground : c.foreground }}>
                  {Number(key.slice(8))}
                </Num>
                <Num style={{ fontSize: 11, lineHeight: 14, color: strong ? c.primaryForeground : c.mutedForeground }}>
                  {sum ? (sum >= 100 ? Math.round(sum) : sum.toFixed(sum < 10 ? 1 : 0)) : key === today ? "today" : " "}
                </Num>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View className="mb-stack mt-group flex-row items-baseline justify-between">
        <Text className="text-[17px] font-semibold">{shortDay(picked)}</Text>
        <Num className="text-[15px] text-muted-foreground">{money(totals[picked] ?? 0)}</Num>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[readable, { paddingHorizontal: 16 }, pad]}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text className="rounded-card bg-card p-inset text-[15px] text-muted-foreground">Nothing on this day</Text>}
        renderItem={({ item, index }) => (
          <View className="bg-card" style={{ borderTopLeftRadius: index === 0 ? 22 : 0, borderTopRightRadius: index === 0 ? 22 : 0, borderBottomLeftRadius: index === list.length - 1 ? 22 : 0, borderBottomRightRadius: index === list.length - 1 ? 22 : 0, overflow: "hidden" }}>
            <ExpenseRow expense={item} last={index === list.length - 1} showDate={false} />
          </View>
        )}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}
