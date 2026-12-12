// Licensed photo crops; representative unless exact is true.
const PartPhotos = [
  {
    "brand": "Schneider Electric",
    "code": "MCB",
    "src": "./photos/sch-acti9-ic60n.webp",
    "credit": "Zimin.V.G.",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Schneider_Electric_circuit_breakers_Acti9_series_02.jpg",
    "notes": "Ενδεικτικό: Acti9 iC60N B16, 1 πόλος. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Schneider Electric",
    "code": "RCD 2P",
    "src": "./photos/sch-acti9-iid.webp",
    "credit": "Zimin.V.G.",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:%D0%A3%D0%97%D0%9E_Schneider_Electric_Acti_9_4.jpg",
    "notes": "Ενδεικτικό: Acti9 iID, 2 πόλοι, 40 A. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Schneider Electric",
    "code": "RCBO",
    "src": "./photos/sch-acti9-rcbo.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Schneider_Electric_A9D31620.JPG",
    "notes": "Ενδεικτικό: Acti9 iDPN Vigi A9D31620. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Schneider Electric",
    "code": "FUSE",
    "src": "./photos/sch-sti-fuse.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Schneider_Electric_STI.JPG",
    "notes": "Ενδεικτικό: ασφαλειοαποζεύκτης STI. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "ABB",
    "code": "SPD",
    "src": "./photos/abb-ovr-spd.webp",
    "credit": "Павел Томашёв",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:OVR_T1_25.jpg",
    "notes": "Ενδεικτικό: απαγωγός OVR T1 25. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "ABB",
    "code": "ISW 3P",
    "src": "./photos/abb-ot63f3.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:ABB_OT63F3_load_switch.JPG",
    "notes": "Ενδεικτικό: διακόπτης φορτίου OT63F3, 3 πόλοι. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "ABB",
    "code": "TB",
    "src": "./photos/abb-terminal.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:ABB_ZS4-BL.JPG",
    "notes": "Ενδεικτικό: κλέμμα ράγας σειράς ZS. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Hager",
    "code": "MCB 3P",
    "src": "./photos/hager-mb316a.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Hager_circuit_breakers.JPG",
    "notes": "Ενδεικτικό: MB 316A B16, 3 πόλοι. Δεν είναι το MBN316. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Hager",
    "code": "MCB",
    "src": "./photos/hager-mc116a.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Hager_circuit_breakers.JPG",
    "notes": "Ενδεικτικό: MC 116A C16, 1 πόλος. Δεν είναι το MCN116. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Legrand",
    "code": "MCB 2P",
    "src": "./photos/legrand-tx3-2p.webp",
    "credit": "Zimin.V.G.",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Cicuit_breaker_2_pole.jpg",
    "notes": "Ενδεικτικό: TX³ C32, 2 πόλοι. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "ETI",
    "code": "MOTOR-PROT 3P",
    "src": "./photos/eti-ms18.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:ETI_MS18.JPG",
    "notes": "Ενδεικτικό: προστασία κινητήρα MS 18, 3 πόλοι. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Mean Well",
    "code": "ACDC DIN 24V",
    "src": "./photos/meanwell-mdr60.webp",
    "credit": "Mithilrkadam",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:24V_DC_power_supply_din_mount_2.5A.jpg",
    "notes": "Ενδεικτικό: AC/DC τροφοδοτικό MDR-60-24. Δεν είναι HDR. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Mean Well",
    "code": "PSU",
    "src": "./photos/meanwell-24v.webp",
    "credit": "Mithilrkadam",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:24V_DC_power_supply_din_mount_1A.jpg",
    "notes": "Ενδεικτικό: τροφοδοτικό DIN 24 V, 1 A. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Schneider Electric",
    "code": "MOTOR-PROT 3P",
    "src": "./photos/sch-tesys-gv2.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Schneider_TeSys.JPG",
    "notes": "Ενδεικτικό: TeSys GV2-RT07, προστασία κινητήρα 3 πόλων. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Schneider Electric",
    "code": "MOTOR-STARTER 3PH",
    "src": "./photos/sch-tesys-u.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Schneider_TeSys.JPG",
    "notes": "Ενδεικτικό: TeSys U, συγκρότημα εκκίνησης κινητήρα. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Schneider Electric",
    "code": "TARIFF 3P",
    "src": "./photos/sch-c60h-ta25.webp",
    "credit": "SweetWood",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Tarifschalter_1x%28Schneider_C60H-TA25_3P_MGNTA253EP%29_000.jpg",
    "notes": "Ενδεικτικό: C60H TA25, ρυθμιζόμενος περιοριστής 3 πόλων. Όχι μικροαυτόματος σταθερής έντασης. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "GE",
    "code": "MCB 3P",
    "src": "./photos/ge-dg63.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:GE_3-pole_circuit_breaker_B16.JPG",
    "notes": "Ενδεικτικό: GE DG63 B16, 3 πόλοι. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "CHINT",
    "code": "MCB",
    "src": "./photos/chint-nb1.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Chint_circuit_breakers.JPG",
    "notes": "Ενδεικτικό: CHINT NB1-63 B13, 1 πόλος. Περικοπή και μετατροπή σε WebP.",
    "exact": false
  },
  {
    "brand": "Schneider Electric",
    "code": "RCBO",
    "src": "./photos/sch-acti9-rcbo.webp",
    "credit": "Dmitry G",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Schneider_Electric_A9D31620.JPG",
    "notes": "Ακριβές μοντέλο A9D31620. Περικοπή και μετατροπή σε WebP.",
    "exact": true,
    "model": "A9D31620"
  }
];
