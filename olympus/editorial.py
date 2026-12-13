"""Relações editoriais e orientação para a conversa com a equipe da JP."""
from pathlib import Path
import re
from functools import lru_cache

CATEGORIES={
 'Higiene e prevenção':'limpeza-profilaxia','Saúde da pessoa idosa':'atendimento-a-idosos',
 'Clínica geral':'clinica-geral','Odontopediatria':'odontopediatria',
 'Implantes dentários':'implantes-dentarios','Próteses dentárias':'proteses-dentarias',
 'Ortodontia':'ortodontia','Alinhadores transparentes':'alinhadores-transparentes',
 'Limpeza e profilaxia':'limpeza-profilaxia','Clareamento dental':'clareamento-dental',
 'Gengiva e periodontia':'periodontia','Tratamento de canal':'endodontia',
 'DTM e bruxismo':'dtm','Facetas':'facetas',
 'Harmonização orofacial':'harmonizacao-orofacial','Restaurações':'restauracoes'
}
OTHER={'Urgências odontológicas':('/urgencia-odontologica','Urgências odontológicas'),'Acessibilidade':('/atendimento-acessivel','Atendimento acessível'),'Convênios':('/convenios','Convênios da JP')}

# Cada item apresenta motivação, avaliação e acompanhamento.
PATHS={
 'implantes-dentarios':('Para quem perdeu um ou mais dentes e quer avaliar uma alternativa de reposição.', 'O dentista examina a região, a gengiva e o osso. Exames ajudam a decidir se o implante é uma opção.', 'Pergunte sobre a instalação da prótese, o tempo entre etapas e a higiene ao redor do implante.'),
 'alinhadores-transparentes':('Para quem quer alinhar os dentes e pode incluir o uso de placas removíveis na rotina.', 'A equipe avalia a mordida e os movimentos necessários e compara as opções de aparelho.', 'Combine a sequência das placas, as revisões e como será a contenção ao final do tratamento.'),
 'clareamento-dental':('Para quem deseja clarear dentes naturais e quer entender de onde vem a alteração de cor.', 'Avise se já teve sensibilidade. O dentista examina dentes e restaurações e conversa sobre as técnicas.', 'Confirme a duração de cada etapa e o que fazer se sentir sensibilidade durante o clareamento.'),
 'proteses-dentarias':('Para quem perdeu dentes ou sente que a prótese atual já não se encaixa bem.', 'A avaliação compara o apoio disponível para soluções fixas ou removíveis e considera sua mastigação.', 'Combine as provas, os ajustes de adaptação e uma demonstração de higiene para o seu tipo de prótese.'),
 'ortodontia':('Para crianças, jovens e adultos com dúvidas sobre o alinhamento dos dentes ou a mordida.', 'O dentista avalia o encaixe dos dentes e explica se precisará de documentação para planejar o caso.', 'Converse sobre os intervalos entre ajustes, a limpeza do aparelho e a contenção.'),
 'limpeza-profilaxia':('Para quem quer acompanhar a saúde da boca e revisar os cuidados de higiene.', 'A equipe verifica onde há placa ou tártaro e se a gengiva precisa de atenção específica.', 'Peça orientação para as áreas difíceis de limpar e confirme quando vale retornar.'),
 'odontopediatria':('Para famílias que vão levar a criança ao dentista pela primeira vez ou acompanhar seu desenvolvimento.', 'O tempo de adaptação faz parte da consulta. A criança conhece o espaço e a equipe antes do exame.', 'Os responsáveis podem praticar a escovação com orientação e combinar a próxima visita.'),
 'restauracoes':('Para quem precisa avaliar um dente com cárie, desgaste ou uma parte quebrada.', 'O dentista verifica quanto da estrutura foi afetado e explica quais materiais podem recuperar a forma do dente.', 'Converse sobre o encaixe ao morder e quando procurar a equipe para rever a restauração.'),
 'clinica-geral':('Para começar uma revisão ou conversar sobre algo que incomoda, mesmo sem saber qual tratamento procurar.', 'O exame inicial ajuda a organizar as necessidades e decidir se algum exame complementar faz sentido.', 'Combine a ordem dos cuidados, os retornos e possíveis encaminhamentos para outras áreas.'),
 'periodontia':('Para quem percebe sangramento na escovação, retração da gengiva ou mudança na firmeza dos dentes.', 'O dentista examina gengivas e estruturas de suporte para diferenciar as possíveis causas.', 'Peça ajuda com a higiene entre os dentes e combine quando reavaliar a resposta ao cuidado.'),
 'endodontia':('Para investigar alterações na parte interna do dente ou discutir uma indicação de canal.', 'O exame e os testes ajudam a localizar a origem do problema e a avaliar a possibilidade de preservar o dente.', 'Pergunte quando o dente precisará da restauração definitiva e como será a revisão.'),
 'facetas':('Para discutir ajustes de forma, tamanho ou cor dos dentes visíveis ao sorrir.', 'Compare alternativas mais conservadoras e entenda se a proposta envolve desgaste irreversível.', 'Converse sobre manutenção, risco de lascar e opções de reparo antes de decidir.'),
 'harmonizacao-orofacial':('Para quem quer conversar sobre proporções faciais e entender os limites de cada procedimento.', 'Explique o que gostaria de mudar. A avaliação considera o histórico de saúde, alternativas e riscos.', 'Pergunte quais cuidados seriam necessários, em que situações procurar a equipe e quando retornar.'),
 'dtm':('Para quem nota desconforto ao mastigar, dificuldade de abrir a boca ou estalos na mandíbula.', 'Descreva os movimentos que incomodam. A avaliação considera os músculos e a articulação da mandíbula.', 'Pergunte sobre alternativas conservadoras e quais mudanças observar até o retorno.'),
 'atendimento-a-idosos':('Para pessoas idosas que desejam cuidar da mastigação, do conforto com próteses e da higiene.', 'Conte o que mudou ao comer ou falar e quais tarefas de cuidado ficaram mais difíceis.', 'Peça orientações que funcionem na sua rotina e combine como o acompanhante pode participar.')
}

@lru_cache(maxsize=None)
def size(path):
 data=Path('dist'+path).read_bytes()
 if path.endswith('svg'):
  v=re.search(r'viewBox="([^"]+)"',data.decode())
  if not v:return 168,58
  return tuple(round(float(z)) for z in v[1].replace(',',' ').split()[-2:])
 kind=data[12:16]
 if kind==b'VP8X':return tuple(int.from_bytes(data[i:i+3],'little')+1 for i in (24,27))
 if kind==b'VP8L':
  v=int.from_bytes(data[21:25],'little')
  return (v&16383)+1,(v>>14&16383)+1
 if kind==b'VP8 ':return tuple(int.from_bytes(data[i:i+2],'little')&16383 for i in (26,28))
 raise ValueError(path)

def dimensions(html):
 def add(m):
  code=m[0]
  name=re.search(r'(?:data-)?src="(/assets/[^"]+)"',code)
  if not name:return code
  w,h=size(name[1])
  code=re.sub(r' (?:width|height)="[0-9]+"','',code)
  return code[:-1]+f' width="{w}" height="{h}">'
 return re.sub(r'<img [^>]+>',add,html)
