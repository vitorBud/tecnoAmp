# Matriz de homologação

Estado em 7 de dezembro de 2026. V1 multiplataforma: **pendente**.

| Alvo | Detecção | Editor | Firmware / driver | Geração e exportação oficiais | Importação oficial | Escrita de slot | Restauração no hardware | USB TecnoAmp |
|---|---|---|---|---|---|---|---|---|
| Katana / Windows deste PC | KATANA OK; USB VID_0582 PID_01D8 | Tone Studio for KATANA BASS 1.0.0 (23), conectado e nomes lidos | Não identificados | Pendente; apenas experimental | Pendente | Pendente | Pendente | Bloqueado |
| Katana / macOS M1 | Não testado | Não testado | Não identificados | Pendente | Pendente | Pendente | Pendente | Bloqueado |
| Katana / macOS Intel | Não testado | Não testado | Não identificados | Pendente | Pendente | Pendente | Pendente | Bloqueado |
| TANK-B / Windows | Não testado | M-EFCS não testado | Não identificados | Pendente | Pendente | Pendente | Pendente | Bloqueado |
| TANK-B / macOS | Não testado | M-EFCS não testado | Não identificados | Pendente | Pendente | Pendente | Pendente | Bloqueado |

A detecção e a leitura pelo editor oficial não comprovam comunicação direta do TecnoAmp. Os testes automatizados e o build estão documentados em [PROJECT_REVIEW.md](PROJECT_REVIEW.md).

Para homologar: registrar versão exata do sistema, editor, driver e firmware; gerar e exportar arquivo nativo; importar no editor; criar backup de todos os canais; escrever no canal escolhido; confirmar os demais; restaurar e conferir o backup no amp. Repetir no M1 depois do Windows. Identificação de firmware deve seguir o guia oficial correspondente, sem presumir combinações de botões ou LEDs.
