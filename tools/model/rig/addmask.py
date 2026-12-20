import sys,json,struct
src,png,out=sys.argv[1:4]
b=open(src,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+jl]); bl=struct.unpack('<I',b[20+jl:24+jl])[0]; B=b[20+jl+8:20+jl+8+bl]
J['images']=J['images'][:1]  # drop an older mask if any
data=open(png,'rb').read(); off=len(B); B=B+data+b'\0'*((4-len(data)%4)%4)
J['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(data)}); J['images'].append({'bufferView':len(J['bufferViews'])-1,'mimeType':'image/png'})
J['buffers']=[{'byteLength':len(B)}]; J['asset'].setdefault('extras',{})['tintMask']=1
js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
open(out,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(B))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(B))+b'BIN\0'+B)
print(out,len(data))
