import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MonthSwitcher, Num } from "@/components/app";
import { BillRow, billRhythm } from "@/components/bills";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { billsFor, money, monthStats } from "@/lib/model";
import { todayKey, useData, useMonth } from "@/lib/store";

export default function BillsScreen() {
  const d = useData();
  const ym = useMonth();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => monthStats(d, ym, todayKey()), [d, ym]);
  const list = useMemo(() => {
    const due = billsFor(d.bills, ym).sort((a, b) => a.dueDay - b.dueDay);
    const other = d.bills.filter((b) => !due.includes(b) && b.start <= ym && (!b.end || b.end >= ym));
    return [...due.map((bill) => ({ bill, due: true })), ...other.map((bill) => ({ bill, due: false }))];
  }, [d.bills, ym]);

  return (
    <FlatList
      data={list}
      keyExtractor={(x) => x.bill.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, { paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }]}
      ListHeaderComponent={
        <View className="mb-item flex-row items-center justify-between" style={{ marginLeft: -8 }}>
          <MonthSwitcher />
          <View className="items-end">
            <Num className="text-[15px] font-semibold">{money(s.unpaid)} unpaid</Num>
            <Num className="text-[13px] text-muted-foreground">{money(s.paidBills)} paid</Num>
          </View>
        </View>
      }
      ListEmptyComponent={<Text className="rounded-card bg-card p-inset text-[15px] text-muted-foreground">No bills yet</Text>}
      ListFooterComponent={
        <Button className="mt-inset min-h-[52px] rounded-full" onPress={() => router.push("/bill")}>
          Add bill
        </Button>
      }
      renderItem={({ item, index }) => (
        <View className="bg-card" style={{ borderTopLeftRadius: index === 0 ? 22 : 0, borderTopRightRadius: index === 0 ? 22 : 0, borderBottomLeftRadius: index === list.length - 1 ? 22 : 0, borderBottomRightRadius: index === list.length - 1 ? 22 : 0, overflow: "hidden" }}>
          {item.due ? (
            <View>
              <BillRow bill={item.bill} ym={ym} last />
              <Text className="-mt-2 pb-stack pl-[48px] text-[13px] text-muted-foreground">{billRhythm(item.bill)}</Text>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push({ pathname: "/bill", params: { id: item.bill.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${item.bill.name}, ${billRhythm(item.bill)}, edit`}
              className="min-h-[60px] flex-row items-center gap-item pl-[48px] pr-inset active:bg-secondary"
            >
              <View className="flex-1">
                <Text className="text-[17px]">{item.bill.name}</Text>
                <Text className="text-[13px] text-muted-foreground">{billRhythm(item.bill)}</Text>
              </View>
              <Num className="text-[17px] font-medium text-muted-foreground">{money(item.bill.amount)}</Num>
            </Pressable>
          )}
        </View>
      )}
    />
  );
}
