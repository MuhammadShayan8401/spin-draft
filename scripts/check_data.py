"""Checks public/*.json before the data workflow commits it. Exit code 1 means "do not publish".
   python scripts/check_data.py"""
import csv, datetime, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(name):
    return json.loads((ROOT / 'public' / name).read_text(encoding='utf-8'))


players, positions, traits, prices = (load(f'{n}.json') for n in ('players', 'positions', 'traits', 'prices'))
# people who must never appear in a current squad (deceased or retired)
with open(ROOT / 'scripts' / 'data' / 'retired.csv', encoding='utf-8') as f:
    retired = {r['player'] for r in csv.DictReader(f)}


def key(name):
    import unicodedata
    return ''.join(c for c in unicodedata.normalize('NFD', name) if not unicodedata.combining(c)).lower()


errors, warnings, seen = [], [], {}
for club, squad in players['club'].items():
    if not 20 <= len(squad) <= 75:
        errors.append(f'{club}: {len(squad)} players (expected 20 to 75)')
    names = [key(r[0]) for r in squad]
    errors += [f'{club}: {n} listed twice' for n in {n for n in names if names.count(n) > 1}]
    for row in squad:
        seen.setdefault(key(row[0]), []).append(club)
errors += [f'{n} is in two current squads: {", ".join(c)}' for n, c in seen.items() if len(c) > 1]

current = [r[0] for group in ('club', 'country') for squad in players[group].values() for r in squad]
errors += [f'{n} is in a current squad but is listed in retired.csv' for n in sorted(set(current) & retired)]
old = datetime.date.today().year - 41
warnings += [f'{n}: born {traits[key(n)]["y"]}, check they still play' for n in sorted(set(current))
             if traits.get(key(n), {}).get('y', 9999) <= old]

missing = sorted({n for n in current if not positions.get(key(n), [[]])[0]})
share = len(missing) / max(1, len(set(current)))
(errors if share > 0.10 else warnings).extend([f'{len(missing)} current players ({share:.0%}) have no main position: '
                                               + ', '.join(missing[:8])] if missing else [])
errors += [f'{n}: no budget value' for n in sorted(set(current)) if key(n) not in prices][:10]
if len(players['country']) < 12:
    errors.append('fewer than 12 countries have players')

for line in warnings:
    print('WARNING', line)
for line in errors:
    print('ERROR', line)
print(f'{len(errors)} errors, {len(warnings)} warnings')
sys.exit(1 if errors else 0)
