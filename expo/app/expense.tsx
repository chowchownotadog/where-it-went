import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Group, IconBtn, Num, NumField } from "@/components/app";
import { DateField, Toggle } from "@/components/native";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { catColor, catSymbol, GREEN } from "@/lib/cats";
import { canPickPhotos, pickPhoto } from "@/lib/files";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { calc, dayKey, money, parseDay, round2, shortDay, suggestCategory, ymOf } from "@/lib/model";
import { actions, todayKey, useData } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", ".", "0", "⌫", "+"];
const OPS = "+−×÷";

function byTimeOfDay(categories: string[]) {
  const h = new Date().getHours();
  const guess = h < 4 ? "Supper" : h < 11 ? "Breakfast" : h < 16 ? "Lunch" : h < 22 ? "Dinner" : "Supper";
  return categories.includes(guess) ? guess : categories[0];
}

export default function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const d = useData();
  const c = useThemeColors();
  const scheme = useAppColorScheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const today = todayKey();
  const [existing] = useState(() => d.expenses.find((e) => e.id === id));

  const [expr, setExpr] = useState(existing ? String(existing.myr ?? existing.sgd) : "");
  const [myr, setMyr] = useState(existing?.myr != null);
  const [date, setDate] = useState(existing?.date ?? today);
  const [note, setNote] = useState(existing?.note ?? "");
  const [category, setCategory] = useState(existing?.category ?? byTimeOfDay(d.categories));
  const [picked, setPicked] = useState(!!existing);
  const [photo, setPhoto] = useState(existing?.photo);
  const [repeat, setRepeat] = useState(false);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const show = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Most used first, so the likely tile is in the first rows.
  const ordered = useMemo(() => {
    const count: Record<string, number> = {};
    for (const e of d.expenses) count[e.category] = (count[e.category] ?? 0) + 1;
    return [...d.categories].sort((a, b) => (count[b] ?? 0) - (count[a] ?? 0));
  }, [d.categories, d.expenses]);

  const value = calc(expr);
  const hasOp = /[+−×÷]/.test(expr);
  const sgd = value == null ? null : myr ? round2(value / d.fx.rate) : value;
  const suggestion = suggestCategory(note, d.categories);
  const valid = value != null && value > 0;

  const press = (k: string) => {
    tick();
    setExpr((e) => {
      if (k === "⌫") return e.slice(0, -1);
      if (OPS.includes(k)) return !e ? e : OPS.includes(e[e.length - 1]) ? e.slice(0, -1) + k : e + k;
      const current = e.split(/[+−×÷]/).pop() ?? "";
      if (k === "." && current.includes(".")) return e;
      if (/\.\d\d$/.test(current) && k !== ".") return e;
      return e.length >= 18 ? e : e + k;
    });
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const save = () => {
    if (!valid || sgd == null) return;
    const unchanged = existing && existing.myr != null && myr && existing.myr === value;
    const payload = {
      date,
      sgd: unchanged ? existing.sgd : sgd,
      category,
      note: note.trim(),
      ...(myr ? { myr: value } : {}),
      ...(photo ? { photo } : {}),
    };
    success();
    if (existing) {
      actions.updateExpense(existing.id, payload);
      toast.show({ message: "Saved", symbol: "checkmark" });
    } else if (repeat) {
      const billId = actions.addBill({
        name: payload.note || category,
        amount: payload.sgd,
        dueDay: Number(date.slice(8, 10)),
        month: 0,
        start: ymOf(date),
        paid: date <= today ? [ymOf(date)] : [],
      });
      toast.show({ message: `Monthly bill added · ${money(payload.sgd)}`, action: { label: "Undo", onPress: () => actions.removeBill(billId) } });
    } else {
      const { id: newId, crossed } = actions.addExpense(payload);
      toast.show({
        message: crossed ? `Budget ${crossed}% used` : `Added ${money(payload.sgd)} · ${payload.note || category}`,
        action: { label: "Undo", onPress: () => actions.removeExpense(newId) },
      });
    }
    close();
  };

  const remove = () => {
    if (!existing) return;
    actions.removeExpense(existing.id);
    toast.show({ message: "Deleted", action: { label: "Undo", onPress: () => actions.restoreExpense(existing) } });
    close();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: GREEN[scheme] }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="light" />
      <View style={[readable, { paddingTop: insets.top + 4, paddingHorizontal: 8 }]}>
        <View className="flex-row items-center justify-between">
          <IconBtn sf="xmark" label="Close" tint="#ffffff" onPress={close} />
          <Text className="text-[17px] font-semibold text-white">{existing ? "Edit" : "Add"}</Text>
          {existing ? <IconBtn sf="trash" label="Delete" tint="#ffffff" onPress={remove} /> : <View style={{ width: 44 }} />}
        </View>
        <View className="items-center px-inset pb-inset">
          <View className="flex-row rounded-full bg-black/20 p-0.5">
            {(["SGD", "MYR"] as const).map((cur) => {
              const on = (cur === "MYR") === myr;
              return (
                <Pressable
                  key={cur}
                  onPress={() => setMyr(cur === "MYR")}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={cur}
                  style={{ minHeight: 44, marginVertical: -6, justifyContent: "center" }}
                >
                  <View className={cn("min-w-[72px] items-center rounded-full px-inset py-1.5", on && "bg-white")}>
                    <Text className="text-[15px] font-semibold" style={{ color: on ? GREEN.light : "#ffffff" }}>
                      {cur}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Num className="mt-stack font-bold text-white" style={{ fontSize: 60, lineHeight: 72, letterSpacing: -1.5 }} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={`Amount ${expr || "0"}`}>
            <Num className="font-semibold text-white/80" style={{ fontSize: 28 }}>
              {myr ? "RM " : "$"}
            </Num>
            {expr || "0"}
          </Num>
          <Num className="text-[15px] text-white/80" style={{ minHeight: 20 }}>
            {[hasOp && value != null ? `= ${myr ? "RM " : "$"}${value.toFixed(2)}` : "", myr && sgd != null ? `≈ ${money(sgd)}` : ""].filter(Boolean).join("   ") || " "}
          </Num>
        </View>
      </View>

      <View className="flex-1 bg-background" style={{ borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 16, gap: 12 }]} showsVerticalScrollIndicator={false}>
          <View className="flex-row items-center gap-stack">
            <Input
              className="flex-1 bg-card"
              placeholder="Note"
              value={note}
              onChangeText={(t) => {
                setNote(t);
                const hit = suggestCategory(t, d.categories);
                if (hit && !picked) setCategory(hit);
              }}
              returnKeyType="done"
              accessibilityLabel="Note"
            />
            {suggestion && suggestion !== category ? (
              <Pressable
                onPress={() => setCategory(suggestion)}
                accessibilityRole="button"
                accessibilityLabel={`Use ${suggestion}`}
                className="min-h-[44px] flex-row items-center gap-inline rounded-full bg-primary/15 px-item active:opacity-60"
              >
                <SymbolView name={catSymbol(suggestion)} size={18} tintColor={c.primary} />
                <Text className="text-[15px] font-medium text-primary">{suggestion}</Text>
              </Pressable>
            ) : null}
          </View>

          <View className="flex-row flex-wrap" style={{ margin: -3 }}>
            {ordered.map((name) => {
              const on = name === category;
              return (
                <Pressable
                  key={name}
                  onPress={() => {
                    tick();
                    setCategory(name);
                    setPicked(true);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={name}
                  style={{ width: "25%", padding: 3 }}
                >
                  <View className={cn("min-h-[68px] items-center justify-center gap-inline rounded-control px-1", on ? "bg-primary" : "bg-card")}>
                    <SymbolView name={catSymbol(name)} size={24} tintColor={on ? c.primaryForeground : catColor(name, scheme === "dark")} />
                    <Text className={cn("text-[13px]", on ? "font-semibold text-primary-foreground" : "text-foreground")} numberOfLines={1}>
                      {name}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Group className="px-inset py-1">
            <DateField label="Date" value={parseDay(date)} onChange={(v) => setDate(dayKey(v))} />
            {myr ? <NumField label={`Rate · ${shortDay(d.fx.date)}`} prefix="RM" value={d.fx.rate} digits={4} onChange={(n) => n > 0 && actions.setRate(n)} last /> : null}
          </Group>

          <Group className="px-inset py-1">
            <View className="min-h-[52px] flex-row items-center gap-item">
              <Text className="flex-1 text-[17px]">Receipt</Text>
              {photo ? (
                <>
                  <Image source={{ uri: photo }} style={{ width: 40, height: 40, borderRadius: 8 }} contentFit="cover" accessibilityLabel="Receipt photo" />
                  <IconBtn sf="xmark.circle.fill" label="Remove receipt" tint={c.mutedForeground} onPress={() => setPhoto(undefined)} />
                </>
              ) : canPickPhotos ? (
                <Pressable
                  onPress={async () => {
                    const uri = await pickPhoto().catch(() => null);
                    if (uri) setPhoto(uri);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Attach receipt photo"
                  className="min-h-[44px] flex-row items-center gap-inline active:opacity-60"
                >
                  <SymbolView {...symbolProps("camera")} size={20} tintColor={c.primary} />
                  <Text className="text-[17px] text-primary">Attach</Text>
                </Pressable>
              ) : (
                <Text className="text-[15px] text-muted-foreground">Needs app update</Text>
              )}
            </View>
            {!existing ? <Toggle label="Repeat monthly" detail="Saves as a bill" value={repeat} onChange={setRepeat} /> : null}
          </Group>
        </ScrollView>

        <View style={[readable, { paddingHorizontal: 12, paddingTop: 8, paddingBottom: insets.bottom + 12 }]} className="bg-background">
          {!typing ? (
            <View className="flex-row flex-wrap" style={{ margin: -3 }}>
              {KEYS.map((k) => {
                const op = OPS.includes(k);
                return (
                  <Pressable key={k} onPress={() => press(k)} accessibilityRole="button" accessibilityLabel={k === "⌫" ? "Backspace" : k} style={{ width: "25%", padding: 3 }}>
                    <View className={cn("min-h-[46px] items-center justify-center rounded-control", op ? "bg-primary/15" : "bg-card")}>
                      {k === "⌫" ? (
                        <SymbolView {...symbolProps("delete.left", { android: "backspace" })} size={22} tintColor={c.foreground} />
                      ) : (
                        <Num className={cn("text-[22px]", op ? "font-semibold text-primary" : "font-medium")}>{k}</Num>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Pressable
            onPress={save}
            disabled={!valid}
            accessibilityRole="button"
            accessibilityState={{ disabled: !valid }}
            accessibilityLabel={existing ? "Save" : repeat ? "Save as bill" : "Add expense"}
            className={cn("mt-stack min-h-[52px] items-center justify-center rounded-full bg-primary active:opacity-80", !valid && "opacity-40")}
          >
            <Text className="text-[17px] font-semibold text-primary-foreground">
              {existing ? "Save" : repeat ? "Save as bill" : "Add"}
              {valid && sgd != null ? ` ${money(sgd)}` : ""}
            </Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
