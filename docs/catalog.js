'use strict';
const Families={protection:'Προστασία / διακοπή',control:'Έλεγχος / αυτοματισμός',terminal:'Κλέμμες / διανομή',meter:'Μέτρηση / ένδειξη',power:'Μετατροπείς / τροφοδοσία',smart:'Έξυπνο σπίτι',industrial:'Βιομηχανικός εξοπλισμός'};
const profile=(family,code,name,width,vs)=>vs.map(v=>({family,code:code+' '+v,name:name+' · '+v,width}));
const suffix=(v,u)=>v.map(x=>x+u);
const currents=[2,4,6,8,10,13,16,20,25,32,40,50,63];
const Profiles=[
 ...[1,2,3,4].flatMap(p=>['B','C','D'].flatMap(c=>profile('protection','MCB '+p+'P','Μικροαυτόματος '+p+'P',p,currents.map(v=>c+v+' A')))),
 ...[2,4].flatMap(p=>['A','AC'].flatMap(t=>profile('protection','RCD '+p+'P','Ρελέ διαρροής '+p+'P',p,suffix([25,40,63,80],' A '+t+' / 30 mA')))),
 ...[1,2,3,4].flatMap(p=>profile('protection','ISW '+p+'P','Διακόπτης απομόνωσης '+p+'P',p,suffix([16,20,25,32,40,50,63,80,100,125],' A'))),
 ...profile('protection','SPD','Απαγωγός υπέρτασης',2,['1P','1P+N','2P','3P','3P+N']).map((v,i)=>({...v,width:[1,2,2,3,4][i]})),
 ...profile('protection','FUSE','Ασφαλειοθήκη',1,['1P','2P','3P','4P']).map((v,i)=>({...v,width:i+1})),
 ...profile('protection','RCBO','RCBO',2,suffix([6,10,13,16,20,25,32,40],' A')),
 ...profile('control','CT','Ρελέ ισχύος',3,suffix([9,12,16,18,25,32,40,50,65,80,95],' A')),
 ...profile('control','RELAY','Ρελέ ελέγχου',1,['1 επαφή','2 επαφές','3 επαφές','4 επαφές']),
 ...profile('control','TIMER','Χρονικό',2,['Καθυστέρηση ON','Καθυστέρηση OFF','Παλμός','Πολλαπλών λειτουργιών']),
 ...profile('control','PLC','PLC / μονάδα',4,['CPU','Είσοδοι','Έξοδοι','Αναλογικό I/O','Επικοινωνία']),
 ...profile('control','HMI','HMI / θέση οθόνης',6,['Compact','Standard','Wide']),
 ...profile('control','PSU','Τροφοδοτικό',3,suffix([5,12,15,24,36,48],' V DC')),
 ...profile('terminal','TB','Κλέμμα',1,suffix([1.5,2.5,4,6,10,16,25,35],' mm²')),
 ...profile('terminal','DIST','Μπλοκ διανομής',3,['1 είσοδος','2 είσοδοι','3 είσοδοι','4 είσοδοι']),
 ...profile('meter','MTR','Όργανο μέτρησης',3,['Τάση','Ρεύμα','Ισχύς','Ενέργεια','Συχνότητα','Πολυόργανο']),
 ...profile('meter','LAMP','Λυχνία ένδειξης',1,['Λευκή','Πράσινη','Κόκκινη','Κίτρινη','Μπλε'])
];

