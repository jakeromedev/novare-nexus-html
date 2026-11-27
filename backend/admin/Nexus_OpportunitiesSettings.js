/** Opportunities section availability, stored in the shared 07_PageContent tab. */
const NEXUS_TOOLKIT_SETTING = Object.freeze({
  page: 'Opportunities',
  key: 'solutioning-toolkit-active'
});

const NEXUS_SALES_PILLARS_SETTING = Object.freeze({
  page: 'Opportunities',
  key: 'sales-pillars-repository-active'
});

function readOpportunitiesAvailability_(sheet, setting, snapshot) {
  const state = { row: null, active: true };
  const rows = snapshot || readOpportunitiesRows_(sheet);
  rows.forEach(function (row, index) {
    if (row[0].trim() !== setting.page ||
        row[1].trim() !== setting.key) return;
    if (state.row !== null) throw new Error('Duplicate setting in 07_PageContent: ' + setting.key);
    state.row = index + 2;
    const value = row[2].trim().toLowerCase();
    if (value !== 'true' && value !== 'false') {
      throw new Error('Setting must be TRUE or FALSE: ' + setting.key);
    }
    state.active = value === 'true';
  });
  return state;
}

function readOpportunitiesRows_(sheet) {
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  return lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, 3).getDisplayValues();
}

/** Read both cards from a single spreadsheet snapshot. No editor data is returned. */
function getOpportunitiesAvailabilitySettings() {
  const sheet = openNexusPageContent_(false);
  const rows = readOpportunitiesRows_(sheet);
  function read(setting) {
    try {
      return { ok: true, active: readOpportunitiesAvailability_(sheet, setting, rows).active };
    } catch (err) {
      console.warn('[Nexus availability] ' + err.message);
      return { ok: false };
    }
  }
  return { ok: true, toolkit: read(NEXUS_TOOLKIT_SETTING), repository: read(NEXUS_SALES_PILLARS_SETTING) };
}

/** Public read for Nexus users with access to the configuration spreadsheet. */
function getOpportunitiesAvailability_(setting) {
  const state = readOpportunitiesAvailability_(openNexusPageContent_(false), setting);
  return { ok: true, active: state.active };
}

/** Admin-only shared toggle; never trust a role or email from the browser. */
function saveOpportunitiesAvailability_(setting, active) {
  const email = assertNoscaAdmin_();
  if (typeof active !== 'boolean') throw new Error('Activation setting must be a boolean.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('Another update is in progress. Please try again.');
  try {
    const sheet = openNexusPageContent_(true);
    const state = readOpportunitiesAvailability_(sheet, setting);
    const values = [active ? 'TRUE' : 'FALSE', email, new Date()];
    if (state.row !== null) {
      sheet.getRange(state.row, 3).setNumberFormat('@');
      sheet.getRange(state.row, 3, 1, 3).setValues([values]);
    } else {
      const row = sheet.getLastRow() + 1;
      if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), row - sheet.getMaxRows());
      sheet.getRange(row, 3).setNumberFormat('@');
      sheet.getRange(row, 1, 1, 5).setValues([[setting.page, setting.key].concat(values)]);
    }
    SpreadsheetApp.flush();
    return { ok: true, active: readOpportunitiesAvailability_(sheet, setting).active };
  } finally {
    lock.releaseLock();
  }
}

// Keep the original Toolkit RPC names for compatibility with existing deployments.
function getSolutioningToolkitSetting() {
  return getOpportunitiesAvailability_(NEXUS_TOOLKIT_SETTING);
}
function saveSolutioningToolkitSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_TOOLKIT_SETTING, active);
}
function getSalesPillarsSetting() {
  return getOpportunitiesAvailability_(NEXUS_SALES_PILLARS_SETTING);
}
function saveSalesPillarsSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_SALES_PILLARS_SETTING, active);
}
