import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { WebrtcGuestSource } from '../../src/components/webrtc-guest-source';
import { eventually, render } from './helpers';

// Real Web Audio, a faked room: a mono tone arrives as the guest's track and is measured on each channel at the end
// of the component's own graph.
const rooms = vi.hoisted(() => [] as Array<{ handlers: Record<string, (...args: unknown[]) => void>; connect: unknown }>);

vi.mock('livekit-client', () => {
  class Room {
    handlers: Record<string, (...args: unknown[]) => void> = {};
    remoteParticipants = new Map<string, unknown>();
    connect = vi.fn(() => Promise.resolve());
    disconnect = vi.fn();
    constructor() {
      rooms.push(this);
    }
    on(event: string, handler: (...args: unknown[]) => void) {
      this.handlers[event] = handler;
      return this;
    }
  }
  return {
    Room,
    ConnectionState: { Connected: 'connected', Disconnected: 'disconnected' },
    RoomEvent: {
      ConnectionStateChanged: 'connectionStateChanged',
      TrackSubscribed: 'trackSubscribed',
      TrackUnsubscribed: 'trackUnsubscribed',
      ParticipantConnected: 'participantConnected',
      ParticipantDisconnected: 'participantDisconnected',
      TrackMuted: 'trackMuted',
      TrackUnmuted: 'trackUnmuted',
    },
    Track: { Kind: { Video: 'video', Audio: 'audio' } },
  };
});

afterEach(() => {
  rooms.length = 0;
  vi.unstubAllGlobals();
});

const credentials = () => Promise.resolve({ serverUrl: 'wss://rtc.example.test', token: 'token-1' });

async function balanceAt(pan: number) {
  // A click first: a browser runs audio only for a page someone has used.
  await userEvent.click(document.body);
  const studio = new AudioContext();
  await studio.resume();
  const tone = studio.createOscillator();
  const mono = new MediaStreamAudioDestinationNode(studio, { channelCount: 1, channelCountMode: 'explicit' });
  tone.connect(mono);
  tone.start();
  const mediaStreamTrack = mono.stream.getAudioTracks()[0];

  const meters: AnalyserNode[] = [];
  const Real = window.AudioContext;
  vi.stubGlobal(
    'AudioContext',
    class extends Real {
      override createGain() {
        const gain = super.createGain();
        const split = this.createChannelSplitter(2);
        gain.connect(split);
        meters.push(this.createAnalyser(), this.createAnalyser());
        split.connect(meters[0], 0);
        split.connect(meters[1], 1);
        return gain;
      }
    },
  );

  const view = await render(<WebrtcGuestSource getCredentials={credentials} pan={pan} />);
  await eventually(() => expect(rooms.at(-1)!.connect).toHaveBeenCalled());
  const track = { kind: 'audio', mediaStreamTrack, attach: () => {}, detach: () => {} };
  const guest = { identity: 'guest-a', metadata: JSON.stringify({ slotNumber: 1 }), trackPublications: new Map() };
  await act(async () => rooms.at(-1)!.handlers.trackSubscribed(track, {}, guest));

  const rms = (meter: AnalyserNode) => {
    const samples = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
  };
  let left = 0;
  let right = 0;
  // A full sine's RMS is 0.707; the reading settles once the meters' windows are full.
  const total = () => Math.hypot(...([left, right] = [rms(meters[0]), rms(meters[1])]));
  await expect.poll(total, { timeout: 10_000, interval: 100 }).toBeGreaterThan(0.69);
  await view.unmount();
  tone.stop();
  await studio.close();
  vi.unstubAllGlobals();
  return { left, right };
}

it('is heard only on the left when panned hard left, and only on the right when hard right', async () => {
  const hardLeft = await balanceAt(-1);
  expect(hardLeft.right).toBeLessThan(0.001);
  expect(hardLeft.left).toBeGreaterThan(0.5);
  const hardRight = await balanceAt(1);
  expect(hardRight.left).toBeLessThan(0.001);
  expect(hardRight.right).toBeGreaterThan(0.5);
});

it('keeps the power constant between the two channels part of the way across', async () => {
  const { left, right } = await balanceAt(0.5);
  expect(right).toBeGreaterThan(left);
  expect(Math.hypot(left, right)).toBeCloseTo(Math.SQRT1_2, 1);
});
