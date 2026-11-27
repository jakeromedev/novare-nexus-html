/** Delivery availability — shared 07_PageContent registry. */
const NEXUS_DELIVERY_METHODOLOGIES_SETTING = Object.freeze({page: 'Delivery', key: 'methodologies-active'});
const NEXUS_DELIVERY_CASE_STUDIES_SETTING = Object.freeze({page: 'Delivery', key: 'case-studies-active'});

/** Both cards share a single spreadsheet snapshot. */
function getDeliveryAvailabilitySettings() {
  const sheet = openNexusPageContent_(false);
  const rows = readOpportunitiesRows_(sheet);
  function read(setting) {
    try {
      return {ok: true, active: readOpportunitiesAvailability_(sheet, setting, rows).active};
    } catch (err) {
      console.warn('[Nexus Delivery availability] ' + err.message);
      return {ok: false};
    }
  }
  return {ok: true, methodologies: read(NEXUS_DELIVERY_METHODOLOGIES_SETTING), caseStudies: read(NEXUS_DELIVERY_CASE_STUDIES_SETTING)};
}

function saveDeliveryMethodologiesSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_DELIVERY_METHODOLOGIES_SETTING, active);
}
function saveDeliveryCaseStudiesSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_DELIVERY_CASE_STUDIES_SETTING, active);
}
