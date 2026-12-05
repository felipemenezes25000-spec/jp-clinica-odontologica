/**
 * Growth — de onde vêm os contatos, o que acontece depois e o que falta medir.
 *
 * ============================================================================
 *  A TELA EXISTE PARA NÃO MENTIR. Todo número diz de onde vem; o que não tem
 *  fonte aparece como "Indisponível" com o MOTIVO e o próximo passo, e nunca
 *  como zero. Três regras de leitura que a tela repete para quem olha:
 *
 *    EVENTOS NO PERÍODO, NÃO COORTE. Contatos criados na janela e consultas
 *    que começam na janela são números independentes.
 *    "MENOS DE 5" é de propósito: grupos pequenos identificam pessoas.
 *    CUSTO SÓ SOBRE MÊS FECHADO, porque o gasto é lançado por mês.
 *
 *  As definições de "agendamento" e "paciente novo" são PROVISÓRIAS até a
 *  aprovação do Felipe, e a tela diz isso.
 *
 *  Uma seção por bloco: visão geral, aquisição, funil, custos, SEO, SEO local,
 *  AEO, concorrência, performance e operação. Fuso: America/Sao_Paulo.
 * ============================================================================
 */
import { useEffect, useState, type ReactNode } from "react";

import { carregarGrowth } from "@/lib/crc/api";
import type {
  CelulaGrowth,
  FonteGrowth,
  KpiGrowth,
  PainelGrowth,
} from "@/lib/crc/aplicacao/growth-painel";

import {
  Aviso,
  Cartao,
  Esqueleto,
  Etiqueta,
  Kpi,
  TabelaRolavel,
  Vazio,
  type TomEtiqueta,
} from "./base";
import "./crc-growth.css";

export type FiltroDoGrowth = { periodo: number; clinica: string | null };

const PERIODOS: readonly number[] = [7, 30, 90];

const ROTULO_DO_ESTADO: Record<FonteGrowth["estado"], string> = {
  conectado: "Conectado",
  sem_credenciais: "Sem credenciais",
  sem_dados: "Sem dados",
  parcial: "Parcial",
  erro: "Erro",
  desatualizado: "Desatualizado",
};

const TOM_DO_ESTADO: Record<FonteGrowth["estado"], TomEtiqueta> = {
  conectado: "positiva",
  sem_credenciais: "alerta",
  sem_dados: "neutra",
  parcial: "info",
  erro: "perigo",
  desatualizado: "alerta",
};

/** `2026-12-04` → `04/12/2026`. Sem `Date`: o dia já vem no fuso da clínica. */
function dia(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return a === undefined || m === undefined || d === undefined ? iso : `${d}/${m}/${a}`;
}

function quando(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return iso;
  return new Date(t).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}

const porcento = (t: number | null): string =>
  t === null
    ? "Indisponível"
    : `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(t * 100)}%`;

const numero = (n: number | null): string =>
  n === null ? "Indisponível" : new Intl.NumberFormat("pt-BR").format(n);

/* -------------------------------------------------------------------------- */
/* Peças                                                                      */
/* -------------------------------------------------------------------------- */

function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <div id={id} role="group" aria-label={titulo}>
      <Cartao titulo={titulo}>{children}</Cartao>
    </div>
  );
}

function KpiDe({ k }: { k: KpiGrowth }) {
  return (
    <div>
      <Kpi rotulo={k.rotulo} valor={k.exibicao} {...(k.nota !== null ? { nota: k.nota } : {})} />
      {!k.disponivel && k.motivo !== null && <p className="crc-growth-motivo">{k.motivo}</p>}
    </div>
  );
}

