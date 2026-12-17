# AccessCart Backend

## Setup
```
cd backend
npm install
cp .env.example .env
npm run dev    # http://localhost:4000
npm run build && npm start
npm test
```

## Env
See `.env.example`. All integrations degrade to mock when keys absent. `LLM_PROVIDER=mock` by default.

## API
- GET /api/health, /api/health/ready, /api/health/integrations
- GET /api/products, /api/products/search, /api/products/categories, /api/products/filters, /api/products/:id
- POST /api/products/compare { productIds: string[2..6] }
- POST /api/assistant/chat { text, language, accessibilityPreferences?, explicitComparison? }
- POST /api/translation/translate { text, sourceLanguage, targetLanguage }
- POST /api/speech/transcribe (multipart audio) / POST /api/speech/synthesize { text }
- POST /api/cart { productId, quantity, sessionId? } / GET /api/cart/:sessionId / PATCH /api/cart/:sessionId/items/:itemId / DELETE ... / POST /api/cart/:sessionId/preview
- POST /api/orders/simulate { sessionId, confirm:true }
- GET /api/openapi.json

## Sample catalogue
`data/sample-products.json` — 12 products labelled isSampleData:true, source:sample-catalogue. No real prices/stock invented beyond demo.

## Security
helmet, cors (FRONTEND_ORIGIN), rate-limit on assistant/speech/translation, zod validation, no secrets in responses/logs, server-computed totals.

## Known limitations
- Bhashini/AnuvaadHub/LLM are mock adapters until real credentials + docs provided. `GET /api/health/integrations` reports status.
- No persistent DB — in-memory cart loses data on restart; replace via DATABASE_URL integration.
