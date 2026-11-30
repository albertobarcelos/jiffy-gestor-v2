# Estudo: agendamento de pedidos (delivery público) — branches antigas

Data do levantamento: 2026-11-30.  
Objetivo: registrar o que existia nas branches de agendamento (frontend + backend), como o fluxo funcionava, e servir de base para um plano futuro de **recriação a partir de `developer` / `dev`** — sem cherry-pick cego.

> Este documento é só análise. Não descreve implementação nova.

---

## 1. Branches encontradas

### Frontend — `jiffy-gestor-v2`

| Branch | Último commit relevante | vs `developer` (aprox.) | Uso |
|--------|-------------------------|-------------------------|-----|
| **`feat/agendar-pedido-gestor`** | `33e8c577` — 2026-08-12 — limite de pedidos por horário | **~575 behind / 32 ahead** | **Fonte principal** |
| **`feat/agendar-pedido-gestor-bkp`** | `9330df3f` — 2026-07-20 — merge delivery-publico | **~668 behind / 4 ahead** | Snapshot antigo; **não** usar para portar |
| Remotes | `origin/feat/agendar-pedido-gestor` (= local) | | |

A branch `feat` está ~121 commits à frente do `bkp` (limite por slot, UI de config, modal “Quando?”, campo no gestor, etc.). O backup é só histórico.

Outras branches com “delivery” / “agenda” **não** são o núcleo deste fluxo (ex.: `feat/delivery-publico`, hub de funcionamento, peça também). Há também commits de **agenda de funcionamento** em outras linhas — conceito distinto (ver §6).

### Backend — `jiffy-backend`

| Branch | Último commit relevante | vs `origin/dev` (aprox.) | Uso |
|--------|-------------------------|--------------------------|-----|
| **`feat/agendar-pedido`** | `9c8ce526` — 2026-08-12 — limite por horário | **~155 behind / 7 ahead** | **Fonte principal** |
| Remote | `origin/feat/agendar-pedido` (= local) | | |

Base atual do backend: **`dev`** / `origin/dev` (não `developer`).

Commits de feature (sem contar merges), em ordem aproximada:

1. Schema + endpoints públicos de slots + fuso da empresa  
2. Reorganização conforme arquitetura Jiffy  
3. `maxPedidosPorSlot` (limite de pedidos por horário)

---

## 2. O que foi implementado (escopo)

Nas branches acima o agendamento estava **ponta a ponta**:

| Área | Situação na branch feat |
|------|-------------------------|
| Cardápio / delivery **público** | Tipo imediato vs agendado → step “Quando?” → POST com `modoTempo` / slots |
| Config no Hub (Gestor) | Tela de agendamento: turnos, lead time, intervalo, dias de antecedência, limite/slot |
| Novo pedido **gestor** | Campo “Quando?” + payload com timing |
| Kanban | Badge / previsão “agendado” com janela de horário |
| Design do cardápio público | Misturado na mesma branch front (layouts etc.) — **não** é o núcleo do agendamento |

Doc de produto que existia na branch backend: `docs/AGENDAMENTO-PEDIDO-DELIVERY.md` (fases marcadas como feitas; em parte desatualizada vs tip que já tinha limite/slot).

---

## 3. Fluxo ponta a ponta (resumo)

```
Loja pública (slug)
  → (opcional) GET horário-funcionamento → aberto/fechado + turnos
Checkout
  → Recebimento: entrega | retirada
  → Tempo: imediato | agendado
  → GET disponibilidade/{slug}?tipoEntrega=&data=YYYY-MM-DD
       → slots (lead time + capacidade maxPedidosPorSlot)
  → Se agendado: modal "Quando?" (datas + chips de slot)
  → POST pedidos/publico { modoTempo, slotInicio?, slotFim? }
Backend
  → Valida loja / grade / lead / antecedência / vaga no slot
  → Persiste em venda_delivery: pedidoAgendado, slotInicio, slotFim, previsaoEntregaEm
Kanban / Gestor
  → Exibe janela "Agendado HH:mm–HH:mm"
```

