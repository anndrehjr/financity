// ARQUIVO GERADO por apps/api/scripts/gerar-objetivos.ts — não edite à mão.
export type DesafioObj = { n: number; tipo: "choice" | "multi" | "order"; nivel: string; assunto: string; avalia: string; retomar: string };
export type TemaObj = { slug: string; titulo: string; subtitulo: string; topicos: string[]; codigos: string[]; competencias: string[]; desafios: DesafioObj[] };
export const OBJETIVOS: { s7: TemaObj[]; s8: TemaObj[] } = {
  "s7": [
    {
      "slug": "s7-tema-1",
      "titulo": "Renda e Trabalho",
      "subtitulo": "Quem trabalha, quanto ganha e o que os dados mostram",
      "topicos": [
        "Renda formal e informal",
        "Leitura de gráficos de renda",
        "Planejar com renda variável"
      ],
      "codigos": [
        "EF06MA32",
        "EF07GE08"
      ],
      "competencias": [],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Renda formal",
          "avalia": "reconhecimento da renda formal",
          "retomar": "diferença entre renda formal e informal"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Comparar renda formal e informal",
          "avalia": "comparação entre renda formal e informal",
          "retomar": "características da renda formal e da informal"
        },
        {
          "n": 3,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Reconhecer renda informal",
          "avalia": "reconhecimento de exemplos de renda informal",
          "retomar": "exemplos de renda formal e informal"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Ler um histograma",
          "avalia": "leitura de dados agrupados por faixas",
          "retomar": "leitura de histograma e tabelas de frequência"
        },
        {
          "n": 5,
          "tipo": "order",
          "nivel": "Aplicar",
          "assunto": "Como ler um gráfico estatístico",
          "avalia": "método de leitura de gráficos estatísticos",
          "retomar": "passos para ler um gráfico (título, fonte, eixos, valores)"
        },
        {
          "n": 6,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "O que o rendimento médio mostra",
          "avalia": "análise crítica de dados de rendimento médio",
          "retomar": "o que a média mostra e o que ela esconde"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Avaliar uma afirmação sobre a média",
          "avalia": "avaliação crítica de afirmações sobre o rendimento médio",
          "retomar": "limites da média: ela não mostra a distribuição da renda"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Planejar com renda variável",
          "avalia": "planejamento com renda variável",
          "retomar": "como organizar o dinheiro quando a renda muda de mês para mês"
        }
      ]
    },
    {
      "slug": "s7-tema-2",
      "titulo": "Controle do Dinheiro",
      "subtitulo": "Extrato, fatura e o saldo de cada dia",
      "topicos": [
        "Extrato bancário",
        "Fatura do cartão de crédito",
        "Juros e efeito bola de neve"
      ],
      "codigos": [
        "EF07MA12"
      ],
      "competencias": [],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Siglas do extrato bancário",
          "avalia": "leitura das siglas do extrato bancário",
          "retomar": "siglas do extrato: C (crédito), D (débito), CC e CP"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Saldo anterior, atual e disponível",
          "avalia": "compreensão dos diferentes saldos do extrato",
          "retomar": "diferença entre saldo anterior, atual e disponível"
        },
        {
          "n": 3,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Tarifas bancárias",
          "avalia": "identificação de tarifas bancárias no extrato",
          "retomar": "diferença entre gastos e tarifas bancárias"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Classificar os gastos do extrato",
          "avalia": "classificação e comparação de gastos no extrato",
          "retomar": "gastos essenciais, não essenciais e tarifas"
        },
        {
          "n": 5,
          "tipo": "order",
          "nivel": "Aplicar",
          "assunto": "Como ler uma fatura",
          "avalia": "método para ler e conferir a fatura do cartão",
          "retomar": "partes da fatura do cartão de crédito"
        },
        {
          "n": 6,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Total da fatura e efeito bola de neve",
          "avalia": "cálculo do total da fatura e relação com atrasos",
          "retomar": "composição da fatura (compras, multa e saldo anterior)"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Decidir com base no extrato",
          "avalia": "decisão financeira fundamentada nos dados do extrato",
          "retomar": "separar gastos essenciais, não essenciais e tarifas para decidir"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Plano para usar o cartão sem acumular dívida",
          "avalia": "planejamento do uso do cartão para evitar dívidas",
          "retomar": "como evitar juros, multa e efeito bola de neve na fatura"
        }
      ]
    },
    {
      "slug": "s7-tema-3",
      "titulo": "Compras e Porcentagem",
      "subtitulo": "Cupom, descontos, acréscimos e contas de consumo",
      "topicos": [
        "Cupom fiscal, impostos e taxas",
        "Descontos e acréscimos",
        "Contas de consumo"
      ],
      "codigos": [
        "EF07CI06",
        "EF07MA02"
      ],
      "competencias": [],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Para que serve o cupom fiscal",
          "avalia": "reconhecimento da função do cupom fiscal",
          "retomar": "para que serve o cupom fiscal"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Diferença entre cupom fiscal e nota fiscal",
          "avalia": "diferença entre cupom fiscal e nota fiscal",
          "retomar": "diferença entre cupom fiscal e nota fiscal"
        },
        {
          "n": 3,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Cobranças além do produto",
          "avalia": "distinção entre impostos obrigatórios e cobranças opcionais",
          "retomar": "diferença entre impostos, taxa de serviço e gorjeta"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Variação percentual e variação em reais",
          "avalia": "comparação entre variação percentual e variação em reais",
          "retomar": "calcular a variação em reais a partir da porcentagem"
        },
        {
          "n": 5,
          "tipo": "order",
          "nivel": "Aplicar",
          "assunto": "Calcular um aumento percentual",
          "avalia": "cálculo de um aumento percentual passo a passo",
          "retomar": "cálculo de acréscimos usando 10% (décima parte)"
        },
        {
          "n": 6,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Interpretar a condição de uma promoção",
          "avalia": "interpretação de promoções com condições de pagamento",
          "retomar": "como ler porcentagem e condições em promoções"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Decidir entre desconto à vista e parcelamento",
          "avalia": "decisão de compra considerando desconto percentual",
          "retomar": "comparar pagamento à vista com desconto e parcelamento"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Planejar o pagamento de uma conta com acréscimos",
          "avalia": "planejamento de contas de consumo com acréscimos percentuais",
          "retomar": "calcular acréscimos e planejar o pagamento de contas de consumo"
        }
      ]
    },
    {
      "slug": "s7-tema-4",
      "titulo": "Metas e Gráficos Financeiros",
      "subtitulo": "Planejar o dinheiro e entender o que os dados mostram",
      "topicos": [
        "Metas e planejamento financeiro",
        "Gráfico de setores e porcentagem",
        "Cuidados ao ler tabelas e gráficos"
      ],
      "codigos": [
        "EF07MA02",
        "EF07MA37"
      ],
      "competencias": [],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Metas financeiras",
          "avalia": "reconhecimento de uma meta financeira bem formulada",
          "retomar": "como formular metas (claras, possíveis e com prazo)"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Ler um gráfico de setores",
          "avalia": "relação entre porcentagens e setores de um gráfico",
          "retomar": "como as porcentagens são representadas em um gráfico de setores"
        },
        {
          "n": 3,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Ações de planejamento financeiro",
          "avalia": "reconhecimento de ações de planejamento financeiro",
          "retomar": "o que é um planejamento financeiro eficiente"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Orçamento e gráfico de setores",
          "avalia": "análise do orçamento para ajustar gastos",
          "retomar": "diferença entre gastos essenciais e variáveis ao ajustar o orçamento"
        },
        {
          "n": 5,
          "tipo": "order",
          "nivel": "Aplicar",
          "assunto": "Construir um gráfico de setores",
          "avalia": "construção de um gráfico de setores passo a passo",
          "retomar": "etapas para construir um gráfico de setores"
        },
        {
          "n": 6,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Interpretar um gráfico de setores",
          "avalia": "leitura de um gráfico de setores divulgado pela mídia",
          "retomar": "leitura de gráficos de setores (maior setor, soma 100%)"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Cuidados com tabelas e gráficos",
          "avalia": "avaliação crítica da confiabilidade de um gráfico",
          "retomar": "o que verificar em um gráfico: título, legenda, fonte e confiabilidade"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Plano de orçamento com gráfico",
          "avalia": "elaboração de um orçamento com gráfico de setores",
          "retomar": "montar um orçamento e representá-lo em um gráfico de setores"
        }
      ]
    }
  ],
  "s8": [
    {
      "slug": "culm-cidadania-financeira",
      "titulo": "Cidadania Financeira",
      "subtitulo": "Direitos, deveres e escolhas coletivas",
      "topicos": [
        "Direitos do consumidor",
        "Prestação de contas",
        "Custo total"
      ],
      "codigos": [
        "EF08MA04"
      ],
      "competencias": [
        "7",
        "10"
      ],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Direitos do consumidor",
          "avalia": "reconhecimento de direitos e deveres do consumidor",
          "retomar": "direitos e deveres do consumidor"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Educação financeira e cidadania",
          "avalia": "relação entre uso consciente do dinheiro e participação social",
          "retomar": "relação entre educação financeira e cidadania"
        },
        {
          "n": 3,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Escolhas justas na compra",
          "avalia": "escolhas justas e planejadas nas compras",
          "retomar": "escolhas justas e planejadas nas compras"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Custo total de uma compra",
          "avalia": "comparação do custo total de uma compra",
          "retomar": "comparação do custo total (preço mais custos extras)"
        },
        {
          "n": 5,
          "tipo": "order",
          "nivel": "Aplicar",
          "assunto": "Como reclamar de forma responsável",
          "avalia": "sequência responsável para exercer direitos do consumidor",
          "retomar": "passos para reclamar de um produto com defeito"
        },
        {
          "n": 6,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Transparência e privacidade",
          "avalia": "prestação de contas com respeito à privacidade",
          "retomar": "prestação de contas e transparência no uso do dinheiro coletivo"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Decisão de compra com efeito coletivo",
          "avalia": "avaliação de custo final, prazo e efeito local na decisão de compra",
          "retomar": "avaliação do custo final e do prazo antes de decidir"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Plano de uso responsável do dinheiro coletivo",
          "avalia": "planejamento com comparação, registro e respeito ao grupo",
          "retomar": "planejamento e prestação de contas de um recurso coletivo"
        }
      ]
    },
    {
      "slug": "culm-etica-financeira",
      "titulo": "Ética Financeira",
      "subtitulo": "Honestidade nas trocas e no caixa",
      "topicos": [
        "Transparência",
        "Nota fiscal",
        "Integridade do caixa"
      ],
      "codigos": [
        "EF08MA04"
      ],
      "competencias": [
        "7",
        "10"
      ],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Transparência na venda",
          "avalia": "transparência sobre defeitos na venda",
          "retomar": "diferença entre transparência e omissão"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Honestidade com o troco",
          "avalia": "cálculo do troco e atitude honesta",
          "retomar": "cálculo do troco e honestidade em pequenos valores"
        },
        {
          "n": 3,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Práticas éticas de venda",
          "avalia": "práticas éticas de venda",
          "retomar": "práticas éticas de venda"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Nota fiscal e bem coletivo",
          "avalia": "relação entre conduta econômica e consequências coletivas",
          "retomar": "função social da nota fiscal"
        },
        {
          "n": 5,
          "tipo": "choice",
          "nivel": "Aplicar",
          "assunto": "Conferência do caixa",
          "avalia": "conferência do caixa e conciliação das receitas",
          "retomar": "conferência do caixa e registro da origem das diferenças"
        },
        {
          "n": 6,
          "tipo": "order",
          "nivel": "Analisar",
          "assunto": "Resposta ética a uma reclamação",
          "avalia": "resposta ética e organizada a uma reclamação",
          "retomar": "passos para responder eticamente a um erro de cobrança"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Lucro e transparência",
          "avalia": "equilíbrio entre resultado financeiro e transparência",
          "retomar": "equilíbrio entre lucro e transparência com o cliente"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Protocolo de integridade",
          "avalia": "criação de um protocolo de integridade para o caixa",
          "retomar": "controle de caixa, preços claros e correção de erros"
        }
      ]
    },
    {
      "slug": "culm-seguranca-digital",
      "titulo": "Segurança Digital e Privacidade",
      "subtitulo": "Golpes, dados e cuidado on-line",
      "topicos": [
        "Golpes e phishing",
        "Proteção de dados",
        "Privacidade"
      ],
      "codigos": [],
      "competencias": [
        "5",
        "10"
      ],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Reconhecer phishing",
          "avalia": "reconhecimento de tentativas de phishing",
          "retomar": "reconhecimento de golpes de phishing"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Dados necessários e senha",
          "avalia": "fornecimento só dos dados necessários e proteção de senhas",
          "retomar": "quais dados podem ser informados e quais nunca"
        },
        {
          "n": 3,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Cuidados antes de pagar",
          "avalia": "verificação da loja e do destinatário antes de pagar",
          "retomar": "verificações antes de pagar em loja desconhecida"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Indícios de golpe",
          "avalia": "análise de indícios de golpe sem afirmar certeza sem prova",
          "retomar": "análise de indícios de golpe e verificação por canais oficiais"
        },
        {
          "n": 5,
          "tipo": "order",
          "nivel": "Aplicar",
          "assunto": "Medidas após um golpe",
          "avalia": "reação organizada após um golpe digital",
          "retomar": "medidas de proteção após cair em um golpe"
        },
        {
          "n": 6,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Minimização de dados",
          "avalia": "coleta apenas dos dados necessários, com finalidade clara",
          "retomar": "coleta mínima de dados e finalidade (LGPD)"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Código de segurança",
          "avalia": "proteção de códigos de segurança e verificação pelos canais oficiais",
          "retomar": "nunca compartilhar códigos de segurança e verificar pelos canais oficiais"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Prestação de contas com privacidade",
          "avalia": "plano que equilibra transparência e privacidade",
          "retomar": "equilíbrio entre prestação de contas e privacidade"
        }
      ]
    },
    {
      "slug": "culm-consumo-matematica",
      "titulo": "Consumo Consciente e Matemática",
      "subtitulo": "Promoções, porcentagens e orçamento",
      "topicos": [
        "Publicidade",
        "Porcentagem",
        "Orçamento"
      ],
      "codigos": [
        "EF08MA04"
      ],
      "competencias": [
        "5",
        "7",
        "10"
      ],
      "desafios": [
        {
          "n": 1,
          "tipo": "choice",
          "nivel": "Lembrar",
          "assunto": "Estratégias de publicidade",
          "avalia": "identificação de apelos de urgência e escassez na publicidade",
          "retomar": "identificação de estratégias de publicidade"
        },
        {
          "n": 2,
          "tipo": "choice",
          "nivel": "Compreender",
          "assunto": "Desejo e necessidade",
          "avalia": "diferença entre desejo e necessidade",
          "retomar": "diferença entre desejo e necessidade"
        },
        {
          "n": 3,
          "tipo": "choice",
          "nivel": "Aplicar",
          "assunto": "Cálculo de desconto",
          "avalia": "cálculo de preço final com desconto percentual",
          "retomar": "cálculo de desconto percentual"
        },
        {
          "n": 4,
          "tipo": "choice",
          "nivel": "Analisar",
          "assunto": "Preço histórico e promoção",
          "avalia": "comparação do preço promocional com o preço anterior",
          "retomar": "comparação do desconto anunciado com o preço histórico"
        },
        {
          "n": 5,
          "tipo": "multi",
          "nivel": "Aplicar",
          "assunto": "Prioridades no orçamento",
          "avalia": "priorização de essenciais e controle do orçamento",
          "retomar": "priorização de gastos essenciais e controle do orçamento"
        },
        {
          "n": 6,
          "tipo": "order",
          "nivel": "Analisar",
          "assunto": "Etapas de uma decisão de compra",
          "avalia": "sequência de uma decisão de compra responsável",
          "retomar": "etapas de uma decisão de compra planejada"
        },
        {
          "n": 7,
          "tipo": "choice",
          "nivel": "Avaliar",
          "assunto": "Custo total do parcelamento",
          "avalia": "comparação entre pagar à vista e parcelar",
          "retomar": "comparação do custo total entre à vista e parcelado"
        },
        {
          "n": 8,
          "tipo": "choice",
          "nivel": "Criar",
          "assunto": "Protocolo de consumo consciente",
          "avalia": "protocolo de consumo consciente diante de promoções relâmpago",
          "retomar": "decisão consciente diante de promoções com urgência"
        }
      ]
    }
  ]
};
