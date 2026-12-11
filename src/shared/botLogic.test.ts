import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  detectLinks,
  evaluateAutoModMessage,
  generateLtcUri,
  generateUpiUri,
  isValidLtcAddress,
  isValidUpiId,
  normalizeText,
  parseDurationSeconds,
  parseHexColor,
  safeFormat,
  toUnicodeFont,
} from './botLogic';
import { verifyDiscordSignature } from '../server/discordCrypto';
import type { AutoModConfig } from './types';

test('normalizeText strips zero-width characters and folds homoglyphs', () => {
  const obfuscated = 'f\u200br33 n\u200d1tr0 @t $c@m';
  assert.equal(normalizeText(obfuscated), 'free nltr0 at scam'.replace('0', 'o'));
  assert.equal(normalizeText('Рrеmіum'), 'premium');
});

test('detectLinks catches direct URLs, Discord invites, and spaced domains', () => {
  assert.ok(detectLinks('Join discord.gg/eirlies now!').length > 0);
  assert.ok(detectLinks('Visit evil . xyz for prize').length > 0);
  assert.ok(detectLinks('Server IP 192.168.1.45:8080').length > 0);
  assert.equal(detectLinks('Hello everyone, welcome to voice chat!').length, 0);
});

test('evaluateAutoModMessage triggers antiword, antilink, and antispam accurately', () => {
  const config: AutoModConfig = {
    antispam: true,
    antilink: true,
    antiword: true,
    spamMaxMessages: 5,
    spamInterval: 5,
    badwords: ['free nitro', 'scamlink'],
    punishments: {
      antispam: 'mute',
      antilink: 'delete',
      antiword: 'warn',
    },
    muteDurationSeconds: 600,
  };

  const flagged = evaluateAutoModMessage('Claim fr33 n\u200bitr0 at discord.gg/fake', config, 6);
  assert.equal(flagged.flagged, true);
  assert.deepEqual(
    flagged.triggers.map((t) => t.module),
    ['antispam', 'antilink', 'antiword']
  );

  const clean = evaluateAutoModMessage('Good game squad, see you tomorrow!', config, 1);
  assert.equal(clean.flagged, false);
  assert.equal(clean.triggers.length, 0);
});

test('parseDurationSeconds parses s, m, h, d units and rejects invalid tokens', () => {
  assert.equal(parseDurationSeconds('45s'), 45);
  assert.equal(parseDurationSeconds('10m'), 600);
  assert.equal(parseDurationSeconds('2h'), 7200);
  assert.equal(parseDurationSeconds('3d'), 259200);
  assert.equal(parseDurationSeconds('0m'), null);
  assert.equal(parseDurationSeconds('invalid'), null);
});

test('safeFormat expands placeholders and Unicode font tags', () => {
  const formatted = safeFormat('Welcome {user.mention} to {bold:{guild.name}} ({guild.member_count})', {
    userName: 'Alex',
    userId: '12345',
    guildName: 'Eirlies',
    guildId: '999',
    memberCount: 1842,
  });
  assert.equal(formatted, `Welcome @Alex to ${toUnicodeFont('Eirlies', 'bold')} (1842)`);
  assert.equal(parseHexColor('5865f2'), '#5865F2');
  assert.equal(parseHexColor('not-a-color'), '#2B2D31');
});

test('UPI and Litecoin validators and URI builders follow cogs/upi.py and cogs/ltc.py rules', () => {
  assert.equal(isValidUpiId('eirlies@upi'), true);
  assert.equal(isValidUpiId('bad-upi'), false);
  assert.equal(
    generateUpiUri('eirlies@upi', 250, 'Eirlies HQ'),
    'upi://pay?pa=eirlies%40upi&pn=Eirlies+HQ&cu=INR&am=250.00'
  );

  assert.equal(isValidLtcAddress('ltc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh'), true);
  assert.equal(isValidLtcAddress('0x123456'), false);
  assert.equal(
    generateLtcUri('ltc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', 0.25),
    'litecoin:ltc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh?amount=0.25'
  );
});

test('verifyDiscordSignature validates genuine Ed25519 signatures and rejects tampering', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const spkiDer = publicKey.export({ format: 'der', type: 'spki' });
  // Raw 32-byte Ed25519 public key is the tail of the 44-byte SPKI DER encoding
  const rawPubHex = spkiDer.subarray(spkiDer.length - 32).toString('hex');

  const timestamp = '1735689600';
  const body = Buffer.from(JSON.stringify({ type: 1 }));
  const payload = Buffer.concat([Buffer.from(timestamp, 'utf8'), body]);
  const signatureHex = crypto.sign(null, payload, privateKey).toString('hex');

  assert.equal(verifyDiscordSignature(rawPubHex, signatureHex, timestamp, body), true);
  assert.equal(
    verifyDiscordSignature(rawPubHex, signatureHex, timestamp, Buffer.from(JSON.stringify({ type: 2 }))),
    false
  );
  assert.equal(verifyDiscordSignature('', signatureHex, timestamp, body), false);
});

test('Eirlies emoji resolver outputs valid Discord Snowflake emojis or Unicode fallbacks, never raw :ani_*: text', async () => {
  const { buildHelpMenuLines, resolveDiscordEmojiMarkup } = await import('./emojiCatalog');
  const map = new Map([
    [
      'security',
      {
        key: 'security',
        label: 'Security',
        discordName: 'eirlies_security',
        publicUrl: '/icons/categories/security.png',
        discordId: '1580993121985106095',
        markup: '<:eirlies_security:1580993121985106095>',
        cdnUrl: null,
        status: 'synced' as const,
      },
    ],
    [
      'automod',
      {
        key: 'automod',
        label: 'Automod',
        discordName: 'eirlies_automod',
        publicUrl: '/icons/categories/automod.png',
        discordId: null,
        markup: ':ani_automod:',
        cdnUrl: null,
        status: 'fallback' as const,
      },
    ],
  ]);

  assert.equal(resolveDiscordEmojiMarkup('security', map), '<:eirlies_security:1580993121985106095>');
  // Broken raw shortcode must fall back to clean Unicode emoji instead of leaking :ani_automod:
  assert.equal(resolveDiscordEmojiMarkup('automod', map), '🤖');

  const lines = buildHelpMenuLines(map);
  assert.equal(lines.length, 20);
  for (const line of lines) {
    assert.equal(/:ani_[a-z_]+:/.test(line), false, `Raw broken shortcode leaked: ${line}`);
  }
});
