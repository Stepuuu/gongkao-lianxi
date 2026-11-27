export function readModelConfig(env) {
  const key = env.REVIEW_API_KEY?.trim(),
    model = env.REVIEW_MODEL?.trim();
  const protocol = env.REVIEW_PROTOCOL || 'openai';
  if (!key || !model || !['openai', 'anthropic'].includes(protocol)) return null;
  try {
    const base = new URL(env.REVIEW_BASE_URL);
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname);
    if (base.protocol !== 'https:' && !(local && base.protocol === 'http:')) return null;
    if (base.username || base.password || base.search || base.hash) return null;
    const prefix = base.pathname.replace(/\/+$/, '');
    base.pathname =
      (prefix.endsWith('/v1') ? prefix : prefix + '/v1') +
      (protocol === 'anthropic' ? '/messages' : '/chat/completions');
    return { key, model, protocol, authMode: env.REVIEW_AUTH_MODE || 'bearer', url: base.href };
  } catch {
    return null;
  }
}

export async function requestModelJson(config, rules, context, timeoutMs, maxBytes = 192 * 1024) {
  const anthropic = config.protocol === 'anthropic';
  const headers = { 'Content-Type': 'application/json' };
  if (anthropic && config.authMode === 'api-key') headers['x-api-key'] = config.key;
  else headers.Authorization = 'Bearer ' + config.key;
  if (anthropic) headers['anthropic-version'] = '2023-06-01';
  const messages = [{ role: 'user', content: context }];
  const payload = anthropic
    ? { model: config.model, system: rules, max_tokens: 5000, messages }
    : {
        model: config.model,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: rules }, ...messages],
      };
  const controller = new AbortController();
  let timer, reader;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('model request timed out'));
      controller.abort();
      reader?.cancel().catch(() => {});
    }, timeoutMs);
  });
  try {
    const response = await Promise.race([deadline, fetch(config.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
      redirect: 'error',
    })]);
    if (!response.ok || !response.body)
      throw new Error('model provider unavailable (' + response.status + ')');
    let size = 0;
    const chunks = [];
    reader = response.body.getReader();
    while (true) {
      const {done, value:chunk} = await Promise.race([reader.read(), deadline]);
      if (done) break;
      size += chunk.length;
      if (size > maxBytes) throw new Error('model response too large');
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const raw = anthropic
      ? body.content
          ?.filter((b) => b.type === 'text')
          .map((b) => b.text)
          .join('')
      : body.choices?.[0]?.message?.content;
    if (typeof raw !== 'string') throw new Error('missing model text');
    const json = raw.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i, '$1');
    return JSON.parse(json);
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
