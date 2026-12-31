"""Pone el mismo esqueleto a todos los héroes.

Los modelos llegan como una sola malla sin huesos. Aquí se marca dónde está cada articulación y se
reparte la malla entre los huesos midiendo la distancia POR DENTRO del cuerpo: así un ala que pasa
junto a un brazo no se mueve con él. Uso: python3 rig.py <carpeta de entrada> <carpeta de salida>
"""
import json, struct, sys, os
import numpy as np
from scipy import ndimage
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components, dijkstra
from glb import Glb, yaw

# Hueso: padre, radio de su núcleo
BONES = {
    'hips': (None, .045), 'chest': ('hips', .07), 'head': ('chest', .11),
    'upperArmR': ('chest', .022), 'foreArmR': ('upperArmR', .03), 'upperArmL': ('chest', .022), 'foreArmL': ('upperArmL', .03),
    'thighR': ('hips', .03), 'shinR': ('thighR', .035), 'thighL': ('hips', .03), 'shinL': ('thighL', .035),
    'wingR': ('chest', .02), 'wingL': ('chest', .02), 'orbit': ('chest', 0)
}
mir = lambda p: [-p[0], p[1], p[2]]
def sym(**k):
    out = {}
    for name, p in k.items():
        if name.endswith('R'): out[name] = p; out[name[:-1] + 'L'] = mir(p)
        else: out[name] = p
    return out
