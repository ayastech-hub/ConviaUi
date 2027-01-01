import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const missing = async (path) => {
  try {
    await access(new URL(`../${path}`, import.meta.url), constants.F_OK);
    return false;
  } catch {
    return true;
  }
};

test('platform status errors never become an implicit healthy response', async () => {
  const platform = await source('src/shared/api/platform.ts');
  const app = await source('src/app/App.tsx');
  assert.match(platform, /throw new Error/);
  assert.doesNotMatch(platform, /maintenance:\s*false/);
  assert.match(app, /status === 'unavailable'/);
});

test('regional policy requires an actual account/session country', async () => {
  const gates = await source('src/shared/hooks/useFeatureGates.ts');
  assert.match(gates, /session\?\.country/);
  assert.doesNotMatch(gates, /\|\|\s*'NG'/);
});

test('legacy service navigation remains behind the regional feature gate', async () => {
  const app = await source('src/app/App.tsx');
  assert.match(app, /FeatureGated screen=\{legacyService\}/);
});

test('mobile browser zoom is not disabled', async () => {
  const html = await source('index.html');
  assert.doesNotMatch(html, /user-scalable\s*=\s*no/i);
  assert.doesNotMatch(html, /maximum-scale\s*=\s*1/i);
});

test('notification API contract errors are not converted into an empty inbox', async () => {
  const api = await source('src/shared/api/notifications.ts');
  const hook = await source('src/shared/hooks/useNotifications.ts');
  assert.match(api, /unsupported response/);
  assert.match(api, /rows\.filter\([\s\S]*markNotificationRead\(n\.id\)/);
  assert.doesNotMatch(api, /markNotificationRead\(n\.id\)\.catch/);
  assert.match(hook, /error: q\.error/);
});

test('home notification badge is derived from API data, not a hardcoded zero', async () => {
  const app = await source('src/app/App.tsx');
  const home = await source('src/features/home/screens/HomeScreen.tsx');
  assert.doesNotMatch(app, /notificationCount=\{0\}/);
  assert.match(home, /useNotifications\(30\)/);
  assert.match(home, /notificationsError \? 0 : unread/);
});

test('Nigerian and international KYC requirements remain distinct and tier-aware', async () => {
  const kyc = await source('src/features/profile/screens/KYCScreen.tsx');
  assert.match(kyc, /NIN/);
  assert.match(kyc, /BVN/);
  assert.match(kyc, /proof of your current residential address/);
  assert.match(kyc, /basicLimits\?\.items\?\.length && topLimits\?\.items\?\.length/);
  assert.match(kyc, /Submission is disabled until the backend/);
});

test('KYC document selections are retained as File objects, not base64 strings', async () => {
  const kyc = await source('src/features/profile/screens/KYCScreen.tsx');
  assert.match(kyc, /type LocalFile = File/);
  assert.doesNotMatch(kyc, /new FileReader\(\)/);
  assert.doesNotMatch(kyc, /dataUrl: reader\.result/);
});

test('giveaway mapping does not fabricate claims or successful claim details', async () => {
  const store = await source('src/features/gifts/store.ts');
  const api = await source('src/shared/api/giveaways.ts');
  assert.match(store, /remainingAmount:\s*remaining/);
  assert.match(store, /claims:\s*\[\]/);
  assert.doesNotMatch(store, /expiresAt:\s*new Date\(Date\.now\(\) \+ 864e5\)/);
  assert.match(api, /Idempotency-Key': idempotencyKey/);
});

test('support reconciliation and confirmed actions require explicit backend success', async () => {
  const support = await source('src/features/support/components/SupportAgentChat.tsx');
  assert.match(support, /r\.ok === true/);
  assert.doesNotMatch(support, /Deposit credited\./);
  assert.doesNotMatch(support, /r\.error \|\| 'Done\.'/);
});

test('rewards counts and claims are not fabricated from missing API fields', async () => {
  const rewards = await source('src/features/rewards/screens/RewardsScreen.tsx');
  const tabs = await source('src/features/rewards/components/RewardsTabs.tsx');
  assert.match(rewards, /Array\.isArray\(taskRes\.tasks\)/);
  assert.match(rewards, /Array\.isArray\(badgeRes\.badges\)/);
  assert.match(rewards, /res\.claimed !== true/);
  assert.doesNotMatch(rewards, /verifiedCount \?\? 0/);
  assert.match(tabs, /referredCount == null \? '—'/);
});

test('unused local chat/payment prototype is not shipped', async () => {
  assert.equal(await missing('src/features/support/screens/ChatScreen.tsx'), true);
  assert.equal(await missing('src/features/support/components/chat/PaymentSheet.tsx'), true);
  assert.equal(await missing('src/features/support/components/helpcenter/chatData.ts'), true);
});

test('profile Recently used shortcuts remain in the product', async () => {
  const profile = await source('src/features/profile/screens/ProfileScreen.tsx');
  assert.match(profile, /Recently used/);
});

test('CI runs source-contract checks before the production build', async () => {
  const workflow = await source('.github/workflows/frontend-build.yml');
  assert.match(workflow, /npm run test:source-contracts/);
  assert.match(workflow, /npm run build/);
});

test('KYC face capture guides movement but does not claim browser-side liveness verification', async () => {
  const camera = await source('src/shared/components/CameraCapture.tsx');
  const kyc = await source('src/features/profile/screens/KYCScreen.tsx');
  const spec = await source('docs/BACKEND_KYC_TIERS_SPEC.md');
  assert.match(camera, /Turn your head left/);
  assert.match(camera, /Turn your head right/);
  assert.match(camera, /Smile naturally/);
  assert.match(camera, /challengeComplete/);
  assert.match(kyc, /livenessGuide/);
  assert.match(spec, /guidance only/);
  assert.match(spec, /presentation-attack detection/);
});

test('support centre opens on a help hub with searchable support requests', async () => {
  const support = await source('src/features/support/screens/SupportCenterScreen.tsx');
  assert.match(support, /useState<'list' \| 'thread' \| 'new' \| 'agent'>\('list'\)/);
  assert.match(support, /How can we help\?/);
  assert.match(support, /Search your support requests/);
  assert.match(support, /Browse by topic/);
});

test('service catalogue prefetch uses verified profile country, never a guessed default', async () => {
  const prefetch = await source('src/shared/query/prefetchAppData.ts');
  const hook = await source('src/shared/hooks/usePrefetchAppData.ts');
  assert.match(prefetch, /profile\.country/);
  assert.match(prefetch, /prefetchBillsCatalog\(country\)/);
  assert.doesNotMatch(prefetch, /prefetchBillsCatalog\('NG'\)/);
  assert.doesNotMatch(hook, /prefetchBillsCatalog\('NG'\)/);
});

test('toast host stays above mobile navigation and moves to desktop top-right', async () => {
  const toast = await source('src/shared/context/ToastContext.tsx');
  assert.match(toast, /bottom-\[max\(88px/);
  assert.match(toast, /sm:right-5 sm:top-5 sm:bottom-auto/);
  assert.match(toast, /item\.tone === 'error' \? 'alert' : 'status'/);
});


test('active authentication is email-only while phone features remain isolated for future review', async () => {
  const authScreen = await source('src/features/auth/screens/AuthScreen.tsx');
  const credentials = await source('src/features/auth/components/CredentialsStep.tsx');
  const otp = await source('src/features/auth/components/OtpStep.tsx');
  const authApi = await source('src/shared/api/auth.ts');
  const dormantApi = await source('src/features/dormant/phone/phoneAuthApi.ts');
  const dormantContacts = await source('src/features/dormant/phone/contactDiscoveryApi.ts');
  assert.doesNotMatch(authScreen, /signupMethod|phoneNational|phoneE164|sendPhoneOtp|verifyPhoneOtp|PhoneCountry/);
  assert.doesNotMatch(credentials, /signupMethod|PhoneCountryField|phoneNational|Phone number/);
  assert.doesNotMatch(otp, /channel: 'email' \| 'phone'|Verify your phone/);
  assert.doesNotMatch(authApi, /sendPhoneOtp|verifyPhoneOtp|auth\/phone/);
  assert.match(dormantApi, /DORMANT FEATURE/);
  assert.match(dormantApi, /auth\/phone\/send-otp/);
  assert.match(dormantContacts, /DORMANT FEATURE/);
  assert.match(dormantContacts, /contacts\/match/);
});

test('P2P requests resolve Convia users by username, not phone number', async () => {
  const requests = await source('src/features/wallet/screens/RequestMoneyScreen.tsx');
  const api = await source('src/shared/api/moneyRequests.ts');
  const strings = await source('src/shared/i18n/strings.ts');
  assert.match(requests, /payerUsername/);
  assert.match(api, /payerUsername: string/);
  assert.doesNotMatch(requests, /phoneNumber|phoneSearch|matchedPhone/);
  assert.match(strings, /Search and send using a Convia username/);
});

test('provider-required phone destinations remain limited to utility and mobile-money payout flows', async () => {
  const services = await source('src/features/services/components/ServiceAmountInput.tsx');
  const payout = await source('src/features/wallet/components/offramp/PayoutAccountSelector.tsx');
  assert.match(services, /needsPhone = serviceId === 'data' \|\| serviceId === 'airtime'/);
  assert.match(payout, /mobile-money account selector/);
});
