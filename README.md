# Loterias

Aplicativo web estático, feito primeiro para o celular e instalável como PWA, com os resultados, a análise e um gerador de jogos de oito loterias da CAIXA: Mega-Sena, Lotofácil, Quina, +Milionária, Lotomania, Timemania, Dupla Sena e Super Sete.

> Estatísticas históricas não preveem sorteios e não aumentam a chance de ganhar. Toda combinação tem a mesma probabilidade.

## Telas

- **Resultados:** último concurso e os anteriores.
- **Análise:** números mais sorteados e mais atrasados, ímpares, soma e repetição, sempre com todos os concursos.
- **Gerar:** de 1 a 10 jogos que seguem o padrão do histórico, com cópia de um ou de todos.

## De onde vêm os resultados

O próprio aplicativo busca os resultados na API do Portal Loterias da CAIXA (`servicebus3.caixa.gov.br`) e guarda tudo no aparelho, em IndexedDB. Não há servidor nem dados no repositório.

- Na primeira vez que uma loteria é aberta, baixa a planilha completa. Esse passo precisa de internet.
- Depois, ao abrir ou ao tocar em **Atualizar**, busca só os concursos que faltam. Se faltarem mais de dez, baixa a planilha de novo.
- Se a CAIXA não responder, tenta mais algumas vezes e avisa até qual concurso os dados vão.

A API não tem documentação pública conhecida e pode mudar sem aviso. O endereço está em `src/lib/caixa.ts` e a leitura da planilha em `src/lib/sheet.ts`.

## Organização

- `src/lib/games.ts`: regras e cor de cada loteria.
- `src/lib/analysis.ts` e `src/lib/generator.ts`: estatísticas e gerador, iguais para todas.
- `src/screens/`: as três telas.

O Time do Coração da Timemania aparece nos resultados, mas não na análise nem no gerador. Ele é sorteado, sem relação com o desempenho em campo, e a planilha da CAIXA traz nomes sem o estado ou com letras trocadas em vários concursos.

## Desenvolvimento

Requer Node.js 22 ou versão compatível.

```bash
npm ci
npm run dev
```

Validação completa:

```bash
npm test
npm run lint
npm run build
```

## Publicação

O workflow `.github/workflows/deploy-pages.yml` publica no GitHub Pages a cada push em `main`. O caminho padrão é `/megasena/`; para mudar, ajuste `VITE_BASE_PATH` no build.

Ao trocar um ícone, use um nome versionado novo e atualize `index.html`, `manifest.webmanifest` e `sw.js`, porque o iOS pode manter ícones antigos em cache.

A fonte Onest é distribuída sob a licença SIL OFL, incluída em `public/fonts/LICENSE-Onest.txt`.
