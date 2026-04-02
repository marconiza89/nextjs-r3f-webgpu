// Store mutabile condiviso — aggiornato ogni frame da Balls/Player, letto da Grass
// Nessun React state → zero re-render

export interface Influencer {
  x: number;
  z: number;
  radius: number; // raggio di influenza (palla=1.0, player=0.5)
}

// Array mutabile, sovrascritto ogni frame
export const influencers: Influencer[] = [];
