import json, re, sys
BP = 'O:/Receptor Museum/atlas-app/docs/superpowers/mockups/bench-v4/figures/brain-grays.js'
import os
S = os.path.dirname(os.path.abspath(__file__)) + '/'
src = open(BP, encoding='utf-8').read()
sil = json.load(open(S + 'sil720.json'))['points']
sul = json.load(open(S + 'sulci-kept.json'))['paths']

def arr(points, indent='      '):
    lines = ['[' + ', '.join(f'{round(x, 1):g}' for x in [p[0], p[1]]) + ']' for p in points]
    return '[\n' + ',\n'.join(indent + l for l in lines) + '\n    ]'

PONS = [[254,318],[272,316],[288,320],[299,331],[303,350],[302,374],[297,396],[285,408],[268,411],[252,402],[243,386],[240,362],[242,338],[246,324]]
MEDULLA = [[270,409],[292,411],[312,409],[328,410],[333,424],[334,446],[330,454],[300,455],[289,452],[281,440],[274,426]]
BSBACK = [[330,300],[331,330],[331,360],[331,390],[331,420],[332,448]]

def sub(pat, repl, text, flags=re.S):
    new, n = re.subn(pat, lambda m: repl, text, count=1, flags=flags)
    assert n == 1, pat
    return new

src = sub(r'"sil": \[.*?\n    \],\n    "CALLOSUM"', '"sil": ' + arr(sil) + ',\n    "CALLOSUM"', src)
src = sub(r'"SULCI": \{.*?\n    \},\n    "PFC_REGION"', '"SULCI": [\n' + ',\n'.join('      ' + arr(p['pts'], '        ') for p in sul) + '\n    ],\n    "PFC_REGION"', src)
src = sub(r'"PONS": \[.*?\],\n    "MIDBRAIN"', '"PONS": ' + arr(PONS) + ',\n    "MIDBRAIN"', src)
src = sub(r'"MEDULLA_FRONT": \[.*?\],\n    "BRAINSTEM_BACK"', '"MEDULLA": ' + arr(MEDULLA) + ',\n    "BRAINSTEM_BACK"', src)
src = sub(r'"BRAINSTEM_BACK": \[.*?\],\n    "FOURTH_V"', '"BRAINSTEM_BACK": ' + arr(BSBACK) + ',\n    "FOURTH_V"', src)
src = sub(r'",\n      "tmn-hyp": "[^"]*"', '"', src)
src = src.replace("parts.push(path('e-medulla', 'region', o, 'open', spline(D.MEDULLA_FRONT, false)));",
                  "parts.push(path('r-medulla', 'region', o, 'region', spline(D.MEDULLA, true)));")
src = src.replace("parts.push(path('e-brainstem-back', 'region', o, 'open', spline(D.BRAINSTEM_BACK, false)));",
                  "parts.push(path('e-brainstem-back', 'region', o, 'open', spline(D.BRAINSTEM_BACK, false)));")
old_proj = ": kind === 'projected' ? `${FILL};${FINE};${DASH}`"
assert old_proj in src
src = src.replace(old_proj, ": kind === 'projected' ? `${FILL};stroke:var(--brass);stroke-opacity:.28;stroke-width:var(--fig-w-fine,1px)`")
old_sul = "for (const [k, pts] of Object.entries(D.SULCI)) parts.push(path(`s-${k}`, 'region sulcus', o, 'open', spline(pts, false)));"
assert old_sul in src
src = src.replace(old_sul, "D.SULCI.forEach((pts, i) => parts.push(path(`s-${i}`, 'region sulcus', o, 'open', spline(pts, false))));")
open(BP, 'w', encoding='utf-8', newline='\n').write(src)
print('written', len(src))
