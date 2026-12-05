# Bold cartoon captions from the word-timed transcript. usage: python3 captions.py full_list.txt caps.ass
import json, sys, re
shots = [l.split() for l in open(sys.argv[1]) if l.strip()]
WARM = ('s1_cottage', 'gr_int', 'lampRoom', 'faces', 'climb', 'sub=radio', 'mic', 'wheelMic', 'radioCount', 'lashed', 'radioDies', 'feet', 'flashes', 'glint', 'gauge', 'sub=wheel', 'lastCall', 'silent', 'sub=W', 's1_stair')
def warm(t):  # lamp-lit shots get the warm style, sea and night get the cold one
    for s in shots:
        if float(s[2]) <= t < float(s[3]): return any(k in s[1] for k in WARM)
    return False
FIX = {'Gray': 'Grey', 'gray': 'Grey', 'rock': 'Rock', 'rock,': 'Rock,', 'hall,': 'hull,', 'Teeper': 'Keeper', 'Rekeeper': 'The keeper', 'log-book.': 'logbook.', 'liters,': 'litres,', 'gulls': "gulls'"}
words = [[a, b, FIX.get(w.strip(), w.strip())] for s in json.load(open('transcript.json')) for a, b, w in s['w']]
words = [w for w in words if not 248.0 < w[0] < 249.57]  # shortcut: five words here are unintelligible to the transcriber; add them when the script line is known
for i, w in enumerate(words):  # "rock" is only a name after Grey
    if w[2].lower().startswith('rock') and not (i and words[i - 1][2] == 'Grey'): w[2] = w[2].lower()
chunks, cur = [], []
for i, w in enumerate(words):
    cur.append(w); nxt = words[i + 1] if i + 1 < len(words) else None
    if not nxt or len(cur) >= 4 or sum(len(x[2]) + 1 for x in cur) > 20 or re.search(r'[.,?!;:]$', w[2]) or nxt[0] - w[1] > 0.35: chunks.append(cur); cur = []
ts = lambda t: '%d:%02d:%05.2f' % (t // 3600, t % 3600 // 60, t % 60)
AMBER, TEAL = '&H6BC4FF&', '&HCCD65F&'
out = ['[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
       'Style: Cold,Fredoka,82,&H00FCFFEF,&H00FCFFEF,&H002E2A06,&HA0000000,1,0,0,0,100,100,1,0,1,8,4,2,80,80,26,1',
       'Style: Warm,Fredoka,82,&H00D6F3FF,&H00D6F3FF,&H0006162A,&HA0000000,1,0,0,0,100,100,1,0,1,8,4,2,80,80,26,1',
       '\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
for ci, ch in enumerate(chunks):
    nxt = chunks[ci + 1][0][0] if ci + 1 < len(chunks) else 1e9; end = min(nxt, ch[-1][1] + 0.3); st = 'Warm' if warm(ch[0][0]) else 'Cold'; acc = TEAL if st == 'Warm' else AMBER
    for k, w in enumerate(ch):  # one event per spoken word: that word pops in the accent colour
        a = w[0]; b = ch[k + 1][0] if k + 1 < len(ch) else end; parts = []
        for j, x in enumerate(ch):
            t = x[2].upper(); mara = 'MARA' in t
            if j == k: t = '{\\c%s\\fscx126\\fscy126\\t(0,90,\\fscx110\\fscy110)}%s{\\r}' % (AMBER if mara else acc, t)
            elif mara: t = '{\\c%s}%s{\\r}' % (AMBER, t)
            parts.append(t)
        out.append('Dialogue: 0,%s,%s,%s,,0,0,0,,%s' % (ts(a), ts(b), st, ' '.join(parts)))
open(sys.argv[2], 'w').write('\n'.join(out) + '\n')
assert all(len(' '.join(x[2] for x in c)) <= 34 for c in chunks), 'a caption is too long for one line'
print(len(chunks), 'captions,', len(words), 'words')
