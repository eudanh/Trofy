"""Bounded offline readers for copies supplied by the user. GPL-3.0-or-later.

Format provenance: TrophySync 15b153467f4b10a3932e566b6657ded7d82d6a36;
see docs/DATA_SOURCES.md. Never opens a console or writes a source file.
"""
import hashlib
import json
import struct
from pathlib import Path


def u32(data, offset):
    return struct.unpack_from(">I", data, offset)[0]


def u64(data, offset):
    return struct.unpack_from(">Q", data, offset)[0]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "Duplicate JSON key")
        result[key] = value
    return result


def strict_json(data):
    require(len(data) <= 1024 * 1024, "Metadata too large")
    return json.loads(data.decode("utf-8"), object_pairs_hook=unique_object,
                      parse_constant=lambda _: (_ for _ in ()).throw(ValueError("Invalid number")))


def trophy_state(data: bytes):
    require(64 <= len(data) <= 2 * 1024 * 1024, "State size out of bounds")
    require(data[:4] == b"T2PD" and u32(data, 4) == 0x10000 and u64(data, 8) == 1056,
            "Unsupported T2PD version")
    require(not any(data[16:32] + data[40:64]), "Unknown T2PD fields")
    pages = u64(data, 32)
    require(0 < pages <= 1024 and len(data) == 64 + pages * 1056, "Invalid page count")
    logical = bytearray()
    for offset in range(64, len(data), 1056):
        page = data[offset:offset + 1024]
        require(hashlib.sha256(page).digest() == data[offset + 1024:offset + 1056], "Page digest mismatch")
        logical.extend(page)
    require(logical[:4] == b"T2TD" and u32(logical, 4) == 0x10000 and not any(logical[12:48]),
            "Unsupported T2TD header")
    count = u32(logical, 8)
    require(0 < count <= 64 and 48 + count * 32 <= len(logical), "Invalid directory")
    end = 48 + count * 32
    sections = {}
    previous = 0
    for index in range(count):
        at = 48 + index * 32
        tag, size, version, repeat = struct.unpack_from(">IIII", logical, at)
        offset = u64(logical, at + 16)
        require(tag > previous and version == 1 and 0 < repeat <= 4096 and u64(logical, at + 24) == 0,
                "Unsupported directory entry")
        previous = tag
        require(offset == end and offset + repeat * (size + 16) <= len(logical), "Record bounds invalid")
        entries = []
        for ordinal in range(repeat):
            at = offset + ordinal * (size + 16)
            require(u32(logical, at) == tag and u32(logical, at + 4) == size and u64(logical, at + 8) == 0,
                    "Record header mismatch")
            entries.append(bytes(logical[at + 16:at + 16 + size]))
        sections[tag] = (size, entries)
        end = offset + repeat * (size + 16)
    require(not any(logical[end:]), "Unknown trailing state bytes")
    require(0x500 in sections and 0x800 in sections, "Missing trophy records")
    defsize, definitions = sections[0x500]
    statesize, states = sections[0x800]
    require(defsize == 192 and statesize == 80 and len(definitions) == len(states), "Unsupported state schema")
    result = []
    for ordinal, (definition, state) in enumerate(zip(definitions, states)):
        require(u32(definition, 0) == ordinal == u32(state, 0), "Trophy identity mismatch")
        flags, first, second = u32(state, 4), u64(state, 16), u64(state, 32)
        epoch = 62135596800000000
        valid_times = all(epoch <= t <= epoch + 253402300799999999 for t in (first, second))
        earned = False if flags == first == second == 0 else True if flags == 17 and valid_times else None
        result.append({"index": ordinal, "earned": earned, "raw_flags": flags,
                       "first_time_us": first - epoch if earned else None})
    return result


def ucp_metadata(path: Path):
    # Hash the container in chunks, but load only its directory and JSON metadata.
    # Artwork, sometimes tens of MiB, is not loaded into memory.
    with path.open("rb") as source:
        size = path.stat().st_size
        require(96 <= size <= 64 * 1024 * 1024, "UCP size out of bounds")
        header = source.read(96)
        require(u32(header, 0) == 0xB228C60A and u32(header, 4) == 1 and u64(header, 8) == size
                and u32(header, 20) == 64, "Unsupported UCP header")
        count = u32(header, 16)
        require(0 < count <= 4096 and 96 + count * 64 <= size, "UCP directory out of bounds")
        table = source.read(count * 64)
        entries = {}
        ranges = []
        for index in range(count):
            row = table[index * 64:(index + 1) * 64]
            name, _, padding = row[:32].partition(b"\0")
            require(name and not any(padding) and all(32 <= c <= 126 for c in name)
                    and b"/" not in name and b"\\" not in name and name not in (b".", b".."), "Invalid UCP name")
            name = name.decode("ascii")
            require(name not in entries, "Duplicate UCP entry")
            offset, length = u64(row, 32), u64(row, 40)
            require(96 + count * 64 <= offset <= size and length <= size - offset, "UCP entry bounds")
            entries[name] = (offset, length)
            if length:
                ranges.append((offset, offset + length))
        ranges.sort()
        require(all(a[1] <= b[0] for a, b in zip(ranges, ranges[1:])), "Overlapping UCP entries")
        source.seek(0)
        digest = hashlib.sha1()
        digest.update(source.read(28))
        source.read(20)
        digest.update(bytes(20))
        while chunk := source.read(65536):
            digest.update(chunk)
        require(digest.digest() == header[28:48], "UCP digest mismatch")

        def read_json(name):
            require(name in entries, "Missing " + name)
            offset, length = entries[name]
            require(0 < length <= 1024 * 1024, "JSON entry size invalid")
            source.seek(offset)
            return strict_json(source.read(length))

        conf = read_json("tropconf.json")
        language = conf.get("defaultLanguage")
        require(isinstance(language, str) and len(language) <= 15 and all(c.isascii() and (c.isalnum() or c == "-") for c in language), "Invalid language")
        localized = "tropmeta_pt-BR.json" if "tropmeta_pt-BR.json" in entries else "tropmeta_" + language + ".json"
        metadata = read_json(localized)
        return {"conf": conf, "metadata": metadata, "language_entry": localized,
                "entry_names": list(entries), "container_digest_valid": True}