/** O estado de uma fonte, com o que fazer e quem faz. É o "vazio que ensina". */
function EstadoDaFonte({ fonte }: { fonte: FonteGrowth }) {
  return (
    <div className="crc-growth-fonte">
      <div className="crc-linha">
        <strong>{fonte.rotulo}</strong>
        <Etiqueta tom={TOM_DO_ESTADO[fonte.estado]}>{ROTULO_DO_ESTADO[fonte.estado]}</Etiqueta>
      </div>
      <p className="crc-meta">{fonte.escopo}</p>
      {fonte.aviso !== null && <p>{fonte.aviso}</p>}
      {fonte.proximoPasso !== null && (
        <p>
          <strong>Próximo passo:</strong> {fonte.proximoPasso}
        </p>
      )}
      {fonte.responsavel !== null && fonte.estado !== "conectado" && (
        <p className="crc-meta">Responsável: {fonte.responsavel}</p>
      )}
      <p className="crc-meta">Lido em {quando(fonte.coletadoEm)} (horário de Brasília).</p>
    </div>
  );
}

function CelulaDaTabela({ c }: { c: CelulaGrowth }) {
  return c.suprimida ? (
    <span className="crc-growth-suprimida" title="Menos de 5 casos: ocultado por privacidade.">
      {c.exibicao}
    </span>
  ) : (
    <>{c.exibicao}</>
  );
}

