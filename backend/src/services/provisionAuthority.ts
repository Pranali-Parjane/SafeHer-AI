import readline from 'readline';
import bcrypt from 'bcryptjs';
import { config } from '../config';
import { connectDatabase, disconnectDatabase, UserModel } from '../models/db';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function promptText(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptPassword(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('Interactive password prompt requires a TTY. Set AUTHORITY_PASSWORD instead.'));
      return;
    }

    process.stdout.write(question);
    const stdin = process.stdin;
    const previousRawMode = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';

    const cleanup = () => {
      stdin.removeListener('data', onData);
      stdin.setRawMode(Boolean(previousRawMode));
      stdin.pause();
    };

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          cleanup();
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          cleanup();
          process.stdout.write('\n');
          reject(new Error('Provisioning cancelled.'));
          return;
        }
        if (char === '\u007f' || char === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1);
          }
          continue;
        }
        value += char;
      }
    };

    stdin.on('data', onData);
  });
}

async function resolveAuthorityInput() {
  let name = (process.env.AUTHORITY_NAME || '').trim();
  let email = (process.env.AUTHORITY_EMAIL || '').trim();
  let phone = (process.env.AUTHORITY_PHONE || '').trim();
  let password = process.env.AUTHORITY_PASSWORD || '';

  const isInteractive = Boolean(process.stdin.isTTY);

  if (!name && isInteractive) {
    name = await promptText('Authority Full Name: ');
  }
  if (!email && isInteractive) {
    email = await promptText('Authority Email: ');
  }
  if (!phone && isInteractive && process.env.AUTHORITY_PHONE === undefined) {
    phone = await promptText('Authority Phone (optional): ');
  }
  if (!password && isInteractive) {
    password = await promptPassword('Authority Password (min 8 chars): ');
    const confirm = await promptPassword('Confirm Password: ');
    if (password !== confirm) {
      throw new Error('Passwords do not match.');
    }
  }

  if (!name || !email || !password) {
    throw new Error(
      'Missing required fields. Provide AUTHORITY_NAME, AUTHORITY_EMAIL, and AUTHORITY_PASSWORD environment variables (or run interactively in a TTY).'
    );
  }

  const normalizedEmail = email.toLowerCase();
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    throw new Error('Invalid AUTHORITY_EMAIL format.');
  }

  if (password.trim().length === 0 || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Authority password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }

  return {
    name,
    email: normalizedEmail,
    phone,
    password
  };
}

async function provisionAuthority() {
  if (!config.mongoUri) {
    throw new Error('MONGODB_URI is required to provision an authority account.');
  }

  const { name, email, phone, password } = await resolveAuthorityInput();

  await connectDatabase(config.mongoUri);

  try {
    const existing = await UserModel.findOne({ email }).lean();
    if (existing) {
      throw new Error(
        `Account already exists for ${email} (role: ${existing.role}). Aborting without modifying or duplicating records.`
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await UserModel.create({
      name,
      email,
      phone,
      role: 'authority',
      passwordHash
    });

    console.log(
      `[PROVISION] Authority account created successfully: id=${String(created._id)} name="${created.name}" email="${created.email}" role="${created.role}"`
    );
  } finally {
    await disconnectDatabase();
  }
}

provisionAuthority().catch((err: any) => {
  console.error(`[PROVISION] Failed: ${err?.message || 'Unknown error'}`);
  process.exit(1);
});

