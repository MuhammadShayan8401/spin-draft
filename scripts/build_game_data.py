"""scripts/data/*.csv -> public/players.json and public/legends.json (what the game reads).
   Stops without writing if the new squads look broken; --force overrides."""
import json, re, sys, unicodedata
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA, PUBLIC = ROOT / 'scripts' / 'data', ROOT / 'public'
CLUBS = ['Real Madrid', 'Barcelona', 'Man City', 'Liverpool', 'Arsenal', 'Bayern', 'PSG', 'Inter',
         'Juventus', 'Chelsea', 'Man United', 'Atlético', 'AC Milan', 'Dortmund']
NOT_CURRENT = {'Diogo Jota', 'Marc-Vivien Foé'}   # memorial entries on club pages

def read(name):
    return pd.read_csv(DATA / name, encoding='utf-8-sig').fillna('')

squads = read('players.csv')
squads['player'] = squads['player'].str.replace('\u0391', 'A')   # a Greek capital alpha typed for A
squads['club'] = squads['club'].replace('Atletico', 'Atlético')
squads = squads[~squads['player'].isin(NOT_CURRENT)].copy()
left_out = squads['club'].str.contains(r'Nassr|Inter Miami', case=False)   # players at clubs we exclude
squads = squads[~left_out].copy()

old_file = PUBLIC / 'players.json'
if old_file.exists():   # keep a nationality we already knew if the new run has none
    old = json.loads(old_file.read_text(encoding='utf-8'))
    known = {row[0]: country for country, rows in old['country'].items() for row in rows}
    squads['country'] = [c or known.get(p, '') for p, c in zip(squads['player'], squads['country'])]

short = [c for c in CLUBS if (squads['club'] == c).sum() < 20]
if (short or (squads['country'] != '').mean() < 0.7) and '--force' not in sys.argv:
    sys.exit(f'Not written: clubs under 20 players {short}, players with a country '
             f"{(squads['country'] != '').mean():.0%}. Check scripts/data/players.csv, or use --force.")

def rows(frame):
    return [[r.player, r.primary_position, r.secondary_position] for r in frame.sort_values('player').itertuples()]

current = {'club': {c: rows(squads[squads['club'] == c]) for c in CLUBS},
           'country': {c: rows(g) for c, g in squads[squads['country'] != ''].groupby('country')}}

# Stars the first legends.csv missed. Only used where the fetched file has no such player.
EXTRA = {'Lionel Messi': ('forward', ['Barcelona', 'PSG'], 'Argentina'),
         'Cristiano Ronaldo': ('forward', ['Man United', 'Real Madrid', 'Juventus'], 'Portugal'),
         'Neymar': ('forward', ['Barcelona', 'PSG'], 'Brazil')}

legends = {'club': {}, 'country': {}}
frame = read('legends.csv')
have = set(zip(frame['team'], frame['player']))
extra = [{'kind': kind, 'team': team, 'player': name, 'position': pos, 'editions': 185}
         for name, (pos, clubs, nation) in EXTRA.items()
         for kind, team in [('club', c) for c in clubs] + [('country', nation)] if (team, name) not in have]
if extra:
    frame = pd.concat([frame, pd.DataFrame(extra)], ignore_index=True)
frame = frame[~frame['player'].str.match(r'^Q\d+$') & ~frame['player'].isin(['Jason Statham', 'Julio Iglesias'])]     # entries with no English name
for (kind, team), g in frame.groupby(['kind', 'team']):
    g = g.sort_values('editions', ascending=False)        # best known first
    legends[kind][team] = [[r.player] + [p.strip().capitalize() for p in r.position.split(';') if p.strip()]
                           for r in g.itertuples()]

