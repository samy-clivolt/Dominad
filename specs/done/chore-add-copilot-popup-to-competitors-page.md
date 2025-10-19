# Chore: Add CopilotPopup to Competitors Page with Competitor CRUD Actions

## Chore Description
Create a copy of the `sample_agent` AI assistant functionality inside the Competitors page (`/dashboard/competitors`). Use `CopilotPopup` for the UI (similar to the mobile view in the agent page), reuse the same Mastra agent on the server side (`sample_agent`), but only expose `useCopilotAction` hooks linked to competitor CRUD operations. This will allow users to manage competitors through natural language commands directly from the competitors page.

The implementation will:
1. Add CopilotKit provider wrapping to the competitors page
2. Implement CopilotPopup UI component for chat interface
3. Add competitor-specific useCopilotAction hooks (create, update, delete, list, get details)
4. Connect to the existing `sample_agent` Mastra agent
5. Provide context-aware instructions for competitor management

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Reference

**`src/app/dashboard/agent/page.tsx`** (lines 1-1307)
- Reference implementation showing how to use CopilotKit with CopilotPopup
- Lines 1289-1303 show CopilotPopup implementation for mobile
- Lines 872-1097 contain competitor management useCopilotAction hooks to replicate
- Lines 26-29 show useCoAgent initialization with sample_agent
- Lines 155-215 show useCopilotAdditionalInstructions pattern
- Shows helper functions for validation (lines 327-351)

**`src/app/dashboard/competitors/page.tsx`** (lines 1-52)
- Current competitors page implementation
- Uses useCompetitors hook for data access
- Displays CompetitorsTable component
- Needs to be enhanced with CopilotKit integration

**`src/hooks/useCompetitors.tsx`** (lines 1-44)
- Hook for accessing CompetitorContext
- Provides competitors array and CRUD operations
- Already used in the agent page

**`src/contexts/CompetitorContext.tsx`** (lines 1-384)
- Provides competitor state and operations
- Methods: createCompetitor, updateCompetitor, deleteCompetitor, getCompetitorById
- Includes validation and error handling

**`src/lib/dashboard/types.ts`** (lines 31-44)
- Competitor interface definition
- Defines all fields: id, name, website, domain, status, googleAdvertiserId, etc.

**`src/components/providers/CopilotKitProvider.tsx`** (lines 1-17)
- Global CopilotKit provider configuration
- Sets agent to "sample_agent" and runtimeUrl to "/api/copilotkit"
- Currently wraps the entire app

**`src/components/canvas/AppChatHeader.tsx`**
- Contains PopupHeader component used with CopilotPopup
- Imported in agent page for mobile popup header

**`src/app/api/copilotkit/route.ts`** (lines 1-42)
- CopilotKit API route that connects to Mastra agents
- Already configured to work with sample_agent
- No changes needed

**`src/mastra/agents/index.ts`** (lines 1-51)
- Exports canvasAgent as "sample_agent"
- Already includes findCompetitors tool
- No changes needed

### New Files
None required - all changes are modifications to existing files.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Import Required CopilotKit Dependencies
- Open `src/app/dashboard/competitors/page.tsx`
- Add imports at the top of the file:
  - Import `CopilotPopup` from `"@copilotkit/react-ui"`
  - Import `CopilotKitCSSProperties` from `"@copilotkit/react-ui"`
  - Import CSS: `"@copilotkit/react-ui/styles.css"`
  - Import `useCopilotAction, useCopilotAdditionalInstructions` from `"@copilotkit/react-core"`
  - Import `PopupHeader` from `"@/components/canvas/AppChatHeader"`
  - Import `Competitor` type from `"@/lib/dashboard/types"`
  - Import `useState, useCallback` from `"react"`

### Step 2: Add Helper Functions for Competitor Management
- In `src/app/dashboard/competitors/page.tsx`, after the imports and before the component, add helper functions:
  - `validateGoogleAdvertiserId(id: string): boolean` - Validates AR + exactly 20 digits format (e.g., AR14017378248766259201)
  - `extractDomainFromUrl(url: string): string` - Extracts domain from URL, removes protocol and www prefix
  - `findCompetitorByName(name: string, competitors: Competitor[]): Competitor | undefined` - Case-insensitive search by name
- Copy implementation from `src/app/dashboard/agent/page.tsx` lines 327-351

### Step 3: Setup Component State and Hooks
- In the `CompetitorsPage` component:
  - Destructure additional values from `useCompetitors()`: `{ competitors, loading, createCompetitor, updateCompetitor, deleteCompetitor, getCompetitorById, error }`
  - Add state for mounted check: `const [isMounted, setIsMounted] = useState(false)`
  - Add useEffect to set isMounted to true on mount (prevents SSR issues with CopilotPopup)

