/** Read-only discovery; no SysEx permission or hardware writes. */
export async function listMidiOutputs(): Promise<string[]> {
  if (!navigator.requestMIDIAccess) throw new Error('WebMIDI indisponivel neste ambiente.');
  const access = await navigator.requestMIDIAccess({ sysex: false });
  return Array.from(access.outputs.values())
    .filter((port) => port.state === 'connected')
    .map((port) => port.name || 'Porta sem nome');
}
