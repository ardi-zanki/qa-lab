// Shapes of the API described in docs/API.md, shared by the API and browser specs.
export type Fixture = 'standard' | 'leading-zero';

export interface ApprovalRequest {
  id: number;
  title: string;
  fixture: Fixture;
  status: 'pending' | 'approved';
  approvedAt: string | null;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}
