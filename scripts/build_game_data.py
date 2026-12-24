"""scripts/data/*.csv -> public/players.json and public/legends.json (what the game reads).
   Stops without writing if the new squads look broken; --force overrides."""
import json, re, sys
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
squads['club'] = squads['club'].replace('Atletico', 'Atlético')
squads = squads[~squads['player'].isin(NOT_CURRENT)].copy()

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

legends = {'club': {}, 'country': {}}
frame = read('legends.csv')
frame = frame[~frame['player'].str.match(r'^Q\d+$')]     # entries with no English name
for (kind, team), g in frame.groupby(['kind', 'team']):
    g = g.sort_values('editions', ascending=False)        # best known first
    legends[kind][team] = [[r.player] + [p.strip().capitalize() for p in r.position.split(';') if p.strip()]
                           for r in g.itertuples()]

for name, data in (('players.json', current), ('legends.json', legends)):
    (PUBLIC / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

sw = PUBLIC / 'sw.js'   # new cache version, so installed copies fetch the new lists
sw.write_text(re.sub(r"(VERSION = 'v)(\d+)", lambda m: m.group(1) + str(int(m.group(2)) + 1),
                     sw.read_text(encoding='utf-8'), count=1), encoding='utf-8')
print(f'Written: {len(squads)} current players, {len(frame)} legend entries. Commit and push to publish.')
