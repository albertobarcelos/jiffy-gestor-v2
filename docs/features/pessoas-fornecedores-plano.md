# Pessoas, fornecedores e etiquetas

Branch: `feat/novo-fluxo-pessoas-fornecedores-clientes`, a partir de `developer`.

O backend já unifica a pessoa. Cliente e fornecedor são papéis. Etiqueta é rótulo do usuário. Este plano é só o Gestor.

## Fora deste plano

- Usuários do Gestor e do PDV (`/usuarios-gestor`, `/usuarios-pdv`).
- Entrada de estoque com fornecedor, vínculo produto-fornecedor e fator de conversão.
- Reescrever a entidade `Cliente` ou a tela `/clientes` para um modelo genérico.

## Regra de arquitetura

O cadastro de Clientes já define o caminho. Cada recurso novo repete essa pilha. A tela não chama a API externa.

```mermaid
flowchart LR
  tela[Tela e hook]
  bff[BFF app/api]
  caso[Caso de uso]
  repo[Repositorio]
  api["/api/v1/pessoas"]
  tela --> bff
  bff --> caso
  caso --> repo
  repo --> api
```

- Domínio: entidade e contrato do repositório. Sem `fetch`.
- Aplicação: schema Zod e caso de uso com `execute`. O caso de uso depende do contrato, não do `ApiClient`.
- Infraestrutura: repositório concreto em `/api/v1/pessoas/...`.
- BFF: confere o token, monta repositório e caso de uso, devolve JSON. Repassa o status da API (409, 404), sem transformar tudo em 500.
- Apresentação: hook com React Query chama só `/api/...` do Gestor. Formulário não decide se a pessoa já existe.

A API reaproveita CPF, CNPJ ou telefone e anexa o papel que falta. Se a pessoa já tem aquele papel, a rota dedicada responde 409. O Gestor mostra o registro devolvido ou o aviso. Não duplica essa regra na tela.

Papel é `CLIENTE`, `FORNECEDOR`, os dois ou nenhum. Etiqueta não é papel. Pode ir em qualquer pessoa.

## 1. Fornecedores

Espelho de Clientes. A rota dedicada não recebe `papeis`.

| Camada | Arquivo |
|---|---|
| Domínio | `src/domain/entities/Fornecedor.ts` |
| Domínio | `src/domain/repositories/IFornecedorRepository.ts` |
| Aplicação | `src/application/dto/CriarFornecedorDTO.ts` e `AtualizarFornecedorDTO.ts` |
| Aplicação | `src/application/use-cases/fornecedores/` criar, buscar, buscar por id, atualizar |
| Infraestrutura | `src/infrastructure/database/repositories/FornecedorRepository.ts` → `/api/v1/pessoas/fornecedores` |
| BFF | `app/api/fornecedores/route.ts` e `app/api/fornecedores/[id]/route.ts` |
| Tela | `src/presentation/hooks/useFornecedores.ts` |
| Tela | `src/presentation/components/features/fornecedores/` lista, novo, editar, visualizar |
| Rota | `app/(erp)/fornecedores/page.tsx`, `novo`, `[id]/editar`, `[id]/visualizar` |

Menu Pessoas, no TopNav e na Sidebar: item Fornecedores em `/fornecedores`. Incluir o prefixo em `ERP_ROUTE_PREFIXES`.

Núcleo igual ao cliente: nome, razão social, nome fantasia, CPF, CNPJ, telefone, e-mail, inscrição estadual, ativo, endereço. `etiquetaIds` opcional no criar e no atualizar.

## 2. Pessoas

Recurso próprio. A listagem de `/pessoas/cadastros` traz `papeis` e `etiquetas`.

