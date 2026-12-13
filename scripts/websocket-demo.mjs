import { io } from 'socket.io-client';

const baseUrl = new URL(process.env.WS_BASE_URL ?? 'http://127.0.0.1:3001');

if (
  !['localhost', '127.0.0.1', '[::1]'].includes(baseUrl.hostname) ||
  baseUrl.username ||
  baseUrl.password
) {
  throw new Error('The WebSocket demo is restricted to localhost.');
}

const socket = io(`${baseUrl.origin}/courses`, {
  timeout: 5000,
  transports: ['websocket'],
});
let finished = false;

function finish(exitCode, message) {
  if (finished) return;
  finished = true;
  clearTimeout(timer);
  if (exitCode === 0) {
    console.log(message);
  } else {
    console.error(message);
  }
  socket.disconnect();
  process.exitCode = exitCode;
}

const timer = setTimeout(() => {
  finish(1, 'Timed out waiting for the CourseHub WebSocket event.');
}, 6000);

socket.once('courses:connected', (payload) => {
  finish(0, `Received courses:connected: ${JSON.stringify(payload)}`);
});

socket.once('connect_error', (error) => {
  finish(1, `Could not connect to the local WebSocket: ${error.message}`);
});
