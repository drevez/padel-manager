var TABS_VALIDAS = ['Alunos', 'Turmas', 'Locais', 'Presenças', 'Sessões', 'Pedidos', 'Packs', 'Calendário'];
var APP_TOKEN = PropertiesService.getScriptProperties().getProperty('APP_TOKEN');

function doGet(e) {
  try {
    var tabName = String((e && e.parameter && e.parameter.sheet) || 'Alunos').trim();

    if (TABS_VALIDAS.indexOf(tabName) === -1) {
      return resposta({erro: 'Tab não encontrada: ' + tabName});
    }

    var tabela = obterTabela(tabName);
    var rows = [];

    for (var rowIndex = tabela.headerRowIndex + 1; rowIndex < tabela.data.length; rowIndex++) {
      var row = tabela.data[rowIndex];
      if (linhaVazia(row)) continue;

      var obj = {};
      for (var columnIndex = 0; columnIndex < tabela.headers.length; columnIndex++) {
        var header = tabela.headers[columnIndex];
        if (header) obj[header] = row[columnIndex];
      }
      rows.push(obj);
    }

    return resposta(rows);
  } catch (err) {
    return resposta({erro: mensagemErro(err)});
  }
}

function doPost(e) {
  var lock = LockService.getDocumentLock();

  try {
    lock.waitLock(10000);

    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('Pedido sem conteúdo');
    }

    var payload = JSON.parse(e.postData.contents);

    if (payload.token !== APP_TOKEN) {
      throw new Error('Token de escrita inválido');
    }

    if (['Alunos','Turmas','Presenças','Pedidos','Packs','Calendário'].indexOf(payload.sheet) === -1) {
      throw new Error('Operação não permitida nesta tab');
    }

    if (payload.action === 'probe') {
      return resposta({status: 'ok', mode: 'read-write'});
    }

    if (payload.sheet === 'Pedidos') garantirTab('Pedidos', ['ID','Data Pedido','Nome','Telefone','Email','Tipo','Nível','Turma Interesse','Estado','Notas']);
    if (payload.sheet === 'Packs') garantirTab('Packs', ['ID','Data Compra','Comprador','Telefone','Email','Nº Pessoas','Participantes','Nº Aulas','Estado','Notas']);
    if (payload.sheet === 'Turmas') garantirColunas('Turmas', ['Duração']);
    if (payload.sheet === 'Calendário') {
      garantirTab('Calendário', ['ID','Data','Tipo','Turma','Hora','Duração','Campo','Dada por','Motivo','Notas','Pack ID']);
      garantirColunas('Calendário', ['Duração','Dada por','Motivo','Pack ID']);
    }
    var tabela = obterTabela(payload.sheet);
    if (payload.sheet === 'Presenças' && payload.action === 'saveAttendance') {
      return guardarPresencas(tabela, payload);
    }
    if ((payload.sheet === 'Pedidos' || payload.sheet === 'Packs' || payload.sheet === 'Calendário')) {
      return crudGenerico(tabela, payload);
    }
    var keyColumn = -1;
    var keyHeader = '';
    var sheet = payload.sheet;

    for (var i = 0; i < tabela.headers.length; i++) {
      var h = tabela.headers[i].trim().toUpperCase();
      if (sheet === 'Alunos') {
        if (h === 'ALUNOS ID' || h === 'ID' || h === 'STUDENT ID') {
          keyColumn = i;
          keyHeader = tabela.headers[i];
          break;
        }
      } else if (sheet === 'Turmas') {
        if (h === 'NOME DA TURMA' || h === 'NOME TURMA' || h === 'CLASS NAME' || h === 'NAME') {
          keyColumn = i;
          keyHeader = tabela.headers[i];
          break;
        }
      }
    }

    if (keyColumn < 0) {
      throw new Error('Coluna-chave não encontrada na folha: ' + (sheet === 'Alunos' ? 'ALUNOS ID' : 'Nome da Turma'));
    }

    if (payload.action === 'create') {
      return criarRegisto(tabela, payload, keyHeader, keyColumn);
    }

    var rowIndex = encontrarLinha(tabela, keyColumn, payload.key);
    if (rowIndex < 0) {
      throw new Error('Registo não encontrado');
    }

    if (payload.action === 'update') {
      return atualizarRegisto(tabela, payload, rowIndex, keyHeader);
    }

    if (payload.action === 'delete') {
      if (payload.sheet === 'Turmas') {
        validarTurmaSemAlunos(payload.key);
      }
      tabela.ws.deleteRow(rowIndex + 1);
      SpreadsheetApp.flush();
      return resposta({status: 'ok'});
    }

    throw new Error('Ação inválida: ' + payload.action);
  } catch (err) {
    return resposta({status: 'error', erro: mensagemErro(err)});
  } finally {
    try {
      lock.releaseLock();
    } catch (ignore) {
      // O bloqueio pode não ter sido adquirido.
    }
  }
}

