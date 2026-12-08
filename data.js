/* ==========================================================================
   CrisisOps – ES6 UML Domain Classes, Indian Demo Dataset & Persistence
   ========================================================================== */

// ==================== EDITABLE TEAM & COLLEGE CONFIG ====================
// Edit your team details below in one place for the "Team & SIH" modal:
const TEAM_CONFIG = {
  projectTitle: 'CrisisOps – Disaster Management and Emergency Assistance Portal',
  sihId: 'SIH26206',
  sihTheme: 'Student Innovation: Disaster Management',
  college: 'B.M.S College of Engineering',
  department: 'Computer Science & Engineering (OOM Mini Project)',
  batch: 'Section L • Batch 2024-2028',
  members: [
    { role: 'Team Leader', name: 'Abhilash Arya', usn: '1WA24CS010', focus: 'UML Architecture & State Machine' },
    { role: 'Member 2', name: 'Zayed Ahmed Khan', usn: '1BM24CS341', focus: '3D CSS Motion & Responsive Layout' },
    { role: 'Member 3', name: 'Aatish Sharma', usn: '1WA24CS005', focus: 'Leaflet Maps & IndexedDB/Storage' },
    { role: 'Member 4', name: 'Aatman Vijay', usn: '1WA24CS006', focus: 'SRS Verification & UML Diagrams' }
  ]
};

const FR_MATRIX = [
  { id: 'FR01', name: 'Citizen Registration & Profile', actor: 'Citizen', where: 'Auth Modal → Citizen Register' },
  { id: 'FR02', name: 'Role-Based Authentication & Validation', actor: 'User', where: 'Auth Modal → Login (alt guard)' },
  { id: 'FR03', name: 'One-Tap SOS Emergency Dispatch', actor: 'Citizen', where: 'Citizen Dashboard → SOS Emergency' },
  { id: 'FR04', name: 'Interactive Coordinate Pinning', actor: 'Citizen', where: 'Citizen SOS Mini-Map' },
  { id: 'FR05', name: 'Disaster Incident Reporting + Photo', actor: 'Citizen', where: 'Citizen Dashboard → Report Disaster' },
  { id: 'FR06', name: 'Duplicate Incident Detection (~5 km)', actor: 'Citizen', where: 'Report Form Haversine Check' },
  { id: 'FR07', name: '5-Step Real-Time Request Tracking', actor: 'Citizen', where: 'Citizen Dashboard → Track Requests' },
  { id: 'FR08', name: 'Hospitals & Relief Shelters Directory', actor: 'Citizen / Public', where: 'Public Map & Nearby Facilities Tab' },
  { id: 'FR09', name: 'Admin KPI & Live Incident Map', actor: 'Admin', where: 'Admin Dashboard → KPI & Map' },
  { id: 'FR10', name: 'Open Review & Priority Assignment', actor: 'Admin', where: 'Admin Queue → Open Review / Priority' },
  { id: 'FR11', name: 'Rescue Team Dispatch & Assignment', actor: 'Admin', where: 'Admin Queue → Assign Available Unit' },
  { id: 'FR12', name: 'Close Invalid / Duplicate Requests', actor: 'Admin', where: 'Admin Queue → Close as Invalid' },
  { id: 'FR13', name: 'Accept Field Assignment & Focus Map', actor: 'RescueTeam', where: 'Rescue Dashboard → Accept & Focus' },
  { id: 'FR14', name: 'Update Progress & Mark Resolved', actor: 'RescueTeam', where: 'Rescue Dashboard → Mark Resolved' },
  { id: 'FR15', name: 'Generate Printable Summary Report', actor: 'Admin', where: 'Admin Dashboard → Summary Report' }
];

