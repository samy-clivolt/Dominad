import { Mastra } from "@mastra/core/mastra";
import { canvasAgent, analysisAgent, imageTextReportAgent } from "./agents";
import { ConsoleLogger, LogLevel } from "@mastra/core/logger";
import { PostgresStore } from "@mastra/pg"

const storage = new PostgresStore ({connectionString: process.env.DATABASE_URL!});

const LOG_LEVEL = process.env.LOG_LEVEL as LogLevel || "info";

export const mastra = new Mastra({
  agents: {
    "sample_agent": canvasAgent,
    "analysis_agent": analysisAgent,
    "image_text_report_agent": imageTextReportAgent,
  },
  storage: storage,
  // Note: Storage removed temporarily during LibSQL to Supabase migration
  // To be replaced with PostgreSQL-compatible storage solution if needed
  logger: new ConsoleLogger({
    level: LOG_LEVEL,
  }),
});