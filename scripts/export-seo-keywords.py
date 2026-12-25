"""Export actual rendered metadata and page intent; no fabricated search-volume estimates."""
from pathlib import Path
import csv,json,re,html
root=Path(__file__).resolve().parent.parent
dist=root/'dist'; output=root/'docs/seo/worldwide-rd-2026-12-21'
data=json.loads((root/'src/data/cameras.json').read_text())
cams={c['id']:c for c in data}
countries={c['slug']:c for c in json.loads((root/'src/data/countries.json').read_text())}
cities={(c['countryCode'],c['slug']):c for c in json.loads((root/'src/data/cities.json').read_text())}
cats={c['slug']:c for c in json.loads((root/'src/data/categories.json').read_text())}
locales={'de','es','fr','it','ja','pt-br'}
rows=[]
for f in sorted(dist.rglob('*.html')):
 rel=f.relative_to(dist).as_posix(); route='/' + rel.removesuffix('index.html'); parts=route.strip('/').split('/')
 s=f.read_text(); t=html.unescape(re.search(r'<title>([^<]*)</title>',s)[1]); d=html.unescape(re.search(r'<meta name="description" content="([^"]*)"',s)[1])
 h=re.search(r'<h1[^>]*>(.*?)</h1>',s,re.S); h=html.unescape(re.sub(r'<[^>]+>','',h[1])).strip() if h else ''
 keyword=t.removesuffix(' | GlobeLiveCams')
 lang=parts[0] if parts[0] in locales else 'en'
 kind='Support / utility'; supporting=''; priority='P3'; intent='Information'
 if route=='/': kind='Homepage';keyword='live webcams worldwide'; supporting='free public webcams; live cameras around the world';priority='P1';intent='Global discovery'
 elif parts[0]=='camera':
  c=cams[parts[1]]; kind='Camera';keyword=c['name'] if 'live webcam' in c['name'].lower() else c['name']+' live webcam';city=cities.get((c['countryCode'],c['citySlug']),{}).get('name','');supporting='; '.join(x for x in [city,cats[c['category']]['title'],c['whatYouCanSee'][0] if c['whatYouCanSee'] else '',c['sourceName'],'public webcam'] if x);priority='P1' if c['verificationStatus']=='verified' else 'P2';intent='Specific viewpoint'
 elif parts[0] in countries:
  co=countries[parts[0]]
  if len(parts)==1: kind='Country';keyword=co['name']+' live webcams';supporting='country webcam directory; public camera views; local time'
  elif len(parts)==2: kind='City';keyword=cities.get((co['code'],parts[1]),{}).get('name',parts[1])+' live webcams';supporting=co['name']+'; public webcams; landmarks; local time'
  else: kind='Region'; keyword=h;supporting=co['name']+'; cities and towns; public webcams'
  priority='P1';intent='Destination browsing'
 elif parts[0]=='live-cams':
  kind='Category' if len(parts)>1 else 'Category directory';keyword=cats[parts[1]]['title'] if len(parts)>1 else 'live webcams by category';supporting='public webcams; free viewing; worldwide';priority='P1';intent='View type browsing'
 elif parts[0] in locales: kind='Localized directory';priority='P2';intent='Localized destination browsing';supporting='Localized language metadata; existing hreflang'
 elif parts[0]=='guides': kind='Editorial guide';priority='P2';intent='Viewing questions and travel planning';supporting='public webcam; local time; viewing conditions'
 elif parts[0]=='countries' and len(parts)>1:kind='Continent';priority='P2';intent='Browse by geography'
 elif route=='/cameras/':kind='Directory';keyword='live webcam directory';priority='P1';intent='Find and filter public webcams'
 elif route=='/world-map/':kind='Map';keyword='world map of live webcams';priority='P2';intent='Geographical discovery'
 indexable='no' if re.search(r'<meta name="robots" content="noindex',s) else 'yes'
 rows.append([route,kind,lang,priority,keyword,supporting,intent,t,len(t),d,len(d),h,indexable,'Not measured'])
with (output/'page-keyword-map.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['existing_path','page_type','language','priority','primary_keyword','supporting_terms','intent','rendered_title','title_length','rendered_description','meta_length','h1','indexable','monthly_volume']);w.writerows(rows)
print('Rows:',len(rows),'Titles over 60:',sum(r[8]>60 for r in rows),'Meta over 155:',sum(r[10]>155 for r in rows))
print('Types:',{r[1]:sum(x[1]==r[1] for x in rows) for r in rows})
