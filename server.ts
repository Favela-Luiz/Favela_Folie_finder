import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  performFilmMatchSearch,
  performFilmSearch,
  performRalSearch,
} from './server/research.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Keine persistente Speicherung, keine Anfrage-Logs mit Suchbegriffen.
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      persistence: 'none',
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.post('/api/search', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query || query.length > 140) {
      res.status(400).json({
        error: 'Bitte einen gültigen Suchbegriff (1 bis 140 Zeichen) eingeben.',
      });
      return;
    }

    const result = await performFilmSearch(query);
    res.json(result);
  });

  app.post('/api/ral-search', async (req, res) => {
    const ralQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!ralQuery || ralQuery.length > 80) {
      res.status(400).json({
        error: 'Bitte eine gültige RAL-Nummer oder einen RAL-Farbnamen eingeben.',
      });
      return;
    }

    const result = await performRalSearch(ralQuery);
    res.json(result);
  });

  app.post('/api/film-match', async (req, res) => {
    const brand = typeof req.body?.brand === 'string' ? req.body.brand.trim() : '';
    const productName =
      typeof req.body?.productName === 'string' ? req.body.productName.trim() : '';
    const colorCode =
      typeof req.body?.colorCode === 'string' ? req.body.colorCode.trim() : null;
    const colorName =
      typeof req.body?.colorName === 'string' ? req.body.colorName.trim() : null;
    const finish = typeof req.body?.finish === 'string' ? req.body.finish.trim() : null;

    if (!brand || !productName) {
      res.status(400).json({
        error: 'Für den Herstellervergleich werden mindestens Marke und Produktname benötigt.',
      });
      return;
    }

    const result = await performFilmMatchSearch({
      brand,
      productName,
      colorCode,
      colorName,
      finish,
    });
    res.json(result);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build-Verzeichnis dist nicht gefunden.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FAVELA INDUSTRIES FILM FINDER aktiv auf Port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Serverstart fehlgeschlagen:', err);
  process.exit(1);
});
