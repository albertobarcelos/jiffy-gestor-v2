# Fredy — versão e como publicar a próxima

O Fredy é o casco Android. O quadro de pedidos é o site do Gestor, aberto por cima. Os dois atualizam separados.

## Versão atual

| | |
|---|---|
| Nome | 0.2.0 |
| Código | 2 |
| Onde está | `app/build.gradle.kts` (`versionName` e `versionCode`) |
| Debug | https://gestor.homologacao.jiffy.run |
| Release | https://app.jiffy.run |

O código 2 é esta leva: impressão na térmica interna Sunmi (`sunmi://inner`) além do TCP de rede.

## O que sobe sem APK

Texto, lista, regra de impressão montada no Gestor e qualquer tela. Deploy de homologação ou produção. O aparelho pega na próxima abertura do site. Não muda `versionCode`.

## O que exige APK novo

Impressão nativa, permissão, som, notificação, WebView e qualquer método novo em `FredyAndroid`. Aí o código sobe.

## Próxima versão

1. Mudar só o casco em `apps/fredy-android`.
2. Em `app/build.gradle.kts`, somar 1 em `versionCode`. Ajustar `versionName` (`0.1.1` para correção, `0.2.0` quando a ponte com o site mudar).
3. Escrever uma linha na tabela de histórico abaixo.
4. Gerar o APK de release. O arquivo sai `fredy-{versionName}.apk` (ex.: `fredy-0.1.0.apk`). Debug continua só para teste, apontando para homologação (`fredy-0.1.0-debug.apk`).
5. Instalar por cima do app que já está no aparelho. Não desinstalar: isso apaga a permissão Dispositivos por perto.
6. O site que passou a depender de função nova do casco precisa dizer para atualizar o Fredy, em vez de falhar calado.

Cada ambiente oferece o APK do próprio ambiente. Homologação não manda o release de produção, e o contrário também.

O aviso automático na abertura (o app compara o `versionCode` com o publicado no Gestor) ainda não está feito. Até lá, a instalação da versão nova é manual, por cima.

## Histórico

| Código | Nome | O que entrou |
|---|---|---|
| 1 | 0.1.0 | Impressão TCP, Dispositivos por perto, som a cada 6 segundos, pop-up mudo por cerca de 6 segundos, escuta em segundo plano |
| 2 | 0.2.0 | Impressora do aparelho Sunmi (InnerPrinter / PrinterX) além de TCP 9100 |
