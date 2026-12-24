"""Transfers for one window -> scripts/data/transfers_<window>_<year>.csv
   python scripts/fetch_transfers.py summer 2027     (winter 2027 = January 2027)"""
import io, re, sys, time
import requests
import pandas as pd

API = 'https://en.wikipedia.org/w/api.php'
S = requests.Session()
S.headers['User-Agent'] = 'StudentTransferProject/1.2 (https://github.com/MuhammadShayan8401)'
from pathlib import Path
DATA = Path(__file__).parent / 'data'
DATA.mkdir(exist_ok=True)
if len(sys.argv) != 3 or sys.argv[1] not in ('summer', 'winter') or not sys.argv[2].isdigit():
    sys.exit('Usage: python scripts/fetch_transfers.py summer|winter YEAR')
KIND, YEAR = sys.argv[1], int(sys.argv[2])
# Wikipedia names a January window after the season that began the year before
WINDOW = f'Summer {YEAR}' if KIND == 'summer' else f'Winter {YEAR - 1}/{str(YEAR)[2:]}'
SEARCHES = {WINDOW: f'intitle:"football transfers" intitle:"{KIND} {YEAR if KIND == "summer" else YEAR - 1}"'}
OUT = DATA / f'transfers_{KIND}_{YEAR}.csv'
# "either": a game club OR a game country.  "both": a game club AND a game country.
MATCH = 'either'
# other spellings -> the name used in the game. Matching is exact, so Inter Miami is not Inter.
CLUBS = {
    'Real Madrid': ['Real Madrid'], 'Barcelona': ['Barcelona'],
    'Man City': ['Manchester City', 'Man City'], 'Liverpool': ['Liverpool'], 'Arsenal': ['Arsenal'],
    'Bayern': ['Bayern Munich', 'Bayern München', 'Bayern'],
    'PSG': ['Paris Saint-Germain', 'PSG'], 'Inter': ['Inter Milan', 'Internazionale', 'Inter'],
    'Juventus': ['Juventus'], 'Chelsea': ['Chelsea'],
    'Man United': ['Manchester United', 'Man United'],
    'Atletico': ['Atlético Madrid', 'Atletico Madrid', 'Atlético de Madrid'],
    'AC Milan': ['AC Milan', 'Milan'], 'Dortmund': ['Borussia Dortmund', 'Dortmund'],
}
COUNTRIES = ['Brazil', 'Argentina', 'France', 'England', 'Spain', 'Portugal',
             'Germany', 'Netherlands', 'Italy', 'Belgium', 'Croatia', 'Morocco']

def key(name):
    n = re.sub(r'\[.*?\]|\(.*?\)', '', str(name)).strip().lower()
    return re.sub(r'^(fc|cf) | (f\.c\.|fc|cf)$', '', n).strip()

CLUB_LOOKUP = {key(a): club for club, names_ in CLUBS.items() for a in names_}
COUNTRY_LOOKUP = {c.lower(): c for c in COUNTRIES}

PAGE_CACHE = globals().get('PAGE_CACHE', {})   # survives a rerun in the same Colab session

def get(params):
    for attempt in range(5):
        time.sleep(3)
        r = S.get(API, params={**params, 'format': 'json', 'maxlag': 5}, timeout=30)
        if r.status_code in (429, 503) or 'Retry-After' in r.headers:
            wait = r.headers.get('Retry-After', '')
            pause = int(wait) if wait.isdigit() else 60 * (attempt + 1)
            print(f'  Wikipedia asked us to wait {pause}s')
            time.sleep(pause)
            continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError('Still rate limited. Run the cell again later.')

# ---------- Step 1: transfer lists ----------
def titles(query):
    offset = 0
    while True:
        j = get({'action': 'query', 'list': 'search', 'srsearch': query,
                 'srlimit': 50, 'sroffset': offset})
        yield from (x['title'] for x in j['query']['search'])
        if 'continue' not in j:
            return
        offset = j['continue']['sroffset']

def column(name):
    if isinstance(name, tuple):
        name = name[-1]
    n = re.sub(r'\[.*?\]', '', str(name)).strip().lower()
    if n in ('name', 'player', 'player name', 'footballer'): return 'player'
    if 'from' in n or n in ('previous club', 'old club'): return 'from_club'
    if n == 'to' or n.endswith(' to') or n in ('new club', 'destination'): return 'to_club'
    if 'fee' in n: return 'fee'
    if 'date' in n: return 'date'
    return n

def transfer_tables(html):
    found, seen = [], []
    try:
        tables = pd.read_html(io.StringIO(html))
    except ValueError:          # page has no tables
        return found, seen
    for t in tables:
        if all(isinstance(c, int) for c in t.columns) and len(t) > 1:
            t.columns = t.iloc[0]
            t = t.iloc[1:]
        seen.append([str(c) for c in t.columns][:6])
        t.columns = [column(c) for c in t.columns]
        t = t.loc[:, ~t.columns.duplicated()]
        if 'player' in t.columns and {'from_club', 'to_club'} & set(t.columns):
            found.append(t)
    return found, seen

