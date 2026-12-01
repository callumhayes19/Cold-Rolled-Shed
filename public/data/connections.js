/* =====================================================================
   CONNECTION LIBRARY — from "Cold Rolled Shed - Standard Details" (DXF), extracted by tools/extract_connections.py.
   haunch: knee brackets HB{pitch}{depth}; pos 'lower' = gable eaves and the low side of a single slope,
           'upper' = the high side of a single slope (5°). col holes: 'at' = mm below the bracket top (flush with the
           column top in the standard detail), 'off' = mm from the web centre line (+ toward the rafter side).
           raf holes: 'at' = mm from the square-cut rafter end, 'off' = mm from the rafter centre line (+ toward the
           top flange). plateTopAboveRafterTop = bracket top above the rafter's top corner at the column face.
   apex:   APB{pitch}{depth}, raf holes from the square-cut apex end (bottom corners meet on the ridge line).
   base:   SED baseplate brackets: 2 bolts to the column web 35 above the slab at boltCrs, 2 epoxy anchors at anchorCrs.
   Bolts per joint are the total for the joint (a back-to-back pair has two brackets on the same bolts).
   Rafter and apex hole positions are snapped to the nearest 5 mm (the drawn blocks carry ~1 mm drafting noise).
   Haunch and apex bracket plates are 3 mm (confirmed); bracket masses are for 3 mm plate.
   Not in the standard details: MC200 haunch / apex (the sheets say 8-M12, the blocks show 10 holes — to confirm),
   MC350, and pitches other than 5° (single slope) and 11° / 15° / 22° (gable).
   ===================================================================== */
