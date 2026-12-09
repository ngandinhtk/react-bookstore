/**
 * This API can access only:
 *   - the existing "Book Manage" tab (list/append/update/delete)
 *   - the existing order tab with gid 328326034 (append orders only)
 * It never creates/deletes tabs or reads/writes rows in any other tab.
 * Script Properties: SPREADSHEET_ID, API_TOKEN.
 */
const BOOK_SHEET_NAME = 'Book Manage';
const ORDER_SHEET_ID = 328326034;
const ALLOWED_BOOK_ACTIONS = Object.freeze(['list', 'append', 'update', 'delete']);
const LOCKED_DESCRIPTION_HEADERS = Object.freeze(['nội dung sách', 'mô tả sản phẩm', 'description']);
const ORDER_HEADERS = Object.freeze([
  'Order ID', 'Created At', 'Name', 'Phone', 'Address', 'Items', 'Total (VND)', 'Status', 'Voucher', 'Device ID',
]);
const MAX_BODY_LENGTH = 20000;

function doPost(event) {
  try {
    const raw = event && event.postData && event.postData.contents;
    if (!raw || raw.length > MAX_BODY_LENGTH) return respond({ ok: false, error: 'Invalid request body.' });
    const input = JSON.parse(raw);
    const properties = PropertiesService.getScriptProperties();
    const expectedToken = properties.getProperty('API_TOKEN');
    const spreadsheetId = properties.getProperty('SPREADSHEET_ID');
    if (!expectedToken || !spreadsheetId || input.token !== expectedToken) {
      return respond({ ok: false, error: 'Unauthorized or server configuration is incomplete.' });
    }

    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);

    // Checkout payloads have no action. They can only append to the designated order gid.
    if (input.orderId) return appendOrder(spreadsheet, input);

    // Book management is limited to the exact existing tab name and explicit actions.
    if (input.sheet !== BOOK_SHEET_NAME || !ALLOWED_BOOK_ACTIONS.includes(input.action)) {
      return respond({ ok: false, error: 'Only Book Manage operations and order submissions are allowed.' });
    }
    const bookSheet = spreadsheet.getSheetByName(BOOK_SHEET_NAME);
    if (!bookSheet) return respond({ ok: false, error: 'Book Manage tab does not exist.' });
    if (input.action === 'list') return listRows(bookSheet);
    if (input.action === 'append') return appendRow(bookSheet, input.values);
    if (input.action === 'update') return updateRow(bookSheet, input.row, input.values);
    return deleteRow(bookSheet, input.row);
  } catch (error) {
    return respond({ ok: false, error: 'Request failed.' });
  }
}

function appendOrder(spreadsheet, order) {
  // Find the target by its stable gid; do not depend on, or create, any tab name.
  const orderSheet = spreadsheet.getSheets().find(sheet => sheet.getSheetId() === ORDER_SHEET_ID);
  if (!orderSheet) return respond({ ok: false, error: 'Order tab gid 328326034 does not exist.' });
  const customer = order.customer;
  if (!customer || typeof customer !== 'object' || !Array.isArray(order.items) || order.items.length < 1) {
    return respond({ ok: false, error: 'Invalid order.' });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (orderSheet.getLastRow() === 0) {
      orderSheet.getRange(1, 1, 1, ORDER_HEADERS.length).setValues([ORDER_HEADERS.slice()]);
    }
    let lastColumn = orderSheet.getLastColumn();
    let headers = orderSheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0].map(value => value.trim());
    ['Voucher', 'Device ID'].forEach(header => {
      if (!headers.includes(header)) {
        lastColumn += 1;
        orderSheet.getRange(1, lastColumn).setValue(header);
        headers.push(header);
      }
    });

    const voucher = typeof order.voucher === 'string' ? order.voucher.trim().toUpperCase() : '';
    const deviceId = typeof order.deviceId === 'string' ? order.deviceId.trim().toLowerCase() : '';
    if (voucher && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(deviceId)) {
      return respond({ ok: false, error: 'Invalid device ID.' });
    }
    const voucherColumn = headers.indexOf('Voucher') + 1;
    const deviceColumn = headers.indexOf('Device ID') + 1;
    if (voucher && orderSheet.getLastRow() > 1) {
      const rowCount = orderSheet.getLastRow() - 1;
      const deviceIds = orderSheet.getRange(2, deviceColumn, rowCount, 1).getDisplayValues();
      const vouchers = orderSheet.getRange(2, voucherColumn, rowCount, 1).getDisplayValues();
      if (deviceIds.some((row, index) => row[0].trim().toLowerCase() === deviceId && vouchers[index][0].trim())) {
        return respond({ ok: false, code: 'VOUCHER_ALREADY_USED', error: 'Voucher already used on this device.' });
      }
    }

    const values = {
      'Order ID': safeCellValue(order.orderId),
      'Created At': safeCellValue(order.createdAt),
      Name: safeCellValue(customer.name),
      Phone: safeCellValue(customer.phone),
      Address: safeCellValue(customer.address),
      Items: safeCellValue(formatOrderItems(order.items)),
      'Total (VND)': order.total === null ? '' : safeCellValue(order.total),
      Status: 'New',
      Voucher: safeCellValue(voucher),
      'Device ID': safeCellValue(deviceId),
    };
    const row = headers.map(header => Object.prototype.hasOwnProperty.call(values, header) ? values[header] : '');
    orderSheet.appendRow(row);
    const orderRow = orderSheet.getLastRow();
    try {
      orderSheet.getRange(orderRow, headers.indexOf('Items') + 1).setWrap(true);
      orderSheet.autoResizeRows(orderRow, 1);
    } catch (formatError) {
      Logger.log('Could not format the Items cell: ' + String(formatError));
    }
  } finally {
    lock.releaseLock();
  }
  return respond({ ok: true, orderId: order.orderId });
}

