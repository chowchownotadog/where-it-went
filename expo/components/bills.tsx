import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { type Bill, billDue, money, shortDay, shortMonth } from "@/lib/model";
import { tick } from "@/lib/haptics";
import { actions } from "@/lib/store";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { IconBtn, Num } from "./app";

/** One bill in a month: the tick marks it paid or unpaid for that month, the pencil edits it. */
export function BillRow({ bill, ym, last }: { bill: Bill; ym: string; last?: boolean }) {
  const c = useThemeColors();
  const paid = bill.paid.includes(ym);
  return (
    <View className="flex-row items-center pl-1 pr-1">
      <Pressable
        onPress={() => {
          tick();
          actions.togglePaid(bill.id, ym);
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: paid }}
        accessibilityLabel={`${bill.name}, ${money(bill.amount)}, ${paid ? "paid" : "unpaid"}`}
        className="min-h-[60px] flex-1 flex-row items-center active:opacity-60"
      >
        <View className="min-h-[44px] min-w-[44px] items-center justify-center">
          {/* Drawn with plain views: the filled icon font showed a stray character on Android. */}
          <View
            className="h-[22px] w-[22px] items-center justify-center rounded-full"
            style={{ borderWidth: 2, borderColor: paid ? c.primary : c.mutedForeground, backgroundColor: paid ? c.primary : "transparent" }}
          >
            {paid ? (
              <View style={{ width: 6, height: 11, marginTop: -2, borderColor: "#fff", borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: "45deg" }] }} />
            ) : null}
          </View>
        </View>
        <View className={cn("min-h-[60px] flex-1 flex-row items-center gap-item", !last && "border-b-hairline border-border")}>
          <View className="flex-1">
            <Text className={cn("text-[17px]", paid && "text-muted-foreground")} style={paid ? { textDecorationLine: "line-through" } : undefined} numberOfLines={1}>
              {bill.name}
            </Text>
            <Text className="text-[13px] text-muted-foreground">
              {paid ? "Paid" : `Due ${shortDay(billDue(bill, ym))}`}
              {bill.month ? " · yearly" : ""}
            </Text>
          </View>
          <Num className={cn("text-[17px] font-medium", paid && "text-muted-foreground")}>{money(bill.amount)}</Num>
        </View>
      </Pressable>
      <IconBtn sf="pencil" label={`Edit ${bill.name}`} size={18} tint={c.mutedForeground} onPress={() => router.push({ pathname: "/bill", params: { id: bill.id } })} />
    </View>
  );
}

export const billRhythm = (b: Bill) => (b.month ? `Yearly · ${b.dueDay} ${shortMonth(`2000-${String(b.month).padStart(2, "0")}`)}` : `Monthly · day ${b.dueDay}`);
