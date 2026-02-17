import { HumanMessage, SystemMessage } from '@langchain/core/messages';

/**
 * LangChain メッセージ形式で会話を組み立てる
 */
export const createLangChainMessages = (prompt: string, systemPrompt?: string) => {
  return [
    ...(systemPrompt ? [new SystemMessage(systemPrompt)] : []),
    new HumanMessage(prompt),
  ];
};
