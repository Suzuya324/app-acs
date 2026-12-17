# Guia de uso: Facilitador de VDs

Link do app (o mesmo no celular e no PC): **https://suzuya324.github.io/app-acs/**

> Os dados ficam nos **seus aparelhos**, criptografados com o PIN. Com a **sincronização** ligada,
> celular, tablet e computador ficam iguais sozinhos (seção 1). Sem ela, use o **backup** e o **Juntar**.

---

## 1. Sincronizar celular, tablet e computador (fazer uma vez)

O app manda uma cópia **trancada** (só abre com a sua senha de sincronização) para um cofre
**privado** no seu GitHub. Os outros aparelhos pegam sozinhos. O GitHub não consegue ler nada.

**No GitHub** (pelo navegador, com "Site para computador" ligado no celular)
1. **Criar o cofre:** entre em **github.com/new** → "Repository name": `facilitador-dados` →
   marque **Private** → **Create repository**.
2. **Criar a chave:** entre em **github.com/settings/personal-access-tokens/new** →
   "Token name": `facilitador` → "Expiration": a maior possível (anote a data para renovar) →
   "Repository access": **Only select repositories** → escolha `facilitador-dados` →
   "Permissions" → "Repository permissions" → **Contents: Read and write** → **Generate token** →
   copie a chave (começa com `github_pat_`).

**No primeiro aparelho** (o que tem os seus dados)
1. App → **Ajustes** → quadro **Sincronizar aparelhos** → "Primeiro aparelho".
2. Cole o repositório (`seu-usuario/facilitador-dados`) e a chave.
3. Crie a **senha de sincronização** (mínimo 10 caracteres) e guarde num lugar seguro.
4. Nome do aparelho (ex.: Celular) → **Conectar**.
5. Toque em **"Copiar código para ligar outro aparelho"** e mande o código para você mesmo
   (ex.: WhatsApp). Ele vai trancado com a senha. (Ou use "Salvar arquivo para ligar outro aparelho".)

**Nos outros aparelhos** (tablet, computador)
1. App → **Ajustes** → **Sincronizar aparelhos** → **"Tenho o código ou o arquivo de conexão"**.
2. Copie o código da mensagem e **cole** no campo "Ou cole aqui o código de conexão" (ou escolha o arquivo).
3. Digite a mesma senha de sincronização, o nome do aparelho → **Conectar**.
4. Pronto: o aparelho fica com os seus dados. Apague a mensagem/arquivo de conexão depois.

**Como funciona no dia a dia:** sincroniza sozinho ao abrir o app, uns segundos depois de cada
alteração, a cada minuto (com o app aberto) e antes de trancar. Sem internet, guarda e manda quando voltar.
Nada é apagado: vale sempre a alteração mais recente. A tela inicial mostra
"✓ Sincronizado com os outros aparelhos".

**Se a chave vencer** (o GitHub avisa por e-mail; o app mostra "⚠️ A sincronização parou"):
1. No GitHub: **github.com/settings/personal-access-tokens** → **facilitador** → **Regenerate token**
   → copie a chave nova.
2. No celular: **Ajustes → Sincronizar aparelhos → "Trocar a chave do GitHub"** → cole → **Trocar a chave**.
3. Nos outros aparelhos: no celular, toque em **"Copiar código para ligar outro aparelho"**, mande para
   você mesmo e, no outro aparelho, cole o código no mesmo campo **"Trocar a chave"**.

> O arquivo/código de conexão **não é backup**: só liga a sincronização. O backup é o arquivo
> `backup-facilitador-AAAA-MM-DD`, criado em **Ajustes → Backup → Fazer backup agora**.

---

## 1b. Sem sincronização: passar as VDs do celular para o PC pelo backup

**No celular**
1. Abra o app → aba **Ajustes**.
2. No quadro **Backup**, escreva a **senha do backup** duas vezes (sempre a mesma senha).
3. Toque em **"Fazer backup agora (salvar no celular)"**.
4. O arquivo `backup-facilitador-AAAA-MM-DD.json` vai para a pasta **Downloads**.

**Levar o arquivo para o PC** (escolha um)
- **Cabo USB** (melhor): ligue o celular no PC → no celular, toque na notificação "USB" e escolha
  **"Transferir arquivos"** → no PC, abra o celular no Explorador de Arquivos → pasta **Download**
  → copie o arquivo para a Área de Trabalho.
- **Google Drive**: no celular, Drive → **+** → **Upload** → escolha o arquivo. No PC, abra o
  Drive e baixe.

**No PC**
1. Abra o app → **Ajustes** → **Backup** → abra **"Juntar com um backup (celular ↔ computador)"**.
2. Escolha o arquivo e digite a senha do backup → **Juntar**.
3. Aparece o resumo, por exemplo: "✓ 5 VDs novas". Pronto: o PC tem tudo do celular.

> **Juntar** nunca apaga nada. **Não** use "Restaurar" para isso: restaurar **substitui tudo**.

---

## 2. Lançar no Fast pelo PC

1. No app do PC: **Fila** (do Fast) → **"Lançar em sequência"**.
2. Para cada VD: **1** Copiar prontuário (vai o número com o nome do responsável, "123 - Nome") → cole no Fast; **2** Copiar relato → cole no Fast;
   **3** confira a data e toque em **"Lancei no Fast, próxima"**. Esse botão (e o "Pular") já copia
   **só o nome do responsável da próxima VD**: é só colar na busca do Fast (casa sem morador atual copia o prontuário).
