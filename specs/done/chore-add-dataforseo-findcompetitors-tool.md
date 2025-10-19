# Chore: Add DataForSEO FindCompetitors Tool for Mastra Agent

## Chore Description
Create a new Mastra tool called `findCompetitors` that integrates with the DataForSEO Google Ads Advertisers API to enable the sample_agent to discover competitors based on keywords and location. The tool will allow users to search for advertisers running campaigns on Google Ads through natural language queries like "find competitors for keyword 'fashion brand' in the United States".

The tool will:
- Use DataForSEO's `/v3/serp/google/ads_advertisers/live/advanced` endpoint
- Support three location parameters: `location_name`, `location_code`, or `location_coordinate` (mutually exclusive)
- Return structured data about advertisers including their advertiser IDs, verified status, and approximate ad counts
- Handle different advertiser types: `ads_multi_account_advertiser`, `ads_advertiser`, and `ads_domain`
- Use Basic Authentication with credentials from environment variables
- Follow the existing tool pattern established in the codebase (similar to `firecrawl-scrape-with-schema`)

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

**`src/mastra/tools/index.ts`** (lines 1-43)
- Main tool export file for Mastra tools
- Currently exports: setPlan, updatePlanProgress, completePlan, and firecrawlScrapeWithSchema
- Need to add export for the new `findCompetitors` tool
- Follows the pattern: `export { toolName } from './tool-file-name'`

**`src/mastra/agents/index.ts`** (lines 1-51)
- Agent configuration file that defines the canvasAgent (sample_agent)
- Currently uses tools: setPlan, updatePlanProgress, completePlan
- Need to import the new `findCompetitors` tool and add it to the canvasAgent's tools object
- The canvasAgent is the one that will use this new tool for competitor discovery

**`.env.example`** (lines 1-94)
- Environment variable template file
- Need to add DataForSEO API credentials configuration:
  - `DATAFORSEO_LOGIN` - DataForSEO account login/username
  - `DATAFORSEO_PASSWORD` - DataForSEO account password
- Include descriptive comments about the API, pricing, and how to obtain credentials

**`ai_docs/mastra/findcompetitor.md`** (lines 1-279)
- Documentation file with complete API specification
- Contains endpoint details, authentication method, request/response structure
- Reference for implementing the tool's API call logic
- Describes all three location parameter options and their mutual exclusivity

**`ai_docs/mastra/dataforseo-findcompetitor-output.json`** (viewed via system-reminder)
- Example API response showing the data structure
- Contains nested structure: tasks → result → items
- Items include different types: ads_advertiser, ads_domain, ads_multi_account_advertiser
- Use this to define the output schema and understand response parsing

### New Files

**`src/mastra/tools/find-competitors.ts`**
- New Mastra tool implementation for competitor discovery via DataForSEO
- Will follow the same structure as `firecrawl-scrape-with-schema.ts`:
  - Use `createTool` from `@mastra/core/tools`
  - Define Zod schemas for input and output validation
  - Implement `execute` function with API call logic
  - Handle authentication, errors, and response transformation
- Input parameters: keyword, location_name (optional), location_code (optional), location_coordinate (optional), priority (optional), tag (optional)
- Output: Structured competitor data with advertiser IDs, names, locations, and ad counts

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create the FindCompetitors Tool File
- Create new file: `src/mastra/tools/find-competitors.ts`
- Import dependencies:
  - `createTool` from `@mastra/core/tools`
  - `z` from `zod`
- Add JSDoc comment header explaining the tool's purpose and DataForSEO integration
- Structure the file following the pattern established in `firecrawl-scrape-with-schema.ts`

### Step 2: Define Input Schema with Zod
- Create input schema using `z.object()` with the following parameters:
  - `keyword` (string, required): Keyword to search for competitors (max 700 characters, description with examples)
  - `location_name` (string, optional): Full location name (e.g., "London,England,United Kingdom")
  - `location_code` (number, optional): Numeric location code (e.g., 2840 for United States)
  - `location_coordinate` (string, optional): GPS coordinates in format "latitude,longitude" (e.g., "52.6178549,-155.352142")
  - `priority` (number, optional): Task priority (1 = normal, 2 = high), default to 1
  - `tag` (string, optional): User-defined task identifier (max 255 characters)
