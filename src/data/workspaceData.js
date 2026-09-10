export const workspaceStatuses = {
  active: 'active',
  onboarding: 'onboarding',
  archived: 'archived',
}

export const initialWorkspace = {
  id: 'workspace-achados-1min',
  name: 'Achados em 1 Min',
  status: workspaceStatuses.active,
  createdAt: '2026-09-10T00:00:00.000Z',
}

export const workspaces = [initialWorkspace]

export function getPrimaryWorkspace() {
  return initialWorkspace
}
