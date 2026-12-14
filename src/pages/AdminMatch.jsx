import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

const getBirthYearTwoDigits = (age) => {
  if (!age) return null;
  const currentYear = new Date().getFullYear();
  const birthYear = currentYear - parseInt(age, 10) + 1;
  return birthYear % 100;
};

const checkBirthYearMatch = (idealText, targetAge) => {
  if (!idealText || !targetAge) return { matched: true, reason: '연령 무관' };
  const targetTwoDigits = getBirthYearTwoDigits(targetAge);
  const fullBirthYear = new Date().getFullYear() - parseInt(targetAge, 10) + 1;

  const numbers = idealText.match(/\d{2,4}/g);
  if (!numbers || numbers.length === 0) return { matched: true, reason: '연령 조건 유연' };

  const normalizedYears = numbers.map((n) => {
    const num = parseInt(n, 10);
    if (num > 1900) return num;
    return num <= 30 ? 2000 + num : 1900 + num;
  });

  if (normalizedYears.length >= 2) {
    const minY = Math.min(...normalizedYears);
    const maxY = Math.max(...normalizedYears);
    const isOk = fullBirthYear >= minY && fullBirthYear <= maxY;
    return {
      matched: isOk,
      reason: isOk ? `희망 연령대 일치 (${targetTwoDigits}년생)` : `연령 범위 외 (${targetTwoDigits}년생)`,
    };
  } else {
    const diff = Math.abs(fullBirthYear - normalizedYears[0]);
    return {
      matched: diff <= 4,
      reason: diff <= 4 ? `희망 연령 인접 (${targetTwoDigits}년생)` : `연령 차이 있음 (${targetTwoDigits}년생)`,
    };
  }
};

const paceToSeconds = (paceStr) => {
  if (!paceStr) return 330;
  const nums = paceStr.match(/\d+/g);
  if (!nums || nums.length === 0) return 330;
  const min = parseInt(nums[0], 10);
  const sec = nums[1] ? parseInt(nums[1], 10) : 0;
  return min * 60 + sec;
};

const calculateCompatibility = (userA, userB) => {
  let score = 40;
  const matchPoints = [];
  const mismatchPoints = [];

  const aWantsBYear = checkBirthYearMatch(userA.ideal_birth_year, userB.age);
  const bWantsAYear = checkBirthYearMatch(userB.ideal_birth_year, userA.age);
  if (aWantsBYear.matched) {
    score += 10;
    matchPoints.push(`상대 연령 적합 (${bWantsAYear.matched ? '쌍방' : '단방향'})`);
  } else {
    mismatchPoints.push(aWantsBYear.reason);
  }
  if (bWantsAYear.matched) score += 10;

  const aIdealPers = userA.ideal_personality || [];
  const bActualPers = userB.personality || [];
  const bIdealPers = userB.ideal_personality || [];
  const aActualPers = userA.personality || [];

  const commonAtoB = aIdealPers.filter((p) => bActualPers.includes(p));
  const commonBtoA = bIdealPers.filter((p) => aActualPers.includes(p));

  if (commonAtoB.length > 0) {
    score += Math.min(10, commonAtoB.length * 4);
    matchPoints.push(`희망 성격 일치 (#${commonAtoB.join(', #')})`);
  }
  if (commonBtoA.length > 0) {
    score += Math.min(10, commonBtoA.length * 4);
  }

  if (userA.ideal_mbti && userB.mbti) {
    if (userA.ideal_mbti.includes('무관') || userA.ideal_mbti.toUpperCase().includes(userB.mbti.toUpperCase())) {
      score += 5;
      matchPoints.push(`희망 MBTI 부합 (${userB.mbti})`);
    }
  } else {
    score += 3;
  }
  if (userB.ideal_mbti && userA.mbti) {
    if (userB.ideal_mbti.includes('무관') || userB.ideal_mbti.toUpperCase().includes(userA.mbti.toUpperCase())) {
      score += 5;
    }
  } else {
    score += 2;
  }

  const aRegionTokens = (userA.ideal_region || userA.region || '').split(/[\s,·]+/).filter(Boolean);
  const bRegionStr = `${userB.region || ''} ${userB.course || ''}`;
  const regionHit = aRegionTokens.some((token) => token.length >= 2 && bRegionStr.includes(token));
  if (regionHit) {
    score += 5;
    matchPoints.push(`활동 지역/코스 인접 (${userB.region})`);
  }

  const paceDiff = Math.abs(paceToSeconds(userA.pace) - paceToSeconds(userB.pace));
  if (paceDiff <= 50) {
    score += 5;
    matchPoints.push(`페이스 호흡 적합 (${userB.pace})`);
  } else {
    mismatchPoints.push(`페이스 차이 있음 (${userA.pace} vs ${userB.pace})`);
  }

  return {
    percentage: Math.min(99, Math.max(35, score)),
    matchPoints,
    mismatchPoints,
  };
};

