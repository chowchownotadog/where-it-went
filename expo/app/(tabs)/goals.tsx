import { router } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { Bar, Group, Num, NumField, SectionTitle, useTabInsets } from "@/components/app";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { budgetFor, money, shortMonth } from "@/lib/model";
import { actions, useData, useMonth } from "@/lib/store";
import { tabAction } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function Goals() {
  const d = useData();
  const ym = useMonth();
  const c = useThemeColors();
  const pad = useTabInsets();
  const budget = budgetFor(d.budgets, ym);
  const unassigned = d.gross - budget;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { paddingHorizontal: 16 }, pad]} showsVerticalScrollIndicator={false}>
          <Text className="mt-stack text-[28px] font-bold" accessibilityRole="header">
            Goals
          </Text>

          <SectionTitle>Ready to assign</SectionTitle>
          <Group className="px-inset">
            <NumField label="Expected gross" value={d.gross} onChange={actions.setGross} />
            <NumField key={ym} label={`Budget · ${shortMonth(ym)}`} value={budget} onChange={(n) => actions.setBudget(ym, n)} />
            <View className="min-h-[60px] flex-row items-center">
              <Text className="flex-1 text-[17px] font-semibold">Unassigned</Text>
              <Num className="text-[22px] font-bold" style={{ color: unassigned < 0 ? c.destructive : c.primary }}>
                {money(unassigned)}
              </Num>
            </View>
          </Group>

          <SectionTitle action="Add" onAction={() => router.push("/goal")}>
            Savings goals
          </SectionTitle>
          {d.goals.length ? (
            <Group>
              {d.goals.map((g, i) => {
                const pct = g.target ? g.saved / g.target : 0;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => router.push({ pathname: "/goal", params: { id: g.id } })}
                    accessibilityRole="button"
                    accessibilityLabel={`${g.name}, ${Math.round(pct * 100)} percent, ${money(Math.max(0, g.target - g.saved))} left, edit`}
                    className="px-inset active:bg-secondary"
                  >
                    <View className={cn("gap-stack py-inset", i < d.goals.length - 1 && "border-b-hairline border-border")}>
                      <View className="flex-row items-baseline">
                        <Text className="flex-1 text-[17px] font-semibold" numberOfLines={1}>
                          {g.name}
                        </Text>
                        <Num className="text-[17px] font-semibold text-primary">{Math.round(pct * 100)}%</Num>
                      </View>
                      <Bar value={pct} color={c.primary} track={c.secondary} height={10} />
                      <View className="flex-row">
                        <Num className="flex-1 text-[13px] text-muted-foreground">
                          {money(g.saved, 0)} of {money(g.target, 0)}
                        </Num>
                        <Num className="text-[13px] text-muted-foreground">{money(Math.max(0, g.target - g.saved), 0)} left</Num>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </Group>
          ) : (
            <Group className="items-start gap-item p-inset">
              <Text className="text-[15px] text-muted-foreground">No goals yet</Text>
              <Button onPress={() => router.push("/goal")}>Add goal</Button>
            </Group>
          )}
        </ScrollView>
        <TabActionFab action={tabAction} />
      </View>
    </KeyboardAvoidingView>
  );
}
