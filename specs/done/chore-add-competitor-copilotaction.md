# Chore: Add useCopilotAction for Competitor Management

## Chore Description
Create useCopilotAction hooks in the AI Agent page (`/dashboard/agent`) to allow the Copilot AI agent to create and modify competitors through natural language commands. This will enable users to interact with the agent to perform competitor CRUD operations without manually using the CompetitorFormDialog or CompetitorsTable.

The implementation should leverage the existing CompetitorContext API operations (createCompetitor, updateCompetitor) and follow the patterns established in the canvas agent page for other useCopilotAction hooks.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

**`src/app/dashboard/agent/page.tsx`** (lines 1-1038)
- Main AI agent page with CopilotKit integration
- Contains existing useCopilotAction examples for canvas items (createItem, setItemName, etc.)
- Will add new competitor management actions here
- Already imports and uses useCoAgent, useCopilotAction hooks
- Contains useCopilotAdditionalInstructions for contextual prompts

**`src/contexts/CompetitorContext.tsx`** (lines 1-384)
- Provides CompetitorContext with createCompetitor, updateCompetitor, deleteCompetitor operations
- Already integrates with API routes and includes comprehensive logging
- Needs to be imported into agent page to access operations
- Includes validation and error handling via API layer

**`src/hooks/useCompetitors.tsx`** (lines 1-45)
- Custom hook for accessing CompetitorContext
- Provides type-safe access to competitor operations
- Should be used in the agent page to access competitor state and methods

**`src/lib/dashboard/types.ts`** (lines 31-44)
- Contains Competitor interface definition
- Defines validation schema for competitor fields (name, website, domain, status, googleAdvertiserId, etc.)
- Reference for parameter types in useCopilotAction hooks

**`src/app/api/competitors/route.ts`** (lines 1-72)
- API route for GET (list all) and POST (create) operations
- Contains createCompetitorSchema (Zod validation) for required fields
- Used by CompetitorContext but no direct changes needed

**`src/app/api/competitors/[id]/route.ts`** (lines 1-121)
- API route for GET, PATCH, DELETE operations by ID
- Contains updateCompetitorSchema (Zod validation) for optional update fields
- Used by CompetitorContext but no direct changes needed

### New Files
None required - all changes are additions to existing files.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Import CompetitorContext and useCompetitors into Agent Page
- Open `src/app/dashboard/agent/page.tsx`
- Add import statement for `useCompetitors` hook at the top of the file (around line 3-21 where other hooks are imported)
- Add import statement for `Competitor` type from `@/lib/dashboard/types`
- Initialize the `useCompetitors()` hook inside the `CopilotKitPage` component (around line 24-35 where other hooks are initialized)
- Store the returned context methods in destructured variables: `{ competitors, createCompetitor, updateCompetitor, deleteCompetitor, getCompetitorById }`

### Step 2: Add useCopilotAction for Creating Competitors
- In `src/app/dashboard/agent/page.tsx`, after the existing useCopilotAction hooks (around line 311-827), add a new `useCopilotAction` hook for `createCompetitor`
- Configure the action with:
  - `name: "createCompetitor"`
  - `description: "Create a new competitor in the system with name, website, and Google Advertiser ID."`
  - `available: "remote"`
  - `parameters`: Array of parameter objects matching the Competitor interface:
    - `name` (string, required): "Competitor company name"
    - `website` (string, required): "Competitor website URL (full URL with https://)"
    - `googleAdvertiserId` (string, required): "Google Advertiser ID in format AR-XXXXXXXXXX (10 digits)"
    - `domain` (string, optional): "Normalized domain without protocol (auto-extracted from website if not provided)"
    - `status` (string, optional): "Status: 'Active', 'Inactive', or 'Monitoring' (default: 'Active')"
    - `targetCountries` (array of strings, optional): "Array of ISO 3166-1 alpha-2 country codes"
    - `targetLanguages` (array of strings, optional): "Array of ISO 639-1 language codes"
    - `niche` (string, optional): "Specific niche or vertical"
    - `industry` (string, optional): "Broad industry category"
    - `isMonitoring` (boolean, optional): "Enable active monitoring (default: false)"
- Implement the `handler` function:
  - Accept parameters as typed object: `{ name, website, googleAdvertiserId, domain, status, targetCountries, targetLanguages, niche, industry, isMonitoring }`
  - Extract domain from website if domain parameter not provided (using URL parsing)
  - Call `createCompetitor()` with the competitor data object (omitting `id` field)
  - Return success confirmation message or the created competitor ID
  - Handle async operation with proper try-catch and logging

