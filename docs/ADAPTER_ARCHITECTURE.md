# Arquitetura

- `src/shared`: tipos, gerador de sugestões, formatos experimentais e leitura de nomes de LiveSets Katana nativos; sem APIs de SO.
- `src/main/adapters/platform`: caminhos e orientações específicos de Windows e macOS.
- `src/main/adapters/usb`: contrato futuro de transporte; os dois adaptadores bloqueiam escrita enquanto protocolo e transporte não forem implementados e homologados.
- `src/renderer/utils/webMidiBridge.ts`: descoberta MIDI somente leitura, isolada da interface; não envia SysEx.
- `src/main/services`: backup SHA-256, filas de transações e persistência JSON atômica.
- `src/main/ipc`: ponte do renderer, limitada à janela principal e seu frame principal.
- `src/renderer`: interface React compartilhada em português.

O formato JSON TecnoAmp e o binário TANK-B de 21 bytes são experimentais. O codec Katana antigo não corresponde aos blocos nativos do Tone Studio. A representação oficial nativa reconhecida usa `data[][]` e blocos de strings hexadecimais. Blocos desconhecidos são preservados, não convertidos por suposição.

O checklist registra declarações de teste; não é autoridade para liberar escrita. Não há garantia multiplataforma até testar o fluxo físico em cada sistema. Consulte [PROJECT_REVIEW.md](PROJECT_REVIEW.md).
