// Photos, voice notes and files sent in chats. Kept in IndexedDB on this device
// (localStorage is too small). On the live site they are also stored online, and a
// file someone sends you is cached here the first time you open it.
import { useEffect, useState } from "react";
import type { Media } from "./types";

export const MAX_FILE = 10 * 1024 * 1024;
const memory = new Map<string, Blob>(); // also the fallback where IndexedDB is blocked

let opening: Promise<IDBDatabase> | undefined;
function db() {
  return (opening ??= new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open("porashona-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }));
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await db()).transaction("files", mode);
  return new Promise((ok, fail) => {
    const r = fn(tx.objectStore("files"));
    tx.oncomplete = () => ok(r.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}

async function save(blob: Blob): Promise<string> {
  const id = Math.random().toString(36).slice(2, 12);
  memory.set(id, blob);
  await run("readwrite", (s) => s.put(blob, id)).catch(() => undefined);
  return id;
}
export async function loadBlob(id: string): Promise<Blob | undefined> {
  return load(id);
}
async function load(id: string): Promise<Blob | undefined> {
  return memory.get(id) ?? (await run<Blob | undefined>("readonly", (s) => s.get(id)).catch(() => undefined));
}
export async function clearMedia() {
  memory.clear();
  await run("readwrite", (s) => s.clear()).catch(() => undefined);
}

/** Shrinks a photo before sending: phone photos are 3-8 MB, too heavy for mobile data. */
export async function savePhoto(file: File): Promise<Media> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const blob = await new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("photo"))), "image/jpeg", 0.75));
  return { id: await save(blob), kind: "photo", name: file.name, size: blob.size, w: c.width, h: c.height };
}
export const saveFile = async (file: File): Promise<Media> => ({ id: await save(file), kind: "file", name: file.name, size: file.size });
export const saveVoice = async (blob: Blob, secs: number): Promise<Media> => ({ id: await save(blob), kind: "voice", name: "voice", size: blob.size, secs });

/** Kept under the sender's id, so it is found on this device from then on. */
async function cache(id: string, blob: Blob) {
  memory.set(id, blob);
  await run("readwrite", (s) => s.put(blob, id)).catch(() => undefined);
}

/** undefined while loading, null when the file is not on this device (or online). */
export function useMediaUrl(id: string, path?: string, bucket?: string) {
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    let made: string | undefined, gone = false;
    void load(id).then(async (b) => {
      if (!b && path) {
        const L = await import("./live");
        b = await L.download(path, bucket);
        if (b) await cache(id, b);
      }
      if (gone) return;
      made = b && URL.createObjectURL(b);
      setUrl(made ?? null);
    });
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [id, path, bucket]);
  return url;
}
