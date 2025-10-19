# Chore: Add a page to display the chat that is inside of the main page (agent with canvas)

## Chore Description
Currently, the AI-powered canvas with CopilotKit chat interface is located on the main page (`src/app/page.tsx`). The chat is embedded as a sidebar on desktop and a popup on mobile. This chore involves creating a dedicated standalone page to display the chat interface, allowing users to access the AI agent conversation without the canvas view. This provides a focused chat experience and enables navigation to the chat from other parts of the application.

## Relevant Files
Use these files to resolve the chore:

- **`src/app/page.tsx`** - Contains the current implementation of the AI canvas with embedded CopilotKit chat (desktop sidebar + mobile popup). This file shows how `useCoAgent`, `CopilotChat`, `CopilotPopup`, and `AppChatHeader` are used together with the canvas.

- **`src/components/canvas/AppChatHeader.tsx`** - Reusable chat header component with avatar, online status, and close button. This will be reused in the new chat page.

- **`src/app/layout.tsx`** - Root layout that wraps the entire app with `CopilotKit` provider. Shows the CopilotKit configuration (`runtimeUrl`, `agent`, `showDevConsole`).

- **`src/app/dashboard/layout.tsx`** - Dashboard-specific layout with sidebar navigation. The new chat page should follow a similar pattern if it needs to be integrated into the dashboard.

- **`src/components/dashboard/Sidebar.tsx`** - Dashboard sidebar navigation with menu items. We'll need to add a new navigation item for the chat page here.

- **`src/lib/canvas/types.ts`** - TypeScript types for `AgentState`, `Item`, `PlanStep`, etc. These types are used by the agent state management and may be relevant if the chat page needs to reference agent state.

- **`src/lib/canvas/state.ts`** - (Need to verify) Likely contains `initialState` and state management utilities for the canvas/agent.

### New Files

- **`src/app/dashboard/chat/page.tsx`** - New dedicated chat page that renders the `CopilotChat` component in a full-page layout without the canvas. This page will use the same `useCoAgent` hook and agent configuration.

- **`src/app/chat/page.tsx`** - (Alternative) Standalone chat page outside the dashboard structure, if we want the chat to be accessible without dashboard navigation.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Read Additional Context Files
- Read `src/lib/canvas/state.ts` to understand the `initialState` and state management patterns
- Read `src/mastra/agents/index.ts` to understand the agent configuration and how the `sample_agent` is set up
- Read `src/app/api/copilotkit/route.ts` to understand the CopilotKit runtime configuration

### Step 2: Create the Dedicated Chat Page Component
- Create new file `src/app/dashboard/chat/page.tsx`
- Import necessary CopilotKit components: `useCoAgent`, `CopilotChat`, `useCopilotAdditionalInstructions`
- Import `AppChatHeader` from `@/components/canvas/AppChatHeader`
- Import `AgentState` and `initialState` from canvas library
- Set up the `useCoAgent` hook with `name: "sample_agent"` and `initialState` (same as main page)
- Configure `useCopilotAdditionalInstructions` to provide context instructions to the agent (can be simplified compared to the canvas page since there's no canvas state to manage)
- Render a full-page layout with:
  - Page title/header indicating this is the AI Chat interface
  - `CopilotChat` component occupying the main content area
  - Appropriate labels and suggestions matching the chat experience
  - Proper styling to fill the available space
- Include responsive design considerations (mobile + desktop)

### Step 3: Add Navigation to the Chat Page
- Update `src/components/dashboard/Sidebar.tsx`:
  - Add a new navigation item to the `navItems` array with:
    - `title: 'AI Chat'` or `'Assistant'`
    - `href: '/dashboard/chat'`
    - `icon: MessageSquare` or `Bot` from `lucide-react` (import the icon)
  - The sidebar will automatically render the new navigation item

### Step 4: Test the Chat Page Integration
- Verify the new `/dashboard/chat` route is accessible
- Test that the chat interface loads correctly with the `sample_agent`
- Verify that the agent can respond to messages
- Check that the navigation item appears in the sidebar and highlights correctly when on the chat page
- Test on both desktop and mobile viewports to ensure responsive behavior
- Verify that agent state is properly initialized and managed

### Step 5: Optional Enhancement - Add Plan Status Display
- If the agent uses plan steps (as seen in the main page), consider adding a `useCoAgentStateRender` hook to display plan progress in the chat page
- This would show the user when the agent is executing multi-step plans
- Copy the plan status rendering logic from `src/app/page.tsx` lines 87-134 if needed

### Step 6: Run Validation Commands
- Execute all validation commands listed below to ensure the chore is complete with zero regressions

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm install` - Ensure all dependencies are installed
- `pnpm run lint` - Run ESLint to check for code quality issues
- `pnpm tsc --noEmit` - Run TypeScript compiler to verify there are no type errors
- `pnpm run build` - Build the application to ensure the new page compiles correctly and there are no build errors
- `pnpm run dev` - Start the development server and manually verify:
  - Navigate to `/dashboard/chat` and verify the chat interface renders
  - Send a message to the agent and verify it responds correctly
  - Verify the sidebar navigation shows the new "AI Chat" item
  - Test navigation between different dashboard pages
  - Test responsive behavior on mobile viewport

## Notes
- The chat page should reuse the existing `sample_agent` configuration and CopilotKit runtime, ensuring consistency with the main canvas page
- Consider whether the chat page should have access to the full canvas state or operate independently - for simplicity, it can use the same `useCoAgent` hook but may not need all the canvas-specific actions
- The chat suggestions should be tailored to general conversation rather than canvas-specific operations (e.g., remove "Add a Project", "Add an Entity" suggestions)
- If users want the chat to create/manage canvas items, they should be directed back to the main canvas page
- Consider adding a link or button in the chat page to navigate to the full canvas view
- The chat page provides a distraction-free environment for users to have extended conversations with the AI agent
- This implementation creates the chat page within the dashboard structure (`/dashboard/chat`) - if a standalone route is preferred, create `src/app/chat/page.tsx` instead and adjust navigation accordingly
