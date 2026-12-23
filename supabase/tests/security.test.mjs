import assert from 'node:assert/strict';
import test from 'node:test';
import { isPrivateAddress, publicHttpUrl, redactSensitiveText, safeUrlForEvidence } from '../functions/_shared/security.mjs';
import { validateInvestigationInput } from '../../src/lib/investigation-input.mjs';

test('blocks private, loopback, link-local, multicast, and reserved IPv4 targets', () => {
  for (const ip of ['0.0.0.0', '10.4.5.6', '127.0.0.1', '169.254.169.254', '172.16.0.1', '192.168.1.2', '100.64.0.1', '224.0.0.1', '198.51.100.5', '203.0.113.7']) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
});

test('blocks special-purpose IPv6 and mapped private IPv4 targets', () => {
  for (const ip of ['::', '::1', '::ffff:127.0.0.1', 'fc00::1', 'fd12:3456::1', 'fe80::1', 'ff02::1', '2001:db8::1', '2002:7f00:1::']) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  assert.equal(isPrivateAddress('2001:4860:4860::8888'), false);
});

test('accepts public HTTP(S) URLs and rejects non-web, credentialed, and local URLs', () => {
  assert.equal(publicHttpUrl('https://example.com/path').hostname, 'example.com');
  assert.equal(publicHttpUrl('http://8.8.8.8/').hostname, '8.8.8.8');
  for (const url of ['file:///etc/passwd', 'javascript:alert(1)', 'http://user:pass@example.com', 'http://localhost', 'http://service.local', 'http://127.0.0.1', 'http://2130706433', 'http://[::1]']) {
    assert.throws(() => publicHttpUrl(url), undefined, url);
  }
});

test('removes URL credentials, query strings, and fragments from stored evidence', () => {
  assert.equal(safeUrlForEvidence('https://user:pass@example.com/path?access_token=secret#fragment'), 'https://example.com/path');
});

test('redacts credential-shaped console text', () => {
  const result = redactSensitiveText('Authorization: Bearer abc.def; access_token=xyz; token: more; Bearer eyJabc.defghi.jklmnop');
  assert.doesNotMatch(result, /abc\.def|xyz|more|eyJabc/);
  assert.match(result, /\[REDACTED\]/);
});

test('requires a public website and bug report while keeping repository context optional', () => {
  assert.deepEqual(validateInvestigationInput('Subtotal is stale', ' https://example.com ', ''), {
    report: 'Subtotal is stale', websiteUrl: 'https://example.com/', repositoryUrl: null,
  });
  assert.throws(() => validateInvestigationInput('   ', 'https://example.com', ''), /bug description/);
  assert.throws(() => validateInvestigationInput('Bug', '', ''), /website URL/);
});

test('accepts only a filled, clean GitHub owner/repository URL', () => {
  assert.equal(validateInvestigationInput('Bug', 'https://example.com', 'https://github.com/openai/replayforge').repositoryUrl, 'https://github.com/openai/replayforge');
  for (const repository of ['not a URL', 'https://github.com.evil.test/owner/repo', 'http://github.com/owner/repo', 'https://github.com/owner/repo/issues', 'https://github.com/owner/repo?token=secret']) {
    assert.throws(() => validateInvestigationInput('Bug', 'https://example.com', repository), /github.com\/owner\/repository/);
  }
});
