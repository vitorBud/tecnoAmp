export interface WebMidiSendResult {
  sent: boolean;
  portName?: string;
  messagePtBr: string;
}

function parseHexFrame(hexLine: string): Uint8Array {
  const tokens = hexLine
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return new Uint8Array(tokens.map((t) => parseInt(t, 16) & 0xff));
}

export async function sendKatanaSysExViaWebMidi(
  sysexFramesHex: string[]
): Promise<WebMidiSendResult> {
  if (!navigator.requestMIDIAccess) {
    return {
      sent: false,
      messagePtBr:
        'WebMIDI indisponível neste ambiente. Exporte o arquivo .tsl e aplique via BOSS Tone Studio.',
    };
  }

  try {
    const midiAccess = await navigator.requestMIDIAccess({ sysex: true });
    const outputs = Array.from(midiAccess.outputs.values());
    const katanaOut = outputs.find((out) =>
      (out.name || '').toUpperCase().includes('KATANA')
    );

    if (!katanaOut) {
      const available = outputs.map((o) => o.name || 'Desconhecida').join(', ') || 'nenhuma';
      return {
        sent: false,
        messagePtBr: `Nenhuma porta MIDI "KATANA" detectada no sistema (portas encontradas: ${available}). Conecte o cabo USB, confira o driver e tente novamente ou use o fluxo .tsl.`,
      };
    }

    for (const hex of sysexFramesHex) {
      katanaOut.send(parseHexFrame(hex));
    }

    return {
      sent: true,
      portName: katanaOut.name || 'KATANA BASS',
      messagePtBr: `${sysexFramesHex.length} quadro(s) SysEx enviados para a porta "${katanaOut.name}". Confirme no painel do amp se o som e os indicadores responderam conforme esperado.`,
    };
  } catch (err) {
    return {
      sent: false,
      messagePtBr: `Erro ao acessar porta MIDI/SysEx: ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }
}