### Step 4: Add useCopilotAction for Creating Competitors
- Inside the `CompetitorsPage` component, add `useCopilotAction` hook for `createCompetitor`
- Configuration:
  - `name: "createCompetitor"`
  - `description: "Create a new competitor in the system with name, website, and Google Advertiser ID."`
  - `available: "remote"`
  - Parameters (array):
    - `name` (string, required): "Competitor company name"
    - `website` (string, required): "Competitor website URL (full URL with https://)"
    - `googleAdvertiserId` (string, required): "Google Advertiser ID in format AR followed by 20 digits (e.g., AR14017378248766259201)"
    - `domain` (string, optional): "Normalized domain without protocol (auto-extracted from website if not provided)"
    - `status` (string, optional): "Status: 'Active', 'Inactive', or 'Monitoring' (default: 'Active')"
    - `targetCountries` (string[], optional): "Array of ISO 3166-1 alpha-2 country codes"
    - `targetLanguages` (string[], optional): "Array of ISO 639-1 language codes"
    - `niche` (string, optional): "Specific niche or vertical"
    - `industry` (string, optional): "Broad industry category"
    - `isMonitoring` (boolean, optional): "Enable active monitoring (default: false)"
- Handler implementation:
  - Validate Google Advertiser ID format using helper function
  - Extract domain from website if not provided
  - Build competitor data object with proper typing
  - Call `await createCompetitor(competitorData)`
  - Return success message with competitor details
  - Wrap in try-catch, log errors, return error messages
- Copy implementation pattern from `src/app/dashboard/agent/page.tsx` lines 873-921

### Step 5: Add useCopilotAction for Updating Competitors
- Add `useCopilotAction` hook for `updateCompetitor`
- Configuration:
  - `name: "updateCompetitor"`
  - `description: "Update an existing competitor's information by ID or name. At least one field must be provided to update."`
  - `available: "remote"`
  - Parameters: competitorId, competitorName (both optional, one required), plus all optional update fields matching Competitor interface
- Handler implementation:
  - Validate either competitorId or competitorName is provided
  - Find competitor ID by name if needed using helper function
  - Validate Google Advertiser ID if provided
  - Filter out undefined/null values from updates
  - Call `await updateCompetitor(finalCompetitorId, filteredUpdates)`
  - Return success message with updated fields list
  - Error handling with try-catch
- Copy implementation from `src/app/dashboard/agent/page.tsx` lines 923-990

### Step 6: Add useCopilotAction for Deleting Competitors
- Add `useCopilotAction` hook for `deleteCompetitor`
- Configuration:
  - `name: "deleteCompetitor"`
  - `description: "Delete a competitor from the system by ID or name. This action is irreversible."`
  - `available: "remote"`
  - Parameters: competitorId (string, optional), competitorName (string, optional)
- Handler implementation:
  - Validate either competitorId or competitorName is provided
  - Find competitor by name if needed
  - Call `await deleteCompetitor(finalCompetitorId)`
  - Return success confirmation message
  - Error handling with try-catch
- Copy implementation from `src/app/dashboard/agent/page.tsx` lines 992-1030

### Step 7: Add useCopilotAction for Listing Competitors
- Add `useCopilotAction` hook for `listCompetitors`
- Configuration:
  - `name: "listCompetitors"`
  - `description: "Get a list of all competitors in the system with their details."`
  - `available: "remote"`
  - Parameters: empty array
- Handler implementation:
  - Check if loading, return loading message
  - Check if competitors array is empty
  - Format competitors array with key fields
  - Return formatted list as JSON string
  - Error handling with try-catch
- Copy implementation from `src/app/dashboard/agent/page.tsx` lines 1032-1063

### Step 8: Add useCopilotAction for Getting Competitor Details
- Add `useCopilotAction` hook for `getCompetitorDetails`
- Configuration:
  - `name: "getCompetitorDetails"`
  - `description: "Get detailed information about a specific competitor by ID or name."`
  - `available: "remote"`
  - Parameters: competitorId (string, optional), competitorName (string, optional)
- Handler implementation:
  - Validate either competitorId or competitorName is provided
  - Find competitor using helper functions
  - Return full competitor object as JSON
  - Handle not found cases
  - Error handling with try-catch
- Copy implementation from `src/app/dashboard/agent/page.tsx` lines 1065-1097

### Step 9: Add useCopilotAdditionalInstructions
- Add `useCopilotAdditionalInstructions` hook to provide context to the AI agent
- Instructions should include:
  - "COMPETITOR MANAGEMENT:"
  - "You are helping the user manage competitors on the Competitors page."
  - "You can create, update, delete, list, and get details about competitors."
  - "Required fields for creation: name, website, googleAdvertiserId"
  - "Google Advertiser ID format: AR followed by exactly 20 digits (e.g., AR14017378248766259201)"
  - "When updating or deleting, you can reference by either ID or name."
  - "Always confirm before deleting a competitor."
  - Current state: `Competitors in system: ${competitors.length}`
  - Error state if present: `Current error: ${error}`
- Copy pattern from `src/app/dashboard/agent/page.tsx` lines 155-215 and adapt for competitors context

