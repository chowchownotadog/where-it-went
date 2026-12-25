// Quick view: the browser's own download, file input and share.
export const canSaveFiles = true;
export const canPickFiles = true;
export const canPickPhotos = true;

export async function saveFile(name: string, text: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function pickFile(accept: string): Promise<globalThis.File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function pickText(): Promise<string | null> {
  const file = await pickFile(".csv,.json,text/*,application/json");
  return file ? file.text() : null;
}

export async function pickPhoto(): Promise<string | null> {
  const file = await pickFile("image/*");
  if (!file) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export async function shareText(text: string) {
  if (navigator.share) await navigator.share({ text }).catch(() => {});
  else await navigator.clipboard?.writeText(text);
}
