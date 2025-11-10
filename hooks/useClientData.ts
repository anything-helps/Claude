import { useState, useCallback } from 'react';
import type {
  Client,
  Update,
  Discussion,
  ClientFCSAssessment,
  Document,
  ContactLog,
  StabilityPlan,
  Notification,
  ETRRequest,
  ClientStatus,
  OnboardingStatus,
  HousingStatus,
  ContactMethod,
  ContactOutcome,
  DARPNote,
  EligibilityResult
} from '../types';
import { ClientStatus as CS, OnboardingStatus as OS, HousingStatus as HS, ContactMethod as CM, ContactOutcome as CO } from '../types';

// Mock data initialization
const initialClients: Client[] = [
  {
    id: '1',
    firstName: 'Sarah',
    lastName: 'Johnson',
    dateOfBirth: '1985-03-15',
    ssn: '***-**-1234',
    medicaidId: 'MC123456789',
    phone: '(555) 123-4567',
    email: 'sarah.j@email.com',
    address: '123 Main St, Apt 4B',
    emergencyContact: {
      name: 'Mary Johnson',
      relationship: 'Mother',
      phone: '(555) 987-6543'
    },
    status: CS.Active,
    onboardingStatus: OS.Complete,
    housingStatus: HS.Sheltered,
    caseManager: 'Jessica Martinez',
    enrollmentDate: '2024-01-15',
    lastUpdated: '2025-11-08',
    eligibilityStatus: 'Eligible',
    tags: ['Mental Health', 'Housing']
  },
  {
    id: '2',
    firstName: 'Marcus',
    lastName: 'Williams',
    dateOfBirth: '1992-07-22',
    medicaidId: 'MC987654321',
    phone: '(555) 234-5678',
    status: CS.Onboarding,
    onboardingStatus: OS.StabilityPlanCreated,
    housingStatus: HS.Unsheltered,
    caseManager: 'Jessica Martinez',
    enrollmentDate: '2025-10-28',
    lastUpdated: '2025-11-09',
    consentSignature: 'data:image/png;base64,mock-signature-data',
    consentDate: '2025-10-28',
    eligibilityStatus: 'Eligible',
    tags: ['Substance Use', 'Homeless']
  },
  {
    id: '3',
    firstName: 'Emily',
    lastName: 'Chen',
    dateOfBirth: '1978-11-30',
    medicaidId: 'MC456789123',
    phone: '(555) 345-6789',
    email: 'emily.chen@email.com',
    status: CS.Active,
    onboardingStatus: OS.Complete,
    housingStatus: HS.Housed,
    caseManager: 'David Thompson',
    enrollmentDate: '2024-06-10',
    lastUpdated: '2025-11-05',
    eligibilityStatus: 'Eligible',
    tags: ['Mental Health']
  }
];

const initialUpdates: Update[] = [
  {
    id: 'u1',
    clientId: '1',
    date: '2025-11-08',
    author: 'Jessica Martinez',
    type: 'darp',
    darpNote: {
      description: 'Met with client at shelter for weekly check-in. Client appeared well-groomed and engaged throughout the 45-minute session.',
      assessment: 'Client reports improved mood and sleep patterns. Still experiencing anxiety related to housing search. Medication compliance is good.',
      response: 'Client was receptive to discussing housing options and completed three housing applications during our meeting.',
      plan: 'Follow up next week to check on housing applications. Schedule psychiatric appointment for medication review. Continue weekly supportive counseling.'
    }
  },
  {
    id: 'u2',
    clientId: '1',
    date: '2025-11-01',
    author: 'Jessica Martinez',
    type: 'text',
    content: 'Phone check-in with client. She reported attending all scheduled appointments this week and is feeling optimistic about her progress.'
  },
  {
    id: 'u3',
    clientId: '2',
    date: '2025-11-09',
    author: 'Jessica Martinez',
    type: 'text',
    content: 'Completed initial stability plan with client. Identified three main goals: obtain stable housing, connect with substance use treatment, and secure employment.'
  },
  {
    id: 'u4',
    clientId: '3',
    date: '2025-11-05',
    author: 'David Thompson',
    type: 'darp',
    darpNote: {
      description: 'Home visit conducted. Client was home and welcomed me in. Apartment was clean and organized.',
      assessment: 'Client is maintaining stable housing and reports feeling more confident in managing her mental health symptoms. Some concerns about financial stability.',
      response: 'Client engaged positively in discussion about budgeting and financial planning. Agreed to meet with financial coach.',
      plan: 'Coordinate with financial coach for appointment next week. Continue biweekly home visits. Client to follow up with psychiatrist for medication management.'
    }
  }
];

