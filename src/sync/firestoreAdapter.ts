/** CloudAdapter over modular Firebase Firestore Lite. All paths live under users/{uid}/... */
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  writeBatch,
  type DocumentSnapshot,
  type Firestore,
  type Query,
  type QuerySnapshot,
} from "firebase/firestore/lite";
import type { CloudAdapter } from "./engine.ts";
import {
  MAX_BATCH_WRITES,
  normalizeExercise,
  normalizeSettings,
  type CloudExerciseDoc,
  type CloudSettingsDoc,
} from "./merge.ts";

const PAGE = 500;

function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export function firestoreAdapter(db: Firestore): CloudAdapter {
  return {
    async pullProgress(uid, sinceMs) {
      const out: CloudExerciseDoc[] = [];
      let last: DocumentSnapshot | null = null;
      const base = collection(db, "users", uid, "progress");
      for (;;) {
        let q: Query;
        if (sinceMs > 0) {
          q = last
            ? query(base, where("srv", ">", Timestamp.fromMillis(sinceMs)), orderBy("srv"), startAfter(last), limit(PAGE))
            : query(base, where("srv", ">", Timestamp.fromMillis(sinceMs)), orderBy("srv"), limit(PAGE));
        } else {
          q = last ? query(base, startAfter(last), limit(PAGE)) : query(base, limit(PAGE));
        }
        const snap: QuerySnapshot = await getDocs(q);
        for (const d of snap.docs) {
          const raw = d.data();
          const srv = raw.srv instanceof Timestamp ? raw.srv.toMillis() : 0;
          const data = normalizeExercise(raw);
          if (data) out.push({ id: d.id, data, srv });
        }
        if (snap.docs.length < PAGE) return out;
        last = snap.docs[snap.docs.length - 1];
      }
    },

    async pullSettings(uid): Promise<CloudSettingsDoc | null> {
      const ref = doc(db, "users", uid, "meta", "settings");
      const snap = await getDoc(ref);
      if (!snap.exists()) return null;
      const raw = snap.data();
      const srv = raw.srv instanceof Timestamp ? raw.srv.toMillis() : 0;
      const data = normalizeSettings(raw);
      return data ? { data, srv } : null;
    },

    async commit(uid, writes) {
      if (writes.length === 0) return;
      if (writes.length > MAX_BATCH_WRITES) {
        throw new Error(`Batch of ${writes.length} exceeds ${MAX_BATCH_WRITES}`);
      }
      const batch = writeBatch(db);
      for (const w of writes) {
        const ref = doc(db, "users", uid, w.collection, w.id);
        const payload = stripUndefined({ ...w.data, srv: serverTimestamp() });
        batch.set(ref, payload);
      }
      await batch.commit();
    },

    async deleteProgress(uid, ids) {
      if (ids.length === 0) return;
      if (ids.length > MAX_BATCH_WRITES) {
        throw new Error(`Batch of ${ids.length} exceeds ${MAX_BATCH_WRITES}`);
      }
      const batch = writeBatch(db);
      for (const id of ids) {
        batch.delete(doc(db, "users", uid, "progress", id));
      }
      await batch.commit();
    },
  };
}