3. Dica: em **Ajustes → Fast**, coloque o endereço do Fast para ter o botão **"Abrir o Fast"**.

---

## 3. Sem sincronização: devolver para o celular o que foi lançado no PC

1. **No PC**: Ajustes → **Fazer backup agora** (o arquivo vai para a pasta Downloads do PC).
2. Leve o arquivo para o celular (cabo USB ou Drive).
3. **No celular**: Ajustes → **"Juntar com um backup"** → escolha o arquivo → senha → **Juntar**.
4. As VDs lançadas no PC ficam marcadas como lançadas no celular também.

**Resumo do ciclo:** celular faz backup → PC junta → lança no Fast → PC faz backup → celular junta.

---

## 4. Errei! Desfazer e lixeira

- **Desfazer:** depois de salvar, corrigir, excluir, marcar como lançada ou juntar, o aviso de baixo
  mostra o botão **"Desfazer"** por alguns segundos. Ele volta tudo como estava antes.
- **Excluir** é só para o que foi cadastrado **por engano** (VD, família ou morador): o botão fica no
  fim da tela de corrigir VD, editar família e editar morador. Quem **mudou-se** ou **faleceu** não se
  exclui: mude a **situação**.
- O excluído vai para **Ajustes → Lixeira**, onde dá para **Restaurar**. Nada é apagado de verdade.

---

## 5. Atenção, mapa e lista de prontuários

- **Atenção** (no Início): gestantes, puérperas, crianças e acamados sem VD há 30 dias; hipertensos
  sem P.A. e diabéticos sem glicemia há 60 dias; aniversários da semana; quem fez 60 anos ou já
  passou de 2 anos (um toque ajusta o grupo).
- **Marcar grupos de uma vez:** Ajustes → **"Marcar grupos colando uma lista"** → toque em
  **"Escolher arquivo"** (JSON, CSV ou TXT de pacientes prioritários) ou cole a lista copiada do Fast.
  Se o arquivo já diz a condição de cada pessoa, deixe **"Cada linha diz"**. Confira os nomes parecidos e toque em **Marcar**. Com a data de nascimento na lista,
  o app acerta mais.
- **Busca por grupo:** na Busca, digite "gestante", "acamado", "hipertenso", "diabético" ou "idoso".
- **Busca que entende erro de digitação:** "acassias 30" acha "Acácias 30"; "sousa" acha "Souza"; "tiago"
  acha "Thiago" (aparece "escrita parecida" para você conferir). Também acha pelo **complemento** ("ac 30 casa 2",
  "ac 30 fundos"), **nome + número** ("joana 90"), **rua + nome** ("acácias joana"), **telefone** (4 dígitos ou
  mais), **ponto de referência** ("portão azul"), **data de nascimento** ("10/03/1950") e abreviações de rua
  ("pe exemplo" = "Padre Exemplo"). Cada resultado mostra a **última VD** da casa. Com a busca vazia,
  aparecem as casas **visitadas por último**. Prioritários e Minhas VDs usam a mesma busca.
- **Relato mais limpo:** nomes que vieram em MAIÚSCULAS saem como nome próprio ("Joana"); o que você anota
  sobre cada pessoa entra com o nome dela ("Ciclano está trabalhando", "Fulana refere dor nas costas") em vez
  de "sobre Fulana: …"; siglas, títulos e nomes no começo do texto não perdem a maiúscula ("UBS", "Dra.");
  a compartilhada sai "com a técnica de enfermagem"; sem vírgula ou ponto dobrado. O estilo continua o seu:
  uma frase curta com vírgulas. VDs antigas não mudam.
- **Mapa da área** (no Início): cada casa é um quadrado colorido. Verde: contou no mês; laranja:
  ninguém em casa; azul: revisita marcada; branco: falta. Toque numa cor da legenda para destacar.
- **Lista de prontuários** (Painel): em ordem numérica, para imprimir ou salvar em PDF (folha deitada).
  Tem nomes: não mande para ninguém.
