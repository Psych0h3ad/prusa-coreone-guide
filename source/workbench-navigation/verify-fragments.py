"""Regenerate the Plus manual fragment table from its distributed source URLs."""
from pathlib import Path
from urllib.parse import urlparse
import hashlib,json,sys

def derive(dist):
    tables={lang:json.loads((dist/f'locales/manual-{lang}.json').read_bytes()) for lang in ('en','cs','de')}
    jp=(dist/'manual-ja-sources.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';')
    ja=json.loads(jp)
    out={}
    for flow,book in tables['en'].items():
        rows={}
        for step in book['steps']:
            urls=[urlparse(url) for url in [tables['en'][flow]['steps'][step]['source'],ja[step],
                  tables['cs'][flow]['steps'][step]['source'],tables['de'][flow]['steps'][step]['source']]]
            if urls[0].fragment!=step or any(u.hostname!='help.prusa3d.com' or not u.fragment.isdecimal() for u in urls):
                raise ValueError('Unrecognized official step link for '+step)
            rows[step]=[int(u.fragment) for u in urls[1:]]
        out[flow]=rows
    return (json.dumps(out,separators=(',',':'))+'\n').encode()
if __name__=='__main__':
    dist=Path(sys.argv[1])
    body=derive(dist)
    name='classic-step-fragments-'+hashlib.sha256(body).hexdigest()[:12]+'.json'
    if (dist/name).read_bytes()!=body:raise ValueError(name+' differs from the source URLs')
    print(name,len(body))
