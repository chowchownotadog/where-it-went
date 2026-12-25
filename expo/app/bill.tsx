import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Group, NumField } from "@/components/app";
import { SegmentedControl, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { monthName, shortMonth, ymOf } from "@/lib/model";
import { actions, todayKey, useData } from "@/lib/store";

export default function BillScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const d = useData();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const ym = ymOf(todayKey());
  const [existing] = useState(() => d.bills.find((b) => b.id === id));
  const [name, setName] = useState(existing?.name ?? "");
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [dueDay, setDueDay] = useState(existing?.dueDay ?? 1);
  const [yearly, setYearly] = useState(!!existing?.month);
  const [month, setMonth] = useState(existing?.month || Number(ym.slice(5, 7)));
  const valid = name.trim().length > 0 && amount > 0;
  const repriced = !!existing && amount !== existing.amount && existing.start < ym;

  const save = () => {
    if (!valid) return;
    const patch = { name: name.trim(), amount, dueDay, month: yearly ? month : 0 };
    if (existing) actions.editBill(existing.id, patch);
    else actions.addBill({ ...patch, start: ym, paid: [] });
    toast.show({ message: existing ? "Bill saved" : "Bill added", symbol: "checkmark" });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 16, gap: 12, paddingBottom: insets.bottom + 24 }]}>
        <Input className="bg-card text-[17px]" placeholder="Name" value={name} onChangeText={setName} autoFocus={!existing} accessibilityLabel="Bill name" />
        <Group className="px-inset">
          <NumField label="Amount" value={amount} onChange={setAmount} last />
        </Group>
        {repriced ? <Text className="px-inset text-[13px] text-muted-foreground">{`New amount from ${monthName(ym)}. Earlier months keep the old one.`}</Text> : null}
        <SegmentedControl options={[{ label: "Monthly", value: "m" }, { label: "Yearly", value: "y" }]} value={yearly ? "y" : "m"} onChange={(v) => setYearly(v === "y")} />
        <Group className="px-inset py-1">
          <Stepper label="Due day" value={dueDay} min={1} max={31} onChange={setDueDay} />
          {yearly ? <Stepper label="Month" value={month} min={1} max={12} onChange={setMonth} format={(m) => shortMonth(`2000-${String(m).padStart(2, "0")}`)} /> : null}
        </Group>
        <Button className="mt-stack min-h-[52px] rounded-full" disabled={!valid} style={{ opacity: valid ? 1 : 0.4 }} onPress={save}>
          Save
        </Button>
        {existing ? (
          <View className="mt-group gap-stack">
            <Button
              variant="tinted"
              onPress={() => {
                actions.stopBill(existing.id);
                toast.show({ message: `Stopped from ${shortMonth(ym)}` });
                router.back();
              }}
            >
              Stop from this month
            </Button>
            <Button
              variant="ghost"
              onPress={() => {
                const copy = existing;
                actions.removeBill(copy.id);
                toast.show({ message: "Bill deleted", action: { label: "Undo", onPress: () => actions.addBill(copy) } });
                router.back();
              }}
            >
              Delete with history
            </Button>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
