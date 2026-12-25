/**
 * Pure TypeScript PKZIP archive generator (STORE method with CRC-32)
 * Zero external dependencies — produces standards-compliant .zip files
 * readable by unzip, Windows Explorer, macOS Archive Utility, and 7-Zip.
 */

import {
  CPP_SOURCE_MODULES,
  CSHARP_SOURCE_MODULES,
  FLUTTER_SOURCE_MODULES,
  GAL_SOURCE_MODULES,
  KOTLIN_SOURCE_MODULES,
  RUST_SOURCE_MODULES,
} from './sourceCatalog';

export interface ZipEntry {
  path: string;
  content: string;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function getDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getSeconds() >>> 1) & 0x1f);
  return { dosTime, dosDate };
}

export function createZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const { dosTime, dosDate } = getDosDateTime(new Date());

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const dataBytes = encoder.encode(entry.content);
    const checksum = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local header signature
    lv.setUint16(4, 20, true); // Version needed (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method: STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central header signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Method: STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal attributes
    cv.setUint32(38, 0, true); // External attributes
    cv.setUint32(42, localOffset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    localOffset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature
  ev.setUint16(4, 0, true); // Disk number
  ev.setUint16(6, 0, true); // Central dir start disk
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, localOffset, true);
  ev.setUint16(20, 0, true); // Comment length

  const parts: BlobPart[] = [
    ...localParts.map((u) => u as unknown as BlobPart),
    ...centralParts.map((u) => u as unknown as BlobPart),
    endRecord as unknown as BlobPart,
  ];
  return new Blob(parts, { type: 'application/zip' });
}

const CMAKE_README = `# Symphony Web Kit — Native CMake Build Bundle

This archive contains the cross-platform C++20 CMake project at the root
along with companion GAL implementations in C# (.NET 8), Rust, Flutter (Dart),
Kotlin, and TypeScript under \`bindings/\`.

## Quick Start (CMake 3.22+)

\`\`\`bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
./build/symphony_gal_cli
\`\`\`

## CMake Options

- \`SYMPHONY_ENABLE_OROCHI=ON\` — AMD Orochi dynamic HIP/CUDA backend
- \`SYMPHONY_ENABLE_RTXKIT=ON\` — NVIDIA RTX Kit backend
- \`SYMPHONY_ENABLE_OPENCL=ON\` — OpenCL 3.0 compute backend

## Included Directories

- \`CMakeLists.txt\`, \`symphony_gal.hpp\`, \`symphony_backends.cpp\`, \`symphony_main.cpp\`
- \`bindings/csharp/\` — .NET 8 P/Invoke host & managed GAL
- \`bindings/rust/\` — Rust 2021 Cargo crate
- \`bindings/flutter/\` — Flutter / Dart 3 package & widget shell
- \`bindings/kotlin/\` — Kotlin 2.0 Gradle project
- \`bindings/typescript/\` — Web TypeScript GAL reference modules
`;

export function buildCmakeExportEntries(includeBindings: boolean): ZipEntry[] {
  const rootPrefix = 'symphony-webkit-cmake/';
  const entries: ZipEntry[] = [
    { path: `${rootPrefix}README.md`, content: CMAKE_README },
    ...CPP_SOURCE_MODULES.map((m) => ({
      path: `${rootPrefix}${m.path.replace(/^native\/cpp\//, '')}`,
      content: m.code,
    })),
  ];

  if (includeBindings) {
    entries.push(
      ...CSHARP_SOURCE_MODULES.map((m) => ({
        path: `${rootPrefix}bindings/${m.path.replace(/^native\//, '')}`,
        content: m.code,
      })),
      ...RUST_SOURCE_MODULES.map((m) => ({
        path: `${rootPrefix}bindings/${m.path.replace(/^native\//, '')}`,
        content: m.code,
      })),
      ...FLUTTER_SOURCE_MODULES.map((m) => ({
        path: `${rootPrefix}bindings/${m.path.replace(/^native\//, '')}`,
        content: m.code,
      })),
      ...KOTLIN_SOURCE_MODULES.map((m) => ({
        path: `${rootPrefix}bindings/${m.path.replace(/^native\//, '')}`,
        content: m.code,
      })),
      ...GAL_SOURCE_MODULES.map((m) => ({
        path: `${rootPrefix}bindings/typescript/${m.path.replace(/^src\/engine\/gal\//, '')}`,
        content: m.code,
      }))
    );
  }

  return entries;
}

export function downloadCmakeZip(includeBindings = true): { fileCount: number; filename: string } {
  const filename = includeBindings
    ? 'symphony-webkit-cmake-full.zip'
    : 'symphony-webkit-cmake.zip';
  const entries = buildCmakeExportEntries(includeBindings);
  const blob = createZipBlob(entries);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { fileCount: entries.length, filename };
}
