import type { Patient, PortalField, ChaosEvent } from "./types";

// SYNTHETIC DATA ONLY — no real PHI.
// Explicitly stated in README + audit report footer.

export const patients: Patient[] = [
  {
    id: "john-doe",
    mrn: "MRN-5582104",
    caseId: "PA-2026-0842",
    firstName: "John",
    lastName: "Doe",
    dob: "1985-03-12",
    sex: "M",
    memberIds: { "Acme Insurance": "AC123456789" },
    payer: "Acme Insurance",
    payerPortalUrl: "/portal?patient=john-doe",
    address: {
      street: "1842 Maple Grove Ln",
      city: "Memorial",
      state: "OR",
      zip: "97001",
    },
    phone: "(503) 555-0142",
    emergencyContact: { name: "Jane Doe", relation: "Spouse", phone: "(503) 555-0143" },
    plan: "Acme PPO Gold — Plan ID 4400-G",
    order: {
      cpt: "27447",
      cptDescription: "Total knee arthroplasty, right knee",
      laterality: "Right",
      orderingProvider: "Dr. Sarah Chen, MD",
      npi: "1982766550",
      facility: "Memorial Orthopedic Surgery Center",
      serviceDate: "2026-08-18",
    },
    diagnosis: {
      icd10: "M17.11",
      description: "Unilateral primary osteoarthritis, right knee",
    },
    supporting: [
      "6 weeks physical therapy (Apr–May 2026) — minimal improvement",
      "Standing AP/lateral X-ray (2026-06-02): medial joint space < 2mm, osteophytes",
      "Failed NSAIDs + intra-articular corticosteroid injection (2026-06-20)",
      "BMI 29.4, non-smoker, cleared for surgery by primary care",
    ],
    notes: [
      {
        author: "Dr. Sarah Chen, MD",
        date: "2026-07-15",
        body: "Patient presents with progressive right knee pain x 14 months. Conservative management exhausted: 6 weeks PT, NSAIDs, corticosteroid injection with only 3 weeks relief. X-ray confirms advanced medial compartment OA. Functional limitation now impacts ADLs. Recommend right TKA (CPT 27447). Medical necessity per Acme PA-27447 criteria documented.",
      },
      {
        author: "Dr. Sarah Chen, MD",
        date: "2026-07-22",
        body: "Follow-up: pain 7/10, night pain present. Patient understands procedure, risks, rehab timeline. Surgery date requested 2026-08-18. Prior auth submitted to Acme Insurance today.",
      },
    ],
    status: "pending",
    priority: "urgent",
    submittedVia: null,
    lastUpdated: "2026-07-31 08:14",
  },
  {
    id: "maria-garcia",
    mrn: "MRN-4419087",
    caseId: "PA-2026-0813",
    firstName: "Maria",
    lastName: "Garcia",
    dob: "1972-11-04",
    sex: "F",
    memberIds: { "BlueCross Shield": "BCS-882104" },
    payer: "BlueCross Shield",
    payerPortalUrl: "/portal?patient=maria-garcia",
    address: {
      street: "905 Cedar Ct",
      city: "Memorial",
      state: "OR",
      zip: "97001",
    },
    phone: "(503) 555-0188",
    emergencyContact: { name: "Luis Garcia", relation: "Son", phone: "(503) 555-0190" },
    plan: "BlueCross PPO Silver — Plan ID 2200-S",
    order: {
      cpt: "43270",
      cptDescription: "Esophagogastroduodenoscopy (EGD) with foreign body removal",
      laterality: "",
      orderingProvider: "Dr. Aaron Patel, MD",
      npi: "1730455281",
      facility: "Memorial Endoscopy Suite",
      serviceDate: "2026-08-12",
    },
    diagnosis: {
      icd10: "T18.2XXA",
      description: "Foreign body in stomach, initial encounter",
    },
    supporting: ["CT abdomen confirms foreign body", "Symptomatic — early satiety, epigastric pain"],
    notes: [
      {
        author: "Dr. Aaron Patel, MD",
        date: "2026-07-28",
        body: "CT confirms retained foreign body in gastric antrum. Symptomatic. EGD with removal indicated within 14 days.",
      },
    ],
    status: "in_review",
    priority: "high",
    submittedVia: "coasty",
    lastUpdated: "2026-07-31 07:52",
  },
  {
    id: "robert-lee",
    mrn: "MRN-7753120",
    caseId: "PA-2026-0805",
    firstName: "Robert",
    lastName: "Lee",
    dob: "1990-06-21",
    sex: "M",
    memberIds: { "Acme Insurance": "AC7782011" },
    payer: "Acme Insurance",
    payerPortalUrl: "/portal?patient=robert-lee",
    address: {
      street: "33 Birchwood Dr",
      city: "Springfield",
      state: "OR",
      zip: "97477",
    },
    phone: "(541) 555-0110",
    emergencyContact: { name: "Helen Lee", relation: "Mother", phone: "(541) 555-0111" },
    plan: "Acme PPO Gold — Plan ID 4400-G",
    order: {
      cpt: "70553",
      cptDescription: "MRI brain with and without contrast",
      laterality: "",
      orderingProvider: "Dr. Naomi Okafor, MD",
      npi: "1204663901",
      facility: "Memorial Imaging Center",
      serviceDate: "2026-08-15",
    },
    diagnosis: {
      icd10: "G43.709",
      description: "Chronic migraine without aura, intractable, not in status migrainosus",
    },
    supporting: [
      "3+ months chronic migraine, failed 2 prophylactic agents",
      "Neuro exam: new visual symptoms — imaging to exclude secondary cause",
    ],
    notes: [
      {
        author: "Dr. Naomi Okafor, MD",
        date: "2026-07-26",
        body: "Chronic migraine, new visual aura pattern. MRI brain w/ & w/o contrast indicated to exclude secondary etiology.",
      },
    ],
    status: "pending",
    priority: "standard",
    submittedVia: null,
    lastUpdated: "2026-07-30 16:20",
  },
  {
    id: "amelia-thompson",
    mrn: "MRN-3301845",
    caseId: "PA-2026-0798",
    firstName: "Amelia",
    lastName: "Thompson",
    dob: "2001-09-30",
    sex: "F",
    memberIds: { "BlueCross Shield": "BCS-551209" },
    payer: "BlueCross Shield",
    payerPortalUrl: "/portal?patient=amelia-thompson",
    address: {
      street: "1208 Linden Ave",
      city: "Memorial",
      state: "OR",
      zip: "97001",
    },
    phone: "(503) 555-0177",
    emergencyContact: { name: "Carol Thompson", relation: "Mother", phone: "(503) 555-0178" },
    plan: "BlueCross PPO Silver — Plan ID 2200-S",
    order: {
      cpt: "93306",
      cptDescription: "Echocardiogram, transthoracic, complete with Doppler",
      laterality: "",
      orderingProvider: "Dr. Vikram Rao, MD",
      npi: "1558842103",
      facility: "Memorial Cardiology",
      serviceDate: "2026-08-10",
    },
    diagnosis: {
      icd10: "I34.0",
      description: "Nonrheumatic mitral (nonrheumatic) insufficiency",
    },
    supporting: ["Grade 2/6 holosystolic murmur on exam", "Exertional dyspnea 2 weeks"],
    notes: [
      {
        author: "Dr. Vikram Rao, MD",
        date: "2026-07-24",
        body: "New murmur + exertional dyspnea. TTE indicated to characterize suspected mitral regurgitation.",
      },
    ],
    status: "submitted",
    priority: "standard",
    submittedVia: "coasty",
    lastUpdated: "2026-07-30 11:05",
    referenceNumber: "BCS-PA-992104",
  },
  {
    id: "david-okonkwo",
    mrn: "MRN-9920145",
    caseId: "PA-2026-0779",
    firstName: "David",
    lastName: "Okonkwo",
    dob: "1965-02-08",
    sex: "M",
    memberIds: { "Acme Insurance": "AC2204881" },
    payer: "Acme Insurance",
    payerPortalUrl: "/portal?patient=david-okonkwo",
    address: {
      street: "4712 Highland Rd",
      city: "Eugene",
      state: "OR",
      zip: "97405",
    },
    phone: "(541) 555-0202",
    emergencyContact: { name: "Grace Okonkwo", relation: "Spouse", phone: "(541) 555-0203" },
    plan: "Acme PPO Gold — Plan ID 4400-G",
    order: {
      cpt: "45378",
      cptDescription: "Colonoscopy with biopsy",
      laterality: "",
      orderingProvider: "Dr. Aaron Patel, MD",
      npi: "1730455281",
      facility: "Memorial Endoscopy Suite",
      serviceDate: "2026-08-14",
    },
    diagnosis: {
      icd10: "K92.2",
      description: "Gastrointestinal hemorrhage, unspecified",
    },
    supporting: ["Hemoccult positive x 3", "Hgb 10.8 (down from 13.2)", "Age 61, due for screening"],
    notes: [
      {
        author: "Dr. Aaron Patel, MD",
        date: "2026-07-20",
        body: "GI bleed, occult, anemia. Colonoscopy with biopsy indicated for diagnostic workup.",
      },
    ],
    status: "denied",
    priority: "high",
    submittedVia: "rpa",
    lastUpdated: "2026-07-29 14:40",
  },
];

