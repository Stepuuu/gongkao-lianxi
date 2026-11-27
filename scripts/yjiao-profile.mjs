import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export async function yjiaoEnvironment(profile = 'yjiao-ds', path = join(homedir(), '.models.json')) {
  if (!['yjiao-ds', 'yjiao-glm'].includes(profile)) throw Error('请选择 yjiao-ds 或 yjiao-glm');
  let config;
  try {
    config = JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw Error('无法读取 CC Switch 的本机模型目录');
  }
  const e = config?.models?.[profile]?.env;
  if (!e?.ANTHROPIC_BASE_URL || !(e.ANTHROPIC_AUTH_TOKEN || e.ANTHROPIC_API_KEY) || !e.ANTHROPIC_MODEL)
    throw Error('指定的 yjiao 配置缺少接口、模型或认证信息');
  const endpoint = new URL(e.ANTHROPIC_BASE_URL);
  if (
    endpoint.protocol !== 'https:' ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  )
    throw Error('yjiao 接口地址格式有误');
  return {
    REVIEW_PROTOCOL: 'anthropic',
    REVIEW_BASE_URL: endpoint.href.replace(/\/$/, ''),
    REVIEW_MODEL: e.ANTHROPIC_MODEL.replace(/\[1m\]$/i, ''),
    REVIEW_AUTH_MODE: e.ANTHROPIC_AUTH_TOKEN ? 'bearer' : 'api-key',
    REVIEW_API_KEY: e.ANTHROPIC_AUTH_TOKEN || e.ANTHROPIC_API_KEY,
  };
}
