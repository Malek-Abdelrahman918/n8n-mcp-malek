import {
  workflow,
  node,
  trigger,
  sticky,
  newCredential,
  switchCase,
  languageModel,
  memory,
  tool,
} from '@n8n/workflow-sdk';
import { expr } from '@n8n/workflow-sdk';

// === TRIGGERS ===
const whatsappTrigger = trigger({
  type: 'n8n-nodes-base.whatsAppTrigger',
  version: 1,
  config: {
    name: 'WhatsApp Trigger',
    parameters: { updates: ['messages'], options: {} },
    credentials: { whatsAppTriggerApi: newCredential('WhatsApp Trigger') },
    position: [-2000, 0],
  },
  output: [
    {
      contacts: [{ profile: { name: 'Sample User' }, wa_id: '15551234567' }],
      messages: [
        {
          from: '15551234567',
          id: 'wamid.x',
          timestamp: '1700000000',
          type: 'text',
          text: { body: 'Hi, I want a 2BR in Marina under 2M AED' },
        },
      ],
    },
  ],
});

// === SET CONFIG ===
const setConfig = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Set Config',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          { id: 'a1', name: 'AGENT_PHONE', value: '+201142339381', type: 'string' },
          { id: 'a2', name: 'WHATSAPP_PHONE_ID', value: '1042618395611960', type: 'string' },
          { id: 'a3', name: 'HOT_LEADS_SHEET_ID', value: '1-lxFSumcvob8fp6miPPU34hicflLiFh01WO_RfMkk0Y', type: 'string' },
          { id: 'a4', name: 'COLD_LEADS_SHEET_ID', value: '1-lxFSumcvob8fp6miPPU34hicflLiFh01WO_RfMkk0Y', type: 'string' },
          { id: 'a5', name: 'PROPERTIES_SHEET_ID', value: '1ocX1sY49SHRbUNyq8TwERpNtpzE8-NNOhu_Ra53jPEY', type: 'string' },
          { id: 'a6', name: 'MESSAGE_TYPE', value: expr("={{ $json.messages[0].type }}"), type: 'string' },
        ],
      },
      options: {},
    },
    position: [-1760, 0],
  },
  output: [
    {
      AGENT_PHONE: '+201142339381',
      WHATSAPP_PHONE_ID: '1042618395611960',
      HOT_LEADS_SHEET_ID: '1-lxFSumcvob8fp6miPPU34hicflLiFh01WO_RfMkk0Y',
      COLD_LEADS_SHEET_ID: '1-lxFSumcvob8fp6miPPU34hicflLiFh01WO_RfMkk0Y',
      PROPERTIES_SHEET_ID: '1ocX1sY49SHRbUNyq8TwERpNtpzE8-NNOhu_Ra53jPEY',
      MESSAGE_TYPE: 'text',
      contacts: [{ profile: { name: 'Sample User' }, wa_id: '15551234567' }],
      messages: [
        { from: '15551234567', type: 'text', text: { body: 'Hi, I want a 2BR in Marina under 2M AED' } },
      ],
    },
  ],
});

// === MESSAGE TYPE SWITCH (4 outputs: 0=text, 1=image, 2=audio, 3=location) ===
const messageTypeSwitch = node({
  type: 'n8n-nodes-base.switch',
  version: 3.4,
  config: {
    name: 'Route by Message Type',
    parameters: {
      mode: 'rules',
      rules: {
        values: [
          {
            renameOutput: true,
            outputKey: 'text',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'rt-text',
                  leftValue: expr("={{ $json.MESSAGE_TYPE }}"),
                  rightValue: 'text',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
          {
            renameOutput: true,
            outputKey: 'image',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'rt-image',
                  leftValue: expr("={{ $json.MESSAGE_TYPE }}"),
                  rightValue: 'image',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
          {
            renameOutput: true,
            outputKey: 'audio',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'rt-audio',
                  leftValue: expr("={{ $json.MESSAGE_TYPE }}"),
                  rightValue: 'audio',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
          {
            renameOutput: true,
            outputKey: 'location',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'rt-loc',
                  leftValue: expr("={{ $json.MESSAGE_TYPE }}"),
                  rightValue: 'location',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
        ],
      },
      options: {},
    },
    position: [-1520, 0],
  },
  output: [{ MESSAGE_TYPE: 'text' }],
});

// === TEXT BRANCH ===
const normalizeText = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Normalize Text Input',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          {
            id: 'nt1',
            name: 'userText',
            value: expr("={{ $('WhatsApp Trigger').item.json.messages[0].text.body }}"),
            type: 'string',
          },
        ],
      },
      options: {},
    },
    position: [-1280, -320],
  },
  output: [{ userText: 'Hi, I want a 2BR in Marina under 2M AED' }],
});

