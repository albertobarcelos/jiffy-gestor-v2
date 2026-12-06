# Fredy — casco Android

App **Kotlin**. Abre o Gestor em `/pedidos/empresas?gestor` e imprime o mesmo `PrintJob` na térmica de rede (`tcp://IP:9100`) ou na impressora interna Sunmi (`sunmi://inner`). Não embute o Next. Não fala com `127.0.0.1:38471`.

User-Agent: `Fredy/` + `FredyAndroid/`. Sem aba WhatsApp.

## Abrir no Android Studio

1. Android Studio → Open → `apps/fredy-android`.
2. JDK 17, SDK 35.
3. URL do Gestor: **debug** → `https://gestor.homologacao.jiffy.run`; **release** → `https://app.jiffy.run`. Sobrescreve com `-PgestorUrl=` ou `gestorUrl` em `local.properties`.

Emulador com Gestor local (porta 5550 no PC):

```
-PgestorUrl=http://10.0.2.2:5550
```

ou em `local.properties`:

```
gestorUrl=http://10.0.2.2:5550
```

4. Run. O quadro é o frontend que já existe. Em Configurações: impressora do aparelho (Sunmi) ou IP e porta 9100.

## Impressão

O Gestor chama `window.FredyAndroid.imprimirJob(json, callbackId)`. O Kotlin renderiza ESC/POS e envia: TCP no IP/porta do vínculo, ou PrinterX na InnerPrinter quando o vínculo é `sunmi://inner`. Térmica de rede precisa estar na mesma LAN. A interna só imprime neste aparelho.
