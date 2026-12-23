#!/usr/bin/env python3
"""작업 폴더에는 있는데 이 저장소(깃허브)에는 없는 파일 찾기.

쓰기: python3 tools/backup-check.py <작업 폴더> [--all]
      --all 이면 일부러 뺀 파일까지 모두 보여 줘요.
파일 이름이 아니라 내용으로 견줘요. 그림은 사진 정보(메타데이터)를 빼고 견줘요.
파일을 읽기만 하고 아무것도 바꾸지 않아요. 빠진 것이 있으면 1로 끝나요.
"""
import fnmatch, hashlib, os, subprocess, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BIG = 90 * 1024 * 1024  # 깃허브는 100MB 넘는 파일을 못 올려요
# 일부러 안 올린 것(작업 폴더 기준 주소, 까닭). 정한 것이 바뀌면 여기만 고쳐요.
SKIP = [
    ('refs*/*', '원본 그림: 공개 저장소라 답을 기다리는 중'), ('models/refs/*', '원본 그림: 공개 저장소라 답을 기다리는 중'),
    ('pc/store-drafts/*', '스토어 초안: 답을 기다리는 중'), ('pc/screens/*', '스토어 화면 사진: 답을 기다리는 중'),
    ('wip-items/*.jpg', '받은 그림에서 자른 상점 그림: 최신은 items/'),
    ('screens/*', '작업 중 찍은 확인 그림'), ('[a-z]*-*.png', '작업 중 찍은 확인 그림'), ('questions.js', 'questions.json 과 같은 내용의 옛 모양'), ('*.b64.txt', 'glb에서 다시 만들 수 있음'), ('site/*', '옛 사이트 사본'), ('game/*', '옛 게임 사본'),
    ('models/walk/*.glb', '걷기 작업 중: 게임에 넣은 것은 walk/'), ('*.zip', 'PC판 묶음: pc/ 에서 다시 만들어요'),
    ('*/__pycache__/*', '저절로 생긴 파일'), ('*/node_modules/*', 'npm install 로 다시 받아요'), ('backup-notes/*', '이 점검의 메모'),
]


def norm(b):
    if b[:2] == b'\xff\xd8':  # JPEG: 사진 정보 칸 빼기
        o, i = [], 2
        while i < len(b) - 4 and b[i] == 0xFF:
            m, n = b[i + 1], int.from_bytes(b[i + 2:i + 4], 'big')
            if m == 0xDA:
                o.append(b[i:]); break
            if not (0xE0 <= m <= 0xEF or m == 0xFE):
                o.append(b[i:i + 2 + n])
            i += 2 + n
        return b'J' + b''.join(o)
    if b[:4] == b'\x89PNG':  # PNG: 그림에 꼭 필요한 칸만
        o, i = [], 8
        while i < len(b):
            n, t = int.from_bytes(b[i:i + 4], 'big'), b[i + 4:i + 8]
            if t in (b'IHDR', b'PLTE', b'IDAT', b'tRNS'):
                o.append(b[i + 4:i + 8 + n])
            i += 12 + n
        return b'P' + b''.join(o)
    return b


def key(p):
    with open(p, 'rb') as f:
        return hashlib.sha1(norm(f.read())).hexdigest()


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if len(a) != 1 or not os.path.isdir(a[0]):
        print(__doc__); return 2
    root, show = os.path.abspath(a[0]), '--all' in sys.argv
    files = [f for f in subprocess.check_output(['git', '-C', REPO, 'ls-files', '-z']).decode().split('\0') if f]
    names = {}
    for f in files:
        p = os.path.join(REPO, f)
        if os.path.isfile(p):
            names.setdefault(key(p), f)
    base = {}
    for f in files:
        base.setdefault(os.path.basename(f), []).append(f)
    same, miss, near, skipped = 0, [], [], {}
    for dp, dn, fn in os.walk(root):
        dn.sort()
        for n in sorted(fn):
            p = os.path.join(dp, n); rel = os.path.relpath(p, root).replace(os.sep, '/')
            why = next((w for g, w in SKIP if fnmatch.fnmatch(rel, g) or fnmatch.fnmatch('/' + rel, g)), None)
            if not why and os.path.getsize(p) > BIG:
                why = '90MB가 넘어서 깃허브에 못 올려요'
            if why:
                skipped.setdefault(why, []).append(rel); continue
            if key(p) in names:
                same += 1
            elif n in base:
                near.append((rel, base[n]))  # 이름은 같고 내용이 다름: 주소만 고친 사본이거나 옛것
            else:
                miss.append((rel, os.path.getsize(p)))
    print(f'저장소에 있는 파일 {same}개, 빠진 파일 {len(miss)}개, 이름은 같고 내용이 다른 파일 {len(near)}개, 일부러 뺀 파일 {sum(map(len, skipped.values()))}개')
    for rel, z in miss:
        print(f'  빠짐  {rel}  ({z // 1024 + 1}KB)')
    if near:
        print('  다름  (저장소의 것이 더 새것이거나 주소만 고친 사본인지 한번 보세요)')
        for rel, L in near if show else near[:15]:
            print(f'          {rel}  ↔  {", ".join(L[:3])}')
        if not show and len(near) > 15:
            print(f'          … {len(near) - 15}개 더(--all)')
    for w, L in skipped.items():
        print(f'  뺌    {len(L)}개  {w}')
        if show:
            for r in L:
                print('          ' + r)
    return 1 if miss else 0


if __name__ == '__main__':
    sys.exit(main())
