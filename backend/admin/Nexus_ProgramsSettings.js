/** Programs availability in the existing shared 07_PageContent sheet.
 * Uses the same read/upsert and server-side admin checks as Opportunities.
 */
const NEXUS_MARKET_INSIGHTS_SETTING = Object.freeze({
  page: 'Programs',
  key: 'market-insights-battlecards-active'
});

function getMarketInsightsSetting() {
  return getOpportunitiesAvailability_(NEXUS_MARKET_INSIGHTS_SETTING);
}

function saveMarketInsightsSetting(active) {
  return saveOpportunitiesAvailability_(NEXUS_MARKET_INSIGHTS_SETTING, active);
}
