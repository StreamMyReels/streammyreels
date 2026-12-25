// Develops the app on a phone, a simulator or an emulator. Run by
// "make dev-android" and "make dev-ios".
import { spawnSync } from 'node:child_process';
import { createSocket } from 'node:dgram';
import { once } from 'node:events';

const { DEV_API_PORT, DEV_PHONE_PORT, PHONE_HOST } = process.env;
const platform = process.argv[2];

/** The address that other devices in the network reach this machine at. */
async function networkAddress() {
  const socket = createSocket('udp4');
  // Only picks a network card. Nothing is sent.
  socket.connect(53, '192.0.2.1');
  await Promise.race([once(socket, 'connect'), once(socket, 'error')]);
  const { address } = socket.address();
  socket.close();
  return address;
}

const works = (command, ...args) =>
  spawnSync(command, args, { stdio: 'ignore' }).status === 0;
const hasDevice =
  platform === 'ios'
    ? works('xcrun', 'simctl', 'help')
    : works('adb', 'get-state');

const host = PHONE_HOST || (await networkAddress());
const api = `http://${host}:${DEV_API_PORT}`;
console.log(`The app uses the server at ${api}.`);
console.log(
  hasDevice
    ? 'It opens on your device or simulator.'
    : 'Install "Expo Go" on a phone in the same network, and scan the code with it.',
);
const { status } = spawnSync(
  'npx',
  [
    'expo',
    'start',
    '--go',
    '--port',
    DEV_PHONE_PORT,
    ...(hasDevice ? [`--${platform}`] : []),
  ],
  {
    cwd: 'apps/client',
    stdio: 'inherit',
    env: {
      ...process.env,
      EXPO_NO_TELEMETRY: '1',
      EXPO_PUBLIC_API_URL: api,
      REACT_NATIVE_PACKAGER_HOSTNAME: host,
    },
  },
);
process.exit(status ?? 1);
