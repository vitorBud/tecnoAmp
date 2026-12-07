# Arquitetura de Isolamento de Sistema Operacional e USB

O TecnoAmp Bass Studio foi estruturado para compartilhar **100% da interface React, do gerador de timbres e dos formatos de preset** entre Windows 10/11 e macOS (Apple Silicon M1 / Intel), isolando toda dependência de sistema e de USB em adaptadores dedicados.

## Camadas

```text
src/
├── shared/                     # 100% agnóstico de SO (Windows e macOS idênticos)
│   ├── types/                  # Modelos canônicos, contratos IPC
│   ├── generator/              # Gerador de timbres de contrabaixo
│   ├── formats/
│   │   ├── katana-bass/        # .tsl JSON + Roland SysEx DT1
│   │   └── tank-b/             # Binário 21 bytes + pacote M-EFCS
│   └── validation/             # Matriz de testes e relatório Markdown
├── renderer/                   # Interface React única em português (pt-BR)
└── main/
    ├── adapters/
    │   ├── platform/           # Isolamento de SO (Windows vs macOS)
    │   │   ├── PlatformAdapter.ts
    │   │   ├── WindowsPlatformAdapter.ts
    │   │   └── MacOSPlatformAdapter.ts
    │   └── usb/                # Isolamento de comunicação USB + trava por SO
    │       ├── UsbTransportAdapter.ts
    │       ├── KatanaUsbAdapter.ts
    │       └── TankBUsbAdapter.ts
    ├── services/               # Backup SHA-256 e persistência de homologação
    ├── ipc/                    # Handlers IPC tipados
    ├── preload.ts              # Ponte segura contextBridge
    └── main.ts                 # Ciclo de vida da janela Electron
```

## Por que essa separação existe?

1. **Portabilidade garantida:** o gerador de `.tsl`, o codec de 21 bytes do TANK-B e o React UI não importam `process.platform`, caminhos de disco específicos do Windows/macOS nem APIs nativas de driver.
2. **Trava de segurança USB independente por SO:** validar a comunicação USB direta no Windows não libera automaticamente o macOS (e vice-versa). Cada sistema possui seu próprio registro em `validation-matrix.json`.
3. **Sem dependências C++ frágeis na instalação inicial:** a camada de comunicação MIDI/SysEx usa ponte padronizada WebMIDI (com permissão explícita no Electron) + adaptadores TypeScript isolados, evitando falhas de compilação `node-gyp` no Windows e no Apple Silicon M1.
