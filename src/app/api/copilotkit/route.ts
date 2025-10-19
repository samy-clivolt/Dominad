import {
  CopilotRuntime,
  ExperimentalEmptyAdapter,
  copilotRuntimeNextJSAppRouterEndpoint,
} from "@copilotkit/runtime";
import { MastraAgent } from "@ag-ui/mastra"
import { NextRequest } from "next/server";
import { mastra } from "@/mastra";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

// 1. You can use any service adapter here for multi-agent support.
const serviceAdapter = new ExperimentalEmptyAdapter();

// 2. Build a Next.js API route that handles the CopilotKit runtime requests.
export const POST = async (req: NextRequest) => {
  try {
    // 3. Create the CopilotRuntime instance and utilize the Mastra AG-UI
    //    integration to get the remote agents. Cache this for performance.
    const agents = MastraAgent.getLocalAgents({ mastra });

    // Debug logging: list available agents at runtime startup
    // This helps diagnose "agent not found" issues due to stale server or import failures
    // Only appears when LOG_LEVEL=debug is explicitly set
    logger.debug('CopilotKit agents loaded', {
      availableAgents: Object.keys(agents || {}),
      agentCount: Object.keys(agents || {}).length,
    });

    const runtime = new CopilotRuntime({ agents });

    const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
      runtime,
      serviceAdapter,
      endpoint: "/api/copilotkit",
    });

    return handleRequest(req);
  } catch (error) {
    return handleApiError(error, req);
  }
};