export interface ChatSession { id: string; token: string }
export type ChatRole = 'CUSTOMER' | 'ASSISTANT' | 'STAFF' | 'SYSTEM';
export interface ChatHistoryMessage { id: string; role: ChatRole; content: string; createdAt: string }
export interface ChatHistory { id: string; status: 'AI' | 'NEEDS_HUMAN' | 'HUMAN' | 'CLOSED'; messages: ChatHistoryMessage[] }
export interface ChatDone { messageId: string; status?: ChatHistory['status'] }

export class AssistantApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function readError(response: Response) {
  const payload = await response.json().catch(() => null);
  const message = payload?.message;
  return Array.isArray(message) ? message.join('. ') : message || response.statusText || 'Chat request failed';
}

export async function createChatSession(signal?: AbortSignal): Promise<ChatSession> {
  const response = await fetch('/api/v1/assistant/conversations', { method: 'POST', credentials: 'same-origin', signal });
  if (!response.ok) throw new AssistantApiError(response.status, await readError(response));
  return response.json();
}

export async function getChatHistory(session: ChatSession, signal?: AbortSignal): Promise<ChatHistory> {
  const response = await fetch(`/api/v1/assistant/conversations/${encodeURIComponent(session.id)}`, {
    credentials: 'same-origin', signal, headers: { 'x-chat-token': session.token },
  });
  if (!response.ok) throw new AssistantApiError(response.status, await readError(response));
  return response.json();
}

export async function streamChatReply(
  session: ChatSession,
  content: string,
  onToken: (text: string) => void,
  signal?: AbortSignal,
): Promise<ChatDone> {
  const response = await fetch(`/api/v1/assistant/conversations/${encodeURIComponent(session.id)}/messages`, {
    method: 'POST', credentials: 'same-origin', signal,
    headers: { 'Content-Type': 'application/json', 'x-chat-token': session.token },
    body: JSON.stringify({ content }),
  });
  if (!response.ok) throw new AssistantApiError(response.status, await readError(response));
  if (!response.body) throw new AssistantApiError(0, 'Streaming is not supported by this browser.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done }).replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary >= 0) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const event = block.split('\n').find((line) => line.startsWith('event:'))?.slice(6).trim();
        const data = block.split('\n').filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trim()).join('\n');
        if (data) {
          const payload = JSON.parse(data);
          if (event === 'token' && typeof payload.text === 'string') onToken(payload.text);
          if (event === 'error') throw new AssistantApiError(0, payload.message || 'Chat request failed');
          if (event === 'done') return payload as ChatDone;
        }
        boundary = buffer.indexOf('\n\n');
      }
      if (done) break;
    }
  } finally {
    reader.releaseLock();
  }
  throw new AssistantApiError(0, 'The chat stream ended before a reply was complete.');
}
