import math
from ko import eun, wa, eul
from fractions import Fraction
def isprime(n):
    if n<2: return False
    for d in range(2,int(n**0.5)+1):
        if n%d==0: return False
    return True
ROMAN=[(1000,'M'),(900,'CM'),(500,'D'),(400,'CD'),(100,'C'),(90,'XC'),(50,'L'),(40,'XL'),(10,'X'),(9,'IX'),(5,'V'),(4,'IV'),(1,'I')]
def roman(n):
    r=''
    for v,s in ROMAN:
        while n>=v: r+=s; n-=v
    return r
POLY={3:'삼각형',4:'사각형',5:'오각형',6:'육각형',8:'팔각형',10:'십각형',12:'십이각형'}
def gen(rng):
    out=[]; seen=set()
    def add(st,q,a,note=None):
        if q in seen: return
        seen.add(q); d=dict(cat="수학",stars=st,q=q,a=a)
        if note: d["note"]=note
        out.append(d)
    exprs=set()
    def tf(st,expr,val,wrong_fn,note_val=True):
        if expr in exprs: return
        exprs.add(expr)
        if rng.random()<0.5: add(st,f"{expr} = {val}이다." if False else f"{expr}의 값은 {val}이다.","O")
        else:
            w=wrong_fn()
            if w!=val: add(st,f"{expr}의 값은 {w}이다.","X",f"정답: {val}")
    near=lambda v,k=3:(lambda: v+rng.choice([d for d in range(-k,k+1) if d]))
    for _ in range(90):  # 한 자리 덧셈/뺄셈
        a,b=rng.randint(2,9),rng.randint(2,9)
        tf(1,f"{a} + {b}",a+b,near(a+b,2))
    for _ in range(80):
        a,b=rng.randint(11,99),rng.randint(11,99)
        if rng.random()<0.5: tf(2,f"{a} + {b}",a+b,near(a+b,10))
        else:
            a,b=max(a,b),min(a,b); tf(2,f"{a} − {b}",a-b,near(a-b,10))
    for _ in range(100):  # 구구단
        a,b=rng.randint(2,9),rng.randint(2,9)
        tf(1 if min(a,b)<=5 else 2,f"{a} × {b}",a*b,lambda a=a,b=b:a*b+rng.choice([-a,a,-b,b,1,-1]))
    for _ in range(120):
        a,b=rng.randint(12,99),rng.randint(3,9)
        tf(3,f"{a} × {b}",a*b,near(a*b,12))
    for _ in range(50):
        a,b=rng.randint(12,49),rng.randint(12,49)
        tf(4,f"{a} × {b}",a*b,lambda v=a*b:v+rng.choice([-10,10,-20,20,-100,100]))
    for _ in range(25):
        a,b=rng.randint(101,999),rng.randint(11,99)
        tf(5,f"{a} × {b}",a*b,lambda v=a*b:v+rng.choice([-10,10,-100,100,-1000,1000]))
    for _ in range(90):  # 나눗셈
        b,c=rng.randint(2,12),rng.randint(2,15)
        tf(2 if c<10 else 3,f"{b*c} ÷ {b}",c,near(c,2))
    for _ in range(60):  # 연산 순서
        a,b,c=rng.randint(2,9),rng.randint(2,9),rng.randint(2,9)
        if rng.random()<0.5:
            v=a+b*c; tf(3,f"{a} + {b} × {c}",v,lambda: (a+b)*c if (a+b)*c!=v else v+1)
        else:
            v=(a+b)*c; tf(2,f"({a} + {b}) × {c}",v,lambda: a+b*c if a+b*c!=v else v+2)
    for n in range(2,21):  # 제곱
        tf(2 if n<=10 else 3,f"{n}²",n*n,lambda n=n:n*n+rng.choice([-n,n,-1,1,10]))
    for n in range(2,16):
        tf(2 if n<=10 else 3,f"√{n*n}",n,near(n,2))
    for k in range(2,13):
        tf(3 if k<=8 else 4,f"2의 {k}제곱",2**k,lambda k=k:rng.choice([2**k*2,2**k//2,2**k+2]))
    for k in (3,4):
        tf(4,f"3의 {k}제곱",3**k,lambda k=k:3**k+rng.choice([3,-3,9]))
        tf(4,f"10의 {k+2}제곱",10**(k+2),lambda k=k:10**(k+1))
    for n in range(2,8):
        tf(3 if n<=5 else 4,f"{n}!({n} 팩토리얼)",math.factorial(n),lambda n=n:math.factorial(n)+rng.choice([n,-n,10]))
    # 소수
    primes=[n for n in range(2,120) if isprime(n)]; comps=[51,57,87,91,93,111,119,49,77,63,39,27,21,33,69,81,99,117,1,9,15,25,85,95]
    for p in primes:
        add(2 if p<20 else 3 if p<60 else 4,f"{eun(str(p))} 소수이다.","O")
    for c in comps:
        fac=next((d for d in range(2,c) if c%d==0),None)
        add(3 if c<50 else 4,f"{eun(str(c))} 소수이다.","X","1은 소수가 아니에요" if c==1 else f"{c} = {fac} × {c//fac}")
    add(2,"2는 가장 작은 소수이다.","O"); add(2,"짝수 중 소수는 2 하나뿐이다.","O"); add(3,"1은 소수이다.","X","1은 소수도 합성수도 아니에요")
    # 최대공약수/최소공배수
    pairs=[(12,18),(8,12),(15,25),(24,36),(14,21),(16,24),(9,12),(10,15),(18,27),(20,30),(6,8),(4,10),(12,20),(21,28),(30,45)]
    for a,b in pairs:
        g=math.gcd(a,b); l=a*b//g
        add(3,f"{wa(str(a))} {b}의 최대공약수는 {g if rng.random()<.5 else g*2 if a%(g*2)==0 and b%(g*2)==0 else g+1}이다.".replace("  "," "),"O") if False else None
        if rng.random()<.5: add(3,f"{wa(str(a))} {b}의 최대공약수는 {g}이다.","O")
        else: add(3,f"{wa(str(a))} {b}의 최대공약수는 {g+1 if (a%(g+1) or b%(g+1)) else g*3}이다.","X",f"정답: {g}")
        if rng.random()<.5: add(4,f"{wa(str(a))} {b}의 최소공배수는 {l}이다.","O")
        else: add(4,f"{wa(str(a))} {b}의 최소공배수는 {a*b if a*b!=l else l*2}이다.","X",f"정답: {l}")
    # 퍼센트
    for _ in range(40):
        base=rng.choice([100,200,300,400,500,600,800,1000,1200,2000]); p=rng.choice([5,10,15,20,25,30,40,50,75])
        v=base*p//100
        if rng.random()<.5: add(3,f"{base}의 {p}%는 {v}이다.","O")
        else: add(3,f"{base}의 {p}%는 {v+rng.choice([5,10,-5,-10,base//10])}이다.","X",f"정답: {v}")
    # 분수
    fr=[(1,2,1,3),(1,2,1,4),(1,3,1,6),(2,3,1,6),(1,4,1,4),(3,4,1,8),(1,5,1,10),(2,5,1,2),(1,3,1,4),(3,5,1,10)]
    for a,b,c,d in fr:
        s=Fraction(a,b)+Fraction(c,d); sw=f"{s.numerator}/{s.denominator}" if s.denominator!=1 else f"{s.numerator}"
        add(3,f"{a}/{b} + {c}/{d}의 값은 {sw}이다.","O")
        add(3,f"{a}/{b} + {c}/{d}의 값은 {a+c}/{b+d}이다.","X",f"정답: {sw}")
    # 음수
    for _ in range(30):
        a,b=rng.randint(2,9),rng.randint(2,9)
        k=rng.choice(['mm','mp','sub'])
        if k=='mm': tf(3,f"(−{a}) × (−{b})",a*b,lambda: -a*b)
        elif k=='mp': tf(3,f"(−{a}) × {b}",f"−{a*b}",lambda: a*b)
        else: tf(3,f"{a} − {a+b}",f"−{b}",lambda: b)
    # 도형
    for n,name in POLY.items():
        s=(n-2)*180
        add(3,f"{name}의 내각의 합은 {s}°이다.","O")
        add(3,f"{name}의 내각의 합은 {s+180}°이다.","X",f"정답: {s}°")
        if n>=5:
            add(4,f"정{name}의 한 내각의 크기는 {s//n if s%n==0 else round(s/n,1)}°이다.","O")
            add(4,f"정{name}의 한 내각의 크기는 {360//n}°이다.","X",f"정답: {s//n if s%n==0 else round(s/n,1)}°")
    facts=[(1,"삼각형의 세 각의 합은 180°이다.","O"),(1,"직각은 90°이다.","O"),(2,"원의 둘레는 지름 × 원주율로 구한다.","O"),
           (3,"원의 넓이는 반지름 × 반지름 × 원주율이다.","O"),(3,"원의 넓이는 지름 × 원주율이다.","X"),(2,"정사각형은 네 변의 길이가 모두 같다.","O"),
           (2,"모든 직사각형은 정사각형이다.","X"),(2,"모든 정사각형은 직사각형이다.","O"),(3,"원주율은 약 3.14이다.","O"),(2,"정육면체의 면은 6개이다.","O"),
           (3,"정육면체의 모서리는 12개이다.","O"),(3,"정육면체의 꼭짓점은 8개이다.","O"),(4,"삼각뿔의 면은 4개이다.","O"),(4,"오각기둥의 면은 7개이다.","O"),
           (4,"직각삼각형에서 빗변의 제곱은 나머지 두 변의 제곱의 합과 같다.","O"),(3,"0으로 나눌 수 있다.","X"),(2,"어떤 수에 0을 곱하면 0이다.","O"),
           (2,"어떤 수에 1을 곱하면 그 수 자신이다.","O"),(1,"홀수와 홀수를 더하면 짝수이다.","O"),(2,"홀수와 짝수를 곱하면 홀수이다.","X"),
           (3,"각 자리 숫자의 합이 3의 배수이면 그 수는 3의 배수이다.","O"),(3,"각 자리 숫자의 합이 9의 배수이면 그 수는 9의 배수이다.","O"),
           (2,"끝자리가 0이나 5인 자연수는 5의 배수이다.","O"),(3,"0.5는 1/2과 같다.","O"),(3,"0.25는 1/5과 같다.","X"),(4,"0.333…은 1/3과 같다.","O"),
           (2,"1km는 1000m이다.","O"),(2,"1m는 100cm이다.","O"),(2,"1kg은 1000g이다.","O"),(2,"1L는 1000mL이다.","O"),(2,"1시간은 3600초이다.","O"),
           (3,"1제곱미터는 100제곱센티미터이다.","X"),(4,"1제곱미터는 10000제곱센티미터이다.","O"),(4,"1세제곱미터는 1000L이다.","O"),(2,"1m는 1000cm이다.","X"),
           (1,"10은 짝수이다.","O"),(1,"7은 홀수이다.","O"),(1,"0은 홀수이다.","X")]
    for st,q,a in facts: add(st,q,a)
    # 로마 숫자
    for n in rng.sample(range(4,100),30):
        r=roman(n)
        if rng.random()<.5: add(3 if n<40 else 4,f"로마 숫자 {r}{'이' if r[-1] in 'LM' else '가'} 나타내는 수는 {n}이다.","O")
        else: add(3 if n<40 else 4,f"로마 숫자 {r}{'이' if r[-1] in 'LM' else '가'} 나타내는 수는 {n+rng.choice([1,-1,10,-10])}이다.","X",f"정답: {n}")
    for a,b in ((1,'I'),(5,'V'),(10,'X'),(50,'L'),(100,'C'),(500,'D'),(1000,'M')):
        add(3,f"로마 숫자 {b}{'이' if b in 'LM' else '가'} 나타내는 수는 {a}이다.","O")
    # 단위 환산
    for _ in range(30):
        h=rng.randint(2,5); m=h*60
        if rng.random()<.5: add(2,f"{h}시간은 {m}분이다.","O")
        else: add(2,f"{h}시간은 {m+rng.choice([10,20,-20,40])}분이다.","X",f"정답: {m}분")
    for _ in range(20):
        k=rng.randint(2,9)/2 if rng.random()<.5 else rng.randint(2,9)
        m=int(k*1000); kk=(str(k).rstrip('0').rstrip('.'))
        if rng.random()<.5: add(2,f"{kk}km는 {m}m이다.","O")
        else: add(2,f"{kk}km는 {m//10}m이다.","X",f"정답: {m}m")
    return out
