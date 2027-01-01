import type { LucideIcon } from 'lucide-react';
import { FileText, Shield, Scale, Mail, Globe } from 'lucide-react';

export type LegalSection = { title: string; body: string[] };

export type LegalDoc = {
  id: 'terms' | 'privacy';
  title: string;
  subtitle: string;
  effective: string;
  sections: LegalSection[];
};

export const TERMS_DOC: LegalDoc = {
  id: 'terms',
  title: 'Terms of Service',
  subtitle: 'Rules for using Convia',
  effective: 'Effective 31 December 2026',
  sections: [
    {
      title: '1. Acceptance',
      body: [
        'By creating a Convia account or using the Convia app or website, you agree to these Terms of Service and our Privacy Policy.',
        'If you do not agree, do not use Convia.',
      ],
    },
    {
      title: "2. Who we are",
      body: [
        "Convia is a custodial digital wallet and payments platform. We manage the wallet keys for you. You can hold supported crypto, swap it, convert it to local cash balances, transfer cash to bank accounts, send crypto, send gifts and pay supported bills.",
        "Features depend on your country, verification level and product availability.",
      ],
    },
    {
      title: '3. Eligibility',
      body: [
        'You must be at least 18 years old (or the age of majority where you live) and able to enter a binding contract.',
        'You must not use Convia if you are prohibited under local law or our restricted-country list.',
      ],
    },
    {
      title: '4. Your account',
      body: [
        'You are responsible for your login credentials, device security, and transaction PIN.',
        'Notify us promptly of unauthorized access. We may freeze or limit accounts to protect you or the platform.',
        'One person should maintain one primary account unless we approve otherwise.',
      ],
    },
    {
      title: '5. Identity verification (KYC)',
      body: [
        'Certain features (withdrawals, higher limits, local banking) require identity checks. You agree to provide accurate information and documents.',
        'We may refuse, limit, or reverse access if verification fails or risk checks require it.',
      ],
    },
    {
      title: "6. Balances, swaps and crypto withdrawals",
      body: [
        "Balances are recorded on Convia’s internal ledger. Deposits are credited after blockchain confirmations. We may correct a credit that was made in error or that the blockchain later reverses.",
        "Swaps and conversions use the rate and fee shown before you confirm. A published cash conversion price is normally held for about 30 minutes and may be set by Convia.",
        "You must send the correct coin on the correct network to the correct address. Blockchain payments and wrong-network deposits may not be recoverable.",
      ],
    },
    {
      title: "7. Cash balances and bank transfers",
      body: [
        "To take out local currency, convert crypto to your cash balance, then transfer it to a bank account. If you turn on auto-convert, new deposits are converted to your chosen currency until you turn it off.",
        "You may transfer to any bank account. Check the bank, account number and name before confirming: a completed transfer may not be reversible. Payment partners’ rules, times and fees may apply.",
      ],
    },
    {
      title: "8. Limits, security holds and prohibited use",
      body: [
        "Deposits, gifts and transfers between Convia users have no daily limit. Crypto withdrawals, bank transfers and bills have daily limits that depend on your verification level and country. They reset at midnight in your country, and the app shows what you have used.",
        "A new withdrawal address has a 24 hour wait. We may pause cash-outs after a security change or when our automated risk checks find unusual activity. You can ask support to have a person review a restriction.",
        "You may not use Convia for fraud, money laundering, sanctions evasion, illegal gambling, scams or any unlawful purpose. We may suspend accounts, report activity and cooperate with lawful requests.",
      ],
    },
    {
      title: '9. Fees',
      body: [
        'Fees are shown in-app before you confirm a transaction where applicable. Network (gas) costs are separate from Convia platform fees.',
      ],
    },
    {
      title: '10. Risk disclosure',
      body: [
        'Crypto assets are volatile and can lose value. Convia is not an exchange listing venue for speculation advice.',
        'Nothing in the app is investment, legal, or tax advice.',
      ],
    },
    {
      title: '11. Limitation of liability',
      body: [
        'To the fullest extent allowed by law, Convia is not liable for indirect, incidental, or consequential losses, or for losses from blockchain congestion, third-party rails, or events outside our reasonable control.',
        'Our total liability for a claim related to the service is limited to fees you paid us in the three months before the claim, except where law requires otherwise.',
      ],
    },
    {
      title: '12. Changes and contact',
      body: [
        'We may update these terms. Material changes will be notified in-app or by email where required. Continued use after the effective date means you accept the updated terms.',
        'Support: use in-app Help Center or support channels listed under Contact.',
      ],
    },
  ],
};

