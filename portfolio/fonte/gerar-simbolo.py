from PIL import Image
import sys, json

ESP = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0   # multiplicador da espessura das ondas
PAD = float(sys.argv[2]) if len(sys.argv) > 2 else 4.0   # folga lateral no viewBox 100x100

im = Image.open("/Users/rene/Downloads/RENECASTRO/Rene Castro Inovação.jpeg").convert("L")
W,H = im.size; px = im.load(); TH = 128
xs=[];ys=[]
for y in range(H):
    row=[x for x in range(W) if px[x,y]<TH]
    if row: xs += [row[0],row[-1]]; ys.append(y)
x0,x1,y0,y1 = min(xs),max(xs),min(ys),max(ys)
w,h = x1-x0, y1-y0

def holes(x):
    col=[y for y in range(y0,y1+1) if px[x,y]<TH]
    if not col: return []
    top,bot=col[0],col[-1]; out=[]; st=None
    for y in range(top,bot+1):
        d = px[x,y]<TH
        if not d and st is None: st=y
        if d and st is not None: out.append((st,y-1)); st=None
    return out

bands=[]
for x in range(x0,x1+1):
    for (a,b) in holes(x):
        mid=(a+b)/2; best=None; bd=1e9
        for bn in bands:
            if bn['lastx'] >= x-3:
                d=abs(bn['lastmid']-mid)
                if d<bd: bd=d; best=bn
        if best is not None and bd < 0.02*h:
            best['pts'][x]=(a,b); best['lastx']=x; best['lastmid']=mid
        else:
            bands.append({'pts':{x:(a,b)},'lastx':x,'lastmid':mid})
bands=[b for b in bands if len(b['pts'])>0.1*w]
bands.sort(key=lambda b: min(b['pts'].values())[0])

# --- geometria de saida: triangulo no viewBox 100x100 ---
LW = 100 - 2*PAD                 # largura do triangulo
LH = LW * h / w                  # altura, na mesma proporcao do original
TY = (100 - LH)/2                # topo (apice)
AX, AY = 50.0, TY
BL, BR, BY = PAD, 100-PAD, TY+LH

def borda(X):                    # y da aresta do triangulo nesse X
    return AY + abs(X-AX)/(AX-BL) * LH

def X(fx): return PAD + fx*LW
def Y(fy): return TY + fy*LH

def suave(v, k=9):
    out=[]
    for i in range(len(v)):
        a=max(0,i-k); b=min(len(v),i+k+1)
        out.append(sum(v[a:b])/(b-a))
    return out

def fmt(n): return f"{n:.1f}".rstrip('0').rstrip('.')

loops=[]
for bn in bands:
    cols=sorted(bn['pts'])
    cx=[]; ct=[]; cb=[]
    for c in cols:
        a,b = bn['pts'][c]
        cx.append(X((c-x0)/w)); ct.append(Y((a-y0)/h)); cb.append(Y((b-y0)/h))
    ct=suave(ct); cb=suave(cb)
    # espessa em torno da linha de centro
    pts=[]
    for i in range(len(cx)):
        mid=(ct[i]+cb[i])/2; half=(cb[i]-ct[i])/2*ESP
        t,b = mid-half, mid+half
        e = borda(cx[i])
        if b < e: continue                      # banda inteira fora do triangulo
        if t < e: t = e                         # encosta na aresta
        if b > BY: b = BY
        if b - t < 0.15: continue
        pts.append((cx[i], t, b))
    if len(pts) < 8: continue
    # subamostra
    passo = max(1, len(pts)//26)
    s = pts[::passo]
    if s[-1] != pts[-1]: s.append(pts[-1])
    d = "M" + f"{fmt(s[0][0])} {fmt(s[0][1])}"
    d += "".join(f"L{fmt(x)} {fmt(t)}" for x,t,_ in s[1:])
    d += "".join(f"L{fmt(x)} {fmt(b)}" for x,_,b in reversed(s))
    d += "Z"
    loops.append(d)

tri = f"M{fmt(AX)} {fmt(AY)}L{fmt(BR)} {fmt(BY)}L{fmt(BL)} {fmt(BY)}Z"
print(tri + "".join(loops))