// Private 버킷에서도 사진 썸네일이 즉시 로드되도록 Signed URL 발급
const getSignedPhotoUrl = async (rawUrl) => {
  if (!rawUrl) return '';
  if (rawUrl.includes('token=')) return rawUrl;
  const parts = rawUrl.split('/runner-photos/');
  if (parts.length < 2) return rawUrl;

  const fileName = decodeURIComponent(parts[1].split('?')[0]);
  const { data, error } = await supabase.storage
    .from('runner-photos')
    .createSignedUrl(fileName, 3600);

  return !error && data ? data.signedUrl : rawUrl;
};

export default function AdminMatch() {
  const navigate = useNavigate();

  // Supabase Auth 세션 상태
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // 메인 탭: 'PROFILES' (회원 관리) | 'HISTORY' (주선 이력 관리)
  const [activeView, setActiveView] = useState('PROFILES');

  const [profiles, setProfiles] = useState([]);
  const [matchHistory, setMatchHistory] = useState([]);
  const [memoDrafts, setMemoDrafts] = useState({});
  const [historyMemoDrafts, setHistoryMemoDrafts] = useState({});

  const [genderTab, setGenderTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [analyzingRunner, setAnalyzingRunner] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: emailInput.trim(),
      password: passwordInput,
    });
    setLoginSubmitting(false);

    if (error) {
      alert(`로그인 실패: ${error.message}`);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setProfiles([]);
    setMatchHistory([]);
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [profRes, histRes] = await Promise.all([
        supabase.from('runner_profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('match_history').select('*').order('created_at', { ascending: false }),
      ]);

      if (!profRes.error && profRes.data) {
        const profilesWithSignedPhotos = await Promise.all(
          profRes.data.map(async (p) => ({
            ...p,
            image_url: await getSignedPhotoUrl(p.image_url),
            image_url_2: await getSignedPhotoUrl(p.image_url_2),
          }))
        );
        setProfiles(profilesWithSignedPhotos);

        const initialMemos = {};
        profilesWithSignedPhotos.forEach((p) => {
          initialMemos[p.id] = p.admin_memo || '';
        });
        setMemoDrafts(initialMemos);
      }

      if (!histRes.error && histRes.data) {
        setMatchHistory(histRes.data);
        const initialHistMemos = {};
        histRes.data.forEach((h) => {
          initialHistMemos[h.id] = h.memo || '';
        });
        setHistoryMemoDrafts(initialHistMemos);
      }
    } catch (err) {
      console.error('데이터 동기화 오류:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      fetchAllData();
    }
  }, [session]);

  const updateMatchStatus = async (id, newStatus) => {
    const { error } = await supabase
      .from('runner_profiles')
      .update({ match_status: newStatus })
      .eq('id', id);

    if (!error) {
      setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, match_status: newStatus } : p)));
    }
  };

  const saveRunnerMemo = async (id) => {
    const memoText = memoDrafts[id] || '';
    const { error } = await supabase
      .from('runner_profiles')
      .update({ admin_memo: memoText })
      .eq('id', id);

    if (!error) {
      setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, admin_memo: memoText } : p)));
      alert('회원 메모가 저장되었습니다.');
    } else {
      alert('메모 저장 중 오류가 발생했습니다.');
    }
  };

  const toggleProfileVerify = async (id, currentStatus) => {
    const { error } = await supabase
      .from('runner_profiles')
      .update({ verified: !currentStatus })
      .eq('id', id);

    if (!error) {
      setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, verified: !currentStatus } : p)));
    }
  };

  const deleteProfile = async (id, nickname) => {
    if (!window.confirm(`'${nickname}'님의 신청 프로필과 관련 주선 이력을 삭제하시겠습니까?`)) return;
    const { error } = await supabase.from('runner_profiles').delete().eq('id', id);
    if (!error) {
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      setMatchHistory((prev) => prev.filter((h) => h.sender_id !== id && h.receiver_id !== id));
    }
  };

  const copyToClipboard = (label, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    alert(`${label} 복사 완료: ${text}`);
  };

  const getExistingMatchRecord = (idA, idB) => {
    return matchHistory.find(
      (h) =>
        (h.sender_id === idA && h.receiver_id === idB) ||
        (h.sender_id === idB && h.receiver_id === idA)
    );
  };

  const copyAndRecordMatch = async (target, partner) => {
    const text =
      `[PACE MATE 매칭 프로필 안내]\n\n` +
      `• 회원번호: #${partner.member_code || '0000'}\n` +
      `• 닉네임/나이: ${partner.nickname || partner.name} (${partner.age}세)\n` +
      `• 거주/코스: ${partner.region} / ${partner.course}\n` +
      `• 러닝스펙: 평균 페이스 ${partner.pace} · 주 ${partner.weekly_km}km\n` +
      `• MBTI/성격: ${partner.mbti} (${(partner.personality || []).join(', ')})\n` +
      `• 기본정보: ${partner.religion || '무교'} · ${partner.smoking || '비흡연'} · 문신 ${partner.tattoo || '없음'}\n` +
      `• 자기소개: ${partner.bio}\n\n` +
      `사진 확인 후 만남 의사를 회신해 주시면 연결 도와드리겠습니다!`;

    navigator.clipboard.writeText(text);

    const existing = getExistingMatchRecord(target.id, partner.id);
    if (existing) {
      alert(`소개글이 복사되었습니다. (참고: 이미 주선 이력에 등록된 커플입니다.)`);
      return;
    }

    const { data, error } = await supabase
      .from('match_history')
      .insert([
        {
          sender_id: target.id,
          receiver_id: partner.id,
          sender_code: target.member_code || '0000',
          receiver_code: partner.member_code || '0000',
          status: '프로필전달완료',
          memo: `#${target.member_code}에게 #${partner.member_code} 프로필 전달`,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      setMatchHistory((prev) => [data, ...prev]);
      setHistoryMemoDrafts((prev) => ({ ...prev, [data.id]: data.memo || '' }));
      if (target.match_status === '심사/매칭대기') {
        updateMatchStatus(target.id, '프로필전달완료');
      }
      alert(
        `#${target.member_code} ${target.nickname}님께 보낼 소개글이 복사되었고, 주선 이력에 자동 기록되었습니다!`
      );
    } else {
      alert('소개글은 복사되었으나 주선 이력 DB 저장에 실패했습니다.');
    }
  };

  const updateHistoryStatus = async (historyId, newStatus) => {
    const { error } = await supabase
      .from('match_history')
      .update({ status: newStatus })
      .eq('id', historyId);

    if (!error) {
      setMatchHistory((prev) => prev.map((h) => (h.id === historyId ? { ...h, status: newStatus } : h)));
    }
  };

  const saveHistoryMemo = async (historyId) => {
    const memoText = historyMemoDrafts[historyId] || '';
    const { error } = await supabase
      .from('match_history')
      .update({ memo: memoText })
      .eq('id', historyId);

    if (!error) {
      setMatchHistory((prev) => prev.map((h) => (h.id === historyId ? { ...h, memo: memoText } : h)));
      alert('주선 메모가 저장되었습니다.');
    }
  };

  const deleteHistoryItem = async (historyId) => {
    if (!window.confirm('이 주선 이력을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('match_history').delete().eq('id', historyId);
    if (!error) {
      setMatchHistory((prev) => prev.filter((h) => h.id !== historyId));
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-xs text-neutral-500">
        보안 세션 확인 중...
      </div>
    );
  }

  // Supabase Auth 관리자 로그인 화면
  if (!session) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <form onSubmit={handleLogin} className="w-full bg-white border border-[#E6E4DD] rounded-2xl p-6 space-y-4 shadow-sm">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#E05A47] uppercase">
              PACE MATE SECURE ADMIN
            </span>
            <h1 className="text-lg font-bold text-[#18181B] mt-0.5">매니저 인증 로그인</h1>
            <p className="text-[11px] text-[#71717A] mt-1">
              회원 사진 및 연락처 열람을 위해 관리자 계정으로 로그인해 주세요.
            </p>
          </div>
          <div className="space-y-2.5">
            <input
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="관리자 이메일"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full border border-[#D4D4D8] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#18181B]"
              />
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                placeholder="비밀번호"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full border border-[#D4D4D8] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#18181B]"
              />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 py-3 border border-[#E6E4DD] text-[#52525B] text-xs font-bold rounded-xl"
            >
              홈으로
            </button>
            <button
              type="submit"
              disabled={loginSubmitting}
              className="flex-1 py-3 bg-[#18181B] text-white text-xs font-bold rounded-xl hover:bg-neutral-800"
            >
              {loginSubmitting ? '인증 중...' : '로그인'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const cleanQuery = searchQuery.replace(/^#/, '').trim().toLowerCase();
  const filteredProfiles = profiles.filter((p) => {
    const matchesGender = genderTab === 'ALL' || p.gender === genderTab;
    if (!matchesGender) return false;
    if (!cleanQuery) return true;

    const codeStr = (p.member_code || '').toLowerCase();
    const nameStr = (p.nickname || p.name || '').toLowerCase();
    const phoneStr = (p.phone || '').replace(/-/g, '');
    const regionStr = (p.region || '').toLowerCase();

    return (
      codeStr.includes(cleanQuery) ||
      nameStr.includes(cleanQuery) ||
      phoneStr.includes(cleanQuery.replace(/-/g, '')) ||
      regionStr.includes(cleanQuery)
    );
  });

  const maleCount = profiles.filter((p) => p.gender === '남성').length;
  const femaleCount = profiles.filter((p) => p.gender === '여성').length;

  const candidateMatches = analyzingRunner
    ? profiles
        .filter((p) => p.id !== analyzingRunner.id && p.gender !== analyzingRunner.gender)
        .map((partner) => ({
          partner,
          analysis: calculateCompatibility(analyzingRunner, partner),
          existingRecord: getExistingMatchRecord(analyzingRunner.id, partner.id),
        }))
        .sort((a, b) => b.analysis.percentage - a.analysis.percentage)
    : [];

  return (
    <div className="max-w-2xl mx-auto bg-[#FAF9F6] min-h-screen text-[#18181B] pb-24 border-x border-[#E6E4DD]">
      
      {/* 상단 관리자 헤더 */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#E6E4DD] px-5 pt-4 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="text-xs font-semibold text-[#71717A] hover:text-[#18181B]">
              ← 홈
            </button>
            <h1 className="text-base font-bold tracking-tight text-[#18181B]">
              PACE MATE 매니저
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchAllData}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#E6E4DD] hover:bg-[#FAF9F6]"
            >
              {loading ? '동기화 중...' : '새로고침'}
            </button>
            <button
              onClick={handleLogout}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-neutral-100 text-[#52525B] hover:bg-neutral-200"
            >
              로그아웃
            </button>
          </div>
        </div>

        {/* 메인 뷰 전환 탭: 회원 관리 vs 주선 이력 */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#FAF9F6] p-1 rounded-xl border border-[#E6E4DD]">
          <button
            onClick={() => setActiveView('PROFILES')}
            className={`py-2 rounded-lg text-xs font-bold transition-colors ${
              activeView === 'PROFILES'
                ? 'bg-[#18181B] text-white shadow-sm'
                : 'text-[#71717A] hover:text-[#18181B]'
            }`}
          >
            신청 회원 관리 ({profiles.length})
          </button>
          <button
            onClick={() => setActiveView('HISTORY')}
            className={`py-2 rounded-lg text-xs font-bold transition-colors ${
              activeView === 'HISTORY'
                ? 'bg-[#18181B] text-white shadow-sm'
                : 'text-[#71717A] hover:text-[#18181B]'
            }`}
          >
            주선 이력 · 성사 기록 ({matchHistory.length})
          </button>
        </div>

        {activeView === 'PROFILES' && (
          <>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="회원번호(예: 3312), 닉네임, 휴대폰 번호 즉시 검색..."
                className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:bg-white focus:border-[#18181B] rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-medium outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#18181B] text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex gap-1.5">
                {[
                  { key: 'ALL', label: `전체 (${profiles.length})` },
                  { key: '남성', label: `남성 (${maleCount})` },
                  { key: '여성', label: `여성 (${femaleCount})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setGenderTab(tab.key)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                      genderTab === tab.key
                        ? 'bg-[#18181B] text-white'
                        : 'bg-[#FAF9F6] border border-[#E6E4DD] text-[#52525B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {searchQuery && (
                <span className="text-[11px] font-semibold text-[#71717A]">
                  검색결과 {filteredProfiles.length}건
                </span>
              )}
            </div>
          </>
        )}
      </header>

      {/* ================================================================= */}
      {/* VIEW 1: 신청 회원 관리 리스트                                      */}
      {/* ================================================================= */}
      {activeView === 'PROFILES' && (
        <main className="p-5 space-y-5">
          {filteredProfiles.length === 0 ? (
            <div className="text-center py-16 bg-white border border-[#E6E4DD] rounded-2xl text-xs text-[#71717A]">
              일치하는 회원이 없습니다.
            </div>
          ) : (
            filteredProfiles.map((prof) => {
              const currentStatus = prof.match_status || '심사/매칭대기';
              const sentCount = matchHistory.filter(
                (h) => h.sender_id === prof.id || h.receiver_id === prof.id
              ).length;

              const bestPartner = profiles
                .filter((other) => other.id !== prof.id && other.gender !== prof.gender)
                .map((other) => calculateCompatibility(prof, other).percentage)
                .sort((a, b) => b - a)[0];

              return (
                <div key={prof.id} className="bg-white border border-[#E6E4DD] rounded-2xl p-5 space-y-4 shadow-sm">
                  
                  {/* 상단 배지 바 */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => copyToClipboard('회원번호', `#${prof.member_code || '0000'}`)}
                        className="text-xs font-mono font-black bg-[#18181B] text-white px-2.5 py-0.5 rounded hover:bg-neutral-700"
                      >
                        #{prof.member_code || '0000'}
                      </button>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        prof.gender === '여성' ? 'bg-rose-50 text-rose-700' : 'bg-sky-50 text-sky-700'
                      }`}>
                        {prof.gender}
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        currentStatus === '매칭성사'
                          ? 'bg-emerald-100 text-emerald-800'
                          : currentStatus === '프로필전달완료'
                          ? 'bg-sky-100 text-sky-800'
                          : currentStatus === '휴면/중단'
                          ? 'bg-neutral-200 text-neutral-600'
                          : 'bg-[#FAF9F6] border border-[#E6E4DD] text-[#52525B]'
                      }`}>
                        {currentStatus}
                      </span>
                      {sentCount > 0 && (
                        <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded">
                          주선 {sentCount}회
                        </span>
                      )}
                    </div>

                    {bestPartner !== undefined && (
                      <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        최고 적합도 {bestPartner}%
                      </span>
                    )}
                  </div>

                  {/* 사진 썸네일 & 기본 정보 */}
                  <div className="flex items-start gap-3.5">
                    <div className="flex gap-1.5 shrink-0">
                      {prof.image_url && (
                        <a href={prof.image_url} target="_blank" rel="noopener noreferrer">
                          <img
                            src={prof.image_url}
                            alt="메인 사진"
                            className="w-20 h-24 rounded-xl object-cover border border-[#E6E4DD] bg-[#FAF9F6]"
                          />
                        </a>
                      )}
                      {prof.image_url_2 && (
                        <a href={prof.image_url_2} target="_blank" rel="noopener noreferrer">
                          <img
                            src={prof.image_url_2}
                            alt="서브 사진"
                            className="w-20 h-24 rounded-xl object-cover border border-[#E6E4DD] bg-[#FAF9F6]"
                          />
                        </a>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base text-[#18181B]">
                        {prof.nickname || prof.name}, {prof.age}세
                      </h3>
                      <p className="text-xs text-[#71717A] mt-0.5">
                        {prof.region} · {prof.course}
                      </p>
                      <p className="text-xs font-mono font-semibold text-[#18181B] mt-1">
                        페이스 {prof.pace} · 주 {prof.weekly_km}km · {prof.mbti}
                      </p>
                      <p className="text-[11px] text-[#71717A] mt-1">
                        {prof.religion || '무교'} · {prof.smoking || '비흡연'} · 문신 {prof.tattoo || '없음'}
                      </p>
                      {prof.avoid_affiliation && (
                        <p className="text-[11px] font-bold text-rose-600 mt-1">
                          지인 회피 희망: {prof.avoid_affiliation}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 연락처 복사 박스 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center justify-between bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl px-3.5 py-2.5">
                      <div>
                        <span className="text-[10px] font-semibold text-[#71717A] block">휴대폰 번호</span>
                        <span className="text-sm font-mono font-bold text-[#18181B]">{prof.phone || '미입력'}</span>
                      </div>
                      {prof.phone && (
                        <button
                          onClick={() => copyToClipboard('휴대폰 번호', prof.phone)}
                          className="text-xs font-bold bg-[#18181B] text-white px-2.5 py-1.5 rounded-lg"
                        >
                          번호 복사
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between bg-[#FEE500]/25 border border-[#FEE500] rounded-xl px-3.5 py-2.5">
                      <div className="truncate pr-2">
                        <span className="text-[10px] font-semibold text-[#52525B] block">카카오톡 ID</span>
                        <span className="text-sm font-mono font-bold text-[#18181B]">{prof.kakao_id || '미입력'}</span>
                      </div>
                      {prof.kakao_id && (
                        <button
                          onClick={() => copyToClipboard('카카오톡 ID', prof.kakao_id)}
                          className="text-xs font-bold bg-[#18181B] text-white px-2.5 py-1.5 rounded-lg shrink-0"
                        >
                          ID 복사
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 성격 & 자기소개 */}
                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap gap-1">
                      {(prof.personality || []).map((p, i) => (
                        <span key={i} className="bg-[#FAF9F6] border border-[#E6E4DD] text-[#27272A] font-semibold px-2 py-0.5 rounded">
                          #{p}
                        </span>
                      ))}
                    </div>
                    <p className="text-[#27272A] leading-relaxed bg-[#FAF9F6] p-3 rounded-xl border border-[#E6E4DD]">
                      {prof.bio}
                    </p>
                  </div>

                  {/* 희망 파트너 조건 */}
                  <div className="bg-[#18181B] text-white rounded-2xl p-4 space-y-2.5">
                    <span className="text-[10px] font-bold tracking-wider text-neutral-400 uppercase block">
                      원하는 파트너 희망 사항
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-neutral-400 text-[10px] block">희망 출생연도</span>
                        <span className="font-semibold">{prof.ideal_birth_year || '무관'}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400 text-[10px] block">희망 MBTI</span>
                        <span className="font-semibold">{prof.ideal_mbti || '무관'}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400 text-[10px] block">희망 직업</span>
                        <span className="font-semibold">{prof.ideal_job || '무관'}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400 text-[10px] block">희망 지역</span>
                        <span className="font-semibold">{prof.ideal_region || '무관'}</span>
                      </div>
                    </div>
                    {prof.ideal_description && (
                      <p className="text-xs text-neutral-300 leading-relaxed pt-2 border-t border-white/10">
                        "{prof.ideal_description}"
                      </p>
                    )}
                  </div>

                  {/* 매니저 전용 비공개 메모 입력칸 */}
                  <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-amber-900">매니저 전용 비공개 메모</span>
                      <button
                        onClick={() => saveRunnerMemo(prof.id)}
                        className="text-[11px] font-bold bg-amber-900 text-white px-2.5 py-1 rounded-lg hover:bg-amber-800"
                      >
                        메모 저장
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={memoDrafts[prof.id] ?? ''}
                      onChange={(e) => setMemoDrafts((prev) => ({ ...prev, [prof.id]: e.target.value }))}
                      placeholder="특이사항, 통화/카톡 상담 내용, 선호 스타일 등을 기록하세요..."
                      className="w-full bg-white border border-amber-200 rounded-lg p-2 text-xs text-[#18181B] focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  {/* 적합 상대 분석 버튼 */}
                  <button
                    onClick={() => setAnalyzingRunner(prof)}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors"
                  >
                    #{prof.member_code || '0000'} {prof.nickname}님 적합 파트너 분석 및 주선하기
                  </button>

                  {/* 하단 상태 변경 바 */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F4F4F5]">
                    <div className="flex flex-wrap gap-1">
                      {['심사/매칭대기', '프로필전달완료', '매칭성사', '휴면/중단'].map((st) => (
                        <button
                          key={st}
                          onClick={() => updateMatchStatus(prof.id, st)}
                          className={`text-[10px] px-2 py-1 rounded border transition-colors ${
                            currentStatus === st
                              ? 'bg-[#18181B] text-white border-[#18181B] font-bold'
                              : 'bg-white text-[#71717A] border-[#E6E4DD]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleProfileVerify(prof.id, prof.verified)}
                        className={`text-[10px] font-semibold px-2 py-1 rounded border ${
                          prof.verified ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'text-[#A1A1AA] border-[#E6E4DD]'
                        }`}
                      >
                        {prof.verified ? 'GPS인증됨' : '인증부여'}
                      </button>
                      <button
                        onClick={() => deleteProfile(prof.id, prof.nickname || prof.name)}
                        className="text-[10px] font-semibold text-rose-600 hover:underline"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </main>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: 주선 이력 · 성사 기록 관리                                 */}
      {/* ================================================================= */}
      {activeView === 'HISTORY' && (
        <main className="p-5 space-y-4">
          {matchHistory.length === 0 ? (
            <div className="text-center py-16 bg-white border border-[#E6E4DD] rounded-2xl text-xs text-[#71717A]">
              아직 기록된 주선 이력이 없습니다.<br />
              회원 카드에서 [적합 파트너 분석 및 주선하기]를 누르면 자동 기록됩니다.
            </div>
          ) : (
            matchHistory.map((item) => {
              const sender = profiles.find((p) => p.id === item.sender_id);
              const receiver = profiles.find((p) => p.id === item.receiver_id);
              const dateStr = new Date(item.created_at).toLocaleDateString('ko-KR', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div key={item.id} className="bg-white border border-[#E6E4DD] rounded-2xl p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="font-mono bg-[#18181B] text-white px-2 py-0.5 rounded">
                        #{item.sender_code} {sender ? sender.nickname : ''}
                      </span>
                      <span className="text-[#71717A]">→</span>
                      <span className="font-mono bg-[#E05A47] text-white px-2 py-0.5 rounded">
                        #{item.receiver_code} {receiver ? receiver.nickname : ''}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[#71717A]">{dateStr}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['프로필전달완료', '상호수락', '거절/보류', '만남성사'].map((st) => (
                      <button
                        key={st}
                        onClick={() => updateHistoryStatus(item.id, st)}
                        className={`text-[11px] px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                          item.status === st
                            ? st === '만남성사' || st === '상호수락'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : st === '거절/보류'
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-[#18181B] text-white border-[#18181B]'
                            : 'bg-[#FAF9F6] text-[#71717A] border-[#E6E4DD]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={historyMemoDrafts[item.id] ?? ''}
                      onChange={(e) =>
                        setHistoryMemoDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="진행 상황 메모 (예: 여성분 수락, 이번 주 토요일 한강 러닝 약속)"
                      className="flex-1 bg-[#FAF9F6] border border-[#E6E4DD] rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#18181B]"
                    />
                    <button
                      onClick={() => saveHistoryMemo(item.id)}
                      className="text-xs font-bold bg-[#18181B] text-white px-3 py-1.5 rounded-lg shrink-0"
                    >
                      저장
                    </button>
                    <button
                      onClick={() => deleteHistoryItem(item.id)}
                      className="text-[11px] text-rose-500 px-1.5 hover:underline shrink-0"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </main>
      )}

      {/* ================================================================= */}
      {/* 적합 파트너 분석 & 자동 주선 기록 모달                              */}
      {/* ================================================================= */}
      {analyzingRunner && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
            
            <div className="px-6 py-4 border-b border-[#E6E4DD] flex items-center justify-between shrink-0 bg-[#FAF9F6]">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                  MATCH ANALYZER & TRACKER
                </span>
                <h3 className="text-base font-bold text-[#18181B]">
                  #{analyzingRunner.member_code || '0000'} {analyzingRunner.nickname} ({analyzingRunner.age}세)님 맞춤 파트너
                </h3>
              </div>
              <button
                onClick={() => setAnalyzingRunner(null)}
                className="text-[#A1A1AA] hover:text-[#18181B] text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl text-xs space-y-1">
                <div className="font-bold text-[#18181B]">기준 회원의 희망 조건:</div>
                <div className="text-[#52525B]">
                  연령: {analyzingRunner.ideal_birth_year || '무관'} · MBTI: {analyzingRunner.ideal_mbti || '무관'} · 지역: {analyzingRunner.ideal_region || '무관'}
                </div>
                {analyzingRunner.avoid_affiliation && (
                  <div className="text-rose-600 font-bold">
                    지인 회피 희망 소속: {analyzingRunner.avoid_affiliation}
                  </div>
                )}
                <div className="text-[#71717A] italic">"{analyzingRunner.ideal_description}"</div>
              </div>

              {candidateMatches.length === 0 ? (
                <div className="text-center py-12 text-xs text-[#71717A]">
                  비교할 반대 성별의 등록 회원이 아직 없습니다.
                </div>
              ) : (
                candidateMatches.map(({ partner, analysis, existingRecord }) => (
                  <div
                    key={partner.id}
                    className={`border rounded-2xl p-4 space-y-3 ${
                      existingRecord
                        ? 'border-amber-300 bg-amber-50/30'
                        : 'border-[#E6E4DD] bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          {partner.image_url && (
                            <img src={partner.image_url} alt="" className="w-12 h-12 rounded-full object-cover border border-[#E6E4DD]" />
                          )}
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-mono font-black bg-[#18181B] text-white px-1.5 py-0.5 rounded">
                                #{partner.member_code || '0000'}
                              </span>
                              <span className="font-bold text-sm text-[#18181B]">
                                {partner.nickname} ({partner.age}세)
                              </span>
                              {existingRecord && (
                                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                                  이미 주선함 ({existingRecord.status})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#71717A] mt-0.5">
                              {partner.region} · {partner.pace} · {partner.mbti}
                            </div>
                            {partner.avoid_affiliation && (
                              <div className="text-[10px] text-rose-600 font-semibold mt-0.5">
                                회피 희망: {partner.avoid_affiliation}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[10px] text-[#71717A] block">쌍방 적합도</span>
                          <span className={`text-xl font-mono font-black ${
                            analysis.percentage >= 80 ? 'text-emerald-600' :
                            analysis.percentage >= 65 ? 'text-sky-600' : 'text-[#52525B]'
                          }`}>
                            {analysis.percentage}%
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-2 bg-[#F4F4F5] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            analysis.percentage >= 80 ? 'bg-emerald-500' :
                            analysis.percentage >= 65 ? 'bg-sky-500' : 'bg-neutral-500'
                          }`}
                          style={{ width: `${analysis.percentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[11px]">
                      {analysis.matchPoints.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {analysis.matchPoints.map((pt, i) => (
                            <span key={i} className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-medium">
                              ✓ {pt}
                            </span>
                          ))}
                        </div>
                      )}
                      {analysis.mismatchPoints.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {analysis.mismatchPoints.map((pt, i) => (
                            <span key={i} className="bg-[#FAF9F6] text-[#71717A] px-2 py-0.5 rounded">
                              △ {pt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => copyAndRecordMatch(analyzingRunner, partner)}
                        className={`flex-1 py-2.5 text-[11px] font-bold rounded-xl transition-colors ${
                          existingRecord
                            ? 'bg-neutral-200 text-[#52525B] hover:bg-neutral-300'
                            : 'bg-[#18181B] hover:bg-neutral-800 text-white'
                        }`}
                      >
                        {existingRecord
                          ? '소개글 다시 복사 (이력 등록됨)'
                          : `소개글 복사 + 주선 이력 자동 기록`}
                      </button>
                      {partner.phone && (
                        <button
                          onClick={() => copyToClipboard(`#${partner.member_code} 휴대폰 번호`, partner.phone)}
                          className="px-3 py-2.5 border border-[#D4D4D8] text-[#18181B] text-[11px] font-bold rounded-xl hover:bg-[#FAF9F6]"
                        >
                          번호복사
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}