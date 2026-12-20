import random, json, sys
from collections import Counter
import cat_capital, cat_facts, cat_math, cat_more
rng = random.Random(20261220)
allq = []
for m in (cat_capital, cat_facts, cat_math, cat_more):
    allq += m.gen(rng)
seen=set(); uniq=[]
for x in allq:
    if x['q'] in seen: continue
    seen.add(x['q']); uniq.append(x)
print("total", len(uniq), Counter(x['a'] for x in uniq))
print(Counter(x['cat'] for x in uniq))
print(sorted(Counter(x['stars'] for x in uniq).items()))
if len(sys.argv)>1:
    TARGET=int(sys.argv[1])
    O=[x for x in uniq if x['a']=='O']; X=[x for x in uniq if x['a']=='X']
    rng.shuffle(X)
    need_x = TARGET - len(O)
    keep = O + X[:need_x]
    rng.shuffle(keep)
    # 안정적인 정렬: 종목, 별점
    order=["역사","수도","과학","수학","상식","넌센스","영어","속담·사자성어"]
    keep.sort(key=lambda x:(order.index(x['cat']), x['stars']))
    for i,x in enumerate(keep,1): x['id']=i
    out=[{k:x[k] for k in ('id','cat','stars','q','a','note') if k in x} for x in keep]
    json.dump(out, open(sys.argv[2],'w'), ensure_ascii=False, indent=0)
    print("written", len(out), Counter(x['a'] for x in out), Counter(x['cat'] for x in out), sorted(Counter(x['stars'] for x in out).items()))
