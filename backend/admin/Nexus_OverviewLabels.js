/** Shared page content, in the same spreadsheet as 06_Assets. */
const NEXUS_PAGE_CONTENT = Object.freeze({
  sheetName: '07_PageContent',
  page: 'Overview',
  headers: ['Page', 'Content Key', 'Value', 'Updated By', 'Updated At']
});
// Read only during migration from the previous property-backed implementation.
const NEXUS_OVERVIEW_LEGACY_PREFIX = 'NEXUS_OVERVIEW_LABEL_V1:';
const NEXUS_OVERVIEW_LABEL_LIMITS = Object.freeze({
  "hero-eyebrow": 32,
  "hero-title-first": 45,
  "hero-title-prefix": 24,
  "hero-title-accent": 45,
  "hero-description": 160,
  "about-novare-title": 45,
  "about-novare-description": 150,
  "resource-corporate-overview": 90,
  "resource-novare-solution-groups": 90,
  "resource-accounts-industry-focus": 90,
  "resource-partner-ecosystem": 90,
  "resource-corporate-pitchbook": 90,
  "about-sca-title": 45,
  "about-sca-description": 150,
  "resource-charter-mandate": 90,
  "resource-strategy-practice-vision": 90,
  "resource-presales-operating-model": 90,
  "resource-organization-roles": 90,
  "resource-ways-of-working": 90,
  "resource-performance-okrs": 90,
  "resource-sca-general-guidelines": 90,
  "directories-title": 45,
  "directories-description": 150,
  "resource-sca-directory": 90,
  "resource-accounts-directory": 90,
  "resource-partners-directory": 90
});

/** Validate the exact same text contract for both storage and RPC. */
function normalizeOverviewLabel_(key, value) {
  if (!Object.prototype.hasOwnProperty.call(NEXUS_OVERVIEW_LABEL_LIMITS, key)) {
    throw new Error('Unknown Overview label.');
  }
  if (value === null) return '';
  if (typeof value !== 'string') throw new Error('Labels must be text.');
  const normalized = value.replace(/\r\n?/g, '\n').trim();
  if (!normalized || normalized.length > NEXUS_OVERVIEW_LABEL_LIMITS[key] ||
      /[\x00-\x09\x0B-\x1F\x7F]/.test(normalized) ||
      (key !== 'hero-description' && /\n/.test(normalized))) {
    throw new Error('A label is empty, too long, or contains unsupported characters.');
  }
  return normalized;
}

function openNexusPageContent_(create) {
  const book = SpreadsheetApp.openById(NEXUS_LINK_REGISTRY.spreadsheetId);
  let sheet = book.getSheetByName(NEXUS_PAGE_CONTENT.sheetName);
  if (!sheet && create) sheet = book.insertSheet(NEXUS_PAGE_CONTENT.sheetName);
  if (!sheet) return null;
  const headers = NEXUS_PAGE_CONTENT.headers;
  if (sheet.getLastRow() === 0 && create) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  if (sheet.getLastRow() === 0) return null;
  const actual = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
  if (headers.some(function (header, i) { return actual[i] !== header; })) {
    throw new Error('07_PageContent has unexpected headers. Expected: ' + headers.join(', ') + '.');
  }
  return sheet;
}

/** Index only Overview rows; do not touch other pages or unrelated columns. */
function readOverviewContent_(sheet) {
  const rows = Object.create(null);
  const labels = {};
  if (!sheet || sheet.getLastRow() < 2) return { rows: rows, labels: labels };
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getDisplayValues();
  data.forEach(function (row, index) {
    const key = row[1].trim();
    if (row[0].trim() !== NEXUS_PAGE_CONTENT.page ||
        !Object.prototype.hasOwnProperty.call(NEXUS_OVERVIEW_LABEL_LIMITS, key)) return;
    if (Object.prototype.hasOwnProperty.call(rows, key)) {
      throw new Error('Duplicate Overview content key in 07_PageContent: ' + key);
    }
    rows[key] = index + 2;
    if (row[2].trim()) labels[key] = normalizeOverviewLabel_(key, row[2]);
  });
  return { rows: rows, labels: labels };
}

/** Read-only page copy; never returns editor emails or other sheet records. */
function getOverviewLabels() {
  const sheet = openNexusPageContent_(false);
  return { ok: true, labels: readOverviewContent_(sheet).labels };
}

/** Write a literal text cell (not a formula, number, or date). */
function overviewSheetText_(value) {
  return value === '' ? '' : "'" + value;
}

/** Admin-only, idempotent upsert. A blank value restores built-in page copy. */
function writeOverviewContent_(changes, adminEmail) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('Another update is in progress. Please try again.');
  try {
    const sheet = openNexusPageContent_(true);
    const state = readOverviewContent_(sheet);
    // Import prior property-backed overrides only where no sheet record exists.
    // Even a blank sheet record takes precedence, so resets cannot resurrect old text.
    const legacy = PropertiesService.getScriptProperties();
    const legacyKeys = [];
    const pending = Object.create(null);
    Object.keys(NEXUS_OVERVIEW_LABEL_LIMITS).forEach(function (key) {
      const propertyKey = NEXUS_OVERVIEW_LEGACY_PREFIX + key;
      const previous = legacy.getProperty(propertyKey);
      if (previous === null) return;
      legacyKeys.push(propertyKey);
      if (!Object.prototype.hasOwnProperty.call(state.rows, key) && previous.trim()) {
        pending[key] = normalizeOverviewLabel_(key, previous);
      }
    });
    Object.keys(changes).forEach(function (key) { pending[key] = changes[key]; });
    const timestamp = new Date();
    const newRows = [];
    Object.keys(pending).forEach(function (key) {
      const values = [overviewSheetText_(pending[key]), adminEmail, timestamp];
      if (Object.prototype.hasOwnProperty.call(state.rows, key)) {
        const row = state.rows[key];
        sheet.getRange(row, 3).setNumberFormat('@');
        sheet.getRange(row, 3, 1, 3).setValues([values]);
      } else {
        newRows.push([NEXUS_PAGE_CONTENT.page, key].concat(values));
      }
    });
    if (newRows.length) {
      const firstRow = sheet.getLastRow() + 1;
      const requiredRows = firstRow + newRows.length - 1;
      if (requiredRows > sheet.getMaxRows()) {
        sheet.insertRowsAfter(sheet.getMaxRows(), requiredRows - sheet.getMaxRows());
      }
      sheet.getRange(firstRow, 3, newRows.length, 1).setNumberFormat('@');
      sheet.getRange(firstRow, 1, newRows.length, 5).setValues(newRows);
    }
    SpreadsheetApp.flush();
    const result = { ok: true, labels: readOverviewContent_(sheet).labels };
    // Remove legacy keys only after the sheet write and read-back succeed.
    legacyKeys.forEach(function (key) { legacy.deleteProperty(key); });
    return result;
  } finally {
    lock.releaseLock();
  }
}

/** Run once as a Nexus admin, or let the first save create the tab automatically. */
function initializeOverviewPageContent() {
  const adminEmail = assertNoscaAdmin_();
  return writeOverviewContent_({}, adminEmail);
}

/** Admin only. A null value restores the corresponding built-in label. */
function saveOverviewLabels(changes) {
  const adminEmail = assertNoscaAdmin_();
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    throw new Error('Invalid label updates.');
  }
  const updates = Object.create(null);
  Object.keys(changes).forEach(function (key) {
    updates[key] = normalizeOverviewLabel_(key, changes[key]);
  });
  return writeOverviewContent_(updates, adminEmail);
}
