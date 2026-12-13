"""Direção fotográfica por procedimento e por tema da publicação."""
from pathlib import Path
import json

CAPTIONS={
 'implantes-dentarios':'Modelo de implante com coroa e parafuso de titânio',
 'alinhadores-transparentes':'Detalhe da superfície de um alinhador Invisalign®',
 'clareamento-dental':'Escala de tons usada na avaliação da cor dos dentes',
 'proteses-dentarias':'Próteses totais removíveis superior e inferior',
 'ortodontia':'Aparelho ortodôntico fixo com bráquetes metálicos',
 'limpeza-profilaxia':'Polimento profissional com escova de profilaxia',
 'odontopediatria':'Criança conhecendo o espelho na cadeira odontológica',
 'restauracoes':'Peça de restauração indireta sobre um modelo de molar',
 'clinica-geral':'Exame da boca com espelho odontológico',
 'periodontia':'Avaliação da margem gengival com sonda periodontal',
 'endodontia':'Limas endodônticas utilizadas no tratamento de canal',
 'facetas':'Facetas de cerâmica para os dentes da frente',
 'harmonizacao-orofacial':'Marcação durante a avaliação de proporções faciais',
 'dtm':'Palpação da região da articulação da mandíbula, perto do ouvido',
 'atendimento-a-idosos':'Exame odontológico de um paciente idoso',
 'fio-dental':'Demonstração do uso de fio dental'
}
def procedure(slug):
 if slug=='alinhadores-transparentes':return 'invisalign/alinhador'
 if slug not in CAPTIONS:raise KeyError(slug)
 return 'procedimentos/'+slug
def alt(slug):
 return CAPTIONS[slug] if slug=='alinhadores-transparentes' else 'Imagem ilustrativa. '+CAPTIONS[slug]

# Cada coleção tem material próprio. As chaves são os endereços canônicos.
GUIDES=json.loads(Path('revista.json').read_text())
SUPPORT=json.loads(Path('acervo.json').read_text())
HOME_ART={
 'implantes-dentarios':'arte-0', 'alinhadores-transparentes':'arte-1',
 'clareamento-dental':'escultura-0','proteses-dentarias':'arte-3',
 'ortodontia':'detail-0','limpeza-profilaxia':'detail-4',
 'odontopediatria':'detail-2','restauracoes':'detail-3',
 'clinica-geral':'detail-1','periodontia':'detail-5',
 'endodontia':'detail-6','facetas':'detail-7',
 'harmonizacao-orofacial':'escultura-1','dtm':'escultura-2',
 'atendimento-a-idosos':'escultura-3'
}
ALIGNER_ART={
 'como-funcionam-os-alinhadores':'placa',
 'confeccao-e-acessorios':'acessorios',
 'higiene-e-estojo-dos-alinhadores':'cuidado',
 'transferencia-tratamento-ortodontico':'escaneamento',
 'comparar-alinhadores-e-aparelhos':'estojo-azul',
 'mordida-e-limites-dos-alinhadores':'encaixe',
 'alinhadores-nas-fases-da-vida':'infancia',
 'avaliacao-e-planejamento-digital':'scanner-3d',
 'trocas-acompanhamento-e-refinamentos':'avaliacao',
 'conclusao-e-contencao':'ajuste',
 'alimentacao-e-bebidas-com-alinhadores':'demonstracao',
 'sono-e-viagens-com-alinhadores':'lima',
 'desconfortos-e-incidentes-com-alinhadores':'material'
}
def catalog_pic(key):return 'revista/t-'+key
def aligner_pic(path):return 'invisalign/'+ALIGNER_ART[path.split('/')[-1]]
def topicpic(record):return 'revista/g'+GUIDES[record['path']]['id']
def illustration(record):return 'revista/c'+GUIDES[record['path']]['id']
def guide_alt(record):return 'Imagem ilustrativa. '+GUIDES[record['path']]['description']
