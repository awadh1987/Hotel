import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const activeRules = fs.existsSync(rulesPath)
  ? fs.readFileSync(rulesPath, 'utf8')
  : fs.readFileSync(draftPath, 'utf8');

test('Dirty Dozen #1 & Default Deny: rules version 2 and catch-all deny exist', () => {
  assert.match(activeRules, /rules_version\s*=\s*'2'/);
  assert.match(activeRules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('Dirty Dozen #2-#5: Hotel creation requires verified owner, strict schema, and server timestamps', () => {
  assert.match(activeRules, /function isVerifiedUser\(\)/);
  assert.match(activeRules, /request\.auth\.token\.email_verified == true/);
  assert.match(activeRules, /incoming\(\)\.ownerId == request\.auth\.uid/);
  assert.match(activeRules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(activeRules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(activeRules, /data\.keys\(\)\.hasOnly\(/);
});

test('Dirty Dozen #6-#7: Path ID hardening and bounded array sizes enforced', () => {
  assert.match(activeRules, /function isValidSlug\(slug\)/);
  assert.match(activeRules, /isValidMapArray\(data\.rooms,\s*24\)/);
  assert.match(activeRules, /isValidMapArray\(data\.experiences,\s*20\)/);
  assert.match(activeRules, /isValidStringArray\(data\.extras,\s*10\)/);
});

test('Dirty Dozen #8-#10: Bookings enforce Master Gate parent hotel check and strict PII isolation', () => {
  assert.match(activeRules, /exists\(\/databases\/\$\(database\)\/documents\/hotels\/\$\(hotelId\)\)/);
  assert.match(activeRules, /incoming\(\)\.hotelOwnerId == getHotel\(hotelId\)\.data\.ownerId/);
  assert.match(activeRules, /existing\(\)\.guestUid == request\.auth\.uid/);
  assert.doesNotMatch(activeRules, /allow read:\s*if isSignedIn\(\)/);
  assert.doesNotMatch(activeRules, /allow list:\s*if isSignedIn\(\)/);
});

test('Dirty Dozen #11-#12: Terminal booking states are locked and updates begin with validation helper', () => {
  assert.match(activeRules, /!\(existing\(\)\.status in \['completed', 'cancelled'\]\)/);
  assert.match(activeRules, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(activeRules, /allow update: if isVerifiedUser\(\) &&[\s\S]*isValidBooking\(incoming\(\)\)/);
});
