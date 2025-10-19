#!/bin/bash

# Stop all Next.js development servers running from this repository

REPO_DIR="/Users/samy/Documents/GitHub/dominad"
PORTS="3000 3001 3002 3003"

echo "🔍 Searching for Next.js processes in ${REPO_DIR}..."

# Find all node processes and filter for next-server processes in this repo
PIDS=$(ps aux | grep -E "next-server|next dev" | grep -v grep | grep "$REPO_DIR" | awk '{print $2}')

if [ -z "$PIDS" ]; then
    echo "✅ No Next.js servers are currently running from this repository."

    # Check if any process is listening on the common ports
    for PORT in $PORTS; do
        if lsof -nP -i4TCP:$PORT -sTCP:LISTEN > /dev/null 2>&1; then
            echo "⚠️  Warning: Port $PORT is in use by a different process."
        fi
    done

    exit 0
fi

# Kill the processes
echo "🛑 Stopping Next.js servers..."
for PID in $PIDS; do
    if ps -p $PID > /dev/null 2>&1; then
        echo "  Killing process $PID"
        kill $PID 2>/dev/null

        # Wait a moment and force kill if still running
        sleep 1
        if ps -p $PID > /dev/null 2>&1; then
            echo "  Force killing process $PID"
            kill -9 $PID 2>/dev/null
        fi
    fi
done

echo "✅ All Next.js servers have been stopped."

# Verify ports are free
sleep 1
LISTENING=false
for PORT in $PORTS; do
    if lsof -nP -i4TCP:$PORT -sTCP:LISTEN > /dev/null 2>&1; then
        echo "⚠️  Warning: Port $PORT is still in use."
        LISTENING=true
    fi
done

if [ "$LISTENING" = false ]; then
    echo "✅ All common development ports (3000-3003) are now free."
fi
