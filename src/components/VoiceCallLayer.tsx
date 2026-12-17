'use client';

import { useEffect, useRef, useState } from 'react';
import { useVoiceCallStore } from '@/lib/voice-call';
import { Icon } from './Icon';

export function VoiceCallLayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const phase = useVoiceCallStore((s) => s.phase);
  const role = useVoiceCallStore((s) => s.role);
  const muted = useVoiceCallStore((s) => s.muted);
  const error = useVoiceCallStore((s) => s.error);
  const remoteStream = useVoiceCallStore((s) => s.remoteStream);
  const incoming = useVoiceCallStore((s) => s.incoming);
  const acceptIncoming = useVoiceCallStore((s) => s.acceptIncoming);
  const declineIncoming = useVoiceCallStore((s) => s.declineIncoming);
  const endCall = useVoiceCallStore((s) => s.endCall);
  const toggleMute = useVoiceCallStore((s) => s.toggleMute);
  const dismissError = useVoiceCallStore((s) => s.dismissError);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    player.srcObject = remoteStream;
    if (remoteStream) void player.play().then(() => setSoundBlocked(false)).catch(() => setSoundBlocked(true));
  }, [remoteStream]);

  useEffect(() => {
    if (phase !== 'connected' || !('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    const extended = session as unknown as { setActionHandler: (action: string, handler: (() => void) | null) => void };
    try {
      session.metadata = new MediaMetadata({ title: 'White House voice call', artist: role === 'customer' ? 'Restaurant support' : 'Customer support' });
      session.playbackState = 'playing';
    } catch { /* OS call controls vary by browser and device. */ }
    const actions: Array<[string, () => void]> = [['hangup', endCall], ['stop', endCall], ['togglemicrophone', toggleMute]];
    actions.forEach(([action, handler]) => { try { extended.setActionHandler(action, handler); } catch { /* Ignore unsupported OS call actions. */ } });
    return () => {
      try {
        session.playbackState = 'none';
        session.metadata = null;
      } catch { /* Media Session controls are optional. */ }
      actions.forEach(([action]) => { try { extended.setActionHandler(action, null); } catch { /* Ignore unsupported OS call actions. */ } });
    };
  }, [phase, role, endCall, toggleMute]);

  const callActive = phase !== 'idle' && phase !== 'error';
  const nextIncoming = incoming[0];
  if (!callActive && phase !== 'error' && (!nextIncoming || role !== null)) return null;

  return (
    <>
      <audio ref={audio} autoPlay playsInline className="sr-only" aria-label="White House voice call audio" />
      {nextIncoming && !callActive && phase !== 'error' && (
        <section aria-label="Incoming customer call" className="fixed bottom-4 right-4 z-[130] w-[min(92vw,380px)] rounded-3xl border border-accent/25 bg-surface p-5 text-ink shadow-2xl shadow-ink/20">
          <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><Icon name="phone" size={20} /></span><div className="min-w-0 flex-1"><p className="font-display text-xl">Customer calling</p><p className="mt-1 text-sm text-muted">Answer with your microphone ready. Keep this admin page open during the call.</p></div></div>
          <div className="mt-4 flex gap-2"><button type="button" onClick={() => { void acceptIncoming(nextIncoming); }} className="btn btn-primary min-h-11 flex-1">Answer</button><button type="button" onClick={() => declineIncoming(nextIncoming.callId)} className="btn btn-outline min-h-11 flex-1">Decline</button></div>
        </section>
      )}
      {callActive && (
        <section aria-live="polite" aria-label="Active voice call" className="fixed bottom-4 right-4 z-[130] w-[min(92vw,380px)] rounded-3xl border border-violet/25 bg-surface p-5 text-ink shadow-2xl shadow-ink/20">
          <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet/15 text-violet"><Icon name="phone" size={20} /></span><div className="min-w-0 flex-1"><p className="font-display text-xl">{role === 'customer' ? 'Calling White House' : 'White House call'}</p><p className="mt-1 text-sm text-muted">{phase === 'requesting' ? 'Connecting your microphone…' : phase === 'ringing' ? 'Waiting for a team member to answer…' : phase === 'connecting' ? 'Connecting the call…' : 'Call connected'}</p></div><span className={`mt-1 h-2.5 w-2.5 rounded-full ${phase === 'connected' ? 'bg-sage' : 'bg-gold animate-pulse'}`} /></div>
          {soundBlocked && <button type="button" onClick={() => { const player = audio.current; if (player) void player.play().then(() => setSoundBlocked(false)).catch(() => undefined); }} className="mt-4 text-sm font-bold text-accent underline underline-offset-4">Tap to enable call audio</button>}
          <div className="mt-4 flex gap-2"><button type="button" onClick={toggleMute} disabled={phase === 'requesting'} className="btn btn-outline min-h-11 flex-1"><Icon name={muted ? 'micOff' : 'mic'} size={17} />{muted ? 'Unmute mic' : 'Mute mic'}</button><button type="button" onClick={endCall} className="btn btn-danger min-h-11 flex-1"><Icon name="phone" size={17} />End call</button></div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">The call can stay connected while you switch apps if your browser allows background audio. Keep the page open.</p>
        </section>
      )}
      {phase === 'error' && <section role="alert" className="fixed bottom-4 right-4 z-[130] w-[min(92vw,380px)] rounded-3xl border border-danger/30 bg-surface p-5 text-ink shadow-2xl"><p className="font-bold">Call unavailable</p><p className="mt-1 text-sm text-muted">{error}</p><button type="button" onClick={dismissError} className="btn btn-outline mt-4 min-h-10 w-full">Close</button></section>}
    </>
  );
}
