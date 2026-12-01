"""Synthetic binary fixtures only; no console files or local analysis imports."""
import hashlib,struct

def state_fixture(flags=17):
    logical = bytearray(1024)
    struct.pack_into(">4sII", logical, 0, b"T2TD", 0x10000, 2)
    struct.pack_into(">IIIIQQ", logical, 48, 0x500, 192, 1, 1, 112, 0)
    struct.pack_into(">IIIIQQ", logical, 80, 0x800, 80, 1, 1, 320, 0)
    struct.pack_into(">IIQ", logical, 112, 0x500, 192, 0)
    struct.pack_into(">IIQ", logical, 320, 0x800, 80, 0)
    struct.pack_into(">II", logical, 336, 0, flags)
    if flags:
        if flags & 1:
            struct.pack_into(">Q", logical, 352, 62135596801000000)
        struct.pack_into(">Q", logical, 368, 62135596801000000)
    header = bytearray(64)
    struct.pack_into(">4sIQ", header, 0, b"T2PD", 0x10000, 1056)
    struct.pack_into(">Q", header, 32, 1)
    return bytes(header + logical + hashlib.sha256(logical).digest())

