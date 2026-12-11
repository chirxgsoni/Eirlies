import crypto from 'node:crypto';

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

/**
 * Verifies Discord HTTP Interactions Ed25519 signatures using Node.js native crypto.
 * Ported from main.py verify_signature().
 */
export function verifyDiscordSignature(
  publicKeyHex: string,
  signatureHex: string,
  timestamp: string,
  rawBody: Buffer | Uint8Array
): boolean {
  if (!publicKeyHex || publicKeyHex === 'your_discord_application_public_key_here') {
    return false;
  }
  if (!signatureHex || !timestamp) {
    return false;
  }

  try {
    const pubBytes = Buffer.from(publicKeyHex.trim(), 'hex');
    const sigBytes = Buffer.from(signatureHex.trim(), 'hex');
    if (pubBytes.length !== 32 || sigBytes.length !== 64) {
      return false;
    }

    const spkiDer = Buffer.concat([ED25519_SPKI_PREFIX, pubBytes]);
    const publicKey = crypto.createPublicKey({
      key: spkiDer,
      format: 'der',
      type: 'spki',
    });

    const message = Buffer.concat([Buffer.from(timestamp, 'utf8'), Buffer.from(rawBody)]);
    return crypto.verify(null, message, publicKey, sigBytes);
  } catch {
    return false;
  }
}

export interface SignedInteractionTestResult {
  verified: boolean;
  tamperedRejected: boolean;
  timestamp: string;
  publicKeyPreview: string;
  responsePayload: { type: number; data?: { content: string } };
}

/**
 * Generates an ephemeral Ed25519 keypair to prove the signature verification path
 * accepts valid signed PING/COMMAND payloads and rejects tampered bodies.
 */
export function runSignedInteractionSelfTest(interactionType: 1 | 2, commandName?: string): SignedInteractionTestResult {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const spkiDer = publicKey.export({ format: 'der', type: 'spki' });
  const rawPubHex = spkiDer.subarray(spkiDer.length - 32).toString('hex');

  const timestamp = String(Math.floor(Date.now() / 1000));
  const payloadObj =
    interactionType === 1
      ? { type: 1 }
      : { type: 2, data: { name: commandName?.trim() || 'antinuke' } };
  const rawBody = Buffer.from(JSON.stringify(payloadObj), 'utf8');
  const message = Buffer.concat([Buffer.from(timestamp, 'utf8'), rawBody]);
  const signatureHex = crypto.sign(null, message, privateKey).toString('hex');

  const verified = verifyDiscordSignature(rawPubHex, signatureHex, timestamp, rawBody);
  const tamperedBody = Buffer.from(JSON.stringify({ ...payloadObj, tampered: true }), 'utf8');
  const tamperedRejected = !verifyDiscordSignature(rawPubHex, signatureHex, timestamp, tamperedBody);

  return {
    verified,
    tamperedRejected,
    timestamp,
    publicKeyPreview: `${rawPubHex.slice(0, 12)}...${rawPubHex.slice(-8)}`,
    responsePayload:
      interactionType === 1
        ? { type: 1 }
        : {
            type: 4,
            data: {
              content: `Eirlies received slash command /${commandName?.trim() || 'antinuke'}`,
            },
          },
  };
}
