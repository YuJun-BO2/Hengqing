# Hengqing Discord Bot

這是一個使用 TypeScript 構建的 Discord 機器人專案，整合了大型語言模型 (LLMs) 以提供互動式回應。支援 xAI (Grok) 和 OpenAI 作為後端提供者。

## 功能特性

- 使用 `discord.js` 進行 Discord 整合。
- 支援多種 LLM 提供者 (xAI 和 OpenAI)。
- 可透過文字檔案設定 AI 人格。
- 對話歷史紀錄管理。
- 訊息 Token 計算工具。
- 支援 Docker 以方便部署。
- 提供指令以 JSON 格式獲取聊天紀錄。

## 前置需求

- Node.js (推薦最新的 LTS 版本)
- npm 或 yarn
- Discord Bot Token
- xAI 或 OpenAI 的 API Key (取決於設定)

## 安裝說明

1. 複製 (Clone) 此儲存庫。
2. 安裝依賴套件：

```bash
npm install
```

3. 在根目錄建立 `.env` 檔案，並參考以下範本填寫：

```env
# Discord Bot Token
DISCORD_TOKEN=你的_discord_bot_token

# xAI (Grok) API Key
XAI_API_KEY=你的_xai_api_key

# OpenAI API Key
OPENAI_API_KEY=你的_openai_api_key
```

## 設定

機器人的行為與 AI 設定可在 `config.json` 中配置。以下是各項設定的詳細說明：

### AI 通用設定 (`ai`)

- **provider**: 指定 AI 後端提供者。
  - 可選值: `"xai"` (Grok) 或 `"openai"` (GPT)。
- **botName**: 機器人的名稱。
  - 用途: 在 System Prompt 中標識機器人身分，讓 AI 知曉自身角色。
- **temperature**: AI 的創造力與隨機性設定。
  - 範圍: `0.0` 到 `2.0`。
  - 說明: 較高的數值 (如 1.0) 會讓回應更具創意；較低的數值 (如 0.2) 會讓回應更專注與確定。
- **maxTokens**: 單次回應允許的最大 Token 數量。
  - 說明: 避免 AI 產出過長的回應或消耗過多資源。
- **historyLimit**: 包含在上下文 (Context) 中的過去訊息數量。
  - 說明: 決定了機器人能「記得」多久前的對話內容。
- **visionLookback**: 視覺/圖片回顧數量。
  - 說明: 如果支援視覺模型，這決定了 AI 能查看並理解最近多少張圖片。
- **enablePayloadPreview**: 是否啟用 Payload 預覽。
  - 用途: 除錯用。若設為 `true`，會在 Console 顯示將傳送給 API 的完整 JSON 內容。
- **defaultSystemPrompt**: 預設系統提示詞。
  - 說明: 當 `personality.txt` 讀取失敗時的備用提示詞，確保機器人仍有基本指示。

### 模型專屬設定

- **xai**: xAI (Grok) 的相關設定。
  - `modelName`: 使用的模型名稱 (例如 `grok-beta`)。
  - `baseURL`: API 基礎網址。
- **openai**: OpenAI 的相關設定。
  - `modelName`: 使用的模型名稱 (例如 `gpt-4`)。
  - `baseURL`: API 基礎網址。

機器人的人格定義在 `personality.txt` 檔案中。你可以編輯此檔案來改變機器人的行為與回應方式。

### 進階設定 (System Rules)

你也可以在 `src/services/llm-service.ts` 中的 `preparePayload` 方法內，根據你的需求自行修改 **System Rules** (System Prompt)。這包含了：
- JSON 回應格式的定義 (Schema)。
- 對於 Mention (標記) 的處理邏輯。
- 對話字數的限制與截斷規則。
- 其他針對 AI 行為的細部約束。

預設的邏輯包含強制 JSON 輸出、處理 Discord 訊息長度限制，以及正確識別使用者 ID 等功能。

## 執行應用程式


### 本地開發

若要在本地建置並啟動機器人：

```bash
npm run build
npm start
```

### Docker 部署

本專案包含 Docker 設定，支援容器化部署。

1. 確保已安裝 Docker 和 Docker Compose。
2. 啟動容器：

```bash
docker-compose up -d
# 或
docker compose up -d
```

> **注意**：當你執行 `docker-compose up` 時，Docker 會自動參考 `Dockerfile` 進行建置 (build)。你不需要手動執行額外的 build 指令。

Docker 容器會掛載設定檔 (`config.json`, `personality.txt`, `.env`) 和 `data` 目錄，允許你在不重啟容器的情況下直接修改設定和資料。

## 指令

- `!fetch`: 獲取最近的聊天紀錄並以 JSON 檔案附件形式傳送。

## 專案結構

- `src/`: 原始碼檔案。
  - `config.ts`: 設定載入器。
  - `index.ts`: 主要進入點與機器人邏輯。
  - `services/`: LLM、歷史紀錄與狀態管理的商業邏輯。
  - `utils/`: Token 計算、訊息格式化等工具函式。
  - `interfaces/`: TypeScript 定義檔。
- `config.json`: 執行時設定。
- `personality.txt`: 系統提示詞/人格定義。
- `docker-compose.yml`: Docker 服務設定。
- `Dockerfile`: 容器映像檔定義。

## 授權

本專案採用 [MIT License](LICENSE) 授權。