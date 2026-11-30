/**
 * ATMOS Cloud AI Worker (Cloudflare Workers AI Online + Optional Proxy Fallback)
 * -------------------------------------------------------------------------------
 * Chạy mặc định trực tuyến trên GPU đám mây Cloudflare Workers AI (0-key, không tải về máy):
 * - Mô hình chính: @cf/qwen/qwen3.8-27b (Alibaba Qwen 27B)
 * - Dự phòng đám mây: @cf/meta/llama-3.3-70b-instruct-fp8-fast
 * - Nếu Secret DASHSCOPE_API_KEY / OPENROUTER_API_KEY được cấu hình thêm, Worker sẽ
 *   hỗ trợ cả Qwen 3.5 Plus/Flash khi người dùng chọn hoặc làm nguồn ngoài.
 */

const CF_AI_MODELS = {
  'auto': '@cf/qwen/qwen3.8-27b',
  'cf-qwen-27b': '@cf/qwen/qwen3.8-27b',
  'cf-llama-70b': '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  'cf-deepseek-flash': '@cf/deepseek-ai/deepseek-v4.1-flash-1017',
};

const QWEN35_PRESETS = {
  'qwen3.5-plus': { dashscope: 'qwen3.5-plus', openrouter: 'qwen/qwen3.5-plus', openai: 'qwen3.5-plus' },
  'qwen3.5-flash': { dashscope: 'qwen3.5-flash', openrouter: 'qwen/qwen3.5-flash', openai: 'qwen3.5-flash' },
  'qwen3.5-35b-a3b': { dashscope: 'qwen3.5-35b-a3b', openrouter: 'qwen/qwen3.5-35b-a3b', openai: 'qwen3.5-35b-a3b' },
  'qwen3.5-122b-a10b': { dashscope: 'qwen3.5-122b-a10b', openrouter: 'qwen/qwen3.5-122b-a10b', openai: 'qwen3.5-122b-a10b' },
  'qwen3.5-27b': { dashscope: 'qwen3.5-27b', openrouter: 'qwen/qwen3.5-27b', openai: 'qwen3.5-27b' },
  'qwen3.5-9b': { dashscope: 'qwen3.5-9b', openrouter: 'qwen/qwen3.5-9b', openai: 'qwen3.5-9b' },
};

function stripThinkBlocks(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^[\s\S]*?<\/think>/i, '')
    .trim();
}

function extractAiText(aiRes) {
  const raw = aiRes?.choices?.[0]?.message?.content ?? aiRes?.response ?? aiRes?.result?.response ?? '';
  return stripThinkBlocks(raw);
}

function buildChatMessages(systemPrompt, history, query) {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  for (const turn of history) {
    if (turn?.user) messages.push({ role: 'user', content: String(turn.user).slice(0, 600) });
    if (turn?.bot) messages.push({ role: 'assistant', content: String(turn.bot).slice(0, 1200) });
  }
  messages.push({ role: 'user', content: query });
  return messages;
}

