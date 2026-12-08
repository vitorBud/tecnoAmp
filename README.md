# TecnoAmp Bass Studio

Protótipo desktop em português, feito com TypeScript, React e Electron, para Windows e macOS (incluindo Apple Silicon). **Ainda não gera presets com compatibilidade oficial comprovada. Não está pronto para uso de produção ou homologado no Mac M1.**

## O que funciona

- Gerador compartilhado de sugestões de timbres e editor de parâmetros.
- Exportação experimental de `.tsl`, `.tkb` e JSON TecnoAmp. Esses arquivos não devem ser tratados como formatos oficiais homologados.
- Leitura de nomes e preservação do conteúdo original de LiveSets nativos Katana (`data[][]`, blocos hexadecimais). A edição desses blocos ainda não está implementada.
- Substituição de posição em arquivos experimentais, com preservação dos demais patches e metadados. A posição no LiveSet não equivale ao canal físico do amp.
- Backups de arquivos com SHA-256; restauração devolve um arquivo. A restauração no equipamento depende do editor oficial.
- Consulta de saídas MIDI em **Adaptadores SO & USB**, somente leitura. Detectar uma porta não comprova o modelo nem homologa escrita.
- Persistência serializada e gravação atômica dos índices de backup e da matriz de homologação.

## Integração com hardware

**Aplicar via USB permanece bloqueado nos dois equipamentos e em todos os sistemas.** O transporte com confirmação de resposta e os protocolos específicos ainda precisam ser implementados e validados. Marcar um checklist não libera envio. Os antigos quadros SysEx são candidatos de inspeção e não devem ser enviados ao hardware.

O codec TANK-B de 21 bytes é experimental, derivado de uma hipótese sobre a família Tank. Sua compatibilidade com o TANK-B e M-EFCS não foi comprovada.

Consulte [a revisão técnica](docs/PROJECT_REVIEW.md) e [a matriz de testes](docs/TEST_MATRIX.md).

## Comandos

As dependências já estavam presentes neste PC. Nenhuma instalação foi realizada durante a revisão. Use `npm.cmd` no PowerShell se a política bloquear `npm.ps1`. No macOS, use `npm`.

| Comando | Para que serve |
|---|---|
| `npm.cmd ci` | Instala exatamente as dependências do lockfile; instalação fica com você. |
| `npm.cmd run typecheck` | Verifica os tipos do React, Electron e código compartilhado. |
| `npm.cmd test` | Executa testes automatizados; não homologa editores ou hardware. |
| `npm.cmd run dev` | Inicia Vite e Electron. Reinicie esse comando após alterações no processo principal ou preload. |
| `npm.cmd run build` | Compila e verifica os tipos para produção. |
| `npm.cmd run pack:win` | Gera instaladores Windows x64; pode baixar ferramentas de empacotamento. |
| `npm run pack:mac:arm64` | Executar no Mac: gera pacote Apple Silicon; não comprova compatibilidade M1. |
| `npm run pack:mac` | Executar no Mac: gera pacote Universal Intel + Apple Silicon. |

O desenvolvimento ainda não recompila automaticamente o processo principal. Pacotes macOS ainda precisam de validação, assinatura e notarização para distribuição pública.

## Validação necessária

Primeiro Windows com Katana, depois macOS M1: gerar, exportar, importar no editor oficial, gravar em canal escolhido e restaurar o backup no hardware. Registrar versões reais do sistema, editor, driver e firmware. Nenhum desses passos de homologação pode ser substituído por testes unitários ou uma caixa de seleção.
