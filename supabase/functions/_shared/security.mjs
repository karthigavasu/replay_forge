function parseIpv4(value) {
  const parts = value.split('.').map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return parts;
}

function parseIpv6(value) {
  let address = value.toLowerCase().replace(/^\[|\]$/g, '');
  if (address.includes('%')) return null;
  if (address.includes('.')) {
    const split = address.lastIndexOf(':');
    const ipv4 = parseIpv4(address.slice(split + 1));
    if (split < 0 || !ipv4) return null;
    const high = ((ipv4[0] << 8) | ipv4[1]).toString(16);
    const low = ((ipv4[2] << 8) | ipv4[3]).toString(16);
    address = `${address.slice(0, split + 1)}${high}:${low}`;
  }
  const halves = address.split('::');
  if (halves.length > 2) return null;
  const parseHalf = half => half ? half.split(':').map(group => /^[0-9a-f]{1,4}$/.test(group) ? Number.parseInt(group, 16) : NaN) : [];
  const left = parseHalf(halves[0]);
  const right = halves.length === 2 ? parseHalf(halves[1]) : [];
  if ([...left, ...right].some(Number.isNaN)) return null;
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return null;
  return [...left, ...Array(missing).fill(0), ...right];
}

export function isPrivateAddress(address) {
  const value = String(address).toLowerCase().replace(/^\[|\]$/g, '');
  if (!value.includes(':')) {
    const parts = parseIpv4(value);
    if (!parts) return false;
    const [a, b, c] = parts;
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 0 && (c === 0 || c === 2))
      || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
      || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100)))
      || (a === 203 && b === 0 && c === 113) || a >= 224;
  }

  const words = parseIpv6(value);
  if (!words) return true;
  const [first, second, third, fourth, fifth, sixth, seventh, eighth] = words;
  const mappedV4 = first === 0 && second === 0 && third === 0 && fourth === 0 && fifth === 0 && sixth === 0xffff;
  if (mappedV4) return isPrivateAddress(`${sixth >> 8}.${sixth & 255}.${seventh >> 8}.${seventh & 255}`);
  if (first === 0 && words.slice(1).every((word, index) => word === (index === 6 ? 1 : 0))) return true;
  if ((first & 0xfe00) === 0xfc00 || (first >= 0xfe80 && first <= 0xfeff) || (first & 0xff00) === 0xff00) return true;
  if (first === 0x0100 && words.slice(1).every(word => word === 0)) return true; // discard-only 100::/64
  if (first === 0x0064 && second === 0xff9b) return true; // NAT64 well-known/local-use prefixes
  if (first === 0x2001 && (second <= 0x01ff || second === 0x0db8)) return true; // IETF special and documentation ranges
  if (first === 0x2002) return true; // 6to4 can encapsulate arbitrary IPv4 destinations
  if (first === 0x3fff && (second & 0xf000) === 0) return true; // documentation range
  return first < 0x2000 || first > 0x3fff; // only global-unicast space is eligible
}

export function publicHttpUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('Enter a valid public website URL.');
  let url;
  try { url = new URL(value); } catch { throw new Error('Enter a valid public website URL.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Only public HTTP or HTTPS website URLs are allowed.');
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || isPrivateAddress(host)) throw new Error('Private and local network addresses are blocked.');
  return url;
}

export function safeUrlForEvidence(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return '[non-http URL]';
    url.username = '';
    url.password = '';
    url.search = '';
    url.hash = '';
    return url.href.slice(0, 1000);
  } catch {
    return '[invalid URL]';
  }
}

export function redactSensitiveText(value) {
  return String(value)
    .replace(/(authorization\s*[:=]\s*)(?:bearer\s+)?[^\s,;]+/gi, '$1[REDACTED]')
    .replace(/(\b(?:access[_-]?token|refresh[_-]?token|token|api[_-]?key|secret|password|client[_-]?secret|code)\s*[=:]\s*)(?:"[^"]*"|'[^']*'|[^\s,&;]+)/gi, '$1[REDACTED]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED JWT]')
    .slice(0, 1000);
}
