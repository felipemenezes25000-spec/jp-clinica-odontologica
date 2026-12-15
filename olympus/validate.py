"""Verifica a saída estática sem acessar serviços externos."""
from pathlib import Path
from urllib.parse import urlsplit
import json,xml.etree.ElementTree as XML, re
d=Path('dist')
def paths(sitemap):
 return {urlsplit(x.text).path for x in XML.parse(sitemap).iter() if x.tag.endswith('loc')}
urls={'/'+'/'.join(p.parent.relative_to(d).parts) for p in d.rglob('index.html')}
indexaveis=set(json.loads(Path('../src/lib/conteudo/indexaveis.json').read_text(encoding='utf-8')))
sitemap=paths(d/'sitemap.xml')
assert sitemap==paths(Path('../public/sitemap.xml'))
assert {p for p in sitemap if p.startswith('/conteudo/')}==indexaveis
assert len(urls)==276 and sitemap <= urls
errors=[]
titles=set()
for url in sorted(urls):
 path=d/url.strip('/')/'index.html'
 s=path.read_text()
 assert ('name="robots" content="noindex' in s)==(url not in sitemap),url
 if url in sitemap:
  for p in re.findall(r'href="(/conteudo/[^"#?]+)',s):
   assert p in indexaveis,(url,p)
 if s.count('<h1>')!=1:errors.append([url,'h1'])
 title=s.split('<title>')[1].split('</title>')[0]
 assert title not in titles,title
 titles.add(title)
 assert f'<link rel="canonical" href="https://www.jpclinicaodontologica.com.br{url}">' in s
 g=json.loads(s.split('application/ld+json">')[1].split('</script>')[0])['@graph']
 assert len(g)>=3
 if url.startswith('/conteudo/'): assert 'reviewedBy' in g[0] and any(x['@type']=='Article' for x in g)
 for p in re.findall(r'(?:href|src|poster|srcset)="([^"]*)"',s):
  if p.startswith(('https://','http://','tel:','mailto:')):continue
  link=urlsplit(p)
  key=link.path or url
  if key in urls:
   if link.fragment and f'id="{link.fragment}"' not in (d/key.strip('/')/'index.html').read_text():errors.append((url,p))
  elif not (d/key.strip('/')).is_file():errors.append((url,p))
for f in d.rglob('*.mp4'):
 assert b'ftyp' in f.read_bytes()[:32],f
for asset in ['studio.js','studio.css','assets/implant.js','assets/implant-fallback.webp']:
 assert (d/asset).stat().st_size>4000,asset
assert all(k in ( (d/'studio.css').read_text()+(d/'olympus.css').read_text() ) for k in ('.coverframe{','.collection{','.panorama{','.modelstage{','.moment.current{'))
assert not errors,errors[:12]
print(len(titles),'títulos únicos, dados estruturados e links locais válidos.',len(list(d.rglob('*.mp4'))),'vídeos.')

# Verificações das páginas geradas e dos contratos de navegação.
from collections import Counter
from hashlib import sha256
from urllib.parse import parse_qs
from html import unescape
counts=Counter()
for url in sorted(urls):
 s=(d/url.strip('/')/'index.html').read_text()
 assert s.count('class="brand"')==2 and s.count('src="/assets/logo-jp.svg"')==2
 assert s.count('alt="JP Clínica Odontológica"')==2
 ids=re.findall(r'\sid="([^"]+)"',s)
 assert len(ids)==len(set(ids)),(url, 'id repetido')
 for key in re.findall(r'\s(?:aria-labelledby|aria-controls|for)="([^"]+)"',s):
  assert all(name in ids for name in key.split()),(url,key)
 assert 'data-origin=' not in s,url
 assert '<html lang="pt-BR">' in s and 'class="navend"' in s and 'class="bookmodal"' in s
 assert '<meta name="description" content="' in s and 'property="og:image"' in s
 assert '<main id="principal">' in s and '<script defer src="/signals.js">' in s
 assert 'id="pop-schedule"' in s and 'action="https://wa.me/5511976165117"' in s
 for a in re.findall(r'<a [^>]+>',s):
  if 'target="_blank"' in a: assert 'noopener' in a,(url,a)
  if 'wa.me/' in a:
   dest=urlsplit(unescape(re.search(r'href="([^"]+)"',a)[1]))
   params=parse_qs(dest.query,keep_blank_values=True)
   assert (dest.scheme,dest.netloc,dest.path)==('https','wa.me','/5511976165117'),url
   assert set(params)=={'text'} and len(params['text'])==1,url
   texto=params['text'][0]
   assert texto.startswith('Olá! Vim pelo site da JP. ') and len(texto)<220,url
   assert not re.search(r'Site JP ·|implante|clareamento|invisalign|convênio|urgência',texto,re.I),url
   counts['whatsapp']+=1
 for img in re.findall(r'<img [^>]+>',s):
  assert ' alt="' in img and re.search(' width="[1-9][0-9]*"',img) and re.search(' height="[1-9][0-9]*"',img),(url,img)
  counts['imagens']+=1
 assert not re.search(r'<(?:img|script|video|iframe)[^>]*\ssrc="https?:',s),url
 for video in re.findall(r'<video [^>]+>',s):
  assert all(x in video for x in ['aria-label=','poster=','preload="none"','controls','playsinline']),url
  counts['vídeos']+=1
 g=json.loads(s.split('application/ld+json">')[1].split('</script>')[0])['@graph']
 types={x['@type'] for x in g if isinstance(x['@type'],str)}
 if url!='/':assert 'BreadcrumbList' in types
 if url.startswith('/tratamentos/'):
  assert 'Service' in types and 'class="milestones"' in s and 'id="faq"' in s
  counts['tratamentos']+=1
 if url.startswith('/conteudo/'):
  assert 'class="readnav"' in s and 'class="context"' in s
  assert ('id="duvidas"' in s)==('href="#duvidas"' in s),url
  counts['guias']+=1
 if 'FAQPage' in types: counts['páginas com FAQ']+=1
 if url=='/':
  assert all(s.count(x)==n for x,n in [('data-bio=',7),('class="moment ',3),('class="chapter',4)])
