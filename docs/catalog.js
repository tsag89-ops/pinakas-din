'use strict';
const Families={protection:'Προστασία / διακοπή',control:'Έλεγχος / αυτοματισμός',terminal:'Κλέμμες / διανομή',meter:'Μέτρηση / ένδειξη'};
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
