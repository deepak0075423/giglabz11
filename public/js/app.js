// ===================== STATE =====================
let currentUser = null;
let allMatches = [];
let currentMatch = null;
let currentContest = null;
let allPlayers = [];
let selectedPlayers = [];
let captainId = null;
let viceCaptainId = null;
let currentMatchFilter = 'all';
let currentLeaderboardContestId = null;

// ===================== INIT =====================
window.addEventListener('load', async () => {
  const token = api.getToken();
  if (token) {
    try {
      const data = await api.get('/auth/me');
      currentUser = data.user;
      updateNavUser();
      showApp();
      await seedDemoIfNeeded();
      showMatches();
    } catch {
      api.clearToken();
      showAuth();
    }
  } else {
    showAuth();
  }
});

// ===================== AUTH =====================
const showAuth = () => {
  document.getElementById('auth-page').classList.remove('hidden');
  document.getElementById('app-page').classList.add('hidden');
};

const showApp = () => {
  document.getElementById('auth-page').classList.add('hidden');
  document.getElementById('app-page').classList.remove('hidden');
};

const showLogin = () => {
  document.getElementById('login-form').classList.remove('hidden');
  document.getElementById('register-form').classList.add('hidden');
};

const showRegister = () => {
  document.getElementById('login-form').classList.add('hidden');
  document.getElementById('register-form').classList.remove('hidden');
};