assert counts['guias']==248 and counts['tratamentos']==15
assert 'noindex' in (d/'404.html').read_text()
assert (d/'robots.txt').exists() and (d/'llms.txt').exists()
for css in d.glob('*.css'):
 for url in re.findall(r'url\([\'"]?(/[^)"\']+)',css.read_text()): assert (d/url[1:]).is_file(),(css,url)
for name in ('page_view','view_service','click_whatsapp','click_phone','click_schedule','form_start','form_submit','view_team','scroll_depth'):
 assert re.search(r'''['"]'''+name+r'''['"]''',(d/'signals.js').read_text())
print('Conferência final',dict(counts))

# As coleções são distintas e correspondem ao mesmo tratamento ou tema de leitura.
from visuals import procedure,topicpic,HOME_ART,catalog_pic,illustration,aligner_pic,GUIDES,guide_alt
def markup(url):
 return (d/url.strip('/')/'index.html').read_text()
def check_asset(url,photo):
 img='/assets/'+photo+'.webp'
 assert (d/img[1:]).is_file(),img
 html=markup(url)
 assert f'property="og:image" content="https://www.jpclinicaodontologica.com.br{img}"' in html,url
 return img,html
def same_card(html,url,asset):
 card=next((s for s in html.split('</a>') if 'href="'+url+'"' in s and asset in s),None)
 assert card,(url,asset)
iv='/tratamentos/alinhadores-transparentes'
home=markup('/')
listing=markup('/tratamentos')
guides=markup('/conteudo')
for url in sorted(urls):
 if not url.startswith('/tratamentos/'):continue
 asset,html=check_asset(url,procedure(url.split('/')[-1]))
 key=url.split('/')[-1]
 same_card(home,url,'/assets/'+HOME_ART[key]+'.webp')
 same_card(listing,url,'/assets/'+catalog_pic(key)+'.webp')
 if url!=iv:assert asset in html.split('class="tphoto">')[1].split('</div>')[0]
for r in json.loads(Path('articles.json').read_text()):
 asset,html=check_asset(r['path'],topicpic(r))
 assert asset in html.split('class="article-art">')[1].split('</figure>')[0]
 if r['path'] in indexaveis:
  same_card(guides,r['path'],'/assets/'+illustration(r)+'.webp')
  assert ('id="duvidas"' in html)==bool(r['faq']),r['path']
 assert unescape(guide_alt(r)) in unescape(html)
assert set(GUIDES)=={p for p in urls if p.startswith('/conteudo/')}
media=d/'assets/invisalign'
source=json.loads(Path('invisalign-sources.json').read_text())
clips=re.findall(r'data-clip="([^"]+)"',markup(iv))
assert len(set(clips))==len(clips)==8
assert {x+'.mp4' for x in clips+['scanner','flower']}==set(source['videos'])
for name in source['videos']:
 assert (media/name).is_file() and (media/name).with_suffix('.webp').is_file()
for name in source['fotos']: assert (media/name).is_file()
for url in [iv,'/']:
 assert all(name in markup(url) for name in ('invisalign.js','invisalign.css','#simulacoes'))
