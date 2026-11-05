import { sBoot, sPlanet, sShip, sSignal } from './shots/intro.js';
import { sChamber, sHead, sDetail, sStrobe } from './shots/print.js';
import { sTitle, sEchoes, sStrips, sTunnel, sGrid, sPoster, sOrbit, sDenied } from './shots/drop1.js';
import { sFall, sDissolve, sAscent, sStream } from './shots/break.js';
import { sReassemble, sHelmet } from './shots/reprint.js';
import { sDrop, sEntry, sLanding, sKaleido, sStorm, sHero, sMontage, sClimax } from './shots/drop2.js';
import { sLogo } from './shots/outro.js';

const planet = sPlanet(), chamber = sChamber(), head = sHead(), title = sTitle(), echoes = sEchoes(), strips = sStrips(), tunnel = sTunnel(), grid = sGrid(), poster = sPoster(), orbit = sOrbit(), denied = sDenied(), strobe = sStrobe(), hero = sHero(), storm = sStorm(), kaleido = sKaleido(), landing = sLanding();

export const TIMELINE = [
  // INTRO
  { from: 0, to: 4, shot: sBoot() },
  { from: 4, to: 16, shot: planet },
  { from: 16, to: 24, shot: sShip(), trans: { kind: 'pixel', beats: 0.5 } },
  { from: 24, to: 32, shot: sSignal() },
  // PRINT
  { from: 32, to: 40, shot: chamber },
  { from: 40, to: 48, shot: head, trans: { kind: 'slice', beats: 0.5 } },
  { from: 48, to: 56, shot: sDetail() },
  { from: 56, to: 64, shot: strobe },
  // DROP 1
  { from: 64, to: 72, shot: title },
  { from: 72, to: 80, shot: echoes },
  { from: 80, to: 88, shot: strips, trans: { kind: 'bars', beats: 0.5 } },
  { from: 88, to: 96, shot: tunnel },
  { from: 96, to: 104, shot: grid },
  { from: 104, to: 112, shot: poster, trans: { kind: 'diag', beats: 0.5, color: '#FF2B14' } },
  { from: 112, to: 120, shot: orbit },
  { from: 120, to: 128, shot: denied, trans: { kind: 'pixel', beats: 0.5 } },
  // BREAK
  { from: 128, to: 136, shot: sFall() },
  { from: 136, to: 144, shot: sDissolve() },
  { from: 144, to: 152, shot: sAscent(), trans: { kind: 'flash', beats: 1, color: '#ffffff' } },
  { from: 152, to: 160, shot: sStream(), trans: { kind: 'slice', beats: 0.75 } },
  // REPRINT
  { from: 160, to: 168, shot: sReassemble() },
  { from: 168, to: 176, shot: sHelmet() },
  // DROP 2
  { from: 176, to: 184, shot: sDrop() },
  { from: 184, to: 192, shot: sEntry(), trans: { kind: 'flash', beats: 0.5, color: '#ffffff' } },
  { from: 192, to: 200, shot: landing, trans: { kind: 'flash', beats: 0.5, color: '#ffffff' } },
  { from: 200, to: 208, shot: kaleido },
  { from: 208, to: 216, shot: storm },
  { from: 216, to: 224, shot: hero, trans: { kind: 'pixel', beats: 0.5 } },
  { from: 224, to: 232, shot: sMontage([[title, 1.2], [strips, 3, 1], [tunnel, 4.5], [grid, 2.2, 1], [poster, 3], [orbit, 1.2, 1], [head, 5.5], [chamber, 6.5, 1], [planet, 9], [echoes, 5, 1], [denied, 2.5], [strobe, 0.2, 1], [hero, 3], [storm, 1.5, 1], [kaleido, 2.5], [landing, 5, 1]]) },
  { from: 232, to: 240, shot: sClimax() },
  // OUTRO
  { from: 240, to: 266, shot: sLogo() },
];
