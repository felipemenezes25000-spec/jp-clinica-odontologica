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

# A página de alinhadores tem apresentação e descrição próprias em aligners_page.
DESCRICOES_TRATAMENTOS={
 'implantes-dentarios':'Perdeu um dente e pensa em colocar um implante? Entenda o que o dentista avalia no osso e na gengiva e como a prótese se encaixa no tratamento.',
 'clareamento-dental':'O clareamento muda a cor das restaurações? Veja como a cor dos dentes naturais e o histórico de sensibilidade entram na escolha da técnica.',
 'proteses-dentarias':'Compare próteses fixas e removíveis e saiba o que levar à consulta se a sua prótese está frouxa ou incomoda ao mastigar.',
 'ortodontia':'Da avaliação da mordida ao uso da contenção, tire dúvidas sobre a idade para iniciar a ortodontia, os ajustes e a higiene do aparelho.',
 'limpeza-profilaxia':'Com que frequência fazer a limpeza dental? Na JP, a equipe avalia a gengiva e o acúmulo de placa e tártaro e orienta a higiene em casa.',
 'odontopediatria':'Na primeira visita à JP, a criança conhece o espaço e a equipe antes do exame. Veja como prepará-la e tirar dúvidas sobre a escovação em casa.',
 'restauracoes':'Uma parte do dente quebrou ou a restauração caiu? Saiba como o dentista avalia a estrutura que restou e escolhe o material para o reparo.',
 'clinica-geral':'Você pode marcar uma avaliação mesmo sem saber qual tratamento procurar. Na consulta de clínica geral, converse sobre prioridades, exames e retornos.',
 'periodontia':'Sangramento ao escovar ou retração da gengiva? Entenda o que o dentista mede na consulta de periodontia e por que compara os resultados nos retornos.',
 'endodontia':'Como o dentista investiga a necessidade de tratar o canal? Saiba quais sintomas relatar e o que perguntar sobre a restauração definitiva.',
 'facetas':'Antes de escolher facetas dentárias, compare alternativas para mudar a forma ou a cor dos dentes e pergunte sobre desgaste do esmalte e manutenção.',
 'harmonizacao-orofacial':'Leve suas dúvidas sobre harmonização orofacial à consulta. Confira o que perguntar sobre riscos, alternativas e cuidados após o procedimento.',
 'dtm':'Dor ao mastigar, estalos ou dificuldade para abrir a boca? Veja como descrever os sintomas e o que a equipe avalia nos músculos e na articulação da mandíbula.',
 'atendimento-a-idosos':'Mudanças na mastigação e no encaixe da prótese merecem atenção. Veja como a pessoa idosa e o cuidador podem se preparar para a consulta odontológica.',
}

DESCRICOES_GUIAS={
 '/conteudo/boca-seca-carie':'Sua boca fica seca com frequência? Conheça o papel da saliva na proteção dos dentes, as possíveis causas do ressecamento e quando procurar o dentista.',
 '/conteudo/carie-no-dente-de-leite':'Por que cuidar de um dente que vai cair? Veja como o dentista avalia a cárie no dente de leite e quais hábitos de prevenção adotar em família.',
 '/conteudo/clareamento-caseiro-ou-no-consultorio':'Compare o uso de moldeiras em casa com a aplicação do gel no consultório. Saiba o que muda na rotina e o que perguntar sobre sensibilidade.',
 '/conteudo/como-saber-se-um-dentista-e-bom':'Antes de escolher um dentista, aprenda a conferir o registro no CRO, interpretar avaliações e observar os cuidados de higiene no consultório.',
 '/conteudo/comparar-alinhadores-e-aparelhos':'A proposta diz apenas “aparelho estético”? Compare o alinhador transparente com os aparelhos fixos, incluindo o cerâmico e o lingual.',
 '/conteudo/cuidados-depois-do-implante-dentario':'Da alimentação nos primeiros dias à higiene ao redor do implante, confira os cuidados a combinar com o cirurgião e quando entrar em contato com a clínica.',
 '/conteudo/dentadura-ou-protocolo':'O que muda na hora de comer ou limpar a prótese? Compare a dentadura convencional, a prótese protocolo e a removível sobre implantes.',
 '/conteudo/dente-amarelado-e-clareamento':'Manchas de café, envelhecimento ou uma mudança dentro do dente? Entenda o que pode alterar a cor e tire dúvidas sobre o clareamento e o esmalte.',
 '/conteudo/dente-sensivel-ao-gelado':'Uma pontada ao beber água gelada pode ter várias explicações. Leia sobre sensibilidade, hábitos de higiene e o que o dentista pode propor.',
 '/conteudo/dor-de-dente-a-noite':'Se a dor de dente piorou ao deitar, veja o que pode estar por trás do incômodo, quais cuidados tomar até a consulta e quando buscar ajuda urgente.',
 '/conteudo/dor-na-mandibula-dtm':'Dor perto do ouvido, estalos ou cansaço ao mastigar podem ter relação com DTM? Entenda o papel do dentista e do fisioterapeuta na avaliação.',
 '/conteudo/gengiva-sangrando':'Sua gengiva sangra ao escovar ou passar fio dental? Entenda a diferença entre gengivite e periodontite e quais outros sinais observar.',
 '/conteudo/gestante-no-dentista':'Na gravidez, como lidar com o enjoo e o desconforto na cadeira do dentista? Tire dúvidas sobre radiografias e consultas durante o pré-natal.',
 '/conteudo/implante-dentario-como-funciona-e-dor':'Como é a cirurgia de implante dentário? Acompanhe as etapas do tratamento e tire dúvidas sobre anestesia, dor e desconforto após o procedimento.',
 '/conteudo/mau-halito-gengiva':'O que a língua, a gengiva e as próteses têm a ver com o mau hálito? Saiba como o dentista investiga a origem do odor e o que ajuda no dia a dia.',
 '/conteudo/quanto-custa-implante-dentario':'Recebeu orçamentos diferentes para um implante? Compare o que cada proposta inclui em exames, próteses e etapas adicionais do tratamento.',
 '/conteudo/ranger-os-dentes-bruxismo':'Apertar os dentes de dia e ranger enquanto dorme são temas deste guia sobre bruxismo. Veja quais sinais observar e o que relatar na consulta.',
 '/conteudo/retracao-gengival-tem-tratamento':'O que significa ter a raiz do dente à mostra? Confira como a causa e a extensão da retração gengival orientam a escolha do tratamento.',
 '/conteudo/siso-precisa-extrair':'Extrair ou acompanhar o siso? Entenda como a posição do dente e a facilidade de limpeza pesam na decisão e quais são os cuidados após a extração.',
 '/conteudo/tratamento-de-canal':'Do primeiro sinal de incômodo à avaliação da polpa do dente, conheça as etapas do tratamento de canal e os riscos de adiar o cuidado.',
}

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
