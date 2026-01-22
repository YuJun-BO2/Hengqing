import { Message } from 'discord.js';

/**
 * 將 Discord 訊息中的 ID 標記 (<@123>) 轉換為人類可讀的名稱 (@User)
 */
export function resolveMentions(message: Message): string {
  let content = message.content;

  // 1. 處理使用者提及 <@123> or <@!123> -> @Username
  if (message.mentions.users.size > 0) {
    message.mentions.users.forEach((user, id) => {
      const regex = new RegExp(`<@!?${id}>`, 'g');
      content = content.replace(regex, `@${user.username}`);
    });
  }

  // 2. 處理頻道提及 <#123> -> #channel-name
  if (message.mentions.channels.size > 0) {
    message.mentions.channels.forEach((channel: any, id) => {
      const regex = new RegExp(`<#${id}>`, 'g');
      content = content.replace(regex, `#${channel.name}`);
    });
  }

  // 3. 處理身分組提及 <@&123> -> @RoleName
  if (message.mentions.roles.size > 0) {
    message.mentions.roles.forEach((role, id) => {
      const regex = new RegExp(`<@&${id}>`, 'g');
      content = content.replace(regex, `@${role.name}`);
    });
  }

  return content;
}