const initialAssessments: ClientFCSAssessment[] = [
  {
    id: 'a1',
    clientId: '1',
    assessmentDate: '2024-01-15',
    authorizationStart: '2024-01-15',
    authorizationEnd: '2024-07-15',
    authorizedUnits: 240,
    usedUnits: 180,
    assessmentType: 'Initial',
    completedBy: 'Jessica Martinez',
    notes: 'Client meets criteria for FCS services due to mental health diagnosis and housing instability.'
  },
  {
    id: 'a2',
    clientId: '1',
    assessmentDate: '2024-07-10',
    authorizationStart: '2024-07-15',
    authorizationEnd: '2025-01-15',
    authorizedUnits: 240,
    usedUnits: 120,
    assessmentType: 'Reassessment',
    completedBy: 'Jessica Martinez',
    notes: 'Client continues to benefit from services. Making good progress on housing goals.'
  }
];

const initialDocuments: Document[] = [
  {
    id: 'd1',
    clientId: '1',
    name: 'Release_of_Information_Signed.pdf',
    type: 'application/pdf',
    uploadDate: '2024-01-15',
    uploadedBy: 'Jessica Martinez',
    size: 245000
  },
  {
    id: 'd2',
    clientId: '1',
    name: 'Housing_Application_Downtown.pdf',
    type: 'application/pdf',
    uploadDate: '2025-11-08',
    uploadedBy: 'Jessica Martinez',
    size: 189000
  }
];

const initialContactLogs: ContactLog[] = [
  {
    id: 'c1',
    clientId: '1',
    date: '2025-11-08',
    method: CM.InPerson,
    outcome: CO.Successful,
    notes: 'Weekly check-in at shelter',
    attemptedBy: 'Jessica Martinez'
  },
  {
    id: 'c2',
    clientId: '1',
    date: '2025-11-01',
    method: CM.Phone,
    outcome: CO.Successful,
    notes: 'Phone check-in',
    attemptedBy: 'Jessica Martinez'
  }
];

const initialDiscussions: Discussion[] = [
  {
    id: 'disc1',
    clientId: '1',
    date: '2025-11-07',
    author: 'Jessica Martinez',
    subject: 'Housing Application Support',
    content: 'Client is ready to apply for permanent housing. Should we prioritize downtown locations or consider suburban options?',
    replies: [
      {
        id: 'r1',
        date: '2025-11-07',
        author: 'David Thompson',
        content: 'I\'d suggest focusing on locations near public transit since client doesn\'t have a car. Downtown might be better.'
      }
    ]
  }
];

const initialStabilityPlans: StabilityPlan[] = [
  {
    id: 'sp1',
    clientId: '1',
    problemStatement: 'Client is experiencing housing instability and anxiety related to housing search. Needs support with daily living skills and mental health management.',
    strengths: 'Client is motivated, medication compliant, has strong family support, good problem-solving skills, and maintains regular contact with case manager.',
    objectives: [
      {
        id: 'obj1',
        goal: 'Client will secure and maintain stable permanent housing within 90 days',
        targetDate: '2025-02-08',
        actionSteps: [
          { id: 'step1', description: 'Complete 3 housing applications per week', completed: false, assignedTo: 'Sarah Johnson' },
          { id: 'step2', description: 'Attend housing orientation sessions', completed: true, assignedTo: 'Sarah Johnson' },
          { id: 'step3', description: 'Save $500 for moving costs', completed: false, assignedTo: 'Sarah Johnson' }
        ]
      },
      {
        id: 'obj2',
        goal: 'Client will demonstrate improved coping skills for managing anxiety within 60 days',
        targetDate: '2025-01-08',
        actionSteps: [
          { id: 'step4', description: 'Practice deep breathing exercises daily', completed: false, assignedTo: 'Sarah Johnson' },
          { id: 'step5', description: 'Attend weekly therapy sessions', completed: true, assignedTo: 'Sarah Johnson' }
        ]
      }
    ],
    createdDate: '2024-01-15',
    lastModified: '2025-11-08',
    createdBy: 'Jessica Martinez'
  },
  {
    id: 'sp2',
    clientId: '2',
    problemStatement: 'Client is experiencing homelessness and struggling with substance use. Needs immediate housing and connection to treatment services.',
    strengths: 'Client is willing to engage in services, has construction skills, strong work ethic, and supportive sister in the area.',
    objectives: [
      {
        id: 'obj3',
        goal: 'Client will obtain stable housing within 120 days',
        actionSteps: [
          { id: 'step6', description: 'Complete intake at emergency shelter', completed: true, assignedTo: 'Marcus Williams' },
          { id: 'step7', description: 'Work with housing specialist to identify options', completed: false, assignedTo: 'Marcus Williams' }
        ]
      }
    ],
    createdDate: '2025-10-28',
    lastModified: '2025-11-09',
    createdBy: 'Jessica Martinez'
  }
];

