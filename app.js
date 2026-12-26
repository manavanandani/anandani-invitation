/* =========================================================
   ANANDANI FAMILY | GRIHA PRAVESH & HOUSEWARMING
   Envelope Seal, Official YouTube Aaj Sajeya Player & Timer
   ========================================================= */

const INVITE_CONFIG = {
  eventDateISO: '2027-01-03T13:00:00+05:30',
  calendarStartUTC: '20270103T073000Z', // 1:00 PM IST
  calendarEndUTC: '20270103T103000Z',   // 4:00 PM IST
  fullAddress: 'Pride Enclave, Floor 1, Near Jhulelal Park, Jaripatka, Nagpur, 440014',
  // Exact verified Google Maps Place listing (Pride Enclave, 53RM+HHM, ludocid=13315894660074726466)
  mapsUrl: 'https://www.google.com/maps?cid=13315894660074726466',
  // Official Saregama Music YouTube release of Aaj Sajeya (Goldie Sohel)
  youtubeVideoId: '8mYeTuzBQr4',
  youtubeStartSeconds: 18,
  shareMessage: [
    'Namaste 🙏',
    '',
    'The Anandani Family warmly invites you to our Griha Pravesh & Housewarming!',
    '',
    '📅 3rd Jan, Sunday · 1:00 PM',
    '🍽️ Ceremony followed by lunch at 1:00 PM onwards',
    '📍 Pride Enclave, Floor 1, Near Jhulelal Park, Jaripatka, Nagpur, 440014',
    '',
    'View invitation:'
  ].join('\n')
};

let toastTimer = null;
let audioCtx = null;
let fallbackInterval = null;
let isMusicPlaying = false;
let ytPlayer = null;
let ytReady = false;
let ytError = false;
let pendingPlay = false;

const musicFab = document.getElementById('musicFab');

function showToast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2500);
}

async function copyText(text, msg) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(msg);
  } catch (_) {
    showToast('Copy unavailable');
  }
}

/* Official YouTube IFrame Player API callback (global) */
window.onYouTubeIframeAPIReady = function onYouTubeIframeAPIReady() {
  if (!document.getElementById('ytPlayer') || typeof YT === 'undefined' || !YT.Player) return;
  ytPlayer = new YT.Player('ytPlayer', {
    videoId: INVITE_CONFIG.youtubeVideoId,
    playerVars: {
      autoplay: 0,
      controls: 1,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
      loop: 1,
      playlist: INVITE_CONFIG.youtubeVideoId,
      start: INVITE_CONFIG.youtubeStartSeconds
    },
    events: {
      onReady: () => {
        ytReady = true;
        if (pendingPlay) {
          pendingPlay = false;
          try {
            ytPlayer.unMute();
            ytPlayer.setVolume(80);
            ytPlayer.seekTo(INVITE_CONFIG.youtubeStartSeconds, true);
            ytPlayer.playVideo();
          } catch (_) {}
        }
      },
      onStateChange: (e) => {
        if (e.data === YT.PlayerState.PLAYING) {
          clearInterval(fallbackInterval);
          updateMusicUI(true);
        } else if (e.data === YT.PlayerState.ENDED) {
          // Loop cleanly right back to 0:18!
          try {
            ytPlayer.seekTo(INVITE_CONFIG.youtubeStartSeconds, true);
            ytPlayer.playVideo();
          } catch (_) {}
        } else if (e.data === YT.PlayerState.PAUSED) {
          updateMusicUI(false);
        }
      },
      onError: () => {
        ytError = true;
        if (pendingPlay || isMusicPlaying) {
          pendingPlay = false;
          startFallbackChime();
          showToast('Playing chime fallback');
        }
      }
    }
  });
};

/* Gentle Web Audio fallback only if YouTube is blocked/offline */
function playFallbackPhrase() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const notes = [293.66, 369.99, 440.00, 587.33];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.24);
      gain.gain.setValueAtTime(0.0001, now + i * 0.24);
      gain.gain.exponentialRampToValueAtTime(0.036 / (i * 0.25 + 1), now + i * 0.24 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.24 + 2.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.24);
      osc.stop(now + i * 0.24 + 2.5);
    });
  } catch (_) {}
}

