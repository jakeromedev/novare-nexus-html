/** Governance section availability — shared 07_PageContent registry. */
const NEXUS_GOVERNANCE_FRAMEWORKS_SETTING = Object.freeze({
  page: 'Governance', key: 'frameworks-guidelines-active'
});

function getGovernanceAvailabilitySettings() {
  return { ok: true, frameworks: getOpportunitiesAvailability_(NEXUS_GOVERNANCE_FRAMEWORKS_SETTING) };
}

function saveGovernanceFrameworksSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_GOVERNANCE_FRAMEWORKS_SETTING, active);
}
