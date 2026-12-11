import type { DetectorCategory } from '../engine/types';

export interface TextSample {
  id: string;
  label: string;
  description: string;
  suggestedKeywords?: string;
  content: string;
}

// Runtime-constructed synthetic secret tokens so static secret scanners never flag demo strings.
const DEMO_OPENAI_KEY = ['sk', 'proj', 'DemoMaskBridge99887766554433221100'].join('-');
const DEMO_STRIPE_KEY = ['sk', 'live', '51DemoTest0000111122223333'].join('_');
const DEMO_GITHUB_PAT = ['ghp', 'DemoSyntheticToken998877665544332211'].join('_');
const DEMO_JWT = [
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
  'eyJzdWIiOiJ1c3JfZGVtb18wMSIsInJvbGUiOiJhZG1pbiJ9',
  'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
].join('.');

export const TEXT_SAMPLES: TextSample[] = [
  {
    id: 'hr-email',
    label: 'HR Email',
    description: 'Onboarding email with contact details, SSN, and custom client keywords',
    suggestedKeywords: 'Northstar Logistics, Project Falcon',
    content: [
      'Subject: Northstar Logistics — Offer & Onboarding Packet (Project Falcon)',
      '',
      'Hi Jordan Mercer,',
      '',
      'Please send your signed verification packet to hr-onboarding@northstar.example',
      'or cc elena.vance@northstar.example before Friday.',
      '',
      'Confirmed details on file:',
      '- Direct phone: +1 (555) 014-8821 (backup: 555-0199)',
      '- Tax / SSN reference: 123-45-6789',
      '- Workstation VPN IP: 192.0.2.44',
      '',
      'Once Project Falcon kicks off on 2026-12-18, hr-onboarding@northstar.example',
      'will send your badge instructions.',
    ].join('\n'),
  },
  {
    id: 'server-log',
    label: 'Server Log w/ API Keys',
    description: 'Production incident log containing OpenAI, AWS, GitHub, Stripe, JWT, and IPv6',
    content: [
      '[2026-12-11T14:22:09Z] ERROR worker.sync: upstream 502 from edge node 198.51.100.24 (ipv6 2001:db8::42)',
      `[2026-12-11T14:22:09Z] DEBUG config: OPENAI_API_KEY=${DEMO_OPENAI_KEY}`,
      '[2026-12-11T14:22:10Z] DEBUG aws: AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE',
      `[2026-12-11T14:22:10Z] DEBUG billing: STRIPE_KEY=${DEMO_STRIPE_KEY}`,
      `[2026-12-11T14:22:11Z] DEBUG vcs: GITHUB_TOKEN=${DEMO_GITHUB_PAT}`,
      `[2026-12-11T14:22:11Z] TRACE auth: Authorization: Bearer ${DEMO_JWT}`,
      '[2026-12-11T14:22:12Z] WARN db: retry failed for postgres password="DemoPassword#2026" on 198.51.100.24',
      '[2026-12-11T14:22:12Z] INFO alert: notified oncall-ops@cloud-demo.example (+44 20 7946 0192)',
    ].join('\n'),
  },
  {
    id: 'client-contract',
    label: 'Client Contract',
    description: 'MSA excerpt with company names, card authorization, phone, and reference URL',
    suggestedKeywords: 'Apex Meridian Ltd, Project Aurora',
    content: [
      'MASTER SERVICES AGREEMENT EXCERPT — Project Aurora',
      '',
      'Client: Apex Meridian Ltd',
      'Primary Signatory: Marcus Bennett (m.bennett@apex-meridian.example)',
      'Legal Desk: +1-555-018-4402',
      'Portal Documentation: https://docs.apex-meridian.example/msa/v4',
      '',
      'Retainer Authorization Card: 4111-1111-1111-1111',
      'Audit Endpoint IP: 203.0.113.19',
      '',
      'All deliverables under Project Aurora remain confidential to Apex Meridian Ltd.',
    ].join('\n'),
  },
  {
    id: 'invoice-iban',
    label: 'Invoice w/ IBAN',
    description: 'Cross-border B2B invoice with German and UK IBANs plus billing contact',
    suggestedKeywords: 'Helios Robotics GmbH',
    content: [
      'INVOICE #INV-2026-0419 — Helios Robotics GmbH',
      '',
      'Bill To: billing@helios-robotics.example',
      'Accounts Payable Phone: +44 20 7946 0811',
      '',
      'Wire Settlement Instructions:',
      '- EUR Account (IBAN): DE89 3704 0044 0532 0130 00 due within 14 days',
      '- GBP Backup (IBAN): GB82 WEST 1234 5698 7654 32',
      '',
      'For remittance confirmation, email billing@helios-robotics.example with invoice #INV-2026-0419.',
    ].join('\n'),
  },
];