function startFallbackChime() {
  clearInterval(fallbackInterval);
  playFallbackPhrase();
  updateMusicUI(true);
  fallbackInterval = setInterval(() => {
    if (isMusicPlaying && ytError && !document.hidden) playFallbackPhrase();
  }, 5200);
}

function updateMusicUI(playing) {
  isMusicPlaying = playing;
  if (musicFab) {
    musicFab.classList.toggle('is-playing', playing);
    musicFab.setAttribute('aria-pressed', String(playing));
    musicFab.setAttribute('aria-label', playing ? 'Pause Aaj Sajeya' : 'Play Aaj Sajeya');
  }
}

function startMusic() {
  clearInterval(fallbackInterval);
  if (ytError) {
    startFallbackChime();
    return;
  }
  if (ytReady && ytPlayer && typeof ytPlayer.playVideo === 'function') {
    try {
      ytPlayer.unMute();
      ytPlayer.setVolume(80);
      if (ytPlayer.getCurrentTime && ytPlayer.getCurrentTime() < INVITE_CONFIG.youtubeStartSeconds) {
        ytPlayer.seekTo(INVITE_CONFIG.youtubeStartSeconds, true);
      }
      ytPlayer.playVideo();
      updateMusicUI(true);
      return;
    } catch (_) {}
  }
  // If YouTube API is still loading on first tap, queue autoplay cleanly
  pendingPlay = true;
  updateMusicUI(true);
}

function pauseMusic() {
  pendingPlay = false;
  clearInterval(fallbackInterval);
  if (ytReady && ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
    try { ytPlayer.pauseVideo(); } catch (_) {}
  }
  updateMusicUI(false);
}

/* Opening Wax Seal Envelope Animation (always shows on load!) */
function initEnvelopeGate() {
  const gate = document.getElementById('envelopeGate');
  const btn = document.getElementById('openSealBtn');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let opened = false;
  function openGate(withMusic = true) {
    if (opened) return;
    opened = true;
    if (withMusic) startMusic();

    if (!gate) {
      document.body.classList.remove('is-sealed');
      document.body.classList.add('is-revealed');
      return;
    }

    if (reduced) {
      gate.classList.add('is-opened');
      document.body.classList.remove('is-sealed');
      document.body.classList.add('is-revealed');
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      window.scrollTo(0, 0);
      return;
    }

    gate.classList.add('is-opening');
    setTimeout(() => {
      gate.classList.add('is-opened');
      document.body.classList.remove('is-sealed');
      document.body.classList.add('is-revealed');
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      window.scrollTo(0, 0);
    }, 680);
  }

  if (!gate) {
    document.body.classList.remove('is-sealed');
    document.body.classList.add('is-revealed');
    return;
  }

  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openGate(true);
  });
  gate.addEventListener('click', () => openGate(true));
}

/* Live Ticking 4-Box Countdown Timer */
function initCountdown() {
  const target = new Date(INVITE_CONFIG.eventDateISO).getTime();
  const els = {
    d: document.getElementById('tDays'),
    h: document.getElementById('tHours'),
    m: document.getElementById('tMins'),
    s: document.getElementById('tSecs')
  };
  if (!els.d || !els.h || !els.m || !els.s) return;

  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
  let prev = { d: '', h: '', m: '', s: '' };

  function pulse(el, next, key) {
    if (prev[key] !== next) {
      el.textContent = next;
      if (prev[key] !== '') {
        el.classList.remove('is-tick');
        void el.offsetWidth;
        el.classList.add('is-tick');
        setTimeout(() => el.classList.remove('is-tick'), 260);
      }
      prev[key] = next;
    }
  }

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      pulse(els.d, '00', 'd');
      pulse(els.h, '00', 'h');
      pulse(els.m, '00', 'm');
      pulse(els.s, '00', 's');
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);

    pulse(els.d, pad(d), 'd');
    pulse(els.h, pad(h), 'h');
    pulse(els.m, pad(m), 'm');
    pulse(els.s, pad(s), 's');
  }

  tick();
  setInterval(tick, 1000);
}

