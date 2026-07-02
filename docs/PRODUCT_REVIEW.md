# Revisão do Produto

## Estado atual

O protótipo já suporta a operação diária de um treinador individual:

- Gestão de alunos e arquivo seguro.
- Turmas semanais com duração.
- Calendário com ocorrências e exceções.
- Chamada, convidados e compensações.
- Assiduidade automática.
- Pedidos, lista de espera e aulas experimentais.
- Packs e respetivo saldo.
- Substituições de colegas.
- Turmas pontuais.
- Cancelamentos com motivo.
- Horas dadas por semana e mês.

## Modelo funcional

Existem duas camadas:

1. `Turmas`: horário semanal recorrente.
2. `Calendário`: acontecimentos numa data específica.

Tipos de calendário:

- `Alteração`
- `Cancelamento`
- `Aula extra`
- `Pack`
- `Substituição`
- `Turma pontual`

`Turma pontual` é o tipo técnico usado para aulas avulsas, experimentais, eventos e clínicas. A categoria concreta fica em `Motivo`. Packs permanecem separados porque têm compra, pelo menos duas aulas e saldo próprio.

As horas são apuradas a partir de ocorrências com chamada em `Presenças`. Cancelamentos e aulas dadas por outro professor são excluídos.

## Riscos atuais

### Dados e segurança

- Não existe autenticação por utilizador.
- O token fica no browser.
- Não existe auditoria de alterações.
- Google Sheets pode ter conflitos com vários utilizadores simultâneos.
- A eliminação de turmas e eventos ainda é definitiva.

### Consistência

- Participantes de packs e eventos são guardados como texto nas notas.
- Não existe uma tabela relacional de inscrições.
- A contagem de horas depende da chamada ter sido guardada.
- Eventos com nomes iguais podem tornar a associação de participantes ambígua.

### Produto

- Não existe gestão financeira de pagamentos ou créditos.
- Não existem notificações.
- Não existe portal do aluno.
- O funcionamento offline é limitado.

## Próximas prioridades

1. Histórico/auditoria e recuperação de dados.
2. Perfis de treinador e permissões.
3. Inscrições relacionais entre alunos e turmas.
4. Participantes estruturados em packs e eventos.
5. Relatório de horas por professor, clube e tipo de aula.
6. Exportação mensal para faturação ou pagamento.
7. PWA com fila offline para chamadas.
8. Notificações de cancelamento e lembretes.

## Arquitetura futura

Para utilização multiutilizador:

- Next.js com TypeScript.
- PostgreSQL.
- Autenticação com organizações e funções.
- API validada no servidor.
- Registo de auditoria.
- Backups e recuperação.
- Jobs para notificações.

O Google Sheets pode continuar como exportação/relatório, deixando de ser a base transacional principal.
