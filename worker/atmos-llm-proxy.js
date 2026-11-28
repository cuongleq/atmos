/**
 * ATMOS Cloud LLM Proxy (Cloudflare Worker — Miễn phí 100.000 req/ngày)
 * -------------------------------------------------------------------
 * Mục đích: Gọi mô hình ngôn ngữ lớn đám mây (Gemini / OpenAI-compatible)
 * mà KHÔNG bao giờ lưu hoặc để lộ API Key trong mã nguồn hay trình duyệt người dùng.
 *
 * Triển khai nhanh trên Cloudflare Workers:
 * 1. Tạo Worker mới trên Cloudflare Dashboard và dán tệp này.
 * 2. Vào Settings -> Variables and Secrets, thêm Secret:
 *    - GEMINI_API_KEY (hoặc OPENAI_API_KEY)
 *    - ALLOWED_ORIGIN = https://cuongleq.github.io
 * 3. Sao chép URL Worker (vd: https://atmos-llm.yourname.workers.dev)
 *    dán vào mục "URL Cloud Worker Proxy" trong ⚙️ Trợ lý AI ATMOS.
 */

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || 'https://cuongleq.github.io';
    const origin = request.headers.get('Origin') || '';
    const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
    const corsOrigin = (origin === allowedOrigin || isLocalhost || allowedOrigin === '*') ? origin : allowedOrigin;

    const corsHeaders = {
      'Access-Control-Allow-Origin': corsOrigin || allowedOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    if (origin && origin !== allowedOrigin && !isLocalhost && allowedOrigin !== '*') {
      return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    try {
      const payload = await request.json();
      const query = String(payload?.query || '').trim();
      const systemPrompt = String(payload?.systemPrompt || '').trim();
      const history = Array.isArray(payload?.history) ? payload.history.slice(-6) : [];

      if (!query) {
        return new Response(JSON.stringify({ error: 'Empty query' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
        });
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
          return new Response(JSON.stringify({ error: data?.error?.message || `Upstream HTTP ${upstream.status}` }), {
            status: 502,
            headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
          });
        }
        return new Response(JSON.stringify({ text, model }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
        });
      }

      if (env.OPENAI_API_KEY) {
        const base = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
        const model = env.OPENAI_MODEL || 'gpt-4o-mini';
        const messages = [{ role: 'system', content: systemPrompt }];
        for (const turn of history) {
          if (turn?.user) messages.push({ role: 'user', content: String(turn.user).slice(0, 600) });
          if (turn?.bot) messages.push({ role: 'assistant', content: String(turn.bot).slice(0, 1200) });
        }
        messages.push({ role: 'user', content: query });

        const upstream = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({ model, messages, temperature: 0.35, max_tokens: 1024 }),
        });

        const data = await upstream.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (!upstream.ok || !text) {
          return new Response(JSON.stringify({ error: data?.error?.message || `Upstream HTTP ${upstream.status}` }), {
            status: 502,
            headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
          });
        }
        return new Response(JSON.stringify({ text, model }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
        });
      }

      return new Response(JSON.stringify({ error: 'Worker missing GEMINI_API_KEY or OPENAI_API_KEY secret' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: String(err?.message || err) }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
  },
};