### Step 3: Add useCopilotAction for Updating Competitors
- In `src/app/dashboard/agent/page.tsx`, after the createCompetitor action, add a new `useCopilotAction` hook for `updateCompetitor`
- Configure the action with:
  - `name: "updateCompetitor"`
  - `description: "Update an existing competitor's information by ID or name. At least one field must be provided to update."`
  - `available: "remote"`
  - `parameters`: Array of parameter objects:
    - `competitorId` (string, optional): "Competitor ID to update (provide either competitorId or competitorName)"
    - `competitorName` (string, optional): "Competitor name to search and update (provide either competitorId or competitorName)"
    - `name` (string, optional): "New competitor company name"
    - `website` (string, optional): "New competitor website URL"
    - `googleAdvertiserId` (string, optional): "New Google Advertiser ID"
    - `domain` (string, optional): "New normalized domain"
    - `status` (string, optional): "New status: 'Active', 'Inactive', or 'Monitoring'"
    - `targetCountries` (array of strings, optional): "New array of target country codes"
    - `targetLanguages` (array of strings, optional): "New array of target language codes"
    - `niche` (string, optional): "New niche or vertical"
    - `industry` (string, optional): "New industry category"
    - `lastAnalysisDate` (string, optional): "New last analysis date (ISO format)"
    - `isMonitoring` (boolean, optional): "New monitoring status"
- Implement the `handler` function:
  - Accept parameters as typed object with all optional update fields
  - If `competitorName` is provided instead of `competitorId`, search the `competitors` array to find the competitor by name and extract its ID
  - Validate that either `competitorId` or `competitorName` is provided
  - Filter out undefined/null values from the updates object (only send fields that are actually being updated)
  - Call `updateCompetitor(id, updates)` with the competitor ID and filtered updates object
  - Return success confirmation message with the updated competitor name
  - Handle async operation with proper try-catch and logging

### Step 4: Add useCopilotAction for Deleting Competitors
- In `src/app/dashboard/agent/page.tsx`, after the updateCompetitor action, add a new `useCopilotAction` hook for `deleteCompetitor`
- Configure the action with:
  - `name: "deleteCompetitor"`
  - `description: "Delete a competitor from the system by ID or name. This action is irreversible."`
  - `available: "remote"`
  - `parameters`: Array of parameter objects:
    - `competitorId` (string, optional): "Competitor ID to delete (provide either competitorId or competitorName)"
    - `competitorName` (string, optional): "Competitor name to search and delete (provide either competitorId or competitorName)"
- Implement the `handler` function:
  - Accept parameters: `{ competitorId, competitorName }`
  - If `competitorName` is provided, search for the competitor by name to get its ID
  - Validate that either `competitorId` or `competitorName` is provided
  - Call `deleteCompetitor(id)` with the competitor ID
  - Return success confirmation message
  - Handle async operation with proper try-catch and logging

### Step 5: Add useCopilotAction for Listing Competitors
- In `src/app/dashboard/agent/page.tsx`, after the deleteCompetitor action, add a new `useCopilotAction` hook for `listCompetitors`
- Configure the action with:
  - `name: "listCompetitors"`
  - `description: "Get a list of all competitors in the system with their details."`
  - `available: "remote"`
  - `parameters`: Empty array (no parameters needed)
- Implement the `handler` function:
  - Return the `competitors` array from the context
  - Format the response to include key fields: id, name, website, googleAdvertiserId, status, isMonitoring
  - Handle cases where competitors array is empty

### Step 6: Add useCopilotAction for Getting Competitor Details
- In `src/app/dashboard/agent/page.tsx`, after the listCompetitors action, add a new `useCopilotAction` hook for `getCompetitorDetails`
- Configure the action with:
  - `name: "getCompetitorDetails"`
  - `description: "Get detailed information about a specific competitor by ID or name."`
  - `available: "remote"`
  - `parameters`: Array of parameter objects:
    - `competitorId` (string, optional): "Competitor ID (provide either competitorId or competitorName)"
    - `competitorName` (string, optional): "Competitor name (provide either competitorId or competitorName)"
- Implement the `handler` function:
  - Accept parameters: `{ competitorId, competitorName }`
  - If `competitorName` is provided, search competitors array by name
  - If `competitorId` is provided, call `getCompetitorById(competitorId)`
  - Return the full competitor object or a "not found" message
  - Handle cases where competitor doesn't exist