function formatOrderItems(items) {
  return items.map(item => String(item.title || 'S\u1ea3n ph\u1ea9m').replace(/[\r\n]+/g, ' ').trim()).join('\n');
}
function listRows(sheet) {
  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  if (lastRow < 1 || lastColumn < 1) return respond({ ok: true, headers: [], rows: [] });
  const values = sheet.getRange(1, 1, lastRow, lastColumn).getDisplayValues();
  const headers = values[0].map(value => value.trim());
  if (headers.some(header => !header)) return respond({ ok: false, error: 'Every header cell must have a name.' });
  const rows = values.slice(1).map((row, index) => ({
    row: index + 2,
    values: Object.fromEntries(headers.map((header, column) => [header, row[column]])),
  }));
  return respond({ ok: true, headers, rows });
}

function appendRow(sheet, values) {
  const data = validateValues(sheet, values, false);
  if (!data.ok) return respond(data);
  const row = sheet.getLastRow() + 1;
  sheet.getRange(row, 1, 1, data.values.length).setValues([data.values]);
  return respond({ ok: true, row });
}

function updateRow(sheet, row, values) {
  if (!validDataRow(sheet, row)) return respond({ ok: false, error: 'Invalid row.' });
  const data = validateValues(sheet, values, true);
  if (!data.ok) return respond(data);
  if (data.entries.some(([header]) => LOCKED_DESCRIPTION_HEADERS.includes(header.trim().toLocaleLowerCase('vi-VN')))) {
    return respond({ ok: false, error: 'Tạm thời không cho phép cập nhật cột nội dung hoặc mô tả qua API.' });
  }
  data.entries.forEach(([header, value]) => {
    const column = data.headers.indexOf(header) + 1;
    sheet.getRange(row, column).setValue(safeCellValue(value));
  });
  return respond({ ok: true, row });
}

function deleteRow(sheet, row) {
  if (!validDataRow(sheet, row)) return respond({ ok: false, error: 'Invalid row.' });
  sheet.deleteRow(row);
  return respond({ ok: true, row });
}

function validateValues(sheet, values, partial) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    return { ok: false, error: 'Values must be an object keyed by column header.' };
  }
  const lastColumn = sheet.getLastColumn();
  if (lastColumn < 1) return { ok: false, error: 'Book Manage needs a header row first.' };
  const headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0].map(value => value.trim());
  if (headers.some(header => !header)) return { ok: false, error: 'Every header cell must have a name.' };
  const entries = Object.entries(values);
  if (!entries.length || entries.some(([key]) => !headers.includes(key))) {
    return { ok: false, error: 'Values contain an empty or unknown column header.' };
  }
  const ordered = partial ? null : headers.map(header => Object.prototype.hasOwnProperty.call(values, header) ? safeCellValue(values[header]) : '');
  return { ok: true, values: ordered, entries, headers };
}

function validDataRow(sheet, row) {
  return Number.isInteger(row) && row >= 2 && row <= sheet.getLastRow();
}

function safeCellValue(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' && /^[=+\-@]/.test(value)) return "'" + value;
  if (['string', 'number', 'boolean'].includes(typeof value)) return value;
  throw new Error('Unsupported cell value.');
}

function respond(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
