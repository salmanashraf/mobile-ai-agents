'use strict';

// Use structured process metadata, never tool output, to classify a timeout.
function probeTimedOut(result) {
  return result?.timedOut === true || result?.error?.code === 'ETIMEDOUT' || result?.errorCode === 'ETIMEDOUT';
}

module.exports = { probeTimedOut };
