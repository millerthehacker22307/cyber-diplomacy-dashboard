"""Expand incidents from EuRepoC (via HF mirror) + Wikipedia List of data breaches. No invented rows."""
import ast, json, re, urllib.request
import pandas as pd
BASE='/home/hatch/workspace/cyber-diplomacy-dashboard'
existing=pd.read_csv(f'{BASE}/data/seed_incidents.csv')
cols=list(existing.columns)
def norm(s): return re.sub(r'[^a-z0-9]','',str(s).lower())
seen=set(norm(t) for t in existing.title)
seen_org_year=set((norm(o),str(d)[:4]) for o,d in zip(existing.target_organisation,existing.incident_date))
CENT={'United States':(39.8,-98.6),'India':(21.1,78.4),'United Kingdom':(54,-2),'Germany':(51.1,10.4),'France':(46.6,2.5),'Ukraine':(48.4,31.2),'Russia':(61.5,105.3),'China':(35.9,104.2),'Australia':(-25.3,133.8),'Canada':(56.1,-106.3),'Japan':(36.2,138.3),'South Korea':(36.5,127.9),'Iran':(32.4,53.7),'Israel':(31,34.9),'Netherlands':(52.2,5.3),'Spain':(40.2,-3.6),'Italy':(41.9,12.6),'Brazil':(-14.2,-51.9),'Global':(20,0),'Estonia':(58.6,25),'Georgia':(42.3,43.7),'Saudi Arabia':(24.6,45.1),'Singapore':(1.35,103.8),'Norway':(60.5,8.5),'Costa Rica':(9.7,-84),'United Arab Emirates':(24.2,55.3),'Bangladesh':(23.7,90.4),'Taiwan':(23.7,121),'Armenia':(40.1,44.9),'Azerbaijan':(40.1,47.6),'Poland':(51.9,19.1),'Sweden':(60.1,18.6),'Finland':(61.9,25.7),'Denmark':(56.3,9.5),'Belgium':(50.5,4.5),'Switzerland':(46.8,8.2),'Austria':(47.5,14.1),'Czech Republic':(49.8,15.5),'Czechia':(49.8,15.5),'Romania':(45.9,25),'Bulgaria':(42.7,25.5),'Greece':(39.1,21.8),'Portugal':(39.4,-8.2),'Ireland':(53.4,-8.2),'New Zealand':(-40.9,174.9),'South Africa':(-30.6,22.9),'Mexico':(23.6,-102.6),'Argentina':(-38.4,-63.6),'Chile':(-35.7,-71.5),'Colombia':(4.6,-74.1),'Turkey':(38.9,35.2),'Türkiye':(38.9,35.2),'Pakistan':(30.4,69.3),'Indonesia':(-0.8,113.9),'Malaysia':(4.2,102),'Thailand':(15.9,101),'Vietnam':(14.1,108.3),'Philippines':(12.9,121.8),'North Korea':(40.3,127.5),'Iraq':(33.2,43.7),'Syria':(35,38),'Lebanon':(33.9,35.9),'Egypt':(26.8,30.8),'Nigeria':(9.1,8.7),'Kenya':(-0.02,37.9),'Lithuania':(56,24),'Latvia':(56.9,24.6),'Hungary':(47.2,19.5),'Slovakia':(48.7,19.7),'Croatia':(45.1,15.2),'Serbia':(44,20.8),'Belarus':(53.7,27.9),'Kazakhstan':(48.2,66.9),'Uzbekistan':(41.4,64.6),'Afghanistan':(33.9,67.7),'Nepal':(28.4,84.1),'Sri Lanka':(7.9,80.7),'Myanmar':(21.9,96),'Cambodia':(12.6,105),'Mongolia':(46.9,103.8),'Qatar':(25.4,51.2),'Kuwait':(29.3,47.5),'Oman':(21.5,56.9),'Jordan':(30.6,36.2),'Yemen':(15.6,47.6),'Palestine':(31.9,35.2),'Venezuela':(6.4,-66.6),'Peru':(-9.2,-75),'Ecuador':(-1.8,-78.2),'Bolivia':(-16.3,-63.6),'Paraguay':(-23.4,-58.4),'Uruguay':(-32.5,-55.8),'Cuba':(21.5,-77.8),'Guatemala':(15.5,-90.3),'Panama':(8.5,-80.8),'Dominican Republic':(18.7,-70.2),'Algeria':(28,1.7),'Morocco':(31.8,-6),'Tunisia':(33.9,9.6),'Libya':(26.3,17.2),'Sudan':(12.9,30.2),'Ethiopia':(9.1,40.5),'Ghana':(7.9,-1.2),'Angola':(-12.5,17.9),'Zambia':(-13.1,27.8),'Zimbabwe':(-19,29.9),'Mozambique':(-17.3,35.5),'Tanzania':(-6.4,34.9),'Uganda':(1.4,32.4),'Cameroon':(7.4,12.4),'Senegal':(14.5,-14.5),'Ivory Coast':(7.6,-5.6),'Mali':(17.6,-4),'Burkina Faso':(12.2,-1.7),'Niger':(17.6,8.1),'Chad':(15.5,18.7),'Somalia':(5.2,46.2),'Rwanda':(-2,30),'Botswana':(-22.3,24.7),'Namibia':(-22.6,17.1),'Madagascar':(-18.8,47),'Mauritius':(-20.3,57.6),'Iceland':(65,-18.7),'Luxembourg':(49.8,6.1),'Malta':(35.9,14.4),'Cyprus':(35.1,33.4),'Albania':(41.2,20.2),'North Macedonia':(41.6,21.7),'Montenegro':(42.7,19.4),'Bosnia and Herzegovina':(43.9,17.7),'Slovenia':(46.1,14.8),'Moldova':(47.4,28.4),'Kyrgyzstan':(41.2,74.8),'Tajikistan':(38.9,71.3),'Turkmenistan':(39.1,59.4),'Bhutan':(27.5,90.4),'Maldives':(3.2,73.2),'Laos':(19.9,102.5),'Brunei':(4.7,115),'Hong Kong':(22.3,114.2),'Macau':(22.2,113.5),'Fiji':(-17.7,178.1),'Papua New Guinea':(-6.3,147),'Solomon Islands':(-9.6,160.2),'Vanuatu':(-15.4,166.9),'Samoa':(-13.8,-172.1),'Tonga':(-21.2,-175.2),'Kiribati':(-3.4,-168.7),'Bahamas':(25,-77.4),'Jamaica':(18.1,-77.3),'Haiti':(19,-72.4),'Trinidad and Tobago':(10.7,-61.2),'Barbados':(13.2,-59.6),'Guyana':(4.9,-58.9),'Suriname':(3.9,-56),'Belize':(17.2,-88.7),'El Salvador':(13.8,-88.9),'Honduras':(15.2,-86.2),'Nicaragua':(12.9,-85),'Grenada':(12.1,-61.7),'Saint Lucia':(13.9,-61),'Antigua and Barbuda':(17.1,-61.8),'Dominica':(15.4,-61.4),'Saint Kitts and Nevis':(17.3,-62.8),'Saint Vincent and the Grenadines':(13.2,-61.2)}
def parse_list(v):
    if pd.isna(v): return []
    try:
        x=ast.literal_eval(str(v))
        flat=[]
        def rec(y):
            if isinstance(y,(list,tuple)):
                for z in y: rec(z)
            elif y and str(y)!='Not available': flat.append(str(y))
        rec(x); return flat
    except Exception: return [str(v)] if str(v).strip() else []