# Coordenadas del modelo de pie, de 0 a 1 de alto; R es su derecha (-x). `z` None: se mide en la malla.
HEROES = {
    'foton': dict(sym(neck=[0,.525,.09], head=[0,.65,.09], chest=[0,.45,.12], hips=[0,.35,.12], shoulderR=[-.125,.485,None], elbowR=[-.168,.405,None], handR=[-.205,.275,None],
        hipR=[-.06,.33,None], kneeR=[-.085,.2,None], footR=[-.13,.05,.14], wingR=[-.15,.47,.055]), wingTips=[[-.2,.56,.06],[-.35,.7,.07],[-.2,.43,.06],[-.35,.47,.07],[-.33,.28,.07],[-.23,.36,.06]]),
    'hydro': dict(neck=[-.045,.405,.12], head=[-.045,.55,.12], chest=[-.045,.33,.13], hips=[-.045,.21,.13], shoulderR=[-.17,.35,None], elbowR=[-.235,.27,None], handR=[-.29,.32,.33],
        shoulderL=[.08,.35,None], elbowL=[.16,.28,None], handL=[.29,.27,.27], hipR=[-.11,.2,None], hipL=[.02,.2,None], kneeR=[-.165,.13,None], kneeL=[.085,.13,None], footR=[-.17,.04,.11], footL=[.1,.04,.11],
        wingR=[-.12,.36,.03], wingL=[.03,.36,.03], wingTips=[[-.27,.62,.0],[-.27,.45,-.02],[-.4,.8,-.08],[-.42,.62,-.12],[-.4,.48,-.12],[-.4,.34,-.1]], wingTipsL=[[.16,.62,.0],[.18,.45,-.04],[.28,.78,-.14],[.29,.6,-.18],[.25,.4,-.16],[.12,.3,-.1]], yaw=45),
    'aero': dict(neck=[-.005,.505,.1], head=[-.01,.66,.12], chest=[-.01,.43,.12], hips=[-.01,.31,.1], shoulderR=[-.12,.455,None], elbowR=[-.2,.375,None], handR=[-.37,.4,None],
        shoulderL=[.11,.455,None], elbowL=[.16,.385,None], handL=[.28,.32,None], hipR=[-.08,.3,None], hipL=[.06,.3,None], kneeR=[-.13,.2,None], kneeL=[.09,.2,None], footR=[-.155,.06,None], footL=[.14,.06,None],
        wingR=[-.12,.52,-.02], wingL=[.1,.52,-.02], wingTips=[[-.23,.74,-.06],[-.3,.88,-.13],[-.25,.58,-.07],[-.42,.69,-.2],[-.4,.47,-.15],[-.19,.45,-.05],[-.32,.29,-.17]], wingTipsL=[[.22,.74,-.06],[.31,.88,-.13],[.23,.58,-.07],[.42,.69,-.2],[.39,.47,-.15],[.18,.45,-.05],[.3,.29,-.17]]),
    'termo': dict(neck=[0,.515,.04], head=[0,.7,.03], chest=[0,.43,.03], hips=[0,.29,.02], shoulderR=[-.165,.49,None], elbowR=[-.22,.37,None], handR=[-.28,.42,.32],
        shoulderL=[.165,.49,None], elbowL=[.24,.4,None], handL=[.34,.26,None], hipR=[-.09,.28,None], hipL=[.09,.28,None], kneeR=[-.13,.19,None], kneeL=[.13,.19,None], footR=[-.17,.05,None], footL=[.17,.05,None],
        wingR=[-.14,.56,-.1], wingL=[.14,.56,-.1], wingTips=[[-.23,.74,-.12],[-.29,.9,-.15],[-.25,.6,-.16],[-.4,.66,-.25],[-.24,.48,-.14],[-.4,.41,-.25]], wingTipsL=[[.23,.74,-.12],[.29,.9,-.15],[.25,.6,-.16],[.4,.66,-.25],[.24,.48,-.14],[.4,.41,-.25]]),
    'magne': dict(sym(neck=[0,.45,-.01], head=[0,.59,-.01], chest=[0,.375,.0], hips=[0,.25,.0], shoulderR=[-.12,.4,None], elbowR=[-.165,.345,None], handR=[-.275,.32,.15],
        hipR=[-.06,.255,None], kneeR=[-.125,.17,None], footR=[-.17,.05,None], wingR=[-.05,.4,-.06]), orbit=[0,.5,-.08]),
    'aton': dict(neck=[.01,.405,-.03], head=[.02,.6,-.06], chest=[.01,.33,-.02], hips=[0,.2,-.06], shoulderR=[-.12,.375,None], elbowR=[-.2,.32,None], handR=[-.25,.43,.22],
        shoulderL=[.15,.375,None], elbowL=[.23,.305,None], handL=[.34,.205,None], hipR=[-.08,.21,None], hipL=[.08,.21,None], kneeR=[-.125,.15,None], kneeL=[.125,.15,None], footR=[-.16,.045,None], footL=[.16,.045,None],
        wingR=[-.05,.36,-.12], wingL=[.05,.36,-.12]),
    'kinetrix': dict(neck=[.0,.49,.0], head=[.0,.6,.03], chest=[0,.42,.0], hips=[0,.31,.0], shoulderR=[-.12,.46,None], elbowR=[-.185,.435,None], handR=[-.22,.49,.17],
        shoulderL=[.13,.44,None], elbowL=[.2,.43,None], handL=[.29,.365,.16], hipR=[-.06,.3,.0], hipL=[.05,.3,.03], kneeR=[-.11,.21,-.02], kneeL=[.06,.21,.11], footR=[-.115,.16,-.155], footL=[.055,.07,.18],
        wingR=[-.05,.52,-.09], wingL=[.05,.52,-.09], yaw=20, mirrorArm=True,
        only=[(['foreArmR', 'upperArmR'], (-1, -.105), (.36, .578), (.0, 1)), (['head'], (-1, 1), (.62, 2), (-1, -.04))]),
    'h2nova': dict(neck=[0,.52,0], head=[0,.68,-.03], chest=[0,.44,.02], hips=[0,.32,0], shoulderR=[-.125,.49,None], elbowR=[-.175,.405,None], handR=[-.19,.43,.2],
        shoulderL=[.13,.49,None], elbowL=[.18,.4,None], handL=[.2,.285,None], hipR=[-.07,.31,None], hipL=[.07,.31,None], kneeR=[-.12,.2,None], kneeL=[.12,.2,None], footR=[-.15,.05,None], footL=[.15,.05,None],
        wingR=[-.06,.45,-.11], wingL=[.06,.45,-.11], wingTips=[[-.13,.36,-.14],[-.22,.27,-.13],[-.28,.18,-.06],[-.32,.13,.0]], wingTipsL=[[.13,.36,-.14],[.22,.27,-.13],[.28,.18,-.06],[.32,.15,.0]], attach='foreArmR'),
    'quantum': dict(sym(neck=[0,.545,.05], head=[0,.68,.06], chest=[0,.46,.07], hips=[0,.35,.07], shoulderR=[-.125,.48,None], elbowR=[-.16,.4,None], handR=[-.185,.28,None],
        hipR=[-.055,.33,None], kneeR=[-.075,.215,None], footR=[-.08,.08,.09], wingR=[-.06,.48,-.06]), wingTips=[[-.13,.48,-.1],[-.24,.6,-.18],[-.24,.72,-.26],[-.09,.35,-.11],[-.16,.22,-.17],[-.25,.08,-.12]], orbit=[0,.5,.05])
}
JOINT = {'hips': 'hips', 'head': 'neck', 'upperArmR': 'shoulderR', 'foreArmR': 'elbowR', 'upperArmL': 'shoulderL', 'foreArmL': 'elbowL',
         'thighR': 'hipR', 'shinR': 'kneeR', 'thighL': 'hipL', 'shinL': 'kneeL', 'wingR': 'wingR', 'wingL': 'wingL'}
