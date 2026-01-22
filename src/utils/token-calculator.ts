import { encoding_for_model, TiktokenModel } from 'tiktoken';

/**
 * 計算 Payload 的 Token 數量 (估算值)
 * @param payload 要送出的完整訊息陣列或物件
 * @param modelName 模型名稱 (用來決定使用哪個 tokenizer)
 */
export const calculateTokenUsage = (payload: any, modelName: string): { tokenCount: number, charCount: number, jsonString: string } => {
    const jsonString = JSON.stringify(payload, null, 2);
    let tokenCount = 0;
    
    try {
        let enc;
        try {
            // 嘗試載入對應模型的編碼器
            enc = encoding_for_model(modelName as TiktokenModel);
        } catch (e) {
            console.warn(`[TokenCalculator] Model '${modelName}' not supported by tiktoken, falling back to 'gpt-4'.`);
            enc = encoding_for_model("gpt-4");
        }
        
        // 簡單計算：將 JSON String 編碼。
        // 精確的計算通常需要遍歷 messages 陣列並加上每則訊息的 overhead，
        // 但對 debug 用途來說，計算 JSON length 已經足夠接近且能反映大小。
        tokenCount = enc.encode(jsonString).length;
        
        // 釋放記憶體 (雖然在 JS 環境通常由 GC 處理，但 tiktoken 建議顯式釋放)
        enc.free();
    } catch (e) {
        console.error("[TokenCalculator] Calculation failed:", e);
        tokenCount = -1;
    }

    return {
        tokenCount,
        charCount: jsonString.length,
        jsonString
    };
};
