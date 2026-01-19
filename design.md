# Synca WhatsApp Bot - Core System Design

## System Architecture Overview

Synca is designed as a modular, provider-agnostic WhatsApp bot backend with a clear separation of concerns. The architecture consists of three main layers:

1. **WhatsApp Provider Layer**: Abstracts connectivity to WhatsApp (Cloud API or Baileys)
2. **Message Processing Layer**: Handles message normalization, validation, command detection, and routing
3. **Command Execution Layer**: Isolated command handlers that generate responses

### High-Level Architecture Diagram (Text Representation)

```
[WhatsApp Provider]
    ↓ (Incoming Webhook/Event)
[Message Listener]
    ↓ (Normalized Message)
[Message Processor]
    ↓ (Command Detection)
[Command Router]
    ↓ (Route to Handler)
[Command Handlers (/ping, /help, /ai)]
    ↓ (Response Text)
[Response Sender]
    ↓ (Send back to WhatsApp)
```

### Key Design Decisions

- **Provider Abstraction**: Use an interface/adapter pattern to support both WhatsApp Cloud API and Baileys without changing core logic
- **Command-First Approach**: Only respond to explicit commands starting with "/", ignoring all other messages to prevent spam
- **Text-Only MVP**: Focus on plain text responses for simplicity and reliability
- **Modular Commands**: Each command is an isolated module for easy extension
- **Error Isolation**: AI failures don't crash the bot; graceful degradation
- **Rate Limiting**: Built-in per-user limits to prevent abuse

## Message Lifecycle

Every incoming message follows this pipeline:

1. **Incoming Message**: Received from WhatsApp provider (webhook for Cloud API, event for Baileys)
2. **Normalize Content**: Trim whitespace, handle encoding, extract text content
3. **Validate Payload**: Check for required fields (sender, chat type, message content)
4. **Detect Command**: Check if message starts with "/", extract command and arguments
5. **Route to Handler**: Map command to appropriate handler function
6. **Generate Response**: Execute handler logic, return plain text
7. **Send Response**: Send text back to the originating chat via WhatsApp provider

Justification for each step:
- Normalization ensures consistent processing across providers
- Validation prevents crashes from malformed messages
- Command detection filters noise and focuses on intentional interactions
- Routing enables extensibility without monolithic code
- Response generation keeps logic simple and testable
- Sending completes the loop and provides user feedback

## Command Detection Rules

- **Prefix**: All commands start with "/"
- **Structure**: "/command_name optional_arguments"
- **Parsing**: Split on spaces, first part after "/" is command, rest is arguments
- **Case Insensitive**: Commands are normalized to lowercase
- **Non-Commands**: Messages without "/" prefix are silently ignored (logged for monitoring)

Examples:
- "/ping" → command: "ping", args: ""
- "/help" → command: "help", args: ""
- "/ai what is faith" → command: "ai", args: "what is faith"

## Command Routing Architecture

The router uses a registry pattern for clean extensibility:

- **Command Registry**: Map of command names to handler functions
- **Handler Interface**: Each handler receives (args, context) and returns string
- **Registration**: Commands register themselves on startup
- **Fallback**: Unknown commands return help message

### Pseudocode for Command Router

```javascript
class CommandRouter {
  constructor() {
    this.commands = new Map();
  }

  register(commandName, handler) {
    this.commands.set(commandName.toLowerCase(), handler);
  }

  async route(message) {
    const { command, args, context } = message;
    const handler = this.commands.get(command.toLowerCase());

    if (!handler) {
      return "Unknown command. Type /help for available commands.";
    }

    try {
      return await handler(args, context);
    } catch (error) {
      console.error(`Command ${command} failed:`, error);
      return "Sorry, an error occurred processing your command.";
    }
  }
}
```

### Command Registration and Execution

Commands are registered during app initialization:

```javascript
const router = new CommandRouter();

// Register commands
router.register('ping', pingHandler);
router.register('help', helpHandler);
router.register('ai', aiHandler);

// In message handler
const response = await router.route(parsedMessage);
```

## Group Chat Behavior

