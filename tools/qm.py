"""QM container: uint32 header length, JSON header {meta, arrays: {name: [dtype, shape, offset]}}, then 4-byte aligned raw arrays."""
import json, struct
import numpy as np
def save(path, arrays, meta=None):
    head, blobs, off = {}, [], 0
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); b = a.tobytes(); b += b'\0' * (-len(b) % 4); head[k] = [a.dtype.name, list(a.shape), off]; blobs.append(b); off += len(b)
    h = json.dumps(dict(meta=meta or {}, arrays=head), ensure_ascii=False).encode(); h += b' ' * (-len(h) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<I', len(h)) + h + b''.join(blobs))
