# Revisão técnica — 7 de dezembro de 2026

## Conclusão

A arquitetura separa React, geração, formatos e adaptadores, mas o projeto inicial prometia compatibilidade e escrita USB que não estavam implementadas. A versão corrigida expõe essas limitações e evita escrita com protocolo presumido. Não é uma versão final homologada.

## Evidências locais

- Windows detectou `KATANA`, status OK, USB `VID_0582&PID_01D8`, endpoints MIDI KATANA, KATANA CTRL e KATANA DAW CTRL.
- BOSS Tone Studio for KATANA BASS instalado: versão do executável `1.0.0 (23)`.
- O editor oficial conectou e leu seis nomes de canais: Flat Basic, Vintage Growl, Modern Basic, JP Chorus, Classic Bass e Driven Slap. O canal mostrado era B: CH-2 / Classic Bass. Não houve escrita de slots.
- Biblioteca local do editor contém LiveSets. A inspeção de sua representação persistida e das definições instaladas confirmou `formatRev: 0000`, bancos `data[][]`, e blocos hexadecimais `UserPatch%PatchName`, `UserPatch%Knob`, etc.
- O gerador inicial usava outra estrutura, com chaves numéricas avulsas como `UserPatch%Gain`. O teste de serializar e ler pelo próprio codec não comprova compatibilidade oficial.
- O identificador de modelo na instalação oficial é `0000000013`; o candidato SysEx do projeto usa `00000033`. Endereços e comandos de gravação também não foram validados. Transmissão foi retirada do renderer e bloqueada no main.
- O diálogo nativo de exportação do Tone Studio não expôs um campo acionável de forma confiável na automação. Não foi concluída uma exportação pelo diálogo nem uma reimportação oficial. A leitura da biblioteca local não deve ser registrada como esse teste.
- Firmware e versão efetiva do driver ainda não identificados. macOS, M1, M-EFCS e TANK-B não foram testados fisicamente.

## Correções realizadas

1. Adaptadores não informam mais sucesso USB sem transmitir nem liberam protocolos candidatos por checklist. Removidas portas fictícias apresentadas como detecção.
2. Consulta MIDI real, somente leitura, disponível na interface; sem permissão SysEx.
3. Merge Katana acompanha os caminhos aceitos pelo parser, sincroniza listas duplicadas, rejeita divergências e índices fora da faixa, preserva metadados e parâmetros desconhecidos.
4. LiveSets nativos podem ter nomes listados e bytes preservados em backup. Sua conversão para parâmetros do editor e substituição por timbres gerados ficam bloqueadas.
5. Merge TANK-B mantém os demais presets, o banco e o destino selecionado. Exportação permanece experimental.
6. Validação adicional de números, enumerações, modelos e intervalos antes de codificar.
7. Backup adulterado é detectado por hash antes de tentar interpretar JSON. Nomes únicos, filas de escrita e índices atômicos evitam colisões e perda em operações concorrentes. Índices inválidos deixam de ser silenciosamente substituídos por vazios.
8. IPC verifica janela e frame remetentes. Navegação e novas janelas bloqueadas. Permissão SysEx negada.
9. Erros assíncronos ficam visíveis na interface. Estado de slots reinicia ao trocar equipamento. Informações do editor acompanham o equipamento escolhido.
10. CSP de desenvolvimento permite o preâmbulo React Refresh e socket HMR; a compilação de produção mantém a política restrita.
11. Checklist completo exige os cinco campos esperados e versões de SO, editor e firmware. Relato manual não equivale à homologação independente.

## Verificação

`npm.cmd test`: 17 testes passaram. `npm.cmd run build`: tipos e compilação passaram. `git diff --check`: sem erros. Nenhum pacote instalado, firmware atualizado ou preset sobrescrito. Instaladores não gerados. Teste visual completo da versão compilada e testes dos editores/hardware continuam pendentes.

## Trabalho restante para cumprir a proposta

- Implementar codec nativo completo a partir de exemplos reais controlados, respeitando seletores de cor, blocos de efeitos e parâmetros globais. Não mapear PAD, potência e Air Feel como se fossem necessariamente dados de patch sem verificar.
- Comprovar importação de presets gerados pelo Tone Studio, preservação dos demais canais e restauração no amp, com backup anterior.
- Implementar transporte isolado com identificação inequívoca do modelo, seleção explícita de porta, leitura e confirmação de escrita, timeout, desconexão e recuperação.
- Repetir o fluxo completo no MacBook Air M1; registrar versões efetivas e validar os pacotes arm64 e Universal.
- Na etapa 2, obter amostras oficiais TANK-B/M-EFCS e substituir a hipótese de 21 bytes por codec comprovado antes de prometer importação/gravação.

Referência oficial: https://www.boss.info/us/support/by_product/katana-110_bass/ e manual https://static.roland.com/assets/media/pdf/KATANA-BASS_BTS_PC_eng01_W.pdf . A BOSS orienta usar LiveSets do Tone Studio para backup; isso não certifica o formato experimental do TecnoAmp.
