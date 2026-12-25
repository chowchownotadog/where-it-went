import { requireOptionalNativeModule } from "expo";
import type * as PickerModule from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import type * as ImagePickerModule from "expo-image-picker";
import type * as SharingModule from "expo-sharing";
import { Share } from "react-native";

// Added after the first shell build, so each is loaded only where the phone has it.
const Sharing: typeof SharingModule | null = requireOptionalNativeModule("ExpoSharing") ? require("expo-sharing") : null;
const Picker: typeof PickerModule | null = requireOptionalNativeModule("ExpoDocumentPicker") ? require("expo-document-picker") : null;
const ImagePicker: typeof ImagePickerModule | null = requireOptionalNativeModule("ExponentImagePicker") ? require("expo-image-picker") : null;

export const canSaveFiles = !!Sharing;
export const canPickFiles = !!Picker;
export const canPickPhotos = !!ImagePicker;

/** Writes a file and opens the share sheet for it (save to Files, Drive, send). */
export async function saveFile(name: string, text: string, mimeType: string) {
  if (!Sharing) return false;
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
  return true;
}

/** Lets the person pick a file and returns its text; null when they cancel. */
export async function pickText(): Promise<string | null> {
  if (!Picker) return null;
  const result = await Picker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
  if (result.canceled || !result.assets[0]) return null;
  return new File(result.assets[0].uri).text();
}

/** Picks a receipt photo and keeps a copy with the app's own files. */
export async function pickPhoto(): Promise<string | null> {
  if (!ImagePicker) return null;
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
  if (result.canceled || !result.assets[0]) return null;
  const from = new File(result.assets[0].uri);
  const to = new File(Paths.document, `receipt-${Date.now()}.jpg`);
  try {
    from.copy(to);
    return to.uri;
  } catch {
    return from.uri;
  }
}

export async function shareText(text: string) {
  await Share.share({ message: text });
}