assert 'flower-m.mp4' in markup(iv) and 'iv-product' in home and 'flower-m.mp4' not in home
print('Imagens de procedimentos e guias verificadas. 10 filmes oficiais, incluindo 8 simulações.')
covers=re.findall(r'<div class="indexpic"><img [^>]*src="([^"]+)"',guides)
assert len(covers)==len(set(covers))==len(indexaveis)
suggested=markup(iv).split('class="wrap related iv-guides"')[1].split('</section>')[0]
thumbs=re.findall('<img [^>]*src="([^"]+)"',suggested)
assert len(thumbs)==len(set(thumbs))>0
assert '/conteudo/comparar-alinhadores-e-aparelhos' in suggested

# Só entram no catálogo, no site e nas referências serviços disponíveis na clínica.
from editorial import PATHS, CATEGORIES
services={'/tratamentos/'+slug for slug in PATHS}
assert services == {url for url in urls if url.startswith('/tratamentos/')}
assert set(CATEGORIES.values()) <= set(PATHS)
assert set(re.findall(r'<a href="(/tratamentos/[^"]+)" class="service"',home))==services
assert set(re.findall(r'class="listing" [^>]*href="(/tratamentos/[^"]+)"',listing))==services
for link,entry in json.loads(Path('media.json').read_text()).items():
 assert link in urls and entry['treatment'] in urls
 assert all((d/entry[key].lstrip('/')).is_file() for key in ('src','poster'))
for a in json.loads(Path('articles.json').read_text()):
 assert a['path'] in urls and set(a['related']) <= urls

# Impede a repetição, inclusive de um arquivo copiado com outro nome.
from editorial import size
from collections import defaultdict
brand_files={'/assets/logo-jp.svg','/assets/invisalign/marca.svg'}
brand_files.update(re.findall(r'<img src="([^"]+)"',home.split('class="marquee">')[1].split('</div>')[0]))
assert len(brand_files)==10
usage=defaultdict(list)
social=set()
for url in sorted(urls|{'/404'}):
 content=markup(url) if url!='/404' else (d/'404.html').read_text()
 image=re.search(r'property="og:image" content="([^"]+)"',content)[1]
 assert image not in social,(url,image)
 social.add(image)
 for tag in re.findall(r'<(?:img|video|source) [^>]+>',content):
  attr='poster' if tag.startswith('<video') else 'srcset' if tag.startswith('<source') else 'src'
  match=re.search(r' (?:data-)?'+attr+r'="([^"]+)"',tag)
  if not match or match[1] in brand_files:continue
  f=d/match[1].lstrip('/')
  assert f.is_file() and min(size(match[1]))>100,f
  usage[sha256(f.read_bytes()).digest()].append((url,f.name))
# O perfil Invisalign e a ficha da equipe identificam a mesma profissional.
provider=markup(iv).split('id="dra-amanda"',1)[1].split('</section>',1)[0]
assert 'src="/assets/amanda.webp"' in provider and 'alt="Dra. Amanda,' in provider
assert 'Agendar com a Dra. Amanda' in provider and '/#perfil-amanda' in provider
sidebar=markup(iv).split('<aside>',1)[1].split('</aside>',1)[0]
assert 'src="/assets/invisalign/estojo.webp"' in sidebar.split('<div class="asideinfo">',1)[0]
assert 'Fale com a equipe' in sidebar and 'Falar com a recepção' in sidebar
portrait=sha256((d/'assets/amanda.webp').read_bytes()).digest()
assert sorted(usage[portrait])==[('/', 'amanda.webp'),(iv, 'amanda.webp')]
dupes=[v for k,v in usage.items() if len(v)>1 and k!=portrait]
assert not dupes,dupes[:10]
for link in re.findall(r'<a class="guidelink" href="([^"]+)"',suggested):
 same_card(suggested,link,'/assets/'+aligner_pic(link)+'.webp')
for html in (home,markup('/sobre')):
 photos=json.loads(unescape(re.search(r'data-gallery="([^"]+)"',html)[1]))
 assert len(set(p['file'] for p in photos))==len(photos)==12
 for p in photos:assert min(size(p['file']))>=1024,p
 assert all(int(k)<len(photos) for k in re.findall(r'data-tour="(\d+)"',html))
brand=(d/'assets/logo-jp.svg').read_text().lower()
assert '#095902' in brand and '#56a805' in brand
print(len(usage),'arquivos únicos de conteúdo, incluindo cartazes e versões para celular.',len(social),'prévias sociais exclusivas.')
