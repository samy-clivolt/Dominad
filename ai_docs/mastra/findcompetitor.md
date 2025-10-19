Here’s a cleaned-up, AI-friendly version of the document — rewritten for clarity, consistency, and structured comprehension while keeping all technical details intact.

⸻

Google Ads Advertisers — Live Advanced API (DataForSEO)

Overview

The Google Ads Advertisers Live Advanced API provides real-time data on advertisers running campaigns on Google Ads.
It is based on Google’s Ads Transparency Platform and allows you to retrieve top search results for specific keywords and locations.

API base URL:

https://api.dataforseo.com/v3/serp/google/ads_advertisers/live/advanced

You can use either normal or high task execution priority.

Use your credentials from DataForSEO API Access instead of “login” and “password”.

⸻

Authentication

All requests use Basic Authentication with base64-encoded credentials:

Authorization: Basic base64(login:password)


⸻

Example Requests

cURL

login="your_login"
password="your_password"
cred="$(printf ${login}:${password} | base64)"

curl --location --request POST "https://api.dataforseo.com/v3/serp/google/ads_advertisers/live/advanced" \
--header "Authorization: Basic ${cred}" \
--header "Content-Type: application/json" \
--data-raw '[
  {
    "location_code": 2840,
    "keyword": "apple"
  }
]'

PHP

require('RestClient.php');
$client = new RestClient('https://api.dataforseo.com/', null, 'login', 'password');
$post_array = [
  [
    "language_code" => "en",
    "location_code" => 2840,
    "keyword" => "apple"
  ]
];
$result = $client->post('/v3/serp/google/ads_advertisers/live/advanced', $post_array);
print_r($result);

Python

from client import RestClient
client = RestClient("login", "password")

post_data = {
  0: {
    "location_code": 2840,
    "keyword": "apple"
  }
}

response = client.post("/v3/serp/google/ads_advertisers/live/advanced", post_data)
if response["status_code"] == 20000:
    print(response)
else:
    print("Error:", response["status_code"], response["status_message"])

Node.js

const axios = require('axios');

axios.post(
  'https://api.dataforseo.com/v3/serp/google/ads_advertisers/live/advanced',
  [{
    "location_code": 2840,
    "keyword": "apple"
  }],
  {
    auth: { username: 'login', password: 'password' },
    headers: { 'Content-Type': 'application/json' }
  }
).then(response => {
  console.log(response.data.tasks);
}).catch(console.error);

C#

using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Threading.Tasks;

public static async Task SerpLiveAdvanced()
{
    var httpClient = new HttpClient
    {
        BaseAddress = new Uri("https://api.dataforseo.com/")
    };

    var postData = new List<object> {
        new { language_code = "en", location_code = 2840, keyword = "apple" }
    };

    var response = await httpClient.PostAsync(
        "/v3/serp/google/ads_advertisers/live/advanced",
        new StringContent(JsonConvert.SerializeObject(postData))
    );

    var result = JsonConvert.DeserializeObject<dynamic>(await response.Content.ReadAsStringAsync());

    if (result.status_code == 20000)
        Console.WriteLine(result);
    else
        Console.WriteLine($"Error: {result.status_code} - {result.status_message}");
}


⸻

Example Response

{
  "version": "0.1.20241203",
  "status_code": 20000,
  "status_message": "Ok.",
  "time": "2.0907 sec.",
  "cost": 0.002,
  "tasks_count": 1,
  "tasks_error": 0,
  "tasks": [
    {
      "id": "12131346-1535-0139-0000-dd1e08596483",
      "status_code": 20000,
      "result": [
        {
          "keyword": "apple",
          "type": "ads_advertisers",
          "location_code": 2840,
          "items": [
            {
              "type": "ads_multi_account_advertiser",
              "title": "Apple Inc.",
              "approx_ads_count": 12017,
              "advertisers": [
                { "advertiser_id": "AR15992851274060005377", "verified": true },
                { "advertiser_id": "AR03186575737440174081", "verified": true }
              ]
            },
            {
              "type": "ads_domain",
              "domain": "apple.com"
            }
          ]
        }
      ]
    }
  ]
}


⸻

Endpoint Details

Method

POST /v3/serp/google/ads_advertisers/live/advanced

Pricing

You are charged only for creating a task.
Pricing details: Google Ads Advertisers SERP API Pricing

Rate Limits
	•	Up to 2000 API calls per minute.
	•	Each call can contain only one task.

⸻

Request Fields

Field	Type	Required	Description
keyword	string	✅	Keyword to search (max 700 characters). Use %25 for % and %2B for +.
location_name	string	optional	Full location name (e.g., "London,England,United Kingdom"). Mutually exclusive with location_code and location_coordinate.
location_code	integer	optional	Numeric location code (e.g., 2840). Mutually exclusive with location_name and location_coordinate.
location_coordinate	string	optional	GPS coordinates ("52.6178549,-155.352142"). Mutually exclusive with location_name and location_code.
priority	integer	optional	Task priority: 1 = normal (default), 2 = high (extra cost).
tag	string	optional	User-defined task identifier (max 255 characters).


⸻

Response Structure

Field	Type	Description
version	string	API version.
status_code	integer	Response status (see error codes).
status_message	string	Status description.
time	string	Execution time.
cost	float	Total cost (USD).
tasks_count	integer	Number of tasks in response.
tasks_error	integer	Number of tasks with errors.
tasks	array	List of task results.
tasks[].id	string	Task UUID.
tasks[].data	object	Parameters sent in request.
tasks[].result	array	List of results for the keyword.


⸻

Result Object Fields

Field	Type	Description
keyword	string	Keyword used in the request.
type	string	Result type (ads_advertisers).
se_domain	string	Search engine domain.
location_code	integer	Location code used.
language_code	string	Language code.
datetime	string	Timestamp (UTC).
items	array	Search result items.


⸻

Item Types

Type	Description
ads_multi_account_advertiser	Group of advertiser accounts under a single brand.
ads_advertiser	Single advertiser account on Google Ads.
ads_domain	Advertiser identified by domain name.

ads_multi_account_advertiser Fields

Field	Type	Description
title	string	Advertiser name.
location	string	Advertiser location (country code).
approx_ads_count	integer	Approximate total ads.
advertisers	array	List of associated advertiser accounts.

ads_advertiser Fields

Field	Type	Description
title	string	Advertiser name.
location	string	Advertiser location.
verified	boolean	Whether the advertiser is verified by Google Ads.
approx_ads_count	integer	Approximate ad count.

ads_domain Fields

Field	Type	Description
domain	string	Domain name of the advertiser (e.g., apple.com).


⸻

✅ Summary for AI Use
	•	Use POST requests with JSON payload.
	•	Always include at least keyword and optionally location_code or location_name.
	•	Response is a hierarchical JSON: tasks → result → items.
	•	Each item describes an advertiser or domain found for the keyword.
	•	Status code 20000 = success.

⸻

Would you like me to output this in JSON schema format (for direct AI ingestion or API automation)?