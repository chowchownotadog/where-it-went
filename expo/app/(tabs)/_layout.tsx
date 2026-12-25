import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { tabActionTrigger } from "@/components/tab-action-trigger";
import { accent, accentTint, bar, tabAction, tabs } from "@/lib/tabs";

export default function TabsLayout() {
  const options = usePlatformTabsOptions();
  return (
    <NativeTabs
      {...options}
      backgroundColor={bar.background}
      tintColor={accent}
      indicatorColor={accentTint}
      iconColor={{ default: bar.idle, selected: bar.selected }}
      labelStyle={{ default: { color: bar.idle }, selected: { color: bar.selected } }}
      labelVisibilityMode="labeled"
    >
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
      {tabActionTrigger(tabAction)}
    </NativeTabs>
  );
}
