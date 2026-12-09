/* global convert */

{
  const token = () => {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const build = () => chrome.storage.local.get({
    urlFilters: [],
    urlFiltersMainFrame: true,
    urlFiltersSubFrame: false,
    'redirect-token': ''
  }, async prefs => {
    // random token embedded in the redirect target; the redirect page must
    // present it so that websites cannot use the page with a forged ?url=
    const redirectToken = prefs['redirect-token'] || token();
    if (redirectToken !== prefs['redirect-token']) {
      chrome.storage.local.set({'redirect-token': redirectToken});
    }

    const resourceTypes = [];
    if (prefs.urlFiltersMainFrame) {
      resourceTypes.push('main_frame');
    }
    if (prefs.urlFiltersSubFrame) {
      resourceTypes.push('sub_frame');
    }
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = rules.map(r => r.id);

    const addRules = prefs.urlFilters.map((filter, n) => ({
      id: n + 1,
      action: {
        type: 'redirect',
        redirect: {
          regexSubstitution: chrome.runtime.getURL('/data/redirect/index.html') +
            '?token=' + redirectToken + '&url=\\0'
        }
      },
      condition: {
        regexFilter: convert(filter),
        resourceTypes,
        isUrlFilterCaseSensitive: false
      }
    }));

    chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds,
      addRules
    });
  });

  chrome.runtime.onStartup.addListener(build);
  chrome.runtime.onInstalled.addListener(build);
  chrome.storage.onChanged.addListener(ps => ps.urlFilters && build());
}
