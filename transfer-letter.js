/* ==========================================================
   transfer-letter.js — the "Transfer Letter" viewer/downloader used
   on /transfers.html. Renders entirely client-side from data already
   on the page (a Transfers row + team crests + player photo) — no
   server round-trip, same pattern as card.js's player ID card.

   Requires: #transferLetterOverlay / #transferLetterDoc / the three
   action buttons markup in transfers.html, and the html2canvas CDN
   script (also loaded there) for the Download button.
   ========================================================== */

/**
 * Opens the letter overlay populated for one transfer.
 * transferRow: a row from the "Transfers" tab (Date, Player, From Team,
 *   To Team, League, Note, Posted By).
 * opts.playerPhotoUrl / opts.fromLogoUrl / opts.toLogoUrl: best-effort
 *   lookups the caller has already done (Player_Profiles photo, Teams
 *   crests) — all optional, the letter falls back to initials badges.
 */
function showTransferLetter(transferRow, opts = {}) {
  const overlay = document.getElementById('transferLetterOverlay');
  const doc = document.getElementById('transferLetterDoc');
  if (!overlay || !doc) return;

  const player = transferRow.Player || '';
  const fromTeam = transferRow['From Team'] || '';
  const toTeam = transferRow['To Team'] || '';
  const league = (transferRow.League || '').trim();
  const issuedBy = (transferRow['Posted By'] || '').trim();
  const dateStr = cplFormatDateTime(transferRow.Date) || '\u2014';

  const playerPhoto = opts.playerPhotoUrl
    ? `<img class="letter-player-photo" src="${cplEscape(opts.playerPhotoUrl)}" crossorigin="anonymous" alt="">`
    : `<div class="letter-player-fallback">${cplEscape((player || '?').slice(0, 1))}</div>`;

  const teamBadge = (name, logoUrl) => `
    <div class="letter-team">
      ${logoUrl
        ? `<img src="${cplEscape(logoUrl)}" crossorigin="anonymous" alt="">`
        : `<div class="letter-team-fallback">${cplEscape((name || '?').slice(0, 2).toUpperCase())}</div>`}
      <span class="name">${cplEscape(name || (logoUrl === undefined ? '' : 'Free Agent'))}</span>
    </div>`;

  const refCode = `TRF-${(player || 'X').replace(/[^a-z0-9]+/gi, '').slice(0, 6).toUpperCase()}-${String(transferRow.Date || '').replace(/[^0-9]/g, '').slice(0, 8) || Date.now().toString().slice(-6)}`;

  doc.innerHTML = `
    <div class="letter-head">
      <img class="letter-logo" src="${cplEscape(CPL_CONFIG.LOGO_URL)}" crossorigin="anonymous" alt="">
      <div>
        <div class="letter-org">Chuka Premier League</div>
        <div class="letter-sub">Season ${cplEscape(CPL_CONFIG.SEASON)} &middot; Official Transfer Letter</div>
      </div>
    </div>
    <hr class="letter-rule">
    <p class="letter-ref">Ref: ${cplEscape(refCode)}${league ? ' &middot; League ' + cplEscape(league) : ''}</p>

    <div class="letter-player">
      ${playerPhoto}
      <div>
        <h2>${cplEscape(player)}</h2>
        <p>${opts.playerPosition ? cplEscape(opts.playerPosition) : 'Registered Player'}</p>
      </div>
    </div>

    <div class="letter-move">
      ${teamBadge(fromTeam || 'Free Agent', opts.fromLogoUrl)}
      <span class="letter-arrow">&rarr;</span>
      ${teamBadge(toTeam, opts.toLogoUrl)}
    </div>

    <p class="letter-body">
      This letter confirms the official transfer of <strong>${cplEscape(player)}</strong>
      from <strong>${cplEscape(fromTeam || 'Free Agent')}</strong> to
      <strong>${cplEscape(toTeam)}</strong>, as recorded by the Chuka Premier League
      administration on ${cplEscape(dateStr)}.
    </p>

    ${transferRow.Note ? `<div class="letter-note">${cplEscape(transferRow.Note)}</div>` : ''}

    <div class="letter-sign">
      <div>
        <div class="letter-sign-name">${cplEscape(issuedBy || 'Chuka Premier League Administration')}</div>
        <div class="letter-sign-role">League Administrator</div>
      </div>
      <div class="letter-sign-date">Issued ${cplEscape(dateStr)}</div>
    </div>
  `;

  overlay.classList.add('show');
}

function hideTransferLetter() {
  const overlay = document.getElementById('transferLetterOverlay');
  if (overlay) overlay.classList.remove('show');
}

function initTransferLetterOverlay() {
  const overlay = document.getElementById('transferLetterOverlay');
  if (!overlay) return;

  document.getElementById('letter-close-btn').addEventListener('click', hideTransferLetter);
  overlay.addEventListener('click', e => { if (e.target === overlay) hideTransferLetter(); });

  document.getElementById('letter-print-btn').addEventListener('click', () => window.print());

  document.getElementById('letter-download-btn').addEventListener('click', async () => {
    const btn = document.getElementById('letter-download-btn');
    if (typeof html2canvas === 'undefined') {
      alert('Download library failed to load — check your connection and try again, or use Print instead.');
      return;
    }
    const doc = document.getElementById('transferLetterDoc');
    btn.disabled = true;
    btn.textContent = 'Generating…';
    try {
      const canvas = await html2canvas(doc, { backgroundColor: '#F4EFE6', scale: 2 });
      const link = document.createElement('a');
      link.download = 'transfer-letter.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      alert('Could not generate the download — try Print instead.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Download';
    }
  });
}
