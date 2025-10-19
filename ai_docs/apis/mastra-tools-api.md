# Execute a mastra Tool with the Tools API client SDK

## Execute a tool with specific arguments:

### Example 

```typescript
const result = await tool.execute({
  args: {
    param1: "value1",
    param2: "value2",
  },
  threadId: "thread-1", // Optional: Thread context
  resourceId: "resource-1", // Optional: Resource identifier
});
```

### Example with `video-analysis-advanced` tool

```typescript
const result = await tool.execute({
  args: {
    videoSource: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    analysisPrompt: "Analyze the video and provide a detailed analysis",
  },
});
```

### Example of output 

```json
{
  "success": true,
  "analysis": {
    "summary": "This advertisement employs a dramatic bait-and-switch narrative. It opens with epic, cinematic visuals of a rocket launch, complete with a mission control room, astronauts, and the powerful ignition of engines. A deep, dramatic voice-over builds suspense, describing this event as 'probably the greatest innovation.' The tension builds to a climax as the rocket soars. Abruptly, the scene cuts to a man in a modern office, looking at his phone with a deadpan expression, who completes the sentence with '...in professional finance.' This comedic anti-climax juxtaposes the grandeur of space exploration with the everyday, practical innovation of Qonto. The ad then shows the simplicity of using the Qonto app for a bank transfer and an overview of a financial dashboard, concluding with a calm female voice-over explaining how Qonto simplifies business finances.",
    "key_messages": [
      "Qonto represents a major, groundbreaking innovation in the field of professional finance.",
      "The service simplifies all aspects of professional finances.",
      "Qonto offers a comprehensive suite of tools for businesses.",
      "Key services include company creation, professional accounts, invoicing, and team expense management.",
      "Managing finances with Qonto is quick, easy, and can be done from a smartphone or computer."
    ],
    "visual_elements": [
      "A rocket on a launchpad at dawn or dusk, with dramatic clouds and lighting.",
      "A large, high-tech mission control room filled with technicians at their computer stations.",
      "A close-up of a concerned-looking mission control operator wearing a headset.",
      "Close-up shots of massive rocket engines igniting with fire and smoke.",
      "Astronauts inside a capsule, wearing helmets and looking upwards.",
      "The rocket successfully launching and ascending through the clouds.",
      "A man in his late 30s or early 40s, with glasses and office attire (sweater over a collared shirt), sitting at his desk in an open-plan office.",
      "A close-up of a smartphone screen displaying the Qonto app interface, showing a confirmation message 'Virement effectué' (Transfer completed) with a green animated icon.",
      "The man interacting with his desktop computer, which displays a Qonto financial dashboard with graphs and data.",
      "The man leaning back in his chair with a look of satisfaction and ease.",
      "The final shot is of the man in his office environment with the Qonto logo and list of services overlaid."
    ],
    "text_on_screen": [
      "VOICI",
      "PROBABLEMENT",
      "LA PLUS GRANDE",
      "INNOVATION",
      "des finances pro.",
      "Virement effectué",
      "Faire un autre virement",
      "Fermer",
      "Qonto",
      "Création d’entreprise | Compte pro | Facturation | Dépenses d’équipe",
      "Qonto (Olinda SAS) - siège social : 18 rue de Navarin, 75009 Paris - établissement de paiement supervisé par l'Autorité de Contrôle Prudentiel et de Résolution (ACPR) (CIB 16958). Enregistrée à l'ORIAS (18004091) en qualité d'IOBSP."
    ],
    "call_to_action": "The call to action is implicit. By showcasing the brand name and its key services (company creation, pro account, invoicing, team expenses), the ad encourages viewers who identify with the need for simplified business finances to search for and learn more about Qonto.",
    "target_audience": "The target audience consists of entrepreneurs, freelancers, and managers of small to medium-sized enterprises (SMEs) in the French-speaking market. They are likely tech-savvy professionals, aged between 25 and 55, who are responsible for managing business finances and are looking for modern, efficient, all-in-one digital solutions to replace complex traditional banking.",
    "emotional_tone": "The ad features a sharp tonal shift. It begins with an epic, awe-inspiring, and suspenseful tone, characteristic of a blockbuster movie trailer. This dramatically transitions to a humorous and relatable tone with the anti-climactic punchline. The final part of the ad adopts a calm, reassuring, and professional tone, emphasizing the simplicity and efficiency of the service.",
    "marketing_insights": "The core marketing technique is the use of juxtaposition and anti-climax for comedic effect, which makes the ad highly memorable. It employs a storytelling approach by building a grand narrative that is humorously subverted. The 'problem-solution' framework is subtly used: the implied problem is the complexity of business finances, and Qonto is presented as the simple solution. The ad also features a brief product demonstration, showing the user-friendly interface for a transfer and the dashboard. The high production value of the intro creates a 'halo effect,' associating the brand with quality and significance.",
    "competitive_advantages": "The ad's primary competitive advantage is its highly creative and original concept. It breaks away from typical fintech advertising by using a cinematic, high-budget metaphor that grabs the viewer's attention immediately. The humor derived from the juxtaposition of space exploration and finance makes the brand and its message stand out in a crowded market. The exceptional production quality elevates the brand's perception, positioning it as a major and innovative player.",
    "duration": "15",
    "brand_elements": [
      "Logo: The 'Qonto' wordmark appears in a clean, white, sans-serif font at the end of the ad.",
      "Voice-over: Use of two distinct voices – a deep, dramatic male voice for the epic introduction and a clear, professional female voice for the product explanation.",
      "Tagline: 'Simplifiez toutes vos finances pro' is used as the concluding message.",
      "App Interface: The visual of the app with its clean design and green confirmation icon serves as a brand element.",
      "Font: A consistent, modern sans-serif font is used for all on-screen text."
    ]
  }
}
```