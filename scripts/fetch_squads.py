"""Current squads of the game's clubs and countries -> scripts/data/players.csv"""
import re, time
import requests
import pandas as pd
from pathlib import Path
DATA = Path(__file__).parent / 'data'
DATA.mkdir(exist_ok=True)

API = 'https://en.wikipedia.org/w/api.php'
S = requests.Session()
S.headers['User-Agent'] = 'StudentTransferProject/1.3 (https://github.com/MuhammadShayan8401)'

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

COUNTRIES = ['Brazil', 'Argentina', 'France', 'England', 'Spain', 'Portugal',
             'Germany', 'Netherlands', 'Italy', 'Belgium', 'Croatia', 'Morocco']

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

# ---------- Step 3: full current squads of the game's clubs and national teams ----------
CLUB_PAGES = {'Real Madrid': 'Real Madrid CF', 'Barcelona': 'FC Barcelona', 'Man City': 'Manchester City F.C.',
    'Liverpool': 'Liverpool F.C.', 'Arsenal': 'Arsenal F.C.', 'Bayern': 'FC Bayern Munich',
    'PSG': 'Paris Saint-Germain FC', 'Inter': 'Inter Milan', 'Juventus': 'Juventus FC', 'Chelsea': 'Chelsea F.C.',
    'Man United': 'Manchester United F.C.', 'Atletico': 'Atlético Madrid', 'AC Milan': 'AC Milan',
    'Dortmund': 'Borussia Dortmund'}
NATION_PAGES = {c: f'{c} national football team' for c in COUNTRIES}
CLUB_ROW = r'(?:fs player|football squad player)'
NATION_ROW = r'nat fs (?:g )?player'     # current squad only, not the "recent call-ups" list

def wikitext(title):
    j = get({'action': 'parse', 'page': title, 'prop': 'wikitext', 'redirects': 1})
    return j.get('parse', {}).get('wikitext', {}).get('*', '')

def templates(text, pattern):
    """Return the parameters of every template whose name matches pattern."""
    out = []
    for m in re.finditer(r'\{\{\s*' + pattern + r'\s*(?=\|)', text, re.I):
        depth, i, part, parts = 1, m.end(), '', []
        while i < len(text) and depth:
            two = text[i:i + 2]
            if two in ('{{', '[['):
                depth, part, i = depth + 1, part + two, i + 2
            elif two in ('}}', ']]'):
                depth, i = depth - 1, i + 2
                if depth: part += two
            elif text[i] == '|' and depth == 1:
                parts.append(part); part = ''; i += 1
            else:
                part += text[i]; i += 1
        parts.append(part)
        out.append({k.strip(): v.strip() for k, v in (p.split('=', 1) for p in parts if '=' in p)})
    return out

def person(value):
    """(shown name, Wikipedia page title) from a squad row's name field."""
    link = re.search(r'\[\[([^\]|#]+)(?:\|([^\]]*))?\]\]', value)
    if link:
        return (link.group(2) or link.group(1)).strip(), link.group(1).strip()
    sort = re.search(r'\{\{\s*sortname\s*\|([^|}]*)\|([^|}]*)', value, re.I)
    name = f'{sort.group(1)} {sort.group(2)}'.strip() if sort else clean(value)
    return name, name

def squad(title, pattern):
    text = wikitext(title)
    rows = templates(text, pattern)
    if not rows:   # some pages keep the squad in its own template page
        for name in re.findall(r'\{\{\s*([^{}|\n]*squad)\s*\}\}', text, re.I):
            rows += templates(wikitext('Template:' + name.strip()), pattern)
    return rows

NAT_CODES = dict(x.split(' ', 1) for x in 'ALB Albania,ALG Algeria,ARG Argentina,AUS Australia,AUT Austria,BEL Belgium,BIH Bosnia and Herzegovina,BFA Burkina Faso,BRA Brazil,BUL Bulgaria,CAN Canada,CHI Chile,CIV Ivory Coast,CMR Cameroon,COD DR Congo,COL Colombia,CRO Croatia,CZE Czech Republic,DEN Denmark,ECU Ecuador,EGY Egypt,ENG England,ESP Spain,FIN Finland,FRA France,GAM Gambia,GEO Georgia,GER Germany,GHA Ghana,GRE Greece,GUI Guinea,HUN Hungary,IRL Republic of Ireland,ISL Iceland,ISR Israel,ITA Italy,JAM Jamaica,JPN Japan,KOR South Korea,KOS Kosovo,MAR Morocco,MEX Mexico,MLI Mali,NED Netherlands,NGA Nigeria,NIR Northern Ireland,NOR Norway,NZL New Zealand,PAR Paraguay,PER Peru,POL Poland,POR Portugal,ROU Romania,RSA South Africa,RUS Russia,SCO Scotland,SEN Senegal,SRB Serbia,SUI Switzerland,SVK Slovakia,SVN Slovenia,SWE Sweden,TUN Tunisia,TUR Turkey,UKR Ukraine,URU Uruguay,USA United States,UZB Uzbekistan,VEN Venezuela,WAL Wales'.split(','))

def nation(value):
    value = clean(value)
    return NAT_CODES.get(value.upper(), value)

players = {}
for pages, pattern, kind in ((CLUB_PAGES, CLUB_ROW, 'club'), (NATION_PAGES, NATION_ROW, 'nation')):
    for team, title in pages.items():
        try:
            rows = squad(title, pattern)
        except Exception as e:
            print(f'{team}: skipped ({e})'); continue
        print(f'{team} ({kind}): {len(rows)} players')
        for row in rows:
            name, page = person(row.get('name', ''))
            if not name:
                continue
            p = players.setdefault(page, {'player': name, 'club': '', 'country': '', 'squad_position': ''})
            p['squad_position'] = p['squad_position'] or clean(row.get('pos', ''))
            if kind == 'club':
                p['club'] = team
                p['nat'] = nation(row.get('nat', ''))
            else:
                p['country'] = team
                p['club'] = p['club'] or person(row.get('club', ''))[0]

details = lookup(sorted(players))
squads = []
for page, p in players.items():
    d = details.get(page, {})
    squads.append({'player': p['player'],
                   'club': p['club'] or d.get('current_club', ''),
                   'country': p['country'] or p.get('nat', '') or d.get('country', ''),
                   'primary_position': d.get('primary_position') or p['squad_position'],
                   'secondary_position': d.get('secondary_position', '')})
assert squads, 'No squad players found.'
df = pd.DataFrame(squads).sort_values(['club', 'player'])
df.to_csv(DATA / 'players.csv', index=False, encoding='utf-8-sig')
print(len(df), 'players saved. Now run: python scripts/build_game_data.py')
