import { Client, GatewayIntentBits, Events } from 'discord.js';
import { Config } from './config';
import { LLMService } from './services/llm-service';
import { StateMachine } from './services/mock-state-machine';
import { HistoryService } from './services/history-service';
import { calculateTokenUsage } from './utils/token-calculator';
import { formatHistoryForAI } from './utils/history-formatter';
import { resolveMentions } from './utils/message-utils';

const llmService = new LLMService();
const stateMachine = new StateMachine();
const historyService = new HistoryService();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once(Events.ClientReady, (c) => {
  console.log(`✅ Bot 已上線: ${c.user.tag} (PID: ${process.pid})`);
  // @ts-ignore
  const activeModel = Config.ai.provider === 'openai' ? Config.ai.openai.model : Config.ai.xai.model;
  console.log(`🧠 使用模型: ${activeModel} (Provider: ${Config.ai.provider})`);
});

client.on(Events.MessageCreate, async (message) => {
  // 只忽略自己的訊息 (避免重複紀錄與無窮迴圈)，但允許紀錄其他機器人的訊息
  if (message.author.id === client.user?.id) return;

  const channelId = message.channelId;
  const userId = message.author.id;
  const username = message.author.username;

  if (message.content === '!fetch') {
    try {
      // 抓取最近 10 筆紀錄
      const history = await historyService.fetchCleanHistory(message.channel as any, Config.ai.historyLimit);
      const jsonOutput = JSON.stringify(history, null, 2);

      if (true) {
        // 內容太長，改用檔案傳送
        await message.reply({
          content: '📜 歷史紀錄 (JSON)',
          files: [{
            attachment: Buffer.from(jsonOutput, 'utf-8'),
            name: 'history.json'
          }]
        });
      }
    } catch (error) {
      console.error(error);
      await message.reply('❌ 讀取歷史紀錄失敗');
    }
    return;
  }

  if (message.content === '!format') {
    try {
      // 1. 抓取最近 20 筆紀錄
      const rawHistory = await historyService.fetchCleanHistory(message.channel as any, Config.ai.historyLimit);
      
      // 2. 格式化
      const formattedHistory = formatHistoryForAI(rawHistory, client.user!.id);
      
      const jsonOutput = JSON.stringify(formattedHistory, null, 2);

      if (jsonOutput.length > 1900) {
        // 內容太長，改用檔案傳送
        await message.reply({
          content: '📜 格式化後的歷史紀錄 (Formatted JSON)',
          files: [{
            attachment: Buffer.from(jsonOutput, 'utf-8'),
            name: 'formatted_history.json'
          }]
        });
      } else {
        await message.reply('```json\n' + jsonOutput + '\n```');
      }
    } catch (error) {
      console.error(error);
      await message.reply('❌ 讀取/格式化紀錄失敗');
    }
    return;
  }

  if (message.content === '!tokenpreview') {
    try {
      // 模擬真正對話的流程
      const dynamicInstruction = stateMachine.getSystemInstruction(userId);
      const rawHistory = await historyService.fetchCleanHistory(message.channel as any, Config.ai.historyLimit);
      const history = formatHistoryForAI(rawHistory, client.user!.id);
      
      // 1. 取得準備送出的 Payload
      const payload = llmService.preparePayload(history, dynamicInstruction);
      
      // 2. 外部計算 Token
      const modelName = llmService.getModelName();
      const tokenInfo = calculateTokenUsage(payload, modelName);
      
      const summary = [
        `📊 **Token Usage Preview (TikToken)**`,
        `- **Model:** ${modelName}`,
        `- **History Messages:** ${history.length}`,
        `- **Payload Char Count:** ${tokenInfo.charCount}`,
        `- **Estimated Tokens:** ${tokenInfo.tokenCount} (Approx.)`
      ].join('\n');
      
      const jsonOutput = tokenInfo.jsonString;

      const replyOptions: any = {
        content: summary + (Config.ai.enablePayloadPreview ? '' : '\n*(Payload preview disabled in config)*'),
      };

      // 只有在開關開啟時，才以附件方式傳送 Payload
      if (Config.ai.enablePayloadPreview) {
        replyOptions.files = [{
          attachment: Buffer.from(jsonOutput, 'utf-8'),
          name: 'payload_preview.json'
        }];
      }

      await message.reply(replyOptions);
    } catch (error) {
       console.error("Token Preview Error:", error);
       await message.reply('❌ Token 計算失敗: ' + (error instanceof Error ? error.message : String(error)));
    }
    return;
  }

  let typingInterval: NodeJS.Timeout | undefined;

  try {
    // -----------------------------------------------------------
    // 步驟 1: 檢查是否被提及 (@Mention)
    // -----------------------------------------------------------
    
    // client.user.id 是機器人自己的 ID
    // message.mentions.users 是一個 Map，檢查裡面有沒有包含機器人
    const isMentioned = message.mentions.users.has(client.user!.id);

    // 如果沒被 Tag，就直接結束函式，不呼叫 AI，不回話
    if (!isMentioned) {
      return; 
    }

    // -----------------------------------------------------------
    // 步驟 2: 處理 AI 回應邏輯
    // -----------------------------------------------------------

    await message.channel.sendTyping();
    // 持續顯示輸入中 (每 4 秒)，直到回應發送
    typingInterval = setInterval(() => {
      message.channel.sendTyping().catch(() => {
        if (typingInterval) clearInterval(typingInterval);
      });
    }, 4000);

    const dynamicInstruction = stateMachine.getSystemInstruction(userId);
    
    // 1. 取得歷史紀錄 (不改變原始邏輯)
    // 這裡我們假設要讀取前 N 則訊息作為Context
    const rawHistory = await historyService.fetchCleanHistory(message.channel as any, Config.ai.historyLimit);
    
    // 2. 格式化為 AI 可讀格式 (外部處理，不污染 HistoryService)
    const history = formatHistoryForAI(rawHistory, client.user!.id);

    const rawResponse = await llmService.generateResponse(history, dynamicInstruction);

    // ... (以下邏輯保持不變：JSON 解析 -> 指令執行 -> 回覆) ...
    
    let aiAction;
    try {
      console.log(`[Raw AI Response]: ${rawResponse}`);
      const cleanJson = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
      aiAction = JSON.parse(cleanJson);
    } catch (e) {
      console.error("❌ JSON Parse Failed. Raw:", rawResponse);
      aiAction = { thought: "Parsing Error", command: null, reply: rawResponse };
    }

    if (aiAction.command === 'START_GAME') {
      console.log(`🎰 [Game Event] User ${username} triggered START_GAME`);
      // TODO: await pokerService.startGame(...)
      aiAction.reply += "\n\n*(系統訊息：正在為您初始化牌局... )*";
    }

    // 歷史紀錄由 Discord 直接抓取，無需手動寫入 ContextManager

    if (typingInterval) clearInterval(typingInterval);

    await message.reply({
      content: aiAction.reply,
      allowedMentions: { 
        repliedUser: false, 
        parse: ['users'] 
      }
    });

  } catch (error) {
    if (typingInterval) clearInterval(typingInterval);
    console.error('Bot Error:', error);
    // 只有在嘗試回話失敗時才回報，平常靜默時不需要報錯
  }
});

client.login(Config.discord.token);