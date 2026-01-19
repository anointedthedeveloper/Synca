# Synca Core Implementation

## File/Module Structure

```
src/
├── core/
│   ├── messageProcessor.js    # Main message pipeline
│   ├── commandRouter.js       # Command routing logic
│   └── validator.js           # Payload validation
├── commands/
│   ├── ping.js               # /ping handler
│   ├── help.js               # /help handler
│   └── ai.js                 # /ai handler
├── providers/
│   ├── whatsappProvider.js   # Abstract provider interface
│   ├── cloudAPI.js           # WhatsApp Cloud API implementation
│   └── baileys.js            # Baileys implementation
├── services/
│   ├── aiService.js          # AI integration
│   └── rateLimiter.js        # Rate limiting logic
└── app.js                    # Main application entry
```

## Core Pseudocode

### Message Processor (messageProcessor.js)
```javascript
class MessageProcessor {
  constructor(whatsappProvider, commandRouter) {
    this.provider = whatsappProvider;
    this.router = commandRouter;
  }

  async processMessage(payload) {
    // 1. Validate payload
    if (!this.validatePayload(payload)) {
      return;
    }

    // 2. Extract message
    const message = this.extractMessage(payload);
    if (!message || !message.text) {
      return;
    }

    // 3. Normalize content
    const normalizedText = message.text.trim();
    
    // 4. Check if command
    if (!normalizedText.startsWith('/')) {
      this.logNonCommand(message);
      return;
    }

    // 5. Check group behavior
    if (message.isGroup && !this.shouldProcessGroupMessage(message)) {
      return;
    }

    // 6. Route command
    const response = await this.router.route(normalizedText, message);
    
    // 7. Send response
    if (response) {
      await this.provider.sendMessage(message.chatId, response);
    }
  }

  validatePayload(payload) {
    return payload && payload.messages && payload.messages.length > 0;
  }

  extractMessage(payload) {
    const msg = payload.messages[0];
    return {
      chatId: msg.from,
      text: msg.text?.body,
      isGroup: msg.from.includes('@g.us'),
      userId: msg.author || msg.from
    };
  }

  shouldProcessGroupMessage(message) {
    if (!message.isGroup) return true;
    
    // Optional: require bot mention in groups
    if (config.requireMentionInGroups) {
      return message.text.includes('@Synca');
    }
    
    return true;
  }

  logNonCommand(message) {
    logger.info('Non-command message received', {
      chatId: message.chatId,
      isGroup: message.isGroup
    });
  }
}
```

### Command Router (commandRouter.js)
```javascript
class CommandRouter {
  constructor() {
    this.commands = new Map();
    this.registerCommands();
  }

  registerCommands() {
    this.commands.set('ping', require('../commands/ping'));
    this.commands.set('help', require('../commands/help'));
    this.commands.set('ai', require('../commands/ai'));
  }

  async route(text, context) {
    // Parse command and arguments
    const [command, ...args] = text.slice(1).split(' ');
    const arguments = args.join(' ');

    // Get handler
    const handler = this.commands.get(command.toLowerCase());
    if (!handler) {
      return 'Unknown command. Type /help for available commands.';
    }

    // Execute with error handling
    try {
      return await handler.execute(arguments, context);
    } catch (error) {
      logger.error('Command execution failed:', error);
      return 'Command failed. Please try again.';
    }
  }

  addCommand(name, handler) {
    this.commands.set(name.toLowerCase(), handler);
  }
}
```

### Example Command Handlers

#### Ping Command (commands/ping.js)
```javascript
module.exports = {
  execute(args, context) {
    return 'Pong';
  }
};
```

#### Help Command (commands/help.js)
```javascript
module.exports = {
  execute(args, context) {
    return `Available commands:
/ping - Test bot responsiveness
/help - Show this help message
/ai <question> - Ask AI a question

Example: /ai what is faith`;
  }
};
```

#### AI Command (commands/ai.js)
```javascript
const aiService = require('../services/aiService');

module.exports = {
  async execute(args, context) {
    if (!args.trim()) {
      return 'Please provide a question. Example: /ai what is faith';
    }

    try {
      const response = await aiService.generateResponse(args);
      return response || 'Sorry, I could not generate a response.';
    } catch (error) {
      logger.error('AI service error:', error);
      return 'AI service is temporarily unavailable. Please try again later.';
    }
  }
};
```

### WhatsApp Provider Interface (providers/whatsappProvider.js)
```javascript
class WhatsAppProvider {
  async sendMessage(chatId, text) {
    throw new Error('sendMessage must be implemented');
  }

  async onMessage(callback) {
    throw new Error('onMessage must be implemented');
  }

  async initialize() {
    throw new Error('initialize must be implemented');
  }
}

module.exports = WhatsAppProvider;
```

### Main Application (app.js)
```javascript
const MessageProcessor = require('./core/messageProcessor');
const CommandRouter = require('./core/commandRouter');
const CloudAPIProvider = require('./providers/cloudAPI');

class SyncaBot {
  constructor() {
    this.provider = new CloudAPIProvider();
    this.router = new CommandRouter();
    this.processor = new MessageProcessor(this.provider, this.router);
  }

  async start() {
    await this.provider.initialize();
    
    this.provider.onMessage(async (payload) => {
      await this.processor.processMessage(payload);
    });

    logger.info('Synca bot started successfully');
  }
}

// Start the bot
const bot = new SyncaBot();
bot.start().catch(error => {
  logger.error('Failed to start bot:', error);
  process.exit(1);
});
```

## Rate Limiting Implementation

```javascript
class RateLimiter {
  constructor() {
    this.userLimits = new Map(); // userId -> { count, resetTime }
    this.chatLimits = new Map(); // chatId -> { count, resetTime }
  }

  isAllowed(userId, chatId) {
    const now = Date.now();
    
    // Check user limit (10 per minute)
    if (!this.checkLimit(this.userLimits, userId, 10, 60000, now)) {
      return false;
    }
    
    // Check chat limit (20 per minute)
    if (!this.checkLimit(this.chatLimits, chatId, 20, 60000, now)) {
      return false;
    }
    
    return true;
  }

  checkLimit(limitMap, key, maxCount, windowMs, now) {
    const limit = limitMap.get(key);
    
    if (!limit || now > limit.resetTime) {
      limitMap.set(key, { count: 1, resetTime: now + windowMs });
      return true;
    }
    
    if (limit.count >= maxCount) {
      return false;
    }
    
    limit.count++;
    return true;
  }
}
```

## Error Handling Strategy

```javascript
// Global error handler
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  // Don't exit - keep bot running
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', promise, 'reason:', reason);
  // Don't exit - keep bot running
});

// Command-level error wrapper
function safeExecute(handler) {
  return async (args, context) => {
    try {
      return await handler.execute(args, context);
    } catch (error) {
      logger.error('Command failed:', error);
      return 'Something went wrong. Please try again.';
    }
  };
}
```

This implementation provides a solid foundation that can be extended while maintaining the core principles of simplicity, reliability, and modularity.