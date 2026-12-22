const ICON_PLAY =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
const ICON_PAUSE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';

export interface AudioToggleController {
  element: HTMLButtonElement;
  toggle: () => void;
  isPlaying: () => boolean;
  getCurrentTime: () => number;
  seek: (sec: number) => void;
  dispose: () => void;
}

export function createAudioToggle(src = './audio/theme.mp3'): AudioToggleController {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-mono is-hidden';
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', 'Sound Off, play background music');
  button.innerHTML = `${ICON_PLAY}<span>Sound</span>`;

  const available = typeof __HAS_THEME_AUDIO__ === 'boolean' ? __HAS_THEME_AUDIO__ : false;
  if (!available) {
    return {
      element: button,
      toggle: () => {},
      isPlaying: () => false,
      getCurrentTime: () => 0,
      seek: () => {},
      dispose: () => {},
    };
  }

  const audio = new Audio(src);
  audio.preload = 'none';
  audio.loop = true;
  audio.volume = 0.42;

  let playing = false;
  let broken = false;
  button.classList.remove('is-hidden');

  const sync = () => {
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute(
      'aria-label',
      playing ? 'Sound On, pause background music' : 'Sound Off, play background music',
    );
    button.innerHTML = `${playing ? ICON_PAUSE : ICON_PLAY}<span>${playing ? 'On' : 'Off'}</span>`;
  };

  const toggle = async () => {
    if (broken) return;
    if (playing) {
      audio.pause();
      playing = false;
      sync();
      return;
    }
    try {
      await audio.play();
      playing = true;
      sync();
    } catch {
      playing = false;
      sync();
    }
  };

  const onError = () => {
    broken = true;
    playing = false;
    button.classList.add('is-hidden');
  };

  const onVis = () => {
    if (document.hidden && playing) {
      audio.pause();
      playing = false;
      sync();
    }
  };

  audio.addEventListener('error', onError);
  button.addEventListener('click', () => void toggle());
  document.addEventListener('visibilitychange', onVis);

  return {
    element: button,
    toggle: () => void toggle(),
    isPlaying: () => playing && !audio.paused,
    getCurrentTime: () => audio.currentTime || 0,
    seek(sec: number) {
      if (broken) return;
      try {
        audio.currentTime = Math.max(0, sec);
      } catch {
        // Ignore seek before metadata loads
      }
    },
    dispose() {
      audio.pause();
      audio.removeEventListener('error', onError);
      audio.src = '';
      document.removeEventListener('visibilitychange', onVis);
    },
  };
}
