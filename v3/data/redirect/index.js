// The DNR rule rewrites to ...index.html?token=<token>&url=<matched URL>.
// The matched URL is inserted raw (still percent-encoded), so everything
// after the first &url= (or ?url=) is the redirect target; URLSearchParams
// would cut it at the first inner & or ?.
const href = location.href;
const at = href.indexOf('&url=');
const index = at === -1 ? href.indexOf('?url=') : at;
const url = index === -1 ? '' : href.substr(index + 5);

chrome.storage.local.get({
  'redirect-token': ''
}, prefs => {
  // the token is embedded by the DNR rules only; a direct navigation from
  // any website does not carry it and must be ignored
  if (!prefs['redirect-token'] || !url) {
    return;
  }
  chrome.runtime.sendMessage({
    cmd: 'open-in',
    url,
    token: prefs['redirect-token']
  }, () => {
    chrome.runtime.lastError;
    window.close();
  });
});
