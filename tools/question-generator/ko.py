DIGIT_JONG = {'0':True,'1':True,'2':False,'3':True,'4':False,'5':False,'6':True,'7':True,'8':True,'9':False}
def jong(word):
    w = word.rstrip(" '\")』」》")
    if not w: return False
    c = w[-1]
    if '가' <= c <= '힣':
        return (ord(c) - 0xAC00) % 28 != 0
    if c in DIGIT_JONG: return DIGIT_JONG[c]
    if c == '.': return False  # D.C. -> 씨
    if c.lower() in 'lmnr': return True
    return False
def eun(w): return w + ('은' if jong(w) else '는')
def iga(w): return w + ('이' if jong(w) else '가')
def eul(w): return w + ('을' if jong(w) else '를')
def ida(w): return w + '이다'
def ira(w): return w + ('이라는' if jong(w) else '라는')
def wa(w): return w + ('과' if jong(w) else '와')
def ro(w):
    if not jong(w) or w[-1]=='ㄹ' or (('가'<=w[-1]<='힣') and (ord(w[-1])-0xAC00)%28==8): return w+'로'
    return w+'으로'
def fmt(tpl, *vals):
    """'{}' 뒤에 붙은 조사를 값의 받침에 맞게 고친다."""
    import re
    out=tpl
    for v in vals:
        i=out.index("{}")
        rest=out[i+2:]
        j=jong(v)
        for a,b in (("이라고","라고"),("이라는","라는"),("이 ","가 "),("은 ","는 "),("을 ","를 "),("과 ","와 ")):
            if rest.startswith(a) or rest.startswith(b):
                pre=a if j else b
                cut=len(a) if rest.startswith(a) else len(b)
                rest=pre+rest[cut:]
                break
        out=out[:i]+v+rest
    return out
