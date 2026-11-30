import { describe, expect, it } from 'vitest';
import { ehTxtOuCsv } from './arquivo';

describe('ehTxtOuCsv', () => {
  it('aceita .txt e .csv, com maiúscula ou não', () => {
    expect(ehTxtOuCsv({ name: 'area.txt' })).toBe(true);
    expect(ehTxtOuCsv({ name: 'AREA.CSV' })).toBe(true);
    expect(ehTxtOuCsv({ name: 'vds da colega.csv' })).toBe(true);
  });
  it('recusa outros tipos', () => {
    expect(ehTxtOuCsv({ name: 'foto.jpg', type: 'image/jpeg' })).toBe(false);
    expect(ehTxtOuCsv({ name: 'planilha.xlsx' })).toBe(false);
    expect(ehTxtOuCsv({ name: 'backup.json', type: 'application/json' })).toBe(false);
    expect(ehTxtOuCsv({ name: 'doc.pdf' })).toBe(false);
  });
  it('sem extensão: decide pelo tipo', () => {
    expect(ehTxtOuCsv({ name: 'arquivo', type: 'text/plain' })).toBe(true);
    expect(ehTxtOuCsv({ name: 'arquivo', type: 'application/octet-stream' })).toBe(false);
  });
});