const initialNotifications: Notification[] = [
  {
    id: 'n1',
    message: 'Sarah Johnson has 3 pending housing applications requiring follow-up',
    type: 'info',
    date: '2025-11-09',
    read: false,
    clientId: '1'
  },
  {
    id: 'n2',
    message: 'Marcus Williams assessment due in 7 days',
    type: 'warning',
    date: '2025-11-08',
    read: false,
    clientId: '2'
  }
];

export function useClientData() {
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [updates, setUpdates] = useState<Update[]>(initialUpdates);
  const [assessments, setAssessments] = useState<ClientFCSAssessment[]>(initialAssessments);
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [contactLogs, setContactLogs] = useState<ContactLog[]>(initialContactLogs);
  const [discussions, setDiscussions] = useState<Discussion[]>(initialDiscussions);
  const [stabilityPlans, setStabilityPlans] = useState<StabilityPlan[]>(initialStabilityPlans);
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [etrRequests, setEtrRequests] = useState<ETRRequest[]>([]);

  // Client operations
  const getClient = useCallback((id: string) => {
    return clients.find(c => c.id === id);
  }, [clients]);

  const updateClient = useCallback((id: string, updates: Partial<Client>) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, ...updates, lastUpdated: new Date().toISOString().split('T')[0] } : c));
  }, []);

  const enrollClient = useCallback((client: Omit<Client, 'id' | 'lastUpdated' | 'enrollmentDate'>) => {
    const newClient: Client = {
      ...client,
      id: Date.now().toString(),
      enrollmentDate: new Date().toISOString().split('T')[0],
      lastUpdated: new Date().toISOString().split('T')[0]
    };

    setClients(prev => [...prev, newClient]);

    // Create a blank stability plan
    const newPlan: StabilityPlan = {
      id: `sp${Date.now()}`,
      clientId: newClient.id,
      problemStatement: '',
      strengths: '',
      objectives: [],
      createdDate: new Date().toISOString().split('T')[0],
      lastModified: new Date().toISOString().split('T')[0],
      createdBy: client.caseManager
    };

    setStabilityPlans(prev => [...prev, newPlan]);

    // Add system update
    addUpdate({
      clientId: newClient.id,
      author: 'System',
      type: 'system',
      content: `Client ${client.firstName} ${client.lastName} enrolled in program`
    });

    return newClient.id;
  }, []);

  const disenrollClient = useCallback((clientId: string, reason: string) => {
    updateClient(clientId, { status: CS.Disenrolled });
    addUpdate({
      clientId,
      author: 'System',
      type: 'system',
      content: `Client disenrolled. Reason: ${reason}`
    });
  }, [updateClient]);

  const updateClientStatus = useCallback((clientId: string, status: ClientStatus, onboardingStatus?: OnboardingStatus) => {
    const updates: Partial<Client> = { status };
    if (onboardingStatus) {
      updates.onboardingStatus = onboardingStatus;
    }
    updateClient(clientId, updates);
  }, [updateClient]);

  // Update operations
  const getClientUpdates = useCallback((clientId: string) => {
    return updates.filter(u => u.clientId === clientId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [updates]);

  const addUpdate = useCallback((update: Omit<Update, 'id' | 'date'>) => {
    const newUpdate: Update = {
      ...update,
      id: `u${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    setUpdates(prev => [...prev, newUpdate]);

    // Update client's lastUpdated
    setClients(prev => prev.map(c => c.id === update.clientId ? { ...c, lastUpdated: newUpdate.date } : c));

    return newUpdate.id;
  }, []);

  // Assessment operations
  const getClientAssessments = useCallback((clientId: string) => {
    return assessments.filter(a => a.clientId === clientId).sort((a, b) => new Date(b.assessmentDate).getTime() - new Date(a.assessmentDate).getTime());
  }, [assessments]);

  const addAssessment = useCallback((assessment: Omit<ClientFCSAssessment, 'id'>) => {
    const newAssessment: ClientFCSAssessment = {
      ...assessment,
      id: `a${Date.now()}`
    };
    setAssessments(prev => [...prev, newAssessment]);
    return newAssessment.id;
  }, []);

  const updateAssessment = useCallback((id: string, updates: Partial<ClientFCSAssessment>) => {
    setAssessments(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
  }, []);

  // Document operations
  const getClientDocuments = useCallback((clientId: string) => {
    return documents.filter(d => d.clientId === clientId).sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
  }, [documents]);

  const addDocument = useCallback((doc: Omit<Document, 'id' | 'uploadDate'>) => {
    const newDoc: Document = {
      ...doc,
      id: `d${Date.now()}`,
      uploadDate: new Date().toISOString().split('T')[0]
    };
    setDocuments(prev => [...prev, newDoc]);
    return newDoc.id;
  }, []);

  // Contact log operations
  const getClientContactLogs = useCallback((clientId: string) => {
    return contactLogs.filter(c => c.clientId === clientId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [contactLogs]);

  const addContactLog = useCallback((log: Omit<ContactLog, 'id' | 'date'>) => {
    const newLog: ContactLog = {
      ...log,
      id: `c${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    setContactLogs(prev => [...prev, newLog]);
    return newLog.id;
  }, []);

  // Discussion operations
  const getClientDiscussions = useCallback((clientId: string) => {
    return discussions.filter(d => d.clientId === clientId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [discussions]);

  const addDiscussion = useCallback((discussion: Omit<Discussion, 'id' | 'date'>) => {
    const newDiscussion: Discussion = {
      ...discussion,
      id: `disc${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    setDiscussions(prev => [...prev, newDiscussion]);
    return newDiscussion.id;
  }, []);

  const addDiscussionReply = useCallback((discussionId: string, reply: Omit<Discussion['replies'][0], 'id' | 'date'>) => {
    setDiscussions(prev => prev.map(d => {
      if (d.id === discussionId) {
        return {
          ...d,
          replies: [...d.replies, {
            ...reply,
            id: `r${Date.now()}`,
            date: new Date().toISOString().split('T')[0]
          }]
        };
      }
      return d;
    }));
  }, []);

  // Stability plan operations
  const getClientStabilityPlan = useCallback((clientId: string) => {
    return stabilityPlans.find(p => p.clientId === clientId);
  }, [stabilityPlans]);

  const updateStabilityPlan = useCallback((planId: string, updates: Partial<StabilityPlan>) => {
    setStabilityPlans(prev => prev.map(p => p.id === planId ? { ...p, ...updates, lastModified: new Date().toISOString().split('T')[0] } : p));
  }, []);

  // Notification operations
  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'date' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `n${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      read: false
    };
    setNotifications(prev => [newNotification, ...prev]);
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  // Eligibility operations
  const runEligibilityCheck = useCallback((clientId: string, result: EligibilityResult) => {
    updateClient(clientId, {
      eligibilityStatus: result.isEligible ? 'Eligible' : 'Ineligible',
      eligibilityCheckDate: result.checkDate
    });
  }, [updateClient]);

  // ETR operations
  const getClientETRRequests = useCallback((clientId: string) => {
    return etrRequests.filter(e => e.clientId === clientId);
  }, [etrRequests]);

  const addETRRequest = useCallback((request: Omit<ETRRequest, 'id' | 'requestDate'>) => {
    const newRequest: ETRRequest = {
      ...request,
      id: `etr${Date.now()}`,
      requestDate: new Date().toISOString().split('T')[0]
    };
    setEtrRequests(prev => [...prev, newRequest]);
    return newRequest.id;
  }, []);

  const updateETRRequest = useCallback((id: string, updates: Partial<ETRRequest>) => {
    setEtrRequests(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  }, []);

  return {
    // Data
    clients,
    updates,
    assessments,
    documents,
    contactLogs,
    discussions,
    stabilityPlans,
    notifications,
    etrRequests,

    // Client operations
    getClient,
    updateClient,
    enrollClient,
    disenrollClient,
    updateClientStatus,

    // Update operations
    getClientUpdates,
    addUpdate,

    // Assessment operations
    getClientAssessments,
    addAssessment,
    updateAssessment,

    // Document operations
    getClientDocuments,
    addDocument,

    // Contact log operations
    getClientContactLogs,
    addContactLog,

    // Discussion operations
    getClientDiscussions,
    addDiscussion,
    addDiscussionReply,

    // Stability plan operations
    getClientStabilityPlan,
    updateStabilityPlan,

    // Notification operations
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,

    // Eligibility operations
    runEligibilityCheck,

    // ETR operations
    getClientETRRequests,
    addETRRequest,
    updateETRRequest
  };
}
