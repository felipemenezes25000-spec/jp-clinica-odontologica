> **HISTÓRICO — não usar como plano atual (02/12/2026).** Este documento é de set–out/2026 e cita o Dr. Matheus Fraga, que saiu da equipe. A equipe atual sai de `src/lib/jp.ts` → `source/dados-jp.json`; o calendário vigente é [`CALENDARIO-DEZ2026-JAN2027.md`](CALENDARIO-DEZ2026-JAN2027.md). Os cards de equipe foram regerados em 02/12/2026.

# JP Clínica Odontológica — Ordem de Publicação

Este arquivo define **somente**:

- a ordem das publicações;
- o nome das pastas;
- o que deve existir dentro de cada pasta;
- o dia em que cada conteúdo deve ser publicado;
- quais posts devem ser fixados;
- a ordem dos Destaques.

Não inclui automação, n8n, Metricool, JSON ou qualquer outra ferramenta.

---

# 1. Estrutura principal

```text
POSTAR/
├── 01_REEL_Conheca-a-JP/
├── 02_CARROSSEL_Implantes-na-JP/
├── 03_CARROSSEL_24-anos/
├── 04_REEL_Implante-doi/
├── 05_POST_Aqui-comeca-o-cuidado/
├── 06_REEL_Perdeu-um-dente/
├── 07_POST_Avaliacoes-Google/
├── 08_POST_Todas-as-fases-da-vida/
├── 09_CARROSSEL_5-duvidas-sobre-implantes/
├── 10_POST_Equipe-Ana-Beatriz/
├── 11_REEL_Implante-precisa-de-enxerto/
├── 12_POST_Implantes-dentarios/
├── 13_REEL_Primeira-avaliacao/
├── 14_CARROSSEL_Como-funciona-a-avaliacao/
├── 15_POST_24-anos-na-Freguesia/
├── 16_REEL_Dentadura-e-a-unica-opcao/
├── 17_POST_Equipe-Matheus-Fraga/
├── 18_REEL_Aparelho-ou-alinhador/
├── 19_CARROSSEL_Dentadura-x-protocolo/
├── 20_POST_Esterilizacao/
├── 21_REEL_24-anos-em-30-segundos/
└── 22_POST_Sorrir-muda-tudo/
```

A regra é simples:

**publique da pasta 01 até a pasta 22, na ordem.**

---

# 2. Calendário de publicação

Início sugerido: **segunda-feira, 21/09/2026**.

Publicar **1 conteúdo por dia útil**.

| Nº | Data | Pasta | Publicação |
|---:|---|---|---|
| 01 | 21/09/2026 — segunda | `01_REEL_Conheca-a-JP` | Reel “Conheça a JP por dentro” |
| 02 | 22/09/2026 — terça | `02_CARROSSEL_Implantes-na-JP` | Carrossel “Implantes na JP: começa pela avaliação” |
| 03 | 23/09/2026 — quarta | `03_CARROSSEL_24-anos` | Carrossel “24 anos / prova de confiança” |
| 04 | 24/09/2026 — quinta | `04_REEL_Implante-doi` | Reel “Implante dói?” |
| 05 | 25/09/2026 — sexta | `05_POST_Aqui-comeca-o-cuidado` | Post da recepção |
| 06 | 28/09/2026 — segunda | `06_REEL_Perdeu-um-dente` | Reel “Perdeu um dente. E agora?” |
| 07 | 29/09/2026 — terça | `07_POST_Avaliacoes-Google` | Post de avaliações do Google |
| 08 | 30/09/2026 — quarta | `08_POST_Todas-as-fases-da-vida` | Post “Odontologia para todas as fases da vida” |
| 09 | 01/10/2026 — quinta | `09_CARROSSEL_5-duvidas-sobre-implantes` | Carrossel “5 dúvidas sobre implantes” |
| 10 | 02/10/2026 — sexta | `10_POST_Equipe-Ana-Beatriz` | Card Dra. Ana Beatriz |
| 11 | 05/10/2026 — segunda | `11_REEL_Implante-precisa-de-enxerto` | Reel “Todo implante precisa de enxerto?” |
| 12 | 06/10/2026 — terça | `12_POST_Implantes-dentarios` | Post “Implantes dentários” |
| 13 | 07/10/2026 — quarta | `13_REEL_Primeira-avaliacao` | Reel “Como é a primeira avaliação?” |
| 14 | 08/10/2026 — quinta | `14_CARROSSEL_Como-funciona-a-avaliacao` | Carrossel “Como funciona a avaliação” |
| 15 | 09/10/2026 — sexta | `15_POST_24-anos-na-Freguesia` | Post “24 anos de história. Hoje, na Freguesia do Ó” |
| 16 | 12/10/2026 — segunda | `16_REEL_Dentadura-e-a-unica-opcao` | Reel “Dentadura é a única opção?” |
| 17 | 13/10/2026 — terça | `17_POST_Equipe-Matheus-Fraga` | Card Dr. Matheus Fraga |
| 18 | 14/10/2026 — quarta | `18_REEL_Aparelho-ou-alinhador` | Reel “Aparelho ou alinhador?” |
| 19 | 15/10/2026 — quinta | `19_CARROSSEL_Dentadura-x-protocolo` | Carrossel “Dentadura x protocolo” |
| 20 | 16/10/2026 — sexta | `20_POST_Esterilizacao` | Post “A sala que ninguém mostra” |
| 21 | 19/10/2026 — segunda | `21_REEL_24-anos-em-30-segundos` | Reel “24 anos em 30 segundos” |
| 22 | 20/10/2026 — terça | `22_POST_Sorrir-muda-tudo` | Post “Sorrir muda tudo” |

