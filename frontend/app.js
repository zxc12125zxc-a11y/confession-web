(() => {
  'use strict';

  // วาง Web app URL ของ Google Apps Script (ลงท้ายด้วย /exec) ตรงนี้ — ดูขั้นตอนใน GOOGLE_SHEETS_SETUP.md
  const GOOGLE_SCRIPT_URL = '';

  const FALLBACK_CARD = {
    id: 'default',
    recipient_name: 'คนพิเศษของเรา',
    sender_name: 'คนที่ยิ้มได้ทุกครั้งที่คุยกับเธอ',
    headline: 'ขอฝากหัวใจดวงเล็กๆ ไว้กับเธอได้ไหม',
    main_message:
      'ตั้งแต่ได้รู้จักเธอ วันธรรมดาๆ ก็เหมือนถูกแต้มด้วยสีพาสเทลสดใสขึ้นมาเลยนะ ' +
      'เราชอบเสียงหัวเราะ ความใจดี และทุกโมเมนต์เล็กๆ ที่เธอเป็นตัวเองมากๆ ' +
      'วันนี้เลยให้เจ้ากระต่ายตัวน้อยถือจดหมายมาบอกตรงๆ ว่า… เราชอบเธอนะ\n\n' +
      'ไม่ต้องรีบตอบก็ได้นะ แค่อยากให้เธอรู้ว่ามีคนหนึ่งแอบเชียร์ ' +
      'และดีใจเสมอที่ได้เป็นส่วนเล็กๆ ในรอยยิ้มของเธอ',
  };

  const LOCAL_STORAGE_KEY = 'confession_web_replies_v2';
  const MAX_DODGES = 4;
  const PLAYFUL_HINTS = [
    'อุ๊ย! ปุ่มหนีไปนิดนึง ลองดูปุ่มชมพูสิ',
    'แน่ใจเหรอว่าจะไม่ลองใจตรงกันดูหน่อย?',
    'อีกนิดเดียวจะจับทันแล้วนะ! (แอบลุ้นอยู่ตรงนี้)',
    'โอเค ยอมแพ้แล้ว! ถ้ายังเขิน กดปุ่มนี้ยืนยันได้เลยนะ ไม่หนีแล้ว',
  ];

  let activeCardId = 'default';
  let backendAvailable = false;
  let dodgeCount = 0;
  let lastReplyText = '';

  const envelopeScene = document.getElementById('envelope-scene');
  const letterScene = document.getElementById('letter-scene');
  const envelopeWrapper = document.getElementById('open-envelope-btn');
  const openCtaBtn = document.getElementById('open-cta-btn');

  const introRecipient = document.getElementById('intro-recipient');
  const cardRecipient = document.getElementById('card-recipient');
  const cardHeadline = document.getElementById('card-headline');
  const cardMessage = document.getElementById('card-message');
  const cardSender = document.getElementById('card-sender');

  const playfulHint = document.getElementById('playful-hint');
  const replyNoteInput = document.getElementById('reply-note');
  const dodgeArena = document.getElementById('dodge-arena');
  const btnYes = document.getElementById('btn-yes');
  const btnMaybe = document.getElementById('btn-maybe');
  const formError = document.getElementById('form-error');
  const answerPanel = document.getElementById('answer-panel');
  const resultPanel = document.getElementById('result-panel');
  const resultBadge = document.getElementById('result-badge');
  const resultTitle = document.getElementById('result-title');
  const resultDesc = document.getElementById('result-desc');
  const copyReplyBtn = document.getElementById('copy-reply-btn');
  const replayBtn = document.getElementById('replay-btn');

  const historyCard = document.getElementById('history-card');
  const historyCount = document.getElementById('history-count');
  const historyList = document.getElementById('history-list');
  const celebrationLayer = document.getElementById('celebration-layer');

  const musicToggle = document.getElementById('music-toggle');
  const musicLabel = document.getElementById('music-label');

  // ---------- Gentle Web Audio API Music-Box Melody ----------
  const music = {
    ctx: null,
    timer: null,
    masterGain: null,
    playing: false,
    step: 0,
    notes: [
      523.25, 659.25, 783.99, 987.77,
      698.46, 880.0, 1046.5, 880.0,
      440.0, 523.25, 659.25, 783.99,
      392.0, 493.88, 587.33, 659.25,
    ],
    playNote(freq) {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.setValueAtTime(0.08, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.18, now + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      osc.connect(env);
      overtone.connect(overGain);
      overGain.connect(env);
      env.connect(this.masterGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.2);
      overtone.stop(now + 1.2);
    },
    start() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.45, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.playing = true;
      this.playNote(this.notes[this.step % this.notes.length]);
      this.step += 1;
      this.timer = window.setInterval(() => {
        if (!this.playing) return;
        this.playNote(this.notes[this.step % this.notes.length]);
        this.step += 1;
      }, 580);
      return true;
    },
    stop() {
      this.playing = false;
      if (this.timer) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
    },
  };

  musicToggle.addEventListener('click', () => {
    if (music.playing) {
      music.stop();
      musicToggle.setAttribute('aria-pressed', 'false');
      musicLabel.textContent = 'เปิดเพลงเบาๆ';
    } else if (music.start()) {
      musicToggle.setAttribute('aria-pressed', 'true');
      musicLabel.textContent = 'กำลังเล่นเพลง';
    } else {
      musicLabel.textContent = 'เบราว์เซอร์ไม่รองรับเสียง';
    }
  });

  // ---------- Playful Dodge Behavior (bounded + respectful cap) ----------
  function resetDodge() {
    dodgeCount = 0;
    btnMaybe.classList.remove('is-dodging');
    btnMaybe.style.left = '';
    btnMaybe.style.top = '';
    btnMaybe.style.transform = '';
    btnYes.style.transform = '';
  }

  function dodgeMaybeButton() {
    if (dodgeCount >= MAX_DODGES) return false;
    dodgeCount += 1;
    playfulHint.textContent = PLAYFUL_HINTS[dodgeCount - 1];

    const yesScale = Math.min(1.16, 1 + dodgeCount * 0.04);
    btnYes.style.transform = `scale(${yesScale.toFixed(2)})`;

    if (dodgeCount === MAX_DODGES) {
      btnMaybe.classList.remove('is-dodging');
      btnMaybe.style.left = '';
      btnMaybe.style.top = '';
      return true;
    }

    const arenaRect = dodgeArena.getBoundingClientRect();
    const btnRect = btnMaybe.getBoundingClientRect();
    const maxLeft = Math.max(8, arenaRect.width - btnRect.width - 8);
    const maxTop = Math.max(6, arenaRect.height - btnRect.height - 6);

    const randLeft = Math.round(8 + Math.random() * (maxLeft - 8));
    const randTop = Math.round(4 + Math.random() * (maxTop - 4));

    btnMaybe.classList.add('is-dodging');
    btnMaybe.style.left = `${randLeft}px`;
    btnMaybe.style.top = `${randTop}px`;
    return true;
  }

  btnMaybe.addEventListener('pointerenter', (evt) => {
    if (evt.pointerType === 'mouse' && dodgeCount < MAX_DODGES) {
      dodgeMaybeButton();
    }
  });

  btnMaybe.addEventListener('click', () => {
    if (dodgeCount < MAX_DODGES) {
      dodgeMaybeButton();
      return;
    }
    submitAnswer('maybe');
  });

  // ---------- Helpers (XSS-safe: always use textContent) ----------
  function applyCard(card) {
    activeCardId = card.id || 'default';
    introRecipient.textContent = card.recipient_name;
    cardRecipient.textContent = card.recipient_name;
    cardHeadline.textContent = card.headline;
    cardMessage.textContent = card.main_message;
    cardSender.textContent = card.sender_name;
  }

  function showError(message) {
    formError.textContent = message;
    formError.classList.remove('is-hidden');
  }

  function clearError() {
    formError.textContent = '';
    formError.classList.add('is-hidden');
  }

  function launchHearts() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const symbols = ['♥', '♡', '✿', '✦'];
    const colors = ['#eb6d93', '#f4a3bd', '#72b8e2', '#f2b880'];
    for (let i = 0; i < 30; i += 1) {
      const el = document.createElement('span');
      el.className = 'confetti-heart';
      el.textContent = symbols[i % symbols.length];
      el.style.left = `${Math.random() * 96 + 2}%`;
      el.style.color = colors[i % colors.length];
      el.style.setProperty('--drift-x', `${Math.round(Math.random() * 140 - 70)}px`);
      el.style.setProperty('--spin', `${Math.round(Math.random() * 140 - 70)}deg`);
      el.style.animationDuration = `${(2.8 + Math.random() * 1.9).toFixed(2)}s`;
      el.style.animationDelay = `${(Math.random() * 0.6).toFixed(2)}s`;
      celebrationLayer.appendChild(el);
      window.setTimeout(() => el.remove(), 5800);
    }
  }

  function readLocalReplies() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveLocalReply(answer, replyNote) {
    const items = readLocalReplies();
    items.unshift({
      answer,
      reply_note: replyNote,
      responded_at: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
    });
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items.slice(0, 10)));
    } catch (_err) {
      // Ignore storage quota issues.
    }
    renderHistory(items);
  }

  function renderHistory(items) {
    if (!Array.isArray(items) || items.length === 0) {
      historyCard.classList.add('is-hidden');
      return;
    }
    historyCard.classList.remove('is-hidden');
    historyCount.textContent = `${items.length} รายการ`;
    historyList.textContent = '';

    items.slice(0, 5).forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      const top = document.createElement('div');
      top.className = 'history-item-top';
      const tag = document.createElement('span');
      const isYes = entry.answer === 'yes';
      tag.className = isYes ? 'history-tag-yes' : 'history-tag-maybe';
      tag.textContent = isYes ? 'ตอบว่า: ชอบเหมือนกัน' : 'ตอบว่า: ขอคิดดูก่อนนะ';
      const time = document.createElement('span');
      time.style.color = 'var(--ink-muted)';
      time.style.fontWeight = '400';
      time.style.fontSize = '0.78rem';
      time.textContent = entry.responded_at || '';
      top.appendChild(tag);
      top.appendChild(time);
      li.appendChild(top);
      if (entry.reply_note) {
        const note = document.createElement('div');
        note.className = 'history-item-note';
        note.textContent = entry.reply_note;
        li.appendChild(note);
      }
      historyList.appendChild(li);
    });
  }

  async function loadCardAndHistory() {
    const isGitHubPages = window.location.hostname.endsWith('github.io');
    if (isGitHubPages) {
      backendAvailable = false;
      applyCard(FALLBACK_CARD);
      renderHistory(readLocalReplies());
      return;
    }

    try {
      const res = await fetch('/api/card');
      if (!res.ok) throw new Error('card load failed');
      const data = await res.json();
      backendAvailable = true;
      applyCard(data);
      await refreshHistory();
    } catch (_err) {
      backendAvailable = false;
      applyCard(FALLBACK_CARD);
      renderHistory(readLocalReplies());
    }
  }

  async function refreshHistory() {
    if (!backendAvailable) {
      renderHistory(readLocalReplies());
      return;
    }
    try {
      const res = await fetch(`/api/responses?card_id=${encodeURIComponent(activeCardId)}&limit=5`);
      if (!res.ok) return;
      const data = await res.json();
      renderHistory(data.items || []);
    } catch (_err) {
      renderHistory(readLocalReplies());
    }
  }

  function hasValidGoogleScriptUrl() {
    return (
      typeof GOOGLE_SCRIPT_URL === 'string' &&
      GOOGLE_SCRIPT_URL.startsWith('https://script.google.com/macros/s/')
    );
  }

  async function sendToGoogleSheet(answer, replyNote) {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        card_id: activeCardId,
        answer,
        reply_note: replyNote,
      }),
    });
  }

  async function submitAnswer(answer) {
    clearError();
    const replyNote = replyNoteInput.value.trim();
    if (replyNote.length > 280) {
      showError('ข้อความยาวเกิน 280 ตัวอักษร ลองย่อให้สั้นลงอีกนิดนะ');
      return;
    }

    btnYes.disabled = true;
    btnMaybe.disabled = true;

    try {
      if (backendAvailable) {
        const res = await fetch('/api/responses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            card_id: activeCardId,
            answer,
            reply_note: replyNote,
          }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'บันทึกคำตอบไม่สำเร็จ');
        }
        await refreshHistory();
      } else {
        if (hasValidGoogleScriptUrl()) {
          await sendToGoogleSheet(answer, replyNote);
        }
        saveLocalReply(answer, replyNote);
      }
      showResult(answer, replyNote);
    } catch (_err) {
      // Graceful fallback to local storage so users never get stuck on static hosting.
      saveLocalReply(answer, replyNote);
      showResult(answer, replyNote);
    } finally {
      btnYes.disabled = false;
      btnMaybe.disabled = false;
    }
  }

  function showResult(answer, replyNote) {
    answerPanel.classList.add('is-hidden');
    resultPanel.classList.remove('is-hidden');
    if (copyReplyBtn) copyReplyBtn.textContent = 'คัดลอกข้อความตอบกลับ';

    if (answer === 'yes') {
      launchHearts();
      lastReplyText = replyNote
        ? `เราเปิดอ่านจดหมายแล้วนะ คำตอบคือ: ชอบเหมือนกัน\nข้อความ: "${replyNote}"`
        : 'เราเปิดอ่านจดหมายแล้วนะ คำตอบคือ: ชอบเหมือนกัน';
      resultBadge.textContent = 'บันทึกคำตอบแล้ว';
      resultTitle.textContent = 'เย้! ยิ้มแก้มแตกแล้วนะ';
      resultDesc.textContent = replyNote
        ? `ขอบคุณสำหรับคำตอบและข้อความ “${replyNote}” นะ ดีใจที่สุดเลย!`
        : 'ขอบคุณที่ใจตรงกันนะ ขอให้ต่อจากนี้เป็นช่วงเวลาดีๆ ของเราทั้งคู่เลย';
    } else {
      lastReplyText = replyNote
        ? `เราเปิดอ่านจดหมายแล้วนะ คำตอบคือ: ขอคิดดูก่อนนะ\nข้อความ: "${replyNote}"`
        : 'เราเปิดอ่านจดหมายแล้วนะ คำตอบคือ: ขอคิดดูก่อนนะ';
      resultBadge.textContent = 'บันทึกคำตอบแล้ว';
      resultTitle.textContent = 'ไม่เป็นไรเลย รอได้เสมอนะ';
      resultDesc.textContent = replyNote
        ? `รับข้อความ “${replyNote}” แล้วนะ ขอบคุณที่ตอบกลับมาอย่างน่ารักเลย`
        : 'ค่อยๆ คิดตามสบายเลยนะ ไม่กดดัน แค่เธอได้อ่านก็ดีใจมากๆ แล้ว';
    }
  }

  if (copyReplyBtn) {
    copyReplyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(lastReplyText);
        copyReplyBtn.textContent = 'คัดลอกแล้ว ส่งต่อในแชทได้เลย!';
      } catch (_err) {
        copyReplyBtn.textContent = 'ลองคัดลอกข้อความด้านบนนะ';
      }
      window.setTimeout(() => {
        copyReplyBtn.textContent = 'คัดลอกข้อความตอบกลับ';
      }, 2200);
    });
  }

  function openEnvelope() {
    if (envelopeWrapper.classList.contains('is-open')) return;
    envelopeWrapper.classList.add('is-open');
    window.setTimeout(() => {
      envelopeScene.classList.add('is-hidden');
      letterScene.classList.remove('is-hidden');
    }, 680);
  }

  envelopeWrapper.addEventListener('click', openEnvelope);
  openCtaBtn.addEventListener('click', openEnvelope);
  btnYes.addEventListener('click', () => submitAnswer('yes'));

  replayBtn.addEventListener('click', () => {
    resultPanel.classList.add('is-hidden');
    answerPanel.classList.remove('is-hidden');
    letterScene.classList.add('is-hidden');
    envelopeWrapper.classList.remove('is-open');
    envelopeScene.classList.remove('is-hidden');
    resetDodge();
    playfulHint.textContent = 'แล้วเธอรู้สึกยังไงกับเราบ้างเหรอ?';
    replyNoteInput.value = '';
    clearError();
  });

  loadCardAndHistory();
})();
