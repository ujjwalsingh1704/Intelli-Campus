import './loadEnv.js';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startEventCallScheduler } from './utils/eventAutomation.js';
import { startClassReminderScheduler } from './utils/classReminderScheduler.js';
import express from 'express';
import https from 'https';
import cors from 'cors';

const PORT = process.env.PORT || 5001;

const proxyApp = express();
proxyApp.use(cors());

proxyApp.all('*', (req, res) => {
  const url = `https://omnidim.io${req.originalUrl}`;

  https.get(url, (proxyRes) => {
    if (proxyRes.statusCode >= 300 && proxyRes.statusCode < 400 && proxyRes.headers.location) {
      let location = proxyRes.headers.location;
      if (location.startsWith('https://omnidim.io')) {
        location = location.replace('https://omnidim.io', 'http://localhost:5005');
      } else if (location.startsWith('/')) {
        location = 'http://localhost:5005' + location;
      }
      res.redirect(proxyRes.statusCode, location);
      return;
    }

    res.statusCode = proxyRes.statusCode;

    const contentType = proxyRes.headers['content-type'];
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }

    const isHtml = contentType && contentType.includes('text/html');

    if (isHtml) {
      let body = '';
      proxyRes.on('data', (chunk) => {
        body += chunk;
      });
      proxyRes.on('end', () => {
        let modified = body;
        
        modified = modified.replace(/http-equiv=["']X-Frame-Options["']/gi, '');
        
        if (modified.includes('<html')) {
          modified = modified.replace(/<html([^>]*class=["'])([^"']*)(["'][^>]*)>/i, '<html$1$2 dark$3>');
          if (!modified.includes('class="dark"') && !modified.includes('dark')) {
            modified = modified.replace(/<html([^>]*)>/i, '<html$1 class="dark">');
          }
        }
        
        const colorSchemeStyle = '<style>:root { color-scheme: dark !important; }</style>';
        if (modified.includes('<head>')) {
          modified = modified.replace('<head>', `<head>\n  ${colorSchemeStyle}`);
        } else {
          modified = colorSchemeStyle + '\n' + modified;
        }

        res.send(modified);
      });
    } else {
      proxyRes.pipe(res);
    }
  }).on('error', (err) => {
    res.status(500).send('Proxy error: ' + err.message);
  });
});

async function start() {
  try {
    await connectDB();
    startEventCallScheduler();
    startClassReminderScheduler();
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}/api`));
    proxyApp.listen(5005, () => console.log(`Iframe proxy running on http://localhost:5005`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
