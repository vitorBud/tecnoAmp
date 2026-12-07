# TecnoAmp Bass Studio

Aplicativo desktop em **português (pt-BR)** para **Windows 10/11** e **macOS (Universal, com suporte nativo a Apple Silicon / MacBook Air M1)**, desenvolvido com **TypeScript**, **React** e **Electron**.

## Objetivos e Etapas do Projeto

1. **Etapa 1 — BOSS KATANA-110 BASS (prioridade atual)**
   - Gera presets reais no formato **`.tsl`** compatível com o **BOSS Tone Studio for KATANA BASS**.
   - Permite importar LiveSets `.tsl` existentes, substituir um slot específico (`CH1`–`CH6` / `PANEL`) preservando os demais slots, criar snapshots de backup com verificação **SHA-256** e restaurar backups com segurança.
   - Deve ser testado primeiro no **Windows 10/11** e validado com o mesmo fluxo no **macOS (Apple Silicon M1)** antes de considerar a primeira versão multiplataforma pronta.
2. **Etapa 2 — M-VAVE TANK-B**
   - Compartilha a mesma interface React, o gerador de timbres e a abstração de presets.
   - Implementa os parâmetros do TANK-B (9 pré-amps, Noise Gate, Compressor, EQ 3 bandas, Modulação, Delay, Reverb, 8 slots de IR Cab, cor RGB do footswitch e 36 slots `1A`–`9D`) e exportação binária de **21 bytes** (`.tkb`) / pacote JSON para validação com o editor **M-EFCS**.

## Regra do Botão "Aplicar via USB"

- O botão **"Aplicar via USB"** nasce **desabilitado por padrão** para cada combinação de **Equipamento + Sistema Operacional** (`Windows 10/11`, `macOS Apple Silicon`, `macOS Intel`).
- Enquanto a comunicação USB direta estiver pendente em um sistema, o aplicativo mantém o **fluxo seguro por arquivo** com o **BOSS Tone Studio** (`.tsl`) ou **M-EFCS** (`.tkb`/`.json`).
- A habilitação acontece apenas na aba **3. Homologação & Testes**, depois que você validar a comunicação USB real naquele sistema operacional.

## Arquitetura Isolada

- `src/shared/` — Código 100% independente de sistema operacional:
  - `types/` — Contratos de domínio e IPC.
  - `generator/toneGenerator.ts` — Gerador inteligente de timbres de contrabaixo (8 arquétipos + compensação para 4/5/6 cordas, captação ativa/passiva e técnica dedos/palheta/slap).
  - `formats/katana-bass/tslCodec.ts` e `sysexCodec.ts` — Codec `.tsl` e codificador Roland SysEx DT1 com checksum 7-bit.
  - `formats/tank-b/tankBCodec.ts` — Codec binário de 21 bytes e pacote JSON da Etapa 2.
  - `validation/validationMatrix.ts` — Matriz de homologação e exportador de relatório Markdown.
- `src/main/adapters/` — Adaptadores isolados por SO e hardware:
  - `platform/WindowsPlatformAdapter.ts` e `MacOSPlatformAdapter.ts` — Pastas padrão, arquitetura (`arm64`/`x64`), instruções de driver e integração com Explorer/Finder.
  - `usb/KatanaUsbAdapter.ts` e `TankBUsbAdapter.ts` — Trava de segurança por SO e preparação de pacotes USB/MIDI.
- `src/renderer/` — Interface React única compartilhada entre Windows e macOS.

## Comandos do Projeto (para você executar)

> **Pré-requisito:** Node.js 20+ (ou 22+/25+) e npm instalados no Windows e no MacBook Air M1.

1. **Instalar as dependências do projeto (React, TypeScript, Electron, Vite, Vitest):**
   ```bash
   npm install
   ```
   *Para que serve:* baixa e instala todas as bibliotecas declaradas no `package.json` dentro de `node_modules/`. No Apple Silicon (M1), o Electron baixa automaticamente o binário nativo `darwin-arm64`.

2. **Verificar tipos TypeScript (sem gerar arquivos):**
   ```bash
   npm run typecheck
   ```
   *Para que serve:* valida estaticamente todos os arquivos `.ts` e `.tsx` (processo principal, preload, código compartilhado e interface React).

3. **Rodar os testes automatizados:**
   ```bash
   npm test
   ```
   *Para que serve:* executa a suíte **Vitest** (`tests/*.test.ts`) cobrindo geração de presets, `.tsl`, merge de slot, checksum SysEx Roland, codec binário de 21 bytes do TANK-B, isolamento Windows/macOS, trava do botão "Aplicar via USB" e integridade SHA-256 de backups.

4. **Abrir o aplicativo em modo de desenvolvimento:**
   ```bash
   npm run dev
   ```
   *Para que serve:* sobe o servidor Vite da interface React na porta `5173`, compila o processo principal Electron (`tsconfig.node.json`) e abre a janela desktop do TecnoAmp Bass Studio.

5. **Compilar para produção:**
   ```bash
   npm run build
   ```
   *Para que serve:* valida os tipos e gera os arquivos otimizados em `dist/` (React) e `dist-electron/` (Electron).

6. **Gerar instalador para Windows 10/11 (executar no Windows):**
   ```bash
   npm run pack:win
   ```
   *Para que serve:* cria o instalador NSIS e o executável portátil `x64` na pasta `release/`.

7. **Gerar pacote para macOS Apple Silicon M1 (executar no Mac):**
   ```bash
   npm run pack:mac:arm64
   ```
   *Para que serve:* gera o `.dmg` / `.zip` nativo para Apple Silicon (`arm64`) na pasta `release/`, ideal para testar rapidamente no seu MacBook Air M1. Para gerar um pacote Universal (`arm64` + `x64` Intel), use `npm run pack:mac`.

## Fluxo de Testes Obrigatório (Windows -> macOS)

Consulte e preencha a matriz em [docs/TEST_MATRIX.md](docs/TEST_MATRIX.md) ou diretamente pela aba **3. Homologação & Testes** dentro do aplicativo.
