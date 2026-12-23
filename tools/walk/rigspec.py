import numpy as np
BONES=['root','head','FL','FR','BL','BR','tail','WL','WR','hips','FLf','FRf','BLf','BRf','tail2','tail3','earL','earR']
PARENT={'root':-1,'head':0,'FL':0,'FR':0,'BL':9,'BR':9,'tail':9,'WL':0,'WR':0,'hips':0,'FLf':2,'FRf':3,'BLf':4,'BRf':5,'tail2':6,'tail3':14,'earL':1,'earR':1}
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def leg(cx,cz,r,yc,R,ytop,ank,band=.075,sd=1,xin=.0,extra=None):
    # 발 가운데(cx,cz), 확실히 다리인 반지름 r·높이 yc, 몸으로 끝나는 반지름 R·높이 ytop, 발목 높이 ank
    D=lambda x,z:np.hypot(x-cx,z-cz)
    return {'one':lambda x,y,z:(D(x,z)<r)&(y<yc),'zero':lambda x,y,z:(y>ytop)|(D(x,z)>R)|(x*sd<xin)|(extra(x,y,z) if extra else False),
            'split':[('f',lambda x,y,z:1-ss(ank-band,ank+band,y))]}
def legs(fr,bk):
    o={}
    for k,a in (('F',fr),('B',bk)):
        for s,sd in (('L',1),('R',-1)):
            d=dict(a); d['cx']=a['cx']*sd; p=leg(sd=sd,**d); p['split']=[(k+s+'f',p['split'][0][1])]; o[k+s]=p
    return o
def lp(fh,fa,bh,ba):
    o={}
    for k,h,a in (('F',fh,fa),('B',bh,ba)):
        for s,sd in (('L',1),('R',-1)): o[k+s]=[h[0]*sd,h[1],h[2]]; o[k+s+'f']=[a[0]*sd,a[1],a[2]]
    return o
def plane(y0,sl,up,dn,no=None): # 머리: 기울어진 면 위쪽
    f=lambda y,z:y-(y0+sl*z)
    return {'one':lambda x,y,z:(f(y,z)>up)&~(no(x,y,z) if no else np.zeros_like(x,bool)),'zero':lambda x,y,z:(f(y,z)<-dn)|(no(x,y,z) if no else np.zeros_like(x,bool))}
def P(one,zero,**k): return dict(one=one,zero=zero,**k)
def ball(c,r): return lambda x,y,z:np.sqrt((x-c[0])**2+(y-c[1])**2+(z-c[2])**2)<r
S=SPEC={}
S['alpaca']=dict(h=1.35,parts={**legs(dict(cx=.105,cz=.2,r=.13,yc=.15,R=.2,ytop=.44,ank=.075),dict(cx=.11,cz=-.095,r=.13,yc=.15,R=.2,ytop=.44,ank=.075)),
  'head':P(lambda x,y,z:y>.645,lambda x,y,z:y<.52),'tail':P(lambda x,y,z:z<-.29,lambda x,y,z:z>-.22)},
  piv=dict(head=[0,.6,.12],tail=[0,.42,-.25],hips=[0,.42,.02],**lp([.11,.33,.18],[.1,.07,.2],[.11,.33,-.08],[.11,.07,-.095])),hips=lambda x,y,z:1-ss(-.1,.16,z))
S['cat']=dict(h=1.2,parts={**legs(dict(cx=.17,cz=.24,r=.14,yc=.085,R=.24,ytop=.36,ank=.07,band=.065),dict(cx=.17,cz=-.19,r=.14,yc=.085,R=.24,ytop=.38,ank=.07,band=.065)),
  'head':plane(.44,-.1,.05,.05,lambda x,y,z:(z<-.32)&(abs(x)<.15)),
  'tail':P(lambda x,y,z:((z<-.43)|((z<-.33)&(y>.46)))&(abs(x)<.16),lambda x,y,z:(z>-.31)|((z>-.35)&(y<.44)),split=[('tail2',lambda x,y,z:ss(.33,.5,y))])},
  piv=dict(head=[0,.45,.12],tail=[0,.3,-.36],tail2=[0,.42,-.5],hips=[0,.3,0],**lp([.16,.25,.22],[.17,.065,.23],[.16,.26,-.16],[.17,.065,-.19])),hips=lambda x,y,z:1-ss(-.14,.16,z))
