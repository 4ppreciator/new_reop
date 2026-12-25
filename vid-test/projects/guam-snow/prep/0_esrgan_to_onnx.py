# Convert SRVGGNetCompact .pth (zip pickle) -> ONNX without torch
import zipfile,pickle,numpy as np,onnx,sys
from onnx import helper as H,numpy_helper as N,TensorProto as T
class FS:
    def __init__(s,k): s.k=k
def load(p):
    z=zipfile.ZipFile(p); root=[n for n in z.namelist() if n.endswith("data.pkl")][0][:-8]
    class U(pickle.Unpickler):
        def find_class(self,m,n):
            if n=="_rebuild_tensor_v2":
                def f(st,off,size,stride,*a):
                    arr=np.frombuffer(z.read(root+"data/"+st[2]),dtype={"FloatStorage":np.float32,"HalfStorage":np.float16}[st[1]])
                    c=int(np.prod(size)); return arr[off:off+c].reshape(size).astype(np.float32)
                return f
            if n=="OrderedDict":
                import collections; return collections.OrderedDict
            if n.endswith("Storage"): return n
            if n=="_rebuild_parameter": return lambda d,r,h:d
            raise Exception(m+"."+n)
        def persistent_load(self,pid): return ("s",pid[1] if isinstance(pid[1],str) else pid[1].__name__,pid[2])
    return U(z.open(root+"data.pkl")).load()
a=load("dl/esr.pth"); a=a.get("params_ema",a.get("params",a)); b=load("dl/esrw.pth"); b=b.get("params_ema",b.get("params",b))
dn=0.6; w={k:a[k]*dn+b[k]*(1-dn) for k in a}
ids=sorted({int(k.split(".")[1]) for k in w}); init=[];nodes=[];x="in"
for i in ids:
    W=w[f"body.{i}.weight"]; o=f"x{i}"
    if W.ndim==4:
        init+=[N.from_array(W,f"w{i}"),N.from_array(w[f"body.{i}.bias"],f"b{i}")]
        nodes.append(H.make_node("Conv",[x,f"w{i}",f"b{i}"],[o],kernel_shape=[3,3],pads=[1,1,1,1]))
    else:
        init.append(N.from_array(W.reshape(-1,1,1),f"w{i}")); nodes.append(H.make_node("PRelu",[x,f"w{i}"],[o]))
    x=o
init.append(N.from_array(np.array([1,1,4,4],np.float32),"sc"))
nodes+=[H.make_node("DepthToSpace",[x],["ps"],blocksize=4,mode="CRD"),H.make_node("Resize",["in","","sc"],["up"],mode="nearest",coordinate_transformation_mode="asymmetric",nearest_mode="floor"),H.make_node("Add",["ps","up"],["out"])]
g=H.make_graph(nodes,"esr",[H.make_tensor_value_info("in",T.FLOAT,[1,3,None,None])],[H.make_tensor_value_info("out",T.FLOAT,[1,3,None,None])],init)
m=H.make_model(g,opset_imports=[H.make_opsetid("",17)]); m.ir_version=9; onnx.checker.check_model(m); onnx.save(m,"dl/esr.onnx"); print(len(ids),"ok")
