import { describe, expect, it } from 'vitest';
import { armazenamentoMemoria } from './armazenamento';
import { Cofre } from './cofre';
import { bytesAleatorios } from './cripto';
import { desembaralharPin, embaralharPin, type InfoDigital } from './digital';
import { CONFIG_PADRAO } from './rotulos';

const dados = () => ({ config: { ...CONFIG_PADRAO }, familias: [], visitas: [], historico: [] });

describe('abrir com a digital', () => {
  it('o PIN só volta com o mesmo segredo da digital', async () => {
    const segredo = bytesAleatorios(32);
    const c = await embaralharPin('482916', segredo);
    expect(await desembaralharPin(c, segredo)).toBe('482916');
    await expect(desembaralharPin(c, bytesAleatorios(32))).rejects.toThrow();
    // Nada legível guardado.
    expect(new TextDecoder().decode(c.dados)).not.toContain('482916');
  });

  it('liga, desliga e some quando o PIN é trocado', async () => {
    const armaz = armazenamentoMemoria();
    const cofre = new Cofre(armaz, 1000);
    await cofre.criar('482916', dados());
    expect(await cofre.lerDigital()).toBeNull();
    const info: InfoDigital = { versao: 1, credencial: 'AAAA', sal: bytesAleatorios(32), pin: await embaralharPin('482916', bytesAleatorios(32)) };
    await cofre.gravarDigital(info);
    expect((await cofre.lerDigital())?.credencial).toBe('AAAA');
    await cofre.trocarPin('739154', dados());
    expect(await cofre.lerDigital()).toBeNull();
    await cofre.gravarDigital(info);
    await cofre.gravarDigital(null);
    expect(await cofre.lerDigital()).toBeNull();
  });

  it('não liga com o cofre trancado', async () => {
    const cofre = new Cofre(armazenamentoMemoria(), 1000);
    await cofre.criar('482916', dados());
    cofre.trancar();
    await expect(cofre.gravarDigital(null)).rejects.toThrow('Cofre trancado');
  });
});