const I18N_DICT = {
  en: {
    nav_home: 'Home',
    nav_map: 'Live Map',
    nav_uml: 'UML Diagrams',
    nav_info: 'Emergency Info',
    nav_about: 'Team & SIH',
    nav_dash: 'My Dashboard',
    nav_login: 'Login / Register',
    nav_sos: 'SOS',
    hero_title_1: 'Connecting People,',
    hero_title_2: 'Coordinating Rescue,',
    hero_title_3: 'Building Resilience.',
    hero_sub: 'CrisisOps unifies citizen SOS alerts, real-time disaster mapping, and NDRF/SDRF dispatch workflows into one clear, Object-Oriented emergency portal.',
    hero_sos_btn: '🚨 Send Emergency SOS',
    hero_rep_btn: '📍 Report Disaster',
    hero_uml_btn: '📐 View UML Diagrams',
    sec_alerts_eyebrow: 'LIVE SITUATION FEED',
    sec_alerts_title: 'Active Disaster Alerts Across India',
    sec_map_eyebrow: 'REAL-TIME GIS',
    sec_map_title: 'Interactive Affected Areas & Facilities Map',
    sec_help_eyebrow: 'TOLL-FREE & CONTROL ROOMS',
    sec_help_title: 'National & State Emergency Helplines',
    sec_safe_eyebrow: 'PREPAREDNESS GUIDE',
    sec_safe_title: 'Disaster Safety Protocols',
    sec_uml_eyebrow: 'OBJECT-ORIENTED MODELLING (OOM)',
    sec_uml_title: 'UML Architecture & Design Diagrams',
    cit_sos_title: 'Send Immediate SOS Request',
    cit_rep_title: 'Report a Disaster Incident',
    adm_title: 'Administrator Operations Center',
    res_title: 'Rescue Team Operations'
  },
  kn: {
    nav_home: 'ಮುಖಪುಟ',
    nav_map: 'ನೇರ ನಕ್ಷೆ',
    nav_uml: 'UML ಚಿತ್ರಗಳು',
    nav_info: 'ತುರ್ತು ಮಾಹಿತಿ',
    nav_about: 'ತಂಡ & SIH',
    nav_dash: 'ನನ್ನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    nav_login: 'ಲಾಗಿನ್ / ನೋಂದಣಿ',
    nav_sos: 'SOS',
    hero_title_1: 'ಜನರನ್ನು ಸಂಪರ್ಕಿಸಿ,',
    hero_title_2: 'ರಕ್ಷಣೆಯನ್ನು ಸಂಘಟಿಸಿ,',
    hero_title_3: 'ಸ್ಥಿತಿಸ್ಥಾಪಕತ್ವ ನಿರ್ಮಿಸಿ.',
    hero_sub: 'CrisisOps ನಾಗರಿಕ SOS ಎಚ್ಚರಿಕೆಗಳು, ನೇರ ವಿಪತ್ತು ನಕ್ಷೆ ಮತ್ತು NDRF/SDRF ರಕ್ಷಣಾ ಕಾರ್ಯಗಳನ್ನು ಒಂದೇ ವೇದಿಕೆಯಲ್ಲಿ ಒಗ್ಗೂಡಿಸುತ್ತದೆ.',
    hero_sos_btn: '🚨 ತುರ್ತು SOS ಕಳುಹಿಸಿ',
    hero_rep_btn: '📍 ವಿಪತ್ತು ವರದಿ ಮಾಡಿ',
    hero_uml_btn: '📐 UML ಚಿತ್ರಗಳನ್ನು ನೋಡಿ',
    sec_alerts_eyebrow: 'ನೇರ ಪರಿಸ್ಥಿತಿ ವರದಿ',
    sec_alerts_title: 'ಭಾರತದಾದ್ಯಂತ ಸಕ್ರಿಯ ವಿಪತ್ತು ಎಚ್ಚರಿಕೆಗಳು',
    sec_map_eyebrow: 'ನೇರ GIS ನಕ್ಷೆ',
    sec_map_title: 'ಪ್ರಭಾವಿತ ಪ್ರದೇಶಗಳು ಮತ್ತು ಸೌಲಭ್ಯಗಳ ನಕ್ಷೆ',
    sec_help_eyebrow: 'ತುರ್ತು ಸಹಾಯವಾಣಿಗಳು',
    sec_help_title: 'ರಾಷ್ಟ್ರೀಯ ಮತ್ತು ರಾಜ್ಯ ತುರ್ತು ಸಹಾಯವಾಣಿಗಳು',
    sec_safe_eyebrow: 'ಸುರಕ್ಷತಾ ಮಾರ್ಗದರ್ಶಿ',
    sec_safe_title: 'ವಿಪತ್ತು ಸುರಕ್ಷತಾ ನಿಯಮಗಳು',
    sec_uml_eyebrow: 'ವಸ್ತು-ಆಧಾರಿತ ವಿನ್ಯಾಸ (OOM)',
    sec_uml_title: 'UML ವಾಸ್ತುಶಿಲ್ಪ ಮತ್ತು ವಿನ್ಯಾಸ ಚಿತ್ರಗಳು',
    cit_sos_title: 'ತಕ್ಷಣದ SOS ವಿನಂತಿ ಕಳುಹಿಸಿ',
    cit_rep_title: 'ವಿಪತ್ತು ಘಟನೆಯನ್ನು ವರದಿ ಮಾಡಿ',
    adm_title: 'ಆಡಳಿತಾಧಿಕಾರಿ ಕಾರ್ಯಾಚರಣೆ ಕೇಂದ್ರ',
    res_title: 'ರಕ್ಷಣಾ ತಂಡದ ಕಾರ್ಯಾಚರಣೆ'
  },
  hi: {
    nav_home: 'होम',
    nav_map: 'लाइव मैप',
    nav_uml: 'UML आरेख',
    nav_info: 'आपात जानकारी',
    nav_about: 'टीम & SIH',
    nav_dash: 'मेरा डैशबोर्ड',
    nav_login: 'लॉगिन / पंजीकरण',
    nav_sos: 'SOS',
    hero_title_1: 'लोगों को जोड़ें,',
    hero_title_2: 'बचाव समन्वय करें,',
    hero_title_3: 'सशक्त भविष्य बनाएं।',
    hero_sub: 'CrisisOps नागरिक SOS अलर्ट, रीयल-टाइम आपदा मानचित्रण और NDRF/SDRF बचाव कार्य को एक स्पष्ट ऑब्जेक्ट-ओरिएंटेड पोर्टल में जोड़ता है।',
    hero_sos_btn: '🚨 आपातकालीन SOS भेजें',
    hero_rep_btn: '📍 आपदा की रिपोर्ट करें',
    hero_uml_btn: '📐 UML आरेख देखें',
    sec_alerts_eyebrow: 'लाइव स्थिति फ़ीड',
    sec_alerts_title: 'भारत भर में सक्रिय आपदा अलर्ट',
    sec_map_eyebrow: 'रीयल-टाइम GIS',
    sec_map_title: 'प्रभावित क्षेत्र एवं सुविधा मानचित्र',
    sec_help_eyebrow: 'टोल-फ्री हेल्पलाइन',
    sec_help_title: 'राष्ट्रीय एवं राज्य आपातकालीन हेल्पलाइन',
    sec_safe_eyebrow: 'सुरक्षा मार्गदर्शिका',
    sec_safe_title: 'आपदा सुरक्षा प्रोटोकॉल',
    sec_uml_eyebrow: 'ऑब्जेक्ट-ओरिएंटेड मॉडलिंग (OOM)',
    sec_uml_title: 'UML आर्किटेक्चर एवं डिज़ाइन आरेख',
    cit_sos_title: 'तुरंत SOS अनुरोध भेजें',
    cit_rep_title: 'आपदा घटना की रिपोर्ट करें',
    adm_title: 'प्रशासक संचालन केंद्र',
    res_title: 'बचाव दल संचालन'
  }
};

