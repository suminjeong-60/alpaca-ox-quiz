import sys
p=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; s=open(p).read()
def R(old,new):
    global s
    assert s.count(old)==1,old[:60]; s=s.replace(old,new)
R("Math.round(CL_BASE * 2 ** k * CL_W[n] / 10) * 10; }","Math.round(CL_BASE * CL_G ** k * CL_W[n] / 10) * 10; }")
R("CL_BASE = 9010,","CL_BASE = 9010, CL_G = 2.185,")
R("// 금색 네잎(최고) = 하루 20시간씩 1년(한 판 약 7분 8초 + 대기 30초 → 시간당 약 7.9판 × 판당 평균 약 185점)에 맞춘 약 1,060만 경험치",
  "// 금색 네잎(최고) = 하루 20시간씩 8개월(시간당 약 7.9판 × 판당 평균 약 467 경험치, 4등 이하 451·1~3등 1,353·902·677)에 맞춘 약 1,794만 경험치. 첫 레벨 업은 꼴찌 20판(9,010)")
open(p,'w').write(s); print('ok')
s=open(p).read(); s=s.replace("전 색의 두 배","전 색의 약 2.19배"); open(p,'w').write(s)
