import { TextChannel, SnowflakeUtil, Collection, Message } from 'discord.js';
import { MessageCleaner } from '../utils/clean-message-util';
import { CleanMessage } from '../interfaces/clean-message';

export class HistoryService {

  /**
   * 抓取並清洗歷史紀錄
   */
  async fetchCleanHistory(
    channel: TextChannel, 
    limit: number = 30, 
    afterTimestamp?: number
  ): Promise<CleanMessage[]> {
    
    const options: any = { limit };

    // 設定時間過濾
    if (afterTimestamp) {
      options.after = SnowflakeUtil.generate({ timestamp: afterTimestamp }).toString();
    }

    try {
      // 1. 呼叫 Discord API
      // 強制轉型：因 fetch 帶有 limit 參數時必回傳 Collection，但 TS 認為可能是 Message
      const rawMessages = (await channel.messages.fetch(options)) as unknown as Collection<string, Message<true>>;

      // 2. 轉換與清洗
      // API 預設回傳是 [新 -> 舊]，通常我們會反轉成 [舊 -> 新] 讓 AI 閱讀
      const cleanHistory = Array.from(rawMessages.values())
        .reverse()
        .map(msg => MessageCleaner.clean(msg)); // ✨ 這裡使用清洗器

      return cleanHistory;

    } catch (error) {
      console.error('Fetch History Error:', error);
      return [];
    }
  }
}