function garantirTab(name, headers) {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var ws = spreadsheet.getSheetByName(name);
  if (!ws) {
    ws = spreadsheet.insertSheet(name);
    ws.getRange(1, 1, 1, headers.length).setValues([headers]);
    ws.setFrozenRows(1);
  }
  return ws;
}

function garantirColunas(name, headers) {
  var tabela = obterTabela(name);
  var ws = tabela.ws;
  var existing = tabela.headers;
  var additions = headers.filter(function(header) {
    return encontrarColuna(existing, [header]) < 0;
  });
  if (additions.length) {
    ws.getRange(tabela.headerRowIndex + 1, existing.length + 1, 1, additions.length).setValues([additions]);
  }
}

function crudGenerico(tabela, payload) {
  var idColumn = encontrarColuna(tabela.headers, ['ID']);
  if (idColumn < 0) throw new Error('Coluna ID não encontrada');
  if (payload.action === 'create') {
    var maxId = 0;
    for (var i=tabela.headerRowIndex+1;i<tabela.data.length;i++) {
      var value = Number(tabela.data[i][idColumn]);
      if (!isNaN(value) && value > maxId) maxId = value;
    }
    var values = copiarObjeto(payload.values || {});
    values.ID = maxId + 1;
    tabela.ws.appendRow(tabela.headers.map(function(header){ return temPropriedade(values,header) ? values[header] : ''; }));
    SpreadsheetApp.flush();
    return resposta({status:'ok',key:values.ID});
  }
  var rowIndex = encontrarLinha(tabela,idColumn,payload.key);
  if (rowIndex < 0) throw new Error('Registo não encontrado');
  if (payload.action === 'delete') {
    tabela.ws.deleteRow(rowIndex+1);
    SpreadsheetApp.flush();
    return resposta({status:'ok'});
  }
  if (payload.action === 'update') {
    var row = tabela.data[rowIndex].slice();
    var updateValues = payload.values || {};
    for (var c=0;c<tabela.headers.length;c++) {
      if (temPropriedade(updateValues,tabela.headers[c])) row[c]=updateValues[tabela.headers[c]];
    }
    tabela.ws.getRange(rowIndex+1,1,1,tabela.headers.length).setValues([row.slice(0,tabela.headers.length)]);
    SpreadsheetApp.flush();
    return resposta({status:'ok',key:payload.key});
  }
  throw new Error('Ação inválida');
}

function guardarPresencas(tabela, payload) {
  if (!payload.date || !payload.className || !payload.records || !payload.records.length) {
    throw new Error('Data, turma e alunos são obrigatórios');
  }

  tabela = garantirColunasPresencas(tabela);
  var dataColumn = encontrarColuna(tabela.headers, ['DATA', 'DATE']);
  var classColumn = encontrarColuna(tabela.headers, ['TURMA', 'CLASS']);
  var studentColumn = encontrarColuna(tabela.headers, ['NOME DO ALUNO', 'ALUNO', 'STUDENT NAME', 'STUDENT']);
  var studentIdColumn = encontrarColuna(tabela.headers, ['ALUNO ID', 'STUDENT ID']);
  if (dataColumn < 0 || classColumn < 0 || studentColumn < 0) {
    throw new Error('Cabeçalhos obrigatórios não encontrados em Presenças');
  }

  var updated = 0;
  var created = 0;
  for (var recordIndex = 0; recordIndex < payload.records.length; recordIndex++) {
    var record = payload.records[recordIndex];
    var matches = [];

    for (var rowIndex = tabela.headerRowIndex + 1; rowIndex < tabela.data.length; rowIndex++) {
      var row = tabela.data[rowIndex];
      if (
        normalizarData(row[dataColumn]) === normalizarData(payload.date) &&
        String(row[classColumn]).trim() === String(payload.className).trim() &&
        (
          record.studentId && studentIdColumn >= 0
            ? String(row[studentIdColumn]).trim() === String(record.studentId).trim()
            : String(row[studentColumn]).trim() === String(record.student).trim()
        )
      ) {
        matches.push(rowIndex);
      }
    }

    var values = {
      'Data': payload.date,
      'Turma': payload.className,
      'Nome do Aluno': record.student,
      'Aluno ID': record.studentId || '',
      'Nível': record.level || '',
      'Estado': record.status || 'P',
      'Tipo Participante': record.participantType || 'Turma',
      'Motivo': record.reason || ''
    };
    var newRow = [];
    for (var columnIndex = 0; columnIndex < tabela.headers.length; columnIndex++) {
      var value = obterValorPresenca(values, tabela.headers[columnIndex]);
      newRow.push(value !== undefined ? value : '');
    }

    if (matches.length) {
      for (var matchIndex = 0; matchIndex < matches.length; matchIndex++) {
        tabela.ws.getRange(matches[matchIndex] + 1, 1, 1, tabela.headers.length).setValues([newRow]);
      }
      updated++;
    } else {
      tabela.ws.appendRow(newRow);
      created++;
    }
  }

  SpreadsheetApp.flush();
  return resposta({status:'ok', created:created, updated:updated});
}