| Camada | Arquivo |
|---|---|
| Domínio | `src/domain/entities/PessoaCadastro.ts` e tipo `PapelPessoa` |
| Domínio | `src/domain/repositories/IPessoaCadastroRepository.ts` |
| Aplicação | DTOs com `papeis` opcional e `etiquetaIds` opcional |
| Aplicação | casos de uso em `src/application/use-cases/pessoas/` |
| Infraestrutura | repositório → `/api/v1/pessoas/cadastros` |
| BFF | `app/api/pessoas/cadastros/route.ts` e `[id]/route.ts` |
| Tela | `src/presentation/hooks/usePessoasCadastro.ts` |
| Tela | `src/presentation/components/features/pessoas/` |
| Rota | `app/(erp)/pessoas/page.tsx` e formulário novo/editar |

Filtros da lista: texto, ativo, `papel`, `semPapel`, `etiquetaId`. A coluna de papéis mostra Cliente, Fornecedor, os dois ou nenhum.

Criar sem `papeis` grava a pessoa sem papel. Criar com um ou os dois papéis usa o mesmo `POST`. Papel não se troca no `PATCH`. Quem já tem os dois papéis aparece nas duas listas dedicadas com o mesmo id.

Menu Pessoas: item Pessoas em `/pessoas`, além de Clientes e Fornecedores. Prefixo `/pessoas` no shell ERP.

## 3. Etiquetas

Catálogo da empresa. Não entra como item de menu. Abre na tela de Pessoas.

| Camada | Arquivo |
|---|---|
| Domínio | `src/domain/entities/EtiquetaPessoa.ts` e `IEtiquetaPessoaRepository.ts` |
| Aplicação | DTO com nome obrigatório, até 80 caracteres |
| Aplicação | criar, listar, atualizar, excluir |
| Infraestrutura | repositório → `/api/v1/pessoas/etiquetas` |
| BFF | `app/api/pessoas/etiquetas/route.ts` e `[id]/route.ts` |
| Tela | seletor reutilizável e painel para criar, renomear e apagar |

O seletor entra no formulário de Pessoas, Fornecedores e Clientes. Em Clientes, `etiquetaIds` é campo opcional nos DTOs e no repositório que já existem. A entidade `Cliente` e o fluxo de entrega não mudam.

## 4. Testes

Unitários da regra que é nossa, sem HTTP:

- schema de fornecedor e de pessoa rejeita nome vazio e aceita `papeis` vazio;
- `PapelPessoa` só tem `CLIENTE` e `FORNECEDOR`;
- mapper do JSON de cadastro preenche `papeis: []` quando a API omite o campo;
- etiqueta recusa nome em branco.

O reaproveitamento de documento fica na API. O teste do Gestor não simula essa decisão.

## 5. Fases

Cada fase termina com o recurso utilizável na camada que ela cobre. A seguinte não começa antes da anterior estar no código.

### Fase 1 — Fornecedores até o BFF

Entidade, contrato, schemas, casos de uso, repositório e rotas `app/api/fornecedores`. Sem tela. O 409 da API passa no status da resposta.

### Fase 2 — Telas de Fornecedores

Lista, criar, editar e visualizar em `/fornecedores`. Item no menu Pessoas (TopNav e Sidebar) e prefixo no shell ERP.

### Fase 3 — Etiquetas

Entidade, casos de uso, repositório, BFF `/api/pessoas/etiquetas` e o painel de criar, renomear e apagar. Ainda sem seletor nos formulários de pessoa.

### Fase 4 — Pessoas

Cadastro unificado com `papeis`, filtros e telas em `/pessoas`. Item no menu Pessoas.

### Fase 5 — Etiqueta nos formulários

Seletor reutilizável em Pessoas, Fornecedores e Clientes, enviando `etiquetaIds`. Em Clientes é só campo opcional no payload que já existe.

### Fase 6 — Testes e verificação

Testes unitários dos schemas e do mapper de papéis. No navegador: criar fornecedor, criar pessoa sem papel, anexar etiqueta e criar cliente com o mesmo telefone de um fornecedor, vendo o mesmo registro com os dois papéis.

## 6. O que não fazer

- Não criar caso de uso que chame `ApiClient`.
- Não colocar `papeis` no `POST` de `/api/fornecedores` nem de `/api/clientes`.
- Não unificar Cliente e Fornecedor numa entidade só nesta branch.
- Não alterar usuários, estoque ou cardápio.
