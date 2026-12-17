// The campaign: Bellwether Hall, floor by floor, 32 heists. Each recipe names the heist and its
// treasure, the size of the puzzle, who is on duty (F footman, P porter, H hound, W bell-warden) and
// the seed that builds its house (levels/heistGenerator.js). Seeds were picked by tools/find-seeds.mjs
// so that every heist needs the bell (the treasure or the exit only opens as the rooms slide) and
// the patient autopilot can finish it.

import { buildHeistFromRecipe } from './heistGenerator.js';

export const WINGS = [
  { name: 'The Parlour Floor', blurb: 'Footmen walk lantern rounds; porters watch the doors.' },
  { name: 'The Library Stair', blurb: 'Aisles of tall shelves, long sightlines, cupboards to hide in.' },
  { name: 'The Glass Gardens', blurb: 'Hounds hear every step; bell-ropes make the house move for you.' },
  { name: 'The Clockwork Undercroft', blurb: 'Bell-wardens ring the house bell: raise the alarm and the rooms shuffle.' },
];

export const RECIPES = [
  // I · The Parlour Floor
  { id: 'I-1', wing: 0, num: 1, name: 'The First Bell', treasure: 'the Silver Thimble', size: [2, 2], guards: 'F', period: 10, marbles: 2, seed: 1 },
  { id: 'I-2', wing: 0, num: 2, name: 'Ride the Parlour', treasure: 'the Music Box', size: [2, 2], guards: 'FP', period: 10, marbles: 2, seed: 12 },
  { id: 'I-3', wing: 0, num: 3, name: 'Tea for Two Footmen', treasure: 'the Sugar Tongs', size: [3, 2], guards: 'FF', period: 10, marbles: 3, seed: 4 },
  { id: 'I-4', wing: 0, num: 4, name: 'The Shuffling Banquet', treasure: 'the Gilt Gravy Boat', size: [3, 2], guards: 'FFP', period: 10, marbles: 3, seed: 16 },
  { id: 'I-5', wing: 0, num: 5, name: 'Nine Rooms', treasure: 'the Ormolu Clock Key', size: [3, 3], guards: 'FFP', period: 10, marbles: 3, seed: 3 },
  { id: 'I-6', wing: 0, num: 6, name: 'Billiards at Midnight', treasure: 'the Ivory Cue Ball', size: [3, 3], guards: 'FFPF', period: 10, marbles: 3, seed: 22 },
  { id: 'I-7', wing: 0, num: 7, name: 'The Long Gallery', treasure: 'the Miniature of Augusta', size: [3, 3], guards: 'FFPP', period: 10, marbles: 3, treasureRoom: 'gallery', seed: 3 },
  { id: 'I-8', wing: 0, num: 8, name: 'The Scullery Bell', treasure: 'the Brass Pastry Seal', size: [3, 3], guards: 'FFFP', period: 9, marbles: 3, treasureRoom: 'kitchen', seed: 8 },
  // II · The Library Stair
  { id: 'II-1', wing: 1, num: 1, name: 'Between the Stacks', treasure: 'the Folio of Riddles', size: [3, 2], guards: 'FP', period: 9, marbles: 3, treasureRoom: 'library', seed: 8 },
  { id: 'II-2', wing: 1, num: 2, name: 'The Reading Room Waltz', treasure: 'the Quillon Cipher', size: [3, 3], guards: 'FFP', period: 9, marbles: 3, treasureRoom: 'reading', seed: 6 },
  { id: 'II-3', wing: 1, num: 3, name: "Mapmaker's Turn", treasure: 'the Silver Sextant', size: [3, 3], guards: 'FPP', period: 9, marbles: 3, treasureRoom: 'maproom', seed: 3 },
  { id: 'II-4', wing: 1, num: 4, name: 'Candles in the Scriptorium', treasure: 'the Illuminated Psalter', size: [3, 3], guards: 'FFPP', period: 9, marbles: 3, treasureRoom: 'scriptorium', seed: 25 },
  { id: 'II-5', wing: 1, num: 5, name: "Stargazer's Shaft", treasure: 'the Gilt Astrolabe', size: [3, 3], guards: 'FFPF', period: 9, marbles: 3, treasureRoom: 'observatory', seed: 24 },
  { id: 'II-6', wing: 1, num: 6, name: 'Chapel of Hours', treasure: 'the Reliquary Key', size: [3, 3], guards: 'FFPPF', period: 9, marbles: 4, treasureRoom: 'chapel', seed: 69 },
  { id: 'II-7', wing: 1, num: 7, name: "The Master's Bedchamber", treasure: 'the Pearl Snuffbox', size: [4, 3], guards: 'FFPP', period: 9, marbles: 4, treasureRoom: 'bedroom', seed: 10 },
  { id: 'II-8', wing: 1, num: 8, name: 'The Archive Ring', treasure: 'the Deed to Bellwether Hall', size: [4, 3], guards: 'FFFPP', period: 9, marbles: 4, treasureRoom: 'archive', seed: 7 },
  // III · The Glass Gardens
  { id: 'III-1', wing: 2, num: 1, name: 'Ears in the Orangery', treasure: 'the Golden Orange', size: [3, 2], guards: 'HF', period: 9, marbles: 3, treasureRoom: 'orangery', seed: 30 },
  { id: 'III-2', wing: 2, num: 2, name: 'Fernery Hush', treasure: 'the Glass Hummingbird', size: [3, 3], guards: 'HFP', period: 9, marbles: 3, treasureRoom: 'fernery', seed: 57 },
  { id: 'III-3', wing: 2, num: 3, name: 'The Aviary Shuffle', treasure: 'the Songbird Automaton', size: [3, 3], guards: 'FHP', period: 9, marbles: 3, treasureRoom: 'aviary', seed: 14 },
  { id: 'III-4', wing: 2, num: 4, name: 'Kennel Row', treasure: "the Hound-Master's Whistle", size: [3, 3], guards: 'HHF', period: 9, marbles: 4, treasureRoom: 'kennels', seed: 147 },
  { id: 'III-5', wing: 2, num: 5, name: 'Potting Shed Bells', treasure: 'the Black Tulip Bulb', size: [3, 3], guards: 'FHPF', period: 9, marbles: 4, treasureRoom: 'potting', seed: 16 },
  { id: 'III-6', wing: 2, num: 6, name: 'Fountain Court', treasure: 'the Sapphire Koi', size: [4, 3], guards: 'HFPF', period: 9, marbles: 4, treasureRoom: 'fountain', seed: 300 },
  { id: 'III-7', wing: 2, num: 7, name: 'Glasshouse at Dawn', treasure: 'the Midnight Orchid', size: [4, 3], guards: 'HHFP', period: 9, marbles: 4, treasureRoom: 'glasshouse', seed: 2 },
  { id: 'III-8', wing: 2, num: 8, name: 'The Garden Labyrinth', treasure: "the Gardener's Master Key", size: [4, 3], guards: 'HFFPH', period: 9, marbles: 4, seed: 37 },
  // IV · The Clockwork Undercroft
  { id: 'IV-1', wing: 3, num: 1, name: 'Below Stairs', treasure: "the Butler's Ledger", size: [3, 2], guards: 'WF', period: 8, marbles: 3, treasureRoom: 'servants', seed: 51 },
  { id: 'IV-2', wing: 3, num: 2, name: 'The Wine Cellar Turn', treasure: 'the 1789 Claret', size: [3, 3], guards: 'WFP', period: 8, marbles: 3, treasureRoom: 'cellar', seed: 31 },
  { id: 'IV-3', wing: 3, num: 3, name: 'Steam and Shutters', treasure: 'the Boiler Key', size: [3, 3], guards: 'WFH', period: 8, marbles: 4, treasureRoom: 'boiler', seed: 30 },
  { id: 'IV-4', wing: 3, num: 4, name: 'Laundry Day', treasure: "the Duchess's Silk Glove", size: [3, 3], guards: 'WFFP', period: 8, marbles: 4, treasureRoom: 'laundry', seed: 556 },
  { id: 'IV-5', wing: 3, num: 5, name: 'Gears Within Gears', treasure: 'the Mainspring', size: [4, 3], guards: 'WFPH', period: 8, marbles: 4, treasureRoom: 'gearwell', seed: 50 },
  { id: 'IV-6', wing: 3, num: 6, name: 'The Strongroom', treasure: 'the Bellwether Diamond', size: [4, 3], guards: 'WWFP', period: 8, marbles: 4, treasureRoom: 'strongroom', seed: 5 },
  { id: 'IV-7', wing: 3, num: 7, name: "Servants' Bell", treasure: "the Housekeeper's Keyring", size: [4, 3], guards: 'WFFPH', period: 8, marbles: 4, treasureRoom: 'servants', seed: 39 },
  { id: 'IV-8', wing: 3, num: 8, name: 'The Grand Clockwork', treasure: "Augusta's Last Puzzle", size: [4, 3], guards: 'WWFFPH', period: 8, marbles: 5, treasureRoom: 'clockroom', seed: 18 },
];

export const LEVELS = RECIPES.map((recipe) => buildHeistFromRecipe(recipe));
export const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
