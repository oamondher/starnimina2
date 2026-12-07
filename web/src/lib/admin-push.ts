import fs from "fs";
import path from "path";
import webpush from "web-push";

/**
 * Browser push notifications for the admin (new orders, payments…).
 *
 * No database migration and no production env change needed: the VAPID key
 * pair is generated on first use and stored, with the admin devices'
 * subscriptions, in a small JSON file on the persistent data volume
 * (/app/data in Docker, ./.data locally). PUSH_STORE_PATH overrides it.
 */

type Sub = { endpoint: string; keys: { p256dh: string; auth: string }; device?: string; createdAt: string };
type Store = { publicKey: string; privateKey: string; subscriptions: Sub[] };

export type PushPayload = { title: string; body: string; url?: string; tag?: string };

function storePath() {
  if (process.env.PUSH_STORE_PATH) return process.env.PUSH_STORE_PATH;
  const dataDir = fs.existsSync("/app/data") ? "/app/data" : path.join(process.cwd(), ".data");
  return path.join(dataDir, "admin-push.json");
}

function readStore(): Store {
  const p = storePath();
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")) as Store;
  } catch {
    const keys = webpush.generateVAPIDKeys();
    const store: Store = { publicKey: keys.publicKey, privateKey: keys.privateKey, subscriptions: [] };
    writeStore(store);
    return store;
  }
}

function writeStore(store: Store) {
  const p = storePath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, p);
}

export function getPushPublicKey() {
  return readStore().publicKey;
}

export function listPushDevices() {
  return readStore().subscriptions.map((s) => ({ device: s.device ?? "Appareil", createdAt: s.createdAt, endpoint: s.endpoint }));
}

export function addPushSubscription(sub: { endpoint: string; keys: { p256dh: string; auth: string } }, device?: string) {
  const store = readStore();
  store.subscriptions = store.subscriptions.filter((s) => s.endpoint !== sub.endpoint);
  store.subscriptions.push({ endpoint: sub.endpoint, keys: sub.keys, device, createdAt: new Date().toISOString() });
  writeStore(store);
}

export function removePushSubscription(endpoint: string) {
  const store = readStore();
  store.subscriptions = store.subscriptions.filter((s) => s.endpoint !== endpoint);
  writeStore(store);
}

/** Sends to every registered admin device. Never throws; returns how many were delivered. */
export async function sendAdminPush(payload: PushPayload): Promise<number> {
  let store: Store;
  try { store = readStore(); } catch (err) { console.error("[admin-push] store unavailable:", err); return 0; }
  if (!store.subscriptions.length) return 0;

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || `mailto:${process.env.ADMIN_EMAIL || "admin@starnomina.com"}`,
    store.publicKey,
    store.privateKey,
  );

  const body = JSON.stringify(payload);
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(store.subscriptions.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, body, { TTL: 60 * 60 * 24 });
      sent++;
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) gone.push(s.endpoint); // device unsubscribed / expired
      else console.error("[admin-push] send failed:", code ?? err);
    }
  }));
  if (gone.length) {
    try {
      const fresh = readStore();
      fresh.subscriptions = fresh.subscriptions.filter((s) => !gone.includes(s.endpoint));
      writeStore(fresh);
    } catch { /* ignore */ }
  }
  return sent;
}