def clean(v):
    if v is None or (isinstance(v,float) and pd.isna(v)): return ''
    return re.sub(r'\s+',' ',str(v)).strip()
rows=[]
# EuRepoC
req=urllib.request.Request('https://huggingface.co/datasets/stu8king/securityincidents/resolve/main/incidentdatabase.csv',headers={'User-Agent':'Mozilla/5.0'})
open('/tmp/eurepoc.csv','wb').write(urllib.request.urlopen(req,timeout=60).read())
d=pd.read_csv('/tmp/eurepoc.csv',low_memory=False)
typemap=[('Ransomware','ransomware'),('Data theft','data_theft'),('Disruption','destructive'),('Hijacking','espionage')]
for _,r in d.iterrows():
    title=clean(r.get('name')); date=clean(r.get('start_date'))[:10]
    if not title or not re.match(r'\d{4}-\d{2}-\d{2}',date): continue
    if norm(title) in seen: continue
    countries=parse_list(r.get('receiver_country')); country=countries[0] if countries else 'Global'
    orgs=parse_list(r.get('receiver_name')); org=', '.join(orgs[:3])
    if org and (norm(org),date[:4]) in seen_org_year: continue
    cats=parse_list(r.get('receiver_category')); sector=(cats[0].lower() if cats else 'multiple')
    sector=re.sub(r'[^a-z ]','',sector).strip().replace(' ','_') or 'multiple'
    it=clean(r.get('incident_type')); itype='data_theft'
    for k,v in typemap:
        if k in it: itype=v; break
    actors=parse_list(r.get('initiator_name')); actor=', '.join(actors[:2])
    acountries=parse_list(r.get('initiator_country')); acountry=acountries[0] if acountries else ''
    urls=[u for u in parse_list(r.get('sources_url')) if u.startswith('http')]
    summary=clean(r.get('description'))[:500]
    lat,lon=CENT.get(country,(20,0))
    rows.append(dict(title=title,incident_date=date,end_date=clean(r.get('end_date'))[:10] if re.match(r'\d{4}-',clean(r.get('end_date'))) else '',incident_type=itype,target_country=country,target_sector=sector,target_organisation=org,attributed_actor=actor,attributed_country=acountry,attribution_status='alleged' if actor else 'unknown',summary=summary,impact=clean(r.get('functional_impact')) or clean(r.get('economic_impact')),latitude=lat,longitude=lon,source_name='EuRepoC',source_url=urls[0] if urls else 'https://eurepoc.eu/database/'))
    seen.add(norm(title))