export function getPatient(id: string): Patient | undefined {
  return patients.find((p) => p.id === id);
}

export const heroPatient = patients[0]; // john-doe

// ---- Portal form fields (the prior-auth form Coasty must fill) ----
export function portalFieldsFor(patient: Patient): PortalField[] {
  return [
    {
      key: "firstName",
      label: "Patient First Name",
      value: patient.firstName,
      type: "text",
      source: "Demographics",
    },
    {
      key: "lastName",
      label: "Patient Last Name",
      value: patient.lastName,
      type: "text",
      source: "Demographics",
    },
    {
      key: "dob",
      label: "Date of Birth",
      value: patient.dob,
      type: "date",
      source: "Demographics",
    },
    {
      key: "memberId",
      label: "Member ID",
      value: patient.memberIds[patient.payer] ?? "",
      type: "text",
      source: "Insurance",
    },
    {
      key: "icd10",
      label: "Diagnosis Code (ICD-10)",
      value: patient.diagnosis.icd10,
      type: "text",
      source: "Orders & Diagnoses",
    },
    {
      key: "cpt",
      label: "Procedure Code (CPT)",
      value: patient.order.cpt,
      type: "text",
      source: "Orders & Diagnoses",
    },
    {
      key: "provider",
      label: "Ordering Provider",
      value: patient.order.orderingProvider,
      type: "select",
      options: [
        "Dr. Sarah Chen, MD",
        "Dr. Aaron Patel, MD",
        "Dr. Naomi Okafor, MD",
        "Dr. Vikram Rao, MD",
      ],
      source: "Orders & Diagnoses",
    },
    {
      key: "facility",
      label: "Facility",
      value: patient.order.facility,
      type: "text",
      source: "Orders & Diagnoses",
    },
    {
      key: "serviceDate",
      label: "Service Date",
      value: patient.order.serviceDate,
      type: "date",
      source: "Orders & Diagnoses",
    },
    {
      key: "notes",
      label: "Medical Necessity Notes",
      value: patient.notes[0]?.body ?? "",
      type: "textarea",
      source: "Clinical Notes",
    },
  ];
}

