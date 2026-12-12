import { StoreSnapshot } from '../types';

/**
 * Dual-Format Store Serializer for Titanz Ambalaj.
 * Supports both human-readable JSON (`.json`) and a custom framed Binary format (`.bin`).
 *
 * Binary Frame Layout (Big-Endian):
 * - Offset 0..3   : Magic Header `"TTNZ"` (`0x54 0x54 0x4E 0x5A`)
 * - Offset 4..5   : Binary Format Version (`uint16 = 1`)
 * - Offset 6..9   : UTF-8 Payload Byte Length (`uint32`)
 * - Offset 10..13 : FNV-1a 32-bit Integrity Checksum (`uint32`)
 * - Offset 14..N  : UTF-8 Encoded Store Snapshot Payload
 *
 * @class StoreSerializer
 */
const MAGIC_BYTES = [0x54, 0x54, 0x4e, 0x5a] as const; // "TTNZ"
const BINARY_FORMAT_VERSION = 1;
const HEADER_SIZE = 14;

/**
 * Computes an unsigned 32-bit FNV-1a checksum over a byte buffer for tamper detection.
 *
 * @param {Uint8Array} data - Byte payload to hash.
 * @returns {number} Unsigned 32-bit FNV-1a digest.
 */
function computeFnv1a32(data: Uint8Array): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < data.length; i += 1) {
    hash ^= data[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Validates that an unknown parsed value matches the required `StoreSnapshot` shape.
 *
 * @param {unknown} parsed - Untrusted parsed payload.
 * @returns {StoreSnapshot} Validated store snapshot.
 * @throws {Error} When required snapshot arrays or schemaVersion are missing.
 */
function assertValidSnapshot(parsed: unknown): StoreSnapshot {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid snapshot structure');
  }
  const candidate = parsed as Partial<StoreSnapshot>;
  if (
    typeof candidate.schemaVersion !== 'number' ||
    !Array.isArray(candidate.products) ||
    !Array.isArray(candidate.orders) ||
    !Array.isArray(candidate.logs)
  ) {
    throw new Error('Snapshot is missing required products, orders, or logs arrays');
  }
  return candidate as StoreSnapshot;
}

export class StoreSerializer {
  /**
   * Serializes a full `StoreSnapshot` into formatted, human-readable JSON text.
   *
   * @param {StoreSnapshot} snapshot - Store snapshot to export.
   * @returns {string} Pretty-printed JSON string.
   */
  public static serializeToJson(snapshot: StoreSnapshot): string {
    return JSON.stringify(snapshot, null, 2);
  }

  /**
   * Parses and validates a `StoreSnapshot` from a JSON string.
   *
   * @param {string} jsonText - Raw JSON file contents.
   * @returns {StoreSnapshot} Validated store snapshot.
   * @throws {Error} When JSON syntax is invalid or required fields are missing.
   */
  public static deserializeFromJson(jsonText: string): StoreSnapshot {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('Invalid JSON syntax in imported file');
    }
    return assertValidSnapshot(parsed);
  }

  /**
   * Encodes a `StoreSnapshot` into a binary `.bin` frame with a 14-byte `TTNZ` header
   * and an FNV-1a 32-bit integrity checksum.
   *
   * @param {StoreSnapshot} snapshot - Store snapshot to encode.
   * @returns {Uint8Array} Framed binary buffer ready for file export.
   */
  public static serializeToBinary(snapshot: StoreSnapshot): Uint8Array {
    const encoder = new TextEncoder();
    const jsonPayload = JSON.stringify(snapshot);
    const payloadBytes = encoder.encode(jsonPayload);
    const checksum = computeFnv1a32(payloadBytes);

    const buffer = new ArrayBuffer(HEADER_SIZE + payloadBytes.length);
    const view = new DataView(buffer);
    const output = new Uint8Array(buffer);

    output[0] = MAGIC_BYTES[0];
    output[1] = MAGIC_BYTES[1];
    output[2] = MAGIC_BYTES[2];
    output[3] = MAGIC_BYTES[3];

    view.setUint16(4, BINARY_FORMAT_VERSION, false);
    view.setUint32(6, payloadBytes.length, false);
    view.setUint32(10, checksum, false);

    output.set(payloadBytes, HEADER_SIZE);
    return output;
  }

  /**
   * Decodes and verifies a `TTNZ` binary frame, checking magic header, format version,
   * payload byte length, and FNV-1a checksum before parsing the snapshot.
   *
   * @param {Uint8Array} binary - Raw `.bin` file bytes.
   * @returns {StoreSnapshot} Verified store snapshot.
   * @throws {Error} When header, version, payload length, or checksum verification fails.
   */
  public static deserializeFromBinary(binary: Uint8Array): StoreSnapshot {
    if (binary.byteLength < HEADER_SIZE) {
      throw new Error('Binary file is truncated or smaller than the 14-byte TTNZ header');
    }

    for (let i = 0; i < MAGIC_BYTES.length; i += 1) {
      if (binary[i] !== MAGIC_BYTES[i]) {
        throw new Error('Invalid binary magic header; expected TTNZ format');
      }
    }

    const view = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
    const version = view.getUint16(4, false);
    if (version !== BINARY_FORMAT_VERSION) {
      throw new Error(`Unsupported binary version: ${version}`);
    }

    const expectedLength = view.getUint32(6, false);
    const expectedChecksum = view.getUint32(10, false);
    const payloadBytes = binary.subarray(HEADER_SIZE);

    if (payloadBytes.byteLength !== expectedLength) {
      throw new Error(
        `Binary payload length mismatch: expected ${expectedLength} bytes, received ${payloadBytes.byteLength}`
      );
    }

    const actualChecksum = computeFnv1a32(payloadBytes);
    if (actualChecksum !== expectedChecksum) {
      throw new Error('Binary integrity checksum failed; file may be corrupted');
    }

    const decoder = new TextDecoder('utf-8');
    const jsonText = decoder.decode(payloadBytes);
    return StoreSerializer.deserializeFromJson(jsonText);
  }

  /**
   * Renders the leading bytes of a binary frame as an uppercase hexadecimal preview string.
   *
   * @param {Uint8Array} binary - Encoded binary buffer.
   * @param {number} [maxBytes=48] - Maximum number of leading bytes to display.
   * @returns {string} Space-separated hex preview string.
   */
  public static formatHexPreview(binary: Uint8Array, maxBytes = 48): string {
    const slice = binary.subarray(0, Math.min(binary.length, maxBytes));
    const hex = Array.from(slice)
      .map((byte) => byte.toString(16).padStart(2, '0').toUpperCase())
      .join(' ');
    return binary.length > maxBytes ? `${hex} ...` : hex;
  }
}
