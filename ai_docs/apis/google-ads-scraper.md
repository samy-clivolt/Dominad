# Google Ads Scraper - Comprehensive Documentation

## Overview

The Google Ads Scraper is a powerful tool developed by Gustavo Silva (Coherent Paradox) available on the Apify platform. It extracts comprehensive advertising data from Google's official Ad Library, the Google Ads Transparency Center. This tool is designed for marketers, researchers, and businesses who need to analyze competitor advertising strategies and market trends.

## Key Features

### Supported Ad Formats
- **TEXT**: Text-based search ads with headlines, descriptions, and links
- **IMAGE**: Display ads with creative images
- **VIDEO**: YouTube video advertisements with full video URLs

### Data Extraction Capabilities
The scraper extracts:
- Ad format and creative ID
- Preview image/video URLs
- Geographical regions where ads are displayed
- Ad variations (different versions of the same ad)
- Headlines and descriptions
- Call-to-action buttons
- Image URLs for display ads
- Video URLs for YouTube ads
- Impression counts (with regional and platform breakdowns)
- First and last shown dates
- Advertiser information
- Regional statistics with granular data
- Surface serving statistics (Google Search, YouTube, Shopping)

## Pricing & Support

- **Base Price**: $30.00/month + usage-based costs
- **Support**: Most issues resolved within 24 hours
- **Performance**: Fastest and most cost-effective Google Ads scraper available
- **Cost Efficiency**: Lower cost per result than alternatives

## Technical Implementation

### Input Configuration

```javascript
import { ApifyClient } from 'apify-client';

// Initialize the ApifyClient with API token
const client = new ApifyClient({
    token: '<YOUR_API_TOKEN>',
});

// Prepare Actor input
const input = {
    "startUrls": [
        {
            "url": "https://adstransparency.google.com/advertiser/{googleAdvertiserId}?authuser=0&region={region}&preset-date={presetDate}"
        }
    ],
    "proxyConfiguration": {
        "apifyProxyGroups": [],
        "useApifyProxy": true
    },
    "shouldDownloadAssets": true,     // Download creative assets
    "shouldDownloadPreviews": true,    // Download HTML previews
    "ocr": true,                      // Enable OCR for text extraction
    "resultsLimit": 10                 // Number of results to scrape
};

// Run the Actor and wait for it to finish
const run = await client.actor("silva95gustavo/google-ads-scraper").call(input);

// Fetch and print Actor results from the run's dataset
console.log('Results from dataset');
const { items } = await client.dataset(run.defaultDatasetId).listItems();
items.forEach((item) => {
    console.dir(item);
});
```

### Configuration Parameters

| Parameter | Type | Description | Default | Required |
|-----------|------|-------------|---------|----------|
| `googleAdvertiserId` | String | The Google Advertiser ID to scrape | - | Yes |
| `resultsLimit` | Number | Maximum number of ads to scrape | 10 | No |
| `shouldDownloadAssets` | Boolean | Download creative assets (videos/images) for permanent storage | false | No |
| `shouldDownloadPreviews` | Boolean | Download HTML previews of ads | false | No |
| `ocr` | Boolean | Enable OCR for text extraction from images | false | No |
| `region` | String | Target region for scraping | "anywhere" | No |
| `presetDate` | String | Date range for ad data | "Last 30 days" | No |
| `proxyConfiguration` | Object | Proxy settings for scraping | - | No |

### URL Parameters

#### Region Codes
Common region codes include:
- `FR` - France
- `US` - United States
- `UK` - United Kingdom
- `DE` - Germany
- `ES` - Spain
- `IT` - Italy
- `BE` - Belgium
- `LU` - Luxembourg
- `NL` - Netherlands
- `PT` - Portugal
- `CH` - Switzerland

#### Date Range Options
- **Preset dates**: `Last 30 days`, `Last 90 days`, `Last 365 days`
- **Custom date range**: Use ISO 8601 format (YYYY-MM-DD)
  - Example: `start-date=2025-10-01&end-date=2025-10-05`

## Output Schema

### Main Output Structure