function garantirColunasPresencas(tabela) {
  var required = ['Aluno ID', 'Tipo Participante', 'Motivo'];
  var missing = [];
  for (var index = 0; index < required.length; index++) {
    if (encontrarColuna(tabela.headers, [required[index].toUpperCase()]) < 0) {
      missing.push(required[index]);
    }
  }
  if (!missing.length) return tabela;

  var startColumn = tabela.headers.length + 1;
  tabela.ws.getRange(tabela.headerRowIndex + 1, startColumn, 1, missing.length).setValues([missing]);
  return obterTabela('Presenças');
}

function encontrarColuna(headers, options) {
  for (var index = 0; index < headers.length; index++) {
    var header = String(headers[index]).trim().toUpperCase();
    if (options.indexOf(header) >= 0) return index;
  }
  return -1;
}

function obterValorPresenca(values, header) {
  var key = String(header).trim().toUpperCase();
  if (key === 'DATA' || key === 'DATE') return values['Data'];
  if (key === 'TURMA' || key === 'CLASS') return values['Turma'];
  if (key === 'NOME DO ALUNO' || key === 'ALUNO' || key === 'STUDENT NAME' || key === 'STUDENT') return values['Nome do Aluno'];
  if (key === 'NÍVEL' || key === 'NIVEL' || key === 'LEVEL') return values['Nível'];
  if (key === 'ESTADO' || key === 'STATUS') return values['Estado'];
  if (key === 'ALUNO ID' || key === 'STUDENT ID') return values['Aluno ID'];
  if (key === 'TIPO PARTICIPANTE' || key === 'TIPO' || key === 'PARTICIPANT TYPE') return values['Tipo Participante'];
  if (key === 'MOTIVO' || key === 'REASON') return values['Motivo'];
  return undefined;
}

function normalizarData(value) {
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  var text = String(value || '').trim();
  var pt = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (pt) return pt[3] + '-' + pt[2] + '-' + pt[1];
  return text.substring(0, 10);
}

function criarRegisto(tabela, payload, keyHeader, keyColumn) {
  var values = copiarObjeto(payload.values || {});

  if (payload.sheet === 'Alunos') {
    var maxId = 0;
    for (var index = tabela.headerRowIndex + 1; index < tabela.data.length; index++) {
      var id = Number(tabela.data[index][keyColumn]);
      if (!isNaN(id) && id > maxId) maxId = id;
    }
    values['ALUNOS ID'] = maxId + 1;
  }

  var row = [];
  for (var columnIndex = 0; columnIndex < tabela.headers.length; columnIndex++) {
    var header = tabela.headers[columnIndex];
    var val = obterValorParaCabecalho(values, header, payload.sheet);
    row.push(val !== undefined ? val : '');
  }

  tabela.ws.appendRow(row);
  SpreadsheetApp.flush();

  var keyVal = '';
  if (payload.sheet === 'Alunos') {
    keyVal = values['ALUNOS ID'];
  } else {
    var nameVal = obterValorParaCabecalho(values, keyHeader, payload.sheet);
    keyVal = nameVal !== undefined ? nameVal : payload.key;
  }
  return resposta({status: 'ok', key: keyVal});
}