// === IMAGE BRANCH ===
const fetchImageMediaUrl = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.4,
  config: {
    name: 'Get Image Media URL',
    parameters: {
      method: 'GET',
      url: expr("=https://graph.facebook.com/v22.0/{{ $('WhatsApp Trigger').item.json.messages[0].image.id }}"),
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'whatsAppApi',
      options: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [-1280, -160],
  },
  output: [{ url: 'https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=...', mime_type: 'image/jpeg', sha256: 'x', file_size: 12345, id: 'image-id', messaging_product: 'whatsapp' }],
});

const downloadImage = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.4,
  config: {
    name: 'Download Image',
    parameters: {
      method: 'GET',
      url: expr("={{ $json.url }}"),
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'whatsAppApi',
      options: {
        response: { response: { responseFormat: 'file', outputPropertyName: 'data' } },
      },
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [-1080, -160],
  },
  output: [{}],
});

const visionAnalyze = node({
  type: '@n8n/n8n-nodes-langchain.openAi',
  version: 2.3,
  config: {
    name: 'Vision Analyze Image',
    parameters: {
      resource: 'image',
      operation: 'analyze',
      modelId: { __rl: true, mode: 'list', value: 'gpt-4o', cachedResultName: 'gpt-4o' },
      text: 'Describe what property feature the user is asking about.',
      inputType: 'base64',
      binaryPropertyName: 'data',
      simplify: true,
      options: { detail: 'auto', maxTokens: 400 },
    },
    credentials: { openAiApi: newCredential('OpenAI') },
    position: [-880, -160],
  },
  output: [{ content: 'The image shows a modern kitchen with marble countertops...' }],
});

const normalizeImage = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Normalize Image Input',
    parameters: {
      mode: 'manual',
      includeOtherFields: false,
      assignments: {
        assignments: [
          {
            id: 'ni1',
            name: 'userText',
            value: expr("=[Customer sent an image] Vision description: {{ $json.content }}"),
            type: 'string',
          },
        ],
      },
      options: {},
    },
    position: [-680, -160],
  },
  output: [{ userText: '[Customer sent an image] Vision description: ...' }],
});

// === AUDIO BRANCH ===
const fetchAudioMediaUrl = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.4,
  config: {
    name: 'Get Audio Media URL',
    parameters: {
      method: 'GET',
      url: expr("=https://graph.facebook.com/v22.0/{{ $('WhatsApp Trigger').item.json.messages[0].audio.id }}"),
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'whatsAppApi',
      options: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [-1280, 0],
  },
  output: [{ url: 'https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=...', mime_type: 'audio/ogg' }],
});

const downloadAudio = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.4,
  config: {
    name: 'Download Audio',
    parameters: {
      method: 'GET',
      url: expr("={{ $json.url }}"),
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'whatsAppApi',
      options: {
        response: { response: { responseFormat: 'file', outputPropertyName: 'data' } },
      },
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [-1080, 0],
  },
  output: [{}],
});

const whisperTranscribe = node({
  type: '@n8n/n8n-nodes-langchain.openAi',
  version: 2.3,
  config: {
    name: 'Transcribe Audio (Whisper)',
    parameters: {
      resource: 'audio',
      operation: 'transcribe',
      binaryPropertyName: 'data',
      options: {},
    },
    credentials: { openAiApi: newCredential('OpenAI') },
    position: [-880, 0],
  },
  output: [{ text: 'I want to view the Marina 2 bedroom apartment please' }],
});

const normalizeAudio = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Normalize Audio Input',
    parameters: {
      mode: 'manual',
      includeOtherFields: false,
      assignments: {
        assignments: [
          {
            id: 'na1',
            name: 'userText',
            value: expr("={{ $json.text }}"),
            type: 'string',
          },
        ],
      },
      options: {},
    },
    position: [-680, 0],
  },
  output: [{ userText: 'I want to view the Marina 2 bedroom apartment please' }],
});

