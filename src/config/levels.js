// =========================================================================
// 9-Level Story Campaign — Tough Guy Mike vs. The Crimson Syndicate
// =========================================================================

export const LEVELS = [
  {
    id: 1,
    name: 'NEON ALLEY',
    subtitle: 'Backstreet Ambush',
    introSpeaker: 'MIKE',
    introLines: [
      'Crimson Syndicate thugs smashed up Coach’s gym and swiped his championship belt.',
      'Their lookouts are still hanging around Neon Alley. Time to knock some sense into them.'
    ],
    outroSpeaker: 'RAZOR',
    outroLines: [
      'Gah... alright, alright! I’m not carrying the belt!',
      'Our kickboxing crew runs the Midnight Transit strip. Good luck getting past Kenji!'
    ],
    theme: {
      sky: 0x82c8f7,
      skyTop: 0x5caee8,
      skyHorizon: 0xdff1ff,
      fog: 0xcfe8ff,
      asphalt: 0x73787f,
      curb: 0xbcb7ae,
      sidewalk: 0xcac3b7,
      roadLine: 0xf4f6f8,
      buildingBase: 0xb3644c,
      buildingStep: 0x100806,
      brickPalette: [0xb4624c, 0xc97b58, 0xa14e3d, 0xc2926e, 0x9b6b58, 0xb88463],
      trimPalette: [0xe6ddd0, 0xd4cab8, 0xc8bfb0, 0xded6c8],
      awningPalette: [0x2b7a78, 0xb23a3a, 0xd49a3a, 0x355c7d, 0x457b4e],
      carPalette: [0xdcc991, 0xa9b3bd, 0xf2c14e, 0x547aa5, 0xb84a45, 0xebeef0],
      windowWarm: 0xdbe9f4,
      windowCool: 0x7da4c4,
      neonColors: [0xd94f3d, 0x2b7a78, 0xe0a12b, 0x355c7d],
      lampA: 0xfff3d6,
      lampB: 0xe6f2ff,
      hemiSky: 0xd8f0ff,
      hemiGround: 0x8d8274,
      dirLight: 0xfff6e3
    },
    difficulty: {
      hpMult: 1.0,
      speedMult: 1.0,
      dmgMult: 1.0,
      cooldownMult: 1.0,
      globalGap: 0.82,
      maxAttackers: 1,
      blockChance: 0.03,
      medkitChance: 0.50,
      zoneHeal: 24
    },
    events: {
      obstacleCount: [3, 4],
      carChance: 0.48,
      eventInterval: [6.2, 9.0],
      initialDelay: [2.6, 4.0],
      carSpeed: [14.5, 16.5],
      carWarnTime: 1.7,
      carDamage: 42,
      fallWarnTime: 0.72,
      fallBurstMax: 1,
      fallDamage: 24
    },
    zones: [
      {
        title: 'LEVEL 1 - ZONE 1',
        sub: 'NEON ALLEY - CLEAR THE LOOKOUTS!',
        anchorX: 0,
        spawns: [
          { type: 'brawler', name: 'FLANNEL THUG', visual: 'flannel', dx: 5.5, z: -0.6 },
          { type: 'kickboxer', name: 'MOHAWK PUNK', visual: 'punk', dx: 7.2, z: 0.8 }
        ]
      },
      {
        title: 'LEVEL 1 - ZONE 2',
        sub: 'ALLEY REINFORCEMENTS!',
        anchorX: 18,
        spawns: [
          { type: 'brawler', name: 'FLANNEL THUG', visual: 'flannel', dx: 5.2, z: -1.1 },
          { type: 'boxer', name: 'STREET BOXER', visual: 'boxer', dx: 6.4, z: 0.1 },
          { type: 'striker', name: 'SKULL THUG', visual: 'hoodie', dx: -6.0, z: 1.0 }
        ]
      },
      {
        title: 'LEVEL 1 - BOSS',
        sub: 'RAZOR BLOCKS THE EXIT!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'RAZOR', visual: 'biker', scale: 1.14, dx: 6.2, z: 0 },
          { type: 'kickboxer', name: 'MOHAWK PUNK', visual: 'punk', dx: 7.4, z: 1.3 }
        ]
      }
    ]
  },
  {
    id: 2,
    name: 'MIDNIGHT TRANSIT',
    subtitle: 'Subway Strip',
    introSpeaker: 'MIKE',
    introLines: [
      'Razor spilled the trail. The Syndicate’s kickboxers own the downtown transit strip.',
      'Stay light on your feet and watch those high roundhouses.'
    ],
    outroSpeaker: 'KENJI',
    outroLines: [
      'Tch... your guard is tighter than I heard.',
      'You’re too late anyway. Freight marked with the Shark crest is already moving at Pier 9!'
    ],
    theme: {
      sky: 0x7bc2f5,
      skyTop: 0x4da4e6,
      skyHorizon: 0xdaf0ff,
      fog: 0xcbe6fb,
      asphalt: 0x6c737b,
      curb: 0xb7bcc2,
      sidewalk: 0xc4c6c8,
      roadLine: 0xf6f7f8,
      buildingBase: 0xa86452,
      buildingStep: 0x100806,
      brickPalette: [0xad5f49, 0xbf7d5d, 0x8f5b52, 0xc7a384, 0x9b8072, 0xb56b4d],
      trimPalette: [0xe3dfd8, 0xd1cbc2, 0xc4c0b8, 0xdcd7cf],
      awningPalette: [0x266a78, 0xc2493b, 0x3f7a53, 0xd99e32, 0x43577d],
      carPalette: [0xf4c542, 0xb2bcc6, 0xd7c593, 0x4b779e, 0xf0f2f4, 0x9e3f3b],
      windowWarm: 0xe2eff8,
      windowCool: 0x739fc2,
      neonColors: [0x2f7d6e, 0xd49b35, 0x34699a, 0xc2493b],
      lampA: 0xfff8e7,
      lampB: 0xebf5ff,
      hemiSky: 0xdbf1ff,
      hemiGround: 0x85847d,
      dirLight: 0xfffaf0
    },
    difficulty: {
      hpMult: 1.25,
      speedMult: 1.12,
      dmgMult: 1.22,
      cooldownMult: 0.85,
      globalGap: 0.65,
      maxAttackers: 2,
      blockChance: 0.07,
      medkitChance: 0.42,
      zoneHeal: 20
    },
    events: {
      obstacleCount: [4, 5],
      carChance: 0.56,
      eventInterval: [4.8, 7.4],
      initialDelay: [2.2, 3.5],
      carSpeed: [16.0, 18.5],
      carWarnTime: 1.52,
      carDamage: 48,
      fallWarnTime: 0.65,
      fallBurstMax: 2,
      fallDamage: 28
    },
    zones: [
      {
        title: 'LEVEL 2 - ZONE 1',
        sub: 'TRANSIT STRIP - VANDAL SKATERS!',
        anchorX: 0,
        spawns: [
          { type: 'skater', name: 'VANDAL SKATER', visual: 'skater', dx: 5.6, z: -0.9 },
          { type: 'striker', name: 'SKULL THUG', visual: 'hoodie', dx: 6.9, z: 0.8 },
          { type: 'brawler', name: 'FLANNEL THUG', visual: 'flannel', dx: -5.8, z: 0.0 }
        ]
      },
      {
        title: 'LEVEL 2 - ZONE 2',
        sub: 'PLATFORM ENFORCERS!',
        anchorX: 18,
        spawns: [
          { type: 'kickboxer', name: 'MOHAWK PUNK', visual: 'punk', dx: 5.4, z: -1.2 },
          { type: 'grappler', name: 'IRON GRAPPLER', visual: 'grappler', dx: 6.8, z: 0.2 },
          { type: 'skater', name: 'BAT SKATER', visual: 'skater', dx: -6.0, z: 1.1 }
        ]
      },
      {
        title: 'LEVEL 2 - BOSS',
        sub: 'KENJI OF THE TRANSIT STRIP!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'KENJI', visual: 'merc', scale: 1.16, dx: 6.1, z: 0 },
          { type: 'skater', name: 'VANDAL SKATER', visual: 'skater', dx: -5.8, z: -1.1 },
          { type: 'kickboxer', name: 'MOHAWK PUNK', visual: 'punk', dx: 7.4, z: 1.2 }
        ]
      }
    ]
  },
  {
    id: 3,
    name: 'IRON PIER',
    subtitle: 'Harbor Contraband',
    introSpeaker: 'MIKE',
    introLines: [
      'Steel containers, salty fog, and Shark-crest trucks idling by Pier 9.',
      'Crusher’s crew won’t let me near the manifest — good thing I brought my fists.'
    ],
    outroSpeaker: 'MIKE',
    outroLines: [
      'Crusher is out cold. This manifest points straight to High Voltage above the old arcade.',
      'Lord Vex is hoarding everything up in Syndicate Tower. Almost there.'
    ],
    theme: {
      sky: 0x8dd0f5,
      skyTop: 0x5db0e0,
      skyHorizon: 0xe3f4fc,
      fog: 0xd4ecf7,
      asphalt: 0x747c85,
      curb: 0xbac0c6,
      sidewalk: 0xc9ced1,
      roadLine: 0xf5f5f5,
      buildingBase: 0x997362,
      buildingStep: 0x0e0a08,
      brickPalette: [0x9f6b5b, 0xb8826a, 0x87929e, 0xc7a78a, 0xa85d4c, 0x8c7265],
      trimPalette: [0xe6eaed, 0xd4d9dc, 0xc5ccd1, 0xdfe3e6],
      awningPalette: [0x2a6f97, 0xd96b27, 0x3d7c68, 0xb54444, 0x4f5d75],
      carPalette: [0xe8edf0, 0x99a9b5, 0xd1bf8e, 0x3f6e8f, 0xd46a3e, 0xb5bcc2],
      windowWarm: 0xe6f3fb,
      windowCool: 0x6f9ec0,
      neonColors: [0xd96b27, 0x2a6f97, 0xe0a12b, 0x3d7c68],
      lampA: 0xfff3db,
      lampB: 0xe0f3ff,
      hemiSky: 0xdcf2ff,
      hemiGround: 0x858d94,
      dirLight: 0xfff5e6
    },
    difficulty: {
      hpMult: 1.55,
      speedMult: 1.22,
      dmgMult: 1.45,
      cooldownMult: 0.72,
      globalGap: 0.52,
      maxAttackers: 2,
      blockChance: 0.11,
      medkitChance: 0.36,
      zoneHeal: 16
    },
    events: {
      obstacleCount: [5, 6],
      carChance: 0.50,
      eventInterval: [4.0, 6.4],
      initialDelay: [2.0, 3.2],
      carSpeed: [17.5, 20.0],
      carWarnTime: 1.38,
      carDamage: 56,
      fallWarnTime: 0.60,
      fallBurstMax: 2,
      fallDamage: 32
    },
    zones: [
      {
        title: 'LEVEL 3 - ZONE 1',
        sub: 'PIER 9 - RIVET WELDERS!',
        anchorX: 0,
        spawns: [
          { type: 'shielder', name: 'RIVET WELDER', visual: 'welder', dx: 5.2, z: -1.0 },
          { type: 'skater', name: 'VANDAL SKATER', visual: 'skater', dx: 6.5, z: 0.4 },
          { type: 'brawler', name: 'FLANNEL THUG', visual: 'flannel', dx: -5.6, z: 1.0 },
          { type: 'kickboxer', name: 'MOHAWK PUNK', visual: 'punk', dx: -6.8, z: -0.6 }
        ]
      },
      {
        title: 'LEVEL 3 - ZONE 2',
        sub: 'CONTAINER GAUNTLET!',
        anchorX: 18,
        spawns: [
          { type: 'shielder', name: 'HATCH SHIELD', visual: 'welder', dx: 5.4, z: -1.1 },
          { type: 'boxer', name: 'DOCK BOXER', visual: 'boxer', dx: 6.6, z: 0.1 },
          { type: 'brawler', name: 'BIKER BRUISER', visual: 'biker', dx: 7.4, z: 1.3 },
          { type: 'striker', name: 'SKULL THUG', visual: 'hoodie', dx: -6.1, z: 0.2 }
        ]
      },
      {
        title: 'LEVEL 3 - BOSS',
        sub: 'CRUSHER RULES PIER 9!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'CRUSHER', visual: 'brute', scale: 1.30, dx: 6.2, z: 0 },
          { type: 'shielder', name: 'RIVET WELDER', visual: 'welder', dx: -5.9, z: -1.0 },
          { type: 'skater', name: 'BAT SKATER', visual: 'skater', dx: 7.5, z: 1.3 },
          { type: 'striker', name: 'SKULL THUG', visual: 'hoodie', dx: -7.1, z: 0.8 }
        ]
      }
    ]
  },
  {
    id: 4,
    name: 'HIGH VOLTAGE',
    subtitle: 'Arcade Rooftops',
    introSpeaker: 'MIKE',
    introLines: [
      'The neon district is humming tonight. Only Vortex and the elite Strikers stand between me and Syndicate Tower.',
      'No more holding back — time to use every move in my arsenal!'
    ],
    outroSpeaker: 'VORTEX',
    outroLines: [
      'Impossible... nobody breaks through our rooftop squad alone.',
      'Take the elevator up to the Penthouse if you dare. Lord Vex is waiting with your Coach’s belt!'
    ],
    theme: {
      sky: 0x88c4f2,
      skyTop: 0x569fdf,
      skyHorizon: 0xe6efff,
      fog: 0xd6e6f7,
      asphalt: 0x71757d,
      curb: 0xbcb6ad,
      sidewalk: 0xccC3b8,
      roadLine: 0xf7f7f5,
      buildingBase: 0xb8664e,
      buildingStep: 0x120906,
      brickPalette: [0xba5e4a, 0xd17e58, 0x9c4e43, 0xc99c72, 0x8d6357, 0xb5755c],
      trimPalette: [0xede4d7, 0xd9cebe, 0xcbc0b2, 0xe3dacb],
      awningPalette: [0xc23c42, 0x2e7573, 0xd99b2e, 0x3b5984, 0x527a44],
      carPalette: [0xdcc88d, 0xb0b7bf, 0xc94f47, 0x4d739e, 0xf2f0eb, 0xebbc49],
      windowWarm: 0xf0ebe1,
      windowCool: 0x759ec4,
      neonColors: [0xc23c42, 0xd99b2e, 0x2e7573, 0x3b5984],
      lampA: 0xffecc4,
      lampB: 0xdeeeff,
      hemiSky: 0xdceeff,
      hemiGround: 0x968576,
      dirLight: 0xffecc9
    },
    difficulty: {
      hpMult: 1.88,
      speedMult: 1.32,
      dmgMult: 1.70,
      cooldownMult: 0.60,
      globalGap: 0.42,
      maxAttackers: 3,
      blockChance: 0.16,
      medkitChance: 0.32,
      zoneHeal: 14
    },
    events: {
      obstacleCount: [5, 6],
      carChance: 0.52,
      eventInterval: [3.4, 5.5],
      initialDelay: [1.8, 2.9],
      carSpeed: [19.0, 21.8],
      carWarnTime: 1.25,
      carDamage: 64,
      fallWarnTime: 0.54,
      fallBurstMax: 3,
      fallDamage: 36
    },
    zones: [
      {
        title: 'LEVEL 4 - ZONE 1',
        sub: 'ARCADE ROOFTOPS - VOLT ACROBATS!',
        anchorX: 0,
        spawns: [
          { type: 'acrobat', name: 'VOLT ACROBAT', visual: 'spark', dx: 5.2, z: -1.1 },
          { type: 'striker', name: 'MERCENARY', visual: 'merc', dx: 6.5, z: 0.2 },
          { type: 'skater', name: 'BAT SKATER', visual: 'skater', dx: -5.8, z: 0.9 },
          { type: 'brawler', name: 'BIKER BRUISER', visual: 'biker', dx: -6.9, z: -0.7 }
        ]
      },
      {
        title: 'LEVEL 4 - ZONE 2',
        sub: 'NEON GAUNTLET!',
        anchorX: 18,
        spawns: [
          { type: 'shielder', name: 'RIVET WELDER', visual: 'welder', dx: 5.0, z: -1.2 },
          { type: 'acrobat', name: 'NEON COIL', visual: 'spark', dx: 6.3, z: -0.1 },
          { type: 'grappler', name: 'ARCADE GRAPPLER', visual: 'grappler', dx: 7.4, z: 1.0 },
          { type: 'brawler', name: 'BIKER BRUISER', visual: 'biker', dx: -5.7, z: 0.8 },
          { type: 'kickboxer', name: 'MOHAWK PUNK', visual: 'punk', dx: -6.9, z: -0.9 }
        ]
      },
      {
        title: 'LEVEL 4 - BOSS',
        sub: 'VORTEX STRIKES!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'VORTEX', visual: 'merc', scale: 1.18, dx: 6.2, z: 0 },
          { type: 'acrobat', name: 'VOLT ACROBAT', visual: 'spark', dx: -5.8, z: -1.2 },
          { type: 'shielder', name: 'HATCH SHIELD', visual: 'welder', dx: 7.5, z: 1.2 },
          { type: 'striker', name: 'SKULL THUG', visual: 'hoodie', dx: -7.0, z: 0.9 }
        ]
      }
    ]
  },
  {
    id: 5,
    name: 'SYNDICATE PENTHOUSE',
    subtitle: 'Final Reckoning',
    introSpeaker: 'LORD VEX',
    introLines: [
      'So the gym rat climbed all the way to my penthouse floor. Impressive.',
      'Your Coach’s belt hangs right behind me. Come take it — if you can survive!'
    ],
    outroSpeaker: 'LORD VEX',
    outroLines: [
      'Gah... you think beating me ends it? You’re too late, gym rat!',
      'My lieutenant Big Mac already hauled Coach’s belt out to Rust Row on the South Side!'
    ],
    theme: {
      sky: 0x94c6ed,
      skyTop: 0x5f9fd9,
      skyHorizon: 0xffe9c7,
      fog: 0xf0e1c9,
      asphalt: 0x757273,
      curb: 0xc2b6a4,
      sidewalk: 0xd1c4b2,
      roadLine: 0xfaf6eb,
      buildingBase: 0xbe6d4e,
      buildingStep: 0x120906,
      brickPalette: [0xbf6349, 0xd6885b, 0xa34d3e, 0xd4a472, 0x9c6e59, 0xc27b55],
      trimPalette: [0xf2e8d8, 0xdfd3bf, 0xd1c4b0, 0xe8dcc8],
      awningPalette: [0xa83232, 0x2d6b69, 0xd9962b, 0x354f6b, 0x4e7340],
      carPalette: [0xe3cd8e, 0xb8b5ae, 0xf2bf41, 0xb8463e, 0x4c7191, 0xf2efe9],
      windowWarm: 0xfff0cc,
      windowCool: 0x89a8c4,
      neonColors: [0xd9962b, 0xa83232, 0x2d6b69, 0x354f6b],
      lampA: 0xffe8b5,
      lampB: 0xffecc4,
      hemiSky: 0xffeccf,
      hemiGround: 0x9c866d,
      dirLight: 0xffe4b8
    },
    difficulty: {
      hpMult: 2.25,
      speedMult: 1.40,
      dmgMult: 1.98,
      cooldownMult: 0.50,
      globalGap: 0.34,
      maxAttackers: 3,
      blockChance: 0.21,
      medkitChance: 0.28,
      zoneHeal: 12
    },
    events: {
      obstacleCount: [5, 6],
      carChance: 0.55,
      eventInterval: [2.8, 4.8],
      initialDelay: [1.6, 2.6],
      carSpeed: [20.5, 23.5],
      carWarnTime: 1.15,
      carDamage: 72,
      fallWarnTime: 0.48,
      fallBurstMax: 3,
      fallDamage: 42
    },
    zones: [
      {
        title: 'LEVEL 5 - ZONE 1',
        sub: 'PENTHOUSE - CRIMSON KENSEI!',
        anchorX: 0,
        spawns: [
          { type: 'bladesman', name: 'CRIMSON KENSEI', visual: 'ronin', dx: 5.3, z: -1.0 },
          { type: 'boxer', name: 'PENTHOUSE BOXER', visual: 'boxer', dx: 6.5, z: 0.2 },
          { type: 'acrobat', name: 'VOLT ACROBAT', visual: 'spark', dx: -5.8, z: 1.0 },
          { type: 'brawler', name: 'BIKER BRUISER', visual: 'biker', dx: -6.9, z: -0.6 }
        ]
      },
      {
        title: 'LEVEL 5 - ZONE 2',
        sub: 'PENTHOUSE - ELITE GAUNTLET!',
        anchorX: 18,
        spawns: [
          { type: 'bladesman', name: 'KATANA GUARD', visual: 'ronin', dx: 5.0, z: -1.2 },
          { type: 'shielder', name: 'RIVET WELDER', visual: 'welder', dx: 6.4, z: 0.4 },
          { type: 'striker', name: 'SKULL THUG', visual: 'hoodie', dx: 7.4, z: 1.3 },
          { type: 'acrobat', name: 'NEON COIL', visual: 'spark', dx: -5.8, z: -0.8 },
          { type: 'striker', name: 'MERCENARY', visual: 'merc', dx: -7.0, z: 1.0 }
        ]
      },
      {
        title: 'LEVEL 5 - BOSS',
        sub: 'LORD VEX - PENTHOUSE SHOWDOWN!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'LORD VEX', visual: 'brute', scale: 1.34, dx: 6.2, z: 0 },
          { type: 'bladesman', name: 'ROYAL KENSEI', visual: 'ronin', dx: -5.9, z: -1.2 },
          { type: 'acrobat', name: 'VOLT ACROBAT', visual: 'spark', dx: 7.4, z: 1.2 },
          { type: 'kickboxer', name: 'BODYGUARD', visual: 'punk', dx: -7.1, z: 0.9 }
        ]
      }
    ]
  },
  {
    id: 6,
    name: 'RUST ROW',
    subtitle: 'South Side Badlands',
    introSpeaker: 'MIKE',
    introLines: [
      'Broken glass, burn barrels, and boarded-up blocks. This is the roughest strip in town.',
      'Big Mac’s South Side thugs are holding Coach’s belt at the end of Rust Row. Time to take it back!'
    ],
    outroSpeaker: 'BIG MAC',
    outroLines: [
      'Agh... damn, you hit like a freight train! I don’t even have your Coach’s belt!',
      'Foreman Kane locked it inside Iron Depot — the Syndicate’s main cargo warehouse!'
    ],
    theme: {
      district: 'ghetto',
      sky: 0xb0b5ae,
      skyTop: 0x7e878c,
      skyHorizon: 0xdccbb2,
      fog: 0xc4beb0,
      asphalt: 0x52565a,
      curb: 0x8f8a82,
      sidewalk: 0x9c968b,
      roadLine: 0xc9b468,
      buildingBase: 0x7d584b,
      buildingStep: 0x0c0706,
      brickPalette: [0x7d4c3e, 0x6e5c52, 0x8a644e, 0x63574f, 0x7a695c, 0x5f4b44],
      trimPalette: [0x9c9488, 0x878077, 0x78716a, 0xa89f92],
      awningPalette: [0x6e3530, 0x45594c, 0x7a5c32, 0x3b4859, 0x5c3c4c],
      carPalette: [0x6e5b48, 0x5a6369, 0x7a3b34, 0x4b5c49, 0x8c7b55, 0x63605c],
      windowWarm: 0xc9b896,
      windowCool: 0x51606b,
      neonColors: [0xd9483b, 0xd48e2a, 0x3b8a6b, 0xc23b6e],
      lampA: 0xffd79a,
      lampB: 0xc4d0d8,
      hemiSky: 0xc9c7be,
      hemiGround: 0x615950,
      dirLight: 0xffe4bd
    },
    difficulty: {
      hpMult: 2.55,
      speedMult: 1.48,
      dmgMult: 2.22,
      cooldownMult: 0.44,
      globalGap: 0.29,
      maxAttackers: 3,
      blockChance: 0.25,
      medkitChance: 0.24,
      zoneHeal: 10
    },
    events: {
      obstacleCount: [6, 6],
      carChance: 0.58,
      eventInterval: [2.4, 4.2],
      initialDelay: [1.4, 2.3],
      carSpeed: [21.8, 25.0],
      carWarnTime: 1.05,
      carDamage: 78,
      fallWarnTime: 0.44,
      fallBurstMax: 3,
      fallDamage: 46
    },
    zones: [
      {
        title: 'LEVEL 6 - ZONE 1',
        sub: 'RUST ROW - ARSONISTS & THUGS!',
        anchorX: 0,
        spawns: [
          { type: 'brawler', name: 'CORNER THUG', visual: 'thug', dx: 5.2, z: -1.0 },
          { type: 'thrower', name: 'SLAG ARSONIST', visual: 'pyro', dx: 6.8, z: 0.4 },
          { type: 'skater', name: 'BAT SKATER', visual: 'skater', dx: -5.8, z: 1.0 },
          { type: 'brawler', name: 'BLOCK BRUISER', visual: 'biker', dx: -6.9, z: -0.6 }
        ]
      },
      {
        title: 'LEVEL 6 - ZONE 2',
        sub: 'SOUTH SIDE TURF WAR!',
        anchorX: 18,
        spawns: [
          { type: 'striker', name: 'SOUTH SIDE THUG', visual: 'thug', dx: 5.0, z: -1.2 },
          { type: 'thrower', name: 'FLASK BOMBER', visual: 'pyro', dx: 7.0, z: 0.3 },
          { type: 'grappler', name: 'BLOCK GRAPPLER', visual: 'grappler', dx: 7.4, z: 1.2 },
          { type: 'kickboxer', name: 'GUTTER PUNK', visual: 'punk', dx: -5.8, z: -0.8 },
          { type: 'brawler', name: 'SLUM ENFORCER', visual: 'flannel', dx: -7.0, z: 1.0 }
        ]
      },
      {
        title: 'LEVEL 6 - BOSS',
        sub: 'BIG MAC - KING OF RUST ROW!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'BIG MAC', visual: 'brute', scale: 1.36, dx: 6.2, z: 0 },
          { type: 'thrower', name: 'SLAG ARSONIST', visual: 'pyro', dx: -6.2, z: -1.2 },
          { type: 'brawler', name: 'CORNER THUG', visual: 'thug', dx: 7.4, z: 1.2 },
          { type: 'bladesman', name: 'CRIMSON KENSEI', visual: 'ronin', dx: -7.1, z: 0.9 },
          { type: 'kickboxer', name: 'ALLEY PUNK', visual: 'punk', dx: 5.0, z: -1.4 }
        ]
      }
    ]
  },
  {
    id: 7,
    name: 'IRON DEPOT',
    subtitle: 'Syndicate Cargo Warehouse',
    introSpeaker: 'MIKE',
    introLines: [
      'Towering freight racks, steel shipping containers, and roaring forklifts everywhere.',
      'Foreman Kane is guarding Coach’s belt in Bay 7. Time to shut Iron Depot down for good!'
    ],
    outroSpeaker: 'FOREMAN KANE',
    outroLines: [
      'Agh... tough break, champ! The vault’s empty!',
      'Sludge King hauled Coach’s belt straight down through the storm grates into The Sewer!'
    ],
    theme: {
      district: 'warehouse',
      sky: 0xb6c4cc,
      skyTop: 0x7d8f9c,
      skyHorizon: 0xdbe2e6,
      fog: 0xbec7cc,
      asphalt: 0x676d73,
      curb: 0xd9a82b,
      sidewalk: 0x7c8287,
      roadLine: 0xf2be22,
      buildingBase: 0x4f5d6b,
      buildingStep: 0x0b0e12,
      brickPalette: [0x536270, 0x6e5a4d, 0x455869, 0x7a4a3a, 0x5c6870, 0x4c545c],
      trimPalette: [0xd99b26, 0x8e969e, 0x4a5056, 0xb88628],
      awningPalette: [0xc95f24, 0x2b6285, 0xc99624, 0x3b6e52, 0x8c3530],
      carPalette: [0xe8a820, 0xd96b1f, 0xc7921e, 0x3b6e8c, 0x8f3a2e, 0xb8862b],
      windowWarm: 0xfff0cc,
      windowCool: 0x9bb8cc,
      neonColors: [0xf2be22, 0xd95f24, 0x2d8a78, 0xc93838],
      lampA: 0xfff0c7,
      lampB: 0xd6e8f5,
      hemiSky: 0xdce6ed,
      hemiGround: 0x676b70,
      dirLight: 0xfff4dc
    },
    difficulty: {
      hpMult: 2.85,
      speedMult: 1.56,
      dmgMult: 2.46,
      cooldownMult: 0.39,
      globalGap: 0.25,
      maxAttackers: 3,
      blockChance: 0.29,
      medkitChance: 0.20,
      zoneHeal: 8
    },
    events: {
      obstacleCount: [6, 6],
      carChance: 0.60,
      eventInterval: [2.1, 3.8],
      initialDelay: [1.3, 2.1],
      carSpeed: [23.0, 26.2],
      carWarnTime: 0.96,
      carDamage: 84,
      fallWarnTime: 0.40,
      fallBurstMax: 3,
      fallDamage: 50
    },
    zones: [
      {
        title: 'LEVEL 7 - ZONE 1',
        sub: 'IRON DEPOT - LOADING BAY AMBUSH!',
        anchorX: 0,
        spawns: [
          { type: 'brawler', name: 'DOCK LOADER', visual: 'loader', dx: 5.2, z: -1.0 },
          { type: 'juggernaut', name: 'CARGO JUGGERNAUT', visual: 'juggernaut', dx: 6.4, z: 0.4 },
          { type: 'thrower', name: 'SLAG ARSONIST', visual: 'pyro', dx: -6.4, z: 1.0 },
          { type: 'boxer', name: 'PIT BOXER', visual: 'boxer', dx: -7.0, z: -0.6 }
        ]
      },
      {
        title: 'LEVEL 7 - ZONE 2',
        sub: 'HEAVY RACK GAUNTLET!',
        anchorX: 18,
        spawns: [
          { type: 'brawler', name: 'DOCK LOADER', visual: 'loader', dx: 5.0, z: -1.2 },
          { type: 'juggernaut', name: 'CARGO JUGGERNAUT', visual: 'juggernaut', dx: 6.4, z: 0.3 },
          { type: 'shielder', name: 'RIVET WELDER', visual: 'welder', dx: 7.4, z: 1.2 },
          { type: 'thrower', name: 'FLASK BOMBER', visual: 'pyro', dx: -6.5, z: -0.8 },
          { type: 'bladesman', name: 'CRIMSON KENSEI', visual: 'ronin', dx: -7.0, z: 1.0 }
        ]
      },
      {
        title: 'LEVEL 7 - BOSS',
        sub: 'FOREMAN KANE - SHUT DOWN IRON DEPOT!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'FOREMAN KANE', visual: 'loader', scale: 1.38, dx: 6.2, z: 0 },
          { type: 'juggernaut', name: 'CARGO JUGGERNAUT', visual: 'juggernaut', dx: -5.9, z: -1.2 },
          { type: 'bladesman', name: 'ROYAL KENSEI', visual: 'ronin', dx: 7.4, z: 1.2 },
          { type: 'thrower', name: 'SLAG ARSONIST', visual: 'pyro', dx: -7.1, z: 0.9 },
          { type: 'acrobat', name: 'VOLT ACROBAT', visual: 'spark', dx: 5.0, z: -1.4 }
        ]
      }
    ]
  },
  {
    id: 8,
    name: 'THE SEWER',
    subtitle: 'Undercity Drainage Tunnels',
    introSpeaker: 'MIKE',
    introLines: [
      'Glowing emerald canals, leaking sludge drums, and rusty steel grates everywhere below the city.',
      'Sludge King’s hazmat crew and tunnel lurkers guard Coach’s belt at the end of Sector 08. Finish this!'
    ],
    outroSpeaker: 'SLUDGE KING',
    outroLines: [
      'Gah... you think beating me gets the belt back? Too slow, champ!',
      'The Iron Conductor already loaded Coach’s belt onto the armored train at Ironline Tunnel!'
    ],
    theme: {
      district: 'sewer',
      sky: 0x99bfb6,
      skyTop: 0x6b948b,
      skyHorizon: 0xc2dfd6,
      fog: 0x9dbab2,
      asphalt: 0x5c6862,
      curb: 0x5e4132,
      sidewalk: 0x6c756d,
      roadLine: 0xc9b458,
      buildingBase: 0x4c5c54,
      buildingStep: 0x090f0c,
      brickPalette: [0x6b473a, 0x5f6862, 0x6e7670, 0x4f6356, 0x5e4c42, 0x526158],
      trimPalette: [0x5e4132, 0x828f84, 0x3b4742, 0xb5913d],
      awningPalette: [0x354d3e, 0x2d4a54, 0x8c7820, 0x6e3a28, 0x3f5e2c],
      carPalette: [0x587562, 0x7a8a38, 0x3b635e, 0x6e4738, 0x4c6e34, 0x8c7820],
      windowWarm: 0xdfffa3,
      windowCool: 0x6fa89b,
      neonColors: [0x6bff38, 0xd4a428, 0x38c49e, 0xc2493b],
      lampA: 0xdfffa3,
      lampB: 0xbef2e6,
      hemiSky: 0x9ec9be,
      hemiGround: 0x465249,
      dirLight: 0xe6f7ea
    },
    difficulty: {
      hpMult: 3.18,
      speedMult: 1.64,
      dmgMult: 2.72,
      cooldownMult: 0.35,
      globalGap: 0.22,
      maxAttackers: 3,
      blockChance: 0.33,
      medkitChance: 0.18,
      zoneHeal: 6
    },
    events: {
      obstacleCount: [6, 6],
      carChance: 0.62,
      eventInterval: [1.9, 3.4],
      initialDelay: [1.2, 2.0],
      carSpeed: [24.2, 27.6],
      carWarnTime: 0.88,
      carDamage: 90,
      fallWarnTime: 0.36,
      fallBurstMax: 3,
      fallDamage: 54
    },
    zones: [
      {
        title: 'LEVEL 8 - ZONE 1',
        sub: 'THE SEWER - TUNNEL LURKERS & HAZMAT!',
        anchorX: 0,
        spawns: [
          { type: 'lurker', name: 'SEWER LURKER', visual: 'lurker', dx: 5.2, z: -1.0 },
          { type: 'toxifier', name: 'SLUDGE HAZMAT', visual: 'hazmat', dx: 6.8, z: 0.4 },
          { type: 'boxer', name: 'TUNNEL BOXER', visual: 'boxer', dx: -6.0, z: 1.0 },
          { type: 'lurker', name: 'CLAW STALKER', visual: 'lurker', dx: -7.0, z: -0.7 }
        ]
      },
      {
        title: 'LEVEL 8 - ZONE 2',
        sub: 'BIOHAZARD CANAL GAUNTLET!',
        anchorX: 18,
        spawns: [
          { type: 'grappler', name: 'SEWER GRAPPLER', visual: 'grappler', dx: 5.0, z: -1.1 },
          { type: 'toxifier', name: 'SLUDGE HAZMAT', visual: 'hazmat', dx: 6.9, z: 0.2 },
          { type: 'lurker', name: 'SEWER LURKER', visual: 'lurker', dx: 7.4, z: 1.2 },
          { type: 'bladesman', name: 'CRIMSON KENSEI', visual: 'ronin', dx: -6.1, z: -0.8 },
          { type: 'shielder', name: 'RIVET WELDER', visual: 'welder', dx: -7.0, z: 1.0 }
        ]
      },
      {
        title: 'LEVEL 8 - FINAL BOSS',
        sub: 'SLUDGE KING - CLAIM COACH’S BELT!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'SLUDGE KING', visual: 'hazmat', scale: 1.38, dx: 6.2, z: 0 },
          { type: 'toxifier', name: 'SLUDGE HAZMAT', visual: 'hazmat', dx: -6.2, z: -1.2 },
          { type: 'lurker', name: 'SEWER LURKER', visual: 'lurker', dx: 7.4, z: 1.2 },
          { type: 'grappler', name: 'SEWER GRAPPLER', visual: 'grappler', dx: -7.1, z: 0.9 },
          { type: 'boxer', name: 'TUNNEL BOXER', visual: 'boxer', dx: 5.0, z: -1.4 }
        ]
      }
    ]
  },
  {
    id: 9,
    name: 'IRONLINE TUNNEL',
    subtitle: 'Rail Approach & Freight Tunnel',
    introSpeaker: 'MIKE',
    introLines: [
      'Gravel ballast, flashing crossing gates, and cold steel rails leading straight into the mountain tunnel.',
      'The Iron Conductor’s armored express is idling inside with Coach’s belt. Time to derail the Syndicate!'
    ],
    outroSpeaker: 'MIKE',
    outroLines: [
      'The Iron Conductor is derailed and the Syndicate rail line is shut down for good!',
      'Coach’s championship belt is finally back home — time to celebrate!'
    ],
    theme: {
      district: 'rail',
      sky: 0x89bce0,
      skyTop: 0x4f8cc4,
      skyHorizon: 0xffe4bd,
      fog: 0xc9dbe6,
      asphalt: 0x67645e,
      curb: 0x8f8a80,
      sidewalk: 0x7c786e,
      roadLine: 0xf2be22,
      buildingBase: 0x5c534a,
      buildingStep: 0x0c0a08,
      brickPalette: [0x6e5447, 0x5c646b, 0x7a6554, 0x4f565e, 0x73443a, 0x615d56],
      trimPalette: [0xd9a82b, 0x9aa2aa, 0x454a50, 0xb88628],
      awningPalette: [0x9e302b, 0x2b5575, 0xc99624, 0x3b5c46, 0x4d4742],
      carPalette: [0x9e302b, 0x2b5575, 0xd99b26, 0x4a5560, 0x3f6148, 0x7a4b38],
      windowWarm: 0xffe4a3,
      windowCool: 0x7aa4c4,
      neonColors: [0xf2be22, 0xd9483b, 0x38c49e, 0xff8c24],
      lampA: 0xffd78a,
      lampB: 0xcbe4ff,
      hemiSky: 0xd4e8f7,
      hemiGround: 0x6c655c,
      dirLight: 0xffefd1
    },
    difficulty: {
      hpMult: 3.52,
      speedMult: 1.72,
      dmgMult: 2.98,
      cooldownMult: 0.31,
      globalGap: 0.19,
      maxAttackers: 3,
      blockChance: 0.37,
      medkitChance: 0.16,
      zoneHeal: 5
    },
    events: {
      obstacleCount: [6, 6],
      carChance: 0.64,
      eventInterval: [1.7, 3.1],
      initialDelay: [1.1, 1.8],
      carSpeed: [25.5, 29.0],
      carWarnTime: 0.80,
      carDamage: 96,
      fallWarnTime: 0.33,
      fallBurstMax: 3,
      fallDamage: 58
    },
    zones: [
      {
        title: 'LEVEL 9 - ZONE 1',
        sub: 'RAIL APPROACH - CLEAR THE TRACK CREW!',
        anchorX: 0,
        spawns: [
          { type: 'spiker', name: 'RAIL SPIKER', visual: 'spiker', dx: 5.2, z: -1.0 },
          { type: 'switchman', name: 'SIGNAL SWITCHMAN', visual: 'switchman', dx: 6.8, z: 0.4 },
          { type: 'stoker', name: 'COAL STOKER', visual: 'stoker', dx: -6.0, z: 1.0 },
          { type: 'brawler', name: 'YARD BRUISER', visual: 'loader', dx: -7.0, z: -0.7 }
        ]
      },
      {
        title: 'LEVEL 9 - TUNNEL MOUTH',
        sub: 'RAILBREAKER GUARDS THE PORTAL!',
        anchorX: 18,
        spawns: [
          { type: 'boss', name: 'RAILBREAKER', visual: 'stoker', scale: 1.30, dx: 6.0, z: 0 },
          { type: 'switchman', name: 'FLARE SWITCHMAN', visual: 'switchman', dx: -6.2, z: -1.0 },
          { type: 'spiker', name: 'SPIKE DRIVER', visual: 'spiker', dx: 7.4, z: 1.2 },
          { type: 'bladesman', name: 'TRACK KENSEI', visual: 'ronin', dx: -7.2, z: 0.9 }
        ]
      },
      {
        title: 'LEVEL 9 - FINAL BOSS',
        sub: 'IRON CONDUCTOR - DERAIL THE SYNDICATE!',
        anchorX: 36,
        isBossZone: true,
        spawns: [
          { type: 'boss', name: 'IRON CONDUCTOR', visual: 'conductor', scale: 1.40, dx: 6.2, z: 0 },
          { type: 'stoker', name: 'BOILER STOKER', visual: 'stoker', dx: -6.2, z: -1.2 },
          { type: 'switchman', name: 'SIGNAL SWITCHMAN', visual: 'switchman', dx: 7.4, z: 1.2 },
          { type: 'spiker', name: 'RAIL SPIKER', visual: 'spiker', dx: -7.1, z: 0.9 },
          { type: 'lurker', name: 'TUNNEL LURKER', visual: 'lurker', dx: 5.0, z: -1.4 }
        ]
      }
    ]
  }
];
