/** Tools & Templates availability — shared 07_PageContent registry. */
const NEXUS_TOOLS_TOOLKIT_SETTING = Object.freeze({page: 'Tools & Templates', key: 'solutioning-toolkit-active'});
const NEXUS_TOOLS_STACK_SETTING = Object.freeze({page: 'Tools & Templates', key: 'connected-digital-stack-active'});

/** Both cards share a single spreadsheet snapshot. */
function getToolsAvailabilitySettings() {
  const sheet = openNexusPageContent_(false);
  const rows = readOpportunitiesRows_(sheet);
  function read(setting) {
    try {
      return {ok: true, active: readOpportunitiesAvailability_(sheet, setting, rows).active};
    } catch (err) {
      console.warn('[Nexus Tools & Templates availability] ' + err.message);
      return {ok: false};
    }
  }
  return {ok: true, toolkit: read(NEXUS_TOOLS_TOOLKIT_SETTING), stack: read(NEXUS_TOOLS_STACK_SETTING)};
}

function saveToolsToolkitSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_TOOLS_TOOLKIT_SETTING, active);
}
function saveToolsStackSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_TOOLS_STACK_SETTING, active);
}
