export const getUUID = () => crypto.randomUUID();
export { getUUID as uuid };
export const isNumericString = (s: unknown): s is string =>
  typeof s === "string" &&
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s.trim()) &&
  Number.isFinite(Number(s));
export function hexToRgb(hex: string) {
  let s = hex.replace(/^#/, "");
  if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(s))
    throw new TypeError("Invalid hex");
  if (s.length === 3) s = [...s].map((c) => c + c).join("");
  return (
    "rgb(" +
    s
      .match(/../g)!
      .map((c) => parseInt(c, 16))
      .join(", ") +
    ")"
  );
}
export function rgbToHex(rgb: string): string;
export function rgbToHex(r: number, g: number, b: number): string;
export function rgbToHex(r: string | number, g?: number, b?: number) {
  const values =
    typeof r === "string"
      ? /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i
          .exec(r.trim())
          ?.slice(1)
          .map(Number)
      : [r, g, b];
  if (
    !values ||
    values.some((v) => v == null || !Number.isInteger(v) || v < 0 || v > 255)
  )
    throw new RangeError("Invalid RGB");
  return "#" + values.map((v) => v!.toString(16).padStart(2, "0")).join("");
}
type Id = string | number;
export type TreeNode<T> = Omit<T, "children"> & { children: TreeNode<T>[] };
export function listToTree<T extends { id: Id; parentId?: Id | null }>(
  rows: readonly T[],
) {
  const map = new Map<Id, TreeNode<T>>();
  for (const row of rows) {
    if (map.has(row.id)) throw Error("Duplicate ID");
    map.set(row.id, { ...row, children: [] });
  }
  const roots: TreeNode<T>[] = [];
  for (const row of rows) {
    const parent = row.parentId == null ? undefined : map.get(row.parentId);
    (parent?.children ?? roots).push(map.get(row.id)!);
  }
  const stack = roots.slice();
  let count = 0;
  while (stack.length) {
    count++;
    for (const child of stack.pop()!.children) stack.push(child);
  }
  if (count !== rows.length) throw Error("Circular parent reference");
  return roots;
}
export function findNodeById<T extends { id: Id; children?: readonly T[] }>(
  tree: readonly T[],
  id: Id,
): T | undefined {
  const stack = tree.slice();
  const seen = new Set<T>();
  while (stack.length) {
    const node = stack.pop()!;
    if (node.id === id) return node;
    if (seen.has(node)) continue;
    seen.add(node);
    for (const child of node.children ?? []) stack.push(child);
  }
}
export const unique = <T>(items: readonly T[]) => Array.from(new Set(items));
export const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
export function fileName(url: string) {
  const name = url.split(/[?#]/)[0].split("/").pop() || "download";
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}
export async function downloadFile(
  source: string | Blob,
  name?: string,
  init?: RequestInit,
) {
  let blob: Blob;
  if (typeof source === "string") {
    const response = await fetch(source, init);
    if (!response.ok) throw Error("Download failed: " + response.status);
    blob = await response.blob();
  } else blob = source;
  const a = document.createElement("a");
  a.download =
    name ||
    (typeof source === "string"
      ? fileName(source)
      : (source as File).name || "download");
  a.href = URL.createObjectURL(blob);
  try {
    document.body.append(a);
    a.click();
  } finally {
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
}
export async function compressImage(
  source: Blob,
  {
    maxWidth = 1920,
    maxHeight = 1920,
    quality = 0.82,
    type = "image/jpeg",
  }: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    type?: "image/jpeg" | "image/webp" | "image/png";
  } = {},
): Promise<Blob> {
  if (!(maxWidth >= 1 && maxHeight >= 1 && quality >= 0 && quality <= 1))
    throw RangeError("Invalid image options");
  const image = await createImageBitmap(source);
  try {
    const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(image.width * scale));
    canvas.height = Math.max(1, Math.floor(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Canvas unavailable");
    if (type === "image/jpeg") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Encoding failed"))),
        type,
        quality,
      ),
    );
  } finally {
    image.close();
  }
}
