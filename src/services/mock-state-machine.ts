export class StateMachine {
  /**
   * 模擬從狀態機獲取當下的指示
   * @param userId 使用者 ID (未來可用來區分不同玩家的狀態)
   */
  public getSystemInstruction(userId: string): string {
    // TODO: 未來這裡會連接資料庫或狀態管理邏輯
    console.log(`[StateMachine] Fetching state for user: ${userId}`);
    
    // 目前回傳固定的假指示
    return `
      debug:false
    `.trim();
  }
}

// 請在回答的最後加上 "(From State Machine)" 字樣以證明邏輯運作正常。