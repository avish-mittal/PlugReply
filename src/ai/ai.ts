// AI API Request Handler for PlugReply

export interface AISettings {
  apiProvider: 'gemini' | 'claude' | 'openai' | 'openrouter';
  apiKey: string;
  customEndpoint?: string;
  customModel?: string;
}

const SYSTEM_PROMPT = `You are an expert conversation assistant.
Your job is to write exactly ONE message the user should send next.

Rules:
* Return only the message.
* No explanations.
* No options.
* No emojis.
* No quotation marks.
* Match the tone, humor, vocabulary, and texting style of the conversation.
* Sound like a real human, not AI.
* Keep it concise and natural.
* Never use generic or overused flirting lines.
* If playful flirting fits the conversation, make it subtle and effortless.
* If flirting doesn't fit, don't force it.
* Prioritize authenticity over cleverness.`;

/**
 * Strips out emojis, quotes, labels, bullet points, and markdown
 */
export function cleanReply(text: string): string {
  if (!text || !text.trim()) {
    throw new Error('API returned an empty response.');
  }

  let cleaned = text.trim();

  // Remove starting/ending quotes (including curly and smart quotes)
  cleaned = cleaned.replace(/^['"“‘](.*)['"”’]$/, '$1');

  // Remove prefixes like "Reply:" or "Response:"
  cleaned = cleaned.replace(/^(reply|suggested reply|response|ai|plugreply|message):\s*/i, '');

  // Remove markdown styling
  cleaned = cleaned.replace(/[*_`#]/g, '');

  // Remove bullet points
  cleaned = cleaned.replace(/^[\s*•+-]+/g, '');

  // Remove emojis using a robust Unicode regex
  cleaned = cleaned.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2600}-\u{27BF}]/gu, '');

  // Trim extra spaces and final quotes
  cleaned = cleaned.trim().replace(/^['"“‘]+|['"”’]+$/g, '');

  if (!cleaned) {
    throw new Error(`Suggested reply is empty after formatting. Raw response: "${text}"`);
  }

  return cleaned;
}

export async function generateReply(text: string, settings: AISettings): Promise<string> {
  const { apiProvider, apiKey, customEndpoint, customModel } = settings;

  if (!apiKey) {
    throw new Error('API Key is missing. Please configure it in Settings.');
  }

  const promptMessage = `Here is the conversation text extracted from the screenshot. Generate the next message I should send:
---
${text}
---`;

  try {
    switch (apiProvider) {
      case 'gemini': {
        const model = customModel || 'gemini-3.5-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: promptMessage }],
              },
            ],
            systemInstruction: {
              parts: [{ text: SYSTEM_PROMPT }],
            },
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 2048,
            },
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Gemini API returned status ${response.status}`);
        }

        const data = await response.json();
        
        if (data.error) {
          throw new Error(data.error.message || 'Gemini API returned an error.');
        }

        if (!data.candidates || data.candidates.length === 0) {
          throw new Error('Gemini API returned no candidates. The prompt may have been filtered or blocked.');
        }

        const candidate = data.candidates[0];
        if (candidate.finishReason && candidate.finishReason !== 'STOP') {
          throw new Error(`Generation stopped. Reason: ${candidate.finishReason}`);
        }

        const rawText = candidate.content?.parts?.[0]?.text || '';
        if (!rawText.trim()) {
          throw new Error('Gemini API returned an empty response.');
        }

        return cleanReply(rawText);
      }

      case 'claude': {
        const model = customModel || 'claude-3-5-sonnet-20241022';
        const url = 'https://api.anthropic.com/v1/messages';
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: model,
            max_tokens: 150,
            system: SYSTEM_PROMPT,
            messages: [
              {
                role: 'user',
                content: promptMessage,
              },
            ],
            temperature: 0.7,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Claude API returned status ${response.status}`);
        }

        const data = await response.json();
        const rawText = data.content?.[0]?.text || '';
        return cleanReply(rawText);
      }

      case 'openai': {
        const model = customModel || 'gpt-4o-mini';
        const url = customEndpoint || 'https://api.openai.com/v1/chat/completions';
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: model,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: promptMessage },
            ],
            temperature: 0.7,
            max_tokens: 150,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `OpenAI API returned status ${response.status}`);
        }

        const data = await response.json();
        const rawText = data.choices?.[0]?.message?.content || '';
        return cleanReply(rawText);
      }

      case 'openrouter': {
        const model = customModel || 'google/gemini-2.5-flash';
        const url = 'https://openrouter.ai/api/v1/chat/completions';
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://github.com/plugreply/chrome-extension',
            'X-Title': 'PlugReply Extension',
          },
          body: JSON.stringify({
            model: model,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: promptMessage },
            ],
            temperature: 0.7,
            max_tokens: 150,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `OpenRouter API returned status ${response.status}`);
        }

        const data = await response.json();
        const rawText = data.choices?.[0]?.message?.content || '';
        return cleanReply(rawText);
      }

      default:
        throw new Error('Unsupported AI Provider.');
    }
  } catch (err: any) {
    console.error('generateReply error:', err);
    throw new Error(err.message || 'Error occurred while contacting the AI API.');
  }
}
