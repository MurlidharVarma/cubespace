import { NotationEntry } from '../schema';

export const NOTATION_ENTRIES: NotationEntry[] = [
  { symbol: 'U', name: 'Up', description: 'Turn the top face clockwise (seen from above).', category: 'face' },
  { symbol: 'D', name: 'Down', description: 'Turn the bottom face clockwise (seen from below).', category: 'face' },
  { symbol: 'R', name: 'Right', description: 'Turn the right face clockwise (seen from the right).', category: 'face' },
  { symbol: 'L', name: 'Left', description: 'Turn the left face clockwise (seen from the left).', category: 'face' },
  { symbol: 'F', name: 'Front', description: 'Turn the face looking at you clockwise.', category: 'face' },
  { symbol: 'B', name: 'Back', description: 'Turn the far face clockwise (seen from behind).', category: 'face' },
  { symbol: 'M', name: 'Middle slice', description: 'Turn the layer between L and R, following the L direction.', category: 'slice' },
  { symbol: 'E', name: 'Equator slice', description: 'Turn the layer between U and D, following the D direction.', category: 'slice' },
  { symbol: 'S', name: 'Standing slice', description: 'Turn the layer between F and B, following the F direction.', category: 'slice' },
  { symbol: 'x', name: 'x rotation', description: 'Rotate the whole cube like an R turn — nothing is twisted.', category: 'rotation' },
  { symbol: 'y', name: 'y rotation', description: 'Rotate the whole cube like a U turn.', category: 'rotation' },
  { symbol: 'z', name: 'z rotation', description: 'Rotate the whole cube like an F turn.', category: 'rotation' },
  { symbol: 'Rw', name: 'Wide right', description: 'Turn the right two layers together (also written r).', category: 'wide' },
  { symbol: 'Uw', name: 'Wide up', description: 'Turn the top two layers together (also written u).', category: 'wide' },
];

export const NOTATION_MODIFIERS = [
  { suffix: "'", name: 'Prime', description: 'An apostrophe means turn counter-clockwise instead.' },
  { suffix: '2', name: 'Double', description: 'A 2 means turn twice — a half turn.' },
];
