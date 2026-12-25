import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, Pressable, Text as RNText, type TextProps, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Text } from "@/components/ui/Text";
import { catColor, catSymbol, catTint } from "@/lib/cats";
import { type Expense, money, monthName, shortDay } from "@/lib/model";
import { actions, useMonth } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Figures: fixed-width digits, so a changing amount never shifts its neighbours. */
export function Num({ className, style, ...props }: TextProps) {
  return <RNText className={cn("text-foreground", className)} style={[{ fontVariant: ["tabular-nums"] }, style]} {...props} />;
}

/** Padding for a tab screen's scroll content: status bar on top, room for the tab bar and add button below. */
export function useTabInsets() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + 8,
    paddingBottom: clearance + (Platform.OS === "android" ? 96 : 24),
  };
}

export function SectionTitle({ children, action, onAction }: { children: string; action?: string; onAction?: () => void }) {
  return (
    <View className="mb-stack mt-group flex-row items-center justify-between">
      <Text className="text-[17px] font-semibold" accessibilityRole="header">
        {children}
      </Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button" className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60" style={{ marginVertical: -12 }}>
          <Text className="text-[15px] font-medium text-primary">{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function IconBtn({ sf, label, onPress, tint, size = 22 }: { sf: Parameters<typeof symbolProps>[0]; label: string; onPress: () => void; tint?: string; size?: number }) {
  const c = useThemeColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary">
      <SymbolView {...symbolProps(sf)} size={size} tintColor={tint ?? c.foreground} />
    </Pressable>
  );
}

export function CatIcon({ category, size = 40 }: { category: string; size?: number }) {
  const dark = useAppColorScheme() === "dark";
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: catTint(category, dark), alignItems: "center", justifyContent: "center" }}>
      <SymbolView name={catSymbol(category)} size={size * 0.5} tintColor={catColor(category, dark)} />
    </View>
  );
}

export function Bar({ value, color, track, height = 8, tick }: { value: number; color: string; track: string; height?: number; tick?: number }) {
  const pct = `${Math.max(0, Math.min(1, value)) * 100}%` as const;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: "hidden" }}>
      <View style={{ width: pct, height, borderRadius: height / 2, backgroundColor: color }} />
      {tick != null && tick > 0 && tick < 1 ? (
        <View style={{ position: "absolute", left: `${tick * 100}%`, top: 0, width: 2, height, backgroundColor: track === "transparent" ? color : "#ffffff" }} />
      ) : null}
    </View>
  );
}

export function Donut({ parts, size = 132, stroke = 18, children }: { parts: { color: string; value: number }[]; size?: number; stroke?: number; children?: ReactNode }) {
  const c = useThemeColors();
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const total = parts.reduce((s, p) => s + p.value, 0);
  let offset = 0;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.secondary} strokeWidth={stroke} fill="none" />
        {total > 0
          ? parts.map((p, i) => {
              const len = (p.value / total) * circumference;
              const gap = parts.length > 1 ? 2 : 0;
              const el = (
                <Circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={p.color}
                  strokeWidth={stroke}
                  fill="none"
                  strokeDasharray={[Math.max(0, len - gap), circumference - Math.max(0, len - gap)]}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })
          : null}
      </Svg>
      {children}
    </View>
  );
}

export function ExpenseRow({ expense: e, last, showDate = true }: { expense: Expense; last?: boolean; showDate?: boolean }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/expense", params: { id: e.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${e.note || e.category}, ${money(e.sgd)}, edit`}
      className="min-h-[60px] flex-row items-center gap-item px-inset active:bg-secondary"
    >
      <CatIcon category={e.category} />
      <View className={cn("min-h-[60px] flex-1 flex-row items-center gap-item", !last && "border-b-hairline border-border")}>
        <View className="flex-1">
          <Text className="text-[17px]" numberOfLines={1}>
            {e.note || e.category}
          </Text>
          <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
            {showDate ? `${shortDay(e.date)} · ${e.category}` : e.category}
          </Text>
        </View>
        <View className="items-end">
          <Num className="text-[17px] font-medium">{money(e.sgd)}</Num>
          {e.myr != null ? <Num className="text-[13px] text-muted-foreground">RM {e.myr.toFixed(2)}</Num> : null}
        </View>
      </View>
    </Pressable>
  );
}

export function MonthSwitcher() {
  const ym = useMonth();
  return (
    <View className="flex-row items-center">
      <IconBtn sf="chevron.left" label="Previous month" onPress={() => actions.shiftMonth(-1)} />
      <Text className="min-w-[96px] text-center text-[17px] font-semibold">{monthName(ym)}</Text>
      <IconBtn sf="chevron.right" label="Next month" onPress={() => actions.shiftMonth(1)} />
    </View>
  );
}

/** A labelled amount field in a list row; commits each valid number as it is typed. */
export function NumField({ label, value, onChange, prefix = "$", last, digits = 2 }: { label: string; value: number; onChange: (n: number) => void; prefix?: string; last?: boolean; digits?: number }) {
  const c = useThemeColors();
  return (
    <View className={cn("min-h-[52px] flex-row items-center gap-item", !last && "border-b-hairline border-border")}>
      <Text className="flex-1 text-[17px]">{label}</Text>
      <Text className="text-[17px] text-muted-foreground">{prefix}</Text>
      <TextInput
        accessibilityLabel={label}
        defaultValue={value ? String(Number(value.toFixed(digits))) : ""}
        placeholder="0"
        placeholderTextColor={c.mutedForeground}
        keyboardType="decimal-pad"
        onChangeText={(t) => {
          const n = Number(t.replace(",", ".").replace(/[^\d.]/g, ""));
          if (Number.isFinite(n)) onChange(n);
        }}
        className="min-h-[44px] w-[112px] rounded-control bg-input px-3 text-right text-[17px] text-foreground"
        style={{ fontVariant: ["tabular-nums"] }}
      />
    </View>
  );
}

/** Cards of rows share this surface. */
export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn("overflow-hidden rounded-card bg-card", className)}>{children}</View>;
}