// ==================== ES6 UML DOMAIN CLASSES ====================

class User {
  constructor({ id, name, email, phone, role, password }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.phone = phone;
    this.role = role;
    this.password = password;
  }

  authenticate(inputPassword) {
    return this.password === inputPassword;
  }
}

class Citizen extends User {
  constructor({ id, name, email, phone, password, address }) {
    super({ id, name, email, phone, role: 'citizen', password });
    this.address = address || '';
  }
}

class Admin extends User {
  constructor({ id, name, email, phone, password, department }) {
    super({ id, name, email, phone, role: 'admin', password });
    this.department = department || 'State Disaster Command';
  }
}

class RescueTeam extends User {
  constructor({ id, name, email, phone, password, unitName, specialty, status = 'Available' }) {
    super({ id, name, email, phone, role: 'rescue', password });
    this.unitName = unitName;
    this.specialty = specialty || 'Multi-Hazard Rescue';
    this.status = status; // 'Available' | 'Busy'
  }
}

class Incident {
  constructor({ id, title, type, severity, lat, lng, locationName, description, imageData = '', reportedBy, createdAt }) {
    this.id = id;
    this.title = title;
    this.type = type;
    this.severity = severity;
    this.lat = Number(lat);
    this.lng = Number(lng);
    this.locationName = locationName;
    this.description = description;
    this.imageData = imageData;
    this.reportedBy = reportedBy;
    this.createdAt = createdAt || new Date().toISOString();
  }
}

