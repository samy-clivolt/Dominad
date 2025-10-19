'use client';

import { useEffect, useState } from 'react';
import { CompetitorsTable } from '@/components/dashboard/CompetitorsTable';
import { useCompetitors } from '@/hooks/useCompetitors';
import { logger } from '@/lib/logger';
import { CopilotSidebar, CopilotKitCSSProperties } from '@copilotkit/react-ui';
import '@copilotkit/react-ui/styles.css';
import { useCopilotAction, useCopilotAdditionalInstructions } from '@copilotkit/react-core';
import { PopupHeader } from '@/components/canvas/AppChatHeader';
import type { Competitor } from '@/lib/dashboard/types';

// Helper functions for competitor management
const validateGoogleAdvertiserId = (id: string): boolean => {
  // Format: AR + exactly 20 digits (e.g., AR14017378248766259201)
  return /^AR\d{20}$/.test(id);
};

const extractDomainFromUrl = (url: string): string => {
  try {
    const urlObj = new URL(url);
    let domain = urlObj.hostname;
    // Remove www. prefix if present
    if (domain.startsWith("www.")) {
      domain = domain.substring(4);
    }
    return domain;
  } catch {
    // If URL parsing fails, try to extract domain manually
    const cleaned = url.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
    return cleaned;
  }
};

const findCompetitorByName = (name: string, competitors: Competitor[]): Competitor | undefined => {
  const normalized = name.trim().toLowerCase();
  return competitors.find((c) => c.name.trim().toLowerCase() === normalized);
};