---

# 3. O que deve existir dentro de cada tipo de pasta

## Reel

```text
01_REEL_Conheca-a-JP/
├── VIDEO.mp4
├── CAPA.png
└── LEGENDA.txt
```

Publicar:

- `VIDEO.mp4` como Reel;
- usar `CAPA.png` como capa do Reel;
- copiar o conteúdo de `LEGENDA.txt` para a legenda.

**Não publicar a capa como post separado.**

---

## Carrossel

```text
02_CARROSSEL_Implantes-na-JP/
├── 01.png
├── 02.png
├── 03.png
├── 04.png
├── 05.png
├── 06.png
├── 07.png
└── LEGENDA.txt
```

Publicar todos os slides **na ordem numérica**:

```text
01.png
02.png
03.png
04.png
...
```

Depois usar `LEGENDA.txt` como legenda do carrossel.

---

## Post estático

```text
05_POST_Aqui-comeca-o-cuidado/
├── POST.png
└── LEGENDA.txt
```

Publicar:

- `POST.png`;
- legenda de `LEGENDA.txt`.

---

## Card da equipe

```text
10_POST_Equipe-Ana-Beatriz/
├── POST.png
└── LEGENDA.txt
```

Mesmo funcionamento de um post normal.

---

# 4. Os três posts que devem ficar fixados

Depois de publicar os três primeiros, fixe os três no perfil:

```text
01 — Conheça a JP por dentro
02 — Implantes na JP
03 — 24 anos / prova de confiança
```

Esses são os três posts principais do topo do perfil.

---

# 5. Destaques

Separar os Destaques em outra pasta:

```text
DESTAQUES/
├── 01_A-Clinica/
├── 02_Implantes/
├── 03_Proteses/
├── 04_Ortodontia/
├── 05_Estetica/
├── 06_Criancas/
├── 07_Avaliacoes/
├── 08_Equipe/
├── 09_Duvidas/
└── 10_Onde-estamos/
```

Ordem final no perfil:

```text
A Clínica
Implantes
Próteses
Ortodontia
Estética
Crianças
Avaliações
Equipe
Dúvidas
Onde estamos
```

---

# 6. Estrutura interna dos Destaques

## 01 — A Clínica

```text
01_A-Clinica/
├── CAPA.png
├── 01_Fachada.png
├── 02_Recepcao.png
├── 03_Sala-de-espera.png
├── 04_Consultorio-1.png
├── 05_Consultorio-2.png
├── 06_Esterilizacao.png
├── 07_Equipamento.png
├── 08_Horario.png
└── 09_CTA.png
```

## 02 — Implantes