class EmergencyRequest {
  static STATES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved'];

  static ALLOWED_TRANSITIONS = {
    'Submitted': ['Under Review'],
    'Under Review': ['Assigned', 'Resolved'],
    'Assigned': ['In Progress'],
    'In Progress': ['Resolved'],
    'Resolved': []
  };

  constructor({
    id,
    citizenId,
    incidentId = null,
    type,
    priority = 'High',
    status = 'Submitted',
    description,
    lat,
    lng,
    locationName = '',
    assignedTeamId = null,
    completionDate = null,
    createdAt
  }) {
    this.id = id;
    this.citizenId = citizenId;
    this.incidentId = incidentId;
    this.type = type;
    this.priority = priority;
    this.status = status;
    this.description = description;
    this.lat = Number(lat);
    this.lng = Number(lng);
    this.locationName = locationName;
    this.assignedTeamId = assignedTeamId;
    this.completionDate = completionDate;
    this.createdAt = createdAt || new Date().toISOString();
  }

  canTransitionTo(nextState) {
    const allowed = EmergencyRequest.ALLOWED_TRANSITIONS[this.status] || [];
    return allowed.includes(nextState);
  }

  transitionTo(nextState) {
    if (!this.canTransitionTo(nextState)) {
      throw new Error(`Invalid UML state transition: ${this.status} -> ${nextState}`);
    }
    this.status = nextState;
    if (nextState === 'Resolved') {
      this.completionDate = new Date().toISOString();
    }
    return this.status;
  }
}

class Assignment {
  constructor({ id, requestId, teamId, assignedBy, assignedAt, status = 'Active' }) {
    this.id = id;
    this.requestId = requestId;
    this.teamId = teamId;
    this.assignedBy = assignedBy;
    this.assignedAt = assignedAt || new Date().toISOString();
    this.status = status; // 'Active' | 'In Progress' | 'Completed'
  }
}

class Notification {
  constructor({ id, userId, message, type = 'info', read = false, createdAt }) {
    this.id = id;
    this.userId = userId;
    this.message = message;
    this.type = type;
    this.read = read;
    this.createdAt = createdAt || new Date().toISOString();
  }
}

class EmergencyFacility {
  constructor({ id, name, category, lat, lng, address, phone }) {
    this.id = id;
    this.name = name;
    this.category = category; // 'Hospital' | 'Relief Shelter'
    this.lat = Number(lat);
    this.lng = Number(lng);
    this.address = address;
    this.phone = phone;
  }
}

// ==================== STATIC REFERENCE DATA ====================

const EMERGENCY_CONTACTS = [
  { label: 'National Emergency', number: '112', desc: 'All-in-one Police, Fire & Medical', accent: 'coral', icon: '🚨' },
  { label: 'Ambulance & Medical', number: '108', desc: '24×7 Emergency Medical Response', accent: 'emerald', icon: '🚑' },
  { label: 'Fire & Rescue', number: '101', desc: 'Fire Brigade & Structural Rescue', accent: 'terracotta', icon: '🚒' },
  { label: 'Police Control', number: '100', desc: 'Law Enforcement & Traffic Aid', accent: 'cobalt', icon: '🚓' },
  { label: 'NDRF Helpline', number: '011-24363260', desc: 'National Disaster Response Force', accent: 'teal', icon: '🛡️' },
  { label: 'State Disaster Control', number: '1070', desc: 'State Emergency Operations Centre', accent: 'amber', icon: '📡' }
];