S['bichon']=dict(h=1.2,parts={**legs(dict(cx=.145,cz=.12,r=.17,yc=.12,R=.21,ytop=.43,ank=.075),dict(cx=.18,cz=-.3,r=.17,yc=.12,R=.22,ytop=.43,ank=.075)),
  'head':P(lambda x,y,z:(y>.53)&~ball([0,.52,-.43],.16)(x,y,z),lambda x,y,z:(y<.45)|ball([0,.52,-.43],.14)(x,y,z)),
  'tail':P(ball([0,.52,-.43],.125),lambda x,y,z:~ball([0,.52,-.43],.18)(x,y,z)|(y<.36))},
  piv=dict(head=[0,.5,.08],tail=[0,.44,-.34],hips=[0,.32,-.08],**lp([.15,.31,.12],[.145,.07,.12],[.18,.32,-.28],[.18,.07,-.3])),hips=lambda x,y,z:1-ss(-.22,.06,z))
_lz=lambda cx,cz,r,yc,R,ytop,sd,xin,n,band=.045: dict(leg(cx,cz,r,yc,R,ytop,.075,band,sd,xin),split=[(n,lambda x,y,z:1-ss(.03,.12,y))])
S['lizard']=dict(h=.95,parts={'FL':_lz(.14,.29,.16,.12,.21,.33,1,-.03,'FLf'),'FR':_lz(-.19,.29,.16,.12,.21,.33,-1,.045,'FRf'),
  'BL':P(lambda x,y,z:(x>.2)&(abs(z+.1)<.14)&(y<.24),lambda x,y,z:(x<.1)|(y>.33)|(z>.1)|(z<-.25),split=[('BLf',lambda x,y,z:1-ss(.05,.14,y))]),
  'BR':P(lambda x,y,z:(x<-.25)&(abs(z+.1)<.14)&(y<.24),lambda x,y,z:(x>-.14)|(y>.33)|(z>.1)|(z<-.25),split=[('BRf',lambda x,y,z:1-ss(.05,.14,y))]),
  'head':P(lambda x,y,z:(y>.43)&(z>-.24),lambda x,y,z:(y<.33)|(z<-.24)),
  'tail':P(lambda x,y,z:z<-.33,lambda x,y,z:(z>-.17)|(y>.44),split=[('tail3',lambda x,y,z:ss(.16,.34,x)*(z<-.24)*ss(.1,.24,y)),('tail2',lambda x,y,z:ss(-.02,.2,x)*(z<-.24))])},
  piv=dict(head=[-.03,.37,.1],tail=[-.07,.15,-.22],tail2=[.06,.12,-.45],tail3=[.34,.14,-.45],hips=[-.05,.2,.04],FL=[.14,.24,.18],FLf=[.13,.07,.24],FR=[-.18,.24,.18],FRf=[-.18,.07,.24],BL=[.19,.18,-.08],BLf=[.24,.07,-.1],BR=[-.25,.18,-.08],BRf=[-.3,.07,-.1]),hips=lambda x,y,z:1-ss(-.12,.16,z))
S['fox']=dict(h=1.15,parts={**legs(dict(cx=.145,cz=.26,r=.13,yc=.13,R=.2,ytop=.36,ank=.09,band=.08),dict(cx=.145,cz=-.075,r=.13,yc=.13,R=.2,ytop=.38,ank=.09,band=.08)),
  'head':plane(.583,-.306,.07,.07,lambda x,y,z:(z<-.16)),
  'tail':P(lambda x,y,z:(z<-.31),lambda x,y,z:(z>-.17)|((z>-.24)&(y<.23)),split=[('tail2',lambda x,y,z:1-ss(-.52,-.32,z))])},
  piv=dict(head=[0,.52,.15],tail=[0,.44,-.18],tail2=[0,.52,-.42],hips=[0,.36,.08],**lp([.145,.28,.25],[.145,.085,.26],[.145,.29,-.06],[.145,.085,-.075])),hips=lambda x,y,z:1-ss(-.02,.24,z))
S['wolf']=dict(h=1.2,parts={**legs(dict(cx=.14,cz=.19,r=.16,yc=.17,R=.22,ytop=.46,ank=.1,band=.09),dict(cx=.15,cz=-.28,r=.16,yc=.17,R=.22,ytop=.5,ank=.1,band=.09)),
  'head':plane(.725,-.545,.08,.09,lambda x,y,z:(z<-.25)),
  'tail':P(lambda x,y,z:(z<-.55)|((z<-.5)&(y<.3)),lambda x,y,z:(z>-.45)|(y>.62),split=[('tail2',lambda x,y,z:1-ss(.26,.46,y))])},
  piv=dict(head=[0,.62,.16],tail=[0,.5,-.47],tail2=[0,.36,-.56],hips=[0,.44,-.05],**lp([.15,.33,.17],[.14,.08,.18],[.15,.35,-.27],[.15,.08,-.28])),hips=lambda x,y,z:1-ss(-.2,.1,z))
