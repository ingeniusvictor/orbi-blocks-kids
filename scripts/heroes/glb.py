import struct,json,numpy as np
T={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}; C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.bin=b[20+n+8:]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); c=C[a['type']]
        return np.frombuffer(s.bin,T[a['componentType']],a['count']*c,o).reshape(-1,c).copy()
    def geo(s):
        p=s.j['meshes'][0]['primitives'][0]; at=p['attributes']; return s.acc(at['POSITION']),s.acc(at['NORMAL']),s.acc(at['TEXCOORD_0']),s.acc(p['indices']).reshape(-1,3).astype(np.int64)
def yaw(P,deg):
    a=np.radians(deg); c,s=np.cos(a),np.sin(a); Q=P.copy(); Q[:,0]=c*P[:,0]+s*P[:,2]; Q[:,2]=-s*P[:,0]+c*P[:,2]; return Q