// Generic planning symbols: widths are schematic and port labels describe the layout only.
// None of these entries adds an electrical model or claims a manufacturer's pinout.
const AdditionalPhotoParts=[
 {family:'protection',code:'TARIFF 3P',name:'Ρυθμιζόμενος περιοριστής έντασης 3P',width:3,ports:['L1','L2','L3','T1','T2','T3']},
 {family:'industrial',code:'MOTOR-STARTER 3PH',name:'Μονάδα εκκίνησης κινητήρα 3φ',width:3,ports:['L1','L2','L3','T1','T2','T3','A1','A2']}
];
const ExpandedParts=[
 ['power','ACDC DIN 12V','Τροφοδοτικό AC/DC 12 V',3,'L N PE OUT+ OUT−'],
 ['power','ACDC DIN 24V','Τροφοδοτικό AC/DC 24 V',3,'L N PE OUT+ OUT−'],
 ['power','ACDC DIN 48V','Τροφοδοτικό AC/DC 48 V',4,'L N PE OUT+ OUT−'],
 ['power','ACDC 3PH','Τροφοδοτικό AC/DC τριφασικό',5,'L1 L2 L3 PE OUT+ OUT−'],
 ['power','ACDC BRIDGE','Γέφυρα ανόρθωσης AC/DC',2,'AC1 AC2 OUT+ OUT−'],
 ['power','DCDC BUCK','Μετατροπέας DC/DC υποβιβασμού',2,'IN+ IN− OUT+ OUT−'],
 ['power','DCDC BOOST','Μετατροπέας DC/DC ανύψωσης',2,'IN+ IN− OUT+ OUT−'],
 ['power','DCDC ISO','Απομονωμένος μετατροπέας DC/DC',3,'IN+ IN− OUT+ OUT−'],
 ['power','DCAC 1PH','Inverter DC/AC μονοφασικό',5,'DC+ DC− L N PE'],
 ['power','DCAC 3PH','Inverter DC/AC τριφασικό',6,'DC+ DC− L1 L2 L3 N PE'],
 ['power','ACAC TRF','Μετασχηματιστής AC/AC',4,'PRI1 PRI2 SEC1 SEC2 PE'],
 ['power','UPS DC','Μονάδα DC UPS / φόρτισης',4,'IN+ IN− BAT+ BAT− OUT+ OUT− ALARM COM'],
 ['power','MPPT PV','Ρυθμιστής φόρτισης φωτοβολταϊκών MPPT',5,'PV+ PV− BAT+ BAT− LOAD+ LOAD− PE'],
 ['smart','SMART-REL 1CH','Έξυπνο ρελέ Wi‑Fi 1 καναλιού',2,'L N S1 COM1 NO1'],
 ['smart','SMART-REL 4CH','Έξυπνο ρελέ 4 καναλιών',4,'L N S1 S2 S3 S4 COM1 NO1 COM2 NO2 COM3 NO3 COM4 NO4'],
 ['smart','SMART-DIM TRIAC','Ρυθμιστής φωτισμού dimmer AC',2,'L N S1 LOAD'],
 ['smart','SMART-DIM PWM','Ρυθμιστής φωτισμού LED PWM DC',2,'IN+ IN− LED+ LED− PWM'],
 ['smart','SMART-SHUT 1CH','Ελεγκτής ρολού / σκίασης',2,'L N S↑ S↓ UP DOWN'],
 ['smart','SMART-IO 4DI','Έξυπνη μονάδα 4 ψηφιακών εισόδων',3,'V+ 0V DI1 DI2 DI3 DI4 COM'],
 ['smart','SMART-GW ZIGBEE','Πύλη Zigbee / Ethernet',3,'V+ 0V LAN ANT'],
 ['smart','SMART-GW THREAD','Πύλη Matter / Thread',3,'V+ 0V LAN ANT'],
 ['smart','SMART-KNX PSU','Τροφοδοσία διαύλου KNX',4,'L N PE BUS+ BUS−'],
 ['smart','SMART-KNX IP','Διεπαφή KNX / IP',3,'BUS+ BUS− LAN'],
 ['smart','SMART-THERM HVAC','Έξυπνος θερμοστάτης / HVAC',2,'V+ 0V SENSOR1 SENSOR2 COM NO'],
 ['smart','SMART-MTR 1PH','Έξυπνος μετρητής ενέργειας μονοφασικός',3,'L-IN L-OUT N A B'],
 ['smart','SMART-MTR 3PH','Έξυπνος μετρητής ενέργειας τριφασικός',5,'L1-IN L2-IN L3-IN L1-OUT L2-OUT L3-OUT N A B'],
 ['industrial','VFD 1IN3OUT','Ρυθμιστής στροφών VFD · είσοδος 1φ',5,'L N PE U V W DI1 AI1 COM'],
 ['industrial','VFD 3IN3OUT','Ρυθμιστής στροφών VFD · είσοδος 3φ',6,'L1 L2 L3 PE U V W DI1 AI1 COM'],
 ['industrial','SOFTSTART 3PH','Ομαλός εκκινητής κινητήρα',5,'L1 L2 L3 T1 T2 T3 A1 A2 START COM'],
 ['industrial','MOTOR-PROT 3P','Διακόπτης προστασίας κινητήρα',3,'L1 L2 L3 T1 T2 T3'],
 ['industrial','MOTOR-CONTACTOR 3P','Επαφέας κινητήρα 3 πόλων',3,'L1 L2 L3 T1 T2 T3 A1 A2 AUX-COM AUX-NO'],
 ['industrial','SAFETY-REL 2CH','Ρελέ ασφαλείας 2 καναλιών',4,'A1 A2 CH1-IN CH1-RET CH2-IN CH2-RET RESET OUT1-COM OUT1-NO OUT2-COM OUT2-NO'],
 ['industrial','IND-IO 4DI','Βιομηχανική μονάδα 4 ψηφιακών εισόδων',3,'V+ 0V DI1 DI2 DI3 DI4 COM BUS-A BUS-B'],
 ['industrial','IND-IO 4DO','Βιομηχανική μονάδα 4 ψηφιακών εξόδων',3,'V+ 0V DO1 DO2 DO3 DO4 COM BUS-A BUS-B'],
 ['industrial','IND-IO ANALOG','Βιομηχανική μονάδα αναλογικού I/O',4,'V+ 0V AI1+ AI1− AI2+ AI2− AO+ AO− BUS-A BUS-B'],
 ['industrial','ETH-SW 5PORT','Βιομηχανικός μεταγωγέας Ethernet 5 θυρών',4,'V+ 0V PE ETH1 ETH2 ETH3 ETH4 ETH5'],
 ['industrial','SIGNAL-ISO 4-20','Απομονωτής σήματος 4–20 mA',2,'V+ 0V IN+ IN− OUT+ OUT−'],
 ['industrial','PHASE-MON 3PH','Επιτηρητής φάσεων / ακολουθίας',2,'L1 L2 L3 COM NO NC'],
 ['industrial','SSR AC','Ρελέ στερεάς κατάστασης με έξοδο AC',2,'CTRL+ CTRL− LOAD1 LOAD2'],
 ['industrial','SSR DC','Ρελέ στερεάς κατάστασης με έξοδο DC',2,'CTRL+ CTRL− LOAD+ LOAD−'],
 ['industrial','BRAKE RES','Αντίσταση πέδησης · θέση αναφοράς',4,'BR1 BR2 TH1 TH2 PE'],
 ['industrial','PID TEMP','Ρυθμιστής θερμοκρασίας PID',3,'L N SENSOR1 SENSOR2 OUT+ OUT− ALARM COM'],
 ['industrial','ENCODER ABZ','Διεπαφή παλμοδότη A/B/Z',3,'V+ 0V A B Z SHIELD']
].map(([family,code,name,width,ports])=>({family,code,name,width,ports:ports.split(' ')}));
