'use strict';

/**
 * Validates and canonicalizes a URL before it is handed to the native client.
 *
 * Only http:, https:, ftp: (and file: when explicitly allowed) are accepted.
 * Canonicalization matters: new URL().href percent-encodes quotes, spaces and
 * control characters in http(s) URLs, which neutralizes command-line breakouts
 * such as https://example.com"&calc&".
 *
 * Returns the canonical href on success, otherwise null.
 */
function sanitizeURL(value, {allowFile = false} = {}) {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 8192) {
    return null;
  }
  let u;
  try {
    u = new URL(trimmed);
  }
  catch (e) {
    return null;
  }
  if (u.protocol === 'file:') {
    return allowFile ? u.href : null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:' && u.protocol !== 'ftp:') {
    return null;
  }
  const href = u.href;
  // the URL parser percent-encodes quotes in the path, query, fragment and
  // userinfo, but a raw quote survives in the host; such URLs are
  // unresolvable garbage and are exactly the shape of command-injection
  // payloads, so reject them
  if (href.includes('"')) {
    return null;
  }
  return href;
}

/**
 * True when a canonical URL can be safely interpolated into a Windows
 * "cmd /c start ..." command line.
 *
 * cmd.exe expands %VAR% (and !VAR! with delayed expansion) in its first
 * parsing phase, before quotes are processed, so % and ! cannot be
 * neutralized by quoting. Everything else (& | < > ( ) ^) is literal inside
 * double quotes, and canonical hrefs of http(s) URLs contain no raw quotes
 * at all. URLs that fail this check must be spawned directly as their own
 * argv element instead of being embedded in a cmd.exe command line.
 */
function cmdSafe(url) {
  return typeof url === 'string' && /[%!"\r\n\0]/.test(url) === false;
}
