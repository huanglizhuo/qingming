"""Collect bodies, heads and animals into data/figures.qm (y up, z forward), with smooth normals for every frame.
Run: python3 tools/figures.py"""
import pathlib, numpy as np, qm
D = pathlib.Path(__file__).resolve().parent.parent / 'data'; Q = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], np.float32); Q4 = np.eye(4); Q4[:3, :3] = Q
def normals(P, T):
    q = P[T]; f = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); n = np.zeros_like(P); [np.add.at(n, T[:, i], f) for i in range(3)]; return n / (np.linalg.norm(n, axis=1)[:, None] + 1e-12)
A, M = {}, {}
for kind in ('people', 'heads', 'beasts'):
    for p in sorted((D / kind).glob('*.npz')):
        z = np.load(p); n = f'{kind[0]}/{p.stem}'; T = z['tri'].astype(np.uint32); P = z['pos'] @ Q.T
        A |= {f'{n}/P': P.astype(np.float32), f'{n}/N': np.array([normals(x, T) for x in P], np.float32), f'{n}/R': (z['rest'] @ Q.T).astype(np.float32), f'{n}/T': T, f'{n}/C': z['col'].astype(np.float32), f'{n}/Z': z['zone'].astype(np.uint8)}
        M[n] = dict(head=[(Q4 @ m @ Q4.T).round(5).ravel().tolist() for m in z['head']], grip=(z['grip'] @ Q.T).round(4).tolist()) if 'head' in z else dict(base=z['base'].round(4).tolist()) if 'base' in z else {}
qm.save(D / 'figures.qm', A, M); print(len(M), 'figures')