- Add `.describe()` to each field with clear descriptions for the AI agent
- Add validation notes that location parameters are mutually exclusive (only one should be provided)

### Step 3: Define Output Schema with Zod
- Create output schema using `z.object()` with the following structure:
  - `success` (boolean): Whether the API call succeeded
  - `data` (object, optional):
    - `keyword` (string): The keyword that was searched
    - `location_code` (number, optional): Location code used in the search
    - `language_code` (string, optional): Language code used (e.g., "en")
    - `items` (array): Array of competitor items with:
      - `type` (enum: "ads_multi_account_advertiser" | "ads_advertiser" | "ads_domain")
      - `title` (string, optional): Advertiser name (for advertiser types)
      - `advertiser_id` (string, optional): Google Ads advertiser ID (for advertiser types)
      - `domain` (string, optional): Domain name (for ads_domain type)
      - `location` (string, optional): Advertiser location country code
      - `verified` (boolean, optional): Whether advertiser is verified by Google
      - `approx_ads_count` (number, optional): Approximate number of ads
      - `advertisers` (array, optional): For multi-account advertisers, array of sub-accounts
  - `stats` (object, optional):
    - `totalAdvertisers` (number): Count of advertiser items
    - `totalDomains` (number): Count of domain items
    - `totalMultiAccounts` (number): Count of multi-account items
  - `error` (string, optional): Error message if API call failed
  - `cost` (number, optional): API call cost in USD

### Step 4: Implement Environment Variable Validation
- In the `execute` function, check for required environment variables:
  - `DATAFORSEO_LOGIN` - Must be set
  - `DATAFORSEO_PASSWORD` - Must be set
- If either is missing, return early with:
  ```typescript
  return {
    success: false,
    error: 'DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD must be configured in environment variables'
  };
  ```
- Add console.log for debugging (when variables are missing)

### Step 5: Implement Location Parameter Validation
- Destructure input parameters from `context`: `{ keyword, location_name, location_code, location_coordinate, priority, tag }`
- Count how many location parameters are provided (create array of truthy values and check length)
- If more than one location parameter is provided, return error:
  ```typescript
  return {
    success: false,
    error: 'Only one location parameter (location_name, location_code, or location_coordinate) can be provided'
  };
  ```
- Log validation results for debugging