### Regras principais

- **Imediato** só se a loja estiver aberta nos turnos (timezone da empresa); senão erro do tipo “loja fechada — só agendado”.
- Sem turnos cadastrados: comportamento legado (imediato aceito).
- **Agendado**: slot precisa existir na grade gerada; `previsaoEntregaEm = slotInicio`.
- Capacidade: `maxPedidosPorSlot` null = sem limite; conta pedidos agendados ativos no mesmo `slotInicio`.

---

## 4. Contratos / API (na branch backend)

Prefixo típico: `/api/v1/delivery/...`  
BFF Next (branch front): `/api/public/delivery/...` e `/api/delivery/empresas/me/agendamento`.

### Públicos

| Método | Path | Função |
|--------|------|--------|
| `GET` | `/disponibilidade/:slug` | Slots do dia (`tipoEntrega`, `data` opcional) |
| `GET` | `/horario-funcionamento/:slug` | Turnos + `abertaAgora` (exibição) |
| `POST` | `/pedidos/publico` | Extensão: `modoTempo` = `imediato` \| `agendado`; se agendado, `slotInicio` (ISO), `slotFim` opcional |

Resposta de disponibilidade (campos centrais): `timezone`, `abertaAgora`, `permiteImediato`, `aceitaAgendamento`, `intervaloSlotMinutos` (15\|30), `leadTimeMinutos`, `diasAntecedenciaMax`, `slots[{inicio,fim,label}]`.

Erros tipados (exemplos): `LOJA_FECHADA_SOMENTE_AGENDADO`, `SLOT_INVALIDO`, `SLOT_ANTES_DO_LEAD_TIME`, `AGENDAMENTO_DESABILITADO`, `SLOT_LOTADO`.

### Gestor (JWT)

| Método | Path | Função |
|--------|------|--------|
| `GET` / `PUT` | `/empresas/me/agendamento` | Config: fuso, aceita agendamento, intervalo, lead, dias, `maxPedidosPorSlot`, turnos |
| `POST` | `/pedidos` | Mesmos campos de timing no pedido gestor |

PUT de agendamento substituía turnos de forma atômica (`replaceAll`).

### Persistência (migrations na branch — **não** estão no `dev` atual)

- `20260716184116_adiciona_agendamento_pedido_delivery` — colunas em `venda_delivery` + params + `horario_funcionamento_delivery`
- `20260812140500_adiciona_max_pedidos_por_slot` — `max_pedidos_por_slot`

No `dev` atual existe outro modelo: **`funcionamento_delivery` / dias / intervalos** (agenda de aberto/fechado), criado depois — ver §6.

---

## 5. Telas e arquivos-chave (referência nas branches)

### Gestor / Hub

- Rota: `/configuracoes/empresa-delivery/agendamento`
- UI: toggle aceitar agendamento; fuso; intervalo 15/30; lead time; dias 1–7; limite pedidos/horário; grade de turnos; preview de slots
- Novo pedido: campo “Agora” vs “Agendar”
- Kanban: kind / display `agendado`

### Backend (`feat/agendar-pedido`) — exemplos

- `GeradorSlotsDelivery`, `ValidarPedidoTempoDelivery`, `ValidarTurnosHorarioDelivery`
- Use cases em `application/use-cases/agendamento/*`
- Controllers de agendamento / disponibilidade / horário público
- `CreatePedidoDeliveryUseCase` (timing + `SLOT_LOTADO`)
- Contagem de agendados por slot no repositório de vendas externas

### Frontend (`feat/agendar-pedido-gestor`) — exemplos

- BFF: `disponibilidade/[slug]`, `horario-funcionamento/[slug]`, `empresas/me/agendamento`
- Checkout público: tipo entrega, modal “Quando?”, mappers de pedido público
- Config: `AgendamentoDeliveryConfigScreen`, hooks de config / disponibilidade pública
- Gestor: `PedidoQuandoDeliveryField`
- Kanban: helpers de display de card delivery

