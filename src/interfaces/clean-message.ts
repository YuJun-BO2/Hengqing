// 1. 定義作者格式
export interface CleanAuthor {
  id: string;
  username: string;
  isBot: boolean;
}

// 2. 定義 Embed 格式 (只保留 AI 需要讀的文字資訊)
export interface CleanEmbed {
  title: string | null;       // 標題 (可能為 null)
  description: string | null; // 描述 (可能為 null)
  fields: { name: string; value: string }[]; // 欄位陣列 (簡化版，不需 inline)
  footer: string | null;      // 頁尾文字 (可能為 null)
}

// 3. 定義提及格式 (ID 對照表)
export interface CleanMention {
  id: string;
  username: string;
}

// 4. 🔥 核心：清洗後的訊息格式
export interface CleanMessage {
  id: string;                // 訊息 ID
  author: CleanAuthor;       // 作者資訊
  
  // 📝 內容：已移除圖片連結的純文字
  content: string; 
  
  // 🖼️ 圖片：統一存放所有來源 (Attachments + Content Links) 的圖片網址
  // 注意：這裡直接存 URL 字串即可，不需要物件
  imageUrls: string[]; 
  
  // 🗂️ 卡片：機器人發送的嵌入內容 (已過濾掉空殼)
  embeds: CleanEmbed[];

  // 標記對照表 (用於將 ID 轉回人名)
  mentions: CleanMention[];
  
  // 回覆參照 ID (用於建立對話上下文)
  referencedMessageId: string | null;
  
  // 訊息時間戳
  createdTimestamp: number;
}