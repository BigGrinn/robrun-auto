import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:8765/'); await p.waitForTimeout(500);
await p.screenshot({ path: '/tmp/claude-0/s/804756647568/scratchpad/bg.png' });
await b.close();
