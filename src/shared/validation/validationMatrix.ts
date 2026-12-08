import type {
  DeviceOsValidationRecord,
  OperatingSystemTarget,
  TargetDeviceId,
  ValidationMatrixState,
  ValidationStepKey,
} from '../types/tone';

export const VALIDATION_STEP_LABELS: Array<{ key: ValidationStepKey; label: string; help: string }> = [
  {
    key: 'generate',
    label: '1. Geração do preset',
    help: 'Gerar timbre no TecnoAmp com parâmetros reais do equipamento.',
  },
  {
    key: 'export',
    label: '2. Exportação do arquivo',
    help: 'Salvar arquivo .tsl (Katana) ou .tkb/.json (TANK-B) sem erros.',
  },
  {
    key: 'officialEditorImport',
    label: '3. Importação pelo editor oficial',
    help: 'Abrir e importar o arquivo gerado no BOSS Tone Studio ou M-EFCS.',
  },
  {
    key: 'slotWrite',
    label: '4. Gravação no slot escolhido',
    help: 'Gravar o preset em um slot real (ex.: CH1–CH6 ou 1A–9D) e validar o áudio.',
  },
  {
    key: 'backupRestore',
    label: '5. Restauração do backup',
    help: 'Restaurar o backup anterior e confirmar integridade dos presets originais.',
  },
];

export function createDefaultValidationMatrix(): ValidationMatrixState {
  const now = new Date().toISOString();
  const emptySteps: Record<ValidationStepKey, boolean> = {
    generate: false,
    export: false,
    officialEditorImport: false,
    slotWrite: false,
    backupRestore: false,
  };

  const targets: Array<{
    device: TargetDeviceId;
    osTarget: OperatingSystemTarget;
    stage: 1 | 2;
    officialEditorName: string;
  }> = [
    {
      device: 'katana-110-bass',
      osTarget: 'windows-10-11',
      stage: 1,
      officialEditorName: 'BOSS Tone Studio for KATANA BASS (Windows)',
    },
    {
      device: 'katana-110-bass',
      osTarget: 'macos-apple-silicon',
      stage: 1,
      officialEditorName: 'BOSS Tone Studio for KATANA BASS (macOS Apple Silicon)',
    },
    {
      device: 'katana-110-bass',
      osTarget: 'macos-intel',
      stage: 1,
      officialEditorName: 'BOSS Tone Studio for KATANA BASS (macOS Intel)',
    },
    {
      device: 'mvave-tank-b',
      osTarget: 'windows-10-11',
      stage: 2,
      officialEditorName: 'M-EFCS (Windows)',
    },
    {
      device: 'mvave-tank-b',
      osTarget: 'macos-apple-silicon',
      stage: 2,
      officialEditorName: 'M-EFCS (macOS Apple Silicon)',
    },
    {
      device: 'mvave-tank-b',
      osTarget: 'macos-intel',
      stage: 2,
      officialEditorName: 'M-EFCS (macOS Intel)',
    },
  ];

  return {
    schemaVersion: 1,
    records: targets.map((t) => ({
      device: t.device,
      osTarget: t.osTarget,
      stage: t.stage,
      osVersionTested: '',
      officialEditorName: t.officialEditorName,
      officialEditorVersion: '',
      firmwareVersion: '',
      usbDriverVersion: '',
      usbDirectValidated: false,
      usbValidatedAt: null,
      steps: { ...emptySteps },
      notes: '',
      updatedAt: now,
    })),
  };
}

export function findValidationRecord(
  matrix: ValidationMatrixState,
  device: TargetDeviceId,
  osTarget: OperatingSystemTarget
): DeviceOsValidationRecord | undefined {
  return matrix.records.find((r) => r.device === device && r.osTarget === osTarget);
}

export function areAllFiveStepsPassed(record: DeviceOsValidationRecord): boolean {
  return VALIDATION_STEP_LABELS.every(({ key }) => record.steps[key] === true) &&
    [record.osVersionTested, record.officialEditorVersion, record.firmwareVersion].every((v) => Boolean(v.trim()));
}

export function renderValidationReportMarkdown(matrix: ValidationMatrixState): string {
  const lines: string[] = [
    '# Matriz de Homologação e Testes — TecnoAmp Bass Studio',
    '',
    `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
    '',
    '## Regras de Validação',
    '- Etapa 1: começar os testes com o **BOSS KATANA-110 BASS** no **Windows 10/11** e validar o mesmo fluxo no **macOS (Apple Silicon M1)**.',
    '- Etapa 2: validar **M-VAVE TANK-B** com o **M-EFCS**.',
    '- O botão **Aplicar via USB** só é habilitado em um sistema operacional após validação direta confirmada naquele sistema.',
    '',
    '| Etapa | Equipamento | Sistema | Versão SO | Editor Oficial / Versão | Firmware | Driver USB | Geração | Exportação | Import. Editor | Slot | Backup/Rest. | Aplicar via USB |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];

  const mark = (ok: boolean) => (ok ? 'OK' : 'Pendente');
  for (const r of matrix.records) {
    lines.push(
      `| Etapa ${r.stage} | ${r.device} | ${r.osTarget} | ${r.osVersionTested || '-'} | ${r.officialEditorName} (${r.officialEditorVersion || '-'}) | ${r.firmwareVersion || '-'} | ${r.usbDriverVersion || '-'} | ${mark(r.steps.generate)} | ${mark(r.steps.export)} | ${mark(r.steps.officialEditorImport)} | ${mark(r.steps.slotWrite)} | ${mark(r.steps.backupRestore)} | Bloqueado (implementação pendente) |`
    );
  }

  lines.push('', '## Observações Registradas');
  for (const r of matrix.records) {
    if (r.notes.trim()) {
      lines.push(`- **${r.device} (${r.osTarget})**: ${r.notes.trim()}`);
    }
  }

  return lines.join('\n');
}
