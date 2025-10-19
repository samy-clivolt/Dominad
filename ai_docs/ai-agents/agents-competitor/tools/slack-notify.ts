import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

const competitorAdSchema = z.object({
  platform: z.enum(['facebook', 'google', 'website']),
  competitorName: z.string(),
  adId: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  ctaText: z.string().optional(),
  ctaUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  isPromo: z.boolean().default(false),
  promoDetails: z.string().optional(),
  firstSeen: z.string(),
});

export const slackNotify = createTool({
  id: 'slack-notify',
  description: 'Sends formatted competitor monitoring alerts to Slack',
  inputSchema: z.object({
    clientName: z.string().describe('Name of the client'),
    webhookUrl: z.string().url().describe('Slack webhook URL'),
    newAds: z.array(competitorAdSchema).describe('Array of new ads detected'),
    summaryStats: z.object({
      totalNewAds: z.number(),
      facebookCount: z.number().optional(),
      googleCount: z.number().optional(),
      websiteCount: z.number().optional(),
      promotionsDetected: z.number(),
    }).optional().describe('Summary statistics for the notification'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string().optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { clientName, webhookUrl, newAds, summaryStats } = context;
    
    if (!webhookUrl) {
      return {
        success: false,
        error: 'Slack webhook URL not provided',
      };
    }

    try {
      // Format the message blocks for Slack
      const blocks: any[] = [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: `🔍 Veille Concurrents - ${clientName}`,
            emoji: true,
          },
        },
        {
          type: 'divider',
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `📅 *${new Date().toLocaleDateString('fr-FR', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}*\n${summaryStats?.totalNewAds || newAds.length} nouvelle(s) publicité(s) détectée(s)`,
          },
        },
      ];

      // Add summary statistics if provided
      if (summaryStats) {
        let statsText = '*📊 Résumé:*\n';
        
        statsText += '\n*Par plateforme:*\n';
        if (summaryStats.facebookCount) {
          statsText += `📘 Facebook: ${summaryStats.facebookCount}\n`;
        }
        if (summaryStats.googleCount) {
          statsText += `🔍 Google: ${summaryStats.googleCount}\n`;
        }
        if (summaryStats.websiteCount) {
          statsText += `🌐 Websites: ${summaryStats.websiteCount}\n`;
        }
        
        if (summaryStats.promotionsDetected && summaryStats.promotionsDetected > 0) {
          statsText += `\n⚠️ *${summaryStats.promotionsDetected} promotion(s) détectée(s)!*`;
        }
        
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: statsText,
          },
        });
      }

      // Group ads by competitor
      const adsByCompetitor = newAds.reduce((acc, ad) => {
        if (!acc[ad.competitorName]) {
          acc[ad.competitorName] = [];
        }
        acc[ad.competitorName].push(ad);
        return acc;
      }, {} as Record<string, typeof newAds>);

      // Add ads grouped by competitor
      for (const [competitor, ads] of Object.entries(adsByCompetitor)) {
        blocks.push({
          type: 'divider',
        });
        
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*🏢 ${competitor}* (${ads.length} nouvelle${ads.length > 1 ? 's' : ''})`,
          },
        });

        for (const ad of ads.slice(0, 3)) { // Limit to 3 ads per competitor to avoid message being too long
          const platformIcon = ad.platform === 'facebook' ? '📘' : 
                              ad.platform === 'google' ? '🔍' : '🌐';
          
          let adText = `${platformIcon} *[${ad.platform}]* `;
          
          if (ad.title) {
            adText += `${ad.title}\n`;
          }
          
          if (ad.description) {
            adText += `_"${ad.description.substring(0, 100)}${ad.description.length > 100 ? '...' : ''}"_\n`;
          }
          
          if (ad.ctaText) {
            adText += `→ CTA: ${ad.ctaText}`;
          }
          
          if (ad.ctaUrl) {
            adText += ` | <${ad.ctaUrl}|Voir>`;
          }
          
          if (ad.isPromo && ad.promoDetails) {
            adText += `\n⚠️ *Promo: ${ad.promoDetails}*`;
          }

          blocks.push({
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: adText,
            },
            ...(ad.imageUrl && {
              accessory: {
                type: 'image',
                image_url: ad.imageUrl,
                alt_text: ad.title || 'Ad image',
              },
            }),
          });
        }
        
        if (ads.length > 3) {
          blocks.push({
            type: 'context',
            elements: [
              {
                type: 'mrkdwn',
                text: `_+ ${ads.length - 3} autre(s) publicité(s)_`,
              },
            ],
          });
        }
      }

      // Add footer
      blocks.push({
        type: 'divider',
      });
      
      blocks.push({
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `🤖 _Généré automatiquement par Coudac Competitor Monitor_`,
          },
        ],
      });

      // Send to Slack
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          blocks,
          text: `Nouvelle veille concurrents pour ${clientName}: ${newAds.length} nouvelle(s) pub(s) détectée(s)`,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Slack API error: ${errorText}`);
      }

      return {
        success: true,
        message: `Successfully sent notification for ${newAds.length} new ads`,
      };
    } catch (error) {
      console.error('Slack notification error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});