> Paths exatos na branch antiga; no `developer` atual o cardápio público migrou para `apps/jiffy-cardapio/` e vários BFFs dessa feat **não existem**.

---

## 6. Dois conceitos que não devem ser misturados

| | **Agenda / funcionamento da loja** | **Agendar pedido (horário futuro)** |
|--|------------------------------------|--------------------------------------|
| Pergunta | A loja está aberta **agora**? | Cliente/operador marca entrega/retirada num **slot futuro** |
| Branch antiga | Turnos em `horario_funcionamento_delivery` (+ GET público) | Mesmos turnos → gerador de slots → `modoTempo=agendado` |
| `dev` / `developer` hoje | Módulo **`funcionamento`** (agenda, automação, abrir/fechar manual) | **Não portado**; no cardápio as opções “\* agendada” aparecem **comentadas / TODO** |

Na feat antiga os turnos cumpriam **dois papéis** (horário da loja + grade de slots). No código atual a agenda de funcionamento foi redesenhada; o agendamento de pedido **não veio junto**.

---

## 7. Estado atual vs branches (por que não mergear direto)

1. **Drift enorme** — front centenas de commits atrás; back ~155 atrás de `dev`.
2. **Cardápio mudou de lugar** — feat no app do gestor; hoje `apps/jiffy-cardapio/`.
3. **Schema divergente** — `funcionamento_*` no `dev` vs `horario_funcionamento_delivery` + colunas de slot na feat. Cherry-pick de migration antiga colide com o modelo novo.
4. **Create público no `dev`** — bloqueia loja fechada via funcionamento; **sem** caminho “fora do horário só com agendamento”.
5. **UI atual** — shell de `modoTempo` pode existir, mas agendamento está **desligado de propósito**.
6. **bkp** — incompleto (sem limite/slot e merges posteriores); não usar como fonte.

---

## 8. Direção sugerida para o plano futuro (só orientação)

Recriar **a partir de `developer` + `dev`**, não mergear as branches antigas:

1. Definir produto: agendamento no público, no gestor, ou ambos; relação com `funcionamento` atual.
2. Modelar slots em cima da **agenda de funcionamento atual** (fonte de “aberto agora” / turnos).
3. Novas colunas / API de pedido agendado em `venda_delivery` (ou equivalente atual).
4. Endpoints de disponibilidade + validação no create (público e/ou gestor).
5. UI no `jiffy-cardapio` + config no hub + Kanban.
6. Capacidade por slot (`maxPedidosPorSlot`) como fase explícita.
7. Testes de fuso, virada de dia, loja fechada + só agendado, slot lotado.

Usar as branches `feat/agendar-pedido-gestor` e `feat/agendar-pedido` como **especificação viva** (comportamento, contratos, UX), não como patch a aplicar.

---

## 9. Checklist rápido para o plano de recriação

- [ ] Decidir escopo MVP (público / gestor / Kanban / limite por slot)
- [ ] Mapear `funcionamento` atual ↔ regras de “aberto agora” e grade
- [ ] Contratar API de disponibilidade + campos no create
- [ ] Migration alinhada ao schema atual (sem reaplicar migrations da feat antiga)
- [ ] UI cardápio (`apps/jiffy-cardapio`)
- [ ] UI config hub
- [ ] Pedido gestor + exibição Kanban
- [ ] Testes de fuso (empresa) e capacidade de slot
- [ ] Documentar códigos de erro e mensagens ao cliente

---

## Referência rápida de nomes

| Repo | Branch |
|------|--------|
| `jiffy-gestor-v2` | `feat/agendar-pedido-gestor` (principal), `feat/agendar-pedido-gestor-bkp` (histórico) |
| `jiffy-backend` | `feat/agendar-pedido` |