TIP = {'hips': 'chest', 'chest': 'neck', 'head': 'head', 'upperArmR': 'elbowR', 'foreArmR': 'handR', 'upperArmL': 'elbowL', 'foreArmL': 'handL',
       'thighR': 'kneeR', 'shinR': 'footR', 'thighL': 'kneeL', 'shinL': 'footL'}
H = .01

def rig(id, src, dst):
    M = HEROES[id]; g = Glb(f'{src}/{id}.glb')
    if g.j.get('skins'): raise SystemExit(f'{id} ya tiene huesos')
    P, N, UV, F = g.geo(); turn = M.get('yaw', 0); P = yaw(P, turn); N = yaw(N, turn)
    L = {k: list(v) for k, v in M.items() if isinstance(v, list) and k[:8] != 'wingTips' and k != 'only'}
    for k, p in L.items():
        if p[2] is None:
            near = np.hypot(P[:, 0] - p[0], P[:, 1] - p[1]) < .022; z = P[near, 2]
            # Lo de adelante: las alas quedan detrás
            z = z[z > np.max(z) - .16]; p[2] = float((z.min() + z.max()) / 2)
    # Se centra: caderas sobre el origen
    shift = np.array([L['hips'][0], 0, (L['footR'][2] + L['footL'][2]) / 2 if id != 'kinetrix' else L['hips'][2]])
    P = P - shift.astype(P.dtype); L = {k: (np.array(p) - shift) for k, p in L.items()}
    tips = {s: [np.array(t) - shift for t in (M.get('wingTips' + s) or ([mir(t) for t in M.get('wingTips', [])] if s == 'L' else M.get('wingTips', [])))] for s in 'RL'}
    joints = {b: L[JOINT[b]] for b in JOINT}
    joints['chest'] = L['hips'] * .45 + L['chest'] * .55; joints['orbit'] = L.get('orbit', L['chest'])
    ends = {b: L[TIP[b]] for b in TIP}
    for s in 'RL': ends['wing' + s] = np.mean(tips[s], 0) if tips[s] else joints['wing' + s] + np.array([0, .1, -.05])
    ends['orbit'] = joints['orbit'] + np.array([0, .1, 0])

    # Volumen: cáscara densa de la malla, rellena por dentro
    lo = P.min(0) - .03; dim = np.ceil((P.max(0) + .03 - lo) / H).astype(int)
    vox = np.zeros(dim, bool); tri = P[F]
    for a in np.linspace(0, 1, 6):
        for b in np.linspace(0, 1 - a, max(1, round((1 - a) * 5) + 1)):
            q = tri[:, 0] * (1 - a - b) + tri[:, 1] * a + tri[:, 2] * b; i = ((q - lo) / H).astype(int); vox[i[:, 0], i[:, 1], i[:, 2]] = True
    vox = ndimage.binary_fill_holes(vox)
    idx = np.full(dim, -1); cells = np.argwhere(vox); idx[vox] = np.arange(len(cells)); centers = lo + (cells + .5) * H
    A, B, W = [], [], []
    for d in [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if (x, y, z) > (0, 0, 0)]:
        n = cells + d; ok = ((n >= 0) & (n < dim)).all(1); t = np.full(len(cells), -1); t[ok] = idx[n[ok, 0], n[ok, 1], n[ok, 2]]; k = t >= 0
        A.append(np.arange(len(cells))[k]); B.append(t[k]); W.append(np.full(k.sum(), np.linalg.norm(d) * H))
    A, B, W = map(np.concatenate, (A, B, W)); G = coo_matrix((W, (A, B)), shape=(len(cells),) * 2).tocsr()

    def seg(a, b, X):
        ab = b - a; t = np.clip(((X - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); return np.linalg.norm(X - (a + t[:, None] * ab), axis=1)
    names = list(BONES); D = np.full((len(names), len(cells)), np.inf)
    for i, b in enumerate(names):
        if b == 'orbit' or (b[:4] == 'wing' and not tips[b[4]]): continue
        r = BONES[b][1]
        if b == 'hips': d = seg(L['hipR'] * .7 + L['hipL'] * .3, L['hipL'] * .7 + L['hipR'] * .3, centers)
        elif b == 'chest': d = seg(joints['chest'], L['neck'] - [0, .05, 0], centers)
        elif b == 'head': d = seg(L['head'] + [-.05, 0, 0], L['head'] + [.05, 0, 0], centers)
        elif b[:4] == 'wing': d = np.min([seg(joints[b] * .3 + tips[b[4]][0] * .7, tips[b[4]][0], centers)] + [seg(t, t, centers) for t in tips[b[4]]], 0)
        else: d = seg(joints[b] * .75 + ends[b] * .25, ends[b], centers)
        seeds = np.flatnonzero(d < r)
        if len(seeds) == 0: seeds = np.array([np.argmin(d)])
        D[i] = dijkstra(G, directed=False, indices=seeds, min_only=True)
    v = np.minimum(((P - lo) / H).astype(int), dim - 1); Dv = D[:, idx[v[:, 0], v[:, 1], v[:, 2]]].T
    loose = ~np.isfinite(Dv).any(1)
    w = 1 / (Dv + .006) ** 5; w[~np.isfinite(w)] = 0
    floats = M.get('attach', 'orbit' if 'orbit' in M else None)
    if loose.any():
        if floats: w[loose] = 0; w[loose, names.index(floats)] = 1
        else:
            from scipy.spatial import cKDTree
            w[loose] = w[~loose][cKDTree(P[~loose]).query(P[loose])[1]]
    # Donde dos partes se tocan al esculpir, la distancia no alcanza a distinguirlas
    for bones, (x0, x1), (y0, y1), (z0, z1) in M.get('only', []):
        Q0 = P + shift; box = (Q0[:, 0] >= x0) & (Q0[:, 0] <= x1) & (Q0[:, 1] >= y0) & (Q0[:, 1] <= y1) & (Q0[:, 2] >= z0) & (Q0[:, 2] <= z1)
        keep = np.isin(names, bones); w[np.ix_(box, ~keep)] = 0; empty = box & (w.sum(1) == 0); w[empty, names.index(bones[0])] = 1
    w /= w.sum(1, keepdims=True)
    # Un suavizado corto por la malla, para que las junturas doblen sin romperse
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1
    first = np.zeros(n, int); first[inv] = np.arange(len(P)); u = w[first]; Fw = inv[F]
    # Al esculpir, un puño apoyado en el casco quedó soldado a él: se corta, o se estiraría como chicle
    label = u.argmax(1); allowed = np.zeros((len(names),) * 2, bool)
    for i, n_ in enumerate(names):
        for k, m_ in enumerate(names):
            near = i == k or BONES[n_][0] == m_ or BONES[m_][0] == n_
            trunk = n_ in ('hips', 'chest', 'head') and m_ in ('hips', 'chest', 'head')
            allowed[i, k] = near or trunk or {n_, m_} <= {'chest', 'upperArmR', 'upperArmL', 'wingR', 'wingL', 'thighR', 'thighL'}
    if M.get('mirrorArm'):
        # Un brazo que se esculpió metido bajo el casco no se puede despegar: se usa el otro, reflejado
        arms = {names.index('upperArmL'): names.index('upperArmR'), names.index('foreArmL'): names.index('foreArmR')}
        lost_arm = np.isin(label[Fw], list(arms.values())).any(1)
    # Migas: trocitos que el corte dejó sueltos en el aire
    def crumbs(tri):
        c = connected_components(coo_matrix((np.ones(len(tri) * 2), (np.r_[tri[:, 0], tri[:, 1]], np.r_[tri[:, 1], tri[:, 2]])), shape=(n, n)), directed=False)[1][tri[:, 0]]; return np.bincount(c)[c] < 60
    T = label[Fw]; ok = allowed[T[:, 0], T[:, 1]] & allowed[T[:, 1], T[:, 2]] & allowed[T[:, 2], T[:, 0]]; ok &= ~lost_arm if M.get('mirrorArm') else True; before = crumbs(Fw); kept = np.flatnonzero(ok); ok[kept[crumbs(Fw[ok]) & ~before[kept]]] = False; cut = int((~ok).sum()); gone = Fw[~ok]; F = F[ok]; Fw = Fw[ok]
    e = np.vstack([Fw[:, [0, 1]], Fw[:, [1, 2]], Fw[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]]); adj = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr(); adj.data[:] = 1
    S = diags(1 / np.maximum(1, np.asarray(adj.sum(1)).ravel())) @ adj
    for _ in range(3): u = .5 * u + .5 * (S @ u)
    w = u[inv]
    # Se tapan los huecos que dejó el corte, con el color de su borde
    if cut:
        code = lambda a, b: a.astype(np.int64) * n + b
        edges = lambda t: np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
        left = edges(Fw); lost = edges(gone); src = np.concatenate([F[:, 0], F[:, 1], F[:, 2]]); dst_ = np.concatenate([F[:, 1], F[:, 2], F[:, 0]])
        rim = np.isin(code(left[:, 0], left[:, 1]), code(lost[:, 1], lost[:, 0])); E = left[rim]; ea, eb = src[rim], dst_[rim]
        # Los bordes de partes distintas no se juntan aunque estén pegados
        lab = label[E[:, 0]]; group = {'head': 0, 'chest': 1, 'hips': 1}
        side = np.array([group.get(names[k], 2 + k) for k in range(len(names))])[lab]
        node = E[:, 0] * 64 + side; node2 = E[:, 1] * 64 + side; ids, both_ = np.unique(np.concatenate([node, node2]), return_inverse=True); m = len(E)
        _, part = connected_components(coo_matrix((np.ones(m), (both_[:m], both_[m:])), shape=(len(ids),) * 2), directed=False); part = part[both_[:m]]
        nP, nN, nU, nW, nF = [P], [N], [UV], [w], [F]; at = len(P)
        for c in np.unique(part):
            k = part == c; a_, b_ = ea[k], eb[k]
            if len(a_) < 3: continue
            if M.get('mirrorArm') and P[a_, 0].mean() < 0 and side[k][0] != 1: continue
            mid = P[a_].mean(0); out = np.cross(P[b_] - mid, P[a_] - mid).sum(0); out = out / (np.linalg.norm(out) + 1e-9); q = len(a_)
            # Cada gajo lleva el color de su pedazo de borde
            nP += [P[a_], P[b_], np.tile(mid, (q, 1))]; nN += [np.tile(out, (3 * q, 1))]; nU += [UV[a_]] * 3; nW += [w[a_], w[b_], np.tile(w[a_].mean(0), (q, 1))]
            i = np.arange(q); nF.append(np.stack([at + q + i, at + i, at + 2 * q + i], 1)); at += 3 * q
        if M.get('mirrorArm'):
            own = np.isin(label[Fw], list(arms)).all(1); used, back = np.unique(F[own], return_inverse=True); flip = np.array([-1, 1, 1])
            nP.append(P[used] * flip); nN.append(N[used] * flip); nU.append(UV[used]); mw = w[used].copy()
            for l_, r_ in arms.items(): mw[:, r_] = w[used][:, l_]; mw[:, l_] = 0
            nW.append(mw); nF.append(back.reshape(-1, 3)[:, ::-1] + at); at += len(used)
            # Lo que el brazo tapaba del casco y del pecho se completa con el otro lado, reflejado
            from scipy.spatial import cKDTree
            for bone in ('head', 'chest'):
                b_ = names.index(bone); same = (label[Fw] == b_).all(1); mids = P[F].mean(1); near = cKDTree(np.vstack([mids[same], P[F[same]].reshape(-1, 3)]))
                src_ = same & (mids[:, 0] > (.02 if bone == 'head' else .075)) & (mids[:, 1] > .33) & (mids[:, 1] < .62); far = near.query(mids[src_] * flip)[0] > .009; pick = F[src_][far]
                if not len(pick): continue
                # Un anillo más, para que el borde quede tapado
                pick = F[src_][np.isin(Fw[src_], np.unique(Fw[src_][far])).any(1)]
                used, back = np.unique(pick, return_inverse=True); nP.append(P[used] * flip); nN.append(N[used] * flip); nU.append(UV[used]); solid = np.zeros((len(used), len(names)), w.dtype); solid[:, b_] = 1; nW.append(solid); nF.append(back.reshape(-1, 3)[:, ::-1] + at); at += len(used)
        P, N, UV, w, F = (np.concatenate(x) for x in (nP, nN, nU, nW, nF)); P = P.astype('<f4'); N = N.astype('<f4'); UV = UV.astype('<f4')
    order = np.argsort(-w, 1)[:, :4]; top = np.take_along_axis(w, order, 1); top[top < .02] = 0; top /= top.sum(1, keepdims=True)
    q = np.floor(top * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    J = np.where(q > 0, order, 0).astype(np.uint8); Q = q.astype(np.uint8)

    if M.get('mirrorArm'):
        for k in ('shoulder', 'elbow', 'hand'): L[k + 'R'] = L[k + 'L'] * [-1, 1, 1]
        joints['upperArmR'], joints['foreArmR'] = L['shoulderR'], L['elbowR']; ends['upperArmR'], ends['foreArmR'] = L['elbowR'], L['handR']
    # Archivo: la misma malla, más huesos y pesos
    j = g.j; b = bytearray(g.bin); prim = j['meshes'][0]['primitives'][0]
    def put(i, data):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); raw = data.astype('<f4').tobytes(); b[o:o + len(raw)] = raw
    grown = len(P) != j['accessors'][prim['attributes']['POSITION']]['count']
    if not grown: put(prim['attributes']['POSITION'], P); put(prim['attributes']['NORMAL'], N)
    LATER = []
    a = j['accessors'][prim['attributes']['POSITION']]; a['min'] = P.min(0).astype(float).tolist(); a['max'] = P.max(0).astype(float).tolist()
    def add(data, ctype, kind, **extra):
        while len(b) % 4: b.append(0)
        raw = data.tobytes(); j['bufferViews'].append({'buffer': 0, 'byteOffset': len(b), 'byteLength': len(raw)}); b.extend(raw)
        j['accessors'].append({'bufferView': len(j['bufferViews']) - 1, 'componentType': ctype, 'count': len(data), 'type': kind, **extra}); return len(j['accessors']) - 1
    if grown:
        # Se reemplaza la geometría entera; la imagen y el resto del archivo quedan como estaban
        keep = {bv for im in j.get('images', []) for bv in [im.get('bufferView')] if bv is not None}
        old = j['bufferViews']; nb = bytearray(); order_ = {}
        for i in sorted(keep):
            o = old[i].get('byteOffset', 0); order_[i] = len(order_)
            while len(nb) % 4: nb.append(0)
            LATER.append({'buffer': 0, 'byteOffset': len(nb), 'byteLength': old[i]['byteLength']}); nb.extend(b[o:o + old[i]['byteLength']])
        for im in j.get('images', []): im['bufferView'] = order_[im['bufferView']]
        j['bufferViews'] = LATER; j['accessors'] = []; b[:] = nb
        prim['attributes'] = {'POSITION': add(P, 5126, 'VEC3', min=P.min(0).astype(float).tolist(), max=P.max(0).astype(float).tolist()), 'NORMAL': add(N, 5126, 'VEC3'), 'TEXCOORD_0': add(UV, 5126, 'VEC2')}
    if cut: prim['indices'] = add(F.astype('<u4').reshape(-1, 1), 5125, 'SCALAR')
    prim['attributes']['JOINTS_0'] = add(J, 5121, 'VEC4'); prim['attributes']['WEIGHTS_0'] = add(Q, 5121, 'VEC4', normalized=True)
    ibm = np.tile(np.eye(4, dtype='<f4'), (len(names), 1, 1))
    for i, n_ in enumerate(names): ibm[i, 3, :3] = -joints[n_]
    base = len(j['nodes']); r5 = lambda p: [round(float(c), 5) for c in p]
    for n_ in names:
        parent = BONES[n_][0]; at = joints[n_] - (joints[parent] if parent else 0)
        j['nodes'].append({'name': n_, 'translation': r5(at), 'extras': {'tip': r5(ends[n_] - joints[n_])}})
    for i, n_ in enumerate(names):
        kids = [base + k for k, c in enumerate(names) if BONES[c][0] == n_]
        if kids: j['nodes'][base + i]['children'] = kids
    j['skins'] = [{'joints': [base + i for i in range(len(names))], 'inverseBindMatrices': add(ibm.reshape(-1, 16), 5126, 'MAT4'), 'skeleton': base}]
    j['nodes'][0]['skin'] = 0; j['scenes'][0]['nodes'].append(base); j['asset']['extras'] = {'orbiRig': 1}
    while len(b) % 4: b.append(0)
    j['buffers'][0]['byteLength'] = len(b); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    os.makedirs(dst, exist_ok=True)
    with open(f'{dst}/{id}.glb', 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(b))); f.write(struct.pack('<II', len(t), 0x4E4F534A) + t); f.write(struct.pack('<II', len(b), 0x004E4942) + bytes(b))
    share = np.bincount(J[:, 0], minlength=len(names)); print(id, dict(zip(names, share.tolist())), 'sueltos', int(loose.sum()), 'cortes', cut)
    return P, N, J[:, 0], {**{k: v for k, v in L.items()}}

if __name__ == '__main__':
    import colorsys; from plot import plot
    col = np.array([[int(255 * c) for c in colorsys.hsv_to_rgb(i / 14 * .93, .75 if i % 2 else .45, 1)] for i in range(14)], float); marks = '--marcas' in sys.argv
    for id in HEROES:
        P, N, top, L = rig(id, sys.argv[1], sys.argv[2])
        if marks: plot(P, N, f'm_{id}.png', L, col=col[top])
