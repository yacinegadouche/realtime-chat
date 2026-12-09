import { fitWithin } from './image-processor';

describe('fitWithin', () => {
  it.each([
    [4032, 3024, { width: 1600, height: 1200 }],
    [3024, 4032, { width: 1200, height: 1600 }],
    [800, 600, { width: 800, height: 600 }],
  ])('fits %ix%i within 1600 px', (width, height, expected) => {
    expect(fitWithin(width, height, 1600)).toEqual(expected);
  });
});