function atualizarRegisto(tabela, payload, rowIndex, keyHeader) {
  var row = tabela.data[rowIndex].slice();
  var values = payload.values || {};

  for (var columnIndex = 0; columnIndex < tabela.headers.length; columnIndex++) {
    var header = tabela.headers[columnIndex];
    var val = obterValorParaCabecalho(values, header, payload.sheet);
    if (val !== undefined) {
      row[columnIndex] = val;
    }
  }

  tabela.ws
    .getRange(rowIndex + 1, 1, 1, tabela.headers.length)
    .setValues([row.slice(0, tabela.headers.length)]);
  SpreadsheetApp.flush();

  var newNameVal = obterValorParaCabecalho(values, 'Nome da Turma', payload.sheet);
  if (
    payload.sheet === 'Turmas' &&
    newNameVal &&
    String(newNameVal) !== String(payload.key)
  ) {
    atualizarNomeTurmaNosAlunos(payload.key, newNameVal);
  }

  return resposta({
    status: 'ok',
    key: obterValorParaCabecalho(values, keyHeader, payload.sheet) || payload.key
  });
}

function obterTabela(tabName) {
  if (TABS_VALIDAS.indexOf(tabName) === -1) {
    throw new Error('Tab não autorizada: ' + tabName);
  }

  var ws = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tabName);
  if (!ws) throw new Error('Tab não existe: ' + tabName);

  var data = ws.getDataRange().getValues();
  if (data.length < 1) {
    throw new Error('A tab está vazia: ' + tabName);
  }

  var headerRowIndex = -1;
  for (var r = 0; r < Math.min(data.length, 10); r++) {
    var row = data[r];
    var isHeaderRow = false;
    for (var c = 0; c < row.length; c++) {
      var val = String(row[c]).trim().toUpperCase();
      if (tabName === 'Alunos' && (val === 'ALUNOS ID' || val === 'ID' || val === 'STUDENT ID')) {
        isHeaderRow = true;
        break;
      }
      if (tabName === 'Turmas' && (val === 'NOME DA TURMA' || val === 'NOME TURMA' || val === 'CLASS NAME' || val === 'NAME')) {
        isHeaderRow = true;
        break;
      }
      if (tabName === 'Presenças' && (val === 'TURMA' || val === 'CLASS' || val === 'ESTADO' || val === 'STATUS')) {
        isHeaderRow = true;
        break;
      }
      if (tabName === 'Sessões' && (val === 'TEMA/FOCO' || val === 'TEMA' || val === 'FOCUS' || val === 'THEME')) {
        isHeaderRow = true;
        break;
      }
      if ((tabName === 'Pedidos' || tabName === 'Packs' || tabName === 'Calendário') && val === 'ID') {
        isHeaderRow = true;
        break;
      }
    }
    if (isHeaderRow) {
      headerRowIndex = r;
      break;
    }
  }

  if (headerRowIndex === -1) {
    headerRowIndex = 0;
  }

  var headers = [];
  for (var index = 0; index < data[headerRowIndex].length; index++) {
    headers.push(String(data[headerRowIndex][index]));
  }

  return {
    ws: ws,
    data: data,
    headers: headers,
    headerRowIndex: headerRowIndex
  };
}

function encontrarLinha(tabela, keyColumn, key) {
  for (var index = tabela.headerRowIndex + 1; index < tabela.data.length; index++) {
    if (String(tabela.data[index][keyColumn]).trim() === String(key).trim()) {
      return index;
    }
  }
  return -1;
}

function validarTurmaSemAlunos(className) {
  var alunos = obterTabela('Alunos');
  
  var turmaColumn = -1;
  var ativoColumn = -1;
  for (var i = 0; i < alunos.headers.length; i++) {
    var h = alunos.headers[i].trim().toUpperCase();
    if (h === 'TURMA' || h === 'CLASS') turmaColumn = i;
    if (h === 'ATIVO' || h === 'ACTIVE') ativoColumn = i;
  }

  if (turmaColumn < 0) {
    throw new Error('Coluna Turma não encontrada na tab Alunos');
  }

  for (var index = alunos.headerRowIndex + 1; index < alunos.data.length; index++) {
    var row = alunos.data[index];
    var estado = ativoColumn < 0 ? 'Sim' : String(row[ativoColumn]);
    var ativa = ['Não', 'No', 'false', '0'].indexOf(estado.trim()) === -1;

    if (ativa && String(row[turmaColumn]).trim() === String(className).trim()) {
      throw new Error('A turma ainda tem alunos ativos associados');
    }
  }
}