const handleLogin = async () => {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) return showToast('Please fill all fields', 'error');

  try {
    const data = await api.post('/auth/login', { email, password });
    api.setToken(data.token);
    currentUser = data.user;
    updateNavUser();
    showApp();
    await seedDemoIfNeeded();
    showMatches();
    showToast(`Welcome back, ${currentUser.username}!`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const handleRegister = async () => {
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;

  if (!username || !email || !password) return showToast('Please fill all fields', 'error');

  try {
    const data = await api.post('/auth/register', { username, email, password });
    api.setToken(data.token);
    currentUser = data.user;
    updateNavUser();
    showApp();
    await seedDemoIfNeeded();
    showMatches();
    showToast(data.message, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const logout = () => {
  api.clearToken();
  currentUser = null;
  showAuth();
  showToast('Logged out successfully', 'info');
};

// ===================== HELPERS =====================
const updateNavUser = () => {
  if (!currentUser) return;
  document.getElementById('nav-username').textContent = currentUser.username;
  document.getElementById('nav-coins').textContent = formatCoins(currentUser.coinBalance);
};

const refreshBalance = async () => {
  try {
    const data = await api.get('/auth/me');
    currentUser = data.user;
    updateNavUser();
  } catch {}
};

const formatCoins = (n) => n ? n.toLocaleString() : '0';

const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const formatRelativeTime = (dateStr) => {
  const diff = new Date(dateStr) - new Date();
  if (diff < 0) return 'Started';
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (hours > 24) return `${Math.floor(hours / 24)}d left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
};

const showView = (viewId) => {
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.getElementById(viewId).classList.remove('hidden');
};

const setActiveNav = (navId) => {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const el = document.getElementById(navId);
  if (el) el.classList.add('active');
};

// ===================== SEED DEMO =====================
const seedDemoIfNeeded = async () => {
  try {
    await api.post('/matches/seed/demo', {});
  } catch {}
};

// ===================== MATCHES =====================
const showMatches = async () => {
  showView('view-matches');
  setActiveNav('nav-matches');
  await loadMatches();
};

const loadMatches = async () => {
  try {
    const data = await api.get('/matches');
    allMatches = data.matches;
    renderMatches(allMatches);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const filterMatches = (sport, tabEl) => {
  document.querySelectorAll('.filter-tabs .tab').forEach(t => t.classList.remove('active'));
  tabEl.classList.add('active');
  currentMatchFilter = sport;

  const filtered = sport === 'all' ? allMatches : allMatches.filter(m => m.sport === sport);
  renderMatches(filtered);
};

const renderMatches = (matches) => {
  const container = document.getElementById('matches-list');

  if (!matches.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🏆</div>
        <h3>No matches available</h3>
        <p>Check back later for upcoming matches</p>
      </div>`;
    return;
  }

  container.innerHTML = matches.map(m => `
    <div class="match-card" onclick="showContests('${m._id}')">
      <div class="match-card-header">
        <div class="sport-badge ${m.sport}">${m.sport === 'cricket' ? '🏏' : '⚽'} ${m.sport}</div>
        <div class="match-teams">
          <div class="team-name">${m.teamAShort}</div>
          <div class="vs-badge">VS</div>
          <div class="team-name">${m.teamBShort}</div>
        </div>
        <div style="font-size:13px;color:var(--text-muted);margin-top:6px">${m.title}</div>
      </div>
      <div class="match-card-footer">
        <div>
          <div class="match-time">📅 ${formatDate(m.scheduledAt)}</div>
          ${m.venue ? `<div class="venue-text" style="margin-top:3px">📍 ${m.venue}</div>` : ''}
        </div>
        <div style="text-align:right">
          <span class="status-badge status-${m.status}">${m.status === 'live' ? '🔴 LIVE' : m.status}</span>
          <div class="contests-count" style="margin-top:4px">Tap to join →</div>
        </div>
      </div>
    </div>
  `).join('');
};

// ===================== CONTESTS =====================
const showContests = async (matchId) => {
  showView('view-contests');

  try {
    const data = await api.get(`/matches/${matchId}`);
    currentMatch = data.match;
    allPlayers = data.players;

    document.getElementById('match-detail-header').innerHTML = `
      <div class="match-detail-header">
        <div class="sport-badge ${currentMatch.sport}" style="margin:0 auto 10px">${currentMatch.sport === 'cricket' ? '🏏' : '⚽'} ${currentMatch.sport}</div>
        <div class="match-title">${currentMatch.teamA} vs ${currentMatch.teamB}</div>
        <div class="match-meta">📅 ${formatDate(currentMatch.scheduledAt)} &nbsp;•&nbsp; 📍 ${currentMatch.venue || 'TBD'}
          &nbsp;•&nbsp; <span class="status-badge status-${currentMatch.status}">${currentMatch.status}</span>
        </div>
        ${currentMatch.result ? `<div style="margin-top:10px;color:var(--secondary);font-weight:600">Result: ${currentMatch.result}</div>` : ''}
      </div>`;

    const contestsData = await api.get(`/contests?matchId=${matchId}`);
    renderContests(contestsData.contests);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const renderContests = (contests) => {
  const container = document.getElementById('contests-list');

  if (!contests.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🎯</div>
        <h3>No contests available</h3>
        <p>Contests will appear here when they open</p>
      </div>`;
    return;
  }

  container.innerHTML = contests.map(c => {
    const fillPct = Math.min((c.currentTeams / c.maxTeams) * 100, 100);
    const spotsLeft = c.maxTeams - c.currentTeams;
    const typeName = c.type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    return `
      <div class="contest-card">
        <span class="contest-type-badge type-${c.type}">${typeName}</span>
        <div class="contest-name">${c.name}</div>
        <div class="contest-stats">
          <div class="contest-stat">
            <div class="contest-stat-label">🏆 Prize Pool</div>
            <div class="contest-stat-value prize-value">🪙 ${formatCoins(c.totalPrizePool)}</div>
          </div>
          <div class="contest-stat">
            <div class="contest-stat-label">🎫 Entry Fee</div>
            <div class="contest-stat-value entry-value">${c.entryFee === 0 ? 'FREE' : `🪙 ${c.entryFee}`}</div>
          </div>
        </div>
        <div class="contest-progress">
          <div class="progress-bar">
            <div class="progress-fill" style="width:${fillPct}%"></div>
          </div>
          <div class="progress-text">${spotsLeft} spots left of ${c.maxTeams}</div>
        </div>
        <div class="prize-breakdown">
          ${c.prizeBreakdown.slice(0, 3).map(b => `
            <div class="prize-row">
              <span>Rank ${b.rankFrom === b.rankTo ? b.rankFrom : `${b.rankFrom}-${b.rankTo}`}</span>
              <span>🪙 ${formatCoins(b.prize)}</span>
            </div>
          `).join('')}
        </div>
        ${c.status === 'open' && currentMatch?.status !== 'completed' ? `
          <button class="btn btn-primary btn-full" style="margin-top:16px" onclick="openTeamBuilder('${c._id}')">
            Build Team & Join
          </button>
        ` : `
          <button class="btn btn-outline btn-full" style="margin-top:16px" onclick="showLeaderboard('${c._id}')">
            View Leaderboard
          </button>
        `}
      </div>
    `;
  }).join('');
};

// ===================== TEAM BUILDER =====================
const openTeamBuilder = (contestId) => {
  currentContest = null;

  api.get(`/contests/${contestId}`).then(data => {
    currentContest = data.contest;
    selectedPlayers = [];
    captainId = null;
    viceCaptainId = null;

    showView('view-team-builder');

    document.getElementById('builder-header').innerHTML = `
      <div class="builder-header-card">
        <div>
          <div class="builder-match-name">${currentContest.matchId.teamA} vs ${currentContest.matchId.teamB}</div>
          <div class="builder-contest-name">${currentContest.name}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--text-muted);text-align:right;margin-bottom:4px">Entry Fee</div>
          <div class="builder-entry-fee">🪙 ${currentContest.entryFee}</div>
        </div>
      </div>`;

    renderRoleTabs();
    renderPlayers('all');
    renderSelectedTeam();
  }).catch(err => showToast(err.message, 'error'));
};

const goBackToContests = () => {
  if (currentMatch) showContests(currentMatch._id);
  else showMatches();
};

const backToTeamBuilder = () => {
  showView('view-team-builder');
};

const getRoles = () => {
  if (!currentMatch) return [];
  if (currentMatch.sport === 'cricket') return ['all', 'wicketkeeper', 'batsman', 'allrounder', 'bowler'];
  return ['all', 'goalkeeper', 'defender', 'midfielder', 'forward'];
};

const roleLabels = {
  all: 'All',
  wicketkeeper: '🧤 WK',
  batsman: '🏏 BAT',
  allrounder: '⚡ AR',
  bowler: '🎯 BOW',
  goalkeeper: '🧤 GK',
  defender: '🛡 DEF',
  midfielder: '⚡ MID',
  forward: '🔥 FWD'
};

let activeRole = 'all';

const renderRoleTabs = () => {
  const roles = getRoles();
  document.getElementById('role-tabs').innerHTML = roles.map(r => `
    <button class="role-tab ${r === 'all' ? 'active' : ''}" onclick="filterByRole('${r}', this)">${roleLabels[r] || r}</button>
  `).join('');
};

const filterByRole = (role, el) => {
  document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  activeRole = role;
  renderPlayers(role);
};

const renderPlayers = (role) => {
  const filtered = role === 'all' ? allPlayers : allPlayers.filter(p => p.role === role);
  const selectedIds = selectedPlayers.map(p => p._id);
  const creditLimit = currentContest?.creditLimit || 100;
  const creditsUsed = selectedPlayers.reduce((s, p) => s + p.creditValue, 0);

  document.getElementById('players-list').innerHTML = filtered.map(p => {
    const isSelected = selectedIds.includes(p._id);
    const wouldExceed = !isSelected && (creditsUsed + p.creditValue > creditLimit);
    const isFull = !isSelected && selectedPlayers.length >= (currentContest?.teamSize || 11);
    const isDisabled = (wouldExceed || isFull) && !isSelected;

    return `
      <div class="player-item ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}">
        <div class="player-info">
          <div class="player-name">${p.name}</div>
          <div class="player-meta">
            <span class="player-team-tag">${p.team}</span>
            <span>${roleLabels[p.role] || p.role}</span>
          </div>
        </div>
        <div class="player-credit">🪙${p.creditValue}</div>
        <button class="add-btn ${isSelected ? 'remove' : ''}" onclick="togglePlayer('${p._id}')">
          ${isSelected ? '✕' : '+'}
        </button>
      </div>
    `;
  }).join('') || `<div class="empty-state"><p>No players in this category</p></div>`;

  updateCreditBar();
};

const togglePlayer = (playerId) => {
  const player = allPlayers.find(p => p._id === playerId);
  if (!player) return;

  const idx = selectedPlayers.findIndex(p => p._id === playerId);
  if (idx !== -1) {
    selectedPlayers.splice(idx, 1);
    if (captainId === playerId) captainId = null;
    if (viceCaptainId === playerId) viceCaptainId = null;
  } else {
    const creditsUsed = selectedPlayers.reduce((s, p) => s + p.creditValue, 0);
    const teamSize = currentContest?.teamSize || 11;
    const creditLimit = currentContest?.creditLimit || 100;

    if (selectedPlayers.length >= teamSize) {
      return showToast(`Maximum ${teamSize} players allowed`, 'error');
    }
    if (creditsUsed + player.creditValue > creditLimit) {
      return showToast('Not enough credits!', 'error');
    }
    selectedPlayers.push(player);
  }

  renderPlayers(activeRole);
  renderSelectedTeam();
};

const updateCreditBar = () => {
  const creditLimit = currentContest?.creditLimit || 100;
  const creditsUsed = selectedPlayers.reduce((s, p) => s + p.creditValue, 0);
  const teamSize = currentContest?.teamSize || 11;
  const pct = Math.min((creditsUsed / creditLimit) * 100, 100);

  document.getElementById('credits-used').textContent = creditsUsed;
  document.getElementById('credits-limit').textContent = creditLimit;
  document.getElementById('players-selected').textContent = selectedPlayers.length;
  document.getElementById('players-needed').textContent = teamSize;

  const fill = document.getElementById('credit-fill');
  fill.style.width = pct + '%';
  fill.className = `credit-fill ${pct > 90 ? 'danger' : ''}`;
};

const renderSelectedTeam = () => {
  const teamSize = currentContest?.teamSize || 11;
  const container = document.getElementById('selected-players');

  if (!selectedPlayers.length) {
    container.innerHTML = `<p class="hint">Select players from the left</p>`;
  } else {
    container.innerHTML = selectedPlayers.map(p => `
      <div class="selected-player-item">
        <div>
          <div class="selected-player-name">${p.name}</div>
          <div style="font-size:11px;color:var(--text-muted)">${p.team} • ${roleLabels[p.role] || p.role}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="selected-player-credit">🪙${p.creditValue}</span>
          <button class="remove-small" onclick="togglePlayer('${p._id}')">✕</button>
        </div>
      </div>
    `).join('');
  }

  const actionsContainer = document.getElementById('team-actions');
  if (selectedPlayers.length === teamSize) {
    actionsContainer.innerHTML = `
      <button class="btn btn-primary btn-full" onclick="showCaptainSelection()">
        Choose Captain & Join →
      </button>`;
  } else {
    const remaining = teamSize - selectedPlayers.length;
    actionsContainer.innerHTML = `<p class="hint">Select ${remaining} more player${remaining !== 1 ? 's' : ''}</p>`;
  }
};

// ===================== CAPTAIN SELECTION =====================
const showCaptainSelection = () => {
  showView('view-captain');
  renderCaptainCards();
  updateCaptainDisplay();
  document.getElementById('join-btn').disabled = true;
};

const renderCaptainCards = () => {
  document.getElementById('captain-players-list').innerHTML = selectedPlayers.map(p => `
    <div class="captain-card ${captainId === p._id ? 'is-captain' : ''} ${viceCaptainId === p._id ? 'is-vc' : ''}"
         onclick="selectCaptainOrVC('${p._id}')">
      ${captainId === p._id ? '<span class="captain-badge cap-c">C</span>' : ''}
      ${viceCaptainId === p._id ? '<span class="captain-badge cap-vc">VC</span>' : ''}
      <div class="player-name">${p.name}</div>
      <div class="player-meta">
        <span>${p.team}</span>
        <span>${roleLabels[p.role] || p.role}</span>
        <span>🪙${p.creditValue}</span>
      </div>
    </div>
  `).join('');
};

const selectCaptainOrVC = (playerId) => {
  if (!captainId) {
    captainId = playerId;
  } else if (!viceCaptainId && playerId !== captainId) {
    viceCaptainId = playerId;
  } else if (playerId === captainId) {
    captainId = viceCaptainId;
    viceCaptainId = null;
  } else if (playerId === viceCaptainId) {
    viceCaptainId = null;
  } else {
    viceCaptainId = playerId;
  }

  renderCaptainCards();
  updateCaptainDisplay();
  document.getElementById('join-btn').disabled = !(captainId && viceCaptainId);
};

const updateCaptainDisplay = () => {
  const cap = captainId ? selectedPlayers.find(p => p._id === captainId) : null;
  const vc = viceCaptainId ? selectedPlayers.find(p => p._id === viceCaptainId) : null;

  document.getElementById('captain-name').textContent = cap ? cap.name : 'Tap a player to set Captain';
  document.getElementById('vc-name').textContent = vc ? vc.name : 'Tap another player for Vice Captain';

  document.getElementById('captain-display').style.borderColor = cap ? 'var(--accent)' : 'var(--border)';
  document.getElementById('vc-display').style.borderColor = vc ? 'var(--secondary)' : 'var(--border)';
};

const submitTeam = async () => {
  if (!captainId || !viceCaptainId) return showToast('Select captain and vice captain', 'error');

  try {
    document.getElementById('join-btn').disabled = true;
    document.getElementById('join-btn').textContent = 'Joining...';

    const data = await api.post(`/contests/${currentContest._id}/join`, {
      playerIds: selectedPlayers.map(p => p._id),
      captainId,
      viceCaptainId,
      teamName: `${currentUser.username}'s Team`
    });

    currentUser.coinBalance = data.newCoinBalance;
    updateNavUser();

    showToast(`🎉 Joined successfully! Coins deducted: ${currentContest.entryFee}`, 'success');

    setTimeout(() => {
      showMyTeams();
    }, 1500);
  } catch (err) {
    document.getElementById('join-btn').disabled = false;
    document.getElementById('join-btn').textContent = 'Join Contest';
    showToast(err.message, 'error');
  }
};

// ===================== MY TEAMS =====================
const showMyTeams = async () => {
  showView('view-my-teams');
  setActiveNav('nav-myteams');

  try {
    const data = await api.get('/teams/my');
    renderMyTeams(data.teams);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const renderMyTeams = (teams) => {
  const container = document.getElementById('my-teams-list');

  if (!teams.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">👕</div>
        <h3>No teams yet</h3>
        <p>Join a contest to create your first fantasy team!</p>
        <button class="btn btn-primary" style="margin-top:16px" onclick="showMatches()">Browse Matches</button>
      </div>`;
    return;
  }

  container.innerHTML = teams.map(t => {
    const rankDisplay = t.rank ? `#${t.rank}` : '-';
    const prizeDisplay = t.prizeWon > 0 ? `🪙 +${formatCoins(t.prizeWon)}` : '';

    return `
      <div class="team-card" onclick="showTeamDetail('${t._id}')">
        <div class="team-card-header">
          <div>
            <div class="team-match-name">${t.matchId?.title || 'Match'}</div>
            <div class="team-name-text">${t.contestId?.name || 'Contest'} • ${t.teamName}</div>
          </div>
          <div class="team-points">
            <div class="team-points-value">${t.totalPoints || '-'}</div>
            <div class="team-points-label">Points</div>
          </div>
        </div>
        <div class="team-card-stats">
          <span>👑 C: <strong>${t.captain?.name || '-'}</strong></span>
          <span>⭐ VC: <strong>${t.viceCaptain?.name || '-'}</strong></span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">
          <div style="font-size:13px;color:var(--text-muted)">
            Rank: <strong class="rank-badge ${t.rank <= 3 ? `rank-${t.rank}` : ''}">${rankDisplay}</strong>
          </div>
          <div class="prize-won">${prizeDisplay}</div>
          <span class="status-badge status-${t.status}">${t.status}</span>
        </div>
        ${t.status === 'completed' ? `
          <button class="btn btn-outline btn-sm" style="margin-top:12px;width:100%"
            onclick="event.stopPropagation();showLeaderboard('${t.contestId?._id}')">
            View Leaderboard
          </button>` : ''}
      </div>
    `;
  }).join('');
};

const showTeamDetail = async (teamId) => {
  showView('view-team-detail');

  try {
    const data = await api.get(`/teams/${teamId}`);
    const t = data.team;
    const captainIdStr = t.captain?._id || t.captain;
    const vcIdStr = t.viceCaptain?._id || t.viceCaptain;

    document.getElementById('team-detail-content').innerHTML = `
      <div style="margin-bottom:16px">
        <h2>${t.teamName}</h2>
        <p style="color:var(--text-muted);font-size:14px">${t.matchId?.title} • ${t.contestId?.name}</p>
      </div>
      <div class="wallet-summary" style="margin-bottom:24px">
        <div class="wallet-stat-card">
          <div class="wallet-stat-label">Total Points</div>
          <div class="wallet-stat-value" style="color:var(--primary)">${t.totalPoints || '-'}</div>
        </div>
        <div class="wallet-stat-card">
          <div class="wallet-stat-label">Rank</div>
          <div class="wallet-stat-value">${t.rank ? `#${t.rank}` : '-'}</div>
        </div>
        <div class="wallet-stat-card">
          <div class="wallet-stat-label">Prize Won</div>
          <div class="wallet-stat-value balance-value">${t.prizeWon > 0 ? `🪙 ${formatCoins(t.prizeWon)}` : '-'}</div>
        </div>
        <div class="wallet-stat-card">
          <div class="wallet-stat-label">Entry Fee</div>
          <div class="wallet-stat-value" style="color:var(--danger)">🪙 ${t.contestId?.entryFee || 0}</div>
        </div>
      </div>
      <div class="leaderboard-table">
        <div class="lb-row header">
          <span>Role</span>
          <span>Player</span>
          <span>Team</span>
          <span>Credits</span>
          <span>Points</span>
        </div>
        ${t.players.map(p => {
          const isC = p._id === (captainIdStr?._id || captainIdStr);
          const isVC = p._id === (vcIdStr?._id || vcIdStr);
          return `
            <div class="lb-row">
              <span style="font-size:11px;font-weight:700;color:var(--text-muted)">${roleLabels[p.role] || p.role}</span>
              <span>
                ${p.name}
                ${isC ? '<span class="captain-badge cap-c" style="position:static;display:inline;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:6px">C</span>' : ''}
                ${isVC ? '<span class="captain-badge cap-vc" style="position:static;display:inline;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:6px">VC</span>' : ''}
              </span>
              <span style="color:var(--text-muted)">${p.team}</span>
              <span style="color:var(--coin)">🪙${p.creditValue}</span>
              <span style="color:var(--primary);font-weight:700">${p.fantasyPoints || 0}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ===================== LEADERBOARD =====================
const showLeaderboard = async (contestId) => {
  currentLeaderboardContestId = contestId;
  showView('view-leaderboard');
  setActiveNav('nav-leaderboard');

  try {
    const data = await api.get(`/leaderboard/${contestId}`);
    const lb = data.leaderboard;

    const rankIcon = (r) => r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : `#${r}`;

    document.getElementById('leaderboard-list').innerHTML = `
      <div class="leaderboard-table">
        <div class="lb-row header">
          <span>Rank</span>
          <span>Player</span>
          <span>Points</span>
          <span>Prize</span>
          <span>Captain</span>
        </div>
        ${lb.map(row => `
          <div class="lb-row ${row.isCurrentUser ? 'current-user' : ''}">
            <div class="lb-rank">${rankIcon(row.rank)}</div>
            <div>
              <div class="lb-username">${row.username} ${row.isCurrentUser ? '<span style="color:var(--primary);font-size:11px">(You)</span>' : ''}</div>
              <div style="font-size:12px;color:var(--text-muted)">${row.teamName}</div>
            </div>
            <div class="lb-points">${row.totalPoints}</div>
            <div class="lb-prize">${row.prizeWon > 0 ? `🪙 ${formatCoins(row.prizeWon)}` : '-'}</div>
            <div style="font-size:13px">👑 ${row.captain || '-'}</div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const showGlobalLeaderboard = async () => {
  showView('view-global-leaderboard');
  setActiveNav('nav-leaderboard');

  try {
    const data = await api.get('/leaderboard/global');
    const lb = data.leaderboard;

    const rankIcon = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;

    document.getElementById('global-leaderboard-list').innerHTML = `
      <div class="leaderboard-table">
        <div class="lb-row header">
          <span>Rank</span>
          <span>Player</span>
          <span>Contests</span>
          <span>Won</span>
          <span>Total Winnings</span>
        </div>
        ${lb.map((u, i) => `
          <div class="lb-row ${u._id === currentUser?._id ? 'current-user' : ''}">
            <div class="lb-rank">${rankIcon(i)}</div>
            <div class="lb-username">
              ${u.username}
              ${u._id === currentUser?._id ? '<span style="color:var(--primary);font-size:11px">(You)</span>' : ''}
            </div>
            <div style="color:var(--text-muted)">${u.contestsJoined}</div>
            <div style="color:var(--secondary)">${u.contestsWon}</div>
            <div class="lb-prize">🪙 ${formatCoins(u.totalWinnings)}</div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ===================== WALLET =====================
const showWallet = async () => {
  showView('view-wallet');
  setActiveNav('nav-wallet');

  try {
    await refreshBalance();
    const [balData, txData] = await Promise.all([
      api.get('/wallet/balance'),
      api.get('/wallet/transactions')
    ]);

    document.getElementById('wallet-summary').innerHTML = `
      <div class="wallet-stat-card">
        <div class="wallet-stat-label">🪙 Current Balance</div>
        <div class="wallet-stat-value balance-value">${formatCoins(balData.coinBalance)}</div>
      </div>
      <div class="wallet-stat-card">
        <div class="wallet-stat-label">🏆 Total Winnings</div>
        <div class="wallet-stat-value winnings-value">${formatCoins(balData.totalWinnings)}</div>
      </div>
      <div class="wallet-stat-card">
        <div class="wallet-stat-label">🎯 Contests Joined</div>
        <div class="wallet-stat-value">${balData.contestsJoined}</div>
      </div>
      <div class="wallet-stat-card">
        <div class="wallet-stat-label">🎉 Contests Won</div>
        <div class="wallet-stat-value">${balData.contestsWon}</div>
      </div>
    `;

    const txIcons = {
      signup_bonus: '🎁',
      contest_entry: '🎮',
      prize_win: '🏆',
      refund: '↩️',
      admin_credit: '⚙️'
    };

    document.getElementById('transactions-list').innerHTML = txData.transactions.length
      ? txData.transactions.map(tx => `
          <div class="transaction-item">
            <div class="tx-left">
              <div class="tx-icon ${tx.type}">${txIcons[tx.reason] || '🪙'}</div>
              <div>
                <div class="tx-desc">${tx.description || tx.reason.replace(/_/g, ' ')}</div>
                <div class="tx-date">${formatDate(tx.createdAt)}</div>
              </div>
            </div>
            <div>
              <div class="tx-amount ${tx.type}">${tx.type === 'credit' ? '+' : '-'}🪙${formatCoins(tx.amount)}</div>
              <div style="font-size:11px;color:var(--text-muted);text-align:right">Balance: 🪙${formatCoins(tx.balanceAfter)}</div>
            </div>
          </div>
        `).join('')
      : `<div class="empty-state"><div class="empty-icon">📋</div><h3>No transactions yet</h3></div>`;
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ===================== TOAST =====================
let toastTimeout;
const showToast = (message, type = 'info') => {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3500);
};