S['camel']=dict(h=1.4,parts={**legs(dict(cx=.145,cz=.09,r=.14,yc=.22,R=.2,ytop=.5,ank=.13,band=.11),dict(cx=.145,cz=-.48,r=.17,yc=.2,R=.24,ytop=.56,ank=.13,band=.11)),
  'head':P(lambda x,y,z:(y>.86)&(z>.18),lambda x,y,z:(y<.56)|(z<.14)),
  'tail':P(lambda x,y,z:(z<-.7)&(y<.42)&(abs(x)<.13),lambda x,y,z:(y>.6)|(z>-.63)|(abs(x)>.14))},
  piv=dict(head=[0,.72,.3],tail=[0,.56,-.72],hips=[0,.5,-.2],**lp([.15,.38,.1],[.145,.1,.09],[.15,.42,-.54],[.145,.1,-.46])),hips=lambda x,y,z:1-ss(-.4,.0,z))
S['turtle']=dict(h=.92,parts={**legs(dict(cx=.27,cz=.18,r=.145,yc=.19,R=.17,ytop=.32,ank=.085,band=.08),dict(cx=.27,cz=-.4,r=.145,yc=.18,R=.17,ytop=.28,ank=.085,band=.08)),
  'head':P(lambda x,y,z:(z>.48)&(abs(x)<.26),lambda x,y,z:(z<.34)|(y>.78)|(y<.2)),
  'tail':P(lambda x,y,z:(z<-.6)&(y<.24),lambda x,y,z:(z>-.54)|(y>.28))},
  piv=dict(head=[0,.44,.33],tail=[0,.24,-.57],**lp([.27,.27,.17],[.27,.075,.18],[.27,.27,-.4],[.27,.075,-.4])))
def bi(cx,cz,r,yc,R,ytop,lo=.03,hi=.1): # 둥근 몸 밑의 작은 두 발
    o={}
    for s,sd in (('L',1),('R',-1)):
        D=lambda x,z,sd=sd:np.hypot(x-cx*sd,z-cz)
        o['B'+s]=dict(one=lambda x,y,z,D=D:(D(x,z)<r)&(y<yc),zero=lambda x,y,z,D=D,sd=sd:(D(x,z)>R)|(y>ytop)|(x*sd<.01),split=[('B'+s+'f',lambda x,y,z:1-ss(lo,hi,y))])
    return o
def bp(h,a): return {'BL':list(h),'BR':[-h[0],h[1],h[2]],'BLf':list(a),'BRf':[-a[0],a[1],a[2]]}
def two(k,f): # 왼쪽 정의를 좌우로
    m=lambda q:(lambda x,y,z:q(-x,y,z))
    r=dict(f); r['one']=m(f['one']); r['zero']=m(f['zero']); return {k[0]:f,k[1]:r}
S['penguin']=dict(h=1.05,keep={'WL':[.36,.62,-.02],'WR':[-.36,.62,-.02]},parts={**bi(.17,.085,.135,.062,.2,.17),
  'head':P(lambda x,y,z:y>.82,lambda x,y,z:y<.54),'tail':P(lambda x,y,z:(z<-.415)&(y<.25),lambda x,y,z:(z>-.36)|(y>.32))},
  piv=dict(head=[0,.58,0],tail=[0,.2,-.38],**bp([.17,.14,.06],[.17,.045,.085])))
S['bird']=dict(h=1.15,keep={'WL':[.33,.55,.05],'WR':[-.33,.55,.05]},parts={**bi(.165,.2,.115,.055,.17,.15,.03,.09),
  'head':P(lambda x,y,z:y>.6,lambda x,y,z:y<.47),'tail':P(lambda x,y,z:(z<-.37)&(y<.28),lambda x,y,z:(z>-.31)|(y>.33))},
  piv=dict(head=[0,.52,.05],tail=[0,.22,-.34],**bp([.165,.13,.16],[.165,.04,.19])))
S['mole']=dict(h=1.0,keep={'FL':[.24,.38,.22],'FR':[-.24,.38,.22]},parts={**bi(.205,.13,.13,.055,.2,.16,.03,.09),
  'head':P(lambda x,y,z:(y>.6)&(z>.18),lambda x,y,z:(y<.42)|(z<-.12)),'tail':P(lambda x,y,z:(z<-.455)&(y<.3)&(abs(x)<.09),lambda x,y,z:(z>-.42)|(y>.32)|(abs(x)>.12))},
  piv=dict(head=[0,.5,.15],tail=[0,.23,-.43],**bp([.2,.14,.1],[.205,.04,.13])))
_rh=two(('BL','BR'),dict(one=lambda x,y,z:((x>.26)&(y<.36)&(z>-.36)&(z<.06))|((x>.19)&(y<.07)&(z>-.2)&(z<.18)),
  zero=lambda x,y,z:(x<.06)|(y>.5)|(z<-.43)|((np.hypot(x-.105,z-.27)<.1)&(y<.12)),split=[('f',lambda x,y,z:(1-ss(.05,.15,y))*ss(-.34,-.1,z))]))
