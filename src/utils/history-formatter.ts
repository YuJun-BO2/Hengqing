import { CleanMessage } from '../interfaces/clean-message';
import { ChatMessage } from '../interfaces/chat-message';

/**
 * 將 CleanMessage 歷史紀錄轉換為 LLM 可讀的 ChatMessage 格式
 * * 修正重點：
 * 1. 棄用無效的 userId 欄位，改將所有 Meta Data (ID, Time, AuthorID, Ref) 寫入 content 文本中。
 * 2. 採用「結構化文本 (Structured Text)」格式，讓 AI 能讀懂 ID 與時間，同時支援視覺模型。
 */
export function formatHistoryForAI(history: CleanMessage[], botUserId: string): ChatMessage[] {
  return history.map(msg => {
    // 1. Role 判斷
    const role = msg.author.id === botUserId ? 'assistant' : 'user';

    // 2. Name 清洗 (給 API 的 name 欄位用，僅作辨識用)
    let safeName = msg.author.username.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 64);
    if (!safeName) safeName = 'User';

    // ============================================================
    // 🔥 核心修改：建構 Meta Data Header (資訊表頭)
    // 這裡把所有你要求的「ID、時間、作者ID、引用、提及」都塞進去
    // ============================================================
    
    const metaParts: string[] = [];

    // [基本資訊] ID 與 時間戳
    metaParts.push(`[MsgID: ${msg.id}]`);
    metaParts.push(`[Time: ${msg.createdTimestamp}]`); // AI 其實看得懂 Unix Timestamp，這能幫助它判斷先後

    // [作者資訊] ID 與 名稱
    metaParts.push(`[Author: ${msg.author.id} (${msg.author.username})]`);

    // [引用資訊] 如果有回覆，標註回覆的 MsgID
    if (msg.referencedMessageId) {
      metaParts.push(`[ReplyingTo: ${msg.referencedMessageId}]`);
    }

    // [提及資訊] 列出被 Tag 的人 (ID + 名稱)
    if (msg.mentions.length > 0) {
      const mentionList = msg.mentions.map(m => `${m.username}(${m.id})`).join(', ');
      metaParts.push(`[Mentions: ${mentionList}]`);
    }

    // 組合表頭字串
    const metaHeader = metaParts.join(' ');

    // ============================================================
    // 3. 處理內容主體 (Embeds + Content)
    // ============================================================

    let textBody = "";

    // A. 處理 Embeds (Bot 公告)
    if (msg.embeds.length > 0) {
      const embedTexts = msg.embeds.map(e => {
        const parts = [];
        if (e.title) parts.push(`標題: ${e.title}`);
        if (e.description) parts.push(`內容: ${e.description}`);
        e.fields.forEach(f => parts.push(`${f.name}: ${f.value}`));
        if (e.footer) parts.push(`(註: ${e.footer})`);
        return `> [系統資訊卡] ${parts.join(' | ')}`;
      }).join('\n');
      textBody += `${embedTexts}\n`;
    }

    // B. 處理使用者輸入的文字
    if (msg.content) {
      textBody += msg.content;
    }

    // C. 最終組合：表頭 + 換行 + 內容
    let finalStringContent = `${metaHeader}\n${textBody}`;

    // 防呆：如果真的什麼都沒有
    if (!finalStringContent.trim() && msg.imageUrls.length === 0) {
      finalStringContent = `${metaHeader}\n(No Content)`;
    }

    // ============================================================
    // 4. 構建 API 格式 (支援 Vision)
    // ============================================================
    
    let apiContent: string | any[];

    if (msg.imageUrls.length > 0) {
      // 🔵 多模態陣列模式 (有圖)
      apiContent = [
        { 
          type: 'text', 
          text: finalStringContent // 把包含 ID 的完整文字放在這裡
        },
        ...msg.imageUrls.map(url => ({
          type: 'image_url',
          image_url: {
            url: url,
            detail: 'auto'
          }
        }))
      ];
    } else {
      // 🟢 純文字模式
      apiContent = finalStringContent;
    }

    return {
      role: role,
      name: safeName,
      content: apiContent 
      // ❌ 這裡不放 userId 了，因為已經寫進 content 的 [Author: ...] 裡了
    };
  });
}