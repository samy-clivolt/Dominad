#!/bin/bash

# Start the development server with formatted log output
# This script pipes the output of next dev through the log formatter
# to provide cleaner, more readable logs during development

pnpm dev | tsx scripts/format-logs.ts "$@"
