const fs = require("fs");
const path = require("path");
const {
  AndroidConfig,
  withAndroidManifest,
  withDangerousMod,
  withStringsXml,
} = require("expo/config-plugins");

const LABEL = "Add expense";
const ROUTE = "expense";

/**
 * Publishes "Add expense" as a static Android app shortcut, so the launcher's long-press menu and
 * Samsung Modes and Routines ("do an app action") can open the add screen directly.
 * It is a deep link to the app's own scheme, which Expo Router opens as /expense.
 */
module.exports = function withAddExpenseShortcut(config) {
  const scheme = Array.isArray(config.scheme) ? config.scheme[0] : config.scheme;
  const pkg = config.android?.package;
  if (!scheme || !pkg) throw new Error("Add expense shortcut needs expo.scheme and expo.android.package");

  config = withStringsXml(config, (config) => {
    config.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: "shortcut_add_expense", translatable: "false" }, _: LABEL }],
      config.modResults,
    );
    return config;
  });

  config = withAndroidManifest(config, (config) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    const meta = (activity["meta-data"] ?? []).filter((m) => m.$["android:name"] !== "android.app.shortcuts");
    meta.push({ $: { "android:name": "android.app.shortcuts", "android:resource": "@xml/shortcuts" } });
    activity["meta-data"] = meta;
    return config;
  });

  return withDangerousMod(config, [
    "android",
    (config) => {
      const dir = path.join(config.modRequest.platformProjectRoot, "app/src/main/res/xml");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, "shortcuts.xml"),
        `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <shortcut
    android:shortcutId="add_expense"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/shortcut_add_expense"
    android:shortcutLongLabel="@string/shortcut_add_expense">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="${pkg}"
      android:targetClass="${pkg}.MainActivity"
      android:data="${scheme}://${ROUTE}" />
  </shortcut>
</shortcuts>
`,
      );
      return config;
    },
  ]);
};