- **Números livres para prontuário novo** (Painel): o app mostra o próximo número livre da sua micro
  e os números sem uso. Em "Conferir a colmeia", digite só os **números** das pastas (ex.: "1-50, 52,
  60 a 75"): aparecem as pastas que não são de família sua (para separar) e as famílias sem pasta.
  Ao cadastrar família nova, o botão **"Usar o próximo número livre"** preenche o prontuário.
  Sempre confira no sistema antes de criar a pasta.
- **Números em uso no Fast:** na mesma tela, escolha o arquivo (ou cole a lista) com os prontuários em uso.
  O app guarda só os números da sua micro e eles deixam de aparecer como livres.
- **Famílias de outro ACS** (prontuário de outra micro): na mesma tela, marque a micro e toque em
  **"Tirar da minha área"**. Elas vão para a Lixeira (dá para restaurar) e saem da meta e do mapa.
- **Casos achados nas VDs:** ao escrever na VD ("precisa da assistente social", "caiu ontem", "pedir VD da
  enfermeira", "sem insulina"), aparece **"Abrir caso"** já marcado, com a categoria (urgente, importante,
  social), a eMulti e o ponto para a reunião. Desmarque se não for caso. A aba **Casos** também mostra
  **"Achei nas VDs"** (tudo o que já foi escrito, de qualquer data, que ainda não virou caso) e **"Copiar a pauta"**
  da reunião de equipe. Caso aberto sobe a prioridade da casa: urgente = nível A; os outros = B.
- **Técnica de enfermagem** (aba Casos → Lista para a técnica):
  - A lista agora também mostra: acamado ou com oxigênio sem VD de enfermagem há 30 dias, **pós-alta**
    do hospital (até 15 dias), **recém-nascido** (até 30 dias), **puérpera** e quem tem dificuldade com
    os remédios ou a insulina.
  - **Dia da técnica na área:** escolha a data e marque **"Levar no dia dela"** nas pessoas. **"Copiar o
    roteiro dela"** monta a lista em ordem de rua, com o ponto de referência. O Início lembra na véspera.
  - **"✓ Técnica foi":** anote o que ela fez (P.A., glicemia, curativo…). Com **"Fui junto"** marcado (já vem
    marcado), vira uma **VD compartilhada com a técnica**: conta para a sua meta e vai para a fila do Fast,
    com o relato pronto (se você já tinha VD da casa nesse dia, o app completa a mesma). Desmarcado (ela foi
    sozinha), só entra na ficha. Nos dois casos a pessoa sai da lista.
  - **Anotadas só na ficha:** as devolutivas dos últimos 30 dias salvas sem "Fui junto" aparecem no topo da tela
    da técnica. **"Virar VD"** (ou **"Fui junto em todas"**) transforma em VD compartilhada, com a mesma data.
- **Telefone, melhor horário e ponto de referência:** em **Editar família**. Aparecem na família (o
  telefone dá para tocar e ligar), no roteiro do dia e no roteiro da técnica.
- **Internação e alta:** quando você escreve "internado", "teve alta", "saiu do hospital", o app põe a
  casa no roteiro (VD pós-alta) e pergunta "como está?" no acompanhamento.
- **Ninguém em casa 3 vezes:** em **Sumidos** e no roteiro, com os dias da semana já tentados e o melhor
  horário, para tentar outro dia ou ligar antes.
- **Conferir com o Fast:** aba **Fila** → **"Conferir com o Fast"**. No Fast, abra a lista das VDs
  lançadas no mês, selecione tudo, copie e cole no app → **Conferir**. Aparece o que **faltou lançar**, o
  que foi **lançado duas vezes** e o que está **só no Fast**. **"Marcar como lançadas"** acerta a fila.
  O app não entra no Fast: só lê o texto colado.
  **Se o Fast perder VDs:** as VDs que você tinha marcado como lançadas e que não estão na lista colada
  aparecem em vermelho em **"O Fast perdeu?"**. Toque em **"Voltar para a fila"** (ou **"Voltar as N para a
  fila"**) e lance de novo. Em **Minhas VDs**, o filtro **"Falta lançar"** mostra só as que ainda faltam.
  **Memória do Fast (para saber qual VD sumiu):** depois de conferir, toque em **"✓ Guardar a conferência"**.
  O app anota quais VDs estavam no Fast naquele dia. Na próxima conferência, se alguma que já esteve lá não
  aparecer mais, ela vai para **"🚨 Sumiram do Fast"** com "estava no Fast em 15/11; sumiu em 22/11", o
  **Início** avisa e o **Minhas VDs** mostra "SUMIU DO FAST". Só são acusadas as VDs das datas que a lista
  colada cobre (da primeira à última data). Guarde só quando colar a lista inteira do período. Faça uma vez
  por semana: o Início lembra quando passar de 7 dias.
- **Ninguém em casa com 1 toque:** no **roteiro de hoje** e na **busca** (quando acha até 3 casas) tem o botão
  **🚪 Ninguém em casa**: confira a data e toque em **Confirmar**. A casa sai do roteiro de hoje, vai para
  "Revisitar" e para a fila do Fast. Errou? Toque em **Desfazer** no aviso.
- **Próxima casa:** depois de salvar uma VD (ou "ninguém em casa" na ficha), aparece em cima **"Próxima casa do
  roteiro de hoje"**, seguindo a rua e o número. **"VD na próxima"** já abre a VD de lá.
- **Receitas que vencem:** quem toma remédio (ou é hipertenso/diabético) tem o bloco **Receita** no
  acompanhamento. Toque em **"✓ Renovou hoje"** (ou anote a data na ficha da pessoa). O app também entende
  "renovou a receita" escrito na VD. Faltando 30 dias, a VD pergunta "Receita vence em 25/11: já marcou para
  renovar?"; faltando 15, a casa entra no roteiro; a data aparece na **Agenda**. Quantos meses a receita vale:
  **Ajustes → Seus dados** (padrão 6).
- **Plano para fechar a meta:** no **Painel** (Início → "Ver o plano para fechar a meta"), as famílias que
  faltam, as mais esquecidas primeiro, divididas pelos dias de campo que sobram e juntando a mesma rua.
  **"Copiar o plano"** copia o texto.
- **Apagar este aparelho (devolver o tablet):** **Ajustes → Apagar tudo deste aparelho**. Com a sincronização
  ligada, o app manda tudo para a nuvem e confere antes de apagar; se não conseguir, não apaga nada.
- **Sem pessoas repetidas nos prioritários:** ao importar uma lista nova, o app reconhece quem já está, mesmo
  com o nome escrito diferente (acento, "da/de", nome do meio faltando) ou sem a data de nascimento; nesses
  casos só atualiza. Quem vier duas vezes na própria lista entra uma vez só. Repetidos que já estavam no app
  são juntados sozinhos (sem perder etiquetas nem o que você editou). Pessoas com a mesma data de nascimento
  diferente, ou ligadas a moradores diferentes, nunca são juntadas.
- **Minhas VDs (relatório com nomes):** no **Início**, botão **"Minhas VDs: relatório do dia e do mês"**.
  Escolha **Hoje**, **Ontem**, **Um dia**, **Mês** ou **De… até…**. Mostra quantas VDs, quantas famílias, quantas
  contam para a meta, quantas pessoas atendidas e, dia a dia, cada VD: hora em que foi registrada, casa,
  prontuário, presentes, ausentes, desfecho, motivo, sinais, relato e se já foi lançada no Fast (e quando).
  O campo **Procurar** acha uma casa ou pessoa ("Acácias 90", "Joana"). **Imprimir ou salvar em PDF**, **Copiar**
  ou **Baixar** o texto. Serve de comprovante se o sistema oficial perder VDs. Tem nomes: guarde com cuidado.
  Também tem o período **Semana** e três jeitos de ver: **Por dia** (cada VD), **Por família** (cada casa
  visitada, com as datas, e a lista das casas **sem VD que conta no período**, ou seja, quem falta) e
  **Pessoas** (as pessoas que você encontrou, com os dias). O que você copia, baixa ou imprime segue o jeito
  escolhido.
- **Quem você visitou em cada dia (Painel):** no gráfico **"Famílias visitadas por dia"**, toque numa coluna:
  aparece embaixo a lista do dia (cada casa, quem estava presente, o desfecho e se foi lançada no Fast). Em
  **"Ver em tabela"**, cada dia tem o botão **"Ver quem"**. **"Relatório completo do dia"** abre o Minhas VDs
  naquele dia, com os relatos e o PDF. Tudo fica guardado no app: dá para ver qualquer dia, de qualquer mês
  (setas do Painel), sempre que quiser.
- **VD repetida:** se a mesma casa tiver duas VDs de **Visita periódica** no mesmo dia, a **Fila**, o
  **Lançar em sequência** e o **Minhas VDs** avisam, para você não lançar duas vezes no Fast. VDs com outro
  motivo ("Outros", "Busca ativa"…) podem ser mais de uma no dia e não têm aviso. Na **conferência com o
  Fast**, duas VDs da mesma casa no mesmo dia batem com as duas linhas do Fast (não aparecem como "lançada
  duas vezes").
- **Lançar em sequência:** agora tem também o botão **"Copiar data"**.
- **Exportar minhas visitas:** **Ajustes** → **"Exportar minhas visitas (planilha)"**. Escolha o mês, **Tudo**
  ou as datas. **"1. Planilha das VDs"**: uma linha por VD (data, casa, prontuário, presentes, ausentes,
  desfecho, se conta para a meta, se foi lançada no Fast). **"2. Planilha das famílias"**: todas as casas,
  visitada ou não no período, última VD e dias sem VD. Para o Claude, use **"Arquivo único (com a pergunta
  pronta)"**: anexe na conversa e mande "Siga as instruções do arquivo". **Cuidado:** a planilha sai sem senha; mande só o necessário (dá para tirar os nomes e o relato)
  e apague da pasta Downloads depois.
- **Aparelho sem sincronizar:** se o tablet ou o computador ficar 3 dias ou mais sem sincronizar, o
  Início avisa ("O Tablet não sincroniza há 5 dias"). É só abrir o app nele com internet.
- **Números do mês:**
  - **Previsão da meta** (Início e Painel): "No ritmo de agora (8,5 por dia de campo), você fecha o mês com
    ~190 famílias". Amarelo = não vai bater; verde = vai bater.
  - **Indicadores** (Painel): por grupo (hipertensos, diabéticos, gestantes, crianças, acamados, idosos…),
    quantas pessoas tiveram a casa visitada e quantas tiveram P.A./glicemia registrada na VD no mês.
  - **Relatório em PDF** (Painel → Relatório de produção): agora com previsão, indicadores e casos
    (abertos, resolvidos, por eMulti). Continua sem nomes nem endereços.
  - **Versão do app:** no fim de Ajustes aparece a data e a hora da versão. Serve para conferir se o
    celular já atualizou.
- **Não perder ninguém (Início):**
  - **A confirmar:** óbito a confirmar e "gestante?" da lista de prioritários, e tudo o que você anotou
    "a confirmar". Um toque resolve ("Confirmar óbito", "Está vivo(a)", "Está grávida", "Já confirmei").
  - **Gestantes e crianças:** cada gestante com a DPP (anotada ali, ou estimada pelo que você escreveu:
    "DPP 20/03", "28 semanas"), semanas de gestação e aviso de "perto de ganhar" ou "passou da DPP"
    (com botão "marcar puérpera"). Crianças até 5 anos: quando chega a idade de uma vacina ou consulta,
    aparece "Conferir a caderneta"; depois de olhar, toque em **"Conferi a caderneta"**.
  - **Idade chegando:** em **Atenção**, quem vai fazer 2, 60 ou 80 anos nos próximos 30 dias.
  - **Mudanças para o SBCD:** o que mudou no cadastro pelo app (quem chegou, mudou, faleceu, prontuário,
    endereço, data de nascimento), por casa. **Copiar a lista**, passe para o SBCD e toque em
    **"Já passei tudo"**.
- **VD mais rápida:**
  - **Frases prontas:** embaixo de "O que foi conversado" e de cada "Sobre Fulana" aparecem botões com
    frases ("Todos bem, sem queixas.", "Renovar a receita."…). Um toque escreve a frase. O app junta as
    frases que você mais escreve. Para mudar a lista: Ajustes → **VD mais rápida** → **Frases prontas**
    (uma por linha).
  - **"↺ Igual à última VD":** copia da última VD da casa quem estava, o desfecho, o motivo, a visita
    compartilhada e as orientações. A data continua a de hoje; a observação e as anotações começam vazias.
  - **Modo rua:** botão **"A+"** no topo (ou Ajustes → VD mais rápida): letra maior e mais contraste para
    ler no sol. Toque de novo para voltar ao normal.
- **Hoje na rua (Início):**
  - **Roteiro de hoje:** as casas mais importantes do dia (15 por padrão; dá para escolher 10, 20 ou
    todas), em ordem de rua: caso urgente, nível A/B vencido, revisita, consulta ou cirurgia que acabou de
    passar ou é amanhã, caso parado e quem está sumido. Cada casa diz por que está ali e tem o botão
    **Registrar VD**. Casa visitada hoje sai da lista.
  - **Lembretes:** "amanhã: Fulana – consulta", "seg 09/11: Ciclano – cirurgia (perguntar como foi)".
  - **Agenda:** todas as datas que você escreveu nas VDs ("consulta dia 24/11") e as revisitas marcadas.
    O que já passou fica até você tocar em **"Já perguntei / resolvido"**.
  - **Sumidos:** casas sem VD há 60, 90 ou 180 dias (ou nunca), a mais esquecida primeiro.
- **Casos parados e resposta da reunião:** caso sem novidade há 2 semanas ou mais ganha a etiqueta
  **"Sem resposta há…"** e sobe na lista; os 5 mais esquecidos entram sozinhos na pauta da reunião. Depois
  da reunião, abra o caso e escreva em **"O que a equipe decidiu"** → **Anotar resposta** (marque "Resolveu
  o caso" se for o caso). A resposta vai na próxima pauta e o caso sai da lista de parados.
- **Lista para a técnica de enfermagem:** aba **Casos** → **"Lista para a técnica"**. Mostra quem precisa
  de P.A. ou glicemia (hipertenso/diabético sem medida há 60 dias, ou medida alta recente para repetir),
  curativo, sonda, aplicação ou coleta, em ordem de rua. **"Copiar a lista"** monta o texto para mandar.
  Quando a técnica fizer, registre a VD compartilhada com a P.A./glicemia: a pessoa sai da lista sozinha.
- **Casos:** a aba **Casos** lista o que acompanhar de perto (urgente, importante,
  social/cadastro, NPV), com filtro de eMulti e a data da próxima reunião de equipe (toda quarta; dá para mudar em Ajustes). Para abrir um
  caso: na família → **"Abrir caso"**. Para fechar: **"Resolvido"** (nada é apagado).
- **Nível A/B/C:** cada casa tem um nível. **A** = voltar a cada 10 dias (alguém com 80 anos ou mais,
  ou com oxigênio, acamado, AVC/infarto, câncer, saúde mental, Alzheimer/paliativo); **B** = a cada
  30 dias (60 anos ou mais, diabetes, hipertensão, cirurgia). Dá para marcar à mão em **Editar
  família**, junto com o recado de **Atenção**. O Início mostra **"Revisitar por prioridade"**.
- **O que perguntar:** a ficha da família e a tela da VD mostram o que perguntar conforme as
  condições de cada pessoa.
- **Atualizar cadastro pelo SBCD (sem apagar nada):** Ajustes → **"Atualizar cadastro pelo SBCD"** →
  escolha o arquivo do cadastro que o Claude montou. O app mostra só as diferenças: prontuário novo,
  endereço que mudou, pessoa nova, casa nova (quem já estava em outra casa muda junto, com a ficha),
  quem saiu da casa (fica como "mudou-se"), data de nascimento, óbito e casas que não vieram. O app lê os
  moradores de cada casa mesmo quando o endereço se repete: se no SBCD a casa está com outra família, quem
  morava ali sai como "mudou-se" e a família nova entra no mesmo cartão (sem criar casa repetida). Se já
  havia no app um cartão antigo repetido nesse endereço, ele é juntado ao cartão atual da casa em vez de ir
  para a Lixeira: as VDs e o histórico ficam na casa, e quem morava fica como "mudou-se". As seguras já vêm marcadas; confira as outras e
  toque em **Salvar**. As VDs e as fichas ficam. Não use "Importar minha área (TXT ou CSV)" para isso: ele apaga tudo.
- **Trazer do Sistema de Visitas:** Ajustes → **"Trazer VDs e relatos do Sistema de Visitas"** →
  escolha o arquivo que o Claude montou (VDs, relatos, casos, condições, níveis e "voltar") →
  confira o resumo → **Trazer para o app**. Nada se repete
  (pode abrir o mesmo arquivo de novo). Depois, apague o arquivo do celular.
- **Prioritários:** na aba da estrela, toque em **"Importar lista"** e escolha o arquivo dos pacientes
  prioritários (faça isso num aparelho só: a sincronização leva para os outros).
- **Ficha da pessoa:** na família, toque no morador. Aparecem as condições, a prioridade e a linha do
  tempo (anotações das VDs, P.A., glicemia, relatos antigos e o que foi escrito nas VDs trazidas).
- **Anotar na VD:** em **"Sobre cada pessoa"**, escreva ou dite. O app sugere o que atualizar na ficha;
  só muda o que você tocar.
- **Acompanhamento de cada pessoa:** o app lê o que você escreve (VDs, anotações, casos) e monta sozinho:
  remédios (em uso, parou, alergia), últimas P.A. e glicemia, pendências (exame, consulta, resultado,
  cirurgia, receita) e **o que perguntar na próxima VD**. Aparece na ficha da pessoa, no cartão de
  prioritário e na tela da VD ("Acompanhar nesta casa"). Ele só procura palavras: confira. Toque em
  **Confirmar** / **Não é** nas condições achadas, em **Resolvida** nas pendências e no **✕** do remédio errado.
  Frases curtas ajudam: "parou o captopril", "começou losartana", "pegou o resultado".
- **Achados pelo app:** quem está fora da lista importada, mas tem condição marcada, condição achada nas
  VDs ou remédio, entra sozinho na aba Prioritários. Filtre por **Todos / Lista / Achados**.
- **Atualizar fichas pelas VDs já feitas:** Ajustes → **"Atualizar fichas pelas VDs já feitas"** (ou o
  aviso na aba Prioritários). O app lê o que você já escreveu (relatos trazidos do Sistema de Visitas,
  observações das VDs e casos) e mostra o que daria para atualizar, com a frase de onde tirou. Toque em
  **Atualizar** no que estiver certo e em **Não é** no que estiver errado (não aparece mais) → **Salvar**.
  Casa com várias sugestões: o botão **"Atualizar as N"**, ao lado do endereço, marca todas de uma vez (as
  marcadas "Não é" ficam de fora; tocar de novo desmarca). Leia antes de tocar em **Salvar**.
  A mesma tela mostra o que dá para atualizar **na casa**: **telefone** escrito no texto (com "tel",
  "celular", "whats"…), **situação da casa** (vazia, virou comércio, demolida, em construção, voltou a ter
  gente; "casa fechada" fica de fora porque na VD quase sempre é só "ninguém em casa") e **pessoa nova**
  (bebê que nasceu ou alguém que veio morar, nos últimos 4 meses): esta tem o botão **Cadastrar**, que abre
  o cadastro de morador da casa.
- **Como usar:** Ajustes → "Como usar o app" tem o passo a passo dentro do próprio app.

---

## 6. Ditar por voz (sem o áudio sair do celular)

Em qualquer campo de texto do app, toque no **microfone do teclado** e fale. Como você fala de
pacientes, deixe o ditado **offline**, para o áudio não ir para servidores:
- **Android (Gboard):** abra um campo de texto → **engrenagem** do teclado → **Digitação por voz** →
  ative **Reconhecimento de fala offline** (ou "Digitação por voz mais rápida") → baixe
  **Português (Brasil)**.
- **iPhone:** Ajustes → Geral → Teclado → use o ditado **no dispositivo** (modelos mais novos).
- **Para conferir:** ligue o **modo avião** e tente ditar. Se funcionar, está offline.

**Ditar a VD inteira de uma vez.** Na Nova VD, o primeiro quadro é **Ditar tudo de uma vez**. Fale a
visita do seu jeito, citando as pessoas pelo nome, e toque em **Preencher a VD**. Exemplo: "Maria
pressão 13 por 8, tomando a losartana. José dextro 140, falta remédio. Orientei sobre a dengue." O app:
- marca como presente quem você citou (quem vem com "na escola", "trabalhando", "ausente" fica de fora);
- põe P.A. ("13 por 8" vira 130/80), glicemia/dextro/HGT, temperatura, peso e altura de quem foi citado.
  Se só uma pessoa estava, os sinais ditos sem nome vão para ela;
- abre a anotação de cada pessoa com o que você falou dela (e as sugestões de remédio, condição etc. aparecem
  como sempre, para confirmar);
- põe na observação o que não é de ninguém em especial e marca as orientações (dengue, vacinas, remédios…);
- "casa fechada" ou "ninguém em casa" marca ausência; "recusou a visita" marca recusa.

Ele **só completa**: não apaga nem troca o que já estava preenchido. Uma linha mostra o que foi posto; confira
os campos antes de salvar. Tudo é lido no próprio celular, sem internet.

**Ditar o dia inteiro.** Em **Roteiro → 🎤 Ditar o dia inteiro**, fale todas as casas do dia num texto só.
Para cada casa, diga a **rua e o número** e depois a visita; para a próxima casa da mesma rua, basta
"número 92". Exemplo: "Acácias 90: Maria pressão 13 por 8, tomando a losartana. Número 92, casa fechada.
Ipê 15: família bem, orientei sobre a dengue." O app separa por casa e mostra uma linha de cada uma.
- **Abrir e conferir:** abre a Nova VD daquela casa já preenchida (com os casos e as sugestões de ficha de
  sempre). Ao salvar, volta para a lista.
- **Salvar direto:** as casas marcadas vão de uma vez para a fila do Fast, com o relato montado como na Nova
  VD. Casa que já tem VD no dia, ou com algo que pode virar caso (P.A. muito alta, ferida…), não entra:
  essa é para abrir e conferir.
- Se o número tem mais de uma casa, fale o complemento logo depois ("número 7 casa 2"). O que não bateu
  com uma casa aparece em "Não achei a casa destes pedaços".
- O texto fica só na memória enquanto o app está aberto e some quando o app tranca.

---

## 6b. O app trancou ou "saiu sozinho"? Aparelho que você não usa mais?

- **Por que trancou:** a tela do PIN agora diz o motivo: "5 min sem tocar na tela", "ficou fora do app
  (ou com a tela apagada)", "trancado pelo cadeado", "app atualizado" ou "o app foi fechado (pelo celular ou
  por você) e abriu de novo". Em **Ajustes → Bloqueio automático → "Por que o app trancou"** estão as últimas
  vezes.
- **Digitar e ditar por voz contam como uso:** o app não tranca mais no meio do relato ditado.
- **Tempo do bloqueio:** em **Ajustes → Bloqueio automático** dá para escolher até 30 min parado e até 15 min
  fora do app. Mais tempo é mais prático na rua, mas deixa o app aberto por mais tempo se o celular ficar largado.
- **"O app foi fechado" toda hora:** é o Android fechando o app para economizar bateria. No celular, abra
  **Configurações → Apps → Chrome → Bateria → Sem restrições** (os nomes mudam um pouco em cada celular).
- **Aviso de aparelho que você não usa:** cada aparelho conectado à sincronização entra numa lista com o nome
  que você deu. Se o celular foi trocado ou conectado de novo com outro nome, o nome antigo ficava lá e o Início
  avisava "não sincroniza". Agora o aviso tem o botão **"Não uso mais esse aparelho"**, e em **Ajustes →
  Sincronizar aparelhos** aparece a lista com a última vez de cada um e o botão **"Não uso mais"**. Tirar da lista
  vale em todos os aparelhos; se ele sincronizar de novo, volta sozinho. Aparelho parado há mais de 30 dias não
  gera mais aviso no Início (só aparece na lista).

## 6b2. Trazer VDs já feitas de um texto (ex.: administração do SBCD)

- **Onde:** **Ajustes → "Trazer VDs já feitas (colar o texto do SBCD ou arquivo .txt)"** (também no fim do
  Minhas VDs).
- **Como:** na administração do SBCD, abra a lista das suas visitas, selecione tudo, copie e cole no app (ou
  salve num arquivo .txt e escolha o arquivo) → **Conferir**.
- **O que o app procura em cada linha:** a **data** (se tiver a data de nascimento junto, vale a mais recente),
  a **casa** (prontuário, nome completo de alguém da casa, ou rua e número) e, se estiver escrito, o
  **desfecho** ("realizada", "ausente realizada", "ausência", "recusa") e o **motivo**. Lista agrupada por dia
  também funciona: uma linha com a data e as casas embaixo.
- **Antes de salvar** aparece o resumo: VDs novas, as que já estavam no app (mesma casa e mesmo dia: não
  repete) e as linhas sem casa reconhecida (ex.: número com várias casas; registre essas pela busca).
- **"Essas VDs já estão no sistema oficial"** (já vem marcado): entram como **lançadas**, fora da fila do Fast.
  Colar o mesmo texto de novo não duplica nada.
- **Rascunhos com relato pronto** (`data | dom código | casa | relato`): o app lê o relato para saber **quem
  estava** (nome de quem mora na casa; "ausente", "trabalhando" ou "na escola" logo depois do nome fica de
  fora), se foi **ninguém em casa** ou **recusa**, e os **temas de orientação** (dengue, vacinas, remédios,
  exames, consultas, alimentação). Confira na VD antes de lançar. O texto desses relatos também passa a
  alimentar as fichas (condições, remédios, P.A., casos), como as VDs feitas no app.

## 6c. App separado para colegas testarem ("VDs básico")

- **Link dos colegas:** **https://suzuya324.github.io/app-acs/basico/** (o seu continua sendo
  **https://suzuya324.github.io/app-acs/**). É outro app: outro nome ("VDs básico"), outro ícone na tela e
  **outro lugar para guardar os dados**. Os dois nunca se misturam, nem se forem abertos no mesmo celular.
- **O que tem:** só o essencial: **meta do mês**, **buscar a família**, **roteiro de hoje com as casas que
  faltam**, **VD com relato pronto** e **fila do Fast**. Abas: Início, Buscar, Roteiro, Fila e Ajustes.
- **Como o colega começa:** abre o link no **Chrome** do celular → 3 pontinhos → **Instalar app** → abre pelo
  ícone "VDs básico" → **Começar** → nome e meta → "Com dados de exemplo" (para conhecer) ou "Vazio" → cria o
  **PIN dele**. Depois carrega a área dele: Início → **Arquivo do SBCD** (o mesmo tipo de arquivo que você usou)
  ou **Planilha (CSV)**. Se estava com o exemplo, as casas inventadas saem e entra a área real.
- **Os dados de cada um ficam só no celular de cada um**, com o PIN dele. Você não vê os dados deles e eles
  não veem os seus. Não tem sincronização.
- **Avise os colegas:** sem backup, se o celular quebrar ou se esquecerem o PIN, perdem os dados do app
  (Ajustes → Backup, toda semana). O app não substitui o Fast: o lançamento oficial continua lá.
- **Atualizações:** quando você publica uma melhoria, os dois apps são montados de novo. O que mudar nas partes
  que os dois usam (busca, VD, relato, roteiro, meta) chega também aos colegas.

## 7. Rotina de segurança

- **Backup:** com a sincronização ligada, um backup por mês basta (garantia extra). Sem ela, toda
  semana. O app avisa na tela inicial.
- Guarde **duas cópias** do backup: uma no celular e outra fora (Drive ou PC).
- A **senha do backup** fica num lugar seguro, **separada do arquivo**. Sem ela, o backup não abre.
- **Esqueceu o PIN?** Não tem como recuperar: apague tudo (tela do PIN → "Esqueci o PIN") e use
  **"Já tenho um backup"**.
- **Celular novo ou dados do navegador apagados?** Abra o link, instale o app de novo e toque em
  **"Já tenho um backup"**.
- **Abrir com a digital (opcional, vem desligado):** Ajustes → **Abrir com a digital** → digite o PIN →
  **Ligar a digital** e encoste o dedo. Na tela do PIN aparece **👆 Abrir com a digital**. A digital fica no
  celular; o app só recebe um código que abre o PIN guardado embaralhado. Atenção: **qualquer digital
  cadastrada no celular** abre o app, e em alguns celulares a **senha da tela** também serve. Se outra pessoa
  usa o seu celular, deixe desligado. Ao trocar o PIN, a digital desliga. Só aparece em celulares e navegadores
  que têm o recurso (Chrome no Android recente, Safari no iPhone recente).
- **Foto de documento (cartão do SUS, receita…):** ficha da casa → **Documentos** → **📷 Guardar foto de
  documento** → escolha o documento e de quem é → **Tirar foto**. A foto é diminuída, trancada pelo PIN e fica
  **só neste aparelho**: não entra no backup nem vai para os outros aparelhos (se perder o celular ou apagar o
  app, ela some). Para ver, toque em **Ver**; **Apagar foto** apaga de verdade (não vai para a lixeira).
  Peça a autorização do paciente antes. Em alguns celulares a câmera também salva uma cópia na **galeria**:
  essa o app não tranca, então apague de lá. Total e "apagar todas" ficam em Ajustes → **Fotos de documento**.
- **Não** use o app em computador da unidade ou compartilhado.
- **Não** mande dados de pacientes (nomes, listas, prints) para ninguém, nem para o Claude, nem
  para o GitHub.

---

## 8. Verificação em duas etapas (fazer uma vez)

### GitHub (protege o código do app)
1. Entre em **github.com** pelo navegador, com **"Site para computador"** ligado no celular.
2. Toque na **sua foto** (canto de cima, à direita) → **Settings**.
3. No menu da esquerda: **Password and authentication**.
4. Em "Two-factor authentication", toque em **Enable two-factor authentication**.
5. Escolha **Authenticator app** e use um app autenticador (ex.: **Google Authenticator** ou
   **Microsoft Authenticator**, gratuitos na loja do celular): abra o app autenticador → **+** →
   **Ler código QR** → aponte para o QR da tela → digite o código de 6 números que aparecer.
6. **Baixe os "recovery codes"** (códigos de recuperação) e guarde num lugar seguro. Sem eles,
   se perder o celular, você perde o acesso à conta.

### GitHub: esconder o seu e-mail
1. Foto → **Settings** → **Emails** (menu da esquerda).
2. Marque **"Keep my email addresses private"**.
3. Marque **"Block command line pushes that expose my email"**.

### Google (protege o Drive, onde pode estar o backup)
1. Abra **myaccount.google.com** → **Segurança**.
2. Em "Como você faz login no Google", toque em **Verificação em duas etapas** → **Ativar**.
3. Siga os passos (confirmar pelo celular / SMS) e, se quiser, adicione o app autenticador.
4. Guarde os **códigos alternativos** (backup codes) num lugar seguro.

### GitHub: avisos de segurança e proteção da branch principal
1. Entre em **github.com/Suzuya324/app-acs** pelo navegador, com **"Site para computador"** ligado.
2. **Settings** (no alto da página do repositório) → **Code security** (menu da esquerda).
3. Ative **Dependabot alerts** e **Dependabot security updates** (botão **Enable** em cada um).
   O GitHub passa a avisar quando alguma peça do app tem falha conhecida e abre um pedido de correção.
4. Ainda em **Settings** → **Branches** → **Add branch ruleset** (ou "Add rule"): nome **main**,
   alvo **main**, marque **Require a pull request before merging** e **Block force pushes** → **Create**.
   Assim nada muda no app sem um pedido aceito por você.

### Se perder o celular
1. Em outro aparelho seu: Ajustes → **Sincronizar aparelhos** → **Trocar a chave**.
2. No GitHub: foto → **Settings** → **Developer settings** → **Fine-grained tokens** → apague a chave
   antiga.
3. Os dados no celular perdido continuam trancados pelo PIN (depois de 13 erros, ele espera 1 hora
   entre as tentativas).

### Celular
- Bloqueio de tela com **senha ou digital**.
- O **PIN do app** deve ser diferente da senha do celular e de qualquer outra senha.