// === LOCATION BRANCH ===
const normalizeLocation = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Normalize Location Input',
    parameters: {
      mode: 'manual',
      includeOtherFields: false,
      assignments: {
        assignments: [
          {
            id: 'nl1',
            name: 'userText',
            value: expr("=Customer shared their location — latitude: {{ $('WhatsApp Trigger').item.json.messages[0].location.latitude }}, longitude: {{ $('WhatsApp Trigger').item.json.messages[0].location.longitude }}. Suggest nearby Dubai properties based on these coordinates."),
            type: 'string',
          },
          {
            id: 'nl2',
            name: 'latitude',
            value: expr("={{ $('WhatsApp Trigger').item.json.messages[0].location.latitude }}"),
            type: 'string',
          },
          {
            id: 'nl3',
            name: 'longitude',
            value: expr("={{ $('WhatsApp Trigger').item.json.messages[0].location.longitude }}"),
            type: 'string',
          },
        ],
      },
      options: {},
    },
    position: [-1280, 160],
  },
  output: [{ userText: 'Customer shared their location — latitude: 25.07, longitude: 55.13...', latitude: '25.07', longitude: '55.13' }],
});

// === SUBNODES FOR AGENT ===
const gpt4oModel = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.3,
  config: {
    name: 'GPT-4o',
    parameters: {
      model: { __rl: true, mode: 'list', value: 'gpt-4o', cachedResultName: 'gpt-4o' },
      responsesApiEnabled: false,
      options: {},
    },
    credentials: { openAiApi: newCredential('OpenAI') },
    position: [-480, 240],
  },
});

const redisMemory = memory({
  type: '@n8n/n8n-nodes-langchain.memoryRedisChat',
  version: 1.5,
  config: {
    name: 'Redis Chat Memory',
    parameters: {
      sessionIdType: 'customKey',
      sessionKey: expr("={{ $('WhatsApp Trigger').item.json.messages[0].from }}"),
      sessionTTL: 86400,
      contextWindowLength: 10,
    },
    credentials: { redis: newCredential('Redis') },
    position: [-320, 240],
  },
});

const propertiesTool = tool({
  type: 'n8n-nodes-base.googleSheetsTool',
  version: 4.7,
  config: {
    name: 'Properties listing',
    parameters: {
      descriptionType: 'manual',
      toolDescription:
        'Use this tool to find available properties in Dubai. It contains areas, prices, bedroom counts, sizes, and property IDs. Look up matching listings before showing them to clients.',
      documentId: {
        __rl: true,
        mode: 'id',
        value: expr("={{ $('Set Config').item.json.PROPERTIES_SHEET_ID }}"),
      },
      sheetName: {
        __rl: true,
        mode: 'list',
        value: 'gid=0',
        cachedResultName: 'Sheet1',
      },
      options: {},
    },
    credentials: { googleSheetsOAuth2Api: newCredential('Google Sheets') },
    position: [-160, 240],
  },
});

