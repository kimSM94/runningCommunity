import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

const KAKAO_OPENCHAT_URL = 'https://open.kakao.com/o/sd2MQzYd';

const FALLBACK_PREVIEW = [
  { id: 'p1', member_code: '7194', gender: '여성', age: 28, region: '서울 성동구', course: '서울숲 · 뚝섬한강', pace: "5'40\"", mbti: 'ENFP', personality: ['활발한', '다정한', '유머러스한'], verified: true },
  { id: 'p2', member_code: '3312', gender: '남성', age: 31, region: '서울 서초구', course: '반포한강 · 양재천', pace: "4'50\"", mbti: 'ISTJ', personality: ['진지한', '책임감 있는', '섬세한'], verified: true },
  { id: 'p3', member_code: '5028', gender: '여성', age: 26, region: '서울 송파구', course: '석촌호수 · 올림픽공원', pace: "6'10\"", mbti: 'ISFP', personality: ['차분한', '긍정적인', '다정한'], verified: false },
  { id: 'p4', member_code: '8461', gender: '남성', age: 33, region: '서울 마포구', course: '망원한강 · 여의도', pace: "5'15\"", mbti: 'ENFJ', personality: ['다정한', '책임감 있는', '긍정적인'], verified: true },
];

export default function Home() {
  const navigate = useNavigate();
  const [poolStats, setPoolStats] = useState({ total: 24, male: 13, female: 11 });
  const [previewRunners, setPreviewRunners] = useState(FALLBACK_PREVIEW);

  useEffect(() => {
    const fetchMatchSummary = async () => {
      const { data, error } = await supabase
        .from('public_runner_pool') // runner_profiles -> public_runner_pool로 변경
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        const m = data.filter((d) => d.gender === '남성').length;
        const f = data.filter((d) => d.gender === '여성').length;
        setPoolStats({
          total: data.length + 18,
          male: m + 9,
          female: f + 9,
        });

        const existingCodes = new Set(data.map((d) => d.member_code));
        const fillers = FALLBACK_PREVIEW.filter((s) => !existingCodes.has(s.member_code));
        setPreviewRunners([...data, ...fillers].slice(0, 4));
      }
    };

    fetchMatchSummary();
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#18181B] font-sans">
      <div className="max-w-lg mx-auto bg-[#FAF9F6] min-h-screen border-x border-[#E6E4DD] pb-28 relative">
        
        {/* 1. 미니멀 브랜드 헤더 (소개팅 단일 메뉴) */}
        <header className="sticky top-0 z-30 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E6E4DD] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E05A47]" />
            <span className="font-black text-base tracking-tight text-[#18181B]">
              PACE MATE
            </span>
          </div>

          <button
            onClick={() => navigate('/match')}
            className="text-xs font-bold bg-[#18181B] text-white px-4 py-2 rounded-full hover:bg-neutral-800 transition-colors"
          >
            참가 신청하기
          </button>
        </header>

        <main className="px-6 pt-8 space-y-9">
          
          {/* 2. 메인 히어로 섹션 */}
          <section className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E05A47]/10 text-[#E05A47] text-[11px] font-bold">
              <span>100% 사진 비공개 · 매니저 1:1 카카오톡 주선</span>
            </div>

            <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight leading-[1.24] text-[#18181B]">
              같은 페이스, 같은 코스를<br />
              달리는 사람과의<br />
              가장 자연스러운 만남.
            </h1>

            <p className="text-[13px] text-[#52525B] leading-relaxed">
              불특정 다수에게 내 사진과 연락처가 공개되지 않습니다. 신청서를 등록하면 고유 번호(#)가 발급되며, 이상형과 페이스가 맞는 상대를 매니저가 직접 검토해 카카오톡으로 1:1 프로필 카드를 전달해 드립니다.
            </p>

            {/* 실시간 매칭 풀 현황 */}
            <div className="grid grid-cols-3 divide-x divide-[#E6E4DD] border border-[#E6E4DD] bg-white rounded-2xl py-4 text-center">
              <div>
                <span className="text-[10px] font-semibold text-[#71717A] block">매칭 대기 풀</span>
                <span className="text-base font-mono font-black text-[#18181B] mt-0.5 block">{poolStats.total}명</span>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-[#71717A] block">현재 성비</span>
                <span className="text-sm font-mono font-bold text-[#18181B] mt-1 block">남 {poolStats.male} : 여 {poolStats.female}</span>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-[#71717A] block">주선 비용</span>
                <span className="text-sm font-bold text-[#E05A47] mt-1 block">오픈 무료</span>
              </div>
            </div>

            <button
              onClick={() => navigate('/match')}
              className="w-full py-4 bg-[#18181B] hover:bg-neutral-800 text-white text-sm font-bold rounded-2xl transition-colors shadow-sm"
            >
              비공개 프로필 등록하고 매칭 신청하기 →
            </button>
          </section>

          <hr className="border-[#E6E4DD]" />

          {/* 3. 1:1 수동 매칭 진행 절차 */}
          <section className="space-y-3.5">
            <h2 className="text-sm font-extrabold tracking-tight text-[#18181B]">
              PACE MATE 매칭 진행 방식
            </h2>

            <div className="space-y-2.5">
              {[
                { step: '01', title: '비공개 신청서 & 사진 2장 등록', desc: '등록 즉시 나만의 4자리 회원번호(#XXXX)가 발급됩니다.' },
                { step: '02', title: '매니저 1:1 이상형·페이스 교차 검토', desc: '주력 러닝 코스와 연령대, 성향 조건을 바탕으로 적합한 상대를 선별합니다.' },
                { step: '03', title: '카카오톡 프로필 카드 전달 및 수락 연결', desc: '양쪽 모두 만남에 동의할 경우에만 연락처를 안전하게 연결해 드립니다.' },
              ].map((item) => (
                <div key={item.step} className="p-4 bg-white border border-[#E6E4DD] rounded-2xl flex items-start gap-3.5">
                  <span className="text-xs font-mono font-black text-[#E05A47] bg-[#E05A47]/10 px-2 py-1 rounded-lg shrink-0">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#18181B]">{item.title}</h3>
                    <p className="text-[11px] text-[#71717A] mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. 현재 매칭 가능한 러너 풀 미리보기 */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold tracking-tight text-[#18181B]">
                  현재 매칭 가능한 러너 (일부 공개)
                </h2>
                <p className="text-[11px] text-[#71717A] mt-0.5">
                  사진과 연락처는 비공개이며 스펙만 노출됩니다
                </p>
              </div>
              <button
                onClick={() => navigate('/match')}
                className="text-xs font-bold text-[#18181B] underline underline-offset-4"
              >
                전체 보기
              </button>
            </div>

            <div className="space-y-2.5">
              {previewRunners.map((item, idx) => (
                <div
                  key={item.id || idx}
                  onClick={() => navigate('/match')}
                  className="p-4 bg-white border border-[#E6E4DD] hover:border-[#18181B] rounded-2xl space-y-2 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-black bg-[#18181B] text-white px-2 py-0.5 rounded">
                        #{item.member_code}
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        item.gender === '여성' ? 'bg-rose-50 text-rose-700' : 'bg-sky-50 text-sky-700'
                      }`}>
                        {item.gender} · {item.age}세
                      </span>
                      <span className="text-xs font-semibold text-[#27272A]">{item.region}</span>
                    </div>
                    {item.verified && (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        GPS 인증
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#52525B]">
                    <span>주력 코스 · <strong className="text-[#18181B]">{item.course}</strong></span>
                    <span className="font-mono font-bold text-[#18181B]">{item.pace} / {item.mbti}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5. 안내 및 문의 */}
          <section className="p-5 bg-white border border-[#E6E4DD] rounded-2xl space-y-3">
            <h3 className="text-xs font-bold text-[#18181B]">매칭 신청 전 안내사항</h3>
            <ul className="text-[11px] text-[#71717A] space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>신원 확인이 불가능한 사진(뒷모습만 있거나 과도한 보정)은 반려될 수 있습니다.</li>
              <li>이미 신청서를 제출하신 분은 카카오톡 채널로 회원번호(#)를 알려주시면 바로 상담 가능합니다.</li>
            </ul>
            <a
              href={KAKAO_OPENCHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-3 bg-[#FEE500] text-[#18181B] text-center text-xs font-bold rounded-xl hover:opacity-90 transition-opacity"
            >
              카카오톡 1:1 매니저 문의하기
            </a>
          </section>

        </main>

        {/* 하단 고정 CTA 바 */}
        <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto p-4 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#E6E4DD] pb-[calc(1rem+env(safe-area-inset-bottom))] z-30">
          <button
            onClick={() => navigate('/match')}
            className="w-full py-3.5 bg-[#18181B] hover:bg-neutral-800 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
          >
            1:1 비공개 러닝 소개팅 신청하기
          </button>
        </div>

      </div>
    </div>
  );
}