function atualizarNomeTurmaNosAlunos(oldName, newName) {
  var alunos = obterTabela('Alunos');
  
  var turmaColumn = -1;
  for (var i = 0; i < alunos.headers.length; i++) {
    var h = alunos.headers[i].trim().toUpperCase();
    if (h === 'TURMA' || h === 'CLASS') {
      turmaColumn = i;
      break;
    }
  }

  if (turmaColumn < 0) {
    throw new Error('Coluna Turma não encontrada na tab Alunos');
  }

  var updates = alunos.data.slice(alunos.headerRowIndex + 1);
  var changed = false;

  for (var index = 0; index < updates.length; index++) {
    if (String(updates[index][turmaColumn]).trim() === String(oldName).trim()) {
      updates[index][turmaColumn] = newName;
      changed = true;
    }
  }

  if (changed && updates.length) {
    var cleanRows = [];
    for (var rowIndex = 0; rowIndex < updates.length; rowIndex++) {
      cleanRows.push(updates[rowIndex].slice(0, alunos.headers.length));
    }
    alunos.ws
      .getRange(alunos.headerRowIndex + 2, 1, cleanRows.length, alunos.headers.length)
      .setValues(cleanRows);
  }
}

function linhaVazia(row) {
  for (var index = 0; index < row.length; index++) {
    if (row[index] !== '') return false;
  }
  return true;
}

function copiarObjeto(source) {
  var target = {};
  for (var key in source) {
    if (temPropriedade(source, key)) target[key] = source[key];
  }
  return target;
}

function temPropriedade(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function mensagemErro(err) {
  return err && err.message ? err.message : String(err);
}

function resposta(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function obterValorParaCabecalho(values, header, sheetName) {
  var h = header.trim().toUpperCase();
  
  var cleanValues = {};
  for (var key in values) {
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      cleanValues[key.trim().toUpperCase()] = values[key];
    }
  }
  
  if (sheetName === 'Alunos') {
    if (h === 'ALUNOS ID' || h === 'ID' || h === 'STUDENT ID') {
      return cleanValues['ALUNOS ID'];
    }
    if (h === 'NOME COMPLETO' || h === 'NOME' || h === 'FULL NAME' || h === 'NAME') {
      return cleanValues['NOME COMPLETO'];
    }
    if (h === 'NÍVEL' || h === 'NIVEL' || h === 'LEVEL') {
      return cleanValues['NÍVEL'];
    }
    if (h === 'TURMA' || h === 'CLASS') {
      return cleanValues['TURMA'];
    }
    if (h === '🟢 CLUBE (AUTO)' || h === 'CLUBE (AUTO)' || h === 'CLUBE' || h === 'CLUB') {
      return cleanValues['CLUBE'];
    }
    if (h === 'TELEFONE' || h === 'PHONE') {
      return cleanValues['TELEFONE'];
    }
    if (h === 'EMAIL' || h === 'E-MAIL') {
      return cleanValues['EMAIL'];
    }
    if (h === 'NOTAS' || h === 'NOTES') {
      return cleanValues['NOTAS'];
    }
    if (h === 'ATIVO' || h === 'ACTIVE') {
      return cleanValues['ATIVO'];
    }
  } else if (sheetName === 'Turmas') {
    if (h === 'NOME DA TURMA' || h === 'NOME TURMA' || h === 'CLASS NAME' || h === 'NAME') {
      return cleanValues['NOME DA TURMA'];
    }
    if (h === 'NÍVEL' || h === 'NIVEL' || h === 'LEVEL') {
      return cleanValues['NÍVEL'];
    }
    if (h === 'DIA' || h === 'DAY') {
      return cleanValues['DIA'];
    }
    if (h === 'HORA' || h === 'TIME') {
      return cleanValues['HORA'];
    }
    if (h === 'DURAÇÃO' || h === 'DURACAO' || h === 'DURATION') {
      return cleanValues['DURAÇÃO'];
    }
    if (h === 'CAMPO Nº' || h === 'CAMPO' || h === 'COURT') {
      return cleanValues['CAMPO'];
    }
    if (h === '🟢 CLUBE (AUTO)' || h === 'CLUBE (AUTO)' || h === 'CLUBE' || h === 'CLUB') {
      return cleanValues['CLUBE'];
    }
    if (h === 'Nº MAX' || h === 'Nº MAX ALUNOS' || h === 'MAX STUDENTS') {
      return cleanValues['Nº MAX ALUNOS'];
    }
  }
  
  for (var k in cleanValues) {
    if (k === h) return cleanValues[k];
  }
  
  return undefined;
}