### Step 6: Implement Basic Authentication
- Create base64-encoded credentials for Basic Auth:
  ```typescript
  const credentials = `${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`;
  const encodedCredentials = Buffer.from(credentials).toString('base64');
  ```
- Create Authorization header: `Authorization: Basic ${encodedCredentials}`
- Reference the pattern from the curl example in `findcompetitor.md`

### Step 7: Build Request Payload
- Create request body as an array with a single object (per API specification):
  ```typescript
  const requestBody = [
    {
      keyword: keyword,
      ...(location_name && { location_name }),
      ...(location_code && { location_code }),
      ...(location_coordinate && { location_coordinate }),
      ...(priority && { priority }),
      ...(tag && { tag }),
    }
  ];
  ```
- Only include optional parameters if they are provided (using spread conditionals)
- Log the request payload for debugging (sanitize sensitive data)

### Step 8: Implement API Call with Error Handling
- Wrap the API call in try-catch block
- Use `fetch` to call the DataForSEO endpoint:
  - URL: `https://api.dataforseo.com/v3/serp/google/ads_advertisers/live/advanced`
  - Method: `POST`
  - Headers:
    - `Content-Type: application/json`
    - `Authorization: Basic ${encodedCredentials}`
  - Body: `JSON.stringify(requestBody)`
- Log the API call initiation with keyword and location info
- Check if response is ok (`response.ok`), if not:
  - Read error text: `await response.text()`
  - Throw error with message: `DataForSEO API error: ${response.status} - ${errorText}`
- Parse response JSON: `const result = await response.json()`
- Validate status_code from response (should be 20000 for success)
- If status_code !== 20000, throw error with status_message from response

### Step 9: Parse and Transform Response Data
- Extract the first task result from response: `result.tasks[0].result[0]`
- Handle cases where tasks or result might be undefined/empty
- Extract items array from result
- Transform items to match output schema structure:
  - Map over items array
  - Preserve all fields: type, title, advertiser_id, domain, location, verified, approx_ads_count, advertisers
  - Handle multi-account advertisers specially (they have nested advertisers array)
- Calculate statistics:
  - Count items by type (ads_advertiser, ads_domain, ads_multi_account_advertiser)
  - Store counts in stats object
- Extract cost from result (if available)
- Log successful extraction with item count

### Step 10: Return Structured Response
- Return success response with:
  - `success: true`
  - `data` object containing:
    - `keyword`: Original keyword searched
    - `location_code`: Location code from result (if available)
    - `language_code`: Language code from result (if available)
    - `items`: Transformed items array
  - `stats`: Statistics object with counts
  - `cost`: API call cost (optional)
- For error cases in catch block:
  - Log error with console.error
  - Return:
    ```typescript
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
    ```

### Step 11: Export the Tool from Index
- Open `src/mastra/tools/index.ts`
- Add export statement at the bottom (after existing exports):
  ```typescript
  // Export DataForSEO competitor finder tool
  export { findCompetitors } from './find-competitors';
  ```
- Maintain consistent formatting with existing exports
- Add descriptive comment above the export

### Step 12: Integrate Tool with Canvas Agent
- Open `src/mastra/agents/index.ts`
- Import the new tool at the top with other tool imports:
  ```typescript
  import { completePlan, setPlan, updatePlanProgress, findCompetitors } from "@/mastra/tools";
  ```
- Add the tool to the canvasAgent's tools object:
  ```typescript
  tools: { setPlan, updatePlanProgress, completePlan, findCompetitors },
  ```
- Maintain alphabetical or logical ordering of tools
- Ensure the tool is available for the sample_agent to use

### Step 13: Update Environment Variables
- Open `.env.example`
- Add new section for DataForSEO configuration after existing API configurations (around line 25):
  ```bash
  # DataForSEO API Configuration
  # Required for competitor discovery feature (finds advertisers running Google Ads campaigns)
  # DataForSEO provides access to Google Ads Transparency data via API
  # Get your credentials from: https://dataforseo.com/
  # Pricing: Usage-based pricing starting at $0.002 per request (2000 requests/minute limit)
  # This is optional - competitor discovery won't work without it
  DATAFORSEO_LOGIN=
  DATAFORSEO_PASSWORD=
  ```
- Include clear instructions on where to obtain credentials
- Note the pricing and rate limits
- Mark as optional since it's a feature enhancement

### Step 14: Add Developer Documentation Comments
- In `src/mastra/tools/find-competitors.ts`, add comprehensive JSDoc comments:
  - At the top of the file: Tool purpose, API reference, and usage examples
  - Above the tool definition: Description of what the tool does
  - Parameter descriptions: Explain each input parameter with examples
  - Return value documentation: Explain the output structure
- Include notes about:
  - Location parameter mutual exclusivity
  - API rate limits (2000 calls/minute, 1 task per call)
  - Cost per request ($0.002 per request as of documentation)
  - Status code 20000 = success
  - Different advertiser types returned

### Step 15: Run Type Checking and Build
- Execute TypeScript compiler to check for type errors:
  - Run: `pnpm tsc --noEmit`
  - Fix any type errors that arise
  - Ensure all Zod schemas are properly typed
  - Verify import paths are correct
- Execute build command to ensure no build-time errors:
  - Run: `pnpm build`
  - Fix any build errors
  - Ensure tool is properly bundled
- Verify no existing functionality is broken

### Step 16: Run Linting and Code Quality Checks
- Execute ESLint to validate code quality:
  - Run: `pnpm lint`
  - Fix any linting errors or warnings
  - Ensure consistent code style with existing tools
  - Address any unused variables or imports
- Review code for consistency with existing tool patterns

### Step 17: Manual Testing in Development Mode
- Start development server: `pnpm dev`
- Navigate to `/dashboard/agent` in the browser
- Test the tool through the agent chat interface:
  - Test 1: "Find competitors for keyword 'fashion brand' in location code 2840"
  - Test 2: "Search for competitors in 'London,England,United Kingdom' for keyword 'seo'"
  - Test 3: "Find advertisers near coordinates '52.6178549,-155.352142' for keyword 'digital marketing'"
- Verify:
  - Tool is called successfully
  - Results are returned and displayed
  - Error handling works (test with invalid credentials)
  - Location parameter validation works (test with multiple location params)
- Check console logs for API call details and debugging info

### Step 18: Run All Validation Commands
- Execute all validation commands listed in the "Validation Commands" section
- Ensure zero regressions in existing functionality
- Verify the tool integrates smoothly with the Mastra agent system
- Confirm environment variables are properly documented

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Run TypeScript compiler to check for type errors
- `pnpm lint` - Run ESLint to validate code quality and catch potential issues
- `pnpm build` - Build the application to ensure no build-time errors
- `pnpm dev` - Start development server and manually test the tool via agent interface
- Manual test: Navigate to `/dashboard/agent` and ask agent to "find competitors for keyword 'seo' in the United States"
- Manual test: Verify the agent can use location_name parameter: "find competitors in London for keyword 'marketing'"
- Manual test: Verify error handling with invalid credentials (temporarily set wrong credentials in .env.local)
- Manual test: Verify location parameter validation by asking for multiple locations at once

## Notes

### DataForSEO API Details
- **Endpoint**: `POST https://api.dataforseo.com/v3/serp/google/ads_advertisers/live/advanced`
- **Authentication**: Basic Auth with base64-encoded `login:password`
- **Rate Limits**: Up to 2000 API calls per minute, each call can contain only one task
- **Pricing**: $0.002 per request (as of documentation date)
- **Status Codes**:
  - `20000` = Success
  - Other codes indicate errors (check `status_message` field)

### Location Parameters
The API supports three mutually exclusive location parameters:
1. **location_name**: Full location name (e.g., "London,England,United Kingdom")
2. **location_code**: Numeric location code (e.g., 2840 for United States)
3. **location_coordinate**: GPS coordinates (e.g., "52.6178549,-155.352142")

Only ONE of these should be provided per request. The tool validates this and returns an error if multiple are provided.

### Response Structure
The API returns a nested JSON structure:
```
result → tasks[] → result[] → items[]
```

Items can be of three types:
1. **ads_multi_account_advertiser**: Group of advertiser accounts under a single brand
   - Contains `advertisers[]` array with sub-accounts
   - Each sub-account has `advertiser_id` and `verified` fields
2. **ads_advertiser**: Single advertiser account
   - Contains `advertiser_id`, `title`, `location`, `verified`, `approx_ads_count`
3. **ads_domain**: Advertiser identified by domain name only
   - Contains only `domain` field

### Integration with Competitor Management
This tool complements the competitor management system (from the previous chore):
- Users can discover competitors via keyword search using `findCompetitors`
- Results include Google Advertiser IDs which are required for creating competitors
- The agent can suggest creating competitor entries based on search results
- Future enhancement: Auto-populate competitor form with data from search results

### Error Handling Considerations
- **Missing Credentials**: Return clear error message directing user to configure environment variables
- **API Errors**: Include status code and message from DataForSEO response
- **Network Errors**: Catch and return generic error message with details
- **Empty Results**: Handle cases where no competitors are found for keyword
- **Invalid Parameters**: Validate location parameter exclusivity before API call

### Tool Naming Convention
The tool is named `findCompetitors` (camelCase) to follow JavaScript/TypeScript naming conventions and match the pattern of other tools like `firecrawlScrapeWithSchema`. The tool ID uses kebab-case: `find-competitors`.

### Security Considerations
- Credentials are stored in environment variables, never hardcoded
- Use Basic Authentication as specified by DataForSEO API
- Credentials are base64-encoded in the Authorization header
- No credential logging in production (sanitize logs)
- Response data is from Google Ads Transparency Platform (public data)

### Testing Recommendations
For comprehensive testing:
1. **Valid Request**: Test with known keyword and location that has results
2. **Empty Results**: Test with obscure keyword that may have no advertisers
3. **Invalid Credentials**: Test error handling with wrong credentials
4. **Multiple Locations**: Test validation by providing multiple location parameters
5. **Priority Parameter**: Test high priority (priority: 2) vs normal (priority: 1)
6. **Tag Parameter**: Test adding custom tags for request identification

### Future Enhancements (Out of Scope)
- Caching mechanism to avoid repeated API calls for same keyword/location
- Batch processing to search multiple keywords in one agent interaction
- Integration with competitor creation workflow (auto-create from search results)
- Location code lookup tool (convert location names to location codes)
- Historical competitor tracking (store search results over time)
- Cost tracking and budget alerts for DataForSEO API usage