```json
{
  "advertiserId": "AR07273534039263281153",
  "advertiserName": "LEGALPLACE",
  "creativeId": "CR12724813613471105025",
  "creativeRegions": ["Belgium", "France", "Germany"],
  "format": "TEXT",
  "lastShown": "2025-10-09T05:28:34.283Z",
  "previewUrl": "https://tpc.googlesyndication.com/archive/simgad/8071352356037717259",
  "regionStats": [...],
  "startUrl": "https://adstransparency.google.com/advertiser/...",
  "variations": [...]
}
```

### Region Statistics Structure

```json
{
  "regionCode": "FR",
  "regionName": "France",
  "firstShown": "2023-03-01",
  "lastShown": "2025-10-08",
  "impressions": {
    "lowerBound": 15000,
    "upperBound": 20000
  },
  "surfaceServingStats": [
    {
      "surfaceCode": "SEARCH",
      "surfaceName": "Google Search",
      "impressions": {
        "lowerBound": 7000,
        "upperBound": 8000
      }
    },
    {
      "surfaceCode": "YOUTUBE",
      "surfaceName": "YouTube",
      "impressions": {
        "lowerBound": 2000,
        "upperBound": 3000
      }
    }
  ]
}
```

### Ad Variations Structure

```json
{
  "clickUrl": "creation.legalplace.fr/création-sasu",
  "description": "100% en ligne. Créez votre SASU en toute simplicité...",
  "logoUri": "data:image/png;base64,...",
  "headline": "Différence SASU ou SAS - Faites le bon choix",
  "videoUrl": "https://www.youtube.com/watch?v=iqlR-CTaM4U" // For VIDEO format
}
```

## API Integration Options

### Node.js API
```javascript
const { ApifyClient } = require('apify-client');

const client = new ApifyClient({
    token: process.env.APIFY_TOKEN,
});

async function scrapeGoogleAds(advertiserId) {
    const input = {
        startUrls: [{
            url: `https://adstransparency.google.com/advertiser/${advertiserId}`
        }],
        resultsLimit: 50
    };

    const run = await client.actor('silva95gustavo/google-ads-scraper').call(input);
    const { items } = await client.dataset(run.defaultDatasetId).listItems();

    return items;
}
```

### CLI Integration
```bash
# Install Apify CLI
npm install -g apify-cli

# Run the scraper
apify call silva95gustavo/google-ads-scraper \
  --input '{"startUrls": [{"url": "https://adstransparency.google.com/advertiser/AR123..."}]}' \
  --token YOUR_API_TOKEN
```

### Python Integration
```python
from apify_client import ApifyClient

client = ApifyClient(token='YOUR_API_TOKEN')

input_data = {
    'startUrls': [{
        'url': 'https://adstransparency.google.com/advertiser/AR123...'
    }],
    'resultsLimit': 50
}

run = client.actor('silva95gustavo/google-ads-scraper').call(run_input=input_data)
items = client.dataset(run['defaultDatasetId']).list_items()
```

## Advanced Features

### OCR (Optical Character Recognition)
- **Purpose**: Extract text from image-based ads where text isn't directly available
- **Performance Impact**: Significantly slows down scraping speed
- **Accuracy**: Not 100% accurate, may miss or misread some text
- **Usage**: Enable with `"ocr": true` in input

### Asset Download Options
1. **shouldDownloadAssets**
   - Downloads creative assets (videos, images) with permanent storage
   - Useful when original URLs have short expiry dates
   - **Caution**: Use responsibly to avoid excessive downloads

2. **shouldDownloadPreviews**
   - Downloads HTML previews of ads
   - Ensures `previewUrl` field is always populated
   - Slightly increases costs due to key-value store writes

## Platform-Specific Configurations

### YouTube Video Ads Only
To scrape only YouTube video ads:
```javascript
const input = {
    startUrls: [{
        url: "https://adstransparency.google.com/advertiser/{advertiserId}?platform=YOUTUBE&format=VIDEO"
    }]
};
```

### Google Search Text Ads
For text ads from Google Search:
```javascript
const input = {
    startUrls: [{
        url: "https://adstransparency.google.com/advertiser/{advertiserId}?platform=SEARCH&format=TEXT"
    }]
};
```

## Rate Limits & Performance

### Scraping Speed
- Average: 10-50 ads per minute (without OCR)
- With OCR: 2-10 ads per minute
- Bulk operations: Can process multiple advertisers in parallel

### API Rate Limits
- Standard tier: 100 requests per minute
- Pro tier: 500 requests per minute
- Enterprise: Custom limits available

### Best Practices
1. Use proxy rotation for large-scale scraping
2. Implement exponential backoff for retries
3. Cache results to minimize redundant requests
4. Use webhooks for long-running tasks

## Known Limitations

1. **Age-Restricted Ads**: Won't appear unless authenticated (scraper runs without authentication by default)
2. **Regional Restrictions**: Some ads may not be visible from certain proxy locations
3. **Short-lived URLs**: Ad preview URLs may expire; use `shouldDownloadAssets` for permanent storage
4. **OCR Limitations**: Text extraction from images isn't 100% accurate
5. **Rate Limiting**: Google may throttle requests during high-volume scraping

## Error Handling

Common errors and solutions:

| Error | Cause | Solution |
|-------|-------|----------|
| `BLOCKED_REQUEST` | IP blocked by Google | Use proxy rotation |
| `INVALID_ADVERTISER_ID` | Wrong advertiser ID format | Verify ID format (AR...) |
| `TIMEOUT` | Request took too long | Reduce `resultsLimit`, increase timeout |
| `EMPTY_RESULTS` | No ads found | Check date range, verify advertiser has active ads |

## Integration with Dominad

### Implementation in Dominad
```typescript
// src/app/api/scrape-google-ads/route.ts
import { ApifyClient } from 'apify-client';

