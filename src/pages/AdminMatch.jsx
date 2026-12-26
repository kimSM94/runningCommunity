import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const STATUS_OPTIONS = ['심사/매칭대기', '프로필전달완료', '매칭성사', '휴면/중단'];

const STATUS_BADGE_STYLE = {
  '심사/매칭대기': 'bg-amber-50 text-amber-700 border-amber-200',
  '프로필전달완료': 'bg-sky-50 text-sky-700 border-sky-200',
  '매칭성사': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  '휴면/중단': 'bg-neutral-100 text-neutral-500 border-neutral-200',
};

export default function AdminMatch() {
  // 인증 상태
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // 데이터 상태
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(false);

  // 필터 / 검색
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');

  // 상세 모달
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editMemo, setEditMemo] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      fetchProfiles();
    }
  }, [session]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      alert(`로그인 실패: ${error.message}`);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setProfiles([]);
    setSelectedProfile(null);
  };

  const fetchProfiles = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('runner_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        alert(`목록 조회 오류: ${error.message}`);
      } else {
        setProfiles(data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openDetail = (profile) => {
    setSelectedProfile(profile);
    setEditStatus(profile.match_status || '심사/매칭대기');
    setEditMemo(profile.admin_memo || '');
  };

  const handleSaveChanges = async () => {
    if (!selectedProfile) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('runner_profiles')
        .update({
          match_status: editStatus,
          admin_memo: editMemo,
        })
        .eq('id', selectedProfile.id);

      if (error) {
        alert(`저장 실패: ${error.message}`);
        return;
      }

      alert('상태 및 메모가 저장되었습니다.');
      setSelectedProfile(prev => ({
        ...prev,
        match_status: editStatus,
        admin_memo: editMemo,
      }));
      fetchProfiles();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProfile = async (profile) => {
    const ok = window.confirm(
      `회원번호 #${profile.member_code} (${profile.nickname || profile.name}) 데이터를 완전히 삭제하시겠습니까?\n삭제 후에는 복구할 수 없습니다.`
    );
    if (!ok) return;

    const { error } = await supabase
      .from('runner_profiles')
      .delete()
      .eq('id', profile.id);

    if (error) {
      alert(`삭제 실패: ${error.message}`);
      return;
    }

    alert('삭제되었습니다.');
    setSelectedProfile(null);
    fetchProfiles();
  };

  // 상대방에게 카카오톡으로 보낼 익명 프로필 카드 문구 복사
  const handleCopyKakaoCard = (p) => {
    const cardText =
      `[PACE MATE] 추천 프로필 #${p.member_code}\n\n` +
      `• 기본: ${p.gender} · ${p.age}세 · ${p.height || '미입력'}\n` +
      `• 지역: ${p.region || '미입력'}\n` +
      `• 직업/학력: ${p.job || '미입력'} / ${p.education || '미입력'}\n` +
      `• 러닝: ${p.pace || '미입력'} / 주 ${p.weekly_km || 0}km${p.verified ? ' (GPS인증)' : ''}\n` +
      `• 성향: ${p.mbti || '미입력'} · ${(p.personality || []).map(x => `#${x}`).join(' ')}\n` +
      `• 라이프: ${p.religion || '-'} / ${p.smoking || '-'} / 문신 ${p.tattoo || '-'}` +
      (p.bio ? `\n\n💬 소개:\n"${p.bio}"` : '');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(cardText).catch(() => {});
    }
    alert('카카오톡 전달용 프로필 카드 문구가 복사되었습니다!');
  };

  // 필터링된 회원 목록
  const filteredProfiles = profiles.filter((p) => {
    if (genderFilter !== '전체' && p.gender !== genderFilter) return false;
    if (statusFilter !== '전체' && (p.match_status || '심사/매칭대기') !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const target = `${p.member_code || ''} ${p.nickname || ''} ${p.name || ''} ${p.phone || ''} ${p.region || ''} ${p.job || ''}`.toLowerCase();
      if (!target.includes(q)) return false;
    }
    return true;
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F4F0] flex items-center justify-center text-sm text-[#71717A]">
        인증 상태 확인 중...
      </div>
    );
  }

  // 비로그인 시 관리자 로그인 화면
  if (!session) {
    return (
      <div className="min-h-screen bg-[#F5F4F0] flex items-center justify-center p-5">
        <form
          onSubmit={handleLogin}
          className="bg-white w-full max-w-sm rounded-3xl p-7 border border-[#E6E4DD] shadow-sm space-y-4"
        >
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#E05A47]">
              ADMIN ONLY
            </span>
            <h1 className="text-xl font-black text-[#18181B] mt-1">
              PACE MATE 관리자 로그인
            </h1>
          </div>

          <div className="space-y-2.5">
            <input
              type="email"
              required
              placeholder="관리자 이메일"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#D4D4D8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#18181B]"
            />
            <input
              type="password"
              required
              placeholder="비밀번호"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#D4D4D8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#18181B]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-[#18181B] hover:bg-neutral-800 text-white text-sm font-bold rounded-xl transition-colors"
          >
            로그인
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#18181B] font-sans pb-16">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        
        {/* 상단 헤더 */}
        <header className="flex items-center justify-between bg-white border border-[#E6E4DD] rounded-2xl px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E05A47]" />
            <h1 className="text-base font-black tracking-tight">PACE MATE 관리자</h1>
            <span className="text-xs font-mono font-bold text-[#71717A] bg-[#FAF9F6] border border-[#E6E4DD] px-2 py-0.5 rounded-full">
              전체 {profiles.length}명
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchProfiles}
              className="text-xs font-semibold px-3 py-1.5 border border-[#E6E4DD] rounded-lg hover:bg-[#FAF9F6]"
            >
              새로고침
            </button>
            <button
              onClick={handleLogout}
              className="text-xs font-semibold px-3 py-1.5 bg-[#18181B] text-white rounded-lg hover:bg-neutral-800"
            >
              로그아웃
            </button>
          </div>
        </header>

        {/* 검색 & 필터 바 */}
        <section className="bg-white border border-[#E6E4DD] rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            placeholder="회원번호, 닉네임, 휴대폰, 지역, 직업 검색"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-[#18181B]"
          />
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl px-3 py-2 text-xs"
          >
            <option value="전체">성별: 전체</option>
            <option value="남성">남성</option>
            <option value="여성">여성</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl px-3 py-2 text-xs"
          >
            <option value="전체">상태: 전체</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </section>

        {/* 회원 목록 */}
        {loading ? (
          <div className="p-10 text-center text-sm text-[#71717A] bg-white rounded-2xl border border-[#E6E4DD]">
            목록을 불러오는 중...
          </div>
        ) : filteredProfiles.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#71717A] bg-white rounded-2xl border border-[#E6E4DD]">
            조건에 맞는 회원이 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredProfiles.map((p) => (
              <div
                key={p.id}
                onClick={() => openDetail(p)}
                className="bg-white border border-[#E6E4DD] rounded-2xl p-4 flex gap-3.5 cursor-pointer hover:border-[#18181B] transition-colors"
              >
                <img
                  src={p.image_url || 'https://placehold.co/100x100?text=No+Img'}
                  alt=""
                  className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#FAF9F6] border border-[#E6E4DD]"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-mono font-black bg-[#18181B] text-white px-1.5 py-0.5 rounded">
                        #{p.member_code}
                      </span>
                      <span className="text-sm font-bold truncate">
                        {p.nickname || p.name}
                      </span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                      STATUS_BADGE_STYLE[p.match_status || '심사/매칭대기'] || 'bg-neutral-100'
                    }`}>
                      {p.match_status || '심사/매칭대기'}
                    </span>
                  </div>

                  <div className="text-xs text-[#52525B] truncate">
                    {p.gender} · {p.age}세 · {p.height || '-'} · {p.job || '-'}
                  </div>
                  <div className="text-[11px] text-[#71717A] truncate">
                    {p.region || '-'} · {p.education || '-'} · {p.pace || '-'}
                  </div>
                  <div className="text-[11px] font-mono text-[#71717A]">
                    {p.phone}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* 회원 상세 & 관리 모달                                             */}
      {/* ================================================================= */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] w-full max-w-lg max-h-[92vh] rounded-3xl flex flex-col overflow-hidden shadow-xl">
            
            {/* 모달 헤더 */}
            <div className="px-5 py-4 bg-white border-b border-[#E6E4DD] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black bg-[#18181B] text-white px-2 py-0.5 rounded-full">
                  #{selectedProfile.member_code}
                </span>
                <h2 className="text-base font-bold">
                  {selectedProfile.nickname || selectedProfile.name} ({selectedProfile.gender} · {selectedProfile.age}세)
                </h2>
              </div>
              <button
                onClick={() => setSelectedProfile(null)}
                className="text-[#A1A1AA] hover:text-[#18181B] text-lg p-1"
              >
                ✕
              </button>
            </div>

            {/* 모달 본문 */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              
              {/* 사진 2장 */}
              <div className="grid grid-cols-2 gap-2.5">
                {selectedProfile.image_url && (
                  <a href={selectedProfile.image_url} target="_blank" rel="noreferrer">
                    <img
                      src={selectedProfile.image_url}
                      alt="메인"
                      className="w-full aspect-square object-cover rounded-2xl border border-[#E6E4DD]"
                    />
                  </a>
                )}
                {selectedProfile.image_url_2 && (
                  <a href={selectedProfile.image_url_2} target="_blank" rel="noreferrer">
                    <img
                      src={selectedProfile.image_url_2}
                      alt="서브"
                      className="w-full aspect-square object-cover rounded-2xl border border-[#E6E4DD]"
                    />
                  </a>
                )}
              </div>

              {/* 연락처 & 카톡 카드 복사 */}
              <div className="bg-white border border-[#E6E4DD] rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <div className="font-mono font-bold text-[#18181B]">{selectedProfile.phone}</div>
                  <div className="text-[#71717A]">카톡 ID: {selectedProfile.kakao_id || '미입력'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyKakaoCard(selectedProfile)}
                  className="px-3 py-2 bg-[#FEE500] text-[#18181B] text-xs font-bold rounded-xl shrink-0 hover:opacity-90"
                >
                  카톡 카드 복사
                </button>
              </div>

              {/* 본인 스펙 요약 (키 · 직업 · 학력 포함) */}
              <div className="bg-white border border-[#E6E4DD] rounded-2xl p-4 space-y-3 text-xs">
                <div className="font-bold text-[#18181B] border-b border-[#F4F4F5] pb-1.5">
                  본인 프로필 상세
                </div>
                <div className="grid grid-cols-3 gap-2 text-center bg-[#FAF9F6] p-2.5 rounded-xl">
                  <div>
                    <span className="text-[#71717A] block text-[10px]">키</span>
                    <span className="font-semibold">{selectedProfile.height || '미입력'}</span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block text-[10px]">직업</span>
                    <span className="font-semibold">{selectedProfile.job || '미입력'}</span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block text-[10px]">학력</span>
                    <span className="font-semibold">{selectedProfile.education || '미입력'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div><span className="text-[#71717A] mr-1">지역:</span><span className="font-semibold">{selectedProfile.region || '-'}</span></div>
                  <div><span className="text-[#71717A] mr-1">MBTI:</span><span className="font-semibold">{selectedProfile.mbti || '-'}</span></div>
                  <div><span className="text-[#71717A] mr-1">페이스:</span><span className="font-semibold">{selectedProfile.pace || '-'}</span></div>
                  <div><span className="text-[#71717A] mr-1">주간거리:</span><span className="font-semibold">{selectedProfile.weekly_km || 0}km</span></div>
                  <div><span className="text-[#71717A] mr-1">종교/흡연:</span><span className="font-semibold">{selectedProfile.religion || '-'} / {selectedProfile.smoking || '-'}</span></div>
                  <div><span className="text-[#71717A] mr-1">문신:</span><span className="font-semibold">{selectedProfile.tattoo || '-'}</span></div>
                </div>

                {selectedProfile.personality?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {selectedProfile.personality.map((p, i) => (
                      <span key={i} className="text-[11px] bg-[#FAF9F6] border border-[#E6E4DD] px-2 py-0.5 rounded-full">
                        #{p}
                      </span>
                    ))}
                  </div>
                )}

                {selectedProfile.avoid_affiliation && (
                  <div className="text-[11px] bg-rose-50 text-rose-700 px-3 py-1.5 rounded-lg font-medium">
                    지인 회피 희망 소속: {selectedProfile.avoid_affiliation}
                  </div>
                )}

                {selectedProfile.bio && (
                  <p className="text-[11px] text-[#52525B] bg-[#FAF9F6] p-2.5 rounded-xl leading-relaxed">
                    {selectedProfile.bio}
                  </p>
                )}
              </div>

              {/* 희망 파트너 조건 요약 (전체 옵션 반영) */}
              <div className="bg-white border border-[#E6E4DD] rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="font-bold text-[#18181B] border-b border-[#F4F4F5] pb-1.5">
                  희망 파트너 조건
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  <div><span className="text-[#71717A] mr-1">연령:</span><span className="font-semibold">{selectedProfile.ideal_birth_year || '무관'}</span></div>
                  <div><span className="text-[#71717A] mr-1">키:</span><span className="font-semibold">{selectedProfile.ideal_height || '무관'}</span></div>
                  <div><span className="text-[#71717A] mr-1">직업:</span><span className="font-semibold">{selectedProfile.ideal_job || '무관'}</span></div>
                  <div><span className="text-[#71717A] mr-1">학력:</span><span className="font-semibold">{selectedProfile.ideal_education || '무관'}</span></div>
                  <div><span className="text-[#71717A] mr-1">지역:</span><span className="font-semibold">{selectedProfile.ideal_region || '무관'}</span></div>
                  <div><span className="text-[#71717A] mr-1">MBTI:</span><span className="font-semibold">{selectedProfile.ideal_mbti || '무관'}</span></div>
                  <div><span className="text-[#71717A] mr-1">종교:</span><span className="font-semibold">{selectedProfile.ideal_religion || '무관'}</span></div>
                  <div><span className="text-[#71717A] mr-1">흡연:</span><span className="font-semibold">{selectedProfile.ideal_smoking || '무관'}</span></div>
                </div>
                {selectedProfile.ideal_personality?.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {selectedProfile.ideal_personality.map((p, i) => (
                      <span key={i} className="text-[11px] bg-[#FAF9F6] border border-[#E6E4DD] px-2 py-0.5 rounded-full">
                        #{p}
                      </span>
                    ))}
                  </div>
                )}
                {selectedProfile.ideal_description && (
                  <p className="text-[11px] text-[#52525B] bg-[#FAF9F6] p-2.5 rounded-xl mt-1">
                    "{selectedProfile.ideal_description}"
                  </p>
                )}
              </div>

              {/* 상태 변경 & 관리자 메모 */}
              <div className="bg-white border border-[#E6E4DD] rounded-2xl p-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#18181B] mb-1">매칭 상태 변경</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full bg-[#FAF9F6] border border-[#D4D4D8] rounded-xl px-3 py-2 text-xs font-semibold"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#18181B] mb-1">관리자 메모</label>
                  <textarea
                    rows={3}
                    value={editMemo}
                    onChange={(e) => setEditMemo(e.target.value)}
                    placeholder="매칭 진행 상황, 특이사항 등을 기록하세요."
                    className="w-full bg-[#FAF9F6] border border-[#D4D4D8] rounded-xl p-2.5 text-xs focus:outline-none focus:border-[#18181B]"
                  />
                </div>
              </div>
            </div>

            {/* 모달 하단 버튼 */}
            <div className="p-4 bg-white border-t border-[#E6E4DD] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDeleteProfile(selectedProfile)}
                className="px-4 py-2.5 border border-rose-200 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-50"
              >
                삭제
              </button>
              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="flex-1 py-2.5 bg-[#18181B] hover:bg-neutral-800 text-white text-xs font-bold rounded-xl"
              >
                {isSaving ? '저장 중...' : '상태 및 메모 저장하기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}