### Step 10: Add CopilotPopup UI Component
- At the end of the component JSX (before the closing div), add a conditional CopilotPopup:
  ```tsx
  {isMounted && (
    <CopilotPopup
      Header={PopupHeader}
      labels={{
        title: "Competitor Assistant",
        initial: "👋 I can help you manage competitors. Ask me to create, update, list, or delete competitors using natural language."
      }}
      suggestions={[
        { title: "List Competitors", message: "Show me all competitors" },
        { title: "Create Competitor", message: "Create a new competitor named Nike" },
        { title: "Get Details", message: "Show me details for Nike" },
        { title: "Update Competitor", message: "Update Nike's website" },
      ]}
    />
  )}
  ```
- Wrap the entire component return in a div with CopilotKit CSS properties:
  ```tsx
  <div style={{ "--copilot-kit-primary-color": "#2563eb" } as CopilotKitCSSProperties}>
    {/* existing JSX */}
  </div>
  ```
- Copy pattern from `src/app/dashboard/agent/page.tsx` lines 1287-1304

### Step 11: Update Layout Structure
- Ensure the competitors page content is wrapped properly
- The structure should be:
  ```tsx
  <div style={{ ... } as CopilotKitCSSProperties} className="space-y-6">
    <div>
      {/* header */}
    </div>
    {loading ? /* loading state */ : <CompetitorsTable />}
    {isMounted && <CopilotPopup ... />}
  </div>
  ```

### Step 12: Run Validation Commands
- Execute all validation commands listed below
- Fix any TypeScript errors, linting issues, or build errors
- Verify all existing functionality still works correctly

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Run TypeScript compiler to check for type errors
- `pnpm lint` - Run ESLint to validate code quality
- `pnpm build` - Build the application to ensure no build-time errors
- `pnpm dev` - Start development server and manually test the competitors page
- Manual test: Navigate to `/dashboard/competitors` and verify page loads correctly
- Manual test: Click the CopilotPopup chat button (should appear as floating button)
- Manual test: Ask the assistant "Show me all competitors" - verify it returns the list
- Manual test: Ask "Create a new competitor named TestCorp with website https://testcorp.com and Google Advertiser ID AR12345678901234567890" - verify creation
- Manual test: Ask "Update TestCorp's status to Inactive" - verify update
- Manual test: Ask "Delete TestCorp" - verify deletion with confirmation
- Manual test: Verify existing CompetitorsTable functionality still works (sorting, filtering, manual CRUD)
- Manual test: Verify no console errors or warnings

## Notes

### Key Differences from Agent Page Implementation
- **No Canvas State**: Unlike the agent page which manages canvas items with `useCoAgent`, this implementation focuses solely on competitor CRUD operations
- **No Global State**: No `setState`, no canvas items, no plan tracking - only competitor operations
- **Simpler UI**: Only CopilotPopup, no sidebar chat, no canvas rendering
- **Focused Actions**: Only 5 actions (create, update, delete, list, get) vs. 20+ actions in agent page
- **Same Agent**: Reuses `sample_agent` from Mastra but only exposes competitor-related tools

### CopilotPopup vs CopilotChat
- `CopilotPopup` appears as a floating button in the bottom-right corner
- Opens a chat dialog when clicked
- Better UX for pages with existing content (like the CompetitorsTable)
- `CopilotChat` is a full sidebar used in desktop view of agent page
- We only need CopilotPopup for this implementation

### Agent Reuse Strategy
- The competitors page will connect to the same `sample_agent` via CopilotKit
- The agent has access to all tools defined in `src/mastra/agents/index.ts`
- However, only the competitor-related `useCopilotAction` hooks are exposed on this page
- This means the agent CAN technically access canvas tools, but the UI won't suggest or guide users toward them
- The `useCopilotAdditionalInstructions` helps focus the agent on competitor tasks

### Google Advertiser ID Format
- **Correct format**: AR + exactly 20 digits (e.g., AR14017378248766259201)
- **NOT**: AR- or AR-XXXXXXXXXX (the hyphen format is incorrect)
- The validation regex should be: `/^AR\d{20}$/`
- This is different from the old format mentioned in some spec files

### Error Handling Best Practices
- All async operations wrapped in try-catch
- Error messages returned as strings to the agent
- Toast notifications shown to user via CompetitorContext
- Logging with correlation IDs for debugging

### Testing Strategy
- Test with real competitor data in the database
- Verify that operations triggered from the popup update the CompetitorsTable in real-time (via CompetitorContext state updates)
- Test edge cases: missing fields, invalid Google Advertiser IDs, non-existent competitors
- Verify that the popup doesn't interfere with existing table functionality

### Future Enhancements (Out of Scope)
- Bulk operations via natural language (e.g., "create 5 competitors from this list")
- Voice input for competitor management
- Integration with external data sources (Google Ads API)
- Natural language queries for filtering table (e.g., "show me active competitors in France")
- Scheduled competitor monitoring setup via chat
