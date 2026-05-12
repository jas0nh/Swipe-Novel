import { execFileSync } from 'node:child_process';
import os from 'node:os';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

type ProviderName = 'gemini' | 'ark';

type LlmRole = 'user' | 'assistant' | 'system';

interface RouteMessage {
  role: LlmRole;
  content: string;
}

interface LlmRouteRequest {
  messages?: RouteMessage[];
  prompt?: string;
  system?: string;
  model?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
}

interface RouteResult {
  provider: ProviderName;
  model: string;
  text: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
  raw: unknown;
}

type MiddlewareHandler = (
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
) => Promise<void> | void;

interface MiddlewareServer {
  middlewares: {
    use(handler: MiddlewareHandler): void;
  };
}

interface ProviderConfig {
  defaultModel: string;
  baseUrl: string;
  keychainService: string;
}

const providerConfigs: Record<ProviderName, ProviderConfig> = {
  gemini: {
    defaultModel: 'gemini-3-flash-preview',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keychainService:
      process.env.GEMINI_KEYCHAIN_SERVICE ?? 'universal/google/gemini_api_key'
  },
  ark: {
    defaultModel: 'kimi-k2-250905',
    baseUrl:
      process.env.ARK_BASE_URL ??
      process.env.ANTHROPIC_BASE_URL ??
      'https://ark.cn-beijing.volces.com/api/compatible',
    keychainService:
      process.env.ARK_KEYCHAIN_SERVICE ??
      process.env.ANTHROPIC_KEYCHAIN_SERVICE ??
      'universal/anthropic/api_key'
  }
};

const keychainSecretCache = new Map<string, string>();
const keychainAccountName = process.env.KEYCHAIN_ACCOUNT_NAME ?? os.userInfo().username;

function joinUrl(baseUrl: string, path: string) {
  return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

function readKeychainSecret(serviceName: string) {
  const cached = keychainSecretCache.get(serviceName);
  if (cached) {
    return cached;
  }

  const secret = execFileSync(
    'security',
    ['find-generic-password', '-a', keychainAccountName, '-s', serviceName, '-w'],
    {
      encoding: 'utf8'
    }
  ).trim();

  if (!secret) {
    throw new Error(`Keychain secret for ${serviceName} was empty.`);
  }

  keychainSecretCache.set(serviceName, secret);
  return secret;
}

async function readJsonBody(req: IncomingMessage): Promise<LlmRouteRequest> {
  const chunks: Buffer[] = [];

  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    return {};
  }

  return JSON.parse(raw) as LlmRouteRequest;
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: unknown
) {
  res.statusCode = statusCode;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function getRequestText(body: LlmRouteRequest) {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const textMessages = messages.filter(
    (message) => typeof message?.content === 'string' && message.content.trim()
  );

  if (textMessages.length > 0) {
    return { messages: textMessages, system: body.system?.trim() ?? '' };
  }

  const prompt = body.prompt?.trim();
  if (prompt) {
    return {
      messages: [{ role: 'user' as const, content: prompt }],
      system: body.system?.trim() ?? ''
    };
  }

  throw new Error('Request body must include `messages` or `prompt`.');
}

function resolveRoutePath(url: string | undefined) {
  if (!url) {
    return null;
  }

  const pathname = new URL(url, 'http://localhost').pathname;
  if (pathname === '/api/gemini') {
    return 'gemini' as const;
  }

  if (pathname === '/api/ark') {
    return 'ark' as const;
  }

  return null;
}

function formatGeminiMessages(messages: RouteMessage[]) {
  return messages.map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: message.content }]
  }));
}

async function callGemini(body: LlmRouteRequest): Promise<RouteResult> {
  const provider = providerConfigs.gemini;
  const requestText = getRequestText(body);
  const model = body.model?.trim() || provider.defaultModel;
  const apiKey = readKeychainSecret(provider.keychainService);

  const response = await fetch(
    joinUrl(provider.baseUrl, `models/${encodeURIComponent(model)}:generateContent`),
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        ...(requestText.system
          ? {
              systemInstruction: {
                parts: [{ text: requestText.system }]
              }
            }
          : {}),
        contents: formatGeminiMessages(requestText.messages),
        generationConfig: {
          temperature: body.temperature ?? 0.5,
          topP: body.topP ?? 0.95,
          maxOutputTokens: body.maxTokens ?? 2048
        }
      })
    }
  );

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      `Gemini request failed (${response.status} ${response.statusText}): ${JSON.stringify(payload)}`
    );
  }

  const text = (payload?.candidates?.[0]?.content?.parts ?? [])
    .map((part: { text?: string }) => part.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Gemini response did not include any text.');
  }

  return {
    provider: 'gemini',
    model: payload?.modelVersion ?? payload?.model ?? model,
    text,
    usage: payload?.usageMetadata
      ? {
          inputTokens: payload.usageMetadata.promptTokenCount,
          outputTokens: payload.usageMetadata.candidatesTokenCount
        }
      : undefined,
    raw: payload
  };
}

async function callArk(body: LlmRouteRequest): Promise<RouteResult> {
  const provider = providerConfigs.ark;
  const requestText = getRequestText(body);
  const model = body.model?.trim() || provider.defaultModel;
  const apiKey = readKeychainSecret(provider.keychainService);

  const response = await fetch(joinUrl(provider.baseUrl, 'v1/messages'), {
    method: 'POST',
    headers: {
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'x-api-key': apiKey
    },
    body: JSON.stringify({
      model,
      max_tokens: body.maxTokens ?? 2048,
      temperature: body.temperature ?? 0.5,
      top_p: body.topP ?? 0.95,
      ...(requestText.system ? { system: requestText.system } : {}),
      messages: requestText.messages
    })
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      `Ark request failed (${response.status} ${response.statusText}): ${JSON.stringify(payload)}`
    );
  }

  const text = (payload?.content ?? [])
    .filter((part: { type?: string; text?: string }) => part.type === 'text')
    .map((part: { text?: string }) => part.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Ark response did not include any text.');
  }

  return {
    provider: 'ark',
    model: payload?.model ?? model,
    text,
    usage: payload?.usage
      ? {
          inputTokens: payload.usage.input_tokens,
          outputTokens: payload.usage.output_tokens
        }
      : undefined,
    raw: payload
  };
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  provider: ProviderName
) {
  try {
    if (req.method !== 'POST') {
      sendJson(res, 405, {
        error: 'Method not allowed',
        message: 'Use POST for this route.'
      });
      return;
    }

    const body = await readJsonBody(req);
    const result = provider === 'gemini' ? await callGemini(body) : await callArk(body);

    sendJson(res, 200, result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    sendJson(res, 500, {
      error: 'Route failed',
      message
    });
  }
}

function createMiddleware() {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const provider = resolveRoutePath(req.url);
    if (!provider) {
      next();
      return;
    }

    await handleRequest(req, res, provider);
  };
}

function registerRoutes(server: MiddlewareServer) {
  server.middlewares.use(createMiddleware());
}

export function llmRoutePlugin(): Plugin {
  return {
    name: 'swipe-novel-llm-routes',
    configureServer(server) {
      registerRoutes(server);
    },
    configurePreviewServer(server) {
      registerRoutes(server);
    }
  };
}
