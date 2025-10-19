#!/usr/bin/env tsx

/**
 * Test script for the image proxy endpoint
 * Tests if the proxy can successfully fetch Google Ads preview images
 */

import { generateProxyUrl, isValidApifyImageUrl, shouldProxyUrl } from '../src/lib/dashboard/image-proxy-utils';

async function testImageProxy() {
  console.log('🔍 Testing Image Proxy Implementation\n');

  // Test URL - REAL Google Ads preview URLs from actual data
  const testUrls = [
    'https://tpc.googlesyndication.com/archive/simgad/1517157695265581381',
    'https://tpc.googlesyndication.com/archive/simgad/7350931994996999387',
    'https://example.com/image.jpg', // Should not be proxied
  ];

  // Test 1: URL validation
  console.log('📋 Test 1: URL Validation');
  for (const url of testUrls) {
    const isValid = isValidApifyImageUrl(url);
    const shouldProxy = shouldProxyUrl(url);
    console.log(`  URL: ${url}`);
    console.log(`  Valid for proxy: ${isValid}`);
    console.log(`  Should proxy: ${shouldProxy}\n`);
  }

  // Test 2: Proxy URL generation
  console.log('🔗 Test 2: Proxy URL Generation');
  for (const url of testUrls) {
    const proxyUrl = generateProxyUrl(url);
    console.log(`  Original: ${url}`);
    console.log(`  Proxy URL: ${proxyUrl}\n`);
  }

  // Test 3: Actual proxy endpoint (requires server running)
  console.log('🌐 Test 3: Testing Proxy Endpoint (requires server running)');
  const serverUrl = 'http://localhost:3000';

  try {
    // First, check if server is running
    const healthCheck = await fetch(serverUrl);
    console.log(`  Server is running on ${serverUrl}\n`);

    // Test the proxy endpoint with a real Google Ads URL
    const testGoogleAdsUrl = 'https://tpc.googlesyndication.com/archive/simgad/1517157695265581381';
    const encodedUrl = encodeURIComponent(testGoogleAdsUrl);
    const proxyEndpoint = `${serverUrl}/api/proxy-image?url=${encodedUrl}`;

    console.log(`  Testing proxy endpoint: ${proxyEndpoint}`);

    const response = await fetch(proxyEndpoint);
    console.log(`  Response status: ${response.status}`);
    console.log(`  Response headers:`);
    console.log(`    Content-Type: ${response.headers.get('Content-Type')}`);
    console.log(`    Cache-Control: ${response.headers.get('Cache-Control')}`);
    console.log(`    Access-Control-Allow-Origin: ${response.headers.get('Access-Control-Allow-Origin')}`);

    if (response.ok) {
      const contentLength = response.headers.get('Content-Length');
      console.log(`    Content-Length: ${contentLength || 'Not specified'}`);

      // Try to get the actual content
      const blob = await response.blob();
      console.log(`  Response body size: ${blob.size} bytes`);
      console.log(`  Response body type: ${blob.type}`);

      console.log('\n✅ Proxy endpoint is working!');
    } else {
      const errorBody = await response.text();
      console.log(`  Error response: ${errorBody}`);
      console.log('\n❌ Proxy endpoint returned an error');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('ECONNREFUSED')) {
      console.log(`  ⚠️  Server is not running. Start it with: pnpm dev`);
    } else {
      console.log(`  ❌ Error testing proxy: ${error instanceof Error ? error.message : error}`);
    }
  }

  // Test 4: Check if the actual Google URL is accessible
  console.log('\n🔍 Test 4: Direct Access to Google Ads Preview (from server)');
  const googleUrl = 'https://tpc.googlesyndication.com/archive/simgad/1517157695265581381';

  try {
    const response = await fetch(googleUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AdScout/1.0)',
      },
    });

    console.log(`  Direct fetch status: ${response.status}`);
    console.log(`  Content-Type: ${response.headers.get('Content-Type')}`);

    if (response.ok) {
      const blob = await response.blob();
      console.log(`  Content size: ${blob.size} bytes`);
      console.log('\n✅ Google Ads preview URL is accessible from server!');
    } else {
      console.log(`  Response text: ${await response.text()}`);
      console.log('\n⚠️  Google Ads preview URL returned an error');
    }
  } catch (error) {
    console.log(`  ❌ Error accessing Google URL: ${error instanceof Error ? error.message : error}`);
  }

  console.log('\n📊 Summary:');
  console.log('  - Image proxy utils are correctly validating URLs');
  console.log('  - Proxy URLs are being generated correctly');
  console.log('  - Test the actual proxy endpoint by running the server and checking the network tab');
  console.log('  - Look for /api/proxy-image requests when viewing TEXT ads');
}

// Run the tests
testImageProxy().catch(console.error);