```text
02_Implantes/
├── CAPA.png
├── 01_O-que-e.png
├── 02_Quando.png
├── 03_Avaliacao.png
├── 04_Plano.png
├── 05_Etapas.png
├── 06_Implante-doi.png
├── 07_Enxerto.png
├── 08_Tempo.png
├── 09_Cuidados.png
├── 10_Unitario.png
├── 11_Multiplos.png
├── 12_Protese.png
└── 13_CTA.png
```

## 03 — Próteses

```text
03_Proteses/
├── CAPA.png
├── 01_Tipos.png
├── 02_Finalidade.png
├── 03_Removivel.png
├── 04_Fixa.png
├── 05_Protocolo.png
├── 06_Manutencao.png
├── 07_Avaliacao.png
└── 08_CTA.png
```

## 04 — Ortodontia

```text
04_Ortodontia/
├── CAPA.png
├── 01_Avaliacao.png
├── 02_Convencional.png
├── 03_Alternativas-esteticas.png
├── 04_Manutencao.png
├── 05_Higiene.png
├── 06_Idades.png
└── 07_CTA.png
```

## 05 — Estética

```text
05_Estetica/
├── CAPA.png
├── 01_Clareamento.png
├── 02_Sensibilidade.png
├── 03_Restauracoes.png
├── 04_Facetas.png
├── 05_Harmonia.png
├── 06_Avaliacao.png
└── 07_CTA.png
```

## 06 — Crianças

```text
06_Criancas/
├── CAPA.png
├── 01_Primeira-consulta.png
├── 02_Prevencao.png
├── 03_Acolhimento.png
├── 04_Orientacao-aos-pais.png
├── 05_Higiene.png
├── 06_Rotina.png
└── 07_CTA.png
```

## 07 — Avaliações

```text
07_Avaliacoes/
├── CAPA.png
├── 01_Nota-Google.png
├── 02_Avaliacao-1.png
├── 03_Avaliacao-2.png
├── 04_Avaliacao-3.png
├── 05_Avaliacao-4.png
├── 06_Avaliacao-5.png
└── 07_CTA.png
```

## 08 — Equipe

```text
08_Equipe/
├── CAPA.png
├── 01_Juliana.png
├── 02_Ana-Beatriz.png
├── 03_Matheus-Fraga.png
├── 05_Hugo-Leonardo.png
├── 08_Jeferson.png
└── 09_CTA.png
```

## 09 — Dúvidas

```text
09_Duvidas/
├── CAPA.png
├── 01.png
├── 02.png
├── 03.png
├── 04.png
├── 05.png
├── 06.png
├── 07.png
├── 08.png
├── 09.png
├── 10.png
├── 11.png
├── 12.png
└── 13_CTA.png
```

## 10 — Onde estamos

```text
10_Onde-estamos/
├── CAPA.png
├── 01_Endereco.png
├── 02_Fachada.png
├── 03_Regiao.png
├── 04_Horario.png
└── 05_CTA.png
```

---

# 7. Stories

Stories não entram na sequência `01 → 22` do feed.

Eles podem acompanhar as publicações.

Regra simples:

- publicou Reel → depois pode postar Story chamando para o Reel;
- publicou carrossel → depois pode postar Story chamando para o carrossel;
- nos outros dias → usar bastidor, avaliação, equipe, localização ou dica.

A capa de Destaque também **não é publicação de feed**.

---

# 8. Resumo final

A ordem do feed é:

```text
01 Conheça a JP
02 Implantes na JP
03 24 anos
04 Implante dói?
05 Recepção
06 Perdeu um dente
07 Avaliações Google
08 Todas as fases da vida
09 5 dúvidas sobre implantes
10 Ana Beatriz
11 Implante precisa de enxerto?
12 Implantes dentários
13 Primeira avaliação
14 Como funciona a avaliação
15 24 anos na Freguesia
16 Dentadura é a única opção?
17 Matheus Fraga
18 Aparelho ou alinhador?
19 Dentadura x protocolo
20 Esterilização
21 24 anos em 30 segundos
22 Sorrir muda tudo
```

Os três primeiros ficam fixados.

Os Destaques ficam separados do feed.

Não publicar capa de Reel como post separado.

Não publicar capa de Destaque como post no feed.

Carrosséis devem sempre seguir a ordem numérica dos slides.
