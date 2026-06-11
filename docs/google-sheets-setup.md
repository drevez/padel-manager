# Google Sheets Setup for Padel Coach Manager

This document explains how to prepare Google Sheets and Apps Script to supply live data to `padel_coach_app.html`.

## Required Sheets tabs

Create these tabs in your Google Sheet:
- `Alunos`
- `Turmas`
- `Presenças`
- `Sessões`

Each tab must contain a header row.

## Recommended column headers

### Alunos

| Header (PT) | Header (EN) | Description |
|---|---|---|
| Nome Completo / Nome | Full Name / Name | Student full name |
| Nível / Nivel / Level | Level | Student level |
| Turma / Class | Class | Assigned class name |
| Clube / Club | Club | Club or location |
| Assiduidade / Attendance | Attendance | Attendance percentage |
| Notas / Notes | Notes | Optional notes |
| Telefone / Phone | Phone | Optional phone number |
| Ativo / Active | Active | Use `Sim` / `Yes` to include or `Não` / `No` to exclude |

### Turmas

| Header (PT) | Header (EN) | Description |
|---|---|---|
| Nome da Turma / Nome Turma | Class Name | Class label displayed in the app |
| Dia / Day | Day | Day of week (Segunda/Tuesday etc.) |
| Hora / Time | Time | Class time |
| Campo Nº / Campo / Court | Court | Court number or name |
| Clube / Club | Club | Club or court location |
| Nº Max / Max Students | Max Students | Maximum students in the class |

### Presenças

| Header (PT) | Header (EN) | Description |
|---|---|---|
| Turma / Class | Class | Class name matching `Turmas` / student class |
| Nome / Student Name | Student Name | Student name matching `Alunos` |
| Estado / Status | Status | Attendance status codes: `P`, `A`, `L`, `F` |
| Data / Date | Date | Date of attendance |

### Sessões

| Header (PT) | Header (EN) | Description |
|---|---|---|
| Data / Date | Date | Session date |
| Turma / Class | Class | Class name |
| Nível / Level | Level | Session level |
| Tema/Foco / Focus / Theme | Theme | Main session theme |
| Exercício 1 / Exercise 1 | Exercise 1 | First exercise name |
| Exercício 2 / Exercise 2 | Exercise 2 | Second exercise name |
| Exercício 3 / Exercise 3 | Exercise 3 | Third exercise name |
| Notas do Treinador / Coach Notes | Notes | Optional coach notes |

## Apps Script code

Use this Google Apps Script in `Extensões → Apps Script`:

```javascript
function doGet(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  const tab = e.parameter.sheet || 'Alunos';
  const ws = sheet.getSheetByName(tab);
  const data = ws.getDataRange().getValues();
  const headers = data[1]; // row 2 = headers
  const rows = data.slice(2).map(row => {
    let obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
  return ContentService
    .createTextOutput(JSON.stringify(rows))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  const ws = sheet.getSheetByName(payload.sheet);
  ws.appendRow(payload.row);
  return ContentService
    .createTextOutput(JSON.stringify({status:'ok'}))
    .setMimeType(ContentService.MimeType.JSON);
}
```

## Deploy as Web App

1. Click `Implementar` → `Nova implementação`.
2. Choose `Aplicação web` / `Web app`.
3. Set `Quem tem acesso` / `Who has access` to `Qualquer pessoa` / `Anyone`.
4. Deploy and copy the `exec` URL.
5. Paste the URL into the app setup tab and test the connection.

## Notes

- The app reads each sheet via the `sheet` query string parameter.
- The data normalization code accepts both Portuguese and English header names.
- If the app returns a network or CORS error, ensure the Web App deployment access is set to `Anyone`.