_rh['BL']['split']=[('BLf',_rh['BL']['split'][0][1])]; _rh['BR']['split']=[('BRf',_rh['BR']['split'][0][1])]
def _ear(y0,y1): return {'earL':P(lambda x,y,z:(y>y1)&(x>0),lambda x,y,z:(y<y0)|(x<.0)),'earR':P(lambda x,y,z:(y>y1)&(x<0),lambda x,y,z:(y<y0)|(x>.0))}
_rfz=lambda x,y,z:((abs(x)>.19)&(y<.07)&(z<.16))|((abs(x)>.26)&(y<.36)&(z<.06))
_rf=legs(dict(cx=.105,cz=.27,r=.1,yc=.1,R=.3,ytop=.4,ank=.075,band=.065),dict(cx=.2,cz=0,r=.1,yc=.1,R=.2,ytop=.3,ank=.1))
for _k in ('FL','FR'):
    _z=_rf[_k]['zero']; _rf[_k]['zero']=lambda x,y,z,_z=_z:_z(x,y,z)|_rfz(x,y,z)
S['rabbit']=dict(h=1.3,parts={'FL':_rf['FL'],'FR':_rf['FR'],**_rh,**_ear(.9,1.05),
  'head':plane(.68,-.52,.07,.07,lambda x,y,z:(z<-.06)),'tail':P(lambda x,y,z:(z<-.42)&(y<.33),lambda x,y,z:(z>-.36)|(y>.4))},
  piv=dict(head=[0,.55,.2],tail=[0,.24,-.4],hips=[0,.35,.08],earL=[.13,.92,.17],earR=[-.13,.92,.17],FL=[.11,.3,.24],FR=[-.11,.3,.24],FLf=[.105,.07,.26],FRf=[-.105,.07,.26],**bp([.24,.3,-.18],[.24,.05,.02])),
  hips=lambda x,y,z:1-ss(-.12,.2,z))
_kh=two(('BL','BR'),dict(one=lambda x,y,z:((x>.25)&(y<.5))|((x>.12)&(y<.12)&(z>.12))|((x>.2)&(y<.24)),
  zero=lambda x,y,z:(x<.06)|(y>.62)|(z<-.17)|((x<.17)&(y>.26))|((x<.12)&(y>.14))|((x<.1)&(z<.1)),split=[('f',lambda x,y,z:1-ss(.07,.2,y))]))
_kh['BL']['split']=[('BLf',_kh['BL']['split'][0][1])]; _kh['BR']['split']=[('BRf',_kh['BR']['split'][0][1])]
S['kangaroo']=dict(h=1.45,keep={'FL':[.15,.7,.33],'FR':[-.15,.7,.33]},parts={**_kh,**_ear(1.1,1.24),
  'head':P(lambda x,y,z:y>.87,lambda x,y,z:y<.74),
  'tail':P(lambda x,y,z:(z<-.24)&(y<.3),lambda x,y,z:(z>-.06)|(y>.42)|(abs(x)>.16),split=[('tail2',lambda x,y,z:1-ss(-.42,-.2,z))])},
  piv=dict(head=[0,.79,.2],tail=[0,.24,-.08],tail2=[0,.11,-.28],earL=[.13,1.12,.17],earR=[-.13,1.12,.17],**bp([.22,.42,.08],[.22,.11,.14])))
_sh=two(('BL','BR'),dict(one=lambda x,y,z:(np.hypot(x-.16,z-.14)<.15)&(y<.075),zero=lambda x,y,z:(x<.04)|(y>.4)|(z<-.13)|(z>.34)|((x<.12)&(y>.12)),split=[('f',lambda x,y,z:1-ss(.05,.14,y))]))
_sh['BL']['split']=[('BLf',_sh['BL']['split'][0][1])]; _sh['BR']['split']=[('BRf',_sh['BR']['split'][0][1])]
S['squirrel']=dict(h=1.15,keep={'FL':[.146,.5,.31],'FR':[-.146,.5,.31]},parts={**_sh,
  'head':P(lambda x,y,z:(y>.78)&(z>-.1),lambda x,y,z:(y<.6)|(z<-.13)),
  'tail':P(lambda x,y,z:(z<-.3)|((z<-.17)&(y>.85)),lambda x,y,z:(z>-.12)|((z>-.19)&(y<.72)),split=[('tail2',lambda x,y,z:ss(.5,.95,y))])},
  piv=dict(head=[0,.62,.18],tail=[0,.25,-.2],tail2=[0,.68,-.36],**bp([.19,.28,.06],[.16,.05,.13])))

