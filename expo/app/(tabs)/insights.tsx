import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Bar, CatIcon, Group, MonthSwitcher, Num, SectionTitle, useTabInsets } from "@/components/app";
import { TabActionFab } from "@/components/tab-action";
import { Text } from "@/components/ui/Text";
import { AMBER } from "@/lib/cats";
import { readable } from "@/lib/layout";
import { addMonths, byCategory, type CatType, money, monthStats, shortMonth, typeOf, typeSplit } from "@/lib/model";
import { todayKey, useData, useMonth } from "@/lib/store";
import { tabAction } from "@/lib/tabs";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const TYPES: CatType[] = ["Must", "Need", "Want"];

export default function Insights() {
  const d = useData();
  const ym = useMonth();
  const today = todayKey();
  const c = useThemeColors();
  const scheme = useAppColorScheme();
  const pad = useTabInsets();

  const s = useMemo(() => monthStats(d, ym, today), [d, ym, today]);
  const last = useMemo(() => monthStats(d, addMonths(ym, -1), today), [d, ym, today]);
  const split = useMemo(() => typeSplit(d, ym, today), [d, ym, today]);
  const months = useMemo(
    () => [-5, -4, -3, -2, -1, 0].map((n) => ({ ym: addMonths(ym, n), spent: monthStats(d, addMonths(ym, n), today).spent })),
    [d, ym, today],
  );
  const cats = useMemo(() => {
    const spent = byCategory(d, ym, today);
    const extra = Object.keys(d.limits).filter((k) => !spent.some((x) => x.category === k)).map((category) => ({ category, total: 0 }));
    return [...spent, ...extra];
  }, [d, ym, today]);
  const maxCat = Math.max(1, ...cats.map((x) => x.total));
  const maxMonth = Math.max(1, ...months.map((m) => m.spent));
  const change = last.spent ? Math.round(((s.spent - last.spent) / last.spent) * 100) : null;
  const tones = { Must: c.primary, Need: AMBER[scheme], Want: c.mutedForeground };

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { paddingHorizontal: 16 }, pad]} showsVerticalScrollIndicator={false}>
        <View style={{ marginLeft: -8 }} className="flex-row">
          <MonthSwitcher />
        </View>

        <Group className="mt-stack flex-row">
          <View className="flex-1 p-inset">
            <Text className="text-[13px] text-muted-foreground">Vs last month</Text>
            <Num className="text-[22px] font-semibold" style={{ color: change == null ? c.foreground : change > 0 ? c.destructive : c.primary }}>
              {change == null ? "–" : `${change > 0 ? "+" : ""}${change}%`}
            </Num>
          </View>
          <View className="flex-1 p-inset">
            <Text className="text-[13px] text-muted-foreground">Avg / day</Text>
            <Num className="text-[22px] font-semibold">{money(s.day ? s.spent / s.day : 0)}</Num>
          </View>
        </Group>

        <SectionTitle>Must · Need · Want</SectionTitle>
        <Group className="p-inset">
          <View className="h-[14px] flex-row overflow-hidden rounded-full bg-secondary" style={{ gap: 2 }}>
            {TYPES.map((t) => (split[t] ? <View key={t} style={{ flex: split[t], backgroundColor: tones[t] }} /> : null))}
          </View>
          <View className="mt-item flex-row">
            {TYPES.map((t) => (
              <View key={t} className="flex-1">
                <View className="flex-row items-center gap-inline">
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tones[t] }} />
                  <Text className="text-[13px] text-muted-foreground">{t}</Text>
                </View>
                <Num className="text-[17px] font-semibold">{split[t]}%</Num>
              </View>
            ))}
          </View>
        </Group>

        <SectionTitle>Categories</SectionTitle>
        <Group>
          {cats.length ? (
            cats.map((x, i) => {
              const limit = d.limits[x.category];
              const ratio = limit ? x.total / limit : x.total / maxCat;
              const tone = !limit ? c.primary : ratio > 1 ? c.destructive : ratio >= 0.8 ? AMBER[scheme] : c.primary;
              return (
                <Pressable
                  key={x.category}
                  onPress={() => router.push({ pathname: "/category", params: { name: x.category } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${x.category}, ${money(x.total)}${limit ? ` of ${money(limit)} limit` : ""}, set limit`}
                  className="flex-row items-center gap-item px-inset active:bg-secondary"
                >
                  <CatIcon category={x.category} size={36} />
                  <View className={cn("min-h-[64px] flex-1 justify-center gap-inline py-stack", i < cats.length - 1 && "border-b-hairline border-border")}>
                    <View className="flex-row items-baseline gap-stack">
                      <Text className="flex-1 text-[17px]" numberOfLines={1}>
                        {x.category}
                        <Text className="text-[13px] text-muted-foreground">{`  ${typeOf(d, x.category)}`}</Text>
                      </Text>
                      <Num className="text-[15px] font-medium" style={limit && ratio >= 0.8 ? { color: tone } : undefined}>
                        {money(x.total)}
                        {limit ? <Num className="text-muted-foreground">{` / ${money(limit, 0)}`}</Num> : null}
                      </Num>
                    </View>
                    <Bar value={ratio} color={tone} track={c.secondary} height={6} />
                  </View>
                </Pressable>
              );
            })
          ) : (
            <Text className="p-inset text-[15px] text-muted-foreground">Nothing spent yet</Text>
          )}
        </Group>

        <SectionTitle>Last 6 months</SectionTitle>
        <Group className="flex-row items-end gap-stack p-inset">
          {months.map((m) => (
            <View key={m.ym} className="flex-1 items-center gap-inline" accessibilityLabel={`${shortMonth(m.ym)}, ${money(m.spent)}`}>
              <Num className="text-muted-foreground" style={{ fontSize: 11 }}>
                {m.spent ? Math.round(m.spent) : ""}
              </Num>
              <View className="w-full justify-end" style={{ height: 96 }}>
                <View style={{ height: Math.max(3, (m.spent / maxMonth) * 96), borderRadius: 6, backgroundColor: m.ym === ym ? c.primary : c.secondary }} />
              </View>
              <Text className={cn("text-[13px]", m.ym === ym ? "font-semibold text-foreground" : "text-muted-foreground")}>{shortMonth(m.ym)}</Text>
            </View>
          ))}
        </Group>
      </ScrollView>
      <TabActionFab action={tabAction} />
    </View>
  );
}
