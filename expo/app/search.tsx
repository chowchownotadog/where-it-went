import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ExpenseRow, Num } from "@/components/app";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { money, monthName, shortDay } from "@/lib/model";
import { useData } from "@/lib/store";

export default function SearchScreen() {
  const d = useData();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return d.expenses
      .filter((e) => {
        const hay = `${e.note} ${e.category} ${e.date} ${shortDay(e.date)} ${monthName(e.date.slice(0, 7))} ${e.date.slice(8, 10)}/${e.date.slice(5, 7)}/${e.date.slice(0, 4)}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [d.expenses, q]);
  const total = list.reduce((s, e) => s + e.sgd, 0);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[readable, { paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }]}
        ListHeaderComponent={
          <View className="mb-item gap-stack">
            <Input className="bg-card" placeholder="Note, category or date" value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel="Search expenses" />
            <Num className="px-1 text-[13px] text-muted-foreground">
              {list.length} · {money(total)}
            </Num>
          </View>
        }
        ListEmptyComponent={<Text className="rounded-card bg-card p-inset text-[15px] text-muted-foreground">No matches</Text>}
        renderItem={({ item, index }) => (
          <View className="bg-card" style={{ borderTopLeftRadius: index === 0 ? 22 : 0, borderTopRightRadius: index === 0 ? 22 : 0, borderBottomLeftRadius: index === list.length - 1 ? 22 : 0, borderBottomRightRadius: index === list.length - 1 ? 22 : 0, overflow: "hidden" }}>
            <ExpenseRow expense={item} last={index === list.length - 1} />
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}
