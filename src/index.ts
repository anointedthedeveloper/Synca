import 'dotenv/config';
import * as readline from 'readline';
import { MessageHandler } from './handler';
import { MockProvider } from './providers/mock';

async function main() {
  console.log('--- Synca WhatsApp Bot Terminal Test ---');
  console.log('Type your message and press Enter. (Type "exit" to quit)');
  
  const provider = new MockProvider();
  const handler = new MessageHandler(provider);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
  });

  const askQuestion = () => {
    rl.question('\nYou: ', async (input) => {
      if (input.toLowerCase() === 'exit') {
        rl.close();
        return;
      }

      const payload = { 
        from: 'terminal-user', 
        text: input 
      };

      await handler.handle(payload);
      askQuestion();
    });
  };

  askQuestion();

  rl.on('close', () => {
    console.log('\nExiting terminal test. Goodbye!');
    process.exit(0);
  });
}

main().catch(console.error);
