# Padel Coach Manager

Aplicação web para gerir alunos, turmas, calendário, presenças, packs e horas de aulas de padel, usando Google Sheets como base de dados.

## Funcionalidades

- Dashboard com aulas do dia, assiduidade e horas dadas por semana/mês.
- Alunos ativos e arquivados, sem apagar o histórico.
- Turmas semanais com dia, hora, duração, nível, capacidade, clube e campo.
- Assiduidade calculada automaticamente a partir da folha `Presenças`.
- Chamada por data com presente, falta e atraso.
- Inclusão de alunos de outras turmas e convidados.
- Pedidos de interesse, lista de espera e aulas experimentais.
- Packs para uma ou várias pessoas, com saldo de sessões.
- Calendário real com alterações, cancelamentos, aulas extra e duração.
- Substituições de colegas, incluindo várias datas.
- Aulas pontuais: avulsa, experimental, evento ou clínica.
- Registo do motivo de cancelamento e de aulas dadas por outro professor.
- Biblioteca incorporada com 77 exercícios, pesquisa e filtros por nível e objetivo.
- Interface responsiva em português e inglês.

## Tipos de aula

| Tipo | Utilização |
|---|---|
| Turma semanal | Aula recorrente criada no separador `Horário` |
| Aula extra | Sessão adicional de uma turma semanal já existente |
| Alteração | Mudança pontual de uma aula semanal |
| Cancelamento | Cancela apenas uma ocorrência e guarda o motivo |
| Aula avulsa | Uma única aula paga, sem saldo nem compromisso futuro |
| Aula experimental | Primeira experiência de um potencial aluno, gratuita ou com regra própria |
| Pack | Compra antecipada de várias aulas, com saldo de sessões |
| Substituição | Aula de um colega coberta pelo utilizador |
| Evento/clínica | Sessão única especial |

Regras:

- Uma aula avulsa nunca cria saldo.
- Um pack tem pelo menos duas aulas, guarda um saldo e cada marcação reduz as sessões por agendar.
- Um pedido de aula experimental é apenas um contacto. Quando for marcado, pode entrar numa turma existente ou ser criada uma aula experimental própria.
- Uma aula extra pertence a uma turma semanal existente; não é sinónimo de aula avulsa.

No Google Sheets, aulas avulsas, experimentais, eventos e clínicas usam `Tipo = Turma pontual`; o campo `Motivo` guarda a categoria comercial.

## Ficheiros

- `padel_coach_app.html`: aplicação completa.
- `apps-script/Code.gs`: backend para Google Sheets.
- `docs/google-sheets-setup.md`: instalação e estrutura das folhas.
- `docs/PRODUCT_REVIEW.md`: estado atual e evolução recomendada.

## Executar localmente

```bash
python3 -m http.server 8000
```

Abrir:

`http://127.0.0.1:8000/padel_coach_app.html`

Também existe `index.html`, por isso `http://127.0.0.1:8000/` redireciona para a app.

## Vercel

O projeto é uma app estática. O ficheiro `vercel.json` encaminha o domínio raiz `/` para `padel_coach_app.html`, evitando erro 404 quando se abre o URL principal do deploy.

## Login

A app tem Google Login antes de carregar dados do Google Sheets.

Emails permitidos:

- `marisarevez@gmail.com`
- `daniela.c.revez@gmail.com`
- `danielasousacoutinho@gmail.com`

Para ativar:

1. Vai ao Google Cloud Console.
2. Cria ou escolhe um projeto.
3. Vai a `APIs & Services` > `Credentials`.
4. Cria `OAuth client ID` do tipo `Web application`.
5. Em `Authorized JavaScript origins`, adiciona o domínio do Vercel, por exemplo `https://o-teu-projeto.vercel.app`.
6. Copia o `Client ID`.
7. Em `padel_coach_app.html`, substitui `COLOCA_AQUI_O_GOOGLE_CLIENT_ID.apps.googleusercontent.com` pelo teu Client ID.

Para alterar emails permitidos, edita `allowedEmails` em `padel_coach_app.html`.

Nota importante: Google Login na app impede o uso normal e evita carregar dados antes do login, mas a whitelist continua no browser. Para máxima proteção, a próxima evolução deve mover as chamadas ao Google Sheets para uma API no servidor.

## Multi-app

Depois do Google Login, a app pode apresentar uma lista de apps/organizações disponíveis por email.

Neste momento:

- `marisarevez@gmail.com` entra diretamente em `Padel Coach Daniela`.
- `daniela.c.revez@gmail.com` entra diretamente em `Padel Coach Daniela`.
- `danielasousacoutinho@gmail.com` vê um seletor de apps.

As apps estão configuradas em `APP_CONFIGS` dentro de `padel_coach_app.html`. Cada app pode ter o seu próprio Google Sheet, Apps Script URL e lista de emails permitidos. A segunda app existe como placeholder e fica desativada até ter configurações próprias.

## Google Sheets

A app lê e escreve através de um Google Apps Script publicado como Web App. O URL e o token são guardados apenas no `localStorage` do browser.

Folhas utilizadas:

- `Alunos`
- `Turmas`
- `Presenças`
- `Sessões`
- `Pedidos`
- `Packs`
- `Calendário`

`Pedidos`, `Packs` e `Calendário` são criadas automaticamente na primeira gravação. As colunas adicionais de `Turmas`, `Presenças` e `Calendário` também são acrescentadas automaticamente pelo Apps Script atualizado.

## Regras importantes

- Arquivar um aluno altera apenas `Ativo` para `Não`; não apaga a linha.
- O botão de eliminação definitiva de alunos foi removido.
- Presente (`P`) e atraso (`A`) contam como presença; falta (`F`) conta como ausência.
- As horas dadas são calculadas a partir de chamadas guardadas.
- Aulas canceladas, não dadas ou dadas por outro professor não entram nas horas pessoais.
- A duração predefinida é 60 minutos, mas pode ser alterada.
- Alterar apenas o código no editor do Apps Script não atualiza o endpoint: é obrigatório publicar uma **Nova versão**.

## Limitações atuais

- Não existe autenticação nem separação entre vários treinadores.
- O token do Apps Script protege escrita básica, mas não substitui autorização de servidor.
- Google Sheets é adequado para uso individual ou equipa pequena, não para elevada concorrência.
- O assistente de IA ainda não usa um endpoint seguro de produção.
