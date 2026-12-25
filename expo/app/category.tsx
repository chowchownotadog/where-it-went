import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Bar, CatIcon, Group, Num, NumField } from "@/components/app";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { AMBER } from "@/lib/cats";
import { readable } from "@/lib/layout";
import { byCategory, type CatType, money, shortMonth, typeOf } from "@/lib/model";
import { actions, todayKey, useData, useMonth } from "@/lib/store";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";

export default function CategoryScreen() {
  const params = useLocalSearchParams<{ name?: string }>();
  const d = useData();
  const ym = useMonth();
  const c = useThemeColors();
  const scheme = useAppColorScheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [name, setName] = useState(params.name ?? "Others");
  const [draft, setDraft] = useState(name);
  const spent = useMemo(() => byCategory(d, ym, todayKey()).find((x) => x.category === name)?.total ?? 0, [d, ym, name]);
  const limit = d.limits[name] ?? 0;
  const ratio = limit ? spent / limit : 0;
  const tone = ratio > 1 ? c.destructive : ratio >= 0.8 ? AMBER[scheme] : c.primary;
  const taken = draft.trim() !== name && d.categories.includes(draft.trim());

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: name }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 16, gap: 12, paddingBottom: insets.bottom + 24 }]}>
        <Group className="gap-item p-inset">
          <View className="flex-row items-center gap-item">
            <CatIcon category={name} size={44} />
            <View className="flex-1">
              <Text className="text-[13px] text-muted-foreground">{shortMonth(ym)}</Text>
              <Num className="text-[22px] font-semibold" style={limit && ratio >= 0.8 ? { color: tone } : undefined}>
                {money(spent)}
                {limit ? <Num className="text-[15px] font-normal text-muted-foreground">{` / ${money(limit, 0)}`}</Num> : null}
              </Num>
            </View>
          </View>
          {limit ? <Bar value={ratio} color={tone} track={c.secondary} /> : null}
        </Group>

        <Group className="px-inset">
          <NumField label="Monthly limit" value={limit} onChange={(n) => actions.setLimit(name, n)} last />
        </Group>

        <SegmentedControl<CatType>
          options={[{ label: "Must", value: "Must" }, { label: "Need", value: "Need" }, { label: "Want", value: "Want" }]}
          value={typeOf(d, name)}
          onChange={(t) => actions.setType(name, t)}
        />

        <Text className="mt-inset px-1 text-[13px] text-muted-foreground">Rename · past expenses follow</Text>
        <View className="flex-row gap-stack">
          <Input className="flex-1 bg-card" value={draft} onChangeText={setDraft} accessibilityLabel="Category name" />
          <Button
            disabled={!draft.trim() || draft.trim() === name || taken}
            style={{ opacity: !draft.trim() || draft.trim() === name || taken ? 0.4 : 1 }}
            onPress={() => {
              if (actions.renameCategory(name, draft)) {
                setName(draft.trim());
                toast.show({ message: `Renamed to ${draft.trim()}`, symbol: "checkmark" });
              }
            }}
          >
            Rename
          </Button>
        </View>
        {taken ? <Text className="px-1 text-[13px] text-destructive">Name already used</Text> : null}
        <Button variant="ghost" className="mt-inset" onPress={() => router.back()}>
          Done
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
