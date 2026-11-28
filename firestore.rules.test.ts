import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  BLUEPRINT_LIMITS,
  rejectWithdrawalInState,
  setUserBlockStatusInState,
  validateAndBuildNotification,
  validateAndBuildTask,
  validatePlatformSettings,
} from './src/utils/adminLogic';

test('firestore.rules contains Eight Pillars hardened protections', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /allow read, write: if false;/);
  assert.match(rules, /email_verified == true/);
  assert.match(rules, /isValidId\(/);
  assert.match(rules, /isValidAppUser\(/);
  assert.match(rules, /isValidWithdrawalRequest\(/);
  assert.match(rules, /isValidReferralRecord\(/);
  assert.match(rules, /isValidEarningTask\(/);
  assert.match(rules, /isValidBroadcastNotification\(/);
  assert.match(rules, /isValidPlatformSettings\(/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rules, /request\.time/);
  assert.match(rules, /focosmelo@gmail\.com/);
});

test('Dirty Dozen payload guards reject invalid IDs, negative amounts, oversized strings, and empty reasons', () => {
  assert.equal(BLUEPRINT_LIMITS.idPattern.test('../evil'), false);
  assert.equal(BLUEPRINT_LIMITS.phonePattern.test('081234'), false);
  assert.equal(BLUEPRINT_LIMITS.phonePattern.test('+243814528910'), true);

  assert.throws(() =>
    validateAndBuildTask(
      {
        id: 'bad/id',
        title: 'Valid title',
        category: 'video',
        rewardUsd: 1,
        description: 'Valid description',
        dailyLimit: 10,
      },
      new Date().toISOString()
    )
  );

  assert.throws(() =>
    validateAndBuildTask(
      {
        id: 'task_neg',
        title: 'Negative reward',
        category: 'video',
        rewardUsd: -5,
        description: 'Should be rejected',
        dailyLimit: 10,
      },
      new Date().toISOString()
    )
  );

  assert.throws(() =>
    validatePlatformSettings(
      {
        signupBonusUsd: -1,
        firstTaskBonusUsd: 4,
        minWithdrawalUsd: 10,
        usdToFcRate: 2850,
        maxAccountsPerDevice: 1,
        updatedBy: 'admin',
      },
      new Date().toISOString()
    )
  );

  assert.throws(() =>
    validateAndBuildNotification(
      {
        id: 'ntf_bad',
        title: 'A',
        messageFr: 'ok',
        segment: 'all',
        sentBy: 'admin',
      },
      [],
      10,
      new Date().toISOString()
    )
  );

  assert.throws(() =>
    rejectWithdrawalInState([], [], 'wd_1', '', 'admin', new Date().toISOString())
  );

  assert.throws(() =>
    setUserBlockStatusInState([], [], 'usr_1', true, ' ', new Date().toISOString())
  );
});
