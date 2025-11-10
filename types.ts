// Core data models and enums for Pathfinders Client Management System

export enum ClientStatus {
  Active = 'Active',
  Onboarding = 'Onboarding',
  Inactive = 'Inactive',
  Exited = 'Exited',
  Waitlisted = 'Waitlisted',
  Disenrolled = 'Disenrolled'
}

export enum OnboardingStatus {
  ConsentSigned = 'Consent Signed',
  InitialAssessment = 'Initial Assessment',
  StabilityPlanCreated = 'Stability Plan Created',
  FirstServiceContact = 'First Service Contact',
  Complete = 'Complete'
}

export enum HousingStatus {
  Sheltered = 'Sheltered',
  Unsheltered = 'Unsheltered',
  Housed = 'Housed',
  AtRisk = 'At Risk'
}

export enum ContactMethod {
  Phone = 'Phone',
  Text = 'Text',
  Email = 'Email',
  InPerson = 'In-Person',
  Mail = 'Mail'
}

export enum ContactOutcome {
  Successful = 'Successful',
  NoAnswer = 'No Answer',
  LeftMessage = 'Left Message',
  WrongNumber = 'Wrong Number',
  Refused = 'Refused'
}

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  ssn?: string;
  medicaidId?: string;
  phone?: string;
  email?: string;
  address?: string;
  emergencyContact?: {
    name: string;
    relationship: string;
    phone: string;
  };
  status: ClientStatus;
  onboardingStatus?: OnboardingStatus;
  housingStatus: HousingStatus;
  caseManager: string;
  enrollmentDate: string;
  lastUpdated: string;
  consentSignature?: string;
  consentDate?: string;
  homelessAttestationClientSig?: string;
  homelessAttestationCMSig?: string;
  homelessAttestationDate?: string;
  eligibilityStatus?: 'Eligible' | 'Ineligible' | 'Pending';
  eligibilityCheckDate?: string;
  tags?: string[];
}

export interface DARPNote {
  description: string;
  assessment: string;
  response: string;
  plan: string;
}

export interface Update {
  id: string;
  clientId: string;
  date: string;
  author: string;
  type: 'text' | 'darp' | 'system';
  content?: string;
  darpNote?: DARPNote;
}

export interface Discussion {
  id: string;
  clientId: string;
  date: string;
  author: string;
  subject: string;
  content: string;
  replies: Array<{
    id: string;
    date: string;
    author: string;
    content: string;
  }>;
}

export interface ClientFCSAssessment {
  id: string;
  clientId: string;
  assessmentDate: string;
  authorizationStart: string;
  authorizationEnd: string;
  authorizedUnits: number;
  usedUnits: number;
  assessmentType: 'Initial' | 'Reassessment' | 'Annual';
  completedBy: string;
  notes?: string;
}

export interface Document {
  id: string;
  clientId: string;
  name: string;
  type: string;
  uploadDate: string;
  uploadedBy: string;
  size: number;
  url?: string;
}

export interface ContactLog {
  id: string;
  clientId: string;
  date: string;
  method: ContactMethod;
  outcome: ContactOutcome;
  notes?: string;
  attemptedBy: string;
}

export interface ActionStep {
  id: string;
  description: string;
  completed: boolean;
  dueDate?: string;
  assignedTo?: string;
}

export interface Objective {
  id: string;
  goal: string;
  targetDate?: string;
  actionSteps: ActionStep[];
}

export interface StabilityPlan {
  id: string;
  clientId: string;
  problemStatement: string;
  strengths: string;
  objectives: Objective[];
  createdDate: string;
  lastModified: string;
  createdBy: string;
}

export interface Notification {
  id: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  date: string;
  read: boolean;
  clientId?: string;
}

export interface EligibilityResult {
  clientId: string;
  checkDate: string;
  isEligible: boolean;
  reason?: string;
  criteria: {
    hasMedicaid: boolean;
    meetsAgeRequirement: boolean;
    inTargetPopulation: boolean;
  };
}

export interface ETRRequest {
  id: string;
  clientId: string;
  requestDate: string;
  requestedBy: string;
  justification: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Denied';
  submittedDate?: string;
  reviewedDate?: string;
  reviewNotes?: string;
}

export interface MiraMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
