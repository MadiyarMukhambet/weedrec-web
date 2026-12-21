import { groupByField, infestationLevel, latestDetection, totalDensity } from './infestation';

describe('infestation helpers', () => {
  it('sums the density of all species', () => {
    expect(
      totalDensity({
        weeds: [
          { weedId: 'a', confidence: 0.9, density: 12.5 },
          { weedId: 'b', confidence: 0.8, density: 4 },
        ],
      }),
    ).toBe(16.5);
  });

  it('maps density to a level using the thresholds', () => {
    expect(infestationLevel(null)).toBe('none');
    expect(infestationLevel(3)).toBe('low');
    expect(infestationLevel(10)).toBe('medium');
    expect(infestationLevel(30)).toBe('high');
  });

  it('finds the latest detection', () => {
    const list = [
      { detectedAt: '2026-11-01T10:00:00Z' },
      { detectedAt: '2026-12-05T08:00:00Z' },
      { detectedAt: '2026-11-20T10:00:00Z' },
    ];
    expect(latestDetection(list)?.detectedAt).toBe('2026-12-05T08:00:00Z');
    expect(latestDetection([])).toBeNull();
  });

  it('groups items by field', () => {
    const groups = groupByField([
      { id: 'a', fieldId: 'f1' },
      { id: 'b', fieldId: 'f2' },
      { id: 'c', fieldId: 'f1' },
    ]);
    expect(groups.get('f1')!.map((x) => x.id)).toEqual(['a', 'c']);
    expect(groups.get('f2')!.map((x) => x.id)).toEqual(['b']);
  });

  it('returns an empty map for no items', () => {
    expect(groupByField([]).size).toBe(0);
  });
});
