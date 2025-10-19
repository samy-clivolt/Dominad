# Feature: AI Chat Landing Page

## Metadata
prompt: `CREATE a landing page that looks like an AI chat search bar, start by installing this component : npx shadcn@latest add https://21st.dev/r/ruixen.ui/ruixen-moon-chat\\
here is the look of this component : [Image #2]
The goal is to write copywriting here is an example [Image #1]\
USER JOURNEY : Add some suggestions under the search bar and add menu in the center with a signup button at the right\
use only shadcn component (classic color for now)\
when the user click on the 'send' button here is redirected to the signup process with the background of the app blurred`

## Feature Description
Create a modern, AI-powered landing page that serves as the entry point for Dominad. The page will feature:
- A hero section with compelling copywriting ("spy on any competitor's ads")
- An AI chat-style search bar prominently displayed in the center
- Interactive suggestion chips below the search bar
- A navigation menu in the header with a signup button
- A seamless redirect to signup when users engage with the search bar
- Blurred background effect during signup to maintain context

This landing page will replace the current canvas-based home page (`/`) and create a better first impression for new users.

## User Story
As a new visitor to Dominad
I want to see an engaging landing page with a clear value proposition
So that I understand what the product does and can quickly sign up to access competitor intelligence

## Problem Statement
Currently, the home page (`/`) displays an AI canvas interface with CopilotKit integration, which is designed for authenticated users. New visitors don't have a clear entry point that:
1. Explains the value proposition of Dominad
2. Provides an intuitive call-to-action
3. Captures their interest with interactive elements
4. Guides them to sign up

This creates friction in the user acquisition funnel and doesn't properly showcase the product's capabilities.

## Solution Statement
Create a dedicated landing page at `/` that:
1. Uses the Ruixen Moon Chat component for a modern AI search bar aesthetic
2. Displays compelling marketing copy emphasizing competitor ad intelligence
3. Includes suggestion chips to demonstrate use cases
4. Redirects to `/signup` with a blurred background effect when users interact with the search bar
5. Moves the current canvas functionality to `/dashboard` or `/canvas` (authenticated route)
6. Uses only shadcn/ui components to maintain design consistency

## Relevant Files

### Existing Files to Modify
- `src/app/page.tsx` - Currently contains the CopilotKit canvas. Will be replaced with the new landing page.
- `src/app/layout.tsx` - May need to conditionally wrap CopilotKit provider only for authenticated routes.
- `middleware.ts` - Already handles auth middleware. May need to ensure landing page is public.
- `src/app/globals.css` - Will add custom styles for the landing page blur effects and animations.

### New Files to Create

#### Components
- `src/components/landing/HeroSection.tsx` - Main hero section with headline and subheadline
- `src/components/landing/AISearchBar.tsx` - Custom wrapper around Ruixen Moon Chat component
- `src/components/landing/SuggestionChips.tsx` - Interactive suggestion buttons below search bar
- `src/components/landing/LandingNav.tsx` - Navigation header with logo and signup button
- `src/components/landing/BlurredSignupOverlay.tsx` - Overlay component for blurred signup experience

#### Pages
- `src/app/canvas/page.tsx` - Move existing canvas functionality here (authenticated route)
- `src/app/dashboard/canvas/page.tsx` - Alternative location within dashboard structure

#### Utilities
- `src/lib/landing/suggestions.ts` - Configuration for search suggestions
- `src/lib/landing/copywriting.ts` - Centralized copywriting content

## Implementation Plan

### Phase 1: Foundation
1. Install the Ruixen Moon Chat component from 21st.dev
2. Create the basic landing page structure and routing
3. Set up authentication guards to protect the canvas route
4. Update middleware to ensure landing page is publicly accessible

### Phase 2: Core Implementation
1. Build the landing page hero section with copywriting
2. Integrate the AI search bar component
3. Create suggestion chips with interaction handlers
4. Build the navigation header with signup button
5. Implement the blurred signup overlay

### Phase 3: Integration
1. Move existing canvas to authenticated route
2. Update layout to conditionally wrap CopilotKit
3. Add navigation from dashboard to canvas
4. Test the complete user journey from landing → signup → dashboard
5. Ensure proper routing and authentication flow

## Step by Step Tasks

### 1. Install Ruixen Moon Chat Component
- Run `npx shadcn@latest add https://21st.dev/r/ruixen.ui/ruixen-moon-chat`
- Verify the component is installed in `src/components/ui/`
- Test importing the component

