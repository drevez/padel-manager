# Configuração do Google Sheets

## 1. Instalar o Apps Script

1. Abrir a Google Sheet.
2. Aceder a `Extensões → Apps Script`.
3. Substituir todo o conteúdo de `Code.gs` pelo ficheiro [`apps-script/Code.gs`](../apps-script/Code.gs).
4. Em `Definições do projeto → Propriedades do script`, criar:
   - Nome: `APP_TOKEN`
   - Valor: uma palavra-passe longa e privada.
5. Guardar.

## 2. Publicar a Web App

1. `Implementar → Nova implementação`.
2. Tipo: `Aplicação Web`.
3. Executar como: `Eu`.
4. Acesso: `Qualquer pessoa`.
5. Copiar o URL completo terminado em `/exec`.
6. Na app, abrir `Google Sheets`, colar o URL e o mesmo token.

Depois de qualquer alteração ao `Code.gs`:

1. `Implementar → Gerir implementações`.
2. Editar a implementação.
3. Selecionar **Nova versão**.
4. Implementar novamente.

Guardar o código sem criar uma nova versão não atualiza o endpoint.

## 3. Folhas e colunas

### Alunos

| Coluna | Finalidade |
|---|---|
| `ID` ou `ALUNOS ID` | Identificador estável |
| `Nome Completo` | Nome |
| `Nível` | Nível atual |
| `Turma` | Turma semanal |
| `Clube` | Clube |
| `Telefone` | Contacto |
| `Email` | Contacto |
| `Notas` | Informação interna |
| `Ativo` | `Sim` ou `Não` |

A assiduidade não deve ser preenchida nesta folha. É calculada através de `Presenças`.

### Turmas

| Coluna | Finalidade |
|---|---|
| `Nome da Turma` | Chave da turma |
| `Nível` | Nível |
| `Dia` | Dia semanal |
| `Hora` | Hora de início |
| `Duração` | Minutos |
| `Clube` | Local |
| `Campo` | Campo |
| `Nº Max Alunos` | Capacidade |

O Apps Script cria a coluna `Duração` se estiver ausente.

### Presenças

| Coluna | Finalidade |
|---|---|
| `Data` | Data da ocorrência |
| `Turma` | Nome da turma ou ocorrência |
| `Nome do Aluno` | Participante |
| `Aluno ID` | ID, quando é aluno existente |
| `Nível` | Nível |
| `Estado` | `P`, `F` ou `A` |
| `Tipo Participante` | Turma, aluno externo, convidado, pack etc. |
| `Motivo` | Compensação, pack, substituição etc. |

### Sessões

Folha de histórico pedagógico. A app reconhece colunas como `Data`, `Turma`, `Nível`, `Tema/Foco`, `Exercício 1-3` e `Notas do Treinador`.

### Pedidos

Criada automaticamente:

`ID`, `Data Pedido`, `Nome`, `Telefone`, `Email`, `Tipo`, `Nível`, `Turma Interesse`, `Estado`, `Notas`.

### Packs

Criada automaticamente:

`ID`, `Data Compra`, `Comprador`, `Telefone`, `Email`, `Nº Pessoas`, `Participantes`, `Nº Aulas`, `Estado`, `Notas`.

### Calendário

Criada automaticamente:

| Coluna | Finalidade |
|---|---|
| `ID` | Identificador |
| `Data` | Data específica |
| `Tipo` | Alteração, Cancelamento, Aula extra, Pack, Substituição ou Turma pontual |
| `Turma` | Nome apresentado |
| `Hora` | Hora |
| `Duração` | Minutos |
| `Campo` | Campo |
| `Dada por` | Eu, Outro professor ou Não dada |
| `Motivo` | Férias, doença, feriado, Aula avulsa, Aula experimental, Evento etc. |
| `Notas` | Local, participantes e observações |
| `Pack ID` | Ligação opcional ao pack |

### Avulsa, experimental e pack

- `Aula avulsa`: uma sessão única paga. Em `Calendário`: `Tipo = Turma pontual`, `Motivo = Aula avulsa`.
- `Aula experimental`: primeira experiência de um potencial aluno. Em `Calendário`: `Tipo = Turma pontual`, `Motivo = Aula experimental`; ou participante experimental numa turma existente.
- `Pack`: pelo menos duas sessões compradas antecipadamente. A compra fica em `Packs`; cada sessão fica em `Calendário` com `Tipo = Pack` e `Pack ID`.
- `Aula extra`: ocorrência adicional de uma turma semanal existente. Não cria pack nem representa uma avulsa.

## 4. Segurança e comportamento

- O token é obrigatório em todas as escritas.
- As leituras não incluem o token.
- O script usa bloqueio de documento para evitar escritas simultâneas.
- Arquivar alunos preserva todos os campos.
- Turmas com alunos ativos não podem ser apagadas.
- As folhas e colunas operacionais são criadas automaticamente quando necessário.

## 5. Diagnóstico

Testar leitura:

`<URL_EXEC>?sheet=Alunos`

Deve devolver JSON.

Se uma nova coluna ou funcionalidade não aparecer:

- Confirmar que foi publicada uma **Nova versão**.
- Confirmar que a app está ligada ao URL `/exec` correto.
- Recarregar a app após guardar o URL.
