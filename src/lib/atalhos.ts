// Atalhos no ícone do app: segurando o ícone na tela do celular (Android) ou clicando com o botão
// direito no ícone do computador (Windows/Chrome), aparecem estes atalhos, que abrem o app direto na tela.
// O PIN continua sendo pedido antes: o atalho só escolhe a tela que aparece depois de desbloquear.
// Só abrem telas do próprio app (nenhum endereço de fora), e existem nas duas edições.

export interface AtalhoDoIcone {
  name: string;
  short_name: string;
  description: string;
  url: string;
  icons: { src: string; sizes: string; type: string }[];
}

/** As telas que os atalhos abrem (o caminho depois de "#/"). Precisam existir nas duas edições. */
export const TELAS_DOS_ATALHOS = ['busca/vd', 'busca', 'fila'] as const;

function icone(nome: string) {
  return [{ src: `atalho-${nome}-192.png`, sizes: '192x192', type: 'image/png' }];
}

export function atalhosDoIcone(): AtalhoDoIcone[] {
  return [
    {
      name: 'Nova VD',
      short_name: 'Nova VD',
      description: 'Achar a casa e registrar uma visita',
      url: './#/busca/vd',
      icons: icone('nova-vd'),
    },
    {
      name: 'Buscar',
      short_name: 'Buscar',
      description: 'Buscar família por nome, rua e número ou prontuário',
      url: './#/busca',
      icons: icone('buscar'),
    },
    {
      name: 'Fila do Fast',
      short_name: 'Fila do Fast',
      description: 'VDs para lançar no Fast',
      url: './#/fila',
      icons: icone('fila'),
    },
  ];
}