### 2. Create Landing Page Directory Structure
- Create `src/components/landing/` directory
- Create `src/lib/landing/` directory for utilities
- Create necessary subdirectories

### 3. Create Copywriting Configuration
- Create `src/lib/landing/copywriting.ts`
- Define hero headline: "spy on any competitor's ads"
- Define subheadline: "Get instant access to winning ad strategies. Just name the competitor."
- Export copywriting constants

### 4. Create Suggestion Chips Configuration
- Create `src/lib/landing/suggestions.ts`
- Define 4-6 example suggestions (e.g., "Show me Nike's latest ads", "Analyze Airbnb's strategy")
- Export suggestions array

### 5. Build Landing Navigation Component
- Create `src/components/landing/LandingNav.tsx`
- Add logo/brand name on the left
- Add centered navigation menu (optional links)
- Add signup button on the right
- Use shadcn Button component
- Make responsive for mobile

### 6. Build Hero Section Component
- Create `src/components/landing/HeroSection.tsx`
- Display main headline with large, bold typography
- Display subheadline with muted text
- Center align all content
- Use Tailwind for spacing and typography

### 7. Build AI Search Bar Component
- Create `src/components/landing/AISearchBar.tsx`
- Integrate Ruixen Moon Chat component
- Style with rounded borders and shadow
- Add microphone icon (optional)
- Add send button that triggers redirect
- Use shadcn Input and Button components

### 8. Build Suggestion Chips Component
- Create `src/components/landing/SuggestionChips.tsx`
- Map through suggestions from configuration
- Render as shadcn Badge or Button components
- Add click handlers that populate search bar
- Style as pill-shaped chips
- Make responsive (wrap on mobile)

### 9. Build Blurred Signup Overlay Component
- Create `src/components/landing/BlurredSignupOverlay.tsx`
- Create full-screen overlay with backdrop-blur
- Import and render SignupForm component
- Add close button (X icon)
- Use framer-motion for fade-in animation
- Use shadcn Dialog or custom modal

### 10. Create New Landing Page
- Update `src/app/page.tsx`
- Remove CopilotKit canvas code
- Import and compose landing components:
  - LandingNav
  - HeroSection
  - AISearchBar
  - SuggestionChips
- Add state for showing signup overlay
- Add handler for search bar interaction
- Make the page publicly accessible (no auth required)

### 11. Move Canvas to Authenticated Route
- Create `src/app/dashboard/canvas/page.tsx`
- Move all canvas code from `src/app/page.tsx` to the new location
- Update imports if necessary
- Add to dashboard navigation sidebar

### 12. Update Root Layout
- Modify `src/app/layout.tsx`
- Conditionally wrap CopilotKit provider
- Only include CopilotKit for `/dashboard/*` routes
- Keep ErrorBoundaryProvider global

### 13. Create Dashboard Layout Update
- Update `src/app/dashboard/layout.tsx` if needed
- Ensure CopilotKit is available in dashboard context
- Add navigation link to canvas page in sidebar

### 14. Update Middleware
- Verify `middleware.ts` allows public access to landing page
- Ensure `/dashboard/*` routes require authentication
- Test auth flow

### 15. Add Custom Styles
- Update `src/app/globals.css`
- Add blur effect utilities for signup overlay
- Add animation classes for fade-in effects
- Add any custom landing page styles

### 16. Implement Search Bar Interaction
- In `AISearchBar.tsx`, add onClick handler to send button
- Trigger callback to parent (landing page)
- Parent shows BlurredSignupOverlay
- Apply blur to background content

### 17. Test User Journey
- Test landing page loads without authentication
- Test clicking search bar opens signup overlay
- Test suggestion chips populate search bar
- Test signup overlay shows blurred background
- Test closing overlay returns to landing page
- Test completing signup redirects to dashboard
- Test accessing canvas from dashboard

### 18. Responsive Design Testing
- Test landing page on mobile (320px - 480px)
- Test on tablet (768px - 1024px)
- Test on desktop (1280px+)
- Ensure search bar scales properly
- Ensure navigation collapses on mobile
- Ensure suggestion chips wrap correctly

### 19. Accessibility Improvements
- Add aria-labels to interactive elements
- Ensure keyboard navigation works
- Test with screen reader
- Add focus indicators
- Ensure color contrast meets WCAG standards

