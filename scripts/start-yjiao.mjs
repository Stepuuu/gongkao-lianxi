import { yjiaoEnvironment } from './yjiao-profile.mjs';
import { createAppServer } from '../server.js';
try {
  const profile = process.argv[2] || 'yjiao-ds';
  const port = Number(process.env.PORT || 4173);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('请输入有效的 PORT');
  const config = await yjiaoEnvironment(profile);
  const server = createAppServer({ env: { ...process.env, ...config }, timeoutMs: 120000 });
  server.once('error', (error) => {
    console.error(
      error.code === 'EADDRINUSE' ? '此端口已被使用，请设置其他 PORT。' : '本地服务无法启动。',
    );
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () =>
    console.log('已加载 ' + profile + '，打开 http://127.0.0.1:' + port + '/#decks'),
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
