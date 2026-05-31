/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface NationalTeam {
  id: string; // e.g. egypt, saudi, morocco
  name: string; // e.g. مصر, السعودية, المغرب
  flag: string; // flag emoji or visual label
}

export type PlayerPosition = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface FootballPlayer {
  id: string;
  name: string;
  teamId: string; // references NationalTeam.id
  position: PlayerPosition;
  totalPoints: number;
  currentRoundPoints: number; // points for this round context
  image: string; // image URL or empty string
}

export interface User {
  username: string;
  password?: string; // stored hashed/plain for simple app config
  team: string[]; // list of 5 FootballPlayer ids
  totalPoints: number;
}

export interface DbSchema {
  users: Record<string, User>;
  teams: NationalTeam[];
  players: FootballPlayer[];
  currentRound: string; // e.g. "الجولة الأولى"
  roundHistory: string[]; // names of finished rounds
  allowUserEdits?: boolean; // toggle configuration for developer controls
}