const SAFETY_GUIDELINES = [
  {
    type: 'Flood',
    icon: '🌊',
    accent: 'cobalt',
    summary: 'Flash floods & urban waterlogging preparedness',
    steps: [
      'Move immediately to higher floors or elevated ground.',
      'Turn off main electricity & gas supply before water enters.',
      'Never walk or drive through fast-moving floodwater.',
      'Keep emergency kit, torch, and clean drinking water ready.'
    ]
  },
  {
    type: 'Landslide',
    icon: '⛰️',
    accent: 'amber',
    summary: 'Hillside & slope instability response',
    steps: [
      'Watch for tilting trees, cracks in soil, or muddy water.',
      'Evacuate downhill slopes immediately to a safe shelter.',
      'Stay alert for secondary slides during heavy rainfall.',
      'Avoid river valleys and low-lying drainage channels.'
    ]
  },
  {
    type: 'Cyclone',
    icon: '🌀',
    accent: 'coral',
    summary: 'Coastal storm surge & high-wind safety',
    steps: [
      'Secure loose roof sheets, shutters, and outdoor items.',
      'Stay indoors away from glass windows during landfall.',
      'Do not venture out during the calm "eye" of the storm.',
      'Follow official IMD & coastal evacuation advisories.'
    ]
  },
  {
    type: 'Earthquake',
    icon: '🏚️',
    accent: 'terracotta',
    summary: 'Drop, Cover, and Hold On protocol',
    steps: [
      'DROP to hands and knees; COVER head under a sturdy table.',
      'HOLD ON until shaking stops; stay away from windows.',
      'Do not use elevators; evacuate via stairs once safe.',
      'Expect aftershocks and move to an open assembly ground.'
    ]
  },
  {
    type: 'Fire',
    icon: '🔥',
    accent: 'emerald',
    summary: 'Urban fire & smoke evacuation steps',
    steps: [
      'Trigger the nearest fire alarm and call 101 / 112.',
      'Stay low beneath smoke where the air is clearer.',
      'Touch closed doors with back of hand before opening.',
      'Never re-enter a burning building for belongings.'
    ]
  }
];

const UML_DIAGRAMS_META = [
  {
    id: 'use-case',
    title: 'Use Case Diagram',
    file: 'diagrams/use-case-diagram.png',
    accent: 'teal',
    pill: 'Actor Interactions',
    summary: 'Captures interactions between Citizen, Administrator, and Rescue Team actors across SOS submission, incident reporting, dispatch, and tracking.'
  },
  {
    id: 'class',
    title: 'Class Diagram',
    file: 'diagrams/class-diagram.png',
    accent: 'cobalt',
    pill: 'Domain Model',
    summary: 'Models the core ES6 OOP hierarchy: User inheritance (Citizen, Admin, RescueTeam), Incident, EmergencyRequest, Assignment, Notification, and EmergencyFacility.'
  },
  {
    id: 'sequence',
    title: 'Sequence Diagram',
    file: 'diagrams/sequence-diagram.png',
    accent: 'amber',
    pill: 'Message Flow',
    summary: 'Illustrates chronological message passing for authentication (with alt invalid-login guard), SOS dispatch, team assignment, and completion.'
  },
  {
    id: 'activity',
    title: 'Activity Diagram',
    file: 'diagrams/activity-diagram.png',
    accent: 'terracotta',
    pill: 'Workflow Logic',
    summary: 'Depicts end-to-end operational flow from citizen alert & duplicate check through admin triage, field rescue execution, and closure.'
  },
  {
    id: 'state',
    title: 'State Diagram',
    file: 'diagrams/state-diagram.png',
    accent: 'emerald',
    pill: 'Lifecycle States',
    summary: 'Enforces the 5-state EmergencyRequest lifecycle: Submitted → Under Review → Assigned → In Progress → Resolved.'
  }
];

// ==================== INITIAL INDIAN DEMO DATASET ====================

