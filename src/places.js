// Where the camera stands for each section of the page, what makes the sound there, and where Thomas sits.
// shift: how far the subject moves off centre to leave room for the sheet (share of the screen, + = right)
// via: points the camera passes on its way here. close: how small the details are, for the flames
// voice: the thing that sounds. at, strength, speed of the wave (m/s), seconds between sounds, beats
const V = (at, strength, speed, every, beats = 1, width = 1) => ({ at, strength, speed, every, beats, width });

export const PLACES = [
    { id: "top", name: "The roof", eye: [5, 38, 41],           look: [0.9, 31.9, 0],        fov: 59, shift: 0.0, narrow: 1.3,
      voice: V([7.4, 33, 21], 1.15, 17, 5.2, 2), thomas: [7.7, 32.3, 20.7, 0.2, 2.3] },
    { id: "work", name: "Work", via: [[-14, 42, 26]], eye: [-38, 24, 12],         look: [-112, 14.5, -24],     fov: 64, shift: 0.14,
      voice: V([-178, 30, -37], 1.5, 46, 6.5, 1, 2.5), thomas: [-54.6, 13.9, -0.4, 1.0, 1.7] },
    { id: "paper", name: "Research", eye: [44, 35, -32],         look: [44, 34.2, -58],       fov: 54, shift: 0.17,
      voice: V([44, 34, -50], 1.0, 13, 4.6), thomas: [37, 24.9, -56.3, 0.25, 1.7] },
    { id: "niveuler", name: "niveuler", eye: [95, 12, -22],         look: [96, 15.2, -58],       fov: 62, shift: 0.15,
      voice: V([96, 17, -54], 1.1, 16, 4.8), thomas: [101, 0, -35.5, -2.75, 2.1] },
    { id: "kali", close: 7, name: "Headless Kali", via: [[126, 27, 20], [149.6, 23.4, 21]], eye: [149.35, 22.35, 6.6],  look: [149.95, 21.15, 3.9],  fov: 60, shift: 0.16,
      voice: V([150.1, 21.35, 4.75], 1.0, 2.6, 4.2, 1, 0.14), thomas: [151.1, 20, 4.6, 0.3, 0.72] },
    { id: "tisd", close: 7, name: "TISD-Edu-AI", eye: [147.6, 21.6, 6.3],    look: [147.55, 21.15, 4.1],  fov: 58, shift: -0.15,
      voice: V([147.5, 21.6, 4.2], 0.9, 2.2, 4.2, 1, 0.14), thomas: [148.65, 20, 4.95, -0.2, 0.9] },
    { id: "gemma", close: 7, name: "gemma-m4-agent", eye: [151.7, 21.75, 6.5],   look: [152.1, 21.3, 4.1],    fov: 58, shift: 0.15,
      voice: V([153, 20.9, 4.2], 0.9, 2.2, 4.2, 1, 0.14), thomas: [150.7, 20, 4.9, 0.5, 0.9] },
    { id: "mendikot", close: 3.2, name: "MendikotZero", via: [[152.5, 22.6, 17], [176, 31, 12]], eye: [205.3, 22.9, -30.6],  look: [206.3, 21.2, -35],    fov: 62, shift: -0.15,
      voice: V([206, 20.9, -34], 1.0, 4.2, 4.2, 1, 0.25), thomas: [207.5, 20.46, -35.4, -0.75, 0.95] },
    { id: "learning", close: 1.6, name: "Learning", via: [[190, 30, 30], [128, 9, 73]], eye: [99, 3.1, 60.4],       look: [102.2, 3.1, 50],      fov: 74, shift: 0.15,
      voice: V([100, 2.6, 60], 1.25, 9, 5), thomas: [100.3, 1.1, 53.6, 0.1, 1.05] },
    { id: "contact", name: "Contact", via: [[78, 16, 84]], eye: [30, 62, 78],          look: [4, 27, -20],          fov: 62, shift: 0.1,
      voice: V([7.4, 33, 21], 2.6, 34, 6.5, 1, 2), thomas: [7.4, 32.3, 20.7, 0.35, 1.75] }
];
