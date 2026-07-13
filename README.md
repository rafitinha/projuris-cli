# Projuris CLI — clonagem de propriedades via SOAP

Artefato de teste em Node.js 22+ e TypeScript. Implementa consultas e inclusões para requisitantes, executores, aprovadores, canceladores e gestores.

## Endpoints

A aplicação seleciona `PROJURIS_BASE_URL_HML`/`PROJURIS_TOKEN_HML` ou `PROJURIS_BASE_URL_PRD`/`PROJURIS_TOKEN_PRD` conforme o ambiente escolhido, e deriva os endpoints:

- `TipoReqRequisitantesWS`
- `LtTipoRequisicaoWS`
- `TipoReqExecutoresWS`
- `TipoReqAprovadoresWS`
- `TipoReqCanceladoresWS`
- `TipoReqGestoresWS`

## Instalação

```bash
npm install
cp .env.example .env
# Edite .env e informe o token/ambiente correto
npm run build
npm test
npm run dev
```

## Paginação confirmada

Todas as consultas de permissões enviam `<start>`. O primeiro request usa 0 e os próximos usam 50, 100, 150 etc. O atributo `total` da primeira resposta controla quando a paginação termina. O artefato usa tamanho 50 por padrão, configurável por `PROJURIS_PAGE_SIZE`.

## Regras implementadas

- Usa sempre `<filtro>`, nunca `<filter>`.
- Requisitante usa o operador de exclusão `!%`, conforme o request fornecido.
- Demais permissões usam `<>`, serializado corretamente como `&lt;&gt;` dentro do XML.
- SOAP Fault `Consulta não retornou registros.` é convertido em lista vazia nas consultas.
- Outros SOAP Faults interrompem a operação e preservam `faultcode`, `faultstring` e `detail`.
- Uma inclusão só é aceita quando a resposta contém o ID da relação e confirma o tipo de requisição e usuário de destino.
- O token é mascarado no modo debug.
- As inclusões são sequenciais e o resultado informa sucesso/erro por item.
- O plano e a execução são separados: a CLI exibe a matriz antes de alterar dados.

## Atenções para o teste

1. Teste primeiro em homologação com um usuário de destino descartável.
2. A API não demonstrou transação/rollback. Uma execução pode terminar parcialmente.
3. Antes de repetir um clone parcial, confira duplicidades no destino.
4. O artefato usa o `total` e avança de 50 em 50, mesmo que o campo `limit` da resposta mostre outro valor.
5. O endpoint de executores forneceu somente exemplo de Fault, então o nome da tag de sucesso foi inferido como `tipo-req-executores-response`, seguindo o padrão dos demais.
6. Não foi fornecida resposta de inclusão de executores; a validação foi implementada com o mesmo padrão das demais inclusões.

## Uso programático

```typescript
import { createServices } from './src/factory.js';

const { cloneService } = createServices('HML');
const plan = await cloneService.createPlan(
  { id: '2249', name: 'Usuário Origem' },
  { id: '2477', name: 'Usuário Destino' }
);

console.table(plan.rows);
// Somente após confirmação:
const result = await cloneService.execute(plan);
console.log(result);
```