### Step 7: Update useCopilotAdditionalInstructions
- In `src/app/dashboard/agent/page.tsx`, locate the `useCopilotAdditionalInstructions` hook (around line 151-200)
- Add competitor management instructions to the existing instructions array:
  - Add section header: "COMPETITOR MANAGEMENT:"
  - Add instruction: "You can create, update, delete, list, and get details about competitors using the competitor management tools."
  - Add instruction: "When creating a competitor, the required fields are: name, website, and googleAdvertiserId."
  - Add instruction: "Google Advertiser IDs must be in format AR-XXXXXXXXXX (10 digits after AR-)."
  - Add instruction: "When updating or deleting, you can reference a competitor by either ID or name."
  - Add instruction: "Always confirm with the user before deleting a competitor."
  - Add summary of current competitors count: `Competitors in system: ${competitors.length}`
- Add these instructions to the return array of the `useCopilotAdditionalInstructions` callback

### Step 8: Add Loading and Error State Handling
- In `src/app/dashboard/agent/page.tsx`, where the useCompetitors hook is initialized (Step 1)
- Destructure additional state: `{ loading, error }` from the useCompetitors context
- Add conditional rendering or state checks in the useCopilotAction handlers:
  - If `loading` is true, return a message indicating data is loading
  - If `error` exists, include it in the additional instructions as context
- Optional: Add a visual indicator in the chat UI when competitor operations are in progress

### Step 9: Add Validation Helpers
- In `src/app/dashboard/agent/page.tsx`, before the useCopilotAction hooks, add helper functions:
  - `validateGoogleAdvertiserId(id: string): boolean` - Validates AR-XXXXXXXXXX format (AR- prefix + 10 digits)
  - `extractDomainFromUrl(url: string): string` - Extracts domain from full URL (removes protocol and www)
  - `findCompetitorByName(name: string, competitors: Competitor[]): Competitor | undefined` - Case-insensitive search by name
- Use these helpers in the useCopilotAction handlers to ensure data quality

### Step 10: Run Validation Commands
- Execute all validation commands listed below to ensure zero regressions
- Fix any TypeScript errors, linting issues, or build errors that arise
- Test the application in development mode to verify the agent can execute competitor operations
- Verify that all existing functionality (canvas items, other actions) still works correctly

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Run TypeScript compiler to check for type errors
- `pnpm lint` - Run ESLint to validate code quality and catch potential issues
- `pnpm build` - Build the application to ensure no build-time errors
- `pnpm dev` - Start development server and manually test the agent page
- Manual test: Open `/dashboard/agent` and ask the agent to "create a new competitor named Nike"
- Manual test: Verify the agent can list competitors with "show me all competitors"
- Manual test: Verify the agent can update a competitor with "update Nike's website to https://nike.com"
- Manual test: Verify the agent can delete a competitor with "delete the Nike competitor"

## Notes

### CopilotKit Integration Pattern
The implementation follows the established CopilotKit pattern used in the canvas page:
- Use `useCopilotAction` hooks with descriptive names and clear parameter definitions
- Set `available: "remote"` to enable AI agent access
- Implement async handlers that call context methods
- Return meaningful success/error messages for user feedback

### Competitor Context Integration
The CompetitorContext provides:
- Full CRUD operations with API integration
- User authentication and authorization (via requireAuth in API routes)
- Comprehensive logging with correlation IDs
- Error handling with toast notifications
- Validation via Zod schemas in API layer

### Data Validation Considerations
- Google Advertiser ID format: Must be `AR-` followed by exactly 10 digits
- Website URLs: Should include protocol (https://) for proper validation
- Domain extraction: Remove protocol, www, and trailing slashes for normalized storage
- Country codes: ISO 3166-1 alpha-2 format (e.g., "FR", "US", "BE")
- Language codes: ISO 639-1 format (e.g., "en", "fr", "nl")

### User Experience Enhancements
- The agent should provide clear feedback after each operation
- Use natural language responses (e.g., "I've created the competitor Nike with ID xyz123")
- When searching by name, perform case-insensitive matching for better UX
- Suggest corrections if validation fails (e.g., "The Google Advertiser ID format is incorrect. It should be AR-XXXXXXXXXX")

### Security Considerations
- All operations are user-scoped via authentication in API routes (requireAuth)
- CompetitorContext automatically includes userId in API calls
- Delete operations should be confirmed before execution to prevent accidental deletions
- No need to re-implement authentication or authorization in the agent handlers

### Future Enhancements (Out of Scope)
- Bulk operations (create/update multiple competitors at once)
- Import competitors from CSV or external sources
- Integration with Google Ads API for automatic advertiser ID validation
- Competitor monitoring schedule management
- Natural language queries for filtering competitors (e.g., "show me active competitors in France")
