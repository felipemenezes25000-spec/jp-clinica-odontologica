"""Gera os documentos HTML estáticos da JP com base no conteúdo editorial local."""
from pathlib import Path
from html import escape as e,unescape
from urllib.parse import quote
import json,re,subprocess
from visuals import procedure, alt, topicpic, guide_alt, catalog_pic, illustration, aligner_pic, HOME_ART, SUPPORT
from editorial import dimensions, PATHS, CATEGORIES, OTHER, size, DESCRICOES_TRATAMENTOS, DESCRICOES_GUIAS
D=Path('dist')
TITULOS=json.loads(Path('titulos.json').read_text())
C=json.loads(Path('clinic.json').read_text())
A=json.loads(Path('articles.json').read_text())
byurl={r['path']:r for r in A}
# O índice, a primeira publicação e os links editoriais vêm do próprio repositório.
# A revisão de um guia, por si só, não indica quando ele foi publicado.
catalog=json.loads(subprocess.check_output(['node','--experimental-strip-types','--input-type=module','-e','''
import {APROVACOES} from '../src/lib/conteudo/aprovacoes.ts';
import {DESTINOS_PUBLICADOS} from '../src/lib/conteudo/destinos-publicados.ts';
import {INDICE_DE_ARTIGOS} from '../src/lib/conteudo/indice.ts';
import {linksContextuais} from '../src/lib/conteudo/links-contextuais.ts';
import {PUBLICAR_DEPOIMENTOS, MENSAGEM_WHATSAPP, AVALIACOES_CINCO_ESTRELAS} from '../src/lib/depoimentos-home.ts';
const artigos = new Set(INDICE_DE_ARTIGOS.map(a => a.slug));
console.log(JSON.stringify({
 voices: PUBLICAR_DEPOIMENTOS ? {message: MENSAGEM_WHATSAPP, reviews: AVALIACOES_CINCO_ESTRELAS} : null,
 published: Object.fromEntries(APROVACOES.filter(a => artigos.has(a.slug)).map(a => ['/conteudo/'+a.slug, a.publicadoEm])),
 reviewed: Object.fromEntries(DESTINOS_PUBLICADOS.map(d => [d.caminho, d.revisadoEm])),
 links: linksContextuais
}));
''']))
DOMAIN='https://www.jpclinicaodontologica.com.br'
MAP='https://maps.google.com/?cid=6648580948861687252'
ROUTE='https://www.google.com/maps/dir/?api=1&amp;destination=Rua+Rio+Verde+1029+Vila+Bruna+Sao+Paulo+SP+02934-201'
INST='https://www.instagram.com/jpclinicaodontologica/'
TEL='tel:+5511976165117'
EXT='target="_blank" rel="noopener noreferrer"'
def join(it):return ''.join(it)
def js(o):return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
def svg(x,n=22):return f'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" width="{n}" height="{n}">{x}</svg>'
paths={
'pin':'<path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.9"/>',
'wa':'<path d="M3.5 17a9.7 9.7 0 1 1 3.7 3.6L2 22l1.5-5Z"/><path stroke="none" fill="currentColor" d="M8.4 6.7c-.7 0-1.8 1.3-1.8 2.8 0 1.4 1 3.2 2.8 5 2.2 2.2 4.6 3 5.9 2.8 1-.1 2.4-1 2.5-2.3.1-.7.1-.7-.4-1l-2.2-1c-.5-.2-.7-.1-1 .3l-.8.9c-.2.3-.5.3-.9 0a8.9 8.9 0 0 1-3.1-2.9c-.2-.4-.1-.6.2-.9l.7-.9c.2-.3.1-.6 0-.9L9.4 7c-.2-.3-.6-.3-1-.3Z"/>',
'phone':'<path d="M5.5 2.8h3l2 5.4-2.8 2c1.4 3.2 3.2 5 6.2 6.2l2-2.8 5.3 2v3.1c0 1.6-1.4 2.8-3 2.5A19 19 0 0 1 2.8 5.7 2.6 2.6 0 0 1 5.5 2.8Z"/>',
'clock':'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
'cal':'<rect x="3.3" y="5" width="17.4" height="16" rx="3"/><path d="M7.8 3v4M16.2 3v4M3.5 10h17M8.5 15.2l2.3 2.1 4.5-4.4"/>',
'down':'<path d="m6 9 6 6 6-6"/>','left':'<path d="m15 6-6 6 6 6"/>','right':'<path d="m9 6 6 6-6 6"/>','close':'<path d="m6 6 12 12M6 18 18 6"/>','menu':'<path d="M2 8h20M2 16h20"/>',
'play':'<path d="M7 4.9a1 1 0 0 1 1.5-.8l11.1 7a1 1 0 0 1 0 1.8l-11.1 7A1 1 0 0 1 7 19Z" stroke="none" fill="currentColor"/>',
'pause':'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
'plus':'<path d="M5 12h14M12 5v14"/>','search':'<circle cx="10.3" cy="10.3" r="7.4"/><path d="m16 16 5 5"/>',
'book':'<path d="M12 6c-2-2-6-2-10-1v14c4-1 8-1 10 1 2-2 6-2 10-1V5C18 4 14 4 12 6v14"/>',
'ig':'<rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r=".6" fill="currentColor"/>',
'copy':'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
'checked':'<path d="M9 12l2 2 5-5M12 2l9 4v5c0 5-4 9-9 11-5-2-9-6-9-11V6Z"/>',
'grid':'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
}
def ic(key,n=22):return svg(paths[key],n)
def label(t):return f'<div class="kicker">{t}</div>'
def photo(name,alt='',cl='',loading='lazy'):return f'<img loading="{loading}" decoding="async" class="{cl}" src="/assets/{name}.webp" alt="{e(alt)}">'
def logo():
 return ('<a href="/" class="brand" aria-label="JP Clínica Integrada Odontológica, página inicial">'
         '<img src="/assets/logo-jp.svg" alt="JP Clínica Odontológica" width="215" height="74"></a>')
def whatsapp(msg):return 'https://wa.me/5511976165117?text='+quote('Olá! Vim pelo site da JP. '+msg)
def wa(name='Agendar pelo WhatsApp',cl='solid',msg='Gostaria de agendar uma avaliação. Quais são os horários disponíveis?'):
 return f'<a href="{whatsapp(msg)}" {EXT} class="btn {cl}">{ic("wa",23)}{name}</a>'
def link(url,t,cl='line',icon=''):
 return f'<a href="{url}" class="btn {cl}" {EXT if url.startswith("http") else ""}>{ic(icon,21) if icon else ""}{t}</a>'
def ctrl(key,desc,att=''):return f'<button type="button" class="round" aria-label="{desc}" {att}>{ic(key,24)}</button>'
def controls(name=''):return f'<div class="controls">{ctrl("left","Anterior "+name,"data-prev")}{ctrl("right","Próximo "+name,"data-next")}</div>'
# Mesmo registro datado das páginas de campanha. Cada estrela mostra sua fração da nota.
avaliacoes=json.loads(Path('../src/lib/avaliacoes-google.json').read_text(encoding='utf-8'))
nota=f"{avaliacoes['nota']:.1f}".replace('.',',')
total=avaliacoes['total']
consulta='/'.join(reversed(avaliacoes['conferidoEm'].split('-')))
def stars():
 star=svg('<path fill="currentColor" stroke="none" d="m12 1 3.15 7.15L23 9l-5.9 5.35L18.7 22 12 18l-6.7 4 1.6-7.65L1 9l7.85-.85Z"/>',18)
 def estrela(i):
  parte=round(100*max(0,min(1,avaliacoes['nota']-i)))
  return star if parte==100 else star.replace('<svg ',f'<svg style="clip-path:inset(0 {100-parte}% 0 0)" ')
 return '<span class="stars" aria-hidden="true">'+join(estrela(i) for i in range(5))+'</span>'
G='<svg viewBox="0 0 24 24" aria-hidden="true" width="26" height="26"><path fill="#4285F4" d="M22.6 12.2c0-.8-.06-1.5-.2-2.2H12v4.2h5.94a5 5 0 0 1-2.2 3.3v2.7h3.58c2.08-1.9 3.28-4.68 3.28-8Z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.32-2.8l-3.58-2.7c-1 .65-2.2 1-3.74 1a6.59 6.59 0 0 1-6.2-4.55H2.1v2.8A11.04 11.04 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.8 13.95a6.7 6.7 0 0 1 0-4V7.2H2.1a11.1 11.1 0 0 0 0 9.55Z"/><path fill="#EA4335" d="M12 5.5a6 6 0 0 1 4.2 1.65l3.16-3.08A10.82 10.82 0 0 0 12 1a11 11 0 0 0-9.9 6.2l3.7 2.75A6.6 6.6 0 0 1 12 5.5Z"/></svg>'
treats={
'implantes-dentarios':('Implantes dentários','Repor dentes perdidos','Reposição de um ou mais dentes com suporte de implantes.'),
'alinhadores-transparentes':('Invisalign® e alinhadores','Alinhar os dentes','Placas removíveis e planejamento ortodôntico com Invisalign®.'),
'clareamento-dental':('Clareamento dental','Cuidar da estética','Cor, sensibilidade e opções de clareamento para o seu sorriso.'),
'proteses-dentarias':('Próteses dentárias','Repor dentes perdidos','Alternativas fixas e removíveis para mastigar e sorrir.'),
'ortodontia':('Aparelhos e ortodontia','Alinhar os dentes','Avaliação da posição dos dentes e do encaixe da mordida.'),
'limpeza-profilaxia':('Limpeza e profilaxia','Prevenção','Remoção de placa e tártaro e orientação de higiene.'),
'odontopediatria':('Odontopediatria','Para a família','Primeira visita, prevenção e acompanhamento das crianças.'),
'restauracoes':('Restaurações','Tratar um dente','Recuperação de dentes com fratura, desgaste ou cárie.'),
'clinica-geral':('Clínica geral','Prevenção','Avaliação inicial e planejamento dos cuidados com sua boca.'),
'periodontia':('Periodontia','Prevenção','Cuidado com a gengiva e os tecidos que sustentam os dentes.'),
'endodontia':('Tratamento de canal','Tratar um dente','Avaliação e tratamento da parte interna do dente.'),
'facetas':('Facetas dentárias','Cuidar da estética','Avaliação de forma, cor e proporção dos dentes.'),
'harmonizacao-orofacial':('Harmonização orofacial','Cuidar da estética','Procedimentos faciais conforme indicação individual.'),
'dtm':('Mandíbula e DTM','Para a família','Investigação de dor, estalos e limitações na mandíbula.'),
'atendimento-a-idosos':('Atendimento a idosos','Para a família','Acompanhamento da mastigação, higiene e uso de próteses.')}
people=[
('juliana-pelisser','Dra. Juliana Pelisser Barbosa','Fundadora e responsável técnica','CROSP 75.159'),
('ana-beatriz','Dra. Ana Beatriz','Coordenadora e cirurgiã-dentista','CROSP 177.801'),
('hugo-leonardo','Dr. Hugo Leonardo','Cirurgião-dentista · Ortodontia','CROSP 75.157'),
('daniela-morello-braga','Daniela Morello Braga','Cirurgia e implantes','CROSP 97.740'),
('amanda','Dra. Amanda','Ortodontia e clínica geral','CROSP 169.185'),
('leonardo-aversa','Dr. Leonardo Aversa','Cirurgião-dentista','CROSP 168.921'),
('natalia-lopes','Dra. Natália Lopes','Fisioterapeuta · ATM e osteopatia','CREFITO-3 259428-F')]
spaces=[('consultorio-1','Consultório principal'),('recepcao','Recepção'),('consultorio-implantes-2','Sala de atendimento'),('esterilizacao','Sala de esterilização'),('equipamento','Equipamentos'),('escritorio','Escritório'),('cantinho-cafe','Cantinho do café'),('consultorio-janela','Consultório com luz natural'),('consultorio-bancada','Bancada de trabalho'),('consultorio-cadeira-lilas','Consultório com cadeira lilás'),('entrada-clinica','Entrada da JP'),('fachada-2026','Fachada da clínica')]
ins=[('SulAmérica','sulamerica.webp','https://portal.sulamericaseguros.com.br/odonto/'),('Porto Seguro','porto-seguro.svg','https://wwws.portoseguro.com.br/rederef/redereferenciada.aspx?CONSULTA=ODONTO'),('Bradesco','bradesco.svg','https://portal.bradescodental.com.br/rede-credenciada'),('OdontoPrev','odontoprev.svg','https://beneficiario.odontoprev.com.br/rede-credenciada'),('Dental Par','dental-par.webp','https://dentalpar.com.br/portal-do-beneficiario/'),('Rede Brazil Dental','rede-brazil-dental.svg','https://www.brazildental.com.br/bd-connect'),('Sempre Odonto','sempre-odonto.webp','https://www.sempreodonto.com.br/rede.asp'),('Odonto Empresas','odonto-empresas.svg','https://www.odontoempresas.com.br/wp-content/uploads/2024/11/157-Guia-beneficiario-padrao.pdf')]
def nav():
 return f'''<a class="skip" href="#principal">Pular para o conteúdo</a>
 <header id="top"><div class="wrap navinner">{logo()}
 <nav aria-label="Principal" id="nav">
 <div class="group"><button class="navbtn" aria-expanded="false" aria-controls="clinic-menu">A clínica {ic('down',16)}</button><div class="fly" id="clinic-menu"><a href="/#sua-visita">Sua visita à JP</a><a href="/sobre">Nossa história</a><a href="/#estrutura">Conheça o espaço</a><a href="/#depoimentos">Avaliações</a><a href="/primeira-consulta">Primeira consulta</a><a href="/atendimento-acessivel">Acessibilidade</a><a href="/carreiras">Carreiras</a></div></div>
 <div class="group"><button class="navbtn" aria-expanded="false" aria-controls="treat-menu">Tratamentos {ic('down',16)}</button><div class="fly" id="treat-menu">{join(f'<a href="/tratamentos/{k}">{v[0]}</a>' for k,v in list(treats.items())[:7])}<a href="/#implante-3d">Implante em 3D</a><a href="/tratamentos">Todos os tratamentos</a></div></div>
 <a href="/tratamentos/alinhadores-transparentes" class="aligner-link">Invisalign®</a><a href="/#equipe">Equipe</a><a href="/convenios">Convênios</a><a href="/conteudo">Guias</a><a href="/#contato">Contato</a>
 <a class="smallmenu" href="/urgencia-odontologica">Urgência odontológica</a><a class="smallmenu" href="/duvidas">Perguntas frequentes</a>
 <a class="smallmenu navaddress" href="/como-chegar">{ic('pin',26)}<span>Rua Rio Verde, 1029<small>Segunda a sexta, das 8h às 18h</small></span></a>
 </nav>
 <div class="navend">{link(whatsapp('Gostaria de agendar uma consulta. Quais horários vocês têm disponíveis?'),'Agendar<span class="cta-extra"> avaliação</span>','navcta','cal')}
 <button id="toggle" class="round" aria-controls="nav" aria-label="Abrir menu" aria-expanded="false">{ic("menu")}{ic('close')}</button></div></div><div class="progress"></div></header>'''
