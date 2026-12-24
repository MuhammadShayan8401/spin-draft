"""All-time players of the game's clubs and countries (Wikidata) -> scripts/data/legends.csv"""
import time
from pathlib import Path
import requests
import pandas as pd

DATA = Path(__file__).parent / 'data'
CLUBS = {'Real Madrid': 'Real Madrid CF', 'Barcelona': 'FC Barcelona', 'Man City': 'Manchester City F.C.',
    'Liverpool': 'Liverpool F.C.', 'Arsenal': 'Arsenal F.C.', 'Bayern': 'FC Bayern Munich',
    'PSG': 'Paris Saint-Germain FC', 'Inter': 'Inter Milan', 'Juventus': 'Juventus FC', 'Chelsea': 'Chelsea F.C.',
    'Man United': 'Manchester United F.C.', 'Atlético': 'Atlético Madrid', 'AC Milan': 'AC Milan',
    'Dortmund': 'Borussia Dortmund'}
NATIONS = ['Brazil', 'Argentina', 'France', 'England', 'Spain', 'Portugal', 'Germany',
           'Netherlands', 'Italy', 'Belgium', 'Croatia', 'Morocco']
MIN_EDITIONS = 40   # Wikipedia language editions: raise for only the biggest names

QUERY = """
SELECT DISTINCT ?playerLabel ?positionLabel ?links WHERE {
  ?page schema:about ?team ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name "%s"@en .
  ?player p:P54/ps:P54 ?team ; wdt:P106 wd:Q937857 ; wdt:P21 wd:Q6581097 ; wikibase:sitelinks ?links .
  FILTER(?links >= %d)
  OPTIONAL { ?player wdt:P413 ?position }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". }
}"""

teams = [('club', k, v) for k, v in CLUBS.items()] + [('country', c, f'{c} national football team') for c in NATIONS]
rows = []
for kind, team, page in teams:
    r = requests.get('https://query.wikidata.org/sparql', params={'query': QUERY % (page, MIN_EDITIONS), 'format': 'json'},
                     headers={'User-Agent': 'SpinDraftXI/1.0 (https://github.com/MuhammadShayan8401/spin-draft)'}, timeout=90)
    r.raise_for_status()
    found = r.json()['results']['bindings']
    print(team, len({x['playerLabel']['value'] for x in found}))
    if not found:
        raise SystemExit(f'No players for {team}; legends.csv was not changed.')
    rows += [{'kind': kind, 'team': team, 'player': x['playerLabel']['value'],
              'position': x.get('positionLabel', {}).get('value', ''), 'editions': int(x['links']['value'])} for x in found]
    time.sleep(5)

df = (pd.DataFrame(rows).groupby(['kind', 'team', 'player', 'editions'])['position']
      .agg(lambda s: '; '.join(sorted(set(s) - {''}))).reset_index()
      .sort_values(['kind', 'team', 'editions'], ascending=[True, True, False]))
df.to_csv(DATA / 'legends.csv', index=False, encoding='utf-8-sig')
print('Saved. Now run: python scripts/build_game_data.py')