// ---- The 6 chaos events, staged over a ~30s run ----
export const CHAOS_EVENTS: ChaosEvent[] = [
  {
    type: "move_submit",
    label: "Submit button relocated",
    description: "Submit button teleported to the opposite corner of the form.",
    triggerAt: 45,
  },
  {
    type: "label_change",
    label: "Field label changed",
    description: "“Member ID” label changed to “Subscriber Number”.",
    triggerAt: 55,
  },
  {
    type: "modal_interruption",
    label: "Session timeout modal",
    description: "A “Session timeout — Continue?” modal appeared over the form.",
    triggerAt: 65,
  },
  {
    type: "hide_field",
    label: "Field collapsed",
    description: "“Service Date” collapsed behind an accordion.",
    triggerAt: 75,
  },
  {
    type: "dropdown_shuffle",
    label: "Dropdown reordered",
    description: "Ordering Provider dropdown options were shuffled.",
    triggerAt: 85,
  },
  {
    type: "validation_surprise",
    label: "Validation surprise",
    description: "Member ID field now requires a hyphenated format (XXX-XXXXXXX).",
    triggerAt: 95,
  },
  {
    type: "cookie_banner",
    label: "Cookie consent banner",
    description: "A GDPR cookie consent banner dropped over the entire form.",
    triggerAt: 105,
  },
  {
    type: "slow_loading",
    label: "Slow network throttled",
    description: "The portal simulated a slow connection — elements rendered progressively with delay.",
    triggerAt: 115,
  },
];

export function chaosByType(type: string): ChaosEvent | undefined {
  return CHAOS_EVENTS.find((e) => e.type === type);
}
