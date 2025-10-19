# Chore: Create Slash Command to Stop All Next.js Servers

## Chore Description
Create a new slash command `.claude/commands/stop.md` that will stop all running Next.js development servers for this repository. This command should identify and kill any `next dev` processes running on common development ports (3000-3003) that belong to this project.

## Relevant Files
Use these files to resolve the chore:

- `.claude/commands/start.md` - Reference for existing slash command structure and format
- `scripts/sh/start.sh` - Reference for how the start script is implemented
- `package.json` - Contains the `dev` script that runs `next dev --turbopack`

### New Files
- `.claude/commands/stop.md` - New slash command to stop all Next.js servers
- `scripts/sh/stop.sh` - Shell script to identify and kill Next.js processes for this repo

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create the stop shell script
- Create `scripts/sh/stop.sh` that will:
  - Find all `next-server` processes running
  - Filter for processes running from this repository's directory (`/Users/samy/Documents/GitHub/dominad`)
  - Kill the identified processes using their PIDs
  - Provide feedback on which processes were killed
  - Handle the case where no processes are running

### Step 2: Make the shell script executable
- Run `chmod +x scripts/sh/stop.sh` to make the script executable

### Step 3: Create the stop slash command
- Create `.claude/commands/stop.md` following the same structure as `start.md`
- Include clear instructions on what the command does
- Reference the `scripts/sh/stop.sh` script in the run section
- Add helpful notes about what processes will be stopped

### Step 4: Test the slash command
- Verify the shell script works correctly by:
  - Running it when Next.js servers are running
  - Confirming processes are killed
  - Running it when no servers are running (should handle gracefully)

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `bash scripts/sh/stop.sh` - Execute the stop script directly to verify it works
- `pnpm dev` - Start a dev server to test against
- `bash scripts/sh/stop.sh` - Run stop script again to verify it kills the server
- `lsof -nP -i4TCP:3000-3003 -sTCP:LISTEN` - Verify no Next.js servers are listening on common ports

## Notes
- The script should be safe to run multiple times (idempotent)
- It should only kill Next.js processes from this specific repository to avoid affecting other projects
- The script should provide clear feedback about what it's doing
- Consider checking ports 3000-3003 as these are common Next.js dev ports
- The slash command follows the same pattern as existing commands in `.claude/commands/`
