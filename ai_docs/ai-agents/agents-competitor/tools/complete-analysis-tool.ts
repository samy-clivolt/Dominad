import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { markdownToNotionBlocks } from '../../lib/notion-formatter';
import { Client } from '@notionhq/client';

const analysisDataSchema = z.object({
  // Identifiers
  analysisPageId: z.string().describe('The Notion page ID of the analysis to update'),
  competitorName: z.string().describe('Name of the competitor'),
  platform: z.enum(['Facebook', 'Google', 'Web']).describe('Platform analyzed'),
  
  // Report section indicator
  report_section: z.enum(['part1', 'part2', 'part3', 'full']).optional().default('full').describe('Which part of the report this is (part1/part2/part3 for incremental updates, full for complete report)'),
  
  // Report content
  report: z.string().describe('The analysis report section in markdown format (can be partial or complete)'),
  
  // Metrics (optional for partial updates)
  adsAnalyzed: z.number().optional().describe('Number of ads analyzed'),
  score: z.number().min(0).max(100).optional().describe('Overall performance score'),
  avgCampaignDuration: z.number().optional().describe('Average campaign duration in days'),
  
  // Key findings (optional for partial updates)
  insights: z.array(z.string()).optional().describe('Key insights from the analysis'),
  recommendations: z.array(z.string()).optional().describe('Actionable recommendations'),
  topPerformingAd: z.object({
    title: z.string(),
    description: z.string(),
    imageUrl: z.string().optional(),
  }).optional().describe('Top performing ad details'),
  
  // Screenshots/Evidence (optional for partial updates)
  screenshots: z.array(z.object({
    url: z.string(),
    caption: z.string(),
  })).optional().describe('Screenshots or visual evidence'),
});

const resultSchema = z.object({
  success: z.boolean(),
  notionPageUpdated: z.boolean(),
  slackNotificationSent: z.boolean(),
  metadata: z.object({
    completedAt: z.string(),
    wordCount: z.number(),
    insightCount: z.number(),
    recommendationCount: z.number(),
    reportSection: z.string(),
  }),
  error: z.string().optional(),
});

