// Dino Builder toy dinosaurs: the single source of truth for the nine dinos.
//
// Every dino is seven ORC `orc make` models (body, head, tail, leg_fl, leg_fr, leg_bl, leg_br) sculpted by
// game/models/dino_sculpt.blood from these numbers. tools/assets/write-models.mjs turns this file into
// game/models/dino_specs.blood + the small wrapper files, and into game/game/rig_data.blood for the game.
//
// Metres, dino space: front -z, up +y, origin on the ground between the feet.
// Colours are the Clay Dino Builder toy palette (blue body 61,123,183, cream belly 232,224,178, teal limbs
// 46,140,175, pink collars 244,109,142, lime/red accents), so the ORC-built dinos keep the same look.

export const PARTS = ['body', 'head', 'tail', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br']
export const PART_CONST = ['BODY', 'HEAD', 'TAIL', 'LEG_FL', 'LEG_FR', 'LEG_BL', 'LEG_BR']

// tool: 0 = screwdriver (cross), 1 = wrench (hex) - the same tool rules as Dino Builder always had.
export const DINOS = [
  {
    id: 'trike', title: 'Triceratops', home: 'Sunny Meadow',
    body_y: 0.58, body_r: 0.34, body_h: 0.32, body_l: 0.40, body_z: 0.06,
    neck_y: 0.56, neck_z: -0.42, tail_y: 0.55, tail_z: 0.42, tail_len: 0.66, tail_r: 0.19,
    leg_x: 0.28, leg_yf: 0.38, leg_zf: -0.24, leg_yb: 0.40, leg_zb: 0.24, leg_r: 0.125, arm_r: 0.05,
    hscale: 1.05, head: 1, tail: 0, front: 0, back: 0, plate: 0,
    head_seat: [0.0, 0.32, -0.20],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [213, 221, 123],
    },
  },
  {
    id: 'trex', title: 'T-Rex', home: 'Forest Glade',
    body_y: 0.58, body_r: 0.30, body_h: 0.30, body_l: 0.38, body_z: 0.06,
    neck_y: 0.70, neck_z: -0.34, tail_y: 0.60, tail_z: 0.30, tail_len: 0.95, tail_r: 0.20,
    leg_x: 0.27, leg_yf: 0.60, leg_zf: -0.27, leg_yb: 0.42, leg_zb: 0.12, leg_r: 0.115, arm_r: 0.05,
    hscale: 1.0, head: 0, tail: 0, front: 1, back: 0, plate: 1,
    head_seat: [0.0, 0.375, -0.30],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [234, 83, 76],
    },
  },
  {
    id: 'brachio', title: 'Brachiosaurus', home: 'West Shore',
    body_y: 0.72, body_r: 0.30, body_h: 0.32, body_l: 0.42, body_z: 0.10,
    neck_y: 0.88, neck_z: -0.36, tail_y: 0.74, tail_z: 0.50, tail_len: 1.05, tail_r: 0.17,
    leg_x: 0.27, leg_yf: 0.66, leg_zf: -0.24, leg_yb: 0.66, leg_zb: 0.34, leg_r: 0.115, arm_r: 0.05,
    hscale: 0.90, head: 2, tail: 0, front: 4, back: 4, plate: 4,
    head_seat: [0.0, 0.780, -0.33],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [234, 239, 175],
    },
  },
  {
    id: 'steg', title: 'Stegosaurus', home: 'Meadow Edge',
    body_y: 0.54, body_r: 0.30, body_h: 0.34, body_l: 0.40, body_z: 0.08,
    neck_y: 0.44, neck_z: -0.34, tail_y: 0.52, tail_z: 0.44, tail_len: 0.88, tail_r: 0.18,
    leg_x: 0.27, leg_yf: 0.34, leg_zf: -0.22, leg_yb: 0.40, leg_zb: 0.22, leg_r: 0.105, arm_r: 0.05,
    hscale: 0.80, head: 3, tail: 3, front: 0, back: 0, plate: 2,
    head_seat: [0.0, 0.140, -0.18],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [234, 83, 76],
    },
  },
  {
    id: 'ptero', title: 'Pterodactyl', home: 'Open Sky',
    body_y: 0.62, body_r: 0.20, body_h: 0.20, body_l: 0.32, body_z: 0.04,
    neck_y: 0.72, neck_z: -0.26, tail_y: 0.62, tail_z: 0.36, tail_len: 0.26, tail_r: 0.08,
    leg_x: 0.15, leg_yf: 0.66, leg_zf: -0.10, leg_yb: 0.30, leg_zb: 0.16, leg_r: 0.062, arm_r: 0.04,
    hscale: 1.0, head: 4, tail: 0, front: 2, back: 0, plate: 0,
    head_seat: [0.0, 0.195, -0.11],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [234, 83, 76],
    },
  },
  {
    id: 'sarc', title: 'Sarcosuchus', home: 'Lake Shore',
    body_y: 0.40, body_r: 0.26, body_h: 0.24, body_l: 0.44, body_z: 0.10,
    neck_y: 0.42, neck_z: -0.40, tail_y: 0.38, tail_z: 0.52, tail_len: 0.95, tail_r: 0.17,
    leg_x: 0.29, leg_yf: 0.32, leg_zf: -0.28, leg_yb: 0.32, leg_zb: 0.30, leg_r: 0.085, arm_r: 0.04,
    hscale: 1.0, head: 5, tail: 0, front: 0, back: 0, plate: 4,
    head_seat: [0.0, 0.185, -0.08],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [213, 221, 123],
    },
  },
  {
    id: 'mega', title: 'Megalodon', home: 'Deep Lake',
    body_y: 0.55, body_r: 0.28, body_h: 0.28, body_l: 0.48, body_z: 0.06,
    neck_y: 0.56, neck_z: -0.42, tail_y: 0.55, tail_z: 0.46, tail_len: 0.60, tail_r: 0.20,
    leg_x: 0.30, leg_yf: 0.52, leg_zf: -0.18, leg_yb: 0.52, leg_zb: 0.22, leg_r: 0.08, arm_r: 0.04,
    hscale: 1.0, head: 6, tail: 2, front: 3, back: 3, plate: 5,
    head_seat: [0.0, 0.170, -0.06],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [62, 183, 219],
    },
  },
  {
    id: 'anky', title: 'Ankylosaurus', home: 'Green Hills',
    body_y: 0.46, body_r: 0.34, body_h: 0.26, body_l: 0.42, body_z: 0.08,
    neck_y: 0.44, neck_z: -0.40, tail_y: 0.44, tail_z: 0.46, tail_len: 0.72, tail_r: 0.17,
    leg_x: 0.30, leg_yf: 0.30, leg_zf: -0.24, leg_yb: 0.30, leg_zb: 0.26, leg_r: 0.10, arm_r: 0.04,
    hscale: 0.95, head: 7, tail: 1, front: 0, back: 0, plate: 3,
    head_seat: [0.0, 0.185, -0.22],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [213, 221, 123],
    },
  },
  {
    id: 'para', title: 'Parasaurolophus', home: 'Tall Grass Meadow',
    body_y: 0.60, body_r: 0.26, body_h: 0.28, body_l: 0.36, body_z: 0.08,
    neck_y: 0.74, neck_z: -0.30, tail_y: 0.60, tail_z: 0.38, tail_len: 0.85, tail_r: 0.16,
    leg_x: 0.24, leg_yf: 0.40, leg_zf: -0.22, leg_yb: 0.44, leg_zb: 0.18, leg_r: 0.105, arm_r: 0.04,
    hscale: 1.0, head: 8, tail: 0, front: 0, back: 0, plate: 0,
    head_seat: [0.0, 0.235, -0.26],
    colors: {
      body: [61, 123, 183], belly: [232, 224, 178], toe: [236, 225, 144],
      limb: [46, 140, 175], accent: [244, 109, 142], plate: [234, 83, 76],
    },
  },
]

