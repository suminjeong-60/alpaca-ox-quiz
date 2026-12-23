import sys
for p in sys.argv[1:]:
    s=open(p).read()
    if p.endswith('.html'):
        old="#banner{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);background:rgba(43,35,64,.9);color:#fff;font:26px/1.25 Jua,sans-serif;padding:14px 22px;border-radius:18px;text-align:center;max-width:90%;opacity:0;transition:opacity .25s}"
        assert old in s
        s=s.replace(old,"#banner{position:absolute;left:50%;top:150px;transform:translateX(-50%);width:min(760px,calc(100% - 20px));background:rgba(43,35,64,.88);color:#fff;font:19px/1.3 Jua,sans-serif;padding:8px 14px;border-radius:14px;text-align:center;opacity:0;transition:opacity .25s;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;max-height:calc(3 * 1.3em + 16px)}\n@media(max-width:640px){#banner{font-size:16px}}")
    else:
        old="function banner(html, t = 2.2) { const b = $('banner'); b.innerHTML = html; b.classList.add('on'); bannerT = t; }"
        assert old in s
        s=s.replace(old,"function banner(html, t = 2.2) { const b = $('banner'), q = $('qbox').getBoundingClientRect(); b.style.top = Math.round((q.bottom || 140) + 6) + 'px'; b.innerHTML = html; b.classList.add('on'); bannerT = t; }")
    open(p,'w').write(s)
print('ok')