export const PRIVACY_DOC: LegalDoc = {
  id: 'privacy',
  title: 'Privacy Policy',
  subtitle: 'How we protect your data',
  effective: 'Effective 31 December 2026',
  sections: [
    {
      title: '1. Our commitment',
      body: [
        'Convia protects your personal data. We collect only what we need to run the wallet, meet legal duties, prevent fraud, and improve the product.',
        'We do not sell your personal information.',
      ],
    },
    {
      title: "2. Data we collect",
      body: [
        "Account data: email, username, password hashes held by our authentication provider, two-factor settings and profile fields you choose.",
        "Identity data: when you complete KYC, your name, date of birth, address, government ID details and verification results.",
        "Financial activity: balances, deposits, withdrawals, swaps, gifts, bill payments and bank transfer recipients (bank, account number and name). Recent recipients are shown to you from your transfer history.",
        "Support data: messages, attachments and conversations with our AI assistant.",
        "Technical data: device and session details, IP address, approximate location and diagnostics.",
      ],
    },
    {
      title: "3. How we use data",
      body: [
        "To provide the service: sign-in, balances, payments and support.",
        "To verify identity, apply limits and fight fraud and financial crime. Automated risk checks use signals such as recent withdrawals, failed sign-ins, devices and destination addresses, and may pause cash-outs. You can ask for a person to review this.",
        "To send receipts, security alerts and one-time codes. Marketing only with consent where required.",
        "To comply with law, regulation and lawful requests.",
      ],
    },
    {
      title: "4. Who we share with",
      body: [
        "Hosting and authentication providers (for example Supabase) under contract.",
        "Payment, bill and identity partners needed to complete a transfer, bill payment or verification.",
        "AI providers (for example OpenAI or Anthropic) that process what you type to the AI assistant and related account information needed to answer. Do not type passwords, PINs or codes into chat.",
        "Public blockchains: transaction addresses and amounts are public and cannot be erased.",
        "Authorities when legally required. We do not sell your data or share it with advertisers for their own marketing.",
      ],
    },
    {
      title: '5. Security',
      body: [
        'We use encryption in transit, access controls, session management, and transaction PIN for sensitive money actions.',
        'No system is perfect — protect your password, PIN, and devices. Enable available security features.',
      ],
    },
    {
      title: "6. Retention and deletion",
      body: [
        "We keep account and transaction records while your account is active and afterwards as needed for disputes, audits and legal duties.",
        "You can request account deletion in Settings under 2FA and account. Some records must be kept where the law requires.",
      ],
    },
    {
      title: '7. Your rights',
      body: [
        'Depending on your country, you may request access, correction, deletion, or a copy of certain personal data, or object to some processing.',
        'Use in-app support or the contact channels in Help Center. We may need to verify it is you before acting.',
      ],
    },
    {
      title: '8. International transfers',
      body: [
        'Data may be processed in countries where our providers operate. We use appropriate safeguards consistent with our providers’ terms and applicable law.',
      ],
    },
    {
      title: '9. Children',
      body: [
        'Convia is not directed at children under 18. We do not knowingly collect data from minors.',
      ],
    },
    {
      title: '10. Changes',
      body: [
        'We may update this policy. The effective date above will change; significant updates may be notified in-app.',
      ],
    },
  ],
};

/** Short accordion blurbs (About / settings). */
export const legalContent: Record<string, { heading: string; paragraphs: string[] }> = {
  'Terms of Service': {
    heading: 'Terms of Service',
    paragraphs: TERMS_DOC.sections.slice(0, 3).flatMap((s) => s.body).slice(0, 4),
  },
  'Privacy Policy': {
    heading: 'Privacy Policy',
    paragraphs: PRIVACY_DOC.sections.slice(0, 3).flatMap((s) => s.body).slice(0, 4),
  },
  Licenses: {
    heading: 'Licenses',
    paragraphs: [
      'Convia uses open-source components under their respective licenses. Full notices available on request.',
    ],
  },
  Contact: {
    heading: 'Contact',
    paragraphs: [
      'Use in-app Help Center and Support chat for the fastest response.',
      'Security issues: report via support with subject “Security”.',
    ],
  },
};

export const legalLinks: { icon: LucideIcon; label: string; desc: string; screen?: 'terms' | 'privacy' | 'help-center' }[] = [
  { icon: FileText, label: 'Terms of Service', desc: 'Account & product rules', screen: 'terms' },
  { icon: Shield, label: 'Privacy Policy', desc: 'How we protect your data', screen: 'privacy' },
  { icon: Scale, label: 'Licenses', desc: 'Open-source notices' },
  { icon: Mail, label: 'Contact', desc: 'Support channels' },
  { icon: Globe, label: 'Help Center', desc: 'Guides and FAQs', screen: 'help-center' },
];