export const completeAnalysisTool = createTool({
  id: 'complete-analysis-tool',
  description: 'Updates a Notion analysis page with report content. Supports incremental updates (part1/part2/part3) or full report. For incremental updates, use part1 for sections 1-3, part2 for sections 4-6, part3 for sections 7-10 with final metrics.',
  inputSchema: analysisDataSchema,
  outputSchema: resultSchema,
  execute: async ({ context }) => {
    const {
      analysisPageId,
      competitorName,
      platform,
      report_section = 'full',
      report,
      adsAnalyzed = 0,
      score = 0,
      avgCampaignDuration,
      insights = [],
      recommendations = [],
      topPerformingAd,
      screenshots = [],
    } = context;

    let notionPageUpdated = false;
    let slackNotificationSent = false;
    const wordCount = report.split(/\s+/).length;

    try {
      // Initialize Notion client
      if (!process.env.NOTION_API_KEY) {
        throw new Error('NOTION_API_KEY environment variable is not set');
      }

      const notion = new Client({
        auth: process.env.NOTION_API_KEY,
      });

      console.log(`Processing ${report_section} for analysis ${analysisPageId}`);
      console.log(`Report word count: ${wordCount}`);

      // Clean the report content before processing
      const cleanedReport = report
        .replace(/^[\uFFFD\uFEFF]+/, '') // Remove BOM and replacement characters
        .replace(/[\uFFFD]/g, '') // Remove any replacement characters in the middle
        .trim();

      // Convert markdown report to Notion blocks
      let reportBlocks = markdownToNotionBlocks(cleanedReport);

      // For part3 or full report, add insights, recommendations, and screenshots
      if (report_section === 'part3' || report_section === 'full') {
        // Add insights section if available
        if (insights.length > 0) {
          console.log(`Adding ${insights.length} insights`);
          reportBlocks.push(
            {
              object: "block",
              type: "divider",
              divider: {}
            },
            {
              object: "block",
              type: "heading_2",
              heading_2: {
                rich_text: [{
                  type: "text",
                  text: { content: "💡 Insights Clés" }
                }]
              }
            }
          );
          
          insights.forEach(insight => {
            reportBlocks.push({
              object: "block",
              type: "bulleted_list_item",
              bulleted_list_item: {
                rich_text: [{
                  type: "text",
                  text: { content: insight }
                }]
              }
            });
          });
        }

        // Add recommendations section if available
        if (recommendations.length > 0) {
          console.log(`Adding ${recommendations.length} recommendations`);
          reportBlocks.push(
            {
              object: "block",
              type: "divider",
              divider: {}
            },
            {
              object: "block",
              type: "heading_2",
              heading_2: {
                rich_text: [{
                  type: "text",
                  text: { content: "🎯 Actions Recommandées" }
                }]
              }
            }
          );
          
          recommendations.forEach(recommendation => {
            reportBlocks.push({
              object: "block",
              type: "numbered_list_item",
              numbered_list_item: {
                rich_text: [{
                  type: "text",
                  text: { content: recommendation }
                }]
              }
            });
          });
        }

        // Add screenshots section if available
        if (screenshots.length > 0) {
          console.log(`Adding ${screenshots.length} screenshots`);
          reportBlocks.push(
            {
              object: "block",
              type: "divider",
              divider: {}
            },
            {
              object: "block",
              type: "heading_2",
              heading_2: {
                rich_text: [{
                  type: "text",
                  text: { content: "📸 Screenshots des Publicités" }
                }]
              }
            }
          );
          
          screenshots.forEach((screenshot, index) => {
            // Validate and sanitize image URL
            if (!screenshot.url || !screenshot.url.trim()) {
              console.warn(`Screenshot ${index + 1} has no URL, skipping`);
              return;
            }
            
            let imageUrl = screenshot.url.trim();
            
            // Check if URL is valid
            try {
              const url = new URL(imageUrl);
              // Ensure it's HTTP(S)
              if (!['http:', 'https:'].includes(url.protocol)) {
                console.warn(`Screenshot ${index + 1} has invalid protocol: ${url.protocol}, skipping`);
                return;
              }
            } catch (e) {
              console.warn(`Screenshot ${index + 1} has invalid URL: ${imageUrl}, skipping`);
              return;
            }
            
            console.log(`Adding screenshot ${index + 1}: ${imageUrl.substring(0, 50)}...`);
            
            // Add fallback text if image fails
            reportBlocks.push({
              object: "block",
              type: "paragraph",
              paragraph: {
                rich_text: [{
                  type: "text",
                  text: { content: `📷 ${screenshot.caption || `Image ${index + 1}`}` },
                  annotations: {
                    bold: true
                  }
                }]
              }
            });
            
            // Try to add the image with validation
            try {
              reportBlocks.push({
                object: "block",
                type: "image",
                image: {
                  type: "external",
                  external: {
                    url: imageUrl
                  },
                  caption: screenshot.caption ? [{
                    type: "text",
                    text: { content: screenshot.caption }
                  }] : []
                }
              });
            } catch (imgError) {
              console.error(`Error preparing image block ${index + 1}:`, imgError);
              // Add link instead of image if there's an error
              reportBlocks.push({
                object: "block",
                type: "paragraph",
                paragraph: {
                  rich_text: [{
                    type: "text",
                    text: { 
                      content: `Lien vers l'image: ${imageUrl}`,
                      link: { url: imageUrl }
                    }
                  }]
                }
              });
            }
          });
        }
      }

      // Only clear existing content for part1 or full report
      if (report_section === 'part1' || report_section === 'full') {
        console.log('Clearing existing page content...');
        const existingBlocks = await notion.blocks.children.list({
          block_id: analysisPageId,
        });
        
        if (existingBlocks.results.length > 0) {
          console.log(`Deleting ${existingBlocks.results.length} existing blocks`);
          const deletePromises = existingBlocks.results
            .filter(block => 'id' in block)
            .map(block => notion.blocks.delete({ block_id: block.id }));
          
          // Process deletions in chunks of 10
          for (let i = 0; i < deletePromises.length; i += 10) {
            const chunk = deletePromises.slice(i, i + 10);
            await Promise.all(chunk);
          }
          console.log('Existing blocks deleted');
        }
      }

      // Check total block count and truncate if necessary
      const MAX_TOTAL_BLOCKS = 100;
      if (reportBlocks.length > MAX_TOTAL_BLOCKS) {
        console.warn(`Report has ${reportBlocks.length} blocks, truncating to ${MAX_TOTAL_BLOCKS}`);
        reportBlocks = reportBlocks.slice(0, MAX_TOTAL_BLOCKS - 1);
        reportBlocks.push({
          object: "block",
          type: "paragraph",
          paragraph: {
            rich_text: [{
              type: "text",
              text: { content: "... [Rapport tronqué pour éviter les problèmes de performance]" }
            }]
          }
        });
      }

      // Helper function for retry with exponential backoff
      const retryWithBackoff = async (fn: () => Promise<any>, maxRetries = 3) => {
        let lastError;
        for (let attempt = 0; attempt < maxRetries; attempt++) {
          try {
            return await fn();
          } catch (error: any) {
            lastError = error;
            // Check if it's a conflict error (409) or rate limit
            if (error?.status === 409 || error?.code === 'conflict_error' || error?.status === 429) {
              const delay = Math.min(1000 * Math.pow(2, attempt), 5000); // Exponential backoff up to 5s
              console.log(`Attempt ${attempt + 1} failed with ${error?.status || error?.code}, retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
            } else {
              throw error; // Don't retry for other errors
            }
          }
        }
        throw lastError;
      };

      // Add the new report blocks in batches with timeout
      const batchSize = 10; // Reduced batch size for better success rate
      const BATCH_TIMEOUT = 10000; // 10 second timeout per batch
      console.log(`Adding ${reportBlocks.length} new blocks in batches of ${batchSize}...`);
      
      for (let i = 0; i < reportBlocks.length; i += batchSize) {
        const batch = reportBlocks.slice(i, i + batchSize);
        console.log(`Adding batch ${Math.floor(i / batchSize) + 1}: blocks ${i + 1} to ${Math.min(i + batchSize, reportBlocks.length)}`);
        
        try {
          // Add timeout to prevent hanging with retry logic
          await retryWithBackoff(async () => {
            return await Promise.race([
              notion.blocks.children.append({
                block_id: analysisPageId,
                children: batch as any,
              }),
              new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Batch timeout')), BATCH_TIMEOUT)
              )
            ]);
          });
        } catch (batchError) {
          console.error(`Error adding batch ${Math.floor(i / batchSize) + 1} after retries:`, batchError);
          // Continue with next batch instead of failing completely
          if (batchError instanceof Error && batchError.message === 'Batch timeout') {
            console.log('Batch timed out, continuing with next batch...');
          }
        }
        
        // Small delay between batches to avoid rate limiting
        if (i + batchSize < reportBlocks.length) {
          await new Promise(resolve => setTimeout(resolve, 500)); // Increased delay between batches
        }
      }

      notionPageUpdated = true;
      console.log(`Successfully added content for ${report_section}`);

      // Only update properties and send Slack notification on final part or full report
      if (report_section === 'part3' || report_section === 'full') {
        console.log('Updating page properties...');
        
        const propertiesToUpdate: any = {
          'Statut': {
            select: {
              name: 'Complété'
            }
          }
        };

        // Only add numeric properties if they have values
        if (adsAnalyzed > 0) {
          propertiesToUpdate['Nb ADS Analysées'] = {
            number: adsAnalyzed
          };
        }

        if (score > 0) {
          propertiesToUpdate['Score'] = {
            number: score
          };
        }

        if (avgCampaignDuration !== undefined && avgCampaignDuration > 0) {
          propertiesToUpdate['Durée moyenne campagne'] = {
            number: avgCampaignDuration
          };
        }

        // Add text properties
        if (insights.length > 0) {
          propertiesToUpdate['Insight clés'] = {
            rich_text: [{
              type: "text",
              text: { content: insights.slice(0, 3).join(' • ') }
            }]
          };
        }

        if (recommendations.length > 0) {
          propertiesToUpdate['Actions recommandées'] = {
            rich_text: [{
              type: "text",
              text: { content: recommendations.slice(0, 3).join(' • ') }
            }]
          };
        }

        if (topPerformingAd) {
          propertiesToUpdate['Top performing ad'] = {
            rich_text: [{
              type: "text",
              text: { content: `${topPerformingAd.title}: ${topPerformingAd.description}` }
            }]
          };
        }

        // Update page properties
        console.log('Properties to update:', JSON.stringify(propertiesToUpdate, null, 2));
        await notion.pages.update({
          page_id: analysisPageId,
          properties: propertiesToUpdate
        });
        console.log('Page properties updated successfully');

        // Send Slack notification
        const slackWebhookUrl = process.env[`SLACK_WEBHOOK_${competitorName.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`] 
          || process.env.SLACK_WEBHOOK_DEFAULT;

        if (slackWebhookUrl) {
          try {
            console.log('Sending Slack notification...');
            const slackMessage = {
              text: `🔍 Nouvelle analyse ${platform} disponible`,
              blocks: [
                {
                  type: "header",
                  text: {
                    type: "plain_text",
                    text: `📊 Analyse ${platform} - ${competitorName}`,
                    emoji: true
                  }
                },
                {
                  type: "section",
                  text: {
                    type: "mrkdwn",
                    text: `*Score:* ${score}/100\n*Ads analysées:* ${adsAnalyzed}\n*Platform:* ${platform}`
                  }
                },
                {
                  type: "section",
                  text: {
                    type: "mrkdwn",
                    text: `*Top Insights:*\n${insights.slice(0, 3).map(i => `• ${i}`).join('\n')}`
                  }
                },
                {
                  type: "section",
                  text: {
                    type: "mrkdwn",
                    text: `*Actions Recommandées:*\n${recommendations.slice(0, 3).map(r => `• ${r}`).join('\n')}`
                  }
                },
                {
                  type: "actions",
                  elements: [
                    {
                      type: "button",
                      text: {
                        type: "plain_text",
                        text: "Voir l'analyse complète",
                        emoji: true
                      },
                      url: `https://www.notion.so/${analysisPageId.replace(/-/g, '')}`,
                      style: "primary"
                    }
                  ]
                }
              ]
            };

            const response = await fetch(slackWebhookUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(slackMessage),
            });

            if (response.ok) {
              slackNotificationSent = true;
              console.log('Slack notification sent successfully');
            } else {
              console.error('Failed to send Slack notification:', await response.text());
            }
          } catch (slackError) {
            console.error('Error sending Slack notification:', slackError);
          }
        }
      }

      return {
        success: true,
        notionPageUpdated,
        slackNotificationSent,
        metadata: {
          completedAt: new Date().toISOString(),
          wordCount,
          insightCount: insights.length,
          recommendationCount: recommendations.length,
          reportSection: report_section,
        }
      };
    } catch (error) {
      console.error('Error in complete_analysis_tool:', error);
      return {
        success: false,
        notionPageUpdated,
        slackNotificationSent,
        metadata: {
          completedAt: new Date().toISOString(),
          wordCount,
          insightCount: insights.length,
          recommendationCount: recommendations.length,
          reportSection: report_section,
        },
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});