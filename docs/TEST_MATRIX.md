# Matriz de Testes e Homologação — TecnoAmp Bass Studio

Use esta matriz (ou a aba **3. Homologação & Testes** dentro do aplicativo) para documentar as versões reais testadas no **Windows 10/11** e no **macOS (Apple Silicon M1)**.

## Ordem Recomendada de Validação

1. **Etapa 1 — Windows 10/11 + BOSS KATANA-110 BASS** (fluxo por arquivo `.tsl` no BOSS Tone Studio).
2. **Etapa 1 — macOS (MacBook Air M1) + BOSS KATANA-110 BASS** (mesmos 5 passos antes de considerar a v1 multiplataforma pronta).
3. **Validação USB Direta por SO:** somente após validar envio/resposta real naquele SO, habilitar a trava do botão **Aplicar via USB**.
4. **Etapa 2 — M-VAVE TANK-B** (Windows e macOS com **M-EFCS**).

## Registro de Versões Testadas

| Etapa | Equipamento | Sistema | Versão do SO | Editor Oficial & Versão | Firmware do Equipamento | Driver USB | Aplicar via USB |
|---|---|---|---|---|---|---|---|
| Etapa 1 | BOSS KATANA-110 BASS | Windows 10/11 (x64) | _preencher_ | BOSS Tone Studio for KATANA BASS (_ver._) | _ex.: Ver. 1.04_ | _ex.: KATANA Driver_ | Pendente (usar `.tsl`) |
| Etapa 1 | BOSS KATANA-110 BASS | macOS Apple Silicon (M1) | _preencher_ | BOSS Tone Studio for KATANA BASS (_ver._) | _ex.: Ver. 1.04_ | _ex.: KATANA Driver macOS_ | Pendente (usar `.tsl`) |
| Etapa 2 | M-VAVE TANK-B | Windows 10/11 (x64) | _preencher_ | M-EFCS (_ver._) | _preencher_ | USB-HID / MIDI | Pendente (usar arquivo) |
| Etapa 2 | M-VAVE TANK-B | macOS Apple Silicon (M1) | _preencher_ | M-EFCS (_ver._) | _preencher_ | USB-HID / MIDI | Pendente (usar arquivo) |

## Checklist de 5 Passos por Sistema

Para cada linha acima, marque todos os 5 passos:

- [ ] **1. Geração:** gerar um preset no TecnoAmp (ex.: *Rock Clássico Valvulado* ou *Slap Moderno*).
- [ ] **2. Exportação:** exportar o arquivo `.tsl` (Katana) ou `.tkb`/`.json` (TANK-B).
- [ ] **3. Importação pelo editor oficial:** abrir o arquivo exportado no **BOSS Tone Studio** ou **M-EFCS** sem erros de compatibilidade.
- [ ] **4. Gravação em um slot escolhido:** gravar em um slot real (ex.: `CH2` no Katana ou `1B` no TANK-B), preservando os demais slots após usar **Slots & Backup**.
- [ ] **5. Restauração do backup:** restaurar o backup salvo antes do teste, verificar integridade **SHA-256** e reimportar no editor oficial para confirmar retorno ao estado anterior.

## Como Verificar o Firmware do BOSS KATANA-110 BASS

1. Desligue o amplificador.
2. Segure o botão **[TAP]** e ligue a chave **POWER**.
3. Observe os LEDs indicadores acesos (conforme o guia oficial da BOSS, na versão `1.04` os indicadores **SHAPE** e **CH2** acendem em vermelho).
