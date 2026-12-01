// @ts-check
/**
 * rooms-state.mjs — signature-keyed room reading state with legacy index migration.
 *
 * Historically `lore.rooms.v1` stored 1-based positional room numbers (`[1, 2, 3]`).
 * Inserting a new room when a chapter grows would shift those numbers.
 * This pure helper migrates legacy numbers transparently into stable room-signature
 * labels (e.g. `"brass_marker"`, `"scullery_steam"`) while preserving array shape so
 * every length-based consumer (`list.length`) stays backward-compatible.
 */

/**
 * Extract a stable storage key for a room (preferring its signature label).
 * @param {{ label?: string | null, n?: number }} room
 * @returns {string | number}
 */
export function roomStorageKey(room) {
  const label = typeof room?.label === 'string' ? room.label.trim() : '';
  if (label) return label;
  const n = Number(room?.n);
  return Number.isInteger(n) && n > 0 ? n : '';
}

/**
 * Resolve stored room entries (legacy 1-based integers, signature labels, or mixed)
 * into a Set of 1-based room indices against the chapter's current ordered room labels.
 *
 * @param {unknown} rawEntries
 * @param {(string | null | undefined)[]} [roomLabels]
 * @returns {Set<number>}
 */
export function resolveReadIndices(rawEntries, roomLabels = []) {
  const out = new Set();
  if (!Array.isArray(rawEntries)) return out;
  const labelToIndex = new Map();
  roomLabels.forEach((label, idx) => {
    const clean = typeof label === 'string' ? label.trim() : '';
    if (clean && !labelToIndex.has(clean)) labelToIndex.set(clean, idx + 1);
  });

  for (const entry of rawEntries) {
    if (typeof entry === 'number' && Number.isInteger(entry) && entry > 0) {
      if (!roomLabels.length || entry <= roomLabels.length) out.add(entry);
    } else if (typeof entry === 'string') {
      const clean = entry.trim();
      if (!clean) continue;
      if (labelToIndex.has(clean)) {
        out.add(labelToIndex.get(clean));
      } else if (/^\d+$/.test(clean)) {
        const n = Number(clean);
        if (n > 0 && (!roomLabels.length || n <= roomLabels.length)) out.add(n);
      }
    }
  }
  return out;
}

/**
 * Serialize a Set of 1-based read room indices into canonical signature-keyed entries
 * (preserving any unknown labels already saved, e.g. from rooms temporarily drafting or
 * from another edition, so nothing a reader earned is ever lost).
 *
 * @param {Iterable<number>} readIndices
 * @param {(string | null | undefined)[]} [roomLabels]
 * @param {unknown} [existingRaw]
 * @returns {(string | number)[]}
 */
export function serializeReadRooms(readIndices, roomLabels = [], existingRaw = []) {
  const indices = [...new Set([...readIndices].filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b);
  /** @type {(string | number)[]} */
  const out = [];
  const seen = new Set();

  for (const n of indices) {
    const label = typeof roomLabels[n - 1] === 'string' ? roomLabels[n - 1]?.trim() : '';
    const key = label || n;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }

  // Retain any previously saved signature labels not present in the current room list
  // (e.g. forward/backward compatibility across room editions).
  if (Array.isArray(existingRaw) && roomLabels.length) {
    const knownLabels = new Set(roomLabels.map((l) => (typeof l === 'string' ? l.trim() : '')).filter(Boolean));
    for (const entry of existingRaw) {
      if (typeof entry === 'string') {
        const clean = entry.trim();
        if (clean && !/^\d+$/.test(clean) && !knownLabels.has(clean) && !seen.has(clean)) {
          seen.add(clean);
          out.push(clean);
        }
      }
    }
  }

  return out;
}

/**
 * Count unique read rooms from a raw `lore.rooms.v1` chapter entry (legacy or signature-keyed).
 * @param {unknown} rawEntries
 * @returns {number}
 */
export function countReadRooms(rawEntries) {
  if (!Array.isArray(rawEntries)) return 0;
  const unique = new Set();
  for (const entry of rawEntries) {
    if (typeof entry === 'number' && Number.isInteger(entry) && entry > 0) unique.add(`#${entry}`);
    else if (typeof entry === 'string' && entry.trim()) unique.add(entry.trim());
  }
  return unique.size;
}

/**
 * Parse a room-signature URL hash (`#room:scullery_steam`) into its label, or null.
 * @param {string} hash
 * @returns {string | null}
 */
export function parseRoomSignatureHash(hash) {
  const raw = decodeURIComponent(String(hash || '').replace(/^#/, '')).trim();
  const match = /^room:([a-z0-9_-]+)$/i.exec(raw);
  return match ? match[1] : null;
}
