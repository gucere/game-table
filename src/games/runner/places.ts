/**
 * The names of City Run's places and runners, without their drawings, so the game list and the
 * jigsaw can use them without loading all of the street art. A test checks this matches
 * themes.ts and characters.ts.
 */

export interface Place {
  id: string;
  name: string;
  icon: string;
  space?: boolean;
}

export const PLACES: Place[] = [
  { id: 'istanbul', name: 'Istanbul', icon: '🕌' },
  { id: 'boston', name: 'Boston', icon: '🦞' },
  { id: 'munich', name: 'Munich', icon: '🥨' },
  { id: 'tubingen', name: 'Tübingen', icon: '🏰' },
  { id: 'italy', name: 'Italy', icon: '🍕' },
  { id: 'spain', name: 'Spain', icon: '🍊' },
  { id: 'barcelona', name: 'Barcelona', icon: '🌊' },
  { id: 'paris', name: 'Paris', icon: '🥐' },
  { id: 'london', name: 'London', icon: '☂️' },
  { id: 'amsterdam', name: 'Amsterdam', icon: '🌷' },
  { id: 'tokyo', name: 'Tokyo', icon: '🗻' },
  { id: 'newyork', name: 'New York', icon: '🗽' },
  { id: 'cappadocia', name: 'Cappadocia', icon: '🎈' },
  { id: 'brazil', name: 'Brazil', icon: '🦜' },
  { id: 'england', name: 'England', icon: '🐑' },
  { id: 'japan', name: 'Japan', icon: '⛩️' },
  { id: 'china', name: 'China', icon: '🐼' },
  { id: 'newyear', name: 'Chinese New Year', icon: '🧧' },
  { id: 'castle', name: 'Castle Town', icon: '🏰' },
  { id: 'moonbase', name: 'Moon Base', icon: '🚀', space: true },
  { id: 'mars', name: 'Mars', icon: '🔴', space: true },
  { id: 'icemoon', name: 'Ice Moon', icon: '❄️', space: true },
  { id: 'station', name: 'Space Station', icon: '🛰️', space: true },
];

export const placeById = (id: string | undefined) => PLACES.find((p) => p.id === id) ?? PLACES[0];

export const RUNNER_IDS = ['courier', 'skater', 'student', 'alien', 'penguin', 'chef', 'firefighter', 'pirate', 'auntie', 'fox', 'blob', 'bee', 'cat', 'rocker', 'ninja', 'viking', 'cowboy', 'gull', 'panda', 'samurai', 'dino', 'robot', 'hero', 'knight', 'ghost', 'astronaut', 'queen', 'wizard'];

export interface RunState {
  score: number | null;
  tools: boolean;
  coins: number;
  city: string;
  distance?: number;
}
export type RunMove = { type: 'score'; n: number; coins: number; city: string; distance?: number };