function TabelaDeCelulas({
  rotulo,
  coluna,
  celulas,
}: {
  rotulo: string;
  coluna: string;
  celulas: readonly CelulaGrowth[];
}) {
  return (
    <TabelaRolavel rotulo={rotulo}>
      <table className="crc-tabela">
        <caption className="crc-so-leitor">{rotulo}</caption>
        <thead>
          <tr>
            <th scope="col">{coluna}</th>
            <th scope="col">Contatos</th>
          </tr>
        </thead>
        <tbody>
          {celulas.map((c) => (
            <tr key={c.chave}>
              <th scope="row">{c.chave}</th>
              <td className="crc-numero">
                <CelulaDaTabela c={c} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TabelaRolavel>
  );
}

/* -------------------------------------------------------------------------- */
/* Seções                                                                     */
/* -------------------------------------------------------------------------- */

function VisaoGeral({ p }: { p: PainelGrowth }) {
  return (
    <Secao id="growth-visao-geral" titulo="Visão geral">
      <div className="crc-growth-kpis">
        {p.visaoGeral.kpis.map((k) => (
          <KpiDe key={k.id} k={k} />
        ))}
      </div>
      <p className="crc-meta" style={{ marginTop: "var(--crc-e3)" }}>
        {p.rotuloDaMedida}. Período de {dia(p.periodo.primeiroDia)} a {dia(p.periodo.ultimoDia)} (
        {String(p.periodo.dias)} dias, o dia de hoje incluído e ainda em andamento).
      </p>
    </Secao>
  );
}

function Aquisicao({ p }: { p: PainelGrowth }) {
  const a = p.aquisicao;
  return (
    <Secao id="growth-aquisicao" titulo="Aquisição">
      {a.porCampanha === null ? (
        <Vazio
          titulo="Quebra por campanha indisponível"
          explicacao={a.motivoIndisponivel ?? "Sem dados para esta quebra."}
        />
      ) : a.porCampanha.length === 0 ? (
        <Vazio
          titulo="Nenhum contato no período"
          explicacao="Quando chegarem contatos pelo formulário ou pela Meta, eles aparecem aqui por campanha. Quem chega sem campanha entra em “Direto / sem campanha”."
        />
      ) : (
        <>
          <TabelaDeCelulas
            rotulo="Contatos por campanha"
            coluna="Campanha (utm_campaign)"
            celulas={a.porCampanha}
          />
          <p className="crc-meta" style={{ marginTop: "var(--crc-e2)" }}>
            {a.totalSuprimido
              ? "Total omitido: mostrá-lo permitiria descobrir um grupo com menos de 5 contatos."
              : `Total: ${numero(a.totalDeContatos)} contatos.`}{" "}
            Quem chega sem campanha identificável entra em “{a.origemDesconhecida}”.
          </p>
        </>
      )}

      {a.porClinica !== null && a.porClinica.length > 0 && (
        <div style={{ marginTop: "var(--crc-e4)" }}>
          <TabelaDeCelulas rotulo="Contatos por unidade" coluna="Unidade" celulas={a.porClinica} />
        </div>
      )}
    </Secao>
  );
}

function Funil({ p }: { p: PainelGrowth }) {
  return (
    <Secao id="growth-funil" titulo="Funil">
      <TabelaRolavel rotulo="Etapas do funil">
        <table className="crc-tabela">
          <caption className="crc-so-leitor">Etapas do funil e como cada uma é contada</caption>
          <thead>
            <tr>
              <th scope="col">Etapa</th>
              <th scope="col">No período</th>
              <th scope="col">Como é contada</th>
            </tr>
          </thead>
          <tbody>
            {p.funil.etapas.map((e) => (
              <tr key={e.id}>
                <th scope="row">
                  {e.rotulo}{" "}
                  {e.situacao === "provisoria" && <Etiqueta tom="alerta">Provisória</Etiqueta>}
                </th>
                <td className="crc-numero">
                  {e.disponivel ? (
                    e.exibicao
                  ) : (
                    <span className="crc-growth-suprimida">{e.exibicao}</span>
                  )}
                  {e.motivo !== null && <div className="crc-growth-motivo">{e.motivo}</div>}
                </td>
                <td>{e.definicao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TabelaRolavel>

      {p.funil.eventosDeOportunidade.length > 0 && (
        <div style={{ marginTop: "var(--crc-e4)" }}>
          <h3 className="crc-titulo-secao">Eventos de oportunidade</h3>
          <div className="crc-growth-kpis">
            {p.funil.eventosDeOportunidade.map((k) => (
              <KpiDe key={k.id} k={k} />
            ))}
          </div>
        </div>
      )}

      <p className="crc-meta" style={{ marginTop: "var(--crc-e3)" }}>
        Clique e formulário nunca são somados como pessoas. Cada contato é contado uma vez por
        pessoa e dia. Etapas que nenhum código registra ({String(p.funil.escondidas.length)}{" "}
        {p.funil.escondidas.length === 1 ? "grupo" : "grupos"}) ficam escondidas em vez de mostrar
        zero. Janela de atribuição do CRC: {String(p.janelaDeAtribuicaoDias)} dias.
      </p>

      <h3 className="crc-titulo-secao" style={{ marginTop: "var(--crc-e4)" }}>
        Definições ainda provisórias
      </h3>
      <dl className="crc-growth-defs">
        {p.definicoesProvisorias.map((d) => (
          <div key={d.termo}>
            <dt>{d.termo}</dt>
            <dd>{d.texto}</dd>
          </div>
        ))}
      </dl>
      <Aviso tom="info">
        Estas duas definições aguardam a aprovação do Felipe, para o painel não divergir da tela de
        Gestão.
      </Aviso>
    </Secao>
  );
}

function Custos({ p }: { p: PainelGrowth }) {
  const c = p.custos;
  if (!p.podeVerFinanceiro) {
    return (
      <Secao id="growth-custos" titulo="Custos e receita">
        <Vazio
          titulo="Custo e receita não aparecem para o seu perfil"
          explicacao="Gasto, custo por contato e receita são dados financeiros. Quem precisa deles pode pedir o acesso a quem administra o CRC."
        />
      </Secao>
    );
  }
  if (c === null) {
    return (
      <Secao id="growth-custos" titulo="Custos e receita">
        <Vazio
          titulo="Custos indisponíveis neste recorte"
          explicacao="Gasto e receita existem só para a organização inteira. Remova o filtro de unidade, ou aguarde o CRC responder."
        />
      </Secao>
    );
  }
  return (
    <Secao id="growth-custos" titulo="Custos e receita">
      <Aviso tom="info">
        Calculado sobre o mês fechado ({c.mes.slice(0, 7)}), porque o gasto é lançado por mês e
        dividir um mês inteiro por poucos dias daria um custo falso. Receita confirmada e valor
        potencial são sempre separados.
      </Aviso>
      <div className="crc-growth-kpis" style={{ marginTop: "var(--crc-e3)" }}>
        {[
          c.gasto,
          c.custoPorContato,
          c.custoPorAcaoNomeada,
          c.custoPorPacienteNovo,
          c.retornoSobreGasto,
          c.receitaConfirmadaDoMes,
          c.receitaPotencialDoMes,
        ].map((k) => (
          <KpiDe key={k.id} k={k} />
        ))}
      </div>

      {c.porCampanha.length > 0 && (
        <div style={{ marginTop: "var(--crc-e4)" }}>
          <TabelaRolavel rotulo="Gasto e custo por campanha">
            <table className="crc-tabela">
              <caption className="crc-so-leitor">Gasto e custo por contato por campanha</caption>
              <thead>
                <tr>
                  <th scope="col">Campanha</th>
                  <th scope="col">Gasto</th>
                  <th scope="col">Contatos</th>
                  <th scope="col">Custo por contato</th>
                </tr>
              </thead>
              <tbody>
                {c.porCampanha.map((l) => (
                  <tr key={l.campanha}>
                    <th scope="row">{l.campanha}</th>
                    <td className="crc-numero">{l.gasto}</td>
                    <td className="crc-numero">{l.contatos}</td>
                    <td className="crc-numero">
                      {l.custoPorContato}
                      {l.motivoDoCusto !== null && (
                        <div className="crc-growth-motivo">{l.motivoDoCusto}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabelaRolavel>
        </div>
      )}
    </Secao>
  );
}

function BlocoDeFonte({
  id,
  titulo,
  fonte,
  children,
}: {
  id: string;
  titulo: string;
  fonte: FonteGrowth;
  children?: ReactNode;
}) {
  return (
    <Secao id={id} titulo={titulo}>
      <EstadoDaFonte fonte={fonte} />
      {children}
    </Secao>
  );
}

function Metricas({ itens }: { itens: readonly { id: string; rotulo: string; valor: number }[] }) {
  if (itens.length === 0) return null;
  return (
    <div className="crc-growth-kpis" style={{ marginTop: "var(--crc-e3)" }}>
      {itens.map((m) => (
        <Kpi key={m.id} rotulo={m.rotulo} valor={numero(m.valor)} />
      ))}
    </div>
  );
}

function Aeo({ p }: { p: PainelGrowth }) {
  const d = p.aeo.dados;
  return (
    <BlocoDeFonte id="growth-aeo" titulo="AEO: o que a IA responde" fonte={p.aeo.fonte}>
      <p className="crc-meta" style={{ marginTop: "var(--crc-e2)" }}>
        Retrato do build: uma coleta nova só aparece depois de um novo deploy. Nenhuma resposta das
        plataformas é mostrada, só taxas agregadas.
      </p>
      {d !== null && (
        <TabelaRolavel rotulo="Taxas por plataforma de IA">
          <table className="crc-tabela">
            <caption className="crc-so-leitor">
              Rodada de {dia(d.dataDaRodada)}: taxas nas perguntas sem o nome da clínica
            </caption>
            <thead>
              <tr>
                <th scope="col">Plataforma</th>
                <th scope="col">Consultas válidas</th>
                <th scope="col">Mencionou a clínica</th>
                <th scope="col">Citou o site</th>
                <th scope="col">Recomendou</th>
              </tr>
            </thead>
            <tbody>
              {d.plataformas.map((x) => (
                <tr key={x.plataforma}>
                  <th scope="row">{x.plataforma}</th>
                  <td className="crc-numero">{numero(x.consultasValidas)}</td>
                  <td className="crc-numero">{porcento(x.taxaDeMencaoNaDescoberta)}</td>
                  <td className="crc-numero">{porcento(x.taxaDeSiteCitadoNaDescoberta)}</td>
                  <td className="crc-numero">{porcento(x.taxaDeRecomendacaoNaDescoberta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabelaRolavel>
      )}
    </BlocoDeFonte>
  );
}

function Concorrencia({ p }: { p: PainelGrowth }) {
  const d = p.concorrencia.dados;
  return (
    <BlocoDeFonte id="growth-concorrencia" titulo="Concorrência" fonte={p.concorrencia.fonte}>
      {d !== null && (
        <div className="crc-growth-kpis" style={{ marginTop: "var(--crc-e3)" }}>
          <Kpi rotulo="Retrato de" valor={quando(d.dataDoRetrato)} />
          <Kpi
            rotulo="Concorrentes lidos"
            valor={`${numero(d.lidos)} de ${numero(d.total)}`}
            nota="Quem não foi lido aparece como não lido; nenhum tráfego é estimado."
          />
          <Kpi rotulo="Mudanças detectadas" valor={numero(d.mudancasDetectadas)} />
          <Kpi rotulo="Sem identificação" valor={numero(d.pendentesDeIdentificacao)} />
        </div>
      )}
    </BlocoDeFonte>
  );
}

function Performance({ p }: { p: PainelGrowth }) {
  const d = p.performance.dados;
  return (
    <BlocoDeFonte id="growth-performance" titulo="Performance do site" fonte={p.performance.fonte}>
      <p className="crc-meta" style={{ marginTop: "var(--crc-e2)" }}>
        Medições de LABORATÓRIO (PageSpeed/Lighthouse), não dado de campo. Dado de campo (CrUX):{" "}
        <strong>indisponível</strong> até o site ter tráfego suficiente. Retrato do build.
      </p>
      {d !== null && (
        <>
          <TabelaRolavel rotulo="Última medição de laboratório por página">
            <table className="crc-tabela">
              <caption className="crc-so-leitor">Última medição de laboratório por página</caption>
              <thead>
                <tr>
                  <th scope="col">Página</th>
                  <th scope="col">Nota</th>
                  <th scope="col">LCP</th>
                  <th scope="col">TBT</th>
                  <th scope="col">CLS</th>
                  <th scope="col">Quando e como</th>
                </tr>
              </thead>
              <tbody>
                {d.ultimaPorPagina.map((m) => (
                  <tr key={m.id}>
                    <th scope="row">{m.pagina}</th>
                    <td className="crc-numero">{m.desempenho.join(" / ")}</td>
                    <td className="crc-numero">
                      {m.lcpSegundos === null
                        ? "Indisponível"
                        : `${new Intl.NumberFormat("pt-BR").format(m.lcpSegundos)} s`}
                    </td>
                    <td className="crc-numero">
                      {m.tbtMs === null ? "Indisponível" : `${numero(m.tbtMs)} ms`}
                    </td>
                    <td className="crc-numero">
                      {m.cls === null
                        ? "Indisponível"
                        : new Intl.NumberFormat("pt-BR").format(m.cls)}
                    </td>
                    <td>
                      {quando(m.data)} · {m.ferramenta}
                      {m.deploy !== null ? ` · ${m.deploy}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabelaRolavel>

          {d.orcamentoDeBundle.length > 0 && (
            <div style={{ marginTop: "var(--crc-e4)" }}>
              <TabelaRolavel rotulo="Orçamento de bundle por página">
                <table className="crc-tabela">
                  <caption className="crc-so-leitor">
                    Teto de bytes (KB comprimidos) que cada página pode pedir no carregamento
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Página</th>
                      <th scope="col">JS (teto)</th>
                      <th scope="col">CSS (teto)</th>
                      <th scope="col">HTML (teto)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.orcamentoDeBundle.map((o) => (
                      <tr key={o.pagina}>
                        <th scope="row">{o.pagina}</th>
                        <td className="crc-numero">{numero(o.jsKbGz)} KB</td>
                        <td className="crc-numero">{numero(o.cssKbGz)} KB</td>
                        <td className="crc-numero">{numero(o.htmlKbGz)} KB</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TabelaRolavel>
            </div>
          )}
        </>
      )}
    </BlocoDeFonte>
  );
}

/* -------------------------------------------------------------------------- */
/* A tela                                                                     */
/* -------------------------------------------------------------------------- */

export function Growth({
  podeVerFinanceiro,
  periodo,
  clinica,
  aoTrocarFiltro,
}: {
  podeVerFinanceiro: boolean;
  periodo: number;
  clinica: string | null;
  aoTrocarFiltro: (f: FiltroDoGrowth) => void;
}) {
  const [painel, setPainel] = useState<PainelGrowth | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    setPainel(null);
    setErro(null);
    void (async () => {
      try {
        const r = await carregarGrowth({
          data: { periodo, ...(clinica !== null ? { clinica } : {}) },
        });
        if (!vivo) return;
        if (r.ok) setPainel(r.painel);
        else setErro(r.message);
      } catch {
        if (vivo) setErro("Não foi possível carregar o painel agora. Tente de novo em instantes.");
      }
    })();
    return () => {
      vivo = false;
    };
  }, [periodo, clinica]);

  if (erro !== null) return <Aviso tom="perigo">{erro}</Aviso>;

  return (
    <div className="crc-growth" aria-busy={painel === null}>
      <div className="crc-growth-filtros">
        <div className="crc-campo">
          <span className="crc-rotulo" id="growth-rotulo-periodo">
            Período
          </span>
          <div className="crc-growth-periodos" role="group" aria-labelledby="growth-rotulo-periodo">
            {PERIODOS.map((dias) => (
              <button
                key={dias}
                type="button"
                className="crc-botao crc-botao-secundario crc-botao-pequeno"
                aria-pressed={periodo === dias}
                onClick={() => {
                  aoTrocarFiltro({ periodo: dias, clinica });
                }}
              >
                {String(dias)} dias
              </button>
            ))}
          </div>
        </div>

        {painel !== null && painel.clinica.opcoes.length > 1 && (
          <div className="crc-campo">
            <label className="crc-rotulo" htmlFor="growth-unidade">
              Unidade
            </label>
            <select
              id="growth-unidade"
              className="crc-entrada"
              value={clinica ?? ""}
              onChange={(e) => {
                aoTrocarFiltro({ periodo, clinica: e.target.value === "" ? null : e.target.value });
              }}
            >
              <option value="">Todas as unidades</option>
              {painel.clinica.opcoes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {painel === null ? (
        <div role="status">
          <span className="crc-so-leitor">Carregando o painel…</span>
          <div className="crc-growth-kpis">
            {[0, 1, 2, 3].map((i) => (
              <Esqueleto key={i} altura={84} />
            ))}
          </div>
        </div>
      ) : (
        <>
          {!painel.escopoCompleto && (
            <Aviso tom="info">
              Escopo parcial: campanhas, funil de eventos, gasto e receita só existem para a
              organização inteira e não são mostrados neste recorte.
            </Aviso>
          )}

          <VisaoGeral p={painel} />
          <Aquisicao p={painel} />
          <Funil p={painel} />
          <Custos
            p={{ ...painel, podeVerFinanceiro: painel.podeVerFinanceiro && podeVerFinanceiro }}
          />

          <BlocoDeFonte id="growth-seo" titulo="SEO (Search Console)" fonte={painel.seo.fonte}>
            <Metricas itens={painel.seo.metricas} />
          </BlocoDeFonte>
          <BlocoDeFonte
            id="growth-seo-local"
            titulo="SEO local (Perfil da Empresa)"
            fonte={painel.seoLocal.fonte}
          >
            <Metricas itens={painel.seoLocal.metricas} />
          </BlocoDeFonte>
          <Aeo p={painel} />
          <Concorrencia p={painel} />
          <Performance p={painel} />

          <Secao id="growth-operacao" titulo="Operação: estado de cada fonte">
            <div className="crc-grade">
              {painel.operacao.fontes.map((f) => (
                <EstadoDaFonte key={f.fonte} fonte={f} />
              ))}
            </div>
            <p className="crc-meta" style={{ marginTop: "var(--crc-e3)" }}>
              Painel gerado em {quando(painel.geradoEm)} (horário de Brasília). Os dados do CRC são
              lidos ao vivo, com cache de até 1 minuto; AEO, concorrência e performance são retratos
              do último deploy.
            </p>
          </Secao>
        </>
      )}
    </div>
  );
}