export default function CompetitorsPage() {
  const { competitors, loading, createCompetitor, updateCompetitor, deleteCompetitor, getCompetitorById, error, correlationId } = useCompetitors();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    logger.info('Competitors page mounted', {
      correlationId,
      competitorCount: competitors.length,
    });

    return () => {
      logger.debug('Competitors page unmounted', {
        correlationId,
      });
    };
  }, [correlationId, competitors.length]);

  // Copilot Actions for Competitor Management

  useCopilotAction({
    name: "createCompetitor",
    description: "Create a new competitor in the system with name, website, and Google Advertiser ID.",
    available: "remote",
    parameters: [
      { name: "name", type: "string", required: true, description: "Competitor company name" },
      { name: "website", type: "string", required: true, description: "Competitor website URL (full URL with https://)" },
      { name: "googleAdvertiserId", type: "string", required: true, description: "Google Advertiser ID in format AR followed by 20 digits (e.g., AR14017378248766259201)" },
      { name: "domain", type: "string", required: false, description: "Normalized domain without protocol (auto-extracted from website if not provided)" },
      { name: "status", type: "string", required: false, description: "Status: 'Active', 'Inactive', or 'Monitoring' (default: 'Active')" },
      { name: "targetCountries", type: "string[]", required: false, description: "Array of ISO 3166-1 alpha-2 country codes" },
      { name: "targetLanguages", type: "string[]", required: false, description: "Array of ISO 639-1 language codes" },
      { name: "niche", type: "string", required: false, description: "Specific niche or vertical" },
      { name: "industry", type: "string", required: false, description: "Broad industry category" },
      { name: "isMonitoring", type: "boolean", required: false, description: "Enable active monitoring (default: false)" },
    ],
    handler: async ({ name, website, googleAdvertiserId, domain, status, targetCountries, targetLanguages, niche, industry, isMonitoring }) => {
      try {
        // Validate Google Advertiser ID format
        if (!validateGoogleAdvertiserId(googleAdvertiserId)) {
          return `Error: Invalid Google Advertiser ID format. Expected format: AR followed by exactly 20 digits (e.g., AR14017378248766259201). Received: ${googleAdvertiserId}`;
        }

        // Extract domain from website if not provided
        const finalDomain = domain || extractDomainFromUrl(website);

        // Build competitor data object
        const competitorData: Omit<Competitor, "id"> = {
          name,
          website,
          googleAdvertiserId,
          domain: finalDomain,
          status: (status as "Active" | "Inactive" | "Monitoring") || "Active",
          targetCountries: targetCountries || [],
          targetLanguages: targetLanguages || [],
          niche: niche || "",
          industry: industry || "",
          isMonitoring: isMonitoring || false,
        };

        await createCompetitor(competitorData);

        return `Successfully created competitor "${name}". Domain: ${finalDomain}, Google Advertiser ID: ${googleAdvertiserId}`;
      } catch (error) {
        console.error("Error creating competitor:", error);
        return `Error creating competitor: ${error instanceof Error ? error.message : String(error)}`;
      }
    },
  });

  useCopilotAction({
    name: "updateCompetitor",
    description: "Update an existing competitor's information by ID or name. At least one field must be provided to update.",
    available: "remote",
    parameters: [
      { name: "competitorId", type: "string", required: false, description: "Competitor ID to update (provide either competitorId or competitorName)" },
      { name: "competitorName", type: "string", required: false, description: "Competitor name to search and update (provide either competitorId or competitorName)" },
      { name: "name", type: "string", required: false, description: "New competitor company name" },
      { name: "website", type: "string", required: false, description: "New competitor website URL" },
      { name: "googleAdvertiserId", type: "string", required: false, description: "New Google Advertiser ID" },
      { name: "domain", type: "string", required: false, description: "New normalized domain" },
      { name: "status", type: "string", required: false, description: "New status: 'Active', 'Inactive', or 'Monitoring'" },
      { name: "targetCountries", type: "string[]", required: false, description: "New array of target country codes" },
      { name: "targetLanguages", type: "string[]", required: false, description: "New array of target language codes" },
      { name: "niche", type: "string", required: false, description: "New niche or vertical" },
      { name: "industry", type: "string", required: false, description: "New industry category" },
      { name: "lastAnalysisDate", type: "string", required: false, description: "New last analysis date (ISO format)" },
      { name: "isMonitoring", type: "boolean", required: false, description: "New monitoring status" },
    ],
    handler: async (args) => {
      try {
        const { competitorId, competitorName, ...updates } = args;

        // Validate that either competitorId or competitorName is provided
        if (!competitorId && !competitorName) {
          return "Error: Either competitorId or competitorName must be provided to identify the competitor to update.";
        }

        // Find competitor ID if name was provided
        let finalCompetitorId = competitorId;
        if (competitorName && !competitorId) {
          const competitor = findCompetitorByName(competitorName, competitors);
          if (!competitor) {
            return `Error: Competitor with name "${competitorName}" not found.`;
          }
          finalCompetitorId = competitor.id;
        }

        // Validate Google Advertiser ID if provided
        if (updates.googleAdvertiserId && !validateGoogleAdvertiserId(updates.googleAdvertiserId)) {
          return `Error: Invalid Google Advertiser ID format. Expected format: AR followed by exactly 20 digits (e.g., AR14017378248766259201). Received: ${updates.googleAdvertiserId}`;
        }

        // Filter out undefined/null values
        const filteredUpdates: Partial<Competitor> = {};
        Object.entries(updates).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            filteredUpdates[key as keyof Competitor] = value as never;
          }
        });

        if (Object.keys(filteredUpdates).length === 0) {
          return "Error: No fields provided to update. At least one field must be specified.";
        }

        await updateCompetitor(finalCompetitorId!, filteredUpdates);

        // Get the updated competitor name for the success message
        const updatedCompetitor = competitors.find((c) => c.id === finalCompetitorId);
        const competitorNameForMessage = updatedCompetitor?.name || competitorName || finalCompetitorId;

        return `Successfully updated competitor "${competitorNameForMessage}". Updated fields: ${Object.keys(filteredUpdates).join(", ")}`;
      } catch (error) {
        console.error("Error updating competitor:", error);
        return `Error updating competitor: ${error instanceof Error ? error.message : String(error)}`;
      }
    },
  });

  useCopilotAction({
    name: "deleteCompetitor",
    description: "Delete a competitor from the system by ID or name. This action is irreversible.",
    available: "remote",
    parameters: [
      { name: "competitorId", type: "string", required: false, description: "Competitor ID to delete (provide either competitorId or competitorName)" },
      { name: "competitorName", type: "string", required: false, description: "Competitor name to search and delete (provide either competitorId or competitorName)" },
    ],
    handler: async ({ competitorId, competitorName }) => {
      try {
        // Validate that either competitorId or competitorName is provided
        if (!competitorId && !competitorName) {
          return "Error: Either competitorId or competitorName must be provided to identify the competitor to delete.";
        }

        // Find competitor ID if name was provided
        let finalCompetitorId = competitorId;
        let competitorToDelete;
        if (competitorName && !competitorId) {
          competitorToDelete = findCompetitorByName(competitorName, competitors);
          if (!competitorToDelete) {
            return `Error: Competitor with name "${competitorName}" not found.`;
          }
          finalCompetitorId = competitorToDelete.id;
        } else if (competitorId) {
          competitorToDelete = competitors.find((c) => c.id === competitorId);
        }

        const competitorNameToShow = competitorToDelete?.name || competitorName || finalCompetitorId;

        await deleteCompetitor(finalCompetitorId!);

        return `Successfully deleted competitor "${competitorNameToShow}". This action is irreversible.`;
      } catch (error) {
        console.error("Error deleting competitor:", error);
        return `Error deleting competitor: ${error instanceof Error ? error.message : String(error)}`;
      }
    },
  });

  useCopilotAction({
    name: "listCompetitors",
    description: "Get a list of all competitors in the system with their details.",
    available: "remote",
    parameters: [],
    handler: async () => {
      try {
        if (loading) {
          return "Loading competitors data...";
        }

        if (competitors.length === 0) {
          return "No competitors found in the system.";
        }

        const competitorList = competitors.map((c) => ({
          id: c.id,
          name: c.name,
          website: c.website,
          googleAdvertiserId: c.googleAdvertiserId,
          status: c.status,
          isMonitoring: c.isMonitoring,
          domain: c.domain,
        }));

        return `Found ${competitors.length} competitor${competitors.length === 1 ? "" : "s"}:\n\n${JSON.stringify(competitorList, null, 2)}`;
      } catch (error) {
        console.error("Error listing competitors:", error);
        return `Error listing competitors: ${error instanceof Error ? error.message : String(error)}`;
      }
    },
  });

  useCopilotAction({
    name: "getCompetitorDetails",
    description: "Get detailed information about a specific competitor by ID or name.",
    available: "remote",
    parameters: [
      { name: "competitorId", type: "string", required: false, description: "Competitor ID (provide either competitorId or competitorName)" },
      { name: "competitorName", type: "string", required: false, description: "Competitor name (provide either competitorId or competitorName)" },
    ],
    handler: ({ competitorId, competitorName }) => {
      try {
        if (!competitorId && !competitorName) {
          return "Error: Either competitorId or competitorName must be provided.";
        }

        let competitor: Competitor | undefined;

        if (competitorName) {
          competitor = findCompetitorByName(competitorName, competitors);
        } else if (competitorId) {
          competitor = getCompetitorById(competitorId);
        }

        if (!competitor) {
          return `Competitor ${competitorName ? `"${competitorName}"` : `with ID "${competitorId}"`} not found.`;
        }

        return `Competitor Details:\n\n${JSON.stringify(competitor, null, 2)}`;
      } catch (error) {
        console.error("Error getting competitor details:", error);
        return `Error getting competitor details: ${error instanceof Error ? error.message : String(error)}`;
      }
    },
  });

  useCopilotAdditionalInstructions({
    instructions: (() => {
      return [
        "COMPETITOR MANAGEMENT:",
        "You are helping the user manage competitors on the Competitors page.",
        "You can create, update, delete, list, and get details about competitors.",
        "Required fields for creation: name, website, googleAdvertiserId",
        "Google Advertiser ID format: AR followed by exactly 20 digits (e.g., AR14017378248766259201)",
        "When updating or deleting, you can reference by either ID or name.",
        "Always confirm before deleting a competitor.",
        `Competitors in system: ${competitors.length}`,
        error ? `Current error: ${error}` : "",
      ].filter(Boolean).join("\n");
    })(),
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Competitors</h2>
          <p className="text-muted-foreground mt-2">
            Monitor and analyze your competitive landscape
          </p>
        </div>
        <div className="flex items-center justify-center p-8">
          <p className="text-muted-foreground">Loading competitors...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ "--copilot-kit-primary-color": "#2563eb" } as CopilotKitCSSProperties} className="flex h-screen overflow-hidden">
      <div className="flex-1 overflow-auto space-y-6 p-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Competitors</h2>
          <p className="text-muted-foreground mt-2">
            Monitor and analyze your competitive landscape
          </p>
        </div>

        <CompetitorsTable />
      </div>

      {isMounted && (
        <CopilotSidebar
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
    </div>
  );
}
