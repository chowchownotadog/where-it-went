import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CatIcon, Group, NumField, SectionTitle } from "@/components/app";
import { Stepper, Toggle } from "@/components/native";
import { NotificationPrimer } from "@/components/os/NotificationPrimer";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { canPickFiles, canSaveFiles, pickText, saveFile, shareText } from "@/lib/files";
import { readable } from "@/lib/layout";
import { budgetFor, type Data, monthName, parseCSV, shortDay, shortMonth, summaryText, toCSV, typeOf, ymOf } from "@/lib/model";
import { actions, getData, todayKey, useData, useMonth } from "@/lib/store";
import { cn } from "@/lib/utils";

function Action({ label, detail, onPress, destructive, last }: { label: string; detail?: string; onPress: () => void; destructive?: boolean; last?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="px-inset active:bg-secondary">
      <View className={cn("min-h-[52px] flex-row items-center gap-item", !last && "border-b-hairline border-border")}>
        <Text className={cn("flex-1 text-[17px]", destructive ? "text-destructive" : "text-primary")}>{label}</Text>
        {detail ? <Text className="text-[15px] text-muted-foreground">{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const d = useData();
  const ym = useMonth();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const today = todayKey();
  const [confirmClear, setConfirmClear] = useState(false);
  const [newCat, setNewCat] = useState("");
  const taken = d.categories.some((c) => c.toLowerCase() === newCat.trim().toLowerCase());
  const canAdd = !!newCat.trim() && !taken;
  const addCat = () => {
    const name = newCat.trim();
    if (!actions.addCategory(name)) return;
    setNewCat("");
    toast.show({ message: `Added ${name}`, symbol: "checkmark", action: { label: "Undo", onPress: () => actions.removeCategory(name) } });
  };
  const unavailable = () => toast.show({ message: "Needs the next app update" });

  const exportMonth = async () => {
    if (!canSaveFiles) return unavailable();
    const rows = d.expenses.filter((e) => ymOf(e.date) === ym);
    // The BOM lets Excel read non-Latin text.
    await saveFile(`expenses-${ym}.csv`, `\uFEFF${toCSV(rows)}`, "text/csv").catch(() => toast.show({ message: "Export failed" }));
  };
  const backup = async () => {
    if (!canSaveFiles) return unavailable();
    await saveFile(`where-it-went-backup-${today}.json`, JSON.stringify(getData()), "application/json").catch(() => toast.show({ message: "Backup failed" }));
  };
  const importCSV = async () => {
    if (!canPickFiles) return unavailable();
    const text = await pickText().catch(() => null);
    if (text == null) return;
    const rows = parseCSV(text);
    if (!rows.length) return toast.show({ message: "No expenses found in file" });
    actions.addExpenses(rows);
    toast.show({ message: `Imported ${rows.length}`, symbol: "checkmark" });
  };
  const restore = async () => {
    if (!canPickFiles) return unavailable();
    const text = await pickText().catch(() => null);
    if (text == null) return;
    try {
      const next = JSON.parse(text) as Data;
      if (!Array.isArray(next.expenses) || !Array.isArray(next.bills)) throw new Error("shape");
      const before = getData();
      actions.replaceAll(next);
      toast.show({ message: "Restored", action: { label: "Undo", onPress: () => actions.replaceAll(before) } });
    } catch {
      toast.show({ message: "Not a backup file" });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { paddingHorizontal: 16, paddingBottom: insets.bottom + 32 }]}>
        <SectionTitle>Money</SectionTitle>
        <Group className="px-inset">
          <NumField key={ym} label={`Budget · ${shortMonth(ym)}`} value={budgetFor(d.budgets, ym)} onChange={(n) => actions.setBudget(ym, n)} />
          <NumField label="Expected gross" value={d.gross} onChange={actions.setGross} />
          <Stepper label="Payday" value={d.payday} min={1} max={31} onChange={actions.setPayday} />
        </Group>

        <SectionTitle>SGD ⇄ MYR</SectionTitle>
        <Group className="px-inset">
          <NumField label={`Rate · ${shortDay(d.fx.date)}`} prefix="RM" digits={4} value={d.fx.rate} onChange={(n) => n > 0 && actions.setRate(n)} last />
        </Group>

        <SectionTitle>Reminders</SectionTitle>
        <Group className="px-inset py-1">
          <Toggle label="Bill due tomorrow" detail="9 am, day before" value={d.remind.bills} onChange={(bills) => actions.setRemind({ bills })} />
          <Toggle label="Nothing logged" detail="9 pm" value={d.remind.nightly} onChange={(nightly) => actions.setRemind({ nightly })} />
          <Toggle label="Budget 80% / 100%" detail="Alert when you add" value={d.remind.budget} onChange={(budget) => actions.setRemind({ budget })} />
        </Group>

        <SectionTitle>Data</SectionTitle>
        <Group>
          <Action label="Import CSV" onPress={importCSV} />
          <Action label="Export month" detail={`${monthName(ym)} · CSV`} onPress={exportMonth} />
          <Action label="Share summary" detail={shortMonth(ym)} onPress={() => shareText(summaryText(d, ym, today)).catch(() => {})} />
          <Action label="Backup" detail="1 file" onPress={backup} />
          <Action label="Restore" onPress={restore} />
          <Action
            label={confirmClear ? "Tap again to clear everything" : "Clear all data"}
            destructive
            last
            onPress={() => {
              if (!confirmClear) return setConfirmClear(true);
              const before = getData();
              actions.clear();
              setConfirmClear(false);
              toast.show({ message: "Cleared", action: { label: "Undo", onPress: () => actions.replaceAll({ ...before }) } });
            }}
          />
        </Group>

        <SectionTitle>Categories</SectionTitle>
        <Group>
          {d.categories.map((name, i) => (
            <Pressable key={name} onPress={() => router.push({ pathname: "/category", params: { name } })} accessibilityRole="button" accessibilityLabel={`${name}, edit`} className="flex-row items-center gap-item px-inset active:bg-secondary">
              <CatIcon category={name} size={32} />
              <View className={cn("min-h-[48px] flex-1 flex-row items-center gap-item", i < d.categories.length - 1 && "border-b-hairline border-border")}>
                <Text className="flex-1 text-[17px]">{name}</Text>
                <Text className="text-[15px] text-muted-foreground">{typeOf(d, name)}</Text>
              </View>
            </Pressable>
          ))}
        </Group>
        <View className="mt-stack flex-row gap-stack">
          <Input className="flex-1 bg-card" value={newCat} onChangeText={setNewCat} placeholder="New category" accessibilityLabel="New category" returnKeyType="done" onSubmitEditing={addCat} />
          <Button disabled={!canAdd} style={{ opacity: canAdd ? 1 : 0.4 }} onPress={addCat}>
            Add
          </Button>
        </View>
        {taken ? <Text className="mt-1 px-1 text-[13px] text-destructive">Name already used</Text> : null}
      </ScrollView>
      <NotificationPrimer when={d.remind.bills || d.remind.nightly} symbol="bell" title="Reminders" body="A nudge the day before a bill is due, and at 9 pm if nothing was logged." />
    </KeyboardAvoidingView>
  );
}