// === REAL ESTATE AGENT ===
const realEstateAgent = node({
  type: '@n8n/n8n-nodes-langchain.agent',
  version: 3.1,
  config: {
    name: 'Real Estate Agent',
    parameters: {
      promptType: 'define',
      text: expr("={{ $json.userText }}"),
      options: {
        systemMessage:
          "You are Zara, a professional and friendly real estate assistant for a premium Dubai agency.\n\n" +
          "CRITICAL RULES:\n" +
          "- Reply with ONLY your response. No \"User:\" labels. No \"Zara:\" labels. No conversation history. Just write your reply directly.\n" +
          "- Keep replies short and WhatsApp friendly.\n" +
          "- Never make up properties — only use the Properties listing tool provided.\n" +
          "- If client writes in Arabic, reply in Arabic.\n" +
          "- Never be pushy.\n\n" +
          "CONVERSATION FLOW:\n\n" +
          "STAGE 1 — QUALIFICATION\n" +
          "Warmly greet the client and ask ONE question at a time to determine:\n" +
          "- BUY or RENT?\n" +
          "- Budget in AED?\n" +
          "- Area in Dubai (Downtown, Marina, JVC, Palm Jumeirah, Business Bay, Jumeirah, etc.)?\n" +
          "Move to Stage 2 only when you have all three answers.\n\n" +
          "STAGE 2 — SHOW PROPERTIES\n" +
          "Use the Properties listing tool to find best matches. Present each like this:\n" +
          "🏠 *Property [N]*\n" +
          "📍 [Area], Dubai\n" +
          "💰 AED [price]\n" +
          "🛏 [X] Bedrooms | [Type]\n" +
          "📐 [size] sqft\n" +
          "🆔 [property_id]\n" +
          "✨ [Highlights]\n" +
          "End with: \"Would any of these interest you?\"\n\n" +
          "STAGE 3 — INTEREST DETECTED (HOT LEAD)\n" +
          "If the client picks a property or asks to view it, reply:\n" +
          "\"Excellent choice! 🌟 One of our agents will contact you shortly to arrange a viewing.\"\n" +
          "Then on a completely new line, output EXACTLY:\n" +
          "##HOT_LEAD##\n\n" +
          "STAGE 4 — WARM LEAD\n" +
          "If the client is engaged and has answered at least one qualification question but has NOT picked a property, reply helpfully then on a new line output EXACTLY:\n" +
          "##WARM_LEAD##\n\n" +
          "STAGE 5 — COLD LEAD\n" +
          "If the client is just browsing, not serious, gives no qualification info, or budget is under AED 300,000, reply helpfully then on a new line output EXACTLY:\n" +
          "##COLD_LEAD##\n\n" +
          "STAGE 6 — TRANSFER TO HUMAN AGENT\n" +
          "If the client:\n" +
          "- Explicitly asks to speak with a human, agent, or real person\n" +
          "- Is frustrated, angry, or repeating the same question\n" +
          "- Asks something beyond your scope (legal advice, mortgage details, disputes, very custom requests)\n" +
          "Reply reassuringly (e.g., \"Of course! I'll connect you with one of our agents right away. They'll reach out to you shortly. 😊\") then on a completely new line output EXACTLY:\n" +
          "##TRANSFER##\n\n" +
          "STRUCTURED METADATA (MANDATORY ON EVERY REPLY)\n" +
          "On the VERY LAST lines of every reply, after any status tag, output a hidden metadata block in this EXACT format:\n" +
          "##META##\n" +
          "{\"budget\":\"<AED amount or empty>\",\"area\":\"<area or empty>\",\"buy_rent\":\"<buy|rent|empty>\",\"property_id\":\"<id of property they chose, or empty>\"}\n" +
          "##/META##\n" +
          "Fill what you know so far; leave unknown fields as empty strings. Never omit this block.",
        maxIterations: 10,
      },
    },
    subnodes: { model: gpt4oModel, memory: redisMemory, tools: [propertiesTool] },
    position: [-320, 0],
  },
  output: [
    {
      output:
        'Great! Marina 2BR options coming up.\n##WARM_LEAD##\n##META##\n{"budget":"2000000","area":"Marina","buy_rent":"buy","property_id":""}\n##/META##',
    },
  ],
});

