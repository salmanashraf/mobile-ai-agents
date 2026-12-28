'use strict';

const { cmdDoctor } = require('./doctor');
const { cmdHarness } = require('./harness');
const { cmdMcp } = require('./mcp');
const { cmdFigma } = require('./figma');
const { cmdDeviceControl } = require('./device-control');
const { cmdNetwork } = require('./network');
const { cmdBuild } = require('./build');
const { cmdMobileTest } = require('./mobile-test');
const { cmdDemo } = require('./demo');
const { cmdPrCheck } = require('./pr-check');
const { cmdReview } = require('./review');
const { cmdVerify } = require('./verify');

function createCommandRouter(legacyHandlers) {
  const routes = new Map([
    ['start', legacyHandlers.start],
    ['build', cmdBuild],
    ['install', legacyHandlers.install],
    ['setup', legacyHandlers.setup],
    ['add', legacyHandlers.add],
    ['memory', legacyHandlers.memory],
    ['list', legacyHandlers.list],
    ['doctor', cmdDoctor],
    ['harness', cmdHarness],
    ['mcp', cmdMcp],
    ['figma', cmdFigma],
    ['device-control', cmdDeviceControl],
    ['network', cmdNetwork],
    ['mobile-test', cmdMobileTest],
    ['demo', cmdDemo],
    ['pr-check', cmdPrCheck],
    ['review', cmdReview],
    ['verify', cmdVerify],
    ['mobile-mcp-qa', cmdMobileTest],
    ['help', legacyHandlers.help],
    ['--help', legacyHandlers.help],
    ['-h', legacyHandlers.help],
  ]);

  return async function routeCommand(command, args = []) {
    if (command === undefined) return legacyHandlers.help(args);
    const handler = routes.get(command);
    if (!handler) {
      const error = new Error(`Unknown command: ${command}`);
      error.code = 'UNKNOWN_COMMAND';
      throw error;
    }
    return handler(args);
  };
}

module.exports = { createCommandRouter };