### 20. Performance Optimization
- Lazy load BlurredSignupOverlay component
- Optimize images if any are added
- Ensure fast initial page load
- Test Lighthouse score

## Testing Strategy

### Unit Tests
- Test copywriting configuration exports correct strings
- Test suggestions configuration exports valid array
- Test LandingNav renders logo and signup button
- Test HeroSection renders headline and subheadline
- Test SuggestionChips renders all suggestions
- Test AISearchBar handles click events
- Test BlurredSignupOverlay shows/hides correctly

### Integration Tests
- Test complete user flow: landing → click search → see signup overlay
- Test suggestion chip click populates search bar
- Test signup overlay blur effect applies correctly
- Test closing overlay restores original view
- Test navigation between landing and dashboard

### Edge Cases
- Test with JavaScript disabled (graceful degradation)
- Test with slow network (loading states)
- Test with very long suggestion text (truncation)
- Test with multiple rapid clicks on search bar
- Test browser back button behavior from signup overlay
- Test direct navigation to `/dashboard/canvas` without auth (should redirect)

## Acceptance Criteria

- [ ] Landing page is publicly accessible at `/` without authentication
- [ ] Hero section displays "spy on any competitor's ads" headline
- [ ] AI search bar is prominently displayed using Ruixen Moon Chat component
- [ ] 4-6 suggestion chips are displayed below the search bar
- [ ] Navigation header includes centered menu and right-aligned signup button
- [ ] Clicking search bar or send button shows signup overlay
- [ ] Background is blurred when signup overlay is active
- [ ] Signup overlay can be closed to return to landing page
- [ ] Original canvas is accessible at `/dashboard/canvas` for authenticated users
- [ ] Landing page is fully responsive on mobile, tablet, and desktop
- [ ] All components use shadcn/ui design system
- [ ] Page loads in under 2 seconds on 3G connection
- [ ] All interactive elements are keyboard accessible
- [ ] Color contrast meets WCAG AA standards

## Validation Commands

Execute these commands to validate the feature is complete:

```bash
# Verify the component installation
ls src/components/ui/ | grep -i "moon-chat"

# Check that landing components exist
ls src/components/landing/

# Verify new canvas route exists
test -f src/app/dashboard/canvas/page.tsx && echo "Canvas route created" || echo "Canvas route missing"

# Run TypeScript type checking
pnpm tsc --noEmit

# Run linting
pnpm lint

# Build the application to ensure no build errors
pnpm build

# Start dev server and manually test
pnpm dev
# Visit http://localhost:3000 and verify landing page loads
# Visit http://localhost:3000/dashboard/canvas and verify redirect or canvas loads (if authenticated)
```

## Notes

### Design Considerations
- The landing page should feel modern and AI-native, similar to Perplexity or ChatGPT
- Use subtle animations for the search bar (hover, focus states)
- Consider adding a gradient background or subtle patterns
- Keep the design minimal and focused on the search bar as the primary CTA

### Technical Considerations
- The Ruixen Moon Chat component may require additional configuration
- If the component doesn't exist or has issues, create a custom search bar using shadcn Input and Button
- Consider using `next/dynamic` to lazy load the signup overlay for better performance
- Use `framer-motion` (already in project via motion/react) for smooth animations
- Ensure the blur effect uses `backdrop-filter: blur()` for best visual quality

### Future Enhancements
- Add social proof (testimonials, user count, etc.)
- Add demo video or animated preview
- Add pricing section
- Add footer with links
- Add analytics tracking for search bar interactions
- A/B test different headlines and suggestions
- Add email capture before showing full signup
- Add "Continue as Guest" option to try limited features

### Dependencies
- No new dependencies required (using existing shadcn, framer-motion, Next.js)
- Ruixen Moon Chat component will be added via shadcn CLI

### SEO Considerations
- Add proper meta tags for the landing page
- Update `metadata` in `src/app/page.tsx` with compelling description
- Ensure proper heading hierarchy (h1, h2, etc.)
- Add schema.org markup for SaaS product
- Ensure fast page load for better search rankings

### Alternative Approach
If the Ruixen Moon Chat component is not suitable or has issues:
1. Create a custom search bar using shadcn Input component
2. Style with rounded borders, shadow, and subtle glow effect
3. Add microphone icon using lucide-react icons
4. Add send button with arrow icon
5. Apply similar styling as shown in the reference images
