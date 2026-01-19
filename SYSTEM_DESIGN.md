# Synca WhatsApp Bot - System Design

## System Architecture Overview

Synca follows a layered architecture with clear separation of concerns:

```
WhatsApp Provider Layer (Cloud API / Baileys)
    ↓
Message Processor Layer
    ↓
Command Router Layer
    ↓
Command Handler Layer
    ↓
Response Generator Layer
```

## Message Lifecycle Pipeline

Every incoming message follows this exact sequence:

1. **Message Reception** - WhatsApp provider receives message
2. **Payload Validation** - Verify message structure and authenticity
3. **Content Normalization** - Extract and clean text content
4. **Command Detection** - Check if message is a valid command
5. **Command Routing** - Route to appropriate handler
6. **Response Generation** - Execute command logic and generate response
7. **Response Delivery** - Send response back through WhatsApp provider

### Lifecycle Justification

- **Validation First**: Prevents malformed payloads from crashing the system
- **Normalization**: Ensures consistent text processing regardless of WhatsApp client
- **Command Detection**: Early exit for non-commands reduces processing overhead
- **Isolated Routing**: Keeps command logic modular and testable
- **Controlled Response**: Single exit point ensures consistent response format

## Command Detection Rules

Commands must follow strict format:
- Start with `/` prefix
- First word = command name (case-insensitive)
- Remaining text = arguments (optional)
- Non-command messages are ignored (logged silently)

Examples:
```
/ping                    → command: "ping", args: ""
/help                    → command: "help", args: ""
/ai what is faith        → command: "ai", args: "what is faith"
/time America/New_York   → command: "time", args: "America/New_York"
```

## Command Router Architecture

The router uses a registry pattern to avoid if/else chains:

```javascript
// Command registry - each command is isolated
const commands = new Map([
  ['ping', pingHandler],
  ['help', helpHandler],
  ['ai', aiHandler]
]);

// Router logic
function routeCommand(command, args, context) {
  const handler = commands.get(command.toLowerCase());
  if (!handler) {
    return 'Unknown command. Type /help';
  }
  return handler(args, context);
}
```

### Command Handler Interface

Each handler follows this contract:
```javascript
function commandHandler(args, context) {
  // args: string - remaining text after command
  // context: object - { chatId, isGroup, userId, etc. }
  // returns: string - response text
}
```

## Group vs Private Chat Handling

### Detection Logic
```javascript
function isGroupChat(message) {
  return message.chatId.includes('@g.us'); // WhatsApp group identifier
}
```

### Behavior Differences

**Private Chats:**
- Process all `/command` messages
- No mention requirement

**Group Chats:**
- Process `/command` messages only
- Optional bot mention requirement (configurable)
- Example: `@Synca /ai explain grace`

### Group Message Filtering
```javascript
function shouldProcessGroupMessage(message, botMention) {
  if (!message.text.startsWith('/')) return false;
  
  // If mention required, check for bot mention
  if (config.requireMentionInGroups) {
    return message.text.includes(botMention);
  }
  
  return true;
}
```

## AI Command Isolation

The `/ai` command is completely isolated from core message handling:

```javascript
async function aiHandler(args, context) {
  if (!args.trim()) {
    return 'Please provide a question. Example: /ai what is faith';
  }
  
  try {
    const response = await aiService.generateResponse(args);
    return response || 'Sorry, I could not generate a response.';
  } catch (error) {
    logger.error('AI command failed:', error);
    return 'AI service is temporarily unavailable.';
  }
}
```

### AI Service Interface
```javascript
class AIService {
  async generateResponse(prompt, timeout = 10000) {
    // Isolated AI logic with timeout
    // Returns string response or throws error
  }
}
```

## Security & Stability Design

### Payload Validation
```javascript
function validateMessage(payload) {
  return payload && 
         payload.messages && 
         Array.isArray(payload.messages) &&
         payload.messages.length > 0;
}
```

### Rate Limiting Strategy
- Per user: 10 commands per minute
- Per chat: 20 commands per minute
- Global: 1000 commands per minute

### Error Handling
```javascript
function safeCommandExecution(handler, args, context) {
  try {
    return handler(args, context);
  } catch (error) {
    logger.error('Command execution failed:', error);
    return 'Command failed. Please try again.';
  }
}
```

## WhatsApp Provider Abstraction

```javascript
class WhatsAppProvider {
  async sendMessage(chatId, text) {
    // Abstract interface for both Cloud API and Baileys
  }
  
  async onMessage(callback) {
    // Abstract message listener
  }
}
```

This allows switching between Cloud API and Baileys without changing core logic.

## MVP Scope (Strict Requirements)

The first version implements exactly three commands:

1. **`/ping`** → Returns "Pong"
2. **`/help`** → Returns command list
3. **`/ai <text>`** → Returns AI-generated response

No additional features until MVP is stable and tested.

## Design Decisions & Reasoning

1. **Registry Pattern**: Eliminates switch statements, makes adding commands trivial
2. **Layered Architecture**: Clear separation allows independent testing and modification
3. **Provider Abstraction**: Enables switching WhatsApp connections without core changes
4. **Command Isolation**: Each command is independent, failures don't cascade
5. **Early Exit Strategy**: Non-commands exit immediately, reducing processing load
6. **Strict MVP**: Minimal feature set ensures reliable foundation before expansion