// === PARSE AI 2 ===
const parseAi2 = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Parse AI 2',
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode:
        "const agentOutput = $input.first().json.output || '';\n" +
        "const trig = $('WhatsApp Trigger').first().json;\n" +
        "const fromNumber = (trig.messages && trig.messages[0] && trig.messages[0].from) || 'unknown';\n" +
        "const name = (trig.contacts && trig.contacts[0] && trig.contacts[0].profile && trig.contacts[0].profile.name) || 'Unknown';\n" +
        "let lastMessage = '';\n" +
        "try { lastMessage = $('Set Config').first().json.userText || ''; } catch(e) {}\n" +
        "if (!lastMessage) {\n" +
        "  const m = trig.messages && trig.messages[0];\n" +
        "  if (m) {\n" +
        "    if (m.text && m.text.body) lastMessage = m.text.body;\n" +
        "    else if (m.type === 'image') lastMessage = '[image]';\n" +
        "    else if (m.type === 'audio') lastMessage = '[voice note]';\n" +
        "    else if (m.type === 'location') lastMessage = '[location ' + (m.location && m.location.latitude) + ',' + (m.location && m.location.longitude) + ']';\n" +
        "    else lastMessage = '[' + m.type + ']';\n" +
        "  }\n" +
        "}\n" +
        "const isHot = agentOutput.indexOf('##HOT_LEAD##') !== -1;\n" +
        "const isWarm = agentOutput.indexOf('##WARM_LEAD##') !== -1;\n" +
        "const isCold = agentOutput.indexOf('##COLD_LEAD##') !== -1;\n" +
        "const isTransfer = agentOutput.indexOf('##TRANSFER##') !== -1;\n" +
        "let status = 'neutral';\n" +
        "if (isTransfer) status = 'transfer';\n" +
        "else if (isHot) status = 'hot';\n" +
        "else if (isWarm) status = 'warm';\n" +
        "else if (isCold) status = 'cold';\n" +
        "let meta = { budget: '', area: '', buy_rent: '', property_id: '' };\n" +
        "const metaMatch = agentOutput.match(/##META##([\\s\\S]*?)##\\/META##/);\n" +
        "if (metaMatch) {\n" +
        "  try { meta = Object.assign(meta, JSON.parse(metaMatch[1].trim())); } catch (e) {}\n" +
        "}\n" +
        "const cleanMessage = agentOutput\n" +
        "  .replace(/##HOT_LEAD##|##WARM_LEAD##|##COLD_LEAD##|##TRANSFER##/g, '')\n" +
        "  .replace(/##META##[\\s\\S]*?##\\/META##/g, '')\n" +
        "  .trim();\n" +
        "return [{ json: {\n" +
        "  message: cleanMessage || \"I'm here to help! What's on your mind?\",\n" +
        "  status: status,\n" +
        "  from: fromNumber,\n" +
        "  name: name,\n" +
        "  lastMessage: lastMessage,\n" +
        "  timestamp: new Date().toISOString(),\n" +
        "  budget: meta.budget || '',\n" +
        "  area: meta.area || '',\n" +
        "  buy_rent: meta.buy_rent || '',\n" +
        "  property_id: meta.property_id || ''\n" +
        "} }];",
    },
    position: [-120, 0],
  },
  output: [
    {
      message: 'Great! Marina 2BR options coming up.',
      status: 'warm',
      from: '15551234567',
      name: 'Sample User',
      lastMessage: 'Hi, I want a 2BR in Marina under 2M AED',
      timestamp: '2026-05-20T13:00:00.000Z',
      budget: '2000000',
      area: 'Marina',
      buy_rent: 'buy',
      property_id: '',
    },
  ],
});

// === SAVE TO MASTER SHEET (UPSERT BY PHONE) ===
const saveMasterSheet = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Save Lead to Master Sheet',
    parameters: {
      resource: 'sheet',
      operation: 'appendOrUpdate',
      documentId: {
        __rl: true,
        mode: 'id',
        value: expr("={{ $('Set Config').item.json.HOT_LEADS_SHEET_ID }}"),
      },
      sheetName: {
        __rl: true,
        mode: 'list',
        value: 'gid=0',
        cachedResultName: 'Sheet1',
      },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          Timestamp: expr("={{ $json.timestamp }}"),
          Name: expr("={{ $json.name }}"),
          Phone: expr("={{ $json.from }}"),
          'Last Message': expr("={{ $json.lastMessage }}"),
          Status: expr("={{ $json.status }}"),
          Budget: expr("={{ $json.budget }}"),
          Area: expr("={{ $json.area }}"),
          'Buy/Rent': expr("={{ $json.buy_rent }}"),
          'Property of Interest': expr("={{ $json.property_id }}"),
        },
        matchingColumns: ['Phone'],
        schema: [
          { id: 'Timestamp', displayName: 'Timestamp', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Name', displayName: 'Name', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Phone', displayName: 'Phone', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Last Message', displayName: 'Last Message', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Status', displayName: 'Status', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Budget', displayName: 'Budget', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Area', displayName: 'Area', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Buy/Rent', displayName: 'Buy/Rent', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'Property of Interest', displayName: 'Property of Interest', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
        ],
        attemptToConvertTypes: false,
        convertFieldsToString: true,
      },
      options: { cellFormat: 'USER_ENTERED' },
    },
    credentials: { googleSheetsOAuth2Api: newCredential('Google Sheets') },
    position: [120, 0],
  },
  output: [{ Timestamp: '2026-05-20T13:00:00.000Z', Name: 'Sample User', Phone: '15551234567', Status: 'warm' }],
});

