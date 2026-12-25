import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Group, NumField } from "@/components/app";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { actions, useData } from "@/lib/store";

export default function GoalScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const d = useData();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [existing] = useState(() => d.goals.find((g) => g.id === id));
  const [name, setName] = useState(existing?.name ?? "");
  const [target, setTarget] = useState(existing?.target ?? 0);
  const [saved, setSaved] = useState(existing?.saved ?? 0);
  const valid = name.trim().length > 0 && target > 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 16, gap: 12, paddingBottom: insets.bottom + 24 }]}>
        <Input className="bg-card text-[17px]" placeholder="Name" value={name} onChangeText={setName} autoFocus={!existing} accessibilityLabel="Goal name" />
        <Group className="px-inset">
          <NumField label="Target" value={target} onChange={setTarget} />
          <NumField label="Saved" value={saved} onChange={setSaved} last />
        </Group>
        <Button
          className="mt-stack min-h-[52px] rounded-full"
          disabled={!valid}
          style={{ opacity: valid ? 1 : 0.4 }}
          onPress={() => {
            actions.saveGoal({ id: existing?.id, name: name.trim(), target, saved });
            toast.show({ message: existing ? "Goal saved" : "Goal added", symbol: "checkmark" });
            router.back();
          }}
        >
          Save
        </Button>
        {existing ? (
          <Button
            variant="ghost"
            className="mt-group"
            onPress={() => {
              actions.removeGoal(existing.id);
              toast.show({ message: "Goal deleted", action: { label: "Undo", onPress: () => actions.restoreGoal(existing) } });
              router.back();
            }}
          >
            Delete goal
          </Button>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
