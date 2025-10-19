#!/usr/bin/env tsx

/**
 * Script to test that the image proxy correctly handles both Google TPC and Apify domains
 */

import { isValidApifyImageUrl, shouldProxyUrl, generateProxyUrl } from '../src/lib/dashboard/image-proxy-utils';

// Test URLs
const testUrls = [
  // Google TPC URLs (should be proxied)
  'https://tpc.googlesyndication.com/simgad/12345',
  'https://tpc.googlesyndication.com/daca_images/simgad/67890',

  // Apify URLs (should be proxied after fix)
  'https://api.apify.com/v2/key-value-stores/abcd1234/records/image-123',
  'https://api.apify.com/v2/key-value-stores/efgh5678/records/preview-456',

  // Other URLs (should NOT be proxied)
  'https://example.com/image.jpg',
  'https://cdn.website.com/assets/logo.png',
  'http://api.apify.com/insecure', // HTTP should be rejected
  'https://malicious.com/api.apify.com/fake', // Subdomain trick should be rejected
];

console.log('Testing Image Proxy Domain Support\n');
console.log('=' .repeat(60));

testUrls.forEach(url => {
  console.log(`\nTesting: ${url}`);
  console.log('-'.repeat(40));

  const isValid = isValidApifyImageUrl(url);
  const shouldProxy = shouldProxyUrl(url);
  const proxyUrl = isValid ? generateProxyUrl(url) : 'N/A';

  console.log(`  Is valid for proxy: ${isValid ? '✓' : '✗'}`);
  console.log(`  Should be proxied:  ${shouldProxy ? '✓' : '✗'}`);

  if (isValid) {
    console.log(`  Proxy URL: ${proxyUrl}`);
  }

  // Validate expectations
  if (url.includes('tpc.googlesyndication.com') && url.startsWith('https://')) {
    if (!isValid || !shouldProxy) {
      console.error('  ❌ ERROR: Google TPC URL should be proxied!');
    } else {
      console.log('  ✅ Correctly identified as needing proxy');
    }
  } else if (url.includes('api.apify.com') && url.startsWith('https://') && !url.includes('malicious.com')) {
    if (!isValid || !shouldProxy) {
      console.error('  ❌ ERROR: Apify URL should be proxied!');
    } else {
      console.log('  ✅ Correctly identified as needing proxy');
    }
  } else {
    if (isValid || shouldProxy) {
      console.error('  ❌ ERROR: Non-allowed URL should NOT be proxied!');
    } else {
      console.log('  ✅ Correctly rejected for proxy');
    }
  }
});

console.log('\n' + '='.repeat(60));
console.log('Test Complete!');

// Summary
const googleUrls = testUrls.filter(u => u.includes('tpc.googlesyndication.com') && u.startsWith('https://'));
const apifyUrls = testUrls.filter(u => u.includes('api.apify.com') && u.startsWith('https://') && !u.includes('malicious.com'));
const googleProxied = googleUrls.filter(u => isValidApifyImageUrl(u) && shouldProxyUrl(u));
const apifyProxied = apifyUrls.filter(u => isValidApifyImageUrl(u) && shouldProxyUrl(u));

console.log('\nSummary:');
console.log(`  Google TPC URLs: ${googleProxied.length}/${googleUrls.length} correctly proxied`);
console.log(`  Apify URLs: ${apifyProxied.length}/${apifyUrls.length} correctly proxied`);

if (googleProxied.length === googleUrls.length && apifyProxied.length === apifyUrls.length) {
  console.log('\n✅ All tests passed! Both Google TPC and Apify domains are supported.');
} else {
  console.log('\n❌ Some tests failed. Check the errors above.');
  process.exit(1);
}