/* Calendar helpers */
function buildGoogleCalendarUrl() {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Griha Pravesh & Housewarming, Anandani Family',
    dates: `${INVITE_CONFIG.calendarStartUTC}/${INVITE_CONFIG.calendarEndUTC}`,
    details: 'Ceremony followed by lunch at 1:00 PM onwards at Pride Enclave, Floor 1, Near Jhulelal Park, Jaripatka, Nagpur, 440014.',
    location: INVITE_CONFIG.fullAddress
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadICS() {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Anandani Family//Housewarming//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:anandani-housewarming-20270103@invite',
    `DTSTAMP:${INVITE_CONFIG.calendarStartUTC}`,
    `DTSTART:${INVITE_CONFIG.calendarStartUTC}`,
    `DTEND:${INVITE_CONFIG.calendarEndUTC}`,
    'SUMMARY:Griha Pravesh & Housewarming, Anandani Family',
    'DESCRIPTION:Ceremony followed by lunch at 1:00 PM onwards. Pride Enclave, Floor 1, Near Jhulelal Park, Jaripatka, Nagpur, 440014.',
    'LOCATION:Pride Enclave\\, Floor 1\\, Near Jhulelal Park\\, Jaripatka\\, Nagpur\\, 440014',
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Anandani-Family-Housewarming.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Calendar invite saved');
}

async function shareInvitation() {
  const url = window.location.href.split('#')[0];
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Anandani Family | Griha Pravesh & Housewarming',
        text: INVITE_CONFIG.shareMessage,
        url
      });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyText(`${INVITE_CONFIG.shareMessage}\n${url}`, 'Invite message copied');
}

function initScrollAnimations() {
  const header = document.getElementById('siteHeader');
  const thread = document.getElementById('scrollThread');
  const heroImg = document.getElementById('heroImg');
  const parallaxImgs = Array.from(document.querySelectorAll('[data-parallax]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = ['countdown', 'celebrations', 'venue', 'regards']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    header?.classList.toggle('is-scrolled', y > 40);
    if (thread) thread.style.width = `${Math.min(100, (y / maxScroll) * 100).toFixed(2)}%`;

    if (!reduced) {
      if (heroImg && y < window.innerHeight * 1.2) {
        heroImg.style.transform = `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0) scale(1)`;
      }
      parallaxImgs.forEach((img) => {
        const frame = img.closest('.photo-frame');
        if (!frame) return;
        const rect = frame.getBoundingClientRect();
        const vh = window.innerHeight;
        if (rect.bottom < -120 || rect.top > vh + 120) return;
        const shift = (((rect.top + rect.height / 2 - vh / 2) / vh) * -22).toFixed(1);
        img.style.transform = `translate3d(0, ${shift}px, 0) scale(1.07)`;
      });
    }

    let current = '';
    const mid = y + window.innerHeight * 0.35;
    for (const sec of sections) {
      if (sec.offsetTop <= mid) current = sec.id;
    }
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${current}`);
    });
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  const reveals = document.querySelectorAll('.reveal');
  const envelope = document.getElementById('regardsEnvelope');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -28px 0px' });
    reveals.forEach((el) => io.observe(el));

    if (envelope) {
      const envIo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) envelope.classList.add('is-open');
        });
      }, { threshold: 0.35 });
      envIo.observe(envelope);
    }
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
    envelope?.classList.add('is-open');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-maps-link]').forEach((el) => {
    el.href = INVITE_CONFIG.mapsUrl;
  });
  const gcal = document.getElementById('gcalLink');
  if (gcal) gcal.href = buildGoogleCalendarUrl();

  initEnvelopeGate();
  initCountdown();
  initScrollAnimations();

  musicFab?.addEventListener('click', () => {
    if (isMusicPlaying) {
      pauseMusic();
      showToast('Aaj Sajeya paused');
    } else {
      startMusic();
      showToast('Playing Aaj Sajeya');
    }
  });

  document.getElementById('icsBtn')?.addEventListener('click', downloadICS);
  document.getElementById('copyAddressBtn')?.addEventListener('click', () => {
    copyText(INVITE_CONFIG.fullAddress, 'Address copied');
  });
  document.getElementById('copyLinkBtn')?.addEventListener('click', () => {
    copyText(window.location.href.split('#')[0], 'Invite link copied');
  });
  document.getElementById('shareBtn')?.addEventListener('click', shareInvitation);
});