export async function POST(request: Request) {
  const { competitorId, googleAdvertiserId } = await request.json();

  const client = new ApifyClient({
    token: process.env.APIFY_API_TOKEN,
  });

  const input = {
    startUrls: [{
      url: `https://adstransparency.google.com/advertiser/${googleAdvertiserId}?platform=YOUTUBE&format=VIDEO`
    }],
    resultsLimit: 100,
    shouldDownloadAssets: true
  };

  const run = await client.actor('silva95gustavo/google-ads-scraper').call(input);
  const { items } = await client.dataset(run.defaultDatasetId).listItems();

  // Transform and store in database
  const transformedAds = items.map(ad => ({
    competitorId,
    creativeId: ad.creativeId,
    format: ad.format,
    variations: ad.variations,
    regionStats: ad.regionStats
  }));

  return Response.json({ ads: transformedAds });
}
```

## Alternatives & Comparisons

### Google Ads Transparency Scraper (Python)
- **Developer**: amernas
- **Language**: Python-based
- **Modes**: FULL (detailed) and LITE (summary)
- **Best for**: Keyword-based searches, bulk advertiser discovery

### Google Ads & Insight Scraper
- **Developer**: saswave
- **Features**: Additional insight analytics
- **Best for**: Deep competitive analysis

### Comparison Table

| Feature | silva95gustavo | amernas | saswave |
|---------|---------------|---------|---------|
| Language | JavaScript | Python | JavaScript |
| Video ads | ✅ | ✅ | ✅ |
| OCR support | ✅ | ❌ | ❌ |
| Asset download | ✅ | ✅ | ❌ |
| Keyword search | ❌ | ✅ | ✅ |
| Cost per result | Lowest | Medium | Higher |
| Speed | Fastest | Medium | Slower |

## Support & Resources

- **Official Documentation**: https://apify.com/silva95gustavo/google-ads-scraper
- **API Reference**: https://apify.com/silva95gustavo/google-ads-scraper/api
- **Support**: Available via Apify platform (24-hour response time)
- **Updates**: Regular maintenance ensures compatibility with Google Ads Transparency Center changes
- **Community**: Active user community on Apify Discord

## Legal & Ethical Considerations

1. **Terms of Service**: Ensure compliance with Google's ToS
2. **Rate Limiting**: Respect Google's servers; avoid aggressive scraping
3. **Data Privacy**: Handle advertiser data responsibly
4. **Asset Downloads**: Use `shouldDownloadAssets` cautiously to avoid excessive downloads
5. **Commercial Use**: Check licensing requirements for commercial applications

## Changelog & Version History

- **2025-10**: Current stable version with full YouTube video ad support
- **2025-08**: Added OCR capabilities for text extraction from images
- **2025-06**: Improved regional statistics accuracy
- **2025-03**: Enhanced video URL extraction for YouTube ads
- **2024-12**: Initial release with basic text and image ad support

---

*Last updated: October 2025*
*Documentation version: 2.0.0*