def foot():
 return f'''<footer><div class="wrap"><div class="footgrid">
 <div>{logo()}<p>Rua Rio Verde, 1029 · Vila Bruna<br>Freguesia do Ó · São Paulo, SP<br>CEP 02934-201</p><div class="actions"><a href="{INST}" {EXT} aria-label="Instagram">{ic('ig')}</a><a href="https://www.facebook.com/jpclinicaodontologica/" {EXT} aria-label="Facebook">{svg('<path fill="currentColor" stroke="none" d="M14 22v-9h3l.5-3.5H14V7c0-1.1.4-1.7 1.8-1.7h2V2.2a18 18 0 0 0-3-.2c-3 0-5 1.8-5 5v2.5h-3V13h3v9Z"/>')}</a></div></div>
 <div><b>A clínica</b><a href="/sobre">Nossa história</a><a href="/#equipe">Equipe</a><a href="/#estrutura">Estrutura</a><a href="/#depoimentos">Avaliações</a><a href="/carreiras">Trabalhe conosco</a></div>
 <div><b>Para você</b><a href="/tratamentos">Tratamentos</a><a href="/primeira-consulta">Primeira consulta</a><a href="/convenios">Convênios</a><a href="/atendimento-acessivel">Acessibilidade</a><a href="/conteudo">Guias de saúde bucal</a><a href="/duvidas">Dúvidas frequentes</a></div>
 <div><b>Fale com a JP</b><a href="{TEL}">(11) 97616-5117</a><a href="tel:+551139759902">(11) 3975-9902</a><a href="/#contato">Contato</a><a href="/como-chegar">Como chegar</a><a href="/urgencia-odontologica">Urgência odontológica</a></div></div>
 <div class="legal"><div>J P Clínica Integrada Odontológica LTDA · CRO-SP 4491 · CNPJ 42.401.404/0001-37<br>Responsável técnica · Dra. Juliana Pelisser Barbosa · Cirurgiã-dentista · CROSP 75.159<br>As imagens dos procedimentos e guias são ilustrativas e incluem cenas geradas por IA. As fotos dos ambientes da JP receberam tratamento digital com IA.</div><a href="/politica-de-privacidade">Política de privacidade</a></div></div></footer>
 <div class="quick">{wa('<span>Agendar consulta</span>','lime')}{link(TEL,'Ligar','glass','phone')}</div>'''
base=C['home']['schema']
base['image']=[DOMAIN+'/assets/'+n+'.webp' for n in ('fachada-2026','consultorio-1','recepcao')]
base.pop('@context',None)
base['@type']=list(dict.fromkeys(base['@type']+['LocalBusiness','Organization']))
base['logo']=DOMAIN+'/assets/logo-jp.svg'
base['employee']=[{'@type':'Person','name':t,'jobTitle':s,'identifier':z,'image':DOMAIN+'/assets/'+f+'.webp'} for f,t,s,z in people]
# Os dois fundadores, como no site anterior. Jeferson é gestor, não dentista: vai sem identifier de conselho.
_jeferson={'@type':'Person','name':'Jeferson Barbosa','jobTitle':'Gestor e fundador','image':DOMAIN+'/assets/jeferson-barbosa.webp'}
base['employee'].insert(1,_jeferson)
base['founder']=[base['employee'][0],_jeferson]
base['availableService']=[{'@type':'MedicalProcedure','name':v[0],'url':DOMAIN+'/tratamentos/'+k} for k,v in treats.items()]
urls=[]

def social_alt(path,img):
 if path in byurl:return guide_alt(byurl[path])
 if path.startswith('/tratamentos/'):return alt(path.split('/')[-1])
 return {
  **dict(spaces),
  'luz':'Mulher sorrindo ao sol',
  'revista/g248':SUPPORT['g248'],
  'revista/c248':'Telefone ao lado de uma cruz vermelha',
  'editorial-0':'Mulher sorrindo com a mão junto ao rosto',
  'editorial-3':'Escova de dentes e fio dental ao lado da pia',
  'visita-3':'Criança escovando os dentes com a ajuda de uma adulta',
 }.get(img,base['name'])

def trail(current,parent=None):
 separator='<span aria-hidden="true">/</span>'
 links='<li><a href="/">Início</a></li>'
 if parent:links+=f'<li>{separator}<a href="{parent[0]}">{e(parent[1])}</a></li>'
 links+=f'<li>{separator}<span aria-current="page">{e(current)}</span></li>'
 return f'<nav class="crumb" aria-label="Trilha"><ol>{links}</ol></nav>'

def contextual_link(path,body):
 link=catalog['links'].get(path)
 if not link:return body
 target=link['destino']
 text=e(link['ancora'])
 anchor=f'<a href="{target}">{text}</a>'
 # Alguns textos da exportação já trazem a âncora, com ou sem a marcação.
 if anchor.casefold() in body.casefold():return body
 if text in body:return body.replace(text,anchor,1)
 # Os dois títulos abaixo mudaram na edição atual.
 heading={'/conteudo/dor-de-dente-a-noite':'Quando procurar avaliação',
          '/urgencia-odontologica':'Sinais de alarme'}.get(path,link['trecho'])
 section=f'<h2>{e(heading)}</h2>'
 if section not in body:raise ValueError(f'Seção do link editorial ausente em {path}')
 end=body.index('</p>',body.index(section))+4
 return body[:end]+f'<p>{anchor}</p>'+body[end:]

# Guias fora do índice do Google: a página continua no ar, com os links seguidos. A lista é a mesma
# do sitemap (src/lib/conteudo/indexaveis.json).
INDEXAVEIS=set(json.loads((Path(__file__).resolve().parent.parent/'src/lib/conteudo/indexaveis.json').read_text(encoding='utf-8')))
if not INDEXAVEIS <= byurl.keys():raise ValueError('Guia do índice sem conteúdo')
PUBLICOS=[r for r in A if r['path'] in INDEXAVEIS]

# Leituras por assunto, sem encadear artigos pela ordem de publicação.
TEMAS_DE_LEITURA=[
 ('implante-dentario-como-funciona-e-dor','quanto-custa-implante-dentario','cuidados-depois-do-implante-dentario','dentadura-ou-protocolo'),
 ('gengiva-sangrando','retracao-gengival-tem-tratamento','mau-halito-gengiva','boca-seca-carie'),
 ('dor-de-dente-a-noite','tratamento-de-canal','siso-precisa-extrair','dente-sensivel-ao-gelado'),
 ('clareamento-caseiro-ou-no-consultorio','dente-amarelado-e-clareamento','dente-sensivel-ao-gelado'),
 ('dor-na-mandibula-dtm','ranger-os-dentes-bruxismo','como-saber-se-um-dentista-e-bom'),
 ('gestante-no-dentista','carie-no-dente-de-leite','gengiva-sangrando'),
 ('comparar-alinhadores-e-aparelhos','como-saber-se-um-dentista-e-bom','gengiva-sangrando')
]
def leituras(d):
 slug=d['path'].split('/')[-1]
 return ['/conteudo/'+outro for grupo in TEMAS_DE_LEITURA if slug in grupo for outro in grupo if outro!=slug] or d['related']

# Os resumos de serviços e biografias da exportação não são perguntas.
for info in C.values():
 if 'faq' in info:info['faq']=[(q,a) for q,a in info['faq'] if q.endswith('?')]

