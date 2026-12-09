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
/* Plate outlines and bolt holes traced from the standard detail sheets (DETAIL_SHEETS, 1:10) — mm.
   haunch: x from the column centreline towards the rafter, y down from the plate top.
   apex: x from the apex centreline, y down from the peak. Brackets with no detail view are absent. */
const BRACKET_GEO={"haunch":{"HB11250":{"outline":[[125.0,500.0],[125.0,328.0],[379.0,278.5],[331.0,33.5],[125.0,73.5],[125.0,0.0],[-125.0,0.0],[-125.0,500.0]],"holes":[[-79.9,34.8],[80.1,34.8],[-79.9,434.8],[80.1,434.8],[-79.9,184.8],[326.2,243.1],[198.6,267.9],[295.6,86.1],[168.0,110.9],[80.1,184.8]]},"HB15250":{"outline":[[125.0,500.0],[125.0,315.5],[392.5,243.5],[327.5,2.0],[125.0,56.5],[125.0,0.0],[-125.0,0.0],[-125.0,500.0]],"holes":[[-80.1,34.8],[79.9,34.8],[-80.1,434.8],[79.9,434.8],[-80.1,184.8],[337.6,211.6],[212.0,245.5],[295.9,57.1],[170.4,91.0],[79.9,184.8]]},"HB22250":{"outline":[[319.5,-63.0],[125.0,16.0],[125.0,0.0],[-125.0,0.0],[-125.0,500.0],[125.0,500.0],[125.0,285.5],[413.5,169.0]],"holes":[[-80.0,35.0],[79.9,35.0],[-80.0,435.0],[79.9,435.0],[-80.0,185.0],[354.8,144.1],[234.3,192.9],[294.8,-4.2],[174.3,44.6],[79.9,185.0]]},"HB5250":{"outline":[[125.0,500.0],[125.0,349.5],[356.0,329.0],[334.0,80.0],[125.0,98.5],[125.0,0.0],[-125.0,0.0],[-125.0,500.0]],"holes":[[-80.2,34.8],[79.8,34.8],[-80.2,434.8],[79.8,434.8],[-80.2,184.8],[307.0,288.2],[177.5,299.6],[293.1,128.9],[163.6,140.2],[79.8,184.8]]},"HB5250U":{"outline":[[125.5,116.0],[361.5,138.5],[335.2,385.5],[125.0,367.0],[125.0,500.0],[-125.0,500.0],[-125.0,0.0],[125.0,0.0]],"holes":[[-84.9,435.1],[85.1,435.1],[-79.9,35.1],[80.1,35.1],[-84.9,185.1],[186.9,166.1],[85.1,185.1],[317.0,178.6],[170.1,325.2],[300.2,337.8]]},"HB11300":{"outline":[[376.0,20.0],[150.0,64.0],[150.0,-0.0],[-150.0,0.0],[-150.0,500.0],[150.0,500.0],[150.0,369.5],[433.0,314.5]],"holes":[[-100.2,35.1],[99.8,35.1],[-100.2,465.1],[99.8,465.1],[-100.2,220.1],[379.3,273.6],[231.7,302.3],[341.1,77.3],[193.5,106.0],[99.8,220.1]]},"HB15300":{"outline":[[150.0,500.0],[150.0,354.5],[450.0,274.0],[372.5,-15.5],[150.0,44.0],[150.0,0.0],[-150.0,0.0],[-150.0,500.0]],"holes":[[-100.1,35.2],[99.8,35.2],[-100.1,465.2],[99.8,465.2],[-100.1,220.2],[393.4,237.1],[248.1,275.9],[341.7,43.9],[196.4,82.7],[99.8,220.2]]},"HB22300":{"outline":[[363.5,-78.0],[150.0,8.5],[150.0,0.0],[-150.0,0.0],[-150.0,500.0],[150.0,500.0],[150.0,332.0],[476.0,200.0]],"holes":[[-99.9,35.2],[100.1,35.2],[-99.9,465.2],[100.1,465.2],[-99.9,220.2],[415.5,170.2],[276.0,226.7],[340.4,-15.1],[201.0,41.3],[100.1,220.2]]},"HB5300U":{"outline":[[150.0,421.5],[150.0,500.0],[-150.0,500.0],[-150.0,0.0],[150.0,0.2],[150.0,120.5],[405.5,143.0],[379.5,442.0]],"holes":[[-105.2,465.1],[104.8,465.1],[-100.2,35.1],[99.8,35.1],[-105.2,250.1],[356.3,189.4],[206.5,176.1],[338.7,388.6],[188.9,375.4],[104.8,250.1]]},"HB5300":{"outline":[[150.0,395.0],[406.0,372.5],[379.5,74.0],[150.0,94.0],[150.0,0.0],[-150.0,0.0],[-150.0,500.0],[150.0,500.0]],"holes":[[-99.9,35.2],[100.1,35.2],[-99.9,465.2],[100.1,465.2],[-99.9,220.2],[356.6,326.4],[206.8,339.6],[339.0,127.2],[189.2,140.4],[100.1,220.2]]},"HB5400U":{"outline":[[200.0,0.0],[200.0,120.5],[491.0,146.0],[455.5,544.5],[200.0,522.0],[200.0,600.0],[-200.0,600.0],[-200.0,0.0]],"holes":[[-145.2,565.1],[144.8,565.1],[-140.2,35.1],[139.8,35.1],[-145.2,250.1],[440.5,202.3],[290.7,189.1],[415.9,481.3],[266.1,468.0],[144.8,250.1]]}},"apex":{"APB11250":{"outline":[[0.0,0.0],[-278.5,54.5],[-230.5,299.5],[0.0,254.5],[231.0,299.5],[279.0,54.5]],"holes":[[-235.5,91.8],[-205.0,248.8],[-73.4,59.9],[-42.7,217.2],[236.0,91.8],[205.4,248.8],[73.8,59.9],[43.2,217.2]]},"APB15250":{"outline":[[0.0,0.0],[-292.0,78.5],[-227.0,320.0],[0.0,258.5],[227.0,320.0],[292.5,78.5]],"holes":[[-246.7,113.0],[-205.1,267.4],[-87.2,69.6],[-45.5,224.4],[246.8,113.0],[205.1,267.4],[87.3,69.6],[45.5,224.4]]},"APB22250":{"outline":[[0.0,0.0],[-311.5,126.0],[-218.0,358.0],[0.0,269.5],[218.0,358.0],[312.0,126.0]],"holes":[[-262.4,154.7],[-202.4,303.0],[-109.3,92.4],[-49.2,241.0],[262.7,154.7],[202.6,303.0],[109.6,92.4],[49.5,241.0]]},"APB11300":{"outline":[[293.0,57.0],[0.0,0.0],[-298.0,58.0],[-240.5,352.5],[0.0,305.5],[236.0,351.5]],"holes":[[-254.1,100.3],[-215.9,296.6],[-82.0,66.8],[-43.8,263.1],[244.4,98.4],[206.2,294.7],[82.2,66.8],[44.0,263.1]]},"APB15300":{"outline":[[314.0,83.5],[0.0,0.0],[-314.0,83.5],[-237.0,373.5],[0.0,310.5],[237.0,373.5]],"holes":[[-257.7,120.2],[-206.5,313.5],[-88.6,75.3],[-37.3,268.6],[257.6,120.2],[206.3,313.5],[88.5,75.3],[37.2,268.6]]},"APB22300":{"outline":[[-227.5,415.5],[0.0,323.5],[227.5,415.5],[340.0,137.5],[0.0,0.0],[-340.0,137.5]],"holes":[[-279.4,166.9],[-204.4,352.2],[-117.2,101.2],[-42.2,286.6],[279.4,166.9],[204.4,352.2],[117.2,101.2],[42.2,286.6]]},"APB11400":{"outline":[[-317.0,61.5],[-240.5,454.0],[0.0,407.5],[236.0,453.0],[312.0,60.5],[0.0,0.0]],"holes":[[-261.2,111.8],[-207.7,386.6],[-109.0,82.2],[-55.6,357.0],[110.4,82.2],[55.0,356.9],[263.3,112.0],[207.9,386.6]]}}};
