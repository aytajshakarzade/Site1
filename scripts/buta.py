import math, json
from svgpathtools import parse_path
OUTER = "M140 372 C62 372 22 310 28 236 C34 150 98 92 172 76 C212 68 248 72 264 98 C278 120 274 148 260 164 C256 142 248 124 228 116 C212 110 204 122 212 140 C248 192 260 262 238 312 C220 354 188 372 140 372 Z"
BODY  = "M140 372 C62 372 22 310 28 236 C34 150 98 92 172 76 C204 70 226 96 212 140 C248 192 260 262 238 312 C220 354 188 372 140 372 Z"
TAIL  = "M178 86 C212 80 240 86 252 106 C260 120 260 136 256 146"
P=parse_path(OUTER); B=parse_path(BODY); T=parse_path(TAIL)
def sgn(path):
    pts=[path.point(i/400) for i in range(400)]
    return 1 if sum(pts[i].real*pts[(i+1)%400].imag-pts[(i+1)%400].real*pts[i].imag for i in range(400))>0 else -1
SP,SB=sgn(P),sgn(B)
def nrm(path,t,s):
    d=path.derivative(t); d/=abs(d); return complex(d.imag,-d.real)*s
f=lambda z:f"{z.real:.1f} {z.imag:.1f}"
poly=lambda pts,c=True:"M"+" L".join(f(p) for p in pts)+(" Z" if c else "")
def off(path,s,dist,n=260): return [path.point(i/n)-nrm(path,i/n,s)*dist for i in range(n)]
o={}
# spiky edge on full outline
N=48; pts=[P.point(i/N) for i in range(N)]; d="M"+f(pts[0])
for i in range(N):
    a,b=pts[i],pts[(i+1)%N]; t=(i+.5)/N
    tip=P.point(t)+nrm(P,t,SP)*12
    d+=f" Q{f(a+nrm(P,i/N,SP)*5)} {f(tip)} Q{f(b+nrm(P,((i+1)%N)/N,SP)*5)} {f(b)}"
o["edge"]=d; o["ring1"]=OUTER
o["ring2"]=poly(off(B,SB,9))
zz=[]; M=70
for i in range(2*M+1):
    t=(i/(2*M))%1; zz.append(B.point(t)-nrm(B,t,SB)*(12 if i%2==0 else 22))
o["zigzag"]=poly(zz,False)
o["ring3"]=poly(off(B,SB,25)); o["ring4"]=poly(off(B,SB,29))
o["tail"]=T.d()
# inner teardrop: body scaled small, higher
ic=complex(136,238)
o["inner1"]=poly([ic+(B.point(i/200)-complex(140,250))*0.46 for i in range(200)])
o["inner2"]=poly([ic+(B.point(i/200)-complex(140,250))*0.38 for i in range(200)])
def spiral(cx,cy,r,turns=2.2,start=0,cw=1):
    return poly([complex(cx+r*(1-t*.85)*math.cos(start+cw*t*turns*2*math.pi),cy+r*(1-t*.85)*math.sin(start+cw*t*turns*2*math.pi)) for t in [i/59 for i in range(60)]],False)
sp=[spiral(136,246,18,2.4)]
for (x,y,r,cw) in [(112,210,8,-1),(158,212,8,1),(120,280,7,-1),(152,282,7,1)]: sp.append(spiral(x,y,r,1.8,cw=cw))
for i,t in enumerate([0.12,0.22,0.32,0.42,0.6,0.7,0.8]):
    p=B.point(t)-nrm(B,t,SB)*44; sp.append(spiral(p.real,p.imag,8,1.6,i,1 if i%2 else -1))
o["spirals"]=sp
fc=complex(140,338); fan=[]
for r in (28,20,12): fan.append(f"M{fc.real-r} {fc.imag} A{r} {r} 0 0 1 {fc.real+r} {fc.imag}")
for i in range(9):
    a=math.pi+math.pi*(i+.5)/9; u=complex(math.cos(a),math.sin(a)); fan.append(poly([fc+u*6,fc+u*28],False))
fan.append(f"M{fc.real-34} {fc.imag} L{fc.real+34} {fc.imag}")
o["fan"]=fan
leaves=[]
for t in [0.035,0.075,0.115,0.955,0.915]:
    base=P.point(t)+nrm(P,t,SP)*12; u=nrm(P,t,SP); tip=base+u*26; n=complex(-u.imag,u.real)*9; mid=(base+tip)/2
    leaves.append(f"M{f(base)} Q{f(mid+n)} {f(tip)} Q{f(mid-n)} {f(base)} Z M{f(base)} L{f(base+(tip-base)*.75)}")
o["leaves"]=leaves
tt=complex(260,166)
o["trefoil"]=[f"M{f(tt)} q-14 8 -8 22 q6 -6 8 -22 z",f"M{f(tt)} q14 8 8 22 q-6 -6 -8 -22 z",f"M{f(tt)} q-4 16 0 28 q4 -12 0 -28 z"]
json.dump(o,open('buta.json','w'))
import subprocess
paths=[('edge',1.4),('ring1',2),('ring2',1.3),('zigzag',1.2),('ring3',1.3),('ring4',1.1),('tail',1.2),('inner1',1.5),('inner2',1)]
s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 40 300 360" width="600" height="720" style="background:#fff"><g fill="none" stroke="#C8102E" stroke-linecap="round" stroke-linejoin="round">'
for k,w in paths: s+=f'<path d="{o[k]}" stroke-width="{w}"/>'
for k in ['spirals','fan','leaves','trefoil']:
  for d in o[k]: s+=f'<path d="{d}" stroke-width="1.2"/>'
open('preview.svg','w').write(s+'</g></svg>')
