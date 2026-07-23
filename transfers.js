/* ==========================================================
   transfers.js — /transfers.html
   Reads the "Transfers" tab (admin-managed from admin.html), plus
   Teams_A/B + Team_Registrations (for crests) and Player_Profiles (for
   the player's photo) so each announcement — and its "Transfer Letter"
   — can show faces and crests, not just names.
   Expected Transfers columns: Date, Player, From Team, To Team,
   League, Note, Posted By (the last is optional — see setup.gs).
   ========================================================== */

let CPL_ALL_TRANSFERS = [];
let CPL_TRANSFER_LOGOS = {};   // team name -> logo URL
let CPL_TRANSFER_PHOTOS = {};  // player name -> { photoUrl, position }

async function initTransfersPage() {
  const root = document.getElementById('transfers-list');
  root.innerHTML = '<p class="loading">Loading transfer announcements…</p>';
  initTransferLetterOverlay();

  try {
    const [rows, teamsA, teamsB, regTeams, players] = await Promise.all([
      CPL.get('Transfers'), CPL.get('Teams_A'), CPL.get('Teams_B'),
      CPL.get('Team_Registrations'), CPL.get('Player_Profiles')
    ]);

    // Prefer the curated Teams_A/B crest, fall back to whatever logo a
    // team uploaded at registration time (same convention as
    // standings.js's cplTeamLogoMap) so a brand-new team's crest still
    // shows up on its transfer letters right away.
    regTeams.forEach(r => { if (r.Team && r['Logo URL']) CPL_TRANSFER_LOGOS[r.Team] = r['Logo URL']; });
    [...teamsA, ...teamsB].forEach(t => { if (t.Name && t['Logo URL']) CPL_TRANSFER_LOGOS[t.Name] = t['Logo URL']; });

    players.forEach(p => {
      if (p.Player) CPL_TRANSFER_PHOTOS[p.Player] = { photoUrl: p['Photo URL'] || '', position: p.Position || '' };
    });

    CPL_ALL_TRANSFERS = [...rows].sort((a, b) => cplParseDate(b.Date) - cplParseDate(a.Date));
    populateTransferFilter(CPL_ALL_TRANSFERS);
    renderTransfers(filterTransfers());
    document.getElementById('transfers-league-filter').addEventListener('change', () => renderTransfers(filterTransfers()));
    document.getElementById('transfers-team-filter').addEventListener('change', () => renderTransfers(filterTransfers()));
  } catch (err) {
    console.error(err);
    root.innerHTML = `<p class="empty">Could not load transfer announcements. ${cplEscape(err.message)}</p>`;
  }
}

function populateTransferFilter(rows) {
  const teamSelect = document.getElementById('transfers-team-filter');
  const teams = [...new Set(rows.flatMap(r => [r['From Team'], r['To Team']]))].filter(Boolean).sort();
  teams.forEach(t => teamSelect.appendChild(cplEl(`<option value="${cplEscape(t)}">${cplEscape(t)}</option>`)));
}

function filterTransfers() {
  const league = document.getElementById('transfers-league-filter').value;
  const team = document.getElementById('transfers-team-filter').value;
  return CPL_ALL_TRANSFERS.filter(r => {
    if (league && (r.League || '').trim() !== league) return false;
    if (team && r['From Team'] !== team && r['To Team'] !== team) return false;
    return true;
  });
}

function renderTransfers(rows) {
  const root = document.getElementById('transfers-list');
  if (!rows.length) {
    root.innerHTML = '<p class="empty">No transfer announcements yet.</p>';
    return;
  }
  root.innerHTML = rows.map((r, i) => {
    const photo = CPL_TRANSFER_PHOTOS[r.Player] || {};
    const photoHtml = photo.photoUrl
      ? `<img src="${cplEscape(photo.photoUrl)}" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid var(--gold);flex:0 0 auto;">`
      : `<div style="width:44px;height:44px;border-radius:50%;background:var(--soil-dark);border:2px solid var(--gold);flex:0 0 auto;display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--gold);font-family:'Space Grotesk',sans-serif;">${cplEscape((r.Player || '?').slice(0, 1))}</div>`;

    const fromLogo = CPL_TRANSFER_LOGOS[r['From Team']];
    const toLogo = CPL_TRANSFER_LOGOS[r['To Team']];
    const teamLogo = logo => logo
      ? `<img src="${cplEscape(logo)}" alt="" style="width:20px;height:20px;object-fit:contain;background:var(--soil-dark);border:1px solid var(--line);padding:2px;">`
      : '';

    return `
    <div class="panel" style="padding:18px 20px;">
      <div style="display:flex;gap:14px;align-items:center;">
        ${photoHtml}
        <div style="flex:1;min-width:0;">
          <span class="eyebrow" style="margin-bottom:2px;">${cplEscape(cplFormatDateTime(r.Date))}${r.League ? ' &middot; League ' + cplEscape(r.League) : ''}</span>
          <h3 style="margin-bottom:6px;">${cplEscape(r.Player)}</h3>
          <p style="margin-bottom:${r.Note ? '10px' : '0'};display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${teamLogo(fromLogo)}<strong>${cplEscape(r['From Team'] || 'Free Agent')}</strong>
            <span style="color:var(--muted);"> &rarr; </span>
            ${teamLogo(toLogo)}<strong>${cplEscape(r['To Team'] || 'Unattached')}</strong>
          </p>
          ${r.Note ? `<p>${cplEscape(r.Note)}</p>` : ''}
        </div>
      </div>
      <button class="btn secondary transfer-letter-btn" data-idx="${i}" style="margin-top:14px;padding:9px 16px;">View Transfer Letter</button>
    </div>`;
  }).join('');

  root.querySelectorAll('.transfer-letter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = rows[Number(btn.dataset.idx)];
      const photo = CPL_TRANSFER_PHOTOS[r.Player] || {};
      showTransferLetter(r, {
        playerPhotoUrl: photo.photoUrl,
        playerPosition: photo.position,
        fromLogoUrl: CPL_TRANSFER_LOGOS[r['From Team']],
        toLogoUrl: CPL_TRANSFER_LOGOS[r['To Team']]
      });
    });
  });
}