const CONNECTIONS={
 "source": "Cold Rolled Shed - Standard Details (Richards Consulting Engineers), DXF",
 "plateThickness": 3,
 "haunch": [
  {
   "mark": "HB5250",
   "pitch": 5,
   "depth": 250,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 98.6,
   "kg": 4.18,
   "col": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 185,
     "off": -80,
     "dia": 18
    },
    {
     "at": 185,
     "off": 80,
     "dia": 18
    },
    {
     "at": 435,
     "off": -80,
     "dia": 18
    },
    {
     "at": 435,
     "off": 80,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 165,
     "off": -80,
     "dia": 18
    },
    {
     "at": 165,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "HB5250"
  },
  {
   "mark": "HB5250U",
   "pitch": 5,
   "depth": 250,
   "pos": "upper",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 118.5,
   "kg": 4.21,
   "col": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 185,
     "off": -85,
     "dia": 18
    },
    {
     "at": 185,
     "off": 85,
     "dia": 18
    },
    {
     "at": 435,
     "off": -85,
     "dia": 18
    },
    {
     "at": 435,
     "off": 85,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 40,
     "off": 80,
     "dia": 18
    },
    {
     "at": 165,
     "off": -80,
     "dia": 18
    },
    {
     "at": 170,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "HB250UPPPER"
  },
  {
   "mark": "HB11250",
   "pitch": 11,
   "depth": 250,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 73.6,
   "kg": 4.18,
   "col": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 185,
     "off": -80,
     "dia": 18
    },
    {
     "at": 185,
     "off": 80,
     "dia": 18
    },
    {
     "at": 435,
     "off": -80,
     "dia": 18
    },
    {
     "at": 435,
     "off": 80,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 165,
     "off": -80,
     "dia": 18
    },
    {
     "at": 165,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "HB11250"
  },
  {
   "mark": "HB15250",
   "pitch": 15,
   "depth": 250,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 56.9,
   "kg": 4.18,
   "col": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 185,
     "off": -80,
     "dia": 18
    },
    {
     "at": 185,
     "off": 80,
     "dia": 18
    },
    {
     "at": 435,
     "off": -80,
     "dia": 18
    },
    {
     "at": 435,
     "off": 80,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 165,
     "off": -80,
     "dia": 18
    },
    {
     "at": 165,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "HB25011"
  },
  {
   "mark": "HB22250",
   "pitch": 22,
   "depth": 250,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 16,
   "kg": 4.18,
   "col": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 185,
     "off": -80,
     "dia": 18
    },
    {
     "at": 185,
     "off": 80,
     "dia": 18
    },
    {
     "at": 435,
     "off": -80,
     "dia": 18
    },
    {
     "at": 435,
     "off": 80,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 165,
     "off": -80,
     "dia": 18
    },
    {
     "at": 165,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "HB22250"
  },
  {
   "mark": "HB5300",
   "pitch": 5,
   "depth": 300,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 93.9,
   "kg": 5.37,
   "col": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 220,
     "off": -100,
     "dia": 18
    },
    {
     "at": 220,
     "off": 100,
     "dia": 18
    },
    {
     "at": 465,
     "off": -100,
     "dia": 18
    },
    {
     "at": 465,
     "off": 100,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 185,
     "off": -100,
     "dia": 18
    },
    {
     "at": 185,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "HB5300 (LOWER)"
  },
  {
   "mark": "HB5300U",
   "pitch": 5,
   "depth": 300,
   "pos": "upper",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 122.8,
   "kg": 5.37,
   "col": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 250,
     "off": -105,
     "dia": 18
    },
    {
     "at": 250,
     "off": 105,
     "dia": 18
    },
    {
     "at": 465,
     "off": -105,
     "dia": 18
    },
    {
     "at": 465,
     "off": 105,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 185,
     "off": -100,
     "dia": 18
    },
    {
     "at": 185,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "HB5300"
  },
  {
   "mark": "HB11300",
   "pitch": 11,
   "depth": 300,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 63.9,
   "kg": 5.37,
   "col": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 220,
     "off": -100,
     "dia": 18
    },
    {
     "at": 220,
     "off": 100,
     "dia": 18
    },
    {
     "at": 465,
     "off": -100,
     "dia": 18
    },
    {
     "at": 465,
     "off": 100,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 185,
     "off": -100,
     "dia": 18
    },
    {
     "at": 185,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "HB11300"
  },
  {
   "mark": "HB15300",
   "pitch": 15,
   "depth": 300,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 43.7,
   "kg": 5.37,
   "col": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 220,
     "off": -100,
     "dia": 18
    },
    {
     "at": 220,
     "off": 100,
     "dia": 18
    },
    {
     "at": 465,
     "off": -100,
     "dia": 18
    },
    {
     "at": 465,
     "off": 100,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 185,
     "off": -100,
     "dia": 18
    },
    {
     "at": 185,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "HB15300"
  },
  {
   "mark": "HB22300",
   "pitch": 22,
   "depth": 300,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 8.2,
   "kg": 5.37,
   "col": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 220,
     "off": -100,
     "dia": 18
    },
    {
     "at": 220,
     "off": 100,
     "dia": 18
    },
    {
     "at": 465,
     "off": -100,
     "dia": 18
    },
    {
     "at": 465,
     "off": 100,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 185,
     "off": -100,
     "dia": 18
    },
    {
     "at": 185,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "HB22300"
  },
  {
   "mark": "HB5400",
   "pitch": 5,
   "depth": 400,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 85,
   "kg": 7.83,
   "col": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 220,
     "off": -140,
     "dia": 18
    },
    {
     "at": 220,
     "off": 140,
     "dia": 18
    },
    {
     "at": 565,
     "off": -140,
     "dia": 18
    },
    {
     "at": 565,
     "off": 140,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 185,
     "off": 140,
     "dia": 18
    },
    {
     "at": 185,
     "off": -140,
     "dia": 18
    }
   ],
   "src": "HB5400"
  },
  {
   "mark": "HB5400U",
   "pitch": 5,
   "depth": 400,
   "pos": "upper",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 122.8,
   "kg": 8.07,
   "col": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 250,
     "off": -145,
     "dia": 18
    },
    {
     "at": 250,
     "off": 145,
     "dia": 18
    },
    {
     "at": 565,
     "off": -145,
     "dia": 18
    },
    {
     "at": 565,
     "off": 145,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 60,
     "off": -140,
     "dia": 18
    },
    {
     "at": 60,
     "off": 140,
     "dia": 18
    },
    {
     "at": 210,
     "off": -140,
     "dia": 18
    },
    {
     "at": 210,
     "off": 140,
     "dia": 18
    }
   ],
   "src": "HB5400UPPER"
  },
  {
   "mark": "HB11400",
   "pitch": 11,
   "depth": 400,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 44.4,
   "kg": 7.82,
   "col": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 220,
     "off": -140,
     "dia": 18
    },
    {
     "at": 220,
     "off": 140,
     "dia": 18
    },
    {
     "at": 565,
     "off": -140,
     "dia": 18
    },
    {
     "at": 565,
     "off": 140,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 185,
     "off": -140,
     "dia": 18
    },
    {
     "at": 185,
     "off": 140,
     "dia": 18
    }
   ],
   "src": "HB11400"
  },
  {
   "mark": "HB15400",
   "pitch": 15,
   "depth": 400,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": 18,
   "kg": 7.82,
   "col": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 220,
     "off": -140,
     "dia": 18
    },
    {
     "at": 220,
     "off": 140,
     "dia": 18
    },
    {
     "at": 565,
     "off": -140,
     "dia": 18
    },
    {
     "at": 565,
     "off": 140,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 185,
     "off": -140,
     "dia": 18
    },
    {
     "at": 185,
     "off": 140,
     "dia": 18
    }
   ],
   "src": "HB15400"
  },
  {
   "mark": "HB22400",
   "pitch": 22,
   "depth": 400,
   "pos": "lower",
   "bolt": "M16",
   "bolts": 10,
   "plateTopAboveRafterTop": -32.4,
   "kg": 7.83,
   "col": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 220,
     "off": -140,
     "dia": 18
    },
    {
     "at": 220,
     "off": 140,
     "dia": 18
    },
    {
     "at": 565,
     "off": -140,
     "dia": 18
    },
    {
     "at": 565,
     "off": 140,
     "dia": 18
    }
   ],
   "raf": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 185,
     "off": 140,
     "dia": 18
    },
    {
     "at": 185,
     "off": -140,
     "dia": 18
    }
   ],
   "src": "HB22400"
  }
 ],
 "apex": [
  {
   "mark": "APB11250",
   "pitch": 11,
   "depth": 250,
   "bolt": "M16",
   "bolts": 8,
   "kg": 2.88,
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 200,
     "off": -80,
     "dia": 18
    },
    {
     "at": 200,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "APB11250"
  },
  {
   "mark": "APB15250",
   "pitch": 15,
   "depth": 250,
   "bolt": "M16",
   "bolts": 8,
   "kg": 2.9,
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 200,
     "off": -80,
     "dia": 18
    },
    {
     "at": 200,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "APB25011"
  },
  {
   "mark": "APB22250",
   "pitch": 22,
   "depth": 250,
   "bolt": "M16",
   "bolts": 8,
   "kg": 2.88,
   "raf": [
    {
     "at": 35,
     "off": -80,
     "dia": 18
    },
    {
     "at": 35,
     "off": 80,
     "dia": 18
    },
    {
     "at": 200,
     "off": -80,
     "dia": 18
    },
    {
     "at": 200,
     "off": 80,
     "dia": 18
    }
   ],
   "src": "APB22250"
  },
  {
   "mark": "APB11300",
   "pitch": 11,
   "depth": 300,
   "bolt": "M16",
   "bolts": 8,
   "kg": 3.6,
   "raf": [
    {
     "at": 35,
     "off": -100,
     "dia": 18
    },
    {
     "at": 35,
     "off": 100,
     "dia": 18
    },
    {
     "at": 210,
     "off": -100,
     "dia": 18
    },
    {
     "at": 210,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "APB11300"
  },
  {
   "mark": "APB15300",
   "pitch": 15,
   "depth": 300,
   "bolt": "M16",
   "bolts": 8,
   "kg": 3.46,
   "raf": [
    {
     "at": 25,
     "off": -100,
     "dia": 18
    },
    {
     "at": 25,
     "off": 100,
     "dia": 18
    },
    {
     "at": 200,
     "off": -100,
     "dia": 18
    },
    {
     "at": 200,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "APB15300"
  },
  {
   "mark": "APB22300",
   "pitch": 22,
   "depth": 300,
   "bolt": "M16",
   "bolts": 8,
   "kg": 3.46,
   "raf": [
    {
     "at": 25,
     "off": -100,
     "dia": 18
    },
    {
     "at": 25,
     "off": 100,
     "dia": 18
    },
    {
     "at": 200,
     "off": -100,
     "dia": 18
    },
    {
     "at": 200,
     "off": 100,
     "dia": 18
    }
   ],
   "src": "APB22300"
  },
  {
   "mark": "APB11400",
   "pitch": 11,
   "depth": 400,
   "bolt": "M16",
   "bolts": 8,
   "kg": 4.62,
   "raf": [
    {
     "at": 45,
     "off": -140,
     "dia": 18
    },
    {
     "at": 45,
     "off": 140,
     "dia": 18
    },
    {
     "at": 200,
     "off": -140,
     "dia": 18
    },
    {
     "at": 200,
     "off": 140,
     "dia": 18
    }
   ],
   "src": "APB11400"
  },
  {
   "mark": "APB15400",
   "pitch": 15,
   "depth": 400,
   "bolt": "M16",
   "bolts": 8,
   "kg": 4.63,
   "raf": [
    {
     "at": 45,
     "off": 140,
     "dia": 18
    },
    {
     "at": 45,
     "off": -140,
     "dia": 18
    },
    {
     "at": 200,
     "off": 140,
     "dia": 18
    },
    {
     "at": 200,
     "off": -140,
     "dia": 18
    }
   ],
   "src": "APB15400"
  },
  {
   "mark": "APB22400",
   "pitch": 22,
   "depth": 400,
   "bolt": "M16",
   "bolts": 8,
   "kg": 4.8,
   "raf": [
    {
     "at": 35,
     "off": -140,
     "dia": 18
    },
    {
     "at": 35,
     "off": 140,
     "dia": 18
    },
    {
     "at": 210,
     "off": -140,
     "dia": 18
    },
    {
     "at": 210,
     "off": 140,
     "dia": 18
    }
   ],
   "src": "APB22400"
  }
 ],
 "base": [
  {
   "mark": "SED200",
   "depth": 200,
   "t": 2,
   "L": 175,
   "boltCrs": 120,
   "anchorCrs": 65,
   "bolt": "M12",
   "anchor": "M12 epoxy anchor x 110 into slab",
   "dia": 14,
   "kg": 0.51
  },
  {
   "mark": "SED250",
   "depth": 250,
   "t": 3,
   "L": 225,
   "boltCrs": 160,
   "anchorCrs": 90,
   "bolt": "M16",
   "anchor": "M16 epoxy anchor x 125 into slab",
   "dia": 18,
   "kg": 0.98
  },
  {
   "mark": "SED300",
   "depth": 300,
   "t": 3,
   "L": 275,
   "boltCrs": 200,
   "anchorCrs": 120,
   "bolt": "M16",
   "anchor": "M16 epoxy anchor x 125 into slab",
   "dia": 18,
   "kg": 1.36
  },
  {
   "mark": "SED400",
   "depth": 400,
   "t": 3,
   "L": 375,
   "boltCrs": 280,
   "anchorCrs": 200,
   "bolt": "M16",
   "anchor": "M16 epoxy anchor x 125 into slab",
   "dia": 18,
   "kg": 1.85
  }
 ],
 "eave": {
  "single": {
   "mark": "EPB150S",
   "desc": "Eave purlin bracket, single frame",
   "screws": 4
  },
  "double": {
   "mark": "EPB150D",
   "desc": "Eave purlin bracket, back-to-back frame",
   "screws": 4
  }
 }
};
if(typeof module!=='undefined')module.exports=CONNECTIONS;
