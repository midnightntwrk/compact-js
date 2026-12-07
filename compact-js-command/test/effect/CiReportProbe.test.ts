// Temporary: fails on purpose to show CI uploads the test reports of a failing run. Reverted before review.
it('fails on purpose so CI uploads a failing report', () => {
  expect(1).toBe(2);
});