- **Detection**: Check message.chat.type === 'group'
- **Requirements**: Always require "/" prefix
- **Mention Option**: Configurable requirement for @bot mention
- **Handling**: Same routing logic, but with additional context (group ID, sender role)

### Group vs Private Logic

```javascript
function shouldProcessMessage(message) {
  if (message.chat.type === 'private') {
    return message.text.startsWith('/');
  }

  if (message.chat.type === 'group') {
    const requiresMention = config.requireMentionInGroups;
    const isMentioned = message.mentionedJids?.includes(botJid);

    if (requiresMention && !isMentioned) {
      return false;
    }

    return message.text.startsWith('/');
  }

  return false;
}
```

## AI Command Separation

The /ai command is completely isolated:

- **Separate Module**: AI logic in dedicated file/class
- **Timeout Handling**: 30-second timeout on AI requests
- **Error Handling**: Graceful fallback to error message
- **Rate Limiting**: Additional limits on AI usage
- **Provider Abstraction**: Support OpenAI, Gemini, or local models

### AI Handler Example

```javascript
async function aiHandler(args, context) {
  if (!args.trim()) {
    return "Please provide a question for AI. Example: /ai what is Node.js?";
  }

  try {
    const response = await Promise.race([
      aiProvider.generateResponse(args),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), 30000)
      )
    ]);

    return response;
  } catch (error) {
    console.error('AI Error:', error);
    return "Sorry, I couldn't process your AI request right now. Please try again later.";
  }
}
```

## Security & Stability

- **API Key Protection**: Keys stored in environment variables, never logged
- **Payload Validation**: Schema validation for all incoming messages
- **Rate Limiting**: Redis-based per-user limits (e.g., 10 commands/minute)
- **Error Logging**: Structured logging with levels (info, warn, error)
- **Spam Prevention**: Command cooldowns, duplicate message detection
- **Infinite Loop Prevention**: No auto-responses, only command-triggered

## MVP Scope

Strict MVP features:
- WhatsApp connectivity (Cloud API or Baileys)
- Text-only responses
- Three commands: /ping, /help, /ai
- Basic error handling
- Rate limiting
- Logging

No advanced features like buttons, media, or complex interactions.

## File/Module Structure (High-Level)

```
src/
├── providers/
│   ├── whatsapp-cloud-api.ts    # Official API adapter
│   └── baileys.ts               # Unofficial adapter
├── core/
│   ├── message-listener.ts      # Incoming message handler
│   ├── message-processor.ts     # Normalization & validation
│   ├── command-router.ts        # Routing logic
│   └── response-sender.ts       # Outgoing message handler
├── commands/
│   ├── ping.ts                  # /ping handler
│   ├── help.ts                  # /help handler
│   └── ai.ts                    # /ai handler
├── utils/
│   ├── logger.ts                # Logging utility
│   ├── rate-limiter.ts          # Rate limiting
│   └── validator.ts             # Payload validation
├── config/
│   └── index.ts                 # Configuration
└── app.ts                       # Main application entry
```

## Pseudocode Examples

### Message Listener

```javascript
async function messageListener(rawMessage) {
  try {
    // Normalize and validate
    const normalizedMessage = await messageProcessor.process(rawMessage);

    // Check if should process
    if (!shouldProcessMessage(normalizedMessage)) {
      return; // Silently ignore
    }

    // Parse command
    const parsedCommand = parseCommand(normalizedMessage.text);

    // Route and get response
    const response = await commandRouter.route({
      ...parsedCommand,
      context: normalizedMessage
    });

    // Send response
    await responseSender.send(normalizedMessage.chat.id, response);

  } catch (error) {
    logger.error('Message processing failed:', error);
    // Optionally send error message back
  }
}
```

### Example Command Handler (/ping)

```javascript
export async function pingHandler(args: string, context: MessageContext): Promise<string> {
  const timestamp = new Date().toISOString();
  return `Pong! Server time: ${timestamp}`;
}
```

This design provides a solid foundation for a reliable, extensible WhatsApp bot with clear separation of concerns and room for future enhancements.