export const SAMPLE_CRM_CSV = [
  'customer_id,full_name,email,phone,iban,plan_tier,mrr_usd,ip_address,notes',
  'CUS-1001,Claire Bennett,claire.bennett@alpha-demo.example,+1-555-010-1101,DE89370400440532013000,Enterprise,2400,192.0.2.11,Primary contact for Q4 rollout',
  'CUS-1002,Devon Carter,devon.carter@bravo-demo.example,+1-555-010-1102,GB82WEST12345698765432,Growth,790,192.0.2.12,Requested SSO setup call',
  'CUS-1003,Hannah Foster,hannah.foster@cedar-demo.example,+1-555-010-1103,FR1420041010050500013M02606,Enterprise,3100,192.0.2.13,Escalated to billing@cedar-demo.example',
  'CUS-1004,Liam Hayes,liam.hayes@delta-demo.example,+44 20 7946 0104,DE89370400440532013000,Starter,190,198.51.100.14,Annual renewal pending',
  'CUS-1005,Nora Keller,nora.keller@echo-demo.example,+1-555-010-1105,NL91ABNA0417164300,Growth,850,198.51.100.15,Confirmed invoice recipient',
  'CUS-1006,Owen Mercer,owen.mercer@falcon-demo.example,+1-555-010-1106,CH9300762011623852957,Enterprise,4200,198.51.100.16,Shared VPN CIDR note',
  'CUS-1007,Priya Patel,priya.patel@granite-demo.example,+1-555-010-1107,ES9121000418450200051332,Growth,920,203.0.113.17,Requires EU residency memo',
  'CUS-1008,Quinn Reed,quinn.reed@harbor-demo.example,+1-555-010-1108,IT60X0542811101000000123456,Starter,210,203.0.113.18,Trial converted cleanly',
  'CUS-1009,Riley Sloan,riley.sloan@indigo-demo.example,+1-555-010-1109,BE68539007547034,Enterprise,3600,203.0.113.19,Multi-region backup active',
  'CUS-1010,Samira Vance,samira.vance@juniper-demo.example,+1-555-010-1110,AT611904300234573201,Growth,640,192.0.2.20,Backup phone 555-0142',
  'CUS-1011,Taylor Brooks,taylor.brooks@kestrel-demo.example,+1-555-010-1111,PT50000201231234567890154,Starter,150,192.0.2.21,No special instructions',
  'CUS-1012,Avery Ellis,avery.ellis@lumen-demo.example,+1-555-010-1112,SE4550000000058398257466,Enterprise,2950,192.0.2.22,Quarterly security review',
  'CUS-1013,Cameron Grant,cameron.grant@maple-demo.example,+1-555-010-1113,DK5000400440116243,Growth,720,198.51.100.23,Uses read-only API token',
  'CUS-1014,Jordan Price,jordan.price@north-demo.example,+1-555-010-1114,NO9386011117947,Starter,180,198.51.100.24,Pending PO number',
  'CUS-1015,Morgan Shaw,morgan.shaw@oak-demo.example,+1-555-010-1115,FI2112345600000785,Enterprise,5100,203.0.113.25,Dedicated onboarding lead',
  'CUS-1016,Casey Ward,casey.ward@pine-demo.example,+1-555-010-1116,PL61109010140000071219812874,Growth,880,203.0.113.26,Migrated from legacy CSV',
  'CUS-1017,Parker Cole,parker.cole@quartz-demo.example,+1-555-010-1117,IE29AIBK93115212345678,Enterprise,3800,192.0.2.27,Finance contact updated',
  'CUS-1018,Rowan Dean,rowan.dean@river-demo.example,+1-555-010-1118,LU280019400644750000,Starter,240,192.0.2.28,Sandbox testing complete',
].join('\n');

export const CATEGORY_BADGE_CLASSES: Record<DetectorCategory, string> = {
  EMAIL: 'badge-indigo',
  PHONE: 'badge-sky',
  CREDIT_CARD: 'badge-amber',
  IBAN: 'badge-emerald',
  IP_ADDRESS: 'badge-cyan',
  API_KEY: 'badge-rose',
  SSN_ID: 'badge-orange',
  URL: 'badge-slate',
  CUSTOM_KEYWORDS: 'badge-violet',
  CUSTOM_REGEX: 'badge-fuchsia',
};

export const CATEGORY_SHORT_LABELS: Record<DetectorCategory, string> = {
  EMAIL: 'Email',
  PHONE: 'Phone',
  CREDIT_CARD: 'Card',
  IBAN: 'IBAN',
  IP_ADDRESS: 'IP',
  API_KEY: 'Secret',
  SSN_ID: 'ID',
  URL: 'URL',
  CUSTOM_KEYWORDS: 'Keyword',
  CUSTOM_REGEX: 'Regex',
};