function buildInitialDemoData() {
  const users = [
    new Citizen({
      id: 'u-cit-1',
      name: 'Ananya Rao',
      email: 'ananya@crisisops.in',
      phone: '+91 98450 11223',
      password: 'citizen123',
      address: 'Indiranagar, Bengaluru, Karnataka'
    }),
    new Admin({
      id: 'u-adm-1',
      name: 'Vikram Deshmukh',
      email: 'admin@crisisops.in',
      phone: '+91 98110 44556',
      password: 'admin123',
      department: 'National Crisis Command Center'
    }),
    new RescueTeam({
      id: 'u-res-1',
      name: 'Cmdr. Rajesh Nair',
      email: 'team.alpha@crisisops.in',
      phone: '+91 94470 77889',
      password: 'rescue123',
      unitName: 'NDRF Alpha Squad',
      specialty: 'Flood & Swift-Water Rescue',
      status: 'Available'
    }),
    new RescueTeam({
      id: 'u-res-2',
      name: 'Maj. Kavita Menon',
      email: 'team.bravo@crisisops.in',
      phone: '+91 94471 33445',
      password: 'rescue123',
      unitName: 'SDRF Bravo Unit',
      specialty: 'Landslide & Mountain Rescue',
      status: 'Available'
    }),
    new RescueTeam({
      id: 'u-res-3',
      name: 'Capt. Arjun Krishnan',
      email: 'team.coastal@crisisops.in',
      phone: '+91 98400 55667',
      password: 'rescue123',
      unitName: 'Coastal Relief Team C',
      specialty: 'Cyclone & Marine Evacuation',
      status: 'Busy'
    }),
    new RescueTeam({
      id: 'u-res-4',
      name: 'Insp. Rohan Das',
      email: 'team.delta@crisisops.in',
      phone: '+91 98300 99001',
      password: 'rescue123',
      unitName: 'Fire & Rescue Delta',
      specialty: 'Urban Fire & Structural Collapse',
      status: 'Available'
    })
  ];

  const incidents = [
    new Incident({
      id: 'inc-101',
      title: 'Bengaluru Urban Flooding',
      type: 'Flood',
      severity: 'Critical',
      lat: 12.9716,
      lng: 77.5946,
      locationName: 'Bellandur & Central Bengaluru, Karnataka',
      description: 'Heavy overnight rainfall caused severe waterlogging; ground-floor residents stranded near Bellandur lake.',
      reportedBy: 'u-cit-1',
      createdAt: '2026-12-06T07:30:00Z'
    }),
    new Incident({
      id: 'inc-102',
      title: 'Wayanad Landslide',
      type: 'Landslide',
      severity: 'Critical',
      lat: 11.6854,
      lng: 76.1320,
      locationName: 'Meppadi Hills, Wayanad, Kerala',
      description: 'Slope failure blocking arterial hill road; 14 families awaiting evacuation to relief camp.',
      reportedBy: 'u-cit-1',
      createdAt: '2026-12-06T06:15:00Z'
    }),
    new Incident({
      id: 'inc-103',
      title: 'Chennai Cyclone Surge',
      type: 'Cyclone',
      severity: 'High',
      lat: 13.0827,
      lng: 80.2707,
      locationName: 'Marina Coastline, Chennai, Tamil Nadu',
      description: 'High-velocity coastal winds and tidal surge affecting fishing hamlets along the shore.',
      reportedBy: 'u-cit-1',
      createdAt: '2026-12-06T05:00:00Z'
    }),
    new Incident({
      id: 'inc-104',
      title: 'Guwahati Flood',
      type: 'Flood',
      severity: 'Medium',
      lat: 26.1445,
      lng: 91.7362,
      locationName: 'Pandu Riverfront, Guwahati, Assam',
      description: 'Brahmaputra tributary overflowed; community boats deployed and residents relocated safely.',
      reportedBy: 'u-cit-1',
      createdAt: '2026-12-05T16:40:00Z'
    })
  ];

  const requests = [
    new EmergencyRequest({
      id: 'REQ-201',
      citizenId: 'u-cit-1',
      incidentId: 'inc-101',
      type: 'Flood',
      priority: 'Critical',
      status: 'Submitted',
      description: 'Bengaluru Urban Flooding — 6 residents stranded on first floor, urgent boat evacuation needed.',
      lat: 12.9716,
      lng: 77.5946,
      locationName: 'Bengaluru, Karnataka',
      createdAt: '2026-12-06T07:35:00Z'
    }),
    new EmergencyRequest({
      id: 'REQ-202',
      citizenId: 'u-cit-1',
      incidentId: 'inc-102',
      type: 'Landslide',
      priority: 'Critical',
      status: 'Under Review',
      description: 'Wayanad Landslide — road cut off near Meppadi, elderly citizens require medical evacuation.',
      lat: 11.6854,
      lng: 76.1320,
      locationName: 'Wayanad, Kerala',
      createdAt: '2026-12-06T06:20:00Z'
    }),
    new EmergencyRequest({
      id: 'REQ-203',
      citizenId: 'u-cit-1',
      incidentId: 'inc-103',
      type: 'Cyclone',
      priority: 'High',
      status: 'Assigned',
      description: 'Chennai Cyclone Surge — coastal shelter power backup and evacuation support requested.',
      lat: 13.0827,
      lng: 80.2707,
      locationName: 'Chennai, Tamil Nadu',
      assignedTeamId: 'u-res-3',
      createdAt: '2026-12-06T05:10:00Z'
    }),
    new EmergencyRequest({
      id: 'REQ-204',
      citizenId: 'u-cit-1',
      incidentId: 'inc-104',
      type: 'Flood',
      priority: 'Medium',
      status: 'Resolved',
      description: 'Guwahati Flood — riverfront families evacuated to safe relief camp with dry rations.',
      lat: 26.1445,
      lng: 91.7362,
      locationName: 'Guwahati, Assam',
      assignedTeamId: 'u-res-1',
      completionDate: '2026-12-05T19:20:00Z',
      createdAt: '2026-12-05T16:45:00Z'
    })
  ];

  const assignments = [
    new Assignment({
      id: 'ASG-301',
      requestId: 'REQ-203',
      teamId: 'u-res-3',
      assignedBy: 'u-adm-1',
      assignedAt: '2026-12-06T05:25:00Z',
      status: 'Active'
    }),
    new Assignment({
      id: 'ASG-302',
      requestId: 'REQ-204',
      teamId: 'u-res-1',
      assignedBy: 'u-adm-1',
      assignedAt: '2026-12-05T17:00:00Z',
      status: 'Completed'
    })
  ];

  const notifications = [
    new Notification({
      id: 'not-1',
      userId: 'u-cit-1',
      message: 'Your SOS REQ-203 (Chennai Cyclone Surge) has been assigned to Coastal Relief Team C.',
      type: 'info',
      read: false,
      createdAt: '2026-12-06T05:26:00Z'
    }),
    new Notification({
      id: 'not-2',
      userId: 'u-adm-1',
      message: 'New Critical SOS REQ-201 received from Bengaluru Urban Flooding.',
      type: 'alert',
      read: false,
      createdAt: '2026-12-06T07:35:00Z'
    }),
    new Notification({
      id: 'not-3',
      userId: 'u-res-3',
      message: 'New Assignment: REQ-203 (Chennai Cyclone Surge) assigned to Coastal Relief Team C.',
      type: 'alert',
      read: false,
      createdAt: '2026-12-06T05:25:00Z'
    })
  ];

  const facilities = [
    new EmergencyFacility({
      id: 'fac-1',
      name: 'Victoria Trauma & Emergency Hospital',
      category: 'Hospital',
      lat: 12.9634,
      lng: 77.5738,
      address: 'Fort Road, K.R. Market, Bengaluru',
      phone: '080-26701150'
    }),
    new EmergencyFacility({
      id: 'fac-2',
      name: 'Indiranagar Community Relief Shelter',
      category: 'Relief Shelter',
      lat: 12.9784,
      lng: 77.6408,
      address: '100 Feet Road, Indiranagar, Bengaluru',
      phone: '080-25284400'
    }),
    new EmergencyFacility({
      id: 'fac-3',
      name: 'Wayanad District General Hospital',
      category: 'Hospital',
      lat: 11.6103,
      lng: 76.0825,
      address: 'Kalpetta, Wayanad, Kerala',
      phone: '04936-202555'
    }),
    new EmergencyFacility({
      id: 'fac-4',
      name: 'Meppadi Hilltop Relief Camp',
      category: 'Relief Shelter',
      lat: 11.5558,
      lng: 76.1356,
      address: 'Govt. Higher Secondary School, Meppadi',
      phone: '04936-282100'
    }),
    new EmergencyFacility({
      id: 'fac-5',
      name: 'Rajiv Gandhi Govt. General Hospital',
      category: 'Hospital',
      lat: 13.0815,
      lng: 80.2775,
      address: 'Poonamallee High Rd, Chennai',
      phone: '044-25305000'
    }),
    new EmergencyFacility({
      id: 'fac-6',
      name: 'Guwahati Central Flood Shelter',
      category: 'Relief Shelter',
      lat: 26.1780,
      lng: 91.7450,
      address: 'Pan Bazaar Relief Complex, Guwahati',
      phone: '0361-2540100'
    })
  ];

  const oomLog = buildDefaultOomLog();

  return { users, incidents, requests, assignments, notifications, facilities, oomLog };
}