print('eurepoc added',len(rows))
# Wikipedia breaches
req=urllib.request.Request('https://en.wikipedia.org/wiki/List_of_data_breaches',headers={'User-Agent':'Mozilla/5.0'})
open('/tmp/breaches.html','wb').write(urllib.request.urlopen(req,timeout=60).read())
tables=pd.read_html('/tmp/breaches.html',flavor='lxml')
added=0
for t in tables:
    for _,r in t.iterrows():
        entity=clean(r.get('Entity') or r.get('Agency')); year=clean(r.get('Year'))
        m=re.search(r'(19|20)\d{2}',year)
        if not entity or not m: continue
        year=m.group(0); title=f"{entity} data breach ({year})"
        if norm(title) in seen or (norm(entity),year) in seen_org_year: continue
        gov=clean(r.get('Government')); country=gov.split(',')[-1].strip() if gov else 'Global'
        if country not in CENT: country='Global' if not gov else country
        method=clean(r.get('Method')).lower()
        itype='ransomware' if 'ransom' in method else 'data_breach'
        lat,lon=CENT.get(country,(20,0))
        rows.append(dict(title=title,incident_date=f"{year}-01-01",end_date='',incident_type=itype,target_country=country,target_sector=clean(r.get('Organization type')).lower().replace(' ','_') or 'multiple',target_organisation=entity,attributed_actor='',attributed_country='',attribution_status='unknown',summary=f"Data breach at {entity} reported in {year}. Method: {clean(r.get('Method')) or 'not stated'}.",impact=f"Records: {clean(r.get('Records'))[:200]}" if clean(r.get('Records')) else '',latitude=lat,longitude=lon,source_name='Wikipedia — List of data breaches',source_url='https://en.wikipedia.org/wiki/List_of_data_breaches'))
        seen.add(norm(title)); added+=1
print('wiki added',added)
new=pd.DataFrame(rows,columns=cols)
out=pd.concat([existing,new],ignore_index=True).sort_values('incident_date').reset_index(drop=True)
out.to_csv(f'{BASE}/data/seed_incidents.csv',index=False)
# JSON newest first with ids
recs=[]
for i,r in enumerate(out.iloc[::-1].itertuples(index=False),1):
    rec={'id':len(out)-i+1}
    for c,v in zip(cols,r):
        if isinstance(v,float) and pd.isna(v): v=None
        elif v=='' : v=None
        rec[c]=v
    recs.append(rec)
json.dump(recs,open(f'{BASE}/dashboard/data/incidents.json','w'),indent=1)
print('TOTAL',len(out), out.incident_date.min(), out.incident_date.max())
print(out.target_country.value_counts().head(10).to_dict())
