# Synca Configuration & Deployment

## Environment Configuration

### Required Environment Variables
```bash
# WhatsApp Provider Selection
WHATSAPP_PROVIDER=cloudapi  # or 'baileys'

# WhatsApp Cloud API (if using cloudapi)
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_WEBHOOK_VERIFY_TOKEN=your_verify_token

# AI Service (optional)
OPENAI_API_KEY=your_openai_key
# OR
GEMINI_API_KEY=your_gemini_key

# Bot Configuration
BOT_NAME=Synca
REQUIRE_MENTION_IN_GROUPS=false
LOG_LEVEL=info

# Rate Limiting
USER_RATE_LIMIT=10          # commands per minute per user
CHAT_RATE_LIMIT=20          # commands per minute per chat
GLOBAL_RATE_LIMIT=1000      # commands per minute globally

# Server Configuration
PORT=3000
WEBHOOK_PATH=/webhook
```

### Configuration Object
```javascript
// config/index.js
module.exports = {
  whatsapp: {
    provider: process.env.WHATSAPP_PROVIDER || 'cloudapi',
    cloudAPI: {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
    }
  },
  
  bot: {
    name: process.env.BOT_NAME || 'Synca',
    requireMentionInGroups: process.env.REQUIRE_MENTION_IN_GROUPS === 'true'
  },
  
  ai: {
    provider: process.env.AI_PROVIDER || 'openai',
    openai: {
      apiKey: process.env.OPENAI_API_KEY
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY
    }
  },
  
  rateLimiting: {
    userLimit: parseInt(process.env.USER_RATE_LIMIT) || 10,
    chatLimit: parseInt(process.env.CHAT_RATE_LIMIT) || 20,
    globalLimit: parseInt(process.env.GLOBAL_RATE_LIMIT) || 1000
  },
  
  server: {
    port: parseInt(process.env.PORT) || 3000,
    webhookPath: process.env.WEBHOOK_PATH || '/webhook'
  }
};
```

## Deployment Architecture

### Production Deployment (Recommended)
```
Internet → Load Balancer → Synca Instance(s) → WhatsApp Cloud API
                       ↓
                   Redis (Rate Limiting)
                       ↓
                   Database (Optional Logging)
```

### Development Deployment
```
ngrok → Local Synca Instance → WhatsApp Cloud API
```

## Webhook Setup (Cloud API)

### Express Webhook Handler
```javascript
// webhook/cloudAPI.js
const express = require('express');
const crypto = require('crypto');

class CloudAPIWebhook {
  constructor(messageProcessor, config) {
    this.processor = messageProcessor;
    this.config = config;
    this.app = express();
    this.setupRoutes();
  }

  setupRoutes() {
    // Webhook verification
    this.app.get('/webhook', (req, res) => {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      if (mode === 'subscribe' && token === this.config.webhookVerifyToken) {
        res.status(200).send(challenge);
      } else {
        res.status(403).send('Forbidden');
      }
    });

    // Message handling
    this.app.post('/webhook', express.json(), async (req, res) => {
      try {
        await this.processor.processMessage(req.body);
        res.status(200).send('OK');
      } catch (error) {
        logger.error('Webhook processing failed:', error);
        res.status(500).send('Error');
      }
    });
  }

  start() {
    this.app.listen(this.config.port, () => {
      logger.info(`Webhook server running on port ${this.config.port}`);
    });
  }
}
```

## Monitoring & Logging

### Structured Logging
```javascript
// utils/logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

module.exports = logger;
```

### Key Metrics to Monitor
- Message processing rate
- Command success/failure rates
- Response times
- Rate limit hits
- AI service availability
- Memory and CPU usage

## Security Checklist

### Production Security
- [ ] Environment variables secured
- [ ] Webhook signature validation enabled
- [ ] Rate limiting implemented
- [ ] Input validation on all payloads
- [ ] Error messages don't expose internals
- [ ] Logging excludes sensitive data
- [ ] HTTPS enforced for webhooks
- [ ] Regular dependency updates

### Webhook Signature Validation
```javascript
function validateWebhookSignature(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}
```

## Scaling Considerations

### Horizontal Scaling
- Stateless design allows multiple instances
- Use Redis for shared rate limiting
- Load balancer distributes webhook requests
- Database for persistent state (if needed)

### Performance Optimization
- Connection pooling for external APIs
- Response caching for static commands
- Async processing for heavy operations
- Circuit breakers for external services

## Deployment Scripts

### Docker Configuration
```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY src/ ./src/
COPY config/ ./config/

EXPOSE 3000
CMD ["node", "src/app.js"]
```

### Health Check Endpoint
```javascript
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});
```

This configuration ensures Synca can be deployed reliably in both development and production environments while maintaining security and performance standards.