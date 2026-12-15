import { Weed } from '../models/weed';
import { pickMethod, suggestTreatments } from './recommendation';

describe('treatment recommendation', () => {
  const wildOat: Weed = {
    id: 'oat',
    name: 'Wild oat',
    latinName: 'Avena fatua',
    type: 'monocot',
    lifecycle: 'annual',
    harmfulness: 'high',
    threshold: 5,
    identification: [],
    control: [
      {
        kind: 'chemical',
        action: 'Cereal graminicide',
        details: '',
        timing: '',
        cropGroup: 'grain',
      },
      { kind: 'chemical', action: 'Graminicide', details: '', timing: '', cropGroup: 'broadleaf' },
      { kind: 'agronomic', action: 'Rotation', details: '', timing: '' },
    ],
  };
  const mustard: Weed = {
    ...wildOat,
    id: 'mustard',
    name: 'Wild mustard',
    threshold: 10,
    control: [
      { kind: 'chemical', action: 'MCPA', details: '', timing: '', cropGroup: 'grain' },
      { kind: 'agronomic', action: 'Rotation', details: '', timing: '' },
    ],
  };
  const weeds = new Map([
    ['oat', wildOat],
    ['mustard', mustard],
  ]);

  it('chooses a method that is safe for the crop group', () => {
    expect(pickMethod(wildOat, 'wheat')?.action).toBe('Cereal graminicide');
    expect(pickMethod(wildOat, 'sunflower')?.action).toBe('Graminicide');
    // no chemical option for rapeseed — falls back to a non-chemical method
    expect(pickMethod(mustard, 'rapeseed')?.action).toBe('Rotation');
  });

  it('suggests treatments only above the threshold, most urgent first', () => {
    const result = suggestTreatments(
      {
        weeds: [
          { weedId: 'mustard', confidence: 0.9, density: 12 }, // 1.2× threshold
          { weedId: 'oat', confidence: 0.9, density: 20 }, // 4× threshold
          { weedId: 'unknown', confidence: 0.9, density: 50 },
        ],
      },
      weeds,
      'wheat',
    );
    expect(result.map((s) => [s.weed.name, s.ratio, s.priority])).toEqual([
      ['Wild oat', 4, 'high'],
      ['Wild mustard', 1.2, 'medium'],
    ]);
  });

  it('suggests nothing when every species is below its threshold', () => {
    const result = suggestTreatments(
      { weeds: [{ weedId: 'oat', confidence: 0.9, density: 4.9 }] },
      weeds,
      'wheat',
    );
    expect(result).toEqual([]);
  });
});
