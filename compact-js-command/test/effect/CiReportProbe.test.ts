// Temporary: fails on purpose to show CI publishes the test summary and annotation. Reverted before review.
it('fails on purpose so CI publishes a failing report', () => {
  expect(1).toBe(2);
});
