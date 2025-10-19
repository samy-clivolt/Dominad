Apify Scraper - Google Ads Transparency

# Description of the actor
Extract details about ads from Google Ads Transparency Center. Scrape ad details like when it was run, ad targeting, advertiser and content of ad. Download ad data in JSON, XML, Excel format.


# Actor
Reference : ivanvs/google-ads-scraper

# API Client

```javascript
import { ApifyClient } from 'apify-client';

// Initialize the ApifyClient with API token
const client = new ApifyClient({
    token: '<YOUR_API_TOKEN>',
});

// Prepare Actor input
const input = {
    "maxRecords": 10, # Maximum number of records to scrape (default: 10)
    "urls": [
        {
            "url": "https://adstransparency.google.com/advertiser/{advertiserId}?region={region}" # {advertiserId} is the Google Advertiser ID and {region} is the region to scrape (default: anywhere)
        }
    ]
};

(async () => {
    // Run the Actor and wait for it to finish
    const run = await client.actor("HZnmNyCMVZTH2q34Y").call(input);

    // Fetch and print Actor results from the run's dataset (if any)
    console.log('Results from dataset');
    const { items } = await client.dataset(run.defaultDatasetId).listItems();
    items.forEach((item) => {
        console.dir(item);
    });
})();
```