function buildDefaultOomLog() {
  return [
    {
      id: 'oom-1',
      timestamp: '2026-12-06T05:25:00Z',
      requestId: 'REQ-203',
      prevState: 'Under Review',
      newState: 'Assigned',
      actorRole: 'Admin',
      methodName: 'Admin.assignTeam()'
    },
    {
      id: 'oom-2',
      timestamp: '2026-12-05T19:20:00Z',
      requestId: 'REQ-204',
      prevState: 'In Progress',
      newState: 'Resolved',
      actorRole: 'RescueTeam',
      methodName: 'RescueTeam.updateProgress()'
    }
  ];
}

// ==================== PERSISTENCE STORES ====================

const CrisisStore = {
  STORAGE_KEY: 'crisisops_state_v1',
  SESSION_KEY: 'crisisops_session_user_id',
  MOTION_KEY: 'crisisops_motion_pref',
  LANG_KEY: 'crisisops_lang_pref',

  hydrateUser(raw) {
    if (raw.role === 'citizen') return new Citizen(raw);
    if (raw.role === 'admin') return new Admin(raw);
    if (raw.role === 'rescue') return new RescueTeam(raw);
    return new User(raw);
  },

  load() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          users: (parsed.users || []).map((u) => this.hydrateUser(u)),
          incidents: (parsed.incidents || []).map((i) => new Incident(i)),
          requests: (parsed.requests || []).map((r) => new EmergencyRequest(r)),
          assignments: (parsed.assignments || []).map((a) => new Assignment(a)),
          notifications: (parsed.notifications || []).map((n) => new Notification(n)),
          facilities: (parsed.facilities || []).map((f) => new EmergencyFacility(f)),
          oomLog: Array.isArray(parsed.oomLog) && parsed.oomLog.length > 0
            ? parsed.oomLog
            : buildDefaultOomLog()
        };
      }
    } catch (err) {
      console.warn('Failed to load CrisisOps state, using defaults:', err);
    }
    const fresh = buildInitialDemoData();
    this.save(fresh);
    return fresh;
  },

  save(state) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Could not persist CrisisOps state:', err);
    }
  },

  resetDemoData() {
    const fresh = buildInitialDemoData();
    this.save(fresh);
    return fresh;
  }
};

// IndexedDB store for UML Diagrams (persists across Reset Demo Data & refreshes)
const DiagramStore = {
  DB_NAME: 'crisisops_diagrams_db',
  STORE_NAME: 'diagrams',

  openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(this.DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          db.createObjectStore(this.STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  async saveDiagram(id, dataUrl) {
    try {
      const db = await this.openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STORE_NAME, 'readwrite');
        tx.objectStore(this.STORE_NAME).put(dataUrl, id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      try {
        localStorage.setItem(`crisisops_diag_${id}`, dataUrl);
      } catch (e) {
        console.warn('Storage quota exceeded for diagram:', e);
      }
      return false;
    }
  },

  async getDiagram(id) {
    try {
      const db = await this.openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STORE_NAME, 'readonly');
        const req = tx.objectStore(this.STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return localStorage.getItem(`crisisops_diag_${id}`) || null;
    }
  }
};
