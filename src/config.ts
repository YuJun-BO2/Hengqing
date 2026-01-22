import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

// 讀取 config.json
const configPath = path.resolve(__dirname, '../config.json');
const rawConfig = fs.readFileSync(configPath, 'utf-8');
const configJson = JSON.parse(rawConfig);

// 讀取 personality.txt
const personalityPath = path.resolve(__dirname, '../personality.txt');
let personality = '';
try {
    if (fs.existsSync(personalityPath)) {
        personality = fs.readFileSync(personalityPath, 'utf-8');
        console.log(`✅ Loaded personality from: ${personalityPath}`);
    } else {
        console.warn(`⚠️ Personality file not found at: ${personalityPath}`);
    }
} catch (error) {
    console.warn(`❌ Error reading personality.txt from ${personalityPath}:`, error);
}

export const Config = {
  discord: {
    token: process.env.DISCORD_TOKEN || '',
  },
  ai: {
    provider: configJson.ai.provider,
    botName: configJson.ai.botName,
    temperature: configJson.ai.temperature,
    defaultSystemPrompt: personality || configJson.ai.defaultSystemPrompt,
    maxTokens: configJson.ai.maxTokens,
    visionLookback: configJson.ai.visionLookback || 5,
    historyLimit: configJson.ai.historyLimit || 30,
    enablePayloadPreview: configJson.ai.enablePayloadPreview || false,
    
    xai: {
      apiKey: process.env.XAI_API_KEY || '',
      model: configJson.ai.xai?.modelName || 'grok-beta',
      baseURL: configJson.ai.xai?.baseURL || 'https://api.x.ai/v1',
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: configJson.ai.openai?.modelName || 'gpt-4o',
      baseURL: configJson.ai.openai?.baseURL || 'https://api.openai.com/v1',
    }
  },
};