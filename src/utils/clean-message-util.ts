import { Message } from 'discord.js';
import { CleanMessage, CleanEmbed } from '../interfaces/clean-message';
import { resolveMentions } from './message-utils';

export class MessageCleaner {
  
  // 1. 定義圖片副檔名 (不分大小寫)
  // 用來判斷 content 裡的連結是不是圖片
  private static readonly IMG_EXT_REGEX = /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i;
  
  // 2. 定義網址的正則表達式 (用來抓取 content 裡的所有連結)
  private static readonly URL_REGEX = /(https?:\/\/[^\s]+)/g;

  /**
   * 將 Discord 原始訊息轉換為 AI 易讀的乾淨格式
   */
  public static clean(message: Message): CleanMessage {
    
    // 0. 先解決 Mentions (把 <@ID> 轉成 @Name)
    let finalContent = resolveMentions(message);
    const extractedUrls: string[] = [];

    // --- 步驟 A: 處理 Attachments (直接上傳的檔案) ---
    message.attachments.forEach(att => {
      // 只要是圖片類型的附件，直接抓 URL
      if (att.contentType?.startsWith('image/')) {
        extractedUrls.push(att.url);
      }
    });

    // --- 步驟 B: 處理 Content 裡的連結 (貼上的網址) ---
    // 找出內容中所有的 URL
    const urlsInContent = finalContent.match(this.URL_REGEX) || [];

    urlsInContent.forEach(url => {
      // 檢查這個 URL 是不是圖片 (結尾是 png, jpg... 或包含 discord cdn 特徵)
      if (this.IMG_EXT_REGEX.test(url)) {
        extractedUrls.push(url);
        
        // ✨ 關鍵優化：把這個連結從文字中移除
        // 這樣 AI 就不會看到 "看這張圖 https://..." 這種干擾字串，只會看到 "看這張圖"
        finalContent = finalContent.replace(url, '').trim();
      }
    });

    // --- 步驟 C: 處理 Embeds (Bot 的卡片資訊) ---
    const cleanedEmbeds: CleanEmbed[] = message.embeds
      .map(embed => ({
        // 確保沒有值的時候回傳 null，而不是 undefined，保持 JSON 結構一致
        title: embed.title || null,
        description: embed.description || null,
        fields: embed.fields ? embed.fields.map(f => ({ name: f.name, value: f.value })) : [],
        footer: embed.footer?.text || null
      }))
      // ✨ 關鍵優化：過濾幽靈 Embed ✨
      // Discord 會幫連結產生預覽 Embed (只有 type='image' 或 'link')
      // 這些 Embed 通常 title/description 都是空的，會浪費 Token。
      // 我們只保留「真正有文字內容」的 Embed。
      .filter(e => 
        e.title !== null || 
        e.description !== null || 
        e.fields.length > 0 || 
        e.footer !== null
      );

    // --- 步驟 D: 處理 Mentions ---
    const cleanedMentions = message.mentions.users.map(u => ({
      id: u.id,
      username: u.username
    }));

    // --- 步驟 E: 組合並回傳 ---
    return {
      id: message.id,
      author: {
        id: message.author.id,
        username: message.author.username,
        isBot: message.author.bot,
      },
      content: finalContent, // 這是已經剪裁過的乾淨文字
      imageUrls: extractedUrls, // 包含所有來源的圖片
      embeds: cleanedEmbeds,    // 只包含有意義的卡片
      mentions: cleanedMentions,
      referencedMessageId: message.reference?.messageId || null,
      createdTimestamp: message.createdTimestamp
    };
  }
}