# Budget draft prices, 3 to 25, from fame (Wikipedia language editions). Unknown or lesser-known players cost 3.
def key(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()

prices = {}
for r in frame.itertuples():
    price = min(25, 3 + round(22 * (max(r.editions - 40, 0) / 130) ** 1.1))
    prices[key(r.player)] = max(price, prices.get(key(r.player), 3))

# Active players are also valued by their rating (ratings.csv). The higher of the two values counts.
STEPS = [(91, 24), (89, 21), (87, 18), (85, 15), (83, 13), (81, 11), (80, 10), (78, 8), (76, 7), (74, 6), (72, 5), (70, 4)]
for r in read('ratings.csv').itertuples():
    value = next((v for floor, v in STEPS if r.rating >= floor), 3)
    prices[r.player] = max(value, prices.get(r.player, 3))
for data in (current, legends):            # every listed player gets a value
    for teams in data.values():
        for squad in teams.values():
            for row in squad:
                prices.setdefault(key(row[0]), 3)

# Exact positions for every listed name -> {name: [main slots, second slots]}.
# Order of trust: positions.csv (checked by hand), then the current squad page, then the legends file.
EXACT = [('goalkeeper', ['GK']), ('left[- ](wing[- ])?back', ['LB']), ('right[- ](wing[- ])?back', ['RB']),
         ('cent(re|er|ral)[- ]?(back|half|defender)|sweeper', ['CB']),
         ('defensive midfield', ['CDM']), ('attacking midfield|playmaker', ['CAM']),
         ('central[- ]midfield', ['CM']), ('left midfield', ['LM']), ('right midfield', ['RM']), ('wide midfield', ['LM', 'RM']),
         ('left wing', ['LW', 'LM']), ('right wing', ['RW', 'RM']), ('wing', ['LW', 'RW']), ('second striker', ['ST', 'CAM']),
         ('striker|cent(re|er)[- ]forward', ['ST'])]
# 'wing half' is an old term the source also uses for wingers, so it only counts as general midfield
BROAD = {'forward': ['ST'], 'midfielder': ['CM'], 'wing half': ['CM'], 'defender': ['CB'],
         'full-back': ['LB', 'RB'], 'wing-back': ['LB', 'RB']}   # vague labels count only if nothing exact

def slots(label):
    text = label.strip().lower()
    return next((codes for pattern, codes in EXACT if re.search(pattern, text)), [])

def uniq(items):
    return list(dict.fromkeys(items))

listed = {}
for data in (current, legends):
    for teams in data.values():
        for squad in teams.values():
            for row in squad:
                listed.setdefault(key(row[0]), [[], []])[0 if data is current else 1].append(row[1:])

checked = {key(r.name_): (r.main.split(';'), [s for s in r.second.split(';') if s])
           for r in read('positions.csv').rename(columns={'name': 'name_'}).itertuples()}
# Ordered positions for active players (ratings.csv, from the EA FC list): first is the main one.
CODE = {'GK': 'GK', 'CB': 'CB', 'LB': 'LB', 'RB': 'RB', 'LWB': 'LWB', 'RWB': 'RWB', 'CDM': 'CDM', 'CM': 'CM', 'CAM': 'CAM',
        'LM': 'LM', 'RM': 'RM', 'LW': 'LW', 'RW': 'RW', 'ST': 'ST', 'CF': 'ST'}
LINE = {'GK': 0, 'CB': 1, 'LB': 1, 'RB': 1, 'LWB': 1, 'RWB': 1, 'CDM': 2, 'CM': 2, 'CAM': 2, 'LM': 2, 'RM': 2, 'LW': 3, 'RW': 3, 'ST': 3}
rated = {r.player: [CODE[c] for c in str(r.positions).split(';') if c in CODE] for r in read('ratings.csv').itertuples()}

def plausible(codes, past, now):
    """A same-named modern player must not overwrite a retired one: the lines of the pitch have to agree."""
    if now:
        return True
    old = {LINE[c] for row in past for label in row for c in slots(label) or BROAD.get(label.lower(), [])}
    new = LINE[codes[0]]
    return not old or any(abs(new - line) == 0 for line in old) or (new in (2, 3) and old & {2, 3})

positions = {}
for name, (now, past) in listed.items():
    if name in checked:
        positions[name] = list(checked[name])
        continue
    codes = rated.get(name)
    if codes and (codes[0] == 'GK') == any('oalkeeper' in x for row in now + past for x in row) and plausible(codes, past, now):
        positions[name] = [codes[:1], codes[1:]]
        continue
    if now:                                    # squad pages list the main position first
        labels = now[0]
        main = slots(labels[0]) or BROAD.get(labels[0].lower(), []) if labels and labels[0] else []
        second = uniq(c for x in labels[1:] for c in slots(x) or BROAD.get(x.lower(), []))
    else:                                      # legends labels have no order: exact ones are main
        labels = uniq(x for row in past for x in row)
        main = uniq(c for x in labels for c in slots(x))
        second = uniq(c for x in labels for c in BROAD.get(x.lower(), []))
        if not main:
            main, second = second, []
    positions[name] = [main, [c for c in second if c not in main]]

# Facts the computer opponent uses for challenges: f foot, y birth year, a still playing, c wheel clubs played for.
traits = {}
def trait(name):
    return traits.setdefault(name, {})
for data in (current, legends):
    for team, squad in data['club'].items():
        for row in squad:
            t = trait(key(row[0]))
            t['c'] = sorted(set(t.get('c', [])) | {team})
for r in read('ratings.csv').itertuples():
    trait(r.player).update(f=r.foot, y=int(r.born), a=1)
for squad in current['club'].values():
    for row in squad:
        trait(key(row[0]))['a'] = 1
for r in read('traits.csv').itertuples():      # hand-checked, wins over the above
    if r.born: trait(r.player)['y'] = int(r.born)
    if r.foot: trait(r.player)['f'] = r.foot

# Wing-back spots (3-5-2, 5-3-2): full-backs and wide midfielders can fill them.
for main, second in positions.values():
    for wing, back, wide in (('LWB', 'LB', 'LM'), ('RWB', 'RB', 'RM')):
        if wing in main or wing in second:
            continue
        if back in main:
            main.append(wing)
        elif back in second or wide in main:
            second.append(wing)

for name, data in (('players.json', current), ('legends.json', legends), ('prices.json', prices), ('traits.json', traits), ('positions.json', positions)):
    (PUBLIC / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

print(f'Written: {len(squads)} current players, {len(frame)} legend entries. Commit and push to publish.')
