# Chore: Landing Page Authentication Improvements

## Chore Description
Update the landing page to add authentication-aware features:
1. Add a "Sign In" button for users who already have accounts
2. Add a "Dashboard" button that recognizes authenticated users based on cookies/session
3. Add a dialog similar to the "Spy" button dialog from the competitor page that appears before showing the signup form
4. Improve the authentication flow for better user experience

## Relevant Files
Use these files to resolve the chore:

- `src/app/page.tsx` - Main landing page component that needs authentication awareness
- `src/components/landing/LandingNav.tsx` - Navigation bar that needs Sign In and Dashboard buttons
- `src/lib/auth/session.ts` - Authentication session utilities (getSession, requireAuth)
- `src/components/landing/BlurredSignupOverlay.tsx` - Current signup overlay that needs pre-dialog
- `src/components/dashboard/competitor-detail/GoogleAdsScrapeDialog.tsx` - Reference dialog pattern for the pre-signup dialog
- `src/app/(auth)/login/page.tsx` - Existing login page for Sign In button link
- `src/components/auth/LoginForm.tsx` - Login form component
- `src/components/auth/SignupForm.tsx` - Signup form component
- `src/lib/supabase/server.ts` - Supabase client for authentication checks

### New Files
- `src/components/landing/PreSignupDialog.tsx` - New dialog component that appears before signup form
- `src/hooks/useAuth.ts` - New hook for client-side authentication state

## Step by Step Tasks

### Create authentication hook for client components
- Create `src/hooks/useAuth.ts` with client-side authentication state management
- Implement hooks to check user session using Supabase client
- Add methods for getting current user and authentication status
- Include proper error handling and loading states

### Update LandingNav component with authentication awareness
- Import the new useAuth hook in `src/components/landing/LandingNav.tsx`
- Add state to track user authentication status
- Add conditional rendering for Sign In button (shows when not authenticated)
- Add conditional rendering for Dashboard button (shows when authenticated)
- Keep existing Sign Up button for non-authenticated users
- Ensure proper button styling and layout in the navigation

### Create Pre-Signup Dialog component
- Create `src/components/landing/PreSignupDialog.tsx` based on GoogleAdsScrapeDialog pattern
- Add dialog with informative content about the platform benefits
- Include fields for initial interest capture (name, company, use case)
- Add clear CTA buttons: "Get Started" and "Sign In Instead"
- Implement proper dialog open/close state management
- Add smooth transition animations similar to existing dialogs

### Update landing page to integrate pre-signup dialog
- Modify `src/app/page.tsx` to add pre-signup dialog state
- Update handleSend function to show pre-signup dialog first
- Add state management for dialog flow (pre-signup → signup)
- Ensure proper overlay and blur effects during dialog display
- Connect pre-signup dialog "Get Started" to show signup overlay

### Enhance BlurredSignupOverlay with authentication check
- Add authentication check in `src/components/landing/BlurredSignupOverlay.tsx`
- If user is already authenticated, show message and redirect to dashboard
- Add "Already have an account?" link that switches to login dialog
- Improve transition animations between dialogs

### Add client-side dashboard redirect for authenticated users
- Update landing page to check authentication on mount
- Add automatic redirect to `/dashboard` for authenticated users (optional)
- Show personalized welcome message for authenticated users
- Ensure smooth loading states during authentication checks

### Test authentication flows thoroughly
- Run `pnpm dev` to start development server
- Test unauthenticated user flow: Landing → Pre-signup Dialog → Signup
- Test Sign In button navigation to login page
- Test authenticated user sees Dashboard button
- Test dialog transitions and animations
- Test responsive design on mobile and desktop

### Run validation commands
- Execute all validation commands to ensure no regressions

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start development server and manually test all authentication flows
- `pnpm build` - Build the application to ensure no TypeScript errors
- `pnpm lint` - Run linting to ensure code quality standards

## Notes
- The authentication system uses Supabase with cookie-based sessions
- The dashboard requires authentication (uses requireAuth in layout)
- Existing authentication flow includes email confirmation for signup
- The "Spy" button dialog pattern from competitor page provides good UX reference
- Ensure all new components follow the existing shadcn/ui design system
- Maintain consistent error handling and loading states across components
- Consider adding telemetry/logging for authentication events