# ---------- Player profile parsing ----------
def clean(v):
    v = re.sub(r'<!--.*?-->|<ref[^>]*/>|<ref.*?</ref>', '', v, flags=re.S)
    v = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', v)
    v = re.sub(r'<br\s*/?>', ',', v)
    v = re.sub(r'\{\{\s*(?:ubl|unbulleted list|plainlist|flatlist|hlist|nowrap)\s*\|?', '', v, flags=re.I)
    return re.sub(r"\{\{|\}\}|''+", '', v).strip()

def field(text, name):
    m = re.search(rf'^\s*\|\s*{name}\s*=[ \t]*(.*?)(?=^\s*\||^\}}\}})', text, re.M | re.S)
    return clean(m.group(1)) if m else ''

def profile(text):
    if not re.search(r'\{\{\s*Infobox football biography', text, re.I):
        return None
    if re.search(r"women's (association )?(football|soccer)|female (association )?footballer|\bShe (is|plays)\b", text, re.I):
        return {'woman': True}
    pos = [p.strip(' *') for p in re.split(r'[,/|\n*]| and ', field(text, 'position')) if p.strip(' *')]
    teams = [field(text, f'national_?team{i}') for i in range(1, 15)]
    teams = [t for t in teams if t]
    country = re.sub(r'\s+(U-?\d+|Olympic|B|XI)\b.*', '', teams[-1]) if teams else ''
    return {'current_club': field(text, 'current_?club'), 'country': country,
            'primary_position': pos[0].title() if pos else '',
            'secondary_position': pos[1].title() if len(pos) > 1 else ''}

# ---------- Step 2: player profiles ----------
PROFILE_CACHE = globals().get('PROFILE_CACHE', {})

def lookup(names):
    todo = [n for n in names if n not in PROFILE_CACHE]
    for i in range(0, len(todo), 25):
        batch = todo[i:i + 25]
        params = {'action': 'query', 'titles': '|'.join(batch), 'redirects': 1,
                  'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main', 'rvsection': 0}
        q = get(params)['query']
        moved = {x['from']: x['to'] for x in q.get('normalized', []) + q.get('redirects', [])}
        pages = {p['title']: p['revisions'][0]['slots']['main']['*'] for p in q['pages'].values() if 'revisions' in p}
        for n in batch:
            t = n
            for _ in range(3):
                t = moved.get(t, t)
            info = profile(pages.get(t, ''))
            PROFILE_CACHE[n] = info or {}
        print(f'{min(i + 25, len(todo))}/{len(todo)} players checked')
    return {n: PROFILE_CACHE[n] for n in names if PROFILE_CACHE.get(n)}

# ---------- Run everything ----------
for window, query in SEARCHES.items():
    for title in list(titles(query)):
        if title in PAGE_CACHE or 'women' in title.lower():
            continue
        try:
            html = get({'action': 'parse', 'page': title, 'prop': 'text'})['parse']['text']['*']
            found, seen = transfer_tables(html)
            PAGE_CACHE[title] = [t.assign(window=window, source_page=title) for t in found]
            print(f'{title}: {sum(map(len, found))} rows')
            if not found:
                print('   headings seen:', seen[:3])
        except Exception as e:
            print(f'{title}: skipped ({e})')

frames = [t for title, tables in PAGE_CACHE.items() if 'women' not in title.lower() for t in tables]
assert frames, 'No transfer tables found.'
df = pd.concat(frames, ignore_index=True)
df = df.replace(r'\[\s*\w+\s*\]', '', regex=True)
df['player'] = df['player'].astype(str).str.replace(r'\s*\(.*?\)|[*†‡#]', '', regex=True).str.strip()
df = df[~df['player'].str.lower().isin(['', 'nan', 'name', 'player'])].drop_duplicates()

wanted = ['player', 'current_club', 'country', 'primary_position', 'secondary_position',
          'game_club', 'game_country', 'from_club', 'to_club', 'fee', 'date', 'window', 'source_page']

def save(data):
    data.reindex(columns=wanted).to_csv(OUT, index=False, encoding='utf-8-sig')

names = sorted({n for n in df['player'] if not re.search(r'[\[\]{}|<>#]', n)})
info = lookup(names)
df = df[~df['player'].map(lambda n: info.get(n, {}).get('woman', False))].copy()
for c in wanted[1:5]:
    df[c] = df['player'].map(lambda n: info.get(n, {}).get(c, ''))

def game_clubs(row):
    found = [CLUB_LOOKUP.get(key(row.get(c, ''))) for c in ('from_club', 'to_club', 'current_club')]
    return ', '.join(dict.fromkeys(x for x in found if x))

df['game_club'] = df.apply(game_clubs, axis=1)
df['game_country'] = df['country'].map(lambda c: COUNTRY_LOOKUP.get(str(c).strip().lower(), ''))
has_club, has_country = df['game_club'] != '', df['game_country'] != ''
df = df[has_club & has_country if MATCH == 'both' else has_club | has_country]
save(df)
print(f'{len(df)} rows kept. Profiles found for {sum(1 for n in names if n in info)} of {len(names)} players.')

print('Saved', OUT)

