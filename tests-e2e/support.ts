import { expect, type Screen } from 'e2e';

export const title = 'Purchase request';

// Deterministic setup shared by the locator and hybrid suites.
export async function createRequest(screen: Screen, fixture: 'standard' | 'leading-zero' = 'standard') {
  await screen.getByLabel('Document title').fill(title);
  await screen.getByLabel('Test fixture').selectOption({ value: fixture });
  await screen.getByRole('button', 'Create request').tap();
  await expect(screen.getByRole('status')).toHaveText('Status: Pending');
}