def page(path,title,desc,body,faq=None,extra=None,img='parque',typ='',collection=None):
 home=path=='/'
 url=DOMAIN+path
 title=TITULOS.get(path,title)
 if len(title)>60:title=title.removesuffix(' | JP Clínica')
 body=contextual_link(path,body)
 image_alt=social_alt(path,img)
 item={'@type':'MedicalWebPage' if path.startswith(('/tratamentos/','/conteudo/')) else 'WebPage','url':url,'name':title,'inLanguage':'pt-BR','description':desc,'about':{'@id':base['@id']},'isPartOf':{'@id':DOMAIN+'/#site'}}
 if path=='/sobre':item['@type']='AboutPage'
 if collection:
  entries=[{'@type':'ListItem','position':i,'name':name,'url':DOMAIN+dest} for i,(dest,name) in enumerate(collection,1)]
  item.update({'@type':'CollectionPage','mainEntity':{'@type':'ItemList','numberOfItems':len(entries),'itemListElement':entries}})
 tree=[item,base if home else {k:base[k] for k in ['@id','@type','name','url','telephone','address','openingHoursSpecification','geo','image']},{'@type':'WebSite','@id':DOMAIN+'/#site','name':base['name'],'url':DOMAIN+'/','inLanguage':'pt-BR'}]
 if not home:
  current=re.search(r'<span aria-current="page">([^<]+)</span>',body)
  label_current=unescape(current[1]) if current else title.split(' | ')[0]
  crumbs=[('/','Início')]+([('/conteudo','Guias')] if path.startswith('/conteudo/') else [('/tratamentos','Tratamentos')] if path.startswith('/tratamentos/') else [])+[(path,label_current)]
  tree.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':nam,'item':DOMAIN+p} for i,(p,nam) in enumerate(crumbs)]})
 item.update({'@id':url+'#pagina','primaryImageOfPage':{'@type':'ImageObject','url':DOMAIN+'/assets/'+img+'.webp'}})
 if extra:
  extra.update({'@id':url+'#principal','url':url,'mainEntityOfPage':{'@id':item['@id']}})
  tree.append(extra)
  item['mainEntity']={'@id':extra['@id']}
 if path.startswith('/conteudo/') and extra:
  item.update({'dateModified':extra['dateModified'],'author':extra['author']})
  if path in catalog['published']:
   item['datePublished']=extra['datePublished']=catalog['published'][path]
 if path in catalog['reviewed'] or path in byurl:
  reviewed=byurl[path]['updated'] if path in byurl else catalog['reviewed'][path]
  sources=re.findall(r'<a [^>]*href="(https?://[^"]+)"',body.split('<article class="prose">',1)[1].split('</article>',1)[0])
  item.update({'reviewedBy':{'@type':'Person','name':people[0][1],'identifier':people[0][3]},
               'lastReviewed':reviewed,'citation':list(dict.fromkeys(map(unescape,sources)))})
 if faq:faq=[(q,a) for q,a in faq if q.endswith('?')]
 if faq:
  questions={'@type':'FAQPage','mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in faq if q and a]}
  if path in catalog['reviewed']:item['hasPart']=questions
  elif path.startswith('/tratamentos/'):
   item['about']={'@type':'MedicalProcedure','name':extra['serviceType']}
   item['mainEntity']=questions
  else:tree.append(questions)
 early='<link rel="preload" href="/assets/luz.webp" media="(min-width:761px), (min-width:540px) and (max-height:535px)" as="image" fetchpriority="high"><link rel="preload" href="/assets/luz-vertical.webp" media="(max-width:539px), (max-width:760px) and (min-height:536px)" as="image" fetchpriority="high">' if home else ''
 full=f'''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>{e(title)}</title>
 <meta name="description" content="{e(desc)}"><meta name="theme-color" content="#10392c"><link rel="canonical" href="{url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preload" as="image" href="/assets/logo-jp.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
 <meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="JP Clínica Integrada Odontológica"><meta property="og:type" content="{'article' if path.startswith('/conteudo/') else 'website'}"><meta property="og:url" content="{url}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{DOMAIN}/assets/{img}.webp"><meta name="twitter:card" content="summary_large_image">
 {early}<link rel="preload" href="/assets/dm.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/ital.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/studio.css"><link rel="stylesheet" href="/olympus.css"><script defer src="/signals.js"></script><script defer src="/site.js"></script><script defer src="/retorno.js"></script><script defer src="/studio.js"></script>
 <script type="application/ld+json">{js({"@context":"https://schema.org","@graph":tree})}</script></head>
 <body class="{'home' if home else 'inner'} {typ}">{nav()}<main id="principal">{body}</main>{foot()}{bookmodal()}</body></html>'''
 if home or path==IV:
  full=full.replace('</head>','<link rel="stylesheet" href="/invisalign.css"><script defer src="/invisalign.js"></script></head>')
 if path==IV:
  full=full.replace('</head>','<link rel="preload" as="image" href="/assets/invisalign/flower.webp"></head>')
 if home:
  full=full.replace('</head>','<link rel="stylesheet" href="/retorno.css"><link rel="stylesheet" href="/destaques.css"></head>')
 full=dimensions(full)
 w,h=size('/assets/'+img+'.webp')
 full=full.replace('<meta name="twitter:card"',f'<meta property="og:image:width" content="{w}"><meta property="og:image:height" content="{h}"><meta property="og:image:alt" content="{e(image_alt)}"><meta name="twitter:title" content="{e(title)}"><meta name="twitter:description" content="{e(desc)}"><meta name="twitter:image" content="{DOMAIN}/assets/{img}.webp"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="twitter:card"')
 if path=='/trabalhe-conosco' or (path.startswith('/conteudo/') and path not in INDEXAVEIS):
  full=full.replace('<head>','<head><meta name="robots" content="noindex, follow">')
 target=D/path.strip('/')
 if path=='/404':(D/'404.html').write_text(full.replace('<head>','<head><meta name="robots" content="noindex">'));return
 target.mkdir(parents=True,exist_ok=True)
 (target/'index.html').write_text(full)
 urls.append(path)
def hero():
 scenes=[
  ('luz','Seu sorriso,','por inteiro.','Fundada em 2002, a JP recebe hoje na Freguesia do Ó famílias de toda São Paulo.','Conheça a clínica'),
  ('abraco','A primeira','lembrança.','Na primeira visita, a criança conhece a cadeira e a equipe no seu próprio tempo.','Odontopediatria'),
  ('instante','O prazer de','saborear.','Conheça as opções de próteses e implantes para voltar a mastigar com conforto.','Implantes e próteses')]
 pictures=words=descriptions=''
 for i,(f,t,l,p,alt) in enumerate(scenes):
  cls=' current' if not i else ''
  source='srcset' if not i else 'data-srcset'
  src='src' if not i else 'data-src'
  priority='high' if not i else 'low'
  pictures+=f'''<picture class="moment {f}{cls}" aria-hidden="true"><source media="(max-width:539px), (max-width:760px) and (min-height:536px)" {source}="/assets/{f}-vertical.webp"><img fetchpriority="{priority}" {src}="/assets/{f}.webp" alt="" width="1836" height="857"></picture>'''
  def split(s):
   return ' '.join(f'<b style="--delay:{i*55}ms">{w}</b>' for i,w in enumerate(s.split(' ')))
  words+=f'<span class="verse{cls}" aria-hidden="{str(i!=0).lower()}"><span>{split(t)}</span> <em>{split(l)}</em></span>'
  descriptions+=f'<span class="excerpt{cls}" aria-hidden="{str(i!=0).lower()}">{p}</span>'
 return f'''<section class="cover" id="inicio" aria-label="Destaques da clínica" aria-roledescription="Carrossel" data-scene="0">
 <div class="panorama">{pictures}</div><div class="veil"></div>
 <div class="wrap coverframe">
 <div class="covercopy"><a href="/como-chegar" class="pintext">{ic("pin",17)} Freguesia do Ó <i></i> São Paulo</a>
 <h1>{words}</h1><p class="captions">{descriptions}</p>
 <div class="actions">{wa('Agendar pelo WhatsApp',cl="lime")}<button class="watch" aria-label="Tour pela clínica" data-tour="0"><span class="watchface">{ic('play',21)}</span>Tour pela clínica</button></div>
 </div>
 <div class="coverbase">
 <a class="rating" href="#depoimentos" aria-label="Nota {nota}, {total} avaliações no Google (escala de 0 a 5, consulta em {consulta})"><span class="googlebadge">{G}</span> <span class="grade"><strong>{nota}</strong>{stars()}</span> <span class="ratecount">{total} avaliações no Google</span></a>
 <a class="explore" href="#tratamentos" aria-label="Explorar tratamentos"><span></span>{ic("down",18)}</a>
 <div class="reel" role="group" aria-label="Navegação das fotos">
 <div class="scenecount" aria-hidden="true"><b>01</b><div class="timeline"><div></div></div><span>03</span></div>
 {ctrl('left','Destaque anterior','data-prior')}
 <button class="clockface round" data-auto aria-label="Pausar destaques">{ic('pause',15)}{ic('play',18)}</button>
 {ctrl('right','Próximo destaque','data-after')}
 </div></div>
 </div></section>'''
def prioridades():
 # Acesso direto, sem depender do gesto lateral ou do JavaScript do carrossel.
 links=[
  ('alinhadores-transparentes','Invisalign®','Alinhadores transparentes','<path d="M3 5c-1 4-1 10 2 13 4 4 10 4 14 0 3-3 3-9 2-13-1-2-4-2-4 0v6c0 7-10 7-10 0V5C7 3 4 3 3 5Z"/><path d="M2.5 10h4.4M17 10h4.5M3.5 15l4-1.5m9 0 4 1.5M7 19l2.3-3.3M12 21v-4.5m5 2.5-2.3-3.3"/>'),
  ('clareamento-dental','Clareamento','Opções e sensibilidade','<path d="M11 4C6 1 1 4 3 10l2.4 9.6C6 22 8 22 8.7 20l1.5-4.8c.4-1.3 2.2-1.3 2.6 0l1.5 4.8c.7 2 2.7 2 3.3-.4l1.7-6.6"/><path d="M17.5 1.5C17 5.4 16 6.4 12.5 7c3.5.6 4.5 1.6 5 5.5C18 8.6 19 7.6 22.5 7 19 6.4 18 5.4 17.5 1.5Z"/>'),
  ('implantes-dentarios','Implantes','Da avaliação à prótese','<path d="M12 3C7 1 3 3 5 8l1 2h12l1-2c2-5-2-7-7-5Zm-3.5 7L10 20l2 2 2-2 1.5-10M7.5 14l9-2m-8.5 5 8-2m-7 5 6-1.5"/>')]
 items=join(f'<a href="/tratamentos/{slug}">{svg(icon,32)}<span>{name}<small>{sub}</small></span>{ic("right",18)}</a>' for slug,name,sub,icon in links)
 return f'<nav class="prioridades" aria-label="Acesso direto aos tratamentos"><div class="wrap">{items}</div></nav>'

def clareamento():
 return f'''<section class="whitening" id="clareamento" aria-labelledby="titulo-clareamento">
 {photo("sorriso")}
 <div class="wrap"><div class="whitening-copy">{label("Clareamento dental")}
 <h2 id="titulo-clareamento">Qual tom combina <em>com seu sorriso?</em></h2>
 <p>Na JP, a conversa começa pela cor que você espera alcançar. A equipe avalia seus dentes e restaurações e pergunta sobre sensibilidade antes de indicar uma técnica.</p>
 <div class="actions">{link("/tratamentos/clareamento-dental","Conhecer o clareamento","lime")}
 <a class="uline" href="/conteudo/clareamento-caseiro-ou-no-consultorio">Em casa ou no consultório? {ic("right",17)}</a></div>
 </div></div></section>'''

def featured():
 cards=''
 items=list(treats.items())
 for i in [0,1,2,6,3,4,5,*range(7,len(items))]:
  k,(name,cat,desc)=items[i]
  cards+=f'''<a href="/tratamentos/{k}" class="service" data-svc="{i}"><div class="art">{photo(HOME_ART[k])}<span>{ic('plus')}</span></div><h3>{name}</h3><p>{desc}</p></a>'''
 return f'''<section class="section studio" id="tratamentos"><div class="wrap">
 <div class="splithead"><div>{label("Tratamentos")}<h2>Do que seu sorriso <em>precisa?</em></h2></div><div class="actions">{link("/tratamentos","Ver todos","line","grid")}{controls('tratamento')}</div></div>
 <div class="collection" role="region" aria-label="Tratamentos em destaque" tabindex="0">{cards}</div>
 <div class="rangebar"><div></div></div><div class="mobilelink">{link("/tratamentos","Todos os tratamentos","line","grid")}</div></div></section>'''
def implant(home=False):
 parts=[('Coroa','A parte visível. O dentista planeja a forma e a cor considerando os dentes vizinhos e a sua mordida.'),('Pilar','A conexão entre a coroa e o implante. Dá apoio à prótese e ajuda a posicioná-la.'),('Implante','A peça que fica no osso e serve de suporte para a prótese. A indicação depende da avaliação e dos exames.')]
 partshtml=join(f'''<details name="part" class="part" {"open" if i==0 else ""}><summary>{s}{ic("plus",21)}</summary><p>{t}</p></details>''' for i,(s,t) in enumerate(parts))
 cta=link('/tratamentos/implantes-dentarios','Entender o tratamento','solid') if home else wa('Agendar avaliação')
 return f'''<section class="exhibit" id="implante-3d"><div class="wrap exhibitgrid"><div class="exhead">{label("Implantes dentários")}<h2>Um implante <em>por dentro.</em></h2></div>
 <div class="modelstage" data-assembly="open">
 <div class="aura"></div><div class="blueprint"></div>
 <div class="objectframe"><canvas id="implant" tabindex="0" role="img" width="540" height="630" aria-label="Modelo de implante dentário. Arraste ou use as setas para girar."></canvas>
 <button data-piece="0" aria-pressed="true">Coroa</button><button data-piece="1" aria-pressed="false">Pilar</button><button data-piece="2" aria-pressed="false">Implante</button>
 </div>
 <div class="modelcontrols"><button type="button" class="spin" aria-label="Pausar rotação" hidden>{ic("pause",15)}{ic("play",16)}</button><span class="dragcue">{svg('<ellipse cx="12" cy="12" rx="10" ry="4.6"/><path d="M11 2.8V21"/>',22)} Arraste para girar</span><button data-assembly-toggle aria-pressed="false">{ic('grid',17)}<span>Juntar peças</span></button></div>
 </div>
 <div class="explainer">{partshtml}{cta}<small>Modelo ilustrativo. Cada caso exige avaliação individual.</small></div>
 </div></section>'''
def clinic():
 return f'''<section class="rooms" id="clinica"><div class="wrap roomsgrid" id="estrutura"><div class="gallery">
 <button data-tour="0" class="room mainroom" aria-label="Ver o consultório principal">{photo("consultorio-1","Consultório principal da JP")}</button>
 <button data-tour="9" class="room sideroom" aria-label="Conhecer o consultório com cadeira lilás">{photo("consultorio-cadeira-lilas","Segundo consultório da JP")}</button>
 <button data-tour="6" class="room backroom" aria-label="Conhecer o cantinho do café">{photo("cantinho-cafe","Cantinho do café")}</button>
 <button class="seal" data-tour="0" aria-label="Tour pela clínica"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="tourring" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs><text><textPath href="#tourring" textLength="275">TOUR PELA CLÍNICA · TOUR PELA CLÍNICA · </textPath></text></svg>{ic('play',34)}</button></div>
 <div class="roomcopy">{label('A clínica')}<h2>Um lugar para se sentir <em>à vontade.</em></h2><p>Antes de sentar na cadeira, vamos conversar. Na JP, ouvimos o que trouxe você até aqui, explicamos cada possibilidade e combinamos os próximos passos.</p>
 <div class="actions"><button class="btn solid" data-tour="0">{ic("play",18)}Ver os ambientes</button><a class="uline" href="/sobre">Nossa história</a></div>
 </div></div></section>'''
def journey():
 chapters=[
 ('chegada','recepcao','Recepção da JP','Recepção','Antes da <em>cadeira.</em>','Conte o que trouxe você até aqui. Se já tiver exames, traga com você. Se ainda não tiver, a consulta pode começar com a conversa e a avaliação.',link('/primeira-consulta','Preparar a primeira visita','line','cal')),
 ('exame','visita-0','Espelho odontológico na mão de um profissional','Avaliação','Tempo para <em>entender.</em>','O dentista examina sua boca e explica o que está vendo. Você pode perguntar o que merece atenção agora e o que pode esperar.',link('/duvidas','Tirar dúvidas','line')),
 ('escolha','visita-2','Explicação com um modelo de arcada dentária','Planejamento','Uma decisão <em>em conjunto.</em>','Com as opções à vista, converse sobre cuidados, etapas e custos. A recepção ajuda a conferir a cobertura do seu plano antes de marcar o próximo passo.',link('/convenios','Consultar convênios','line'))]
 covers=steps=links=''
 for i,(key,pic,alt,tag,h,desc,cta) in enumerate(chapters):
  covers+=f'<div class="storyimage {"now" if not i else ""}">{photo(pic,alt)}</div>'
  links+=f'<a href="#{key}" aria-label="Ir para {tag.lower()}" aria-current="{str(i==0).lower()}"><span></span></a>'
  steps+=f'<article class="chapter {"now" if not i else ""}" id="{key}"><div>{label(tag)}<h3>{h}</h3><p>{desc}</p>{cta}</div></article>'
 return f'''<section class="journey" id="sua-visita" aria-label="Da recepção ao planejamento">
 <div class="film">{covers}<div class="filmnav"><h2>Sua visita à JP</h2><div class="cuts">{links}</div></div></div>
 <div class="chapters">{steps}</div></section>'''
def voices():
 data=catalog['voices']
 heading=f'''{label("Depoimentos" if data else "Avaliações no Google")}<h2 id="vozes-jp">Quem já <em>veio à JP.</em></h2>'''
 score=f'''<div class="gradeblock"><b>{nota}</b><div>{stars()}<p>{total} avaliações no Google</p></div></div>
 <a class="btn ghost" {EXT} href="{MAP}">{G}Ler avaliações</a><small>Consulta em {consulta}</small>'''
 if not data:
  return f'''<section class="testimonials" id="depoimentos">{photo("mar","Retrato ilustrativo","widesmile")}<div class="wrap"><div class="scoreboard">{heading}{score}</div></div></section>'''
 message=data['message']
 reviews=join(f'''<figure><blockquote>“{e(r['texto'])}”</blockquote><figcaption>{e(r['autor'])}</figcaption></figure>''' for r in data['reviews'])
 return f'''<section class="testimonials voices" id="depoimentos" aria-labelledby="vozes-jp"><div class="wrap">
 <div class="voices-lead"><div class="voices-title">{heading}</div>
 <figure class="patient-note">
 <span aria-hidden="true">“</span>
 <blockquote>{e(message['texto'])}</blockquote>
 <figcaption><strong>{e(message['autor'])}</strong><span>{ic("wa",17)}Mensagem pelo WhatsApp</span>
 <svg class="note-heart" aria-hidden="true" viewBox="0 0 104 52" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
 <path d="M3 43Q27 45 51 30C42 9 58 4 64 23C76 -10 99 4 80 23Q72 31 58 40Q47 35 51 30Q72 41 101 28"/></svg></figcaption>
 </figure>
 <div class="scoreboard">{score}</div></div>
 <div class="voices-google"><h3>Avaliações de 5 estrelas no Google</h3>
 <div class="voices-list">{reviews}</div></div>
 </div></section>'''
def team(roster=False):
 profiles=[
 'Formada em 2001 pela Faculdade de Odontologia de Araçatuba, da UNESP. Fundou a clínica com Jeferson Barbosa em 2002 e é a responsável técnica da JP.',
 'Coordena a equipe da JP e atua como cirurgiã-dentista. A recepção orienta sobre horários e disponibilidade para a primeira visita.',
 'Cirurgião-dentista com atuação em ortodontia. Na avaliação, converse sobre o alinhamento dos dentes e o encaixe da mordida.',
 'Atua em cirurgia e implantes. Uma avaliação permite discutir a necessidade de exames e as etapas do planejamento.',
 'Atua em clínica geral e ortodontia. É credenciada no sistema Invisalign®.',
 'Cirurgião-dentista da equipe da JP na Freguesia do Ó. A recepção pode orientar sobre sua agenda.',
 'Fisioterapeuta com atuação em distúrbios da articulação temporomandibular e osteopatia. O atendimento é de fisioterapia.']
 if roster:
  rows=join(f'<details><summary><strong>{name}</strong><span>{role}</span><small>{code}</small>{ic("plus")}</summary><p>{profiles[i]}</p><a href="/#perfil-{slug}" class="uline">Ver perfil na equipe {ic("right",17)}</a></details>' for i,(slug,name,role,code) in enumerate(people))
  return f'<section id="equipe" class="wrap section directory">{label("Profissionais da JP")}<h2>Conheça a <em>equipe.</em></h2><div>{rows}</div></section>'
 # Jeferson fica em segundo, ao lado da Dra. Juliana (os dois fundadores), a pedido do Felipe em 14/12.
 # É gestor e fundador, não dentista, então não entra em `people`
 # (que alimenta o JSON-LD de profissionais e a ficha de registros da /sobre) e o card traz a
 # formação onde os demais trazem o conselho. O "+" leva à história dele na /sobre em vez de
 # abrir o perfil, que termina num botão de horários de consulta. A foto é um recorte próprio
 # (jeferson-barbosa-equipe) porque o validador não aceita o mesmo arquivo em duas páginas.
 jeferson=f'''<figure id="perfil-jeferson-barbosa"><div>{photo('jeferson-barbosa-equipe','Jeferson Barbosa')}<a class="profile-open" href="/sobre#fundador-jeferson-barbosa" aria-label="Ler a história de Jeferson Barbosa">{ic('plus',20)}</a></div>
 <figcaption><h3>Jeferson Barbosa</h3><p>Gestor e fundador</p><small>Comunicação Social · Relações Públicas</small></figcaption></figure>'''
 cards=''
 for i,(n,t,s,c) in enumerate(people):
  if i==1:cards+=jeferson
  cards+=f'''<figure id="perfil-{n}"><div>{photo(n,t)}<button class="profile-open" aria-label="Ver perfil de {t}" aria-haspopup="dialog" data-bio="{e(profiles[i])}">{ic('plus',20)}</button></div>
 <figcaption><h3>{t}</h3><p>{s}</p><small>{c}</small></figcaption></figure>'''
 return f'''<section class="section wrap team" data-rail id="equipe"><div class="splithead" id="sobre-equipe"><div>{label("Nossa equipe")}<h2>Quem cuida <em>de você.</em></h2></div>{controls('profissional')}</div>
 <div class="rail" tabindex="0" role="region" aria-label="Profissionais da JP">{cards}</div></section>
 <dialog class="profile" aria-labelledby="profile-title">{ctrl("close","Fechar perfil","data-profile-close")}<div class="profile-content">
 <div class="profile-image"></div><div><small></small><h2 id="profile-title"></h2><b></b><p></p>{wa('Consultar horários')}</div></div></dialog>'''
def guidepromo():
 paths=['/conteudo/clareamento-caseiro-ou-no-consultorio','/conteudo/comparar-alinhadores-e-aparelhos','/conteudo/carie-no-dente-de-leite']
 cards=join(f'''<a class="guidelink" href="{p}"><div class="featurepic">{photo(art)}</div><small>{e(byurl[p]['category'])}</small><h3>{e(byurl[p]['title'])}</h3></a>''' for p,art in zip(paths,('visita-1','editorial-1','editorial-2')) if p in INDEXAVEIS)
 return f'''<section class="wrap section guidepromo">{label("Guias da JP")}<div class="splithead"><h2>Saúde bucal, <em>sem mistério.</em></h2>{link('/conteudo','Explorar os guias','line','book')}</div><div class="guidegrid">{cards}</div><div class="mobilelink">{link('/conteudo','Explorar os guias','line','book')}</div></section>'''


def insurance():
 brands=join(f'<a href="/convenios#{file.split(".")[0]}" aria-label="{nm}"><img src="/assets/{file}" alt="{nm}" loading="lazy"></a>' for nm,file,_ in ins)
 return f'''<section class="insband" id="convenios"><div class="wrap"><a class="inslead" href="/convenios">Convênios<br> aceitos</a><div class="logos"><div class="marquee">{brands}</div></div><a class="insall" href="/convenios">Ver todos</a></div></section>'''
def tourmodal():
 gallery=e(js([{'file':'/assets/'+n+'.webp','caption':t} for n,t in spaces]))
 zoom=svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',21)
 normal=svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/>',21)
 return f"""<dialog class="tour" aria-label="Tour pela clínica" data-gallery="{gallery}"><div class="tourbox"><div class="tourstage"></div>
 <div class="tourtop"><span>JP &nbsp; / &nbsp; Tour pela clínica</span><div class="controls"><button class="round" aria-label="Ampliar foto" aria-pressed="false" data-zoom>{zoom}{normal}</button>{ctrl('close','Fechar tour','data-close')}</div></div>
 <div class="tourbottom"><div aria-live="polite"><small id="tournum"></small><h3 id="tourcaption"></h3></div><div class="controls">{ctrl('left','Foto anterior','data-tprev')}<button class="round" data-playing aria-label="Pausar apresentação">{ic('pause')}{ic('play')}</button>{ctrl('right','Próxima foto','data-tnext')}</div></div><div class="tourtime"></div></div></dialog>"""
def qa(pairs):
 return join(f'<details class="qa"><summary>{e(q)}{ic("plus")}</summary><p id="duvida-{i}">{e(ans)}</p></details>' for i,(q,ans) in enumerate(pairs,1))
def faqsection(pairs):
 return f'''<section class="wrap section faq" id="faq"><div>{label("Perguntas frequentes")}<h2>Ficou com <em>dúvidas?</em></h2>{link("/duvidas","Ver todas as dúvidas")}</div><div>{qa(pairs)}</div></section>'''
def appointment(prefix=''):
 callback='<a class="callback uline" href="/#ligacao">Prefiro solicitar uma ligação</a>' if prefix else Path('retorno.html').read_text()
 return f'''<div class="formbox" id="{prefix}fale"><h3 id="{prefix}agenda">Agende sua visita</h3><p>Escolha como prefere ser atendido. A recepção confirma o dia e o horário com você.</p>
 <form id="{prefix}schedule" data-schedule action="https://wa.me/5511976165117" method="get" {EXT}><label for="{prefix}visit">Tipo de consulta</label><span class="select"><select id="{prefix}visit" data-visit><option>Primeira consulta</option><option>Retorno</option><option>Consulta de rotina</option><option>Consulta infantil</option><option>Conversa com a recepção</option></select>{ic('down',18)}</span>
 <label for="{prefix}plan">Modalidade</label><span class="select"><select id="{prefix}plan" data-plan><option>Particular</option>{join(f'<option>{n}</option>' for n,_,_ in ins)}<option>Ainda não sei</option></select>{ic('down',18)}</span>
 <fieldset><legend>Período de preferência</legend>{join(f'<label><input type="radio" name="period" value="{s}" {("checked" if not i else "")}><span>{s}</span></label>' for i,s in enumerate(["Indiferente","Manhã","Tarde"]))}</fieldset>
 <button class="btn solid" type="submit">Revisar mensagem {ic("down",19)}</button><small>Você decide quando enviar pelo WhatsApp.</small></form>
 <div class="prepare" hidden><h4 tabindex="-1">Sua mensagem</h4><p></p><button type="button" class="uline" data-edit>Editar preferências</button><a class="btn solid" href="{whatsapp('Quais são os próximos horários disponíveis?')}" {EXT}>{ic("wa",23)}Abrir WhatsApp</a><small>A mensagem só será enviada quando você confirmar no WhatsApp.</small></div>
 <small class="book-extra">Evite enviar exames no primeiro contato. <a href="/politica-de-privacidade">Privacidade</a></small>{callback}</div>'''
def bookmodal():
 return f'''<dialog class="bookmodal" aria-labelledby="pop-agenda"><button type="button" class="round" data-bookclose aria-label="Fechar agendamento">{ic("close",20)}</button>{appointment('pop-')}</dialog>'''
def contact():
 return f'''<section id="contato" class="contact section"><div class="wrap visitgrid"><div>
 {label("Fale com a JP")}<h2>Vamos marcar <em>sua visita?</em></h2>
 <div class="contactitem">{ic("pin")}<div><h3>Rua Rio Verde, 1029</h3><p>Vila Bruna, Freguesia do Ó · São Paulo, SP<br>Esquina do supermercado Violeta, na travessa da Av. Edgar Facó.</p><a class="uline" href="/como-chegar">Como chegar</a></div></div>
 <div class="contactitem">{ic("clock")}<div><h3>Segunda a sexta, das 8h às 18h</h3><a class="uline" href="/urgencia-odontologica">Urgências odontológicas das 9h às 18h</a></div></div>
 <div class="contactitem">{ic("phone")}<div><a href="{TEL}">(11) 97616-5117</a> &nbsp; · &nbsp; <a href="tel:+551139759902">(11) 3975-9902</a></div></div>
 </div>{appointment()}</div></section>'''
def guideitems(paths):
 return join(f'<a class="guidelink" href="{r["path"]}"><small>{e(r["category"])}</small><h3>{e(r["title"])}</h3></a>' for p in paths if (r:=byurl.get(p)))
def ways():
 return f'''<section class="wrap ways" id="como-funciona">{join(f'<a href="{p}">{ic(k,25)}<div><h3>{title}</h3><p>{s}</p></div></a>' for k,p,title,s in [('cal','/primeira-consulta','Primeira consulta','Como se preparar'),('pin','/atendimento-acessivel','Atendimento acessível','Combine as adaptações'),('clock','/urgencia-odontologica','Precisa de urgência?','Horários e orientações')])}</section>'''
IV='/tratamentos/alinhadores-transparentes'
IV_MEDIA='/assets/invisalign/'
IV_BOOK='Gostaria de agendar uma avaliação com a Dra. Amanda. Quais horários estão disponíveis?'
BITES=[
 ('crowded-teeth','Apinhamento','Quando falta espaço na arcada, alguns dentes ficam girados ou sobrepostos. Observe os dentes da frente no vídeo.'),
 ('gap-teeth','Diastema','É o espaço entre dois dentes. Nesta simulação, o intervalo aparece entre os incisivos superiores.'),
 ('crossbite','Mordida cruzada','Alguns dentes de cima se encaixam por dentro dos inferiores. Veja como o encaixe muda de um lado da arcada.'),
 ('openbite','Mordida aberta','Mesmo com os dentes de trás encostados, fica um espaço entre os dentes da frente.'),
 ('overbite','Sobremordida','Os dentes superiores da frente cobrem parte dos inferiores. Na avaliação, o dentista examina a extensão dessa sobreposição.'),
 ('underbite','Mordida invertida','Os dentes inferiores da frente ficam à frente dos superiores. O exame ajuda a entender se a posição dos ossos também influencia o encaixe.'),
 ('baby-and-permanent-teeth','Dentição mista','Dentes de leite e permanentes dividem espaço durante as trocas. O dentista avalia o crescimento antes de indicar uma intervenção.'),
 ('straighter-teeth','Alinhamento','Pequenas diferenças de posição podem afetar o encaixe. A simulação mostra o movimento de vários dentes em conjunto.')]
def film(name,title,kind):
 poster='mordida' if kind=='iv-model' else name
 source=f'<source media="(max-width:760px)" src="{IV_MEDIA}flower-m.mp4" type="video/mp4">' if name=='flower' else ''
 return f'''<div class="iv-player {kind}" data-film="{name}">
 <video muted playsinline controls preload="none" aria-label="{title}" poster="{IV_MEDIA}{poster}.webp">{source}<source src="{IV_MEDIA}{name}.mp4" type="video/mp4"></video>
 <div class="iv-controls" hidden>
 <button type="button" data-replay aria-label="Reproduzir vídeo">{ic("play",19)}{ic("pause",15)}</button>
 <input type="range" min="0" max="100" step="0.1" value="0" aria-label="Posição no vídeo" data-seek>
 <button type="button" data-screen aria-label="Ver vídeo em tela cheia">{svg('<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/>',20)}</button>
 </div><a class="iv-file" href="{IV_MEDIA}{name}.mp4" hidden>Assistir em outra aba</a></div>'''
def invis_cover(home=False):
 tag='h2' if home else 'h1'
 go=link(IV,'Conhecer o tratamento','iv-book') if home else wa('Agendar avaliação','iv-book')
 title='Seu sorriso <em>em movimento.</em>' if home else 'Alinhadores <em>transparentes.</em>'
 copy='Conheça a Dra. Amanda, credenciada no sistema Invisalign®, e explore oito simulações de como os alinhadores movimentam os dentes.' if home else 'Na JP, a Dra. Amanda avalia sua mordida e explica se os alinhadores removíveis Invisalign® são uma opção para você.'
 media=('<div class="iv-flow iv-product" aria-hidden="true"><i></i><i></i><i></i>'+photo('invisalign/transparencia')+'</div>') if home else film("flower","Alinhador Invisalign® em detalhe, encaixe e estojo","iv-flow")
 return f'''<section class="iv-cover {'iv-promo' if home else 'iv-lead'}" id="invisalign" aria-label="Invisalign na JP">
 {media}
 <div class="iv-wash"></div><div class="wrap iv-stage">
 <div class="iv-copy"><img class="iv-logo" src="/assets/invisalign/marca.svg" alt="Invisalign®" loading="{'lazy' if home else 'eager'}">
 <{tag}>{title}</{tag}><p>{copy}</p>
 <div class="actions">{go}<a class="iv-try" href="{IV if home else ''}#simulacoes"><span>{ic('play',19)}</span>Ver simulações</a></div>
 </div></div></section>'''
def bite_studio():
 options=join(f'''<button type="button" class="iv-pick" data-clip="{name}" data-text="{e(copy)}" aria-pressed="{str(i==0).lower()}" aria-controls="iv-preview">
 {photo('invisalign/'+name)}<span>{title}</span></button>''' for i,(name,title,copy) in enumerate(BITES))
 k,title,description=BITES[0]
 return f'''<section class="iv-bites" id="simulacoes"><div class="wrap">
 <div class="iv-heading"><div>{label("Simulações Invisalign®")}<h2>Como os dentes <em>se movem?</em></h2></div>
 <p>Escolha um exemplo e arraste a barra do vídeo para ver cada movimento.</p></div>
 <div class="iv-lab"><div class="iv-picks" role="group" aria-label="Escolha uma simulação de mordida">{options}</div>
 <div class="iv-preview" id="iv-preview">
 {film(k,'Simulação Invisalign® de '+title,'iv-model')}
 <div class="iv-explain" aria-live="polite" aria-atomic="true"><h3>{title}</h3><p>{description}</p></div></div></div>
 <p class="iv-note">Vídeos ilustrativos da <a href="https://www.invisalign.com.br/tratamentos" {EXT}>Invisalign®</a>. A indicação e os movimentos possíveis dependem da sua avaliação.</p>
 </div></section>'''
def invisible_steps():
 return f'''<section class="iv-steps"><div class="wrap">
 {label('O tratamento')}<h2>Da avaliação <em>à rotina.</em></h2>
 <div class="milestones"><article>
 {film('scanner','Escaneamento digital ilustrativo de uma arcada dentária','iv-scan')}
 <h3>Entender a mordida</h3><p>O exame é o ponto de partida. Quando indicado, o escaneamento registra a posição dos dentes em um modelo digital.</p></article>
 <article>{photo('invisalign/consultorio','Imagem da Invisalign® de uma consulta com planejamento em tela')}<h3>Planejar os movimentos</h3><p>O dentista estuda os registros e apresenta as opções. Com o planejamento digital, você pode visualizar a sequência proposta.</p></article>
 <article>{photo('invisalign/colocacao','Mulher colocando um alinhador transparente')}<h3>Usar e acompanhar</h3><p>A equipe orienta a colocação, a limpeza e as trocas. Nas revisões, acompanha o encaixe das placas e explica quando usar a contenção.</p></article></div>
 <p class="iv-note">Imagens e animação da <a href="https://www.invisalign.com.br/como-funciona" {EXT}>Invisalign®</a> sobre o processo de tratamento.</p>
 </div></section>
 <section class="iv-provider" id="dra-amanda" aria-labelledby="titulo-amanda"><div class="wrap"><div class="iv-person">{photo('amanda','Dra. Amanda, cirurgiã-dentista da JP Clínica Odontológica')}</div>
 <div>{label("Invisalign® na JP")}<h2 id="titulo-amanda">Dra. <em>Amanda</em></h2><b>Cirurgiã-dentista · CROSP 169.185</b>
 <p>Na Freguesia do Ó, a Dra. Amanda atende pacientes de toda São Paulo. Credenciada no sistema Invisalign®, ela explica as diferenças entre alinhadores e aparelho fixo. Leve suas dúvidas sobre as trocas de placas, os retornos e o orçamento.</p>
 {wa("Agendar com a Dra. Amanda","solid",IV_BOOK)}<a href="/#perfil-amanda" class="uline iv-profile">Conhecer a dentista</a></div></div></section>'''
def aligner_guides(links):
 paths=[p for p in links if p in INDEXAVEIS]
 if not paths:return ''
 cards=join(f'<a class="guidelink" href="{p}"><div class="indexpic">{photo(aligner_pic(p))}</div><h3>{e(byurl[p]["title"])}</h3></a>' for p in paths)
 return (f'<section class="wrap related iv-guides">{label("Guias da JP")}<h2>Compare os tipos <em>de aparelho.</em></h2>'
         f'<div class="guidegrid">{cards}</div>{link("/conteudo","Todos os guias","line","book")}</section>')
def aligners_page(d):
 body=invis_cover()+bite_studio()+invisible_steps()
 info=paragraphs(d['blocks'])
 side=photo('invisalign/estojo','Estojo aberto da Invisalign® com alinhadores transparentes')
 body+=reading('Fale com a equipe',info,side,d['faq'],refs(d['refs']))
 body+=aligner_guides(d['links'])+band()
 page(IV,'Invisalign® na Freguesia do Ó | Alinhadores na JP Clínica','Conheça o tratamento com alinhadores transparentes Invisalign® na JP, em São Paulo. Explore oito simulações de mordida e agende sua avaliação com a Dra. Amanda.',body,d['faq'],{'@type':'Service','serviceType':'Ortodontia com alinhadores transparentes','name':'Invisalign® na JP Clínica','brand':{'@type':'Brand','name':'Invisalign'},'areaServed':'São Paulo, SP','provider':{'@id':base['@id']}},'invisalign/alinhador',typ='servicepage iv-page')


FAQ=C['home']['faq']
FAQ[0]=['Como marco uma avaliação na JP Clínica?','Fale com a recepção pelo WhatsApp ou ligue para (11) 97616-5117 ou (11) 3975-9902, de segunda a sexta, das 8h às 18h. Aguarde a confirmação do dia e do horário pela equipe.']
shortfaq=[FAQ[i] for i in (0,9,7,4,10,1)]
page('/','Dentista na Freguesia do Ó, SP | JP Clínica Odontológica','Clínica odontológica na Freguesia do Ó com atendimento a pacientes de toda São Paulo. Conheça a equipe, o Invisalign®, o clareamento dental e os implantes.',hero()+prioridades()+insurance()+featured()+invis_cover(True)+journey()+implant(True)+clareamento()+clinic()+team()+voices()+f'<div id="atendimento">{ways()}</div>'+guidepromo()+faqsection(shortfaq)+contact()+tourmodal(),img='luz')
def intro(tag,h1,text,ctas='',parent=None):
 art={'Tratamentos':'revista/g248','Convênios':'consultorio-bancada','Primeira consulta':'editorial-0','Acessibilidade':'entrada-clinica','Banco de talentos':'escritorio','Perguntas frequentes':'visita-3','Guias':'editorial-3','Urgência':'revista/c248'}.get(tag)
 textblock=f'{trail(tag,parent)}<h1>{h1}</h1><p>{text}</p>{ctas}'
 if art:
  return f'<section class="intro wrap artintro"><div>{textblock}</div><figure>{photo(art,loading="eager")}</figure></section>'
 return f'<section class="intro wrap">{textblock}</section>'
def band():
 return f'<section class="band"><div class="wrap"><h2>Vamos <em>conversar?</em></h2><div class="actions">{wa(cl="lime")}{link("/como-chegar","Como chegar","ghost","pin")}</div></div></section>'
def paragraphs(pairs):
 return join(f'<h2>{e(a)}</h2><p>{e(b)}</p>' for a,b in pairs)
def refs(items):
 if not items:return ''
 return '<details class="sources"><summary>Fontes e referências</summary><ul>'+join(f'<li><a href="{e(u)}" {EXT}>{e(name)}</a></li>' for u,name in items.items())+'</ul></details>'
def reading(title,b,aside='',pairs=None,additional='',expand=False):
 if pairs:
  answers=qa(pairs)
  if expand:answers=answers.replace('<details class="qa">','<details class="qa" open>',1)
  b+='<div id="duvidas"><h2 id="faq">Perguntas frequentes</h2>'+answers+'</div>'
 return f'''<div class="wrap reading"><article class="prose">{b}{additional}</article><aside>{aside}
 <div class="asideinfo">{label(title)}<h3>JP Clínica Integrada Odontológica</h3><p>Rua Rio Verde, 1029<br>Freguesia do Ó, São Paulo<br>Segunda a sexta, das 8h às 18h</p>{wa("Falar com a recepção")}<a class="uline" href="/como-chegar">Como chegar</a></div></aside></div>'''
def related(p):
 paths=list(dict.fromkeys(d for d in p if d in INDEXAVEIS))[:3]
 if not paths:return ''
 return f'<section class="wrap related"><h2>Continue <em>lendo.</em></h2><div class="guidegrid">{guideitems(paths)}</div>{link("/conteudo","Todos os guias","line","book")}</section>'
def findbox(id,tip):
 return f'<div class="findbox"><label class="search">{ic("search")}<input type="search" id="{id}" autocomplete="off" placeholder="{tip}" aria-label="{tip}"></label></div>'
def filters(groups):
 return '<div class="filters">'+join(f'<button class="chip" data-filter="{t}" aria-pressed="{"true" if t=="Todos" else "false"}">{t}</button>' for t in ['Todos']+sorted(set(groups)))+'</div>'
# O h2 oculto só existe para a ordem dos títulos (h1 → h2 → h3 dos cartões), lida por leitor de tela.
def count(titulo):return f'<h2 class="sr">{titulo}</h2><div class="match" role="status"></div><div class="empty" hidden><h3>Não encontramos esse termo.</h3><p>Tente buscar por outra palavra ou veja todas as opções.</p><button class="btn line" data-reset>Limpar busca</button></div>'
def treatments():
 boxes=''
 for i,(k,(name,cat,sub)) in enumerate(treats.items()):
  boxes+=f'''<a class="listing" data-cat="{cat}" href="/tratamentos/{k}"><div class="listpic">{photo(catalog_pic(k),SUPPORT["t-"+k])}</div><div><h3>{name}</h3><p>{sub}</p></div>{ic('plus')}</a>'''
 body=intro('Tratamentos','Qual cuidado <em>você procura?</em>','Escolha um tratamento para conhecer as etapas ou comece por uma avaliação com a equipe.',link('/primeira-consulta','Minha primeira consulta','solid','cal'))
 body+='<section class="wrap filtergroup" data-find>'+findbox('care','Buscar um tratamento')+filters([v[1] for v in treats.values()])+count('Lista de tratamentos')+f'<div class="listgrid">{boxes}</div></section>'
 page('/tratamentos','Tratamentos odontológicos na Freguesia do Ó | JP Clínica',f'Explore {len(treats)} opções de atendimento na JP, de implantes e alinhadores à odontopediatria, com explicações, etapas e perguntas para levar à consulta.',body+ways()+band(),img='revista/g248',collection=[('/tratamentos/'+k,t[0]) for k,t in treats.items()])
treatments()
for i,(k,(n,cat,sub)) in enumerate(treats.items()):
 path='tratamentos/'+k
 d=C[path]
 if k=='alinhadores-transparentes':
  aligners_page(d)
  continue
 pic=procedure(k)
 highlights=join(f'<div><h3>{h}</h3><p>{s}</p></div>' for h,s in zip(('Para quem','Na consulta','Depois da avaliação'),PATHS[k]))
 overview=f'<section class="overview"><div class="wrap">{label("O que esperar")}<h2>O cuidado <em>por etapas.</em></h2><div class="milestones">{highlights}</div></div></section>'
 if i==6:
  overview=overview.replace('O cuidado <em>por etapas.</em>', 'Uma visita <em>no ritmo da criança.</em>')
  overview+='<div class="wrap family-links">'+link('/primeira-consulta','Como se preparar para a consulta','line','book')+'</div>'
 lead=d['lead']
 title=d['title'].split(' na Freguesia')[0].replace('transpa\u00adrentes','transparentes')
 view=f'''<section class="tintro wrap"><div>{trail(n,("/tratamentos","Tratamentos"))}{label("Freguesia do Ó · São Paulo")}<h1>{title}</h1><p>{lead}</p>{wa('Agendar avaliação')}<a class="toc-link" href="#faq">Dúvidas frequentes</a></div><div class="tphoto">{photo(pic,alt(k),loading="eager")}</div></section>'''
 video=''
 if (D/'assets'/(k+'-filme.mp4')).exists():
  video=f'''<figure><video controls muted playsinline preload="none" poster="/assets/{k}-filme.webp" src="/assets/{k}-filme.mp4" aria-label="Vídeo sobre {n}"></video><figcaption>Vídeo ilustrativo sobre {n.lower()}. A indicação e as etapas dependem da avaliação individual.</figcaption></figure>'''
 b=video+paragraphs(d['blocks'])
 if k=='implantes-dentarios':
  b+='<a class="uline" href="/#perfil-daniela-morello-braga">Conhecer Daniela Morello Braga</a>'
 elif k=='clareamento-dental':
  b+='<a class="uline" href="/sobre#equipe">Conhecer a equipe da JP</a>'
 f=d['faq']
 # Inclui o guia da mesma categoria quando a lista original só contém guias em lote.
 links=d['links']+[r['path'] for r in PUBLICOS if CATEGORIES.get(r['category'])==k]
 if k=='ortodontia':links.append('/conteudo/comparar-alinhadores-e-aparelhos')
 body=view+(implant() if i==0 else "")+overview+reading('Agendamento',b,pairs=f,additional=refs(d['refs']))+related(links)+band()
 page('/'+path,title+' na Freguesia do Ó | JP Clínica',DESCRICOES_TRATAMENTOS[k],body,f,{'@type':'Service','serviceType':title,'areaServed':'São Paulo, SP','provider':{'@id':base['@id']},'description':sub,'name':n},pic,typ='servicepage '+('pediatria' if i==6 else ''))
def guide_order():
 # Intercala as especialidades em vez de agrupar dezenas de entradas da mesma área.
 from collections import defaultdict,deque
 groups=defaultdict(deque)
 for r in PUBLICOS:groups[r['category']].append(r)
 while any(groups.values()):
  for group in groups.values():
   if group:yield group.popleft()
def guides():
 cats=sorted({d['category'] for d in PUBLICOS})
 sel='<span class="select"><select id="theme" aria-label="Filtrar por tema"><option value="">Todos os temas</option>'+join(f'<option>{t}</option>' for t in cats)+'</select>'+ic('down',18)+'</span>'
 grid=join(f'''<a class="guidelink" href="{d['path']}" data-cat="{e(d["category"])}"><div class="indexpic">{photo(illustration(d))}</div><small>{e(d["category"])}</small><h3>{e(d["title"])}</h3><p>{e(d["lead"])}</p></a>''' for d in guide_order())
 head=intro('Guias','Guias de <em>saúde bucal.</em>','Respostas da equipe da JP para suas dúvidas antes, durante e depois da consulta.')
 body=f'''<section class="wrap filtergroup" data-find data-pages><div class="searchrow">{findbox("guide-search","Buscar por assunto ou pergunta")}{sel}</div>{count('Lista de guias')}<div class="guidegrid">{grid}</div><button class="btn line more" data-more hidden>Mostrar mais guias</button></section>'''
 page('/conteudo','Guias de saúde bucal | JP Clínica Odontológica','Consulte os guias da JP sobre dor de dente, gengiva, implantes, aparelhos e saúde bucal infantil. Busque por assunto ou filtre por tema.',head+body+band(),img='editorial-3',collection=[(d['path'],d['title']) for d in guide_order()])
 media=json.load(open('media.json'))
 for d in A:
  path=d['path']
  date=d['updated']
  text=d['html']
  a=text.find('<details>')
  more=''
  if a>=0:more=text[a:];text=text[:a]
  if path in media:
   v=media[path]
   src=v['src'] if Path('dist'+v['src']).exists() else DOMAIN+v['src']
   poster=v['poster'] if Path('dist'+v['poster']).exists() else DOMAIN+v['poster']
   transcript='<details><summary>Transcrição do vídeo</summary>'+join('<p>'+e(p)+'</p>' for p in v['transcript'])+'</details>' if v['transcript'] and isinstance(v['transcript'][0],str) else ''
   text=f'''<figure id="video-do-guia"><h2>{e(v['title'])}</h2><video width="{v['w']}" height="{v['h']}" poster="{poster}" src="{src}" controls preload="none" playsinline aria-label="{e(v['title'])}"></video><figcaption>{e(v['caption'])}</figcaption>{transcript}</figure>'''+text
  credit=f'<div class="credit"><span class="reviewmark">{ic("checked",24)}</span><div>Revisão da <a href="/#perfil-juliana-pelisser">Dra. Juliana Pelisser Barbosa</a><br><small>CROSP 75.159 · {"/".join(reversed(date.split("-")))}</small></div></div>'
  cat=d['category']
  svc=CATEGORIES.get(cat)
  destination,name=('/tratamentos/'+svc,treats[svc][0]) if svc else OTHER[cat]
  fq=d['faq']
  estimate=max(1,round((len(re.sub('<[^>]+>',' ',text).split())+sum(len(a.split())+len(q.split()) for q,a in fq)+len(d['lead'].split()))/210))
  crumb=trail(cat,("/conteudo","Guias"))
  headline=f'<section class="wrap intro articlelead"><div>{crumb}<h1>{e(d["title"])}</h1><p>{e(d["lead"])}</p>{credit}</div><figure class="article-art">{photo(topicpic(d),guide_alt(d),loading="eager")}<figcaption>{ic("clock",17)}{estimate} min de leitura</figcaption></figure></section>'
  navlinks='<a href="#duvidas">Perguntas frequentes</a>' if fq else ''
  if svc=='alinhadores-transparentes':
   navlinks='<a href="/tratamentos/alinhadores-transparentes#simulacoes">Ver simulações Invisalign®</a>'+navlinks
  if path in media:navlinks='<a href="#video-do-guia">Assistir ao vídeo</a>'+navlinks
  if '<details>' in more or '<h2>Referências' in text:
   more=more.replace('<details>', '<details id="fontes">',1)
   text=text.replace('<h2>Referências','<h2 id="fontes">Referências')
   navlinks+='<a href="#fontes">Referências</a>'
  cross=f'<nav class="readnav" aria-label="Acessos do guia">{navlinks}<a class="context" href="{destination}">{name}</a></nav>'
  add=more+'<p class="disclaimer">Conteúdo informativo. Consulte um cirurgião-dentista para avaliar o seu caso.</p>'
  body=headline+reading('Fale com a equipe',text,aside=cross,pairs=fq,additional=add,expand=not d['html'].split('<details>')[0].strip())+related(leituras(d))+band()
  schema={'@type':'Article','headline':d['title'],'description':DESCRICOES_GUIAS.get(path,d['description']),'dateModified':date,'url':DOMAIN+path,'inLanguage':'pt-BR','author':{'@type':'Organization','name':base['name'],'url':DOMAIN+'/'},'publisher':{'@id':base['@id']},'image':DOMAIN+'/assets/'+topicpic(d)+'.webp','about':{'@type':'Thing','name':name,'url':DOMAIN+destination}}
  if len(schema['description'])<120:
   schema['description']+=' Não substitui consulta.'
  page(path,d['title']+' | JP Clínica',schema['description'],body,fq,schema,topicpic(d),'articlepage')
guides()
def insurers():
 body=intro('Convênios','Seu convênio <em>na JP.</em>','Atendemos pelo particular e por oito convênios. Informe à recepção o nome do plano que consta na sua carteirinha e confirme a cobertura do procedimento com a operadora.')
 body+='<section class="wrap insgrid">'
 for nm,file,url in ins:
  body+=f'''<article id="{file.split('.')[0]}"><img src="/assets/{file}" alt="{nm}"><h2>{nm}</h2><a class="uline" href="{url}" {EXT}>Consultar a operadora</a>{wa('Conferir meu plano',msg='Gostaria de confirmar se o meu plano é atendido e como verificar a cobertura.')}</article>'''
 body+='</section>'
 body+=f'''<section class="wrap section priv"><h2>Prefere o <em>particular?</em></h2><p>Converse com a recepção sobre a consulta e as formas de pagamento. O dentista explica as opções de tratamento depois da avaliação.</p>{wa('Falar com a recepção',msg='Quero saber como funciona o atendimento particular.')}</section>'''
 page('/convenios','Convênios odontológicos na Freguesia do Ó | JP Clínica','SulAmérica, Porto Seguro, Bradesco, OdontoPrev, Dental Par, Rede Brazil Dental, Sempre Odonto e Odonto Empresas. Consulte seu plano.',body+band(),img='consultorio-bancada')
insurers()
# Fundadores: os dois à frente da clínica, como no site anterior ao Olympus (src/lib/jp.ts em d5c4381^,
# FUNDADORA e GESTOR). Os textos são da clínica e de cada pessoa; não reescrever sem confirmar com eles.
# Jeferson não é dentista: o cartão dele traz cargo e formação, nunca registro de conselho.
FUNDADORES=[
 {'id':'juliana-pelisser','nome':'Dra. Juliana Pelisser Barbosa','papel':'Fundadora e responsável técnica',
  'detalhe':'CROSP 75.159 · Odontologia, Faculdade de Odontologia de Araçatuba, UNESP (2001)','foto':('juliana-pelisser-fundadora',420,444),
  'titulo':'Uma trajetória construída com sonhos, propósito e muitos sorrisos','ligacao':('#equipe','Ver na equipe'),
  'texto':['Em 2001, a Dra. Juliana Pelisser Barbosa concluía sua formação pela Faculdade de Odontologia de Araçatuba — UNESP, carregando consigo muito mais do que um diploma: carregava sonhos, ideais e o desejo de transformar vidas através da Odontologia.',
   'Ao longo dessa trajetória, muitos desses sonhos foram se tornando realidade. Entre eles, o sonho de oferecer um atendimento verdadeiramente humanizado, onde cada paciente seja acolhido, ouvido e tratado com carinho, respeito e atenção.',
   'Para a Dra. Juliana, exercer a Odontologia nunca foi apenas sobre tratamentos, resultados ou questões financeiras. É, acima de tudo, sobre pessoas. É cuidar do bem-estar, devolver a autoestima, proporcionar confiança e, principalmente, fazer com que cada paciente saia da clínica levando consigo não apenas um novo sorriso, mas também a alegria de ser cuidado.',
   'Hoje, olhar para tudo o que foi construído ao longo desses anos é motivo de orgulho e gratidão. Ver novos projetos acontecendo, novas realizações surgindo e, principalmente, acompanhar tantos novos sorrisos é uma das maiores recompensas dessa caminhada.',
   'Cada sorriso transformado representa uma história, uma conquista e a confirmação de que vale a pena continuar acreditando nos sonhos.',
   'A trajetória continua. Os sonhos também. E que venham muitos outros sorrisos!']},
 {'id':'jeferson-barbosa','nome':'Jeferson Barbosa','papel':'Gestor e fundador',
  'detalhe':'Comunicação Social, com habilitação em Relações Públicas','foto':('jeferson-barbosa',318,336),
  'texto':['Sou Jeferson Barbosa, formado em Comunicação Social, com habilitação em Relações Públicas.',
   'Ao longo da minha trajetória, descobri que comunicar vai muito além de falar ou transmitir uma mensagem. É saber ouvir, compreender pessoas, criar conexões e construir relacionamentos.',
   'Hoje, atuo como gestor da JP Clínica Integrada Odontológica, onde tenho a oportunidade de unir minha formação em comunicação à gestão de pessoas, processos e atendimento.',
   'Meu propósito é contribuir para que a clínica seja mais do que um lugar onde as pessoas buscam atendimento odontológico: quero ajudar a construir um ambiente baseado em acolhimento, respeito, confiança e cuidado humanizado.',
   'Acredito que uma boa gestão começa pelas pessoas. E que, quando existe propósito, comprometimento e humanidade, os resultados acontecem naturalmente.',
   'Sou Jeferson Barbosa: comunicador, gestor e, acima de tudo, alguém que acredita no poder das pessoas e das conexões.']}]
def founders_section():
 def card(p):
  arq,w,h=p['foto']
  link=f'<a class="uline" href="{p["ligacao"][0]}">{p["ligacao"][1]}</a>' if p.get('ligacao') else ''
  titulo=f'<p class="fundador-titulo">{e(p["titulo"])}</p>' if p.get('titulo') else ''
  primeiro,*resto=p['texto']
  mais=f'<details><summary>Ler a história completa{ic("plus",20)}</summary>{join(f"<p>{e(t)}</p>" for t in resto)}</details>' if resto else ''
  return (f'<article class="fundador" id="fundador-{p["id"]}"><img class="fundador-foto" src="/assets/{arq}.webp" alt="Retrato de {e(p["nome"])}" width="{w}" height="{h}" loading="lazy" decoding="async">'
   f'<div class="fundador-id"><h3>{e(p["nome"])}</h3><p>{e(p["papel"])}</p><small>{e(p["detalhe"])}</small>{link}</div>'
   f'<div class="fundador-texto">{titulo}<p>{e(primeiro)}</p>{mais}</div></article>')
 return (f'<section class="wrap section fundadores" id="fundadores"><div>{label("Fundadores")}<h2>Quem está <em>à frente.</em></h2></div>'
  f'<div class="fundadores-grid">{join(card(p) for p in FUNDADORES)}</div></section>')
def about():
 body=intro('A clínica','A JP, <em>desde 2002.</em>','A nossa história começou em Pirituba, com o nome Sempre Sorrindo. Hoje recebemos crianças, adultos e idosos na Vila Bruna, na Freguesia do Ó, em São Paulo.',f'<button class="btn solid" data-tour="2">{ic("play")}Fazer o tour</button>')
 body+=f'''<div class="wrap photostrip">{join(f'<button data-tour="{i}" aria-label="Ampliar {t}">{photo(n,t)}</button>' for i in (2,3,4) for n,t in [spaces[i]])}</div>
 <section class="wrap section history" id="historia"><div>{label("Nossa história")}<h2>Uma clínica, <em>muitas gerações.</em></h2></div>
 <div><h3>Agosto de 2002</h3><p>A Sempre Sorrindo abre as portas na Vila Pereira Barreto, em Pirituba. Um ano antes, a Dra. Juliana se formou na Faculdade de Odontologia de Araçatuba, da UNESP.</p><h3>Julho de 2020</h3><p>A clínica passa a se chamar JP Clínica Integrada Odontológica. Os fundadores Juliana Pelisser Barbosa e Jeferson Barbosa seguem à frente da gestão.</p>
 <h3>Janeiro de 2024</h3><p>A equipe se muda para a Rua Rio Verde, 1029, na Vila Bruna. Esta é a única unidade da JP Clínica Integrada Odontológica, uma clínica independente.</p>
 <p><a class="uline" href="#fundadores">Conheça os fundadores, Dra. Juliana Pelisser Barbosa e Jeferson Barbosa</a></p></div></section>'''
 body+=founders_section()
 f=C['sobre']['faq']
 page('/sobre','Sobre a JP Clínica Integrada Odontológica | Freguesia do Ó','Conheça a trajetória, os ambientes, a equipe, os registros profissionais e a responsável técnica da JP Clínica em São Paulo.',body+team(roster=True)+ways()+faqsection(f)+band()+tourmodal(),f,img='consultorio-implantes-2')
about()
def details():
 for path,tag,title,pic in [('atendimento-acessivel','Acessibilidade','Atendimento <em>acessível.</em>','entrada-clinica'),('primeira-consulta','Primeira consulta','Sua primeira <em>consulta.</em>','editorial-0'),('urgencia-odontologica','Urgência','Urgência <em>odontológica.</em>','revista/c248')]:
  d=C[path]
  urgent=path=='urgencia-odontologica'
  cta=f'<div class="actions">{link(TEL,"Ligar para a JP","solid","phone")}{link("tel:192","SAMU 192","line","phone")}</div><div class="alert">Dificuldade para respirar ou engolir, inchaço que se espalha pelo rosto ou pescoço, desmaio ou trauma grave exigem ajuda imediata. Ligue <a href="tel:192">192</a>.</div>' if urgent else wa()
  b=intro(tag,title,d['lead'],cta)
  text=paragraphs(d['blocks'])
  if path=='atendimento-acessivel':text='<h2>Antes da visita</h2><p>A clínica dispõe de barras de apoio. Avise a recepção se precisar de apoio para mobilidade, comunicação ou adaptações sensoriais.</p>'+text
  body=b+reading('A clínica',text,'',d['faq'],refs(d['refs']))+related(d['links'])+band()
  page('/'+path,d['title']+' | JP Clínica',{'atendimento-acessivel':'Combine adaptações de mobilidade, comunicação e conforto antes da consulta na JP Clínica, na Freguesia do Ó, em São Paulo.','primeira-consulta':'Saiba como marcar a primeira consulta na JP, o que levar e quais perguntas fazer antes de escolher o tratamento.','urgencia-odontologica':'Urgência odontológica na Freguesia do Ó de segunda a sexta, das 9h às 18h. Consulte os telefones, o endereço da JP e as orientações para emergências.'}[path],body,d['faq'],img=pic)
details()
def directions():
 b=intro('Como chegar','Estamos na <em>Freguesia do Ó.</em>','Rua Rio Verde, 1029, Vila Bruna, São Paulo, SP · CEP 02934-201',f'<div class="actions">{link(ROUTE,"Traçar rota","solid","pin")}<button class="btn line" data-copy>{ic("copy")}Copiar endereço</button></div>')
 b+=f'''<section class="wrap routegrid">{photo("fachada-2026","Fachada da JP Clínica na Rua Rio Verde, 1029",loading="eager")}<div><h2>Na esquina do <em>Violeta.</em></h2><p>A Rua Rio Verde é uma travessa da Avenida Edgar Facó. Procure o portão branco com o número 1029 e o letreiro verde, perto do Hospital Geral de Vila Penteado.</p><h3>De segunda a sexta</h3><p>Consultas das 8h às 18h<br>Urgência odontológica das 9h às 18h</p><div class="actions">{link(MAP,"Abrir no Google Maps","line","pin")}{link(TEL,"Ligar","line","phone")}</div></div></section>'''
 b+='<section class="wrap mapbox" id="cc-mapa"><p>Escolha se quer carregar o mapa do Google aqui ou abrir a rota no seu aplicativo.</p><button class="btn solid" data-map>Mostrar o mapa aqui</button></section>'
 b+='<section class="wrap distances"><h2>Distâncias aproximadas de carro</h2><p>Vila Penteado · 1,9 km &nbsp; / &nbsp; Largo da Matriz da Freguesia do Ó · 3,0 km &nbsp; / &nbsp; Estação Pirituba · 3,8 km &nbsp; / &nbsp; Brasilândia · 4,0 km &nbsp; / &nbsp; Limão · 6,2 km &nbsp; / &nbsp; Cachoeirinha · 7,8 km</p><small>Estimativas de percurso do OpenStreetMap em 04/12/2026. Confira a rota e o trânsito antes de sair.</small></section>'
 f=C['como-chegar']['faq']
 page('/como-chegar','Como chegar à JP Clínica | Rua Rio Verde, 1029, São Paulo','Localize a JP Clínica na Vila Bruna, região da Freguesia do Ó, veja a fachada, referências e horários e abra a rota até o consultório.',b+faqsection(f)+band(),f,img='fachada-2026')
directions()
def career():
 jobs=DOMAIN+'/trabalhe-conosco'
 desc='Envie o seu currículo para o banco de talentos da JP Clínica Integrada Odontológica, na Freguesia do Ó, em São Paulo.'
 b=intro('Carreiras','Trabalhe <em>na JP.</em>',desc,link('/trabalhe-conosco','Banco de talentos','solid'))
 b+=f'''<section class="wrap routegrid">{photo("consultorio-janela","Sala de atendimento da JP")}<div><h2>Vagas e <em>candidaturas.</em></h2><p>Consulte as vagas disponíveis no formulário de candidatura. Se não encontrar a oportunidade que procura, escolha a candidatura espontânea para futuras seleções.</p>{link(jobs,"Consultar oportunidades","line")}</div></section>'''
 f=C['carreiras']['faq']
 page('/carreiras','Trabalhe na JP Clínica Odontológica | Carreiras',desc,b+faqsection(f),f,img='consultorio-janela')
 b=intro('Banco de talentos','Envie seu <em>currículo.</em>','O formulário oficial de recrutamento da JP abre em outra aba. Tenha em mãos o currículo em PDF, DOC, DOCX, JPG ou PNG de até 8 MB.',link(jobs,'Abrir formulário de candidatura','solid'),('/carreiras','Carreiras'))
 page('/trabalhe-conosco','Candidatura | JP Clínica Odontológica','Acesse o formulário oficial de candidatura da JP e veja como enviar seu currículo.',b+reading('Contato','<h2>Dados para a seleção</h2><p>Escolha a vaga ou a opção de candidatura espontânea. Informe seu nome e WhatsApp, anexe o currículo e leia as condições de participação antes de enviar.</p><p>A equipe de recrutamento recebe seus dados diretamente no canal oficial. Leia a <a href="'+DOMAIN+'/politica-de-privacidade">política de privacidade do formulário</a>.</p>'),img='escritorio')
career()
f=[v for v in FAQ if 'cookie' not in v[0].lower() and 'formulário' not in v[1].lower()]
atalhos=link('/convenios','Consultar convênios')+link('/sobre#equipe','Conhecer a equipe')
page('/duvidas','Perguntas frequentes sobre a JP Clínica Odontológica','Dúvidas sobre agendamento, convênios, valores, atendimento e cuidados de saúde bucal na clínica da Freguesia do Ó.',intro('Perguntas frequentes','Como podemos <em>ajudar?</em>','Busque sua dúvida sobre a clínica e o atendimento.',f'<div class="actions">{atalhos}</div>')+'<section class="wrap filtergroup faqsearch" data-find>'+findbox('question','Buscar uma dúvida')+count('Lista de perguntas')+qa(f)+'</section>'+band(),f,img='visita-3')
priv=[('Quem responde pelo atendimento','J P Clínica Integrada Odontológica LTDA, CNPJ 42.401.404/0001-37, na Rua Rio Verde, 1029, Vila Bruna, São Paulo, SP. Para falar sobre privacidade, entre em contato pelo telefone (11) 97616-5117.'),('Navegação','Este site apresenta informações da clínica e permite pesquisar os guias no próprio navegador. Esta versão sinaliza interações, como o uso de botões e formulários, apenas na página aberta, sem armazenar as escolhas ou enviar estatísticas para plataformas externas. Não usamos pixels de publicidade. O serviço de hospedagem pode processar dados técnicos de conexão e usar recursos necessários para segurança e controle de acesso.'),('Agendamento e WhatsApp','As opções escolhidas no formulário preparam uma mensagem. A referência “Site JP” identifica a página de origem. Você pode apagar essa referência antes de enviar. Ao continuar, você abre o WhatsApp, que recebe os dados do link e aplica suas próprias regras de privacidade. A recepção da JP recebe a mensagem quando você a envia e usa os dados para responder e organizar o atendimento. Se optar por carregar o mapa, seu navegador se conecta ao Google. Se pedir uma ligação no site oficial, preencha seu nome e telefone no formulário de contato desse canal. Evite incluir exames ou dados de saúde no primeiro contato.'),('Links externos e candidaturas','Mapas, redes sociais e operadoras mantêm suas próprias políticas. A candidatura ocorre no formulário de recrutamento da clínica. Leia o aviso de privacidade desse canal antes de enviar seus dados e currículo.'),('Suas solicitações','Você pode pedir informações sobre o tratamento dos seus dados, acesso ou correção e solicitar exclusão quando aplicável. A clínica pode precisar confirmar sua identidade e manter determinadas informações para cumprimento de obrigações legais.')]
page('/politica-de-privacidade','Política de privacidade | JP Clínica','Como funcionam a navegação, o agendamento e o contato com a JP Clínica.',intro('Privacidade','Política de <em>privacidade.</em>','Atualizada em 13 de dezembro de 2026.')+reading('Privacidade',paragraphs(priv)),img='arte-2')
page('/404','Página não encontrada | JP Clínica','Encontre a página inicial, os tratamentos e os guias da JP.',intro('Página não encontrada','Vamos <em>recomeçar?</em>','O endereço que você abriu não está disponível.',f'<div class="actions">{link("/","Voltar ao início","solid")}{link("/conteudo","Buscar nos guias")}</div>')+ways())
(D/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+join(f'<url><loc>{DOMAIN+p}</loc></url>\n' for p in urls if p!='/trabalhe-conosco' and (not p.startswith('/conteudo/') or p in INDEXAVEIS))+'</urlset>')
(D/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+DOMAIN+'/sitemap.xml\n')
(D/'llms.txt').write_text('# JP Clínica Integrada Odontológica\n\n> Clínica independente na Rua Rio Verde, 1029, Vila Bruna, Freguesia do Ó, São Paulo, SP. CRO-SP 4491. Responsável técnica Dra. Juliana Pelisser Barbosa, CROSP 75.159. Fundada em 2002 pela Dra. Juliana Pelisser Barbosa e por Jeferson Barbosa, gestor da clínica. Telefone e WhatsApp (11) 97616-5117. Segunda a sexta, das 8h às 18h. Urgência odontológica das 9h às 18h. Consulte a recepção para confirmar o atendimento.\n\n## Informações para pacientes\n\n'+join(f'- [{t}]({DOMAIN}/{p})\n' for p,t in [('sobre','Equipe e história'),('como-chegar','Endereço e referências'),('convenios','Planos e cobertura'),('primeira-consulta','Primeira consulta'),('atendimento-acessivel','Acessibilidade'),('urgencia-odontologica','Urgências'),('duvidas','Perguntas frequentes'),('conteudo','Guias de saúde bucal')])+'\n## Tratamentos\n\n'+join(f'- [{v[0]}]({DOMAIN}/tratamentos/{p})\n' for p,v in treats.items()))
print(len(urls),'páginas,',len(A),'guias')
