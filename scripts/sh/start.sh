#!/bin/bash

# Start the development server with formatted logs by default
# Set USE_RAW_LOGS=1 to disable formatted log output
if [ "$USE_RAW_LOGS" = "1" ]; then
  pnpm dev
else
  pnpm dev:formatted
fi