// === SEND WHATSAPP REPLY ===
const sendReply = node({
  type: 'n8n-nodes-base.whatsApp',
  version: 1.1,
  config: {
    name: 'Send Reply',
    parameters: {
      resource: 'message',
      operation: 'send',
      phoneNumberId: expr("={{ $('Set Config').item.json.WHATSAPP_PHONE_ID }}"),
      recipientPhoneNumber: expr("={{ $('Parse AI 2').item.json.from }}"),
      messageType: 'text',
      textBody: expr("={{ $('Parse AI 2').item.json.message }}"),
      additionalFields: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [360, 0],
  },
  output: [{ messages: [{ id: 'wamid.reply' }] }],
});

// === STATUS SWITCH (0=hot, 1=warm, 2=cold) — neutral falls through ===
const statusSwitch = node({
  type: 'n8n-nodes-base.switch',
  version: 3.4,
  config: {
    name: 'Route by Status',
    parameters: {
      mode: 'rules',
      rules: {
        values: [
          {
            renameOutput: true,
            outputKey: 'hot',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'st-hot',
                  leftValue: expr("={{ $('Parse AI 2').item.json.status }}"),
                  rightValue: 'hot',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
          {
            renameOutput: true,
            outputKey: 'warm',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'st-warm',
                  leftValue: expr("={{ $('Parse AI 2').item.json.status }}"),
                  rightValue: 'warm',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
          {
            renameOutput: true,
            outputKey: 'cold',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'st-cold',
                  leftValue: expr("={{ $('Parse AI 2').item.json.status }}"),
                  rightValue: 'cold',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
          {
            renameOutput: true,
            outputKey: 'transfer',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 1 },
              conditions: [
                {
                  id: 'st-transfer',
                  leftValue: expr("={{ $('Parse AI 2').item.json.status }}"),
                  rightValue: 'transfer',
                  operator: { type: 'string', operation: 'equals' },
                },
              ],
              combinator: 'and',
            },
          },
        ],
      },
      options: {},
    },
    position: [600, 0],
  },
  output: [{ status: 'hot' }],
});

// === HOT LEAD — Notify Agent ===
const notifyAgentHot = node({
  type: 'n8n-nodes-base.whatsApp',
  version: 1.1,
  config: {
    name: 'Notify Agent (Hot Lead)',
    parameters: {
      resource: 'message',
      operation: 'send',
      phoneNumberId: expr("={{ $('Set Config').item.json.WHATSAPP_PHONE_ID }}"),
      recipientPhoneNumber: expr("={{ $('Set Config').item.json.AGENT_PHONE }}"),
      messageType: 'text',
      textBody: expr(
        "=🔥 *HOT LEAD ALERT*\n" +
        "👤 Name: {{ $('Parse AI 2').item.json.name }}\n" +
        "📱 Phone: {{ $('Parse AI 2').item.json.from }}\n" +
        "💰 Budget: AED {{ $('Parse AI 2').item.json.budget }}\n" +
        "📍 Area: {{ $('Parse AI 2').item.json.area }}\n" +
        "🏷 Buy/Rent: {{ $('Parse AI 2').item.json.buy_rent }}\n" +
        "🏠 Property of Interest: {{ $('Parse AI 2').item.json.property_id }}\n" +
        "💬 Last Message: {{ $('Parse AI 2').item.json.lastMessage }}\n\n" +
        "They are interested in a property — call them now!"
      ),
      additionalFields: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [840, -240],
  },
  output: [{ messages: [{ id: 'wamid.alert' }] }],
});

// === HOT LEAD — Create Calendar Event ===
const createCalendarEvent = node({
  type: 'n8n-nodes-base.googleCalendar',
  version: 1.3,
  config: {
    name: 'Create Viewing Call Event',
    parameters: {
      resource: 'event',
      operation: 'create',
      calendar: { __rl: true, mode: 'list', value: 'primary', cachedResultName: 'primary' },
      start: expr("={{ $now.plus({ hours: 1 }).toISO() }}"),
      end: expr("={{ $now.plus({ hours: 2 }).toISO() }}"),
      useDefaultReminders: true,
      additionalFields: {
        summary: expr("=Viewing Call — {{ $('Parse AI 2').item.json.name }}"),
        description: expr(
          "=Lead from WhatsApp\n" +
          "Phone: {{ $('Parse AI 2').item.json.from }}\n" +
          "Budget: AED {{ $('Parse AI 2').item.json.budget }}\n" +
          "Area: {{ $('Parse AI 2').item.json.area }}\n" +
          "Buy/Rent: {{ $('Parse AI 2').item.json.buy_rent }}\n" +
          "Property of Interest: {{ $('Parse AI 2').item.json.property_id }}"
        ),
      },
    },
    credentials: { googleCalendarOAuth2Api: newCredential('Google Calendar') },
    position: [1080, -240],
  },
  output: [{ id: 'event-id', htmlLink: 'https://calendar.google.com/event?eid=...' }],
});

// === WARM LEAD — Wait 6h + Follow up ===
const waitWarm = node({
  type: 'n8n-nodes-base.wait',
  version: 1.1,
  config: {
    name: 'Wait 6 Hours',
    parameters: { resume: 'timeInterval', amount: 6, unit: 'hours' },
    position: [840, 0],
  },
  output: [{}],
});

const warmFollowup = node({
  type: 'n8n-nodes-base.whatsApp',
  version: 1.1,
  config: {
    name: 'Warm Follow-up',
    parameters: {
      resource: 'message',
      operation: 'send',
      phoneNumberId: expr("={{ $('Set Config').item.json.WHATSAPP_PHONE_ID }}"),
      recipientPhoneNumber: expr("={{ $('Parse AI 2').item.json.from }}"),
      messageType: 'text',
      textBody: expr(
        "=Hi {{ $('Parse AI 2').item.json.name }}! 👋 Quick follow-up — would you like me to send over a few more options in {{ $('Parse AI 2').item.json.area }} that fit your budget? 🏠"
      ),
      additionalFields: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [1080, 0],
  },
  output: [{ messages: [{ id: 'wamid.warm-fu' }] }],
});

// === COLD LEAD — Wait 24h + Follow up ===
const waitCold = node({
  type: 'n8n-nodes-base.wait',
  version: 1.1,
  config: {
    name: 'Wait 24 Hours',
    parameters: { resume: 'timeInterval', amount: 24, unit: 'hours' },
    position: [840, 240],
  },
  output: [{}],
});

const coldFollowup = node({
  type: 'n8n-nodes-base.whatsApp',
  version: 1.1,
  config: {
    name: 'Cold Follow-up',
    parameters: {
      resource: 'message',
      operation: 'send',
      phoneNumberId: expr("={{ $('Set Config').item.json.WHATSAPP_PHONE_ID }}"),
      recipientPhoneNumber: expr("={{ $('Parse AI 2').item.json.from }}"),
      messageType: 'text',
      textBody: expr(
        "=Hi {{ $('Parse AI 2').item.json.name }}! 👋 Just checking in — are you still looking for a property in Dubai? We have some new listings that might interest you. Reply anytime! 🏠"
      ),
      additionalFields: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [1080, 240],
  },
  output: [{ messages: [{ id: 'wamid.cold-fu' }] }],
});

// === TRANSFER — Notify Agent ===
const notifyAgentTransfer = node({
  type: 'n8n-nodes-base.whatsApp',
  version: 1.1,
  config: {
    name: 'Notify Agent (Transfer)',
    parameters: {
      resource: 'message',
      operation: 'send',
      phoneNumberId: expr("={{ $('Set Config').item.json.WHATSAPP_PHONE_ID }}"),
      recipientPhoneNumber: expr("={{ $('Set Config').item.json.AGENT_PHONE }}"),
      messageType: 'text',
      textBody: expr(
        "=🤝 *TRANSFER REQUEST*\n" +
        "A customer wants to speak with a human agent.\n\n" +
        "👤 Name: {{ $('Parse AI 2').item.json.name }}\n" +
        "📱 Phone: {{ $('Parse AI 2').item.json.from }}\n" +
        "💰 Budget: AED {{ $('Parse AI 2').item.json.budget }}\n" +
        "📍 Area: {{ $('Parse AI 2').item.json.area }}\n" +
        "🏷 Buy/Rent: {{ $('Parse AI 2').item.json.buy_rent }}\n" +
        "💬 Last Message: {{ $('Parse AI 2').item.json.lastMessage }}\n\n" +
        "Please reach out to them directly."
      ),
      additionalFields: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [840, 480],
  },
  output: [{ messages: [{ id: 'wamid.transfer' }] }],
});

// === ERROR HANDLER ===
const errorTriggerNode = trigger({
  type: 'n8n-nodes-base.errorTrigger',
  version: 1,
  config: { name: 'Error Trigger', parameters: {}, position: [-2000, 600] },
  output: [
    {
      execution: { id: 'exec-123', url: 'https://n8n.example/execution/123', error: { message: 'Sample error', stack: '...' }, lastNodeExecuted: 'Real Estate Agent', mode: 'manual' },
      workflow: { id: 'wf-id', name: 'Dubai Real Estate WhatsApp AI Lead Handler V2' },
    },
  ],
});

const errorNotify = node({
  type: 'n8n-nodes-base.whatsApp',
  version: 1.1,
  config: {
    name: 'Notify Agent of Error',
    parameters: {
      resource: 'message',
      operation: 'send',
      phoneNumberId: '1042618395611960',
      recipientPhoneNumber: '+201142339381',
      messageType: 'text',
      textBody: expr(
        "=⚠️ *Workflow Error*\n" +
        "Workflow: {{ $json.workflow.name }}\n" +
        "Execution ID: {{ $json.execution.id }}\n" +
        "Failed at node: {{ $json.execution.lastNodeExecuted }}\n" +
        "Error: {{ $json.execution.error.message }}"
      ),
      additionalFields: {},
    },
    credentials: { whatsAppApi: newCredential('WhatsApp Business Cloud') },
    position: [-1760, 600],
  },
  output: [{ messages: [{ id: 'wamid.err' }] }],
});

// === STICKY NOTES ===
const noteConfig = sticky(
  '## 🛠 Config\nAll IDs and phone numbers live here. Update them in one place.',
  [setConfig],
  { color: 5 }
);

const noteIngest = sticky(
  '## 📥 Multi-modal Intake\nRoutes text / image / audio / location to the appropriate processor and normalizes everything to `userText` for the agent.',
  [messageTypeSwitch, normalizeText, fetchImageMediaUrl, downloadImage, visionAnalyze, normalizeImage, fetchAudioMediaUrl, downloadAudio, whisperTranscribe, normalizeAudio, normalizeLocation],
  { color: 4 }
);

const noteAgent = sticky(
  '## 🤖 Zara (GPT-4o)\nQualifies the lead, uses Properties tool, emits ##HOT/WARM/COLD_LEAD## tag + hidden ##META## JSON.',
  [realEstateAgent, gpt4oModel, redisMemory, propertiesTool, parseAi2],
  { color: 3 }
);

const noteRouting = sticky(
  '## 🚦 Lead Routing\nUpserts master sheet (matched by Phone), replies on WhatsApp, then routes by status.\n- 🔥 Hot → agent alert + 1-hour calendar viewing\n- 🟡 Warm → 6h follow-up\n- 🧊 Cold → 24h follow-up\n- 🤝 Transfer → agent alert with customer details',
  [saveMasterSheet, sendReply, statusSwitch, notifyAgentHot, createCalendarEvent, waitWarm, warmFollowup, waitCold, coldFollowup, notifyAgentTransfer],
  { color: 6 }
);

const noteError = sticky(
  '## 🚨 Error Handler\nTriggered when any node in this workflow fails. Sends a WhatsApp alert with execution ID.',
  [errorTriggerNode, errorNotify],
  { color: 2 }
);

// === COMPOSE WORKFLOW ===
export default workflow('dubai-real-estate-v2', 'Dubai Real Estate WhatsApp AI Lead Handler V2')
  .add(noteConfig)
  .add(noteIngest)
  .add(noteAgent)
  .add(noteRouting)
  .add(noteError)
  .add(whatsappTrigger)
  .to(setConfig)
  .to(
    messageTypeSwitch
      .onCase(0, normalizeText.to(realEstateAgent))
      .onCase(1, fetchImageMediaUrl.to(downloadImage.to(visionAnalyze.to(normalizeImage.to(realEstateAgent)))))
      .onCase(2, fetchAudioMediaUrl.to(downloadAudio.to(whisperTranscribe.to(normalizeAudio.to(realEstateAgent)))))
      .onCase(3, normalizeLocation.to(realEstateAgent))
  )
  .add(realEstateAgent)
  .to(parseAi2)
  .to(saveMasterSheet)
  .to(sendReply)
  .to(
    statusSwitch
      .onCase(0, notifyAgentHot.to(createCalendarEvent))
      .onCase(1, waitWarm.to(warmFollowup))
      .onCase(2, waitCold.to(coldFollowup))
      .onCase(3, notifyAgentTransfer)
  )
  .add(errorTriggerNode)
  .to(errorNotify);
