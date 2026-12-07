'use strict';
const { checkBuildReadiness } = require('../commands/build-readiness');

function detectBuildClients(dependencies = {}) {
  const clients = ['claude', 'codex'].map(client => checkBuildReadiness(client, dependencies));
  const available = clients.filter(item => item.cli.status === 'available');
  return {
    clients,
    selectedClient: available.length === 1 ? available[0].client : null,
    status: available.length === 1 ? 'selected' : available.length ? 'selection-required' : 'unavailable',
    action: available.length === 1 ? `Use ${available[0].client}; authentication remains unverified.` : available.length
      ? 'Both clients are installed. Choose --client claude or --client codex.'
      : 'Install and sign in to Claude Code or Codex, then retry.',
  };
}
module.exports = { detectBuildClients };