export default {
  async fetch(request, env) {
    const allowedList = String(env.ALLOWED_ORIGIN || 'https://atmos-vn.pages.dev,https://cuongleq.github.io')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const primaryOrigin = allowedList[0] || 'https://atmos-vn.pages.dev';
    const origin = request.headers.get('Origin') || '';
    const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
    const isPagesPreview = /^https:\/\/[a-z0-9-]+\.atmos-vn\.pages\.dev$/i.test(origin);
    const isAllowed = allowedList.includes('*') || allowedList.includes(origin) || isLocalhost || isPagesPreview;
    const corsOrigin = (origin && isAllowed) ? origin : primaryOrigin;

    const corsHeaders = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };

    const jsonResp = (obj, status = 200) => new Response(JSON.stringify(obj), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
    });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return jsonResp({ error: 'Method Not Allowed' }, 405);
    }

    if (origin && !isAllowed) {
      return jsonResp({ error: 'Origin not allowed' }, 403);
    }

    try {
      const payload = await request.json();
      const query = String(payload?.query || '').trim();
      const systemPrompt = String(payload?.systemPrompt || '').trim();
      const history = Array.isArray(payload?.history) ? payload.history.slice(-6) : [];
      const rawPreset = String(payload?.modelPreset || '').trim();
      const allowClient = env.ALLOW_CLIENT_MODEL !== '0';
      const preset = (allowClient && QWEN35_PRESETS[rawPreset]) ? QWEN35_PRESETS[rawPreset] : null;

      if (!query) {
        return jsonResp({ error: 'Empty query' }, 400);
      }

      if (env.DASHSCOPE_API_KEY) {
        const base = (env.DASHSCOPE_BASE_URL || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '');
        const model = preset?.dashscope || env.QWEN_MODEL || 'qwen3.5-plus';
        const messages = buildChatMessages(systemPrompt, history, query);
        const upstream = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${env.DASHSCOPE_API_KEY}`,
          },
          body: JSON.stringify({ model, messages, temperature: 0.3, max_tokens: 1024, enable_thinking: false }),
        });
        const data = await upstream.json();
        const text = stripThinkBlocks(data?.choices?.[0]?.message?.content);
        if (!upstream.ok || !text) {
          return jsonResp({ error: data?.error?.message || `Upstream HTTP ${upstream.status}` }, 502);
        }
        return jsonResp({ text, model, provider: 'DashScope Qwen3.5' }, 200);
      }

      if (env.OPENROUTER_API_KEY) {
        const base = (env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/+$/, '');
        const model = preset?.openrouter || env.OPENROUTER_MODEL || 'qwen/qwen3.5-plus';
        const messages = buildChatMessages(systemPrompt, history, query);
        const upstream = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
            'HTTP-Referer': primaryOrigin,
            'X-Title': 'ATMOS Weather AI',
          },
          body: JSON.stringify({ model, messages, temperature: 0.3, max_tokens: 1024 }),
        });
        const data = await upstream.json();
        const text = stripThinkBlocks(data?.choices?.[0]?.message?.content);
        if (!upstream.ok || !text) {
          return jsonResp({ error: data?.error?.message || `Upstream HTTP ${upstream.status}` }, 502);
        }
        return jsonResp({ text, model, provider: 'OpenRouter' }, 200);
      }

      if (env.OPENAI_API_KEY) {
        const base = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
        const model = preset?.openai || env.OPENAI_MODEL || 'qwen3.5-plus';
        const messages = buildChatMessages(systemPrompt, history, query);
        const upstream = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({ model, messages, temperature: 0.3, max_tokens: 1024 }),
        });
        const data = await upstream.json();
        const text = stripThinkBlocks(data?.choices?.[0]?.message?.content);
        if (!upstream.ok || !text) {
          return jsonResp({ error: data?.error?.message || `Upstream HTTP ${upstream.status}` }, 502);
        }
        return jsonResp({ text, model, provider: 'OpenAI-Compatible' }, 200);
      }

      if (env.GEMINI_API_KEY) {
        const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
        const contents = [];
        for (const turn of history) {
          if (turn?.user) contents.push({ role: 'user', parts: [{ text: String(turn.user).slice(0, 600) }] });
          if (turn?.bot) contents.push({ role: 'model', parts: [{ text: String(turn.bot).slice(0, 1200) }] });
        }
        contents.push({ role: 'user', parts: [{ text: query }] });

        const upstream = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: { temperature: 0.35, maxOutputTokens: 1024 },
            }),
          }
        );

        const data = await upstream.json();
        const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
        if (!upstream.ok || !text) {
          return jsonResp({ error: data?.error?.message || `Upstream HTTP ${upstream.status}` }, 502);
        }
        return jsonResp({ text, model, provider: 'Gemini' }, 200);
      }

      if (env.AI) {
        const cfModel = (allowClient && CF_AI_MODELS[rawPreset]) || env.CF_AI_MODEL || '@cf/qwen/qwen3.8-27b';
        const messages = buildChatMessages(systemPrompt, history, query);
        let usedModel = cfModel;
        let text = '';
        let firstErr = '';

        try {
          const aiRes = await env.AI.run(cfModel, {
            messages,
            temperature: 0.25,
            max_completion_tokens: 768,
            ...(cfModel.includes('qwen') ? { chat_template_kwargs: { enable_thinking: false } } : {}),
          });
          text = extractAiText(aiRes);
        } catch (err) {
          firstErr = String(err?.message || err);
        }

        if (!text && cfModel !== '@cf/meta/llama-3.3-70b-instruct-fp8-fast') {
          usedModel = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
          const fallbackRes = await env.AI.run(usedModel, {
            messages,
            temperature: 0.25,
            max_tokens: 768,
          });
          text = extractAiText(fallbackRes);
        }

        if (!text) {
          return jsonResp({ error: firstErr || 'Cloudflare Workers AI returned empty response' }, 502);
        }
        return jsonResp({ text, model: usedModel, provider: 'Cloudflare Workers AI' }, 200);
      }

      return jsonResp({
        error: 'Worker missing AI binding or DASHSCOPE_API_KEY / OPENROUTER_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY',
      }, 500);
    } catch (err) {
      return jsonResp({ error: String(err?.message || err) }, 500);
    }
  },
};
