import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Eye,
  Lock,
  Mail,
  Scale,
  Server,
  Shield,
  ShieldCheck,
  Terminal,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';

export type LegalDocKind = 'privacy' | 'terms';

export interface LegalSectionMeta {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const PRIVACY_LAST_UPDATED = 'September 10, 2026';
export const TERMS_LAST_UPDATED = 'September 10, 2026';

export const PRIVACY_SECTIONS: LegalSectionMeta[] = [
  { id: 'summary', label: 'Executive Summary', icon: CheckCircle2 },
  { id: 'collection', label: '1. Information We Collect', icon: Eye },
  { id: 'code-privacy', label: '2. Candidate Code & Sandbox', icon: Cpu },
  { id: 'proctoring', label: '3. Proctoring & Telemetry', icon: Shield },
  { id: 'usage', label: '4. How We Use Data', icon: Database },
  { id: 'cookies', label: '5. Cookies & Local Storage', icon: Lock },
  { id: 'infrastructure', label: '6. Sub-processors & Cloud', icon: Server },
  { id: 'security', label: '7. Encryption & Security', icon: Lock },
  { id: 'rights', label: '8. Candidate Rights & Erasure', icon: UserCheck },
  { id: 'contact', label: '9. Contact & Privacy Office', icon: Mail },
];

export const TERMS_SECTIONS: LegalSectionMeta[] = [
  { id: 'summary', label: 'Executive Summary', icon: CheckCircle2 },
  { id: 'acceptance', label: '1. Acceptance & Eligibility', icon: UserCheck },
  { id: 'accounts', label: '2. Accounts & Security', icon: ShieldCheck },
  { id: 'license', label: '3. Intellectual Property', icon: BookOpen },
  { id: 'assessments', label: '4. Assessments & Proctoring', icon: Terminal },
  { id: 'code-sandbox', label: '5. Sandbox & Fair Compute', icon: Cpu },
  { id: 'conduct', label: '6. Prohibited Activities', icon: AlertTriangle },
  { id: 'availability', label: '7. Service Availability', icon: Clock },
  { id: 'liability', label: '8. Limitation of Liability', icon: Scale },
  { id: 'termination', label: '9. Suspension & Termination', icon: Shield },
  { id: 'contact', label: '10. Legal Inquiries & Contact', icon: Mail },
];
