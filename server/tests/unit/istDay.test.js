const { istDayRange } = require('../../src/services/orderService');

describe('istDayRange (admin stats "today" is the IST calendar day)', () => {
  it('starts the IST day at 18:30 UTC the previous evening', () => {
    // 2027-01-02 00:15 IST == 2027-01-01 18:45 UTC -> IST day is Jan 2.
    const { start, end } = istDayRange(new Date('2027-01-01T18:45:00.000Z'));
    expect(start.toISOString()).toBe('2027-01-01T18:30:00.000Z');
    expect(end.toISOString()).toBe('2027-01-02T18:30:00.000Z');
  });

  it('keeps 23:59 IST on the same IST day (previous UTC evening)', () => {
    // 2027-01-01 23:59 IST == 2027-01-01 18:29 UTC -> IST day is still Jan 1.
    const { start, end } = istDayRange(new Date('2027-01-01T18:29:59.000Z'));
    expect(start.toISOString()).toBe('2026-12-31T18:30:00.000Z');
    expect(end.toISOString()).toBe('2027-01-01T18:30:00.000Z');
  });

  it('matches the UTC date during IST daytime hours', () => {
    const { start } = istDayRange(new Date('2027-06-15T10:00:00.000Z'));
    expect(start.toISOString()).toBe('2027-06-14T18:30:00.000Z');
  });
});