const HALF_PI = Math.PI / 2

/** Where each part sits in dino space and how its screw seat looks (local to the part). */
export function rigOf(d) {
  const at = [
    [0, d.body_y, d.body_z],
    [0, d.neck_y, d.neck_z],
    [0, d.tail_y, d.tail_z],
    [d.leg_x, d.leg_yf, d.leg_zf],
    [-d.leg_x, d.leg_yf, d.leg_zf],
    [d.leg_x, d.leg_yb, d.leg_zb],
    [-d.leg_x, d.leg_yb, d.leg_zb],
  ]
  const top = { axis: [0, 1, 0], tilt: [1, 0, 0], quat: [0, 0, 0, 1] }
  const side = (left) => ({
    axis: [left ? 1 : -1, 0, 0], tilt: [0, 0, 1],
    quat: [0, 0, left ? -Math.sin(HALF_PI / 2) : Math.sin(HALF_PI / 2), Math.cos(HALF_PI / 2)],
  })
  const r = d.leg_r
  const frontSeat = (left) => {
    if (d.front === 1) return { seat: [d.arm_r * 0.9, 0, 0], ...side(left) }
    if (d.front === 2) return { seat: [0.22, 0.045, 0.06], ...top }
    if (d.front === 3) return { seat: [0.28, 0.025, 0.06], ...top }
    return { seat: [r * 0.98, 0, 0], ...side(left) }
  }
  const backSeat = (left) => {
    if (d.back === 3) return { seat: [0.28, 0.025, 0.06], ...top }
    return { seat: [r * 0.98, 0, 0], ...side(left) }
  }
  return [
    { tool: 1, seat: [d.body_r * 0.93, 0, 0], ...side(true) },
    { tool: 0, seat: d.head_seat, ...top },
    { tool: 0, seat: [0, d.tail_r * 0.95, 0.10], ...top },
    { tool: 0, ...frontSeat(true) },
    { tool: 0, ...frontSeat(false) },
    { tool: 1, ...backSeat(true) },
    { tool: 1, ...backSeat(false) },
  ]
}
