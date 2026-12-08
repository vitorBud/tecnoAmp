import React, { useEffect, useState } from 'react';
import type {
  BackupEntry,
  CanonicalBassTone,
  ImportedPresetFile,
  TargetDeviceId,
} from '../../shared/types/tone';

interface SlotsBackupViewProps {
  device: TargetDeviceId;
  currentTone: CanonicalBassTone;
  onStatusMessage: (msg: string) => void;
  onLoadImportedKatana?: (imported: ImportedPresetFile, index: number) => void;
}

export const SlotsBackupView: React.FC<SlotsBackupViewProps> = ({
  device,
  currentTone,
  onStatusMessage,
  onLoadImportedKatana,
}) => {
  const [importedFile, setImportedFile] = useState<ImportedPresetFile | null>(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [createBackupFirst, setCreateBackupFirst] = useState<boolean>(true);
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [busy, setBusy] = useState<boolean>(false);

  const refreshBackups = async () => {
    const list = await window.tecnoAmp.listBackups(device);
    setBackups(list);
  };

  useEffect(() => {
    setImportedFile(null);
    setSelectedSlotIdx(0);
    void refreshBackups();
  }, [device]);

  const handleImportOfficial = async () => {
    setBusy(true);
    try {
      const result = await window.tecnoAmp.importOfficialFile(device);
      if (result) {
        setImportedFile(result);
        setSelectedSlotIdx(0);
        onStatusMessage(
          `Arquivo "${result.fileName}" importado (${result.patches.length} patch(es)).`
        );
      }
    } catch (error) {
      onStatusMessage(`Falha na operação: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleMergeSlot = async () => {
    if (!importedFile) return;
    setBusy(true);
    try {
      const res = await window.tecnoAmp.mergeSlotAndExport({
        device,
        sourceFilePath: importedFile.filePath,
        targetSlotIndex: selectedSlotIdx,
        tone: currentTone,
        createBackupFirst,
      });
      if (!res.canceled && res.exportedPath) {
        onStatusMessage(
          `Slot #${selectedSlotIdx + 1} atualizado e salvo em ${res.exportedPath}${
            res.backupCreated ? ' (backup automático criado antes da escrita).' : '.'
          }`
        );
        await refreshBackups();
      }
    } catch (error) {
      onStatusMessage(`Falha na operação: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleBackupCurrentTone = async () => {
    setBusy(true);
    try {
      const entry =
        device === 'katana-110-bass'
          ? await window.tecnoAmp.createBackupFromKatanaTone(
              currentTone.katana,
              `${currentTone.katana.name} LiveSet`
            )
          : await window.tecnoAmp.createBackupFromTankBTone(currentTone.tankB);
      onStatusMessage(`Snapshot de backup criado: ${entry.fileName}`);
      await refreshBackups();
    } catch (error) {
      onStatusMessage(`Falha na operação: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleBackupFromOfficialFile = async () => {
    setBusy(true);
    try {
      const entry = await window.tecnoAmp.createBackupFromFile(device);
      if (entry) {
        onStatusMessage(`Backup oficial registrado com SHA-256: ${entry.fileName}`);
        await refreshBackups();
      }
    } catch (error) {
      onStatusMessage(`Falha na operação: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBackup = async (backupId: string) => {
    setBusy(true);
    try {
      const res = await window.tecnoAmp.restoreBackup(backupId);
      onStatusMessage(res.messagePtBr);
    } catch (error) {
      onStatusMessage(`Falha na operação: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Importação &amp; Substituição no Arquivo (
              {device === 'katana-110-bass' ? 'BOSS Tone Studio .tsl' : 'M-EFCS / .tkb'})
            </h2>
            <p className="card-subtitle">
              Abra um arquivo exportado do editor oficial, escolha exatamente qual slot substituir e
              gere um backup antes de exportar. A posição no arquivo não grava o canal físico do amp.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleImportOfficial} disabled={busy}>
            Abrir Arquivo Oficial ({device === 'katana-110-bass' ? '.tsl' : '.tkb / .json'})
          </button>
        </div>

        {importedFile ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="notice-banner">
              <strong>LiveSet / Banco carregado:</strong> {importedFile.liveSetName} (
              <span className="mono">{importedFile.fileName}</span>) ·{' '}
              {importedFile.patches.length} patch(es).
            </div>

            {importedFile.warnings.length > 0 && (
              <div className="notice-banner warn">
                {importedFile.warnings.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Slot</th>
                    <th>Nome no Arquivo</th>
                    <th>Categoria</th>
                    <th>Alvo</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {importedFile.patches.map((patch) => (
                    <tr key={`${patch.index}-${patch.name}`}>
                      <td className="mono">#{patch.index + 1}</td>
                      <td>
                        <strong>{patch.name}</strong>
                      </td>
                      <td>{patch.category}</td>
                      <td className="mono">{patch.slotHint}</td>
                      <td style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setSelectedSlotIdx(patch.index)}
                        >
                          {selectedSlotIdx === patch.index ? 'Selecionado' : 'Selecionar Slot'}
                        </button>
                        {device === 'katana-110-bass' && importedFile.katanaPatches && onLoadImportedKatana && (
                          <button
                            type="button"
                            className="btn"
                            onClick={() => onLoadImportedKatana(importedFile, patch.index)}
                          >
                            Editar no Gerador
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid-2" style={{ alignItems: 'end' }}>
              <label className="toggle-line">
                <span>Criar backup SHA-256 automático antes de substituir o slot #{selectedSlotIdx + 1}</span>
                <input
                  type="checkbox"
                  checked={createBackupFirst}
                  onChange={(e) => setCreateBackupFirst(e.target.checked)}
                />
              </label>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleMergeSlot}
                disabled={busy || importedFile.patches.length === 0 || (device === 'katana-110-bass' && !importedFile.katanaPatches)}
              >
                Substituir Slot #{selectedSlotIdx + 1} pelo Timbre Atual e Exportar
              </button>
            </div>
          </div>
        ) : (
          <div className="notice-banner">
            Nenhum arquivo oficial carregado ainda. Exporte seu LiveSet atual pelo{' '}
            {device === 'katana-110-bass' ? 'BOSS Tone Studio' : 'M-EFCS'} e clique em{' '}
            <strong>Abrir Arquivo Oficial</strong> para testar substituição segura de slot.
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Cofre de Backups &amp; Restauração Íntegra</h2>
            <p className="card-subtitle">
              Cada backup é armazenado com hash SHA-256 e validado no momento da restauração.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={handleBackupFromOfficialFile} disabled={busy}>
              Registrar Backup de Arquivo Existente
            </button>
            <button type="button" className="btn" onClick={handleBackupCurrentTone} disabled={busy}>
              Salvar Snapshot do Timbre Atual
            </button>
          </div>
        </div>

        {backups.length === 0 ? (
          <div className="notice-banner">
            Ainda não há backups registrados para este equipamento.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Arquivo</th>
                  <th>Patches</th>
                  <th>SHA-256</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((bkp) => (
                  <tr key={bkp.id}>
                    <td>{new Date(bkp.createdAt).toLocaleString('pt-BR')}</td>
                    <td>
                      <div>{bkp.fileName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {bkp.sourceDescription}
                      </div>
                    </td>
                    <td className="mono">{bkp.patchCount}</td>
                    <td className="mono">{bkp.sha256.slice(0, 12)}…</td>
                    <td style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-tankb"
                        onClick={() => handleRestoreBackup(bkp.id)}
                        disabled={busy}
                      >
                        Restaurar Backup
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => void window.tecnoAmp.revealInFileManager(bkp.filePath)}
                      >
                        Mostrar Pasta
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
