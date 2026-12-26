import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

// ⚠️ 실제 운영하실 카카오톡 오픈채팅 URL로 교체해 주세요
const KAKAO_OPENCHAT_URL = 'https://open.kakao.com/o/sKI8yq1i';

const PERSONALITY_OPTIONS = ['활발한', '다정한', '유머러스한', '섬세한', '진지한', '책임감 있는', '즉흥적인', '차분한', '긍정적인', '계획적인'];
const RELIGION_OPTIONS = ['무교', '기독교', '천주교', '불교', '기타'];
const SMOKING_OPTIONS = ['비흡연', '전자담배', '흡연'];
const TATTOO_OPTIONS = ['없음', '작은 레터링/미니타투', '있음'];

// 콤보박스 선택 옵션들 (텍스트 입력 최소화)
const MBTI_OPTIONS = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
const HEIGHT_OPTIONS = ['150cm 이하', '151~155cm', '156~160cm', '161~165cm', '166~170cm', '171~175cm', '176~180cm', '181~185cm', '186cm 이상'];
const EDUCATION_OPTIONS = ['고졸', '전문대졸', '대졸(재학/졸업)', '석사', '박사', '기타'];
const JOB_OPTIONS = ['일반 직장인', '대기업/외국계', '공기업/공무원', '전문직(의사/변호사 등)', 'IT/개발/디자인', '금융/회계', '사업/자영업', '프리랜서', '학생/취준생', '기타'];
const REGION_OPTIONS = [
  '서울 강남/서초', '서울 송파/강동', '서울 광진/성동', '서울 용산/중구/종로', '서울 마포/서대문/은평',
  '서울 영등포/구로/금천', '서울 동대문/성북/강북', '서울 노원/도봉/중랑', '서울 동작/관악/양천/강서',
  '경기 성남/분당/판교', '경기 수원/용인/화성', '경기 고양/파주/김포', '경기 하남/구리/남양주', '경기 부천/안양/인천', '기타 지역'
];
const PACE_OPTIONS = ["4'30\" 미만 (고수)", "4'30\"~5'00\"", "5'00\"~5'30\"", "5'30\"~6'00\"", "6'00\"~6'30\"", "6'30\" 이상 (입문/조깅)"];
const WEEKLY_KM_OPTIONS = ['10km 미만', '10~20km', '20~30km', '30~50km', '50km 이상'];

const IDEAL_YEAR_OPTIONS = ['무관', '동갑~연상 선호', '동갑~연하 선호', '90~93년생', '94~96년생', '97~99년생', '00~03년생', '80년대생 포함'];
const IDEAL_HEIGHT_OPTIONS = ['무관', '155~165cm', '160~170cm', '165~175cm', '170~180cm', '175cm 이상', '180cm 이상'];

const formatPhoneNumber = (value) => {
  const nums = value.replace(/\D/g, '').slice(0, 11);
  if (nums.length <= 3) return nums;
  if (nums.length <= 7) return `${nums.slice(0, 3)}-${nums.slice(3)}`;
  return `${nums.slice(0, 3)}-${nums.slice(3, 7)}-${nums.slice(7)}`;
};

export default function RunMatch() {
  const navigate = useNavigate();

  const [anonymousPool, setAnonymousPool] = useState([]);
  const [poolLoading, setPoolLoading] = useState(true);
  const [submittedCode, setSubmittedCode] = useState(null);

  // 2단계(1: 원스크롤 입력 / 2: 최종 확인) 신청 모달 상태
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [registerStep, setRegisterStep] = useState(1);
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  // 필수 약관 동의 상태
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeThirdParty, setAgreeThirdParty] = useState(false);
  const [agreeInstagram, setAgreeInstagram] = useState(false);

  // 셀프 휴면/재개 모달 상태 ('PAUSE' | 'RESUME')
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [manageMode, setManageMode] = useState('PAUSE');
  const [pauseCode, setPauseCode] = useState('');
  const [pausePhone, setPausePhone] = useState('');
  const [isPausing, setIsPausing] = useState(false);

  const [photoFiles, setPhotoFiles] = useState([null, null]);
  const [photoPreviews, setPhotoPreviews] = useState([null, null]);

  const [formData, setFormData] = useState({
    nickname: '',
    phone: '',
    kakao_id: '',
    age: '',
    gender: '남성',
    height: '',
    job: '',
    education: '',
    region: '',
    course: '',
    pace: '',
    weekly_km: '',
    mbti: '',
    personality: [],
    religion: '무교',
    smoking: '비흡연',
    tattoo: '없음',
    avoid_affiliation: '',
    bio: '',
    verified: false,
    // 희망 상대방 조건
    ideal_birth_year: '무관',
    ideal_height: '무관',
    ideal_job: '무관',
    ideal_region: '무관',
    ideal_education: '무관',
    ideal_religion: '무관',
    ideal_smoking: '무관',
    ideal_mbti: '',
    ideal_personality: [],
    ideal_description: ''
  });

  const fetchAnonymousPool = async () => {
    setPoolLoading(true);
    try {
      const { data, error } = await supabase
        .from('public_runner_pool')
        .select('id, member_code, gender, age, region, course, pace, mbti, personality, verified')
        .order('created_at', { ascending: false })
        .limit(20);

      if (!error && data) {
        setAnonymousPool(data);
      } else {
        setAnonymousPool([]);
      }
    } catch (err) {
      console.error('러너 풀 조회 오류:', err);
      setAnonymousPool([]);
    } finally {
      setPoolLoading(false);
    }
  };

  useEffect(() => {
    fetchAnonymousPool();
  }, []);

  const generateUniqueMemberCode = async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = String(Math.floor(1000 + Math.random() * 9000));
      const { data } = await supabase
        .from('public_runner_pool')
        .select('id')
        .eq('member_code', candidate)
        .maybeSingle();

      if (!data) return candidate;
    }
    return String(Math.floor(1000 + Math.random() * 9000));
  };

  const handlePhotoChange = (index, e) => {
    const file = e.target.files[0];
    if (!file) return;
    const newFiles = [...photoFiles];
    const newPreviews = [...photoPreviews];
    newFiles[index] = file;
    newPreviews[index] = URL.createObjectURL(file);
    setPhotoFiles(newFiles);
    setPhotoPreviews(newPreviews);
  };

  const handleRecordVerify = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsVerifying(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      try {
        const res = await fetch('/api/verify-record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: reader.result })
        });
        const result = await res.json();

        if (result.isRunningRecord) {
          setFormData(prev => ({
            ...prev,
            pace: result.pace || prev.pace,
            verified: true
          }));
          alert(`기록 인증 완료! 평균 페이스(${result.pace})가 자동 반영되었습니다.`);
        } else {
          alert('러닝 앱 기록 화면으로 인식되지 않았습니다.');
        }
      } catch (err) {
        alert('인증 처리 중 오류가 발생했습니다.');
      } finally {
        setIsVerifying(false);
      }
    };
  };

  const toggleArrayField = (field, value, max = 3) => {
    setFormData(prev => {
      const current = prev[field] || [];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter(item => item !== value) };
      }
      if (current.length >= max) {
        alert(`최대 ${max}개까지 선택할 수 있습니다.`);
        return prev;
      }
      return { ...prev, [field]: [...current, value] };
    });
  };

  const handleNextStep = async () => {
    const purePhoneDigits = formData.phone.replace(/\D/g, '');
    if (purePhoneDigits.length < 10 || !purePhoneDigits.startsWith('01')) {
      alert('연락받으실 휴대폰 번호(010-0000-0000)를 정확히 입력해 주세요.');
      return;
    }
    if (!photoPreviews[0] || !photoPreviews[1]) {
      alert('프로필 사진 2장을 모두 등록해 주세요.');
      return;
    }
    if (!formData.nickname.trim()) {
      alert('닉네임(또는 이름)을 입력해 주세요.');
      return;
    }
    if (!formData.age) {
      alert('나이를 선택해 주세요.');
      return;
    }
    if (!formData.height) {
      alert('본인의 키를 선택해 주세요.');
      return;
    }
    if (!formData.job) {
      alert('직업을 선택해 주세요.');
      return;
    }
    if (!formData.education) {
      alert('학력을 선택해 주세요.');
      return;
    }
    if (!formData.region) {
      alert('거주/활동 지역을 선택해 주세요.');
      return;
    }
    if (formData.personality.length < 1) {
      alert('내 성격 키워드를 최소 1개 이상 선택해 주세요. (최대 3개)');
      return;
    }

    setIsCheckingPhone(true);
    try {
      const { data: existingCode, error } = await supabase.rpc('check_phone_duplicate', {
        input_phone: formData.phone,
      });

      if (!error && existingCode) {
        alert(
          `이미 회원번호 #${existingCode}로 등록된 휴대폰 번호입니다.\n프로필 수정이나 매칭 상담은 카카오톡 채널로 문의해 주세요.`
        );
        setIsCheckingPhone(false);
        return;
      }
    } catch (err) {
      console.error('중복 체크 오류:', err);
    } finally {
      setIsCheckingPhone(false);
    }

    setRegisterStep(2);
  };

  const handleFinalSubmit = async () => {
    if (!agreePrivacy) {
      alert('[필수] 개인정보 수집 및 이용 동의에 체크해 주세요.');
      return;
    }
    if (!agreeThirdParty) {
      alert('[필수] 매칭 상대방 프로필 정보 및 사진 제공 동의에 체크해 주세요.');
      return;
    }
    if (!agreeInstagram) {
      alert('[필수] 인스타그램 소개 업로드(얼굴 모자이크 처리 조건) 동의에 체크해 주세요.');
      return;
    }

    setIsSubmitting(true);
    let uploadedUrls = ['', ''];

    try {
      const { data: existingCode } = await supabase.rpc('check_phone_duplicate', {
        input_phone: formData.phone,
      });
      if (existingCode) {
        alert(`이미 회원번호 #${existingCode}로 등록된 휴대폰 번호입니다.`);
        setIsSubmitting(false);
        return;
      }

      for (let i = 0; i < 2; i++) {
        if (photoFiles[i]) {
          const fileExt = photoFiles[i].name.split('.').pop();
          const fileName = `${Date.now()}_${i}.${fileExt}`;
          const { error: uploadError } = await supabase.storage
            .from('runner-photos')
            .upload(fileName, photoFiles[i], { cacheControl: '3600', upsert: false });

          if (uploadError) {
            alert(`사진 ${i + 1} 업로드 실패: ${uploadError.message}`);
            setIsSubmitting(false);
            return;
          }

          const { data: publicUrlData } = supabase.storage
            .from('runner-photos')
            .getPublicUrl(fileName);
          uploadedUrls[i] = publicUrlData.publicUrl;
        }
      }

      const newMemberCode = await generateUniqueMemberCode();

      const { error: insertError } = await supabase
        .from('runner_profiles')
        .insert([{
          member_code: newMemberCode,
          name: formData.nickname.trim(),
          nickname: formData.nickname.trim(),
          phone: formData.phone,
          kakao_id: formData.kakao_id.trim(),
          age: parseInt(formData.age, 10),
          gender: formData.gender,
          height: formData.height,
          job: formData.job,
          education: formData.education,
          region: formData.region,
          course: formData.course.trim() || '미입력',
          pace: formData.pace || '미입력',
          weekly_km: parseInt(String(formData.weekly_km).replace(/\D/g, ''), 10) || 0,
          mbti: formData.mbti || '',
          personality: formData.personality,
          religion: formData.religion,
          smoking: formData.smoking,
          tattoo: formData.tattoo,
          avoid_affiliation: formData.avoid_affiliation.trim(),
          bio: formData.bio.trim(),
          verified: formData.verified,
          image_url: uploadedUrls[0],
          image_url_2: uploadedUrls[1],
          ideal_birth_year: formData.ideal_birth_year,
          ideal_height: formData.ideal_height,
          ideal_job: formData.ideal_job,
          ideal_region: formData.ideal_region,
          ideal_education: formData.ideal_education,
          ideal_religion: formData.ideal_religion,
          ideal_smoking: formData.ideal_smoking,
          ideal_mbti: formData.ideal_mbti || '무관',
          ideal_personality: formData.ideal_personality,
          ideal_description: formData.ideal_description.trim(),
          match_status: '심사/매칭대기'
        }]);

      if (insertError) throw insertError;

      setShowRegisterModal(false);
      setRegisterStep(1);
      setAgreePrivacy(false);
      setAgreeThirdParty(false);
      setAgreeInstagram(false);
      setSubmittedCode(newMemberCode);
      fetchAnonymousPool();
    } catch (err) {
      console.error(err);
      alert('신청서 저장 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenKakaoWithCopy = () => {
    const copyMsg = submittedCode
      ? `[PACE MATE 신청완료] 회원번호 #${submittedCode} 입니다. 매칭 안내 부탁드립니다!`
      : `[PACE MATE 문의] 러닝 소개팅 매칭 관련 문의드립니다.`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(copyMsg).catch(() => {});
    }
    alert(`문의 문구가 복사되었습니다!\n채팅방에 바로 붙여넣기 해주세요.\n\n"${copyMsg}"`);
    window.open(KAKAO_OPENCHAT_URL, '_blank', 'noopener,noreferrer');
  };

  const handleSelfManage = async (e) => {
    e.preventDefault();
    if (!pauseCode.trim()) {
      alert('회원번호(4자리)를 입력해 주세요.');
      return;
    }
    if (pausePhone.replace(/\D/g, '').length < 10) {
      alert('등록하신 휴대폰 번호를 정확히 입력해 주세요.');
      return;
    }

    setIsPausing(true);
    const rpcName = manageMode === 'PAUSE' ? 'pause_runner_profile' : 'resume_runner_profile';

    try {
      const { data: resultStatus, error } = await supabase.rpc(rpcName, {
        input_code: pauseCode.trim(),
        input_phone: pausePhone.trim(),
      });

      if (error) {
        alert(`처리 중 오류가 발생했습니다: ${error.message}`);
        return;
      }

      const displayCode = pauseCode.replace(/^#/, '');

      if (manageMode === 'PAUSE') {
        if (resultStatus === 'SUCCESS') {
          alert(`회원번호 #${displayCode}님의 상태가 '휴면/중단'으로 변경되었습니다.\n더 이상 프로필이 추천되지 않습니다.`);
          setShowPauseModal(false);
          setPauseCode('');
          setPausePhone('');
          fetchAnonymousPool();
        } else if (resultStatus === 'ALREADY_PAUSED') {
          alert(`회원번호 #${displayCode}님은 이미 '휴면/중단' 상태입니다.`);
        } else {
          alert('회원번호 또는 휴대폰 번호가 일치하는 신청 내역이 없습니다.');
        }
      } else {
        if (resultStatus === 'SUCCESS') {
          alert(`회원번호 #${displayCode}님의 매칭이 다시 활성화되었습니다!\n매니저가 확인 후 순차적으로 프로필을 전달해 드립니다.`);
          setShowPauseModal(false);
          setPauseCode('');
          setPausePhone('');
          fetchAnonymousPool();
        } else if (resultStatus === 'ALREADY_ACTIVE') {
          alert(`회원번호 #${displayCode}님은 이미 매칭 대기(활성) 상태입니다.`);
        } else {
          alert('회원번호 또는 휴대폰 번호가 일치하는 신청 내역이 없습니다.');
        }
      }
    } catch (err) {
      alert('네트워크 오류가 발생했습니다.');
    } finally {
      setIsPausing(false);
    }
  };

  const allAgreed = agreePrivacy && agreeThirdParty && agreeInstagram;

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#18181B] font-sans">
      <div className="max-w-lg mx-auto bg-[#FAF9F6] min-h-screen border-x border-[#E6E4DD] pb-28 relative">
        
        {/* 상단 미니멀 헤더 */}
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E6E4DD] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="text-[#71717A] hover:text-[#18181B] text-sm font-medium">
              ← 홈
            </button>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E05A47]" />
              <h1 className="text-base font-black tracking-tight text-[#18181B]">
                PACE MATE
              </h1>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#52525B] bg-white border border-[#E6E4DD] px-2.5 py-1 rounded-full">
            100% 비공개 수동 매칭
          </span>
        </header>

        <main className="p-5 space-y-6">
          
          {/* 1. 메인 프라이빗 매칭 안내 히어로 */}
          <section className="bg-[#18181B] text-white rounded-3xl p-6 space-y-4">
            <div className="inline-block bg-[#E05A47]/20 text-[#E05A47] text-[11px] font-bold px-3 py-1 rounded-full">
              PRIVATE RUNNING MATCH
            </div>
            <h2 className="text-2xl font-bold tracking-tight leading-snug">
              내 사진이 불특정 다수에게<br />공개되지 않는 러닝 소개팅
            </h2>
            <p className="text-xs text-neutral-300 leading-relaxed">
              간단한 선택만으로 1분 안에 등록할 수 있습니다. 매니저가 이상형과 러닝 페이스를 검토한 뒤 <strong className="text-white">카카오톡으로 1:1 상대방 프로필 카드를 전달</strong>해 드립니다.
            </p>

            <button
              onClick={() => {
                setRegisterStep(1);
                setShowRegisterModal(true);
              }}
              className="w-full py-3.5 bg-white text-[#18181B] hover:bg-neutral-100 text-sm font-bold rounded-xl transition-colors"
            >
              1분 만에 참가 신청하기 (무료)
            </button>
          </section>

          {/* 신청 완료 직후 발급된 내 고유번호 안내 카드 */}
          {submittedCode && (
            <section className="p-5 bg-white border-2 border-[#18181B] rounded-2xl space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#18181B]">참가 신청 완료</span>
                <span className="text-sm font-mono font-black bg-[#18181B] text-white px-2.5 py-0.5 rounded">
                  내 번호 #{submittedCode}
                </span>
              </div>
              <p className="text-xs text-[#52525B] leading-relaxed">
                등록하신 휴대폰 번호로 매니저가 카카오톡 안내를 드립니다. 하단 매칭 풀 중 마음에 드는 번호가 있다면 카톡으로 <strong>"#번호 소개팅 부탁드립니다"</strong>라고 바로 말씀해 주세요!
              </p>
              <button
                type="button"
                onClick={handleOpenKakaoWithCopy}
                className="block w-full py-3 bg-[#FEE500] text-[#18181B] text-center text-xs font-bold rounded-xl hover:opacity-90 transition-opacity"
              >
                회원번호 복사하고 카카오톡 오픈채팅 열기
              </button>
            </section>
          )}

          {/* 2. 현재 매칭 가능한 러너 풀 */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#18181B]">현재 매칭 가능한 러너 풀</h3>
                <p className="text-[11px] text-[#71717A]">마음에 드는 회원번호(#)를 기억해 두셨다가 카톡으로 말씀해 주세요</p>
              </div>
              {!poolLoading && (
                <span className="text-[11px] font-mono font-bold text-[#52525B] bg-white border border-[#E6E4DD] px-2 py-0.5 rounded-full">
                  총 {anonymousPool.length}명
                </span>
              )}
            </div>

            {poolLoading ? (
              <div className="p-8 text-center bg-white border border-[#E6E4DD] rounded-2xl text-xs text-[#71717A]">
                러너 풀을 불러오는 중...
              </div>
            ) : anonymousPool.length === 0 ? (
              <div className="p-8 text-center bg-white border border-dashed border-[#D4D4D8] rounded-2xl space-y-2">
                <p className="text-sm font-bold text-[#18181B]">아직 등록된 대기 러너가 없습니다</p>
                <p className="text-xs text-[#71717A]">
                  지금 프로필을 등록하시면 첫 번째 매칭 후보로 우선 연결해 드립니다!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {anonymousPool.map((item) => (
                  <div key={item.id} className="p-4 border border-[#E6E4DD] rounded-2xl bg-white space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-black bg-[#18181B] text-white px-2 py-0.5 rounded">
                          #{item.member_code || '0000'}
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
                      <span className="font-mono font-bold text-[#18181B]">{item.pace} {item.mbti ? `/ ${item.mbti}` : ''}</span>
                    </div>

                    {item.personality && item.personality.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {item.personality.map((p, i) => (
                          <span key={i} className="text-[11px] bg-[#FAF9F6] border border-[#E6E4DD] text-[#52525B] px-2 py-0.5 rounded">
                            #{p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between text-[11px] text-[#71717A]">
            <span>이미 신청하신 기존 회원이신가요?</span>
            <button
              type="button"
              onClick={() => {
                setManageMode('PAUSE');
                setShowPauseModal(true);
              }}
              className="font-semibold text-[#52525B] underline underline-offset-4 hover:text-[#18181B]"
            >
              매칭 중단 / 다시 시작
            </button>
          </footer>

        </main>

        {/* 하단 고정 CTA 버튼 */}
        <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto p-4 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#E6E4DD] pb-[calc(1rem+env(safe-area-inset-bottom))] z-20">
          <button
            onClick={() => {
              setRegisterStep(1);
              setShowRegisterModal(true);
            }}
            className="w-full py-3.5 bg-[#18181B] hover:bg-neutral-800 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
          >
            비공개 프로필 등록하고 매칭 신청하기
          </button>
        </div>

        {/* 셀프 매칭 중단 / 재개 모달 */}
        {showPauseModal && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-5">
            <form
              onSubmit={handleSelfManage}
              className="bg-white w-full max-w-sm rounded-2xl p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#18181B]">내 매칭 상태 관리</h3>
                <button
                  type="button"
                  onClick={() => setShowPauseModal(false)}
                  className="text-[#A1A1AA] hover:text-[#18181B] text-lg"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 bg-[#FAF9F6] p-1 rounded-xl border border-[#E6E4DD]">
                <button
                  type="button"
                  onClick={() => setManageMode('PAUSE')}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                    manageMode === 'PAUSE' ? 'bg-[#18181B] text-white shadow-sm' : 'text-[#71717A] hover:text-[#18181B]'
                  }`}
                >
                  일시 중단 (휴면)
                </button>
                <button
                  type="button"
                  onClick={() => setManageMode('RESUME')}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                    manageMode === 'RESUME' ? 'bg-emerald-600 text-white shadow-sm' : 'text-[#71717A] hover:text-[#18181B]'
                  }`}
                >
                  매칭 다시 시작
                </button>
              </div>

              <p className="text-xs text-[#52525B] leading-relaxed">
                {manageMode === 'PAUSE'
                  ? '잠시 소개팅을 쉬고 싶으신 경우, 회원번호와 휴대폰 번호를 입력하시면 즉시 휴면 처리되어 공개 풀에서 제외됩니다.'
                  : '휴면 상태였던 기존 회원님은 회원번호와 휴대폰 번호를 입력하시면 즉시 매칭 대기 상태로 복구됩니다.'}
              </p>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#52525B] mb-1">회원번호 (4자리)</label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    placeholder="예: 3312"
                    value={pauseCode}
                    onChange={(e) => setPauseCode(e.target.value)}
                    className="w-full border border-[#D4D4D8] rounded-xl px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#52525B] mb-1">등록한 휴대폰 번호</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={13}
                    placeholder="010-0000-0000"
                    value={pausePhone}
                    onChange={(e) => setPausePhone(formatPhoneNumber(e.target.value))}
                    className="w-full border border-[#D4D4D8] rounded-xl px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowPauseModal(false)}
                  className="flex-1 py-3 border border-[#E6E4DD] text-[#52525B] text-xs font-bold rounded-xl"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isPausing}
                  className={`flex-1 py-3 text-white text-xs font-bold rounded-xl transition-colors ${
                    manageMode === 'PAUSE' ? 'bg-[#18181B] hover:bg-neutral-800' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {isPausing ? '처리 중...' : manageMode === 'PAUSE' ? '휴면 전환하기' : '매칭 재개하기'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================================================================= */}
        {/* 원스크롤 통합 참가 신청 모달 (STEP 1: 입력 / STEP 2: 확인 & 동의)   */}
        {/* ================================================================= */}
        {showRegisterModal && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden">
              
              <div className="px-6 pt-5 pb-4 border-b border-[#E6E4DD] shrink-0">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#E05A47]">
                      STEP {registerStep} OF 2
                    </span>
                    <h2 className="text-base font-bold text-[#18181B]">
                      {registerStep === 1 ? '내 프로필 & 희망 이상형 한 번에 선택' : '신청서 최종 확인 및 약관 동의'}
                    </h2>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setShowRegisterModal(false)} 
                    className="text-[#A1A1AA] hover:text-[#18181B] text-lg p-1"
                  >
                    ✕
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-1.5">
                  {[1, 2].map(step => (
                    <div 
                      key={step}
                      className={`h-1 rounded-full transition-colors ${
                        step <= registerStep ? 'bg-[#18181B]' : 'bg-[#E6E4DD]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="p-6 overflow-y-auto flex-1 space-y-6">
                
                {/* ---------------- STEP 1: 본인 정보 + 이상형 통합 ---------------- */}
                {registerStep === 1 && (
                  <>
                    {/* 매치 확률 독려 배너 */}
                    <div className="p-3.5 bg-[#E05A47]/10 border border-[#E05A47]/30 rounded-xl text-xs text-[#18181B] leading-relaxed">
                      💡 <strong>Tip!</strong> 아래 선택 옵션을 빠짐없이 채워주실수록 나와 딱 맞는 이상형과 <strong>매칭될 확률이 훨씬 높아집니다!</strong>
                    </div>

                    {/* PART A: 본인 정보 */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-black text-[#18181B] border-b border-[#E6E4DD] pb-2">
                        1. 내 프로필 (비공개)
                      </h3>

                      <div className="p-4 rounded-2xl bg-[#18181B] text-white space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold">
                            휴대폰 번호 (필수) <span className="text-[#E05A47]">*</span>
                          </label>
                          <span className="text-[10px] text-neutral-400">중복 방지 · 연락용</span>
                        </div>
                        <input 
                          type="tel" 
                          inputMode="numeric"
                          required
                          maxLength={13}
                          placeholder="010-0000-0000"
                          value={formData.phone}
                          onChange={e => setFormData({...formData, phone: formatPhoneNumber(e.target.value)})}
                          className="w-full bg-white text-[#18181B] rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold tracking-wide focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#18181B] mb-2">
                          프로필 사진 2장 (필수) <span className="text-[#E05A47]">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {[0, 1].map(idx => (
                            <label 
                              key={idx}
                              className="aspect-[4/4] rounded-2xl bg-[#FAF9F6] border border-dashed border-[#D4D4D8] flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:bg-[#F5F4F0] transition-colors relative"
                            >
                              {photoPreviews[idx] ? (
                                <img src={photoPreviews[idx]} alt={`preview-${idx}`} className="w-full h-full object-cover" />
                              ) : (
                                <div className="text-center p-3">
                                  <span className="block text-lg text-[#A1A1AA] mb-1">+</span>
                                  <span className="text-[11px] font-semibold text-[#52525B]">
                                    {idx === 0 ? '메인 사진 (얼굴/전신)' : '서브 사진 (러닝/일상)'}
                                  </span>
                                </div>
                              )}
                              <input type="file" accept="image/*" onChange={(e) => handlePhotoChange(idx, e)} className="hidden" />
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">닉네임(이름) *</label>
                          <input 
                            type="text" 
                            required
                            placeholder="예: 홍길동"
                            value={formData.nickname}
                            onChange={e => setFormData({...formData, nickname: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">카카오톡 ID (선택)</label>
                          <input 
                            type="text" 
                            placeholder="있을 경우 입력"
                            value={formData.kakao_id}
                            onChange={e => setFormData({...formData, kakao_id: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">성별 *</label>
                          <select 
                            value={formData.gender}
                            onChange={e => setFormData({...formData, gender: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2 py-2 text-sm bg-white"
                          >
                            <option value="남성">남성</option>
                            <option value="여성">여성</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">나이 *</label>
                          <select
                            value={formData.age}
                            onChange={e => setFormData({...formData, age: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2 py-2 text-sm bg-white"
                          >
                            <option value="">선택</option>
                            {Array.from({ length: 30 }, (_, i) => 20 + i).map(ageNum => (
                              <option key={ageNum} value={ageNum}>{ageNum}세</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">키 *</label>
                          <select
                            value={formData.height}
                            onChange={e => setFormData({...formData, height: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2 py-2 text-xs bg-white"
                          >
                            <option value="">선택</option>
                            {HEIGHT_OPTIONS.map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">직업 *</label>
                          <select
                            value={formData.job}
                            onChange={e => setFormData({...formData, job: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="">선택해 주세요</option>
                            {JOB_OPTIONS.map(j => (
                              <option key={j} value={j}>{j}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">학력 *</label>
                          <select
                            value={formData.education}
                            onChange={e => setFormData({...formData, education: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="">선택해 주세요</option>
                            {EDUCATION_OPTIONS.map(edu => (
                              <option key={edu} value={edu}>{edu}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">사는 곳 (활동 지역) *</label>
                          <select
                            value={formData.region}
                            onChange={e => setFormData({...formData, region: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="">선택해 주세요</option>
                            {REGION_OPTIONS.map(r => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">MBTI (선택)</label>
                          <select
                            value={formData.mbti}
                            onChange={e => setFormData({...formData, mbti: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="">선택 안 함</option>
                            {MBTI_OPTIONS.map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* 러닝 스펙 콤보박스 */}
                      <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E6E4DD] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#18181B]">러닝 스펙 및 기록 인증</span>
                          {formData.verified && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                              GPS 인증됨
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] text-[#71717A] mb-1">평균 페이스</label>
                            <select
                              value={formData.pace}
                              onChange={e => setFormData({...formData, pace: e.target.value})}
                              className="w-full bg-white border border-[#D4D4D8] rounded-lg px-2 py-2 text-xs"
                            >
                              <option value="">선택</option>
                              {PACE_OPTIONS.map(p => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#71717A] mb-1">주간 러닝 거리</label>
                            <select
                              value={formData.weekly_km}
                              onChange={e => setFormData({...formData, weekly_km: e.target.value})}
                              className="w-full bg-white border border-[#D4D4D8] rounded-lg px-2 py-2 text-xs"
                            >
                              <option value="">선택</option>
                              {WEEKLY_KM_OPTIONS.map(w => (
                                <option key={w} value={w}>{w}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <label className="block w-full text-center py-2 bg-white border border-[#D4D4D8] rounded-lg text-[11px] font-semibold text-[#18181B] cursor-pointer hover:bg-[#F5F4F0] transition-colors">
                          {isVerifying ? 'AI 기록 분석 중...' : '러닝 앱 기록 캡처로 페이스 인증하기 (선택)'}
                          <input type="file" accept="image/*" onChange={handleRecordVerify} disabled={isVerifying} className="hidden" />
                        </label>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="text-xs font-bold text-[#18181B]">내 성격 키워드 (최소 1개 ~ 최대 3개) *</label>
                          <span className="text-[11px] font-mono font-semibold text-[#71717A]">
                            {formData.personality.length} / 3
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PERSONALITY_OPTIONS.map(item => (
                            <button
                              type="button"
                              key={item}
                              onClick={() => toggleArrayField('personality', item, 3)}
                              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                                formData.personality.includes(item)
                                  ? 'bg-[#18181B] text-white border-[#18181B] font-semibold'
                                  : 'bg-white text-[#52525B] border-[#E6E4DD] hover:border-[#18181B]'
                              }`}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">종교</label>
                          <select
                            value={formData.religion}
                            onChange={e => setFormData({...formData, religion: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2 py-2 text-xs bg-white"
                          >
                            {RELIGION_OPTIONS.map(rel => <option key={rel} value={rel}>{rel}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">흡연</label>
                          <select
                            value={formData.smoking}
                            onChange={e => setFormData({...formData, smoking: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2 py-2 text-xs bg-white"
                          >
                            {SMOKING_OPTIONS.map(smk => <option key={smk} value={smk}>{smk}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#71717A] mb-1">문신</label>
                          <select
                            value={formData.tattoo}
                            onChange={e => setFormData({...formData, tattoo: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2 py-2 text-xs bg-white"
                          >
                            {TATTOO_OPTIONS.map(tat => <option key={tat} value={tat}>{tat}</option>)}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#18181B] mb-1">
                          피하고 싶은 소속 크루 / 직장·학교 (선택)
                        </label>
                        <input
                          type="text"
                          placeholder="지인 매칭 방지용 (비공개)"
                          value={formData.avoid_affiliation}
                          onChange={e => setFormData({...formData, avoid_affiliation: e.target.value})}
                          className="w-full border border-[#D4D4D8] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#18181B]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                          자기소개 (선택 — 비워두셔도 괜찮아요)
                        </label>
                        <textarea 
                          rows={2}
                          placeholder="어떤 말을 써야 할지 고민되신다면 비워두셔도 됩니다!"
                          value={formData.bio}
                          onChange={e => setFormData({...formData, bio: e.target.value})}
                          className="w-full border border-[#D4D4D8] rounded-xl p-3 text-xs focus:outline-none focus:border-[#18181B]"
                        />
                      </div>
                    </div>

                    {/* PART B: 희망하는 상대방 조건 (한 페이지에 통합) */}
                    <div className="space-y-4 pt-4 border-t-2 border-dashed border-[#E6E4DD]">
                      <div>
                        <h3 className="text-sm font-black text-[#18181B]">
                          2. 희망하는 파트너 조건 (선택형)
                        </h3>
                        <p className="text-[11px] text-[#71717A] mt-0.5">
                          원하는 옵션을 많이 선택할수록 이상형과 매칭될 확률이 올라갑니다.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 연령/출생연도</label>
                          <select
                            value={formData.ideal_birth_year}
                            onChange={e => setFormData({...formData, ideal_birth_year: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            {IDEAL_YEAR_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 키</label>
                          <select
                            value={formData.ideal_height}
                            onChange={e => setFormData({...formData, ideal_height: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            {IDEAL_HEIGHT_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 직업군</label>
                          <select
                            value={formData.ideal_job}
                            onChange={e => setFormData({...formData, ideal_job: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="무관">무관</option>
                            {JOB_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 학력</label>
                          <select
                            value={formData.ideal_education}
                            onChange={e => setFormData({...formData, ideal_education: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="무관">무관</option>
                            {EDUCATION_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 활동 지역</label>
                          <select
                            value={formData.ideal_region}
                            onChange={e => setFormData({...formData, ideal_region: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="무관">무관</option>
                            {REGION_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 MBTI</label>
                          <select
                            value={formData.ideal_mbti}
                            onChange={e => setFormData({...formData, ideal_mbti: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="">무관</option>
                            {MBTI_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 종교</label>
                          <select
                            value={formData.ideal_religion}
                            onChange={e => setFormData({...formData, ideal_religion: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="무관">무관</option>
                            {RELIGION_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-1">희망 흡연 여부</label>
                          <select
                            value={formData.ideal_smoking}
                            onChange={e => setFormData({...formData, ideal_smoking: e.target.value})}
                            className="w-full border border-[#D4D4D8] rounded-lg px-2.5 py-2 text-xs bg-white"
                          >
                            <option value="무관">무관</option>
                            {SMOKING_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="text-xs font-bold text-[#18181B]">희망하는 상대방 성격 (최대 3개)</label>
                          <span className="text-[11px] font-mono text-[#71717A]">{formData.ideal_personality.length} / 3</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PERSONALITY_OPTIONS.map(item => (
                            <button
                              type="button"
                              key={item}
                              onClick={() => toggleArrayField('ideal_personality', item, 3)}
                              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                                formData.ideal_personality.includes(item)
                                  ? 'bg-[#18181B] text-white border-[#18181B] font-semibold'
                                  : 'bg-white text-[#52525B] border-[#E6E4DD] hover:border-[#18181B]'
                              }`}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                          추가로 바라는 점 (선택)
                        </label>
                        <textarea 
                          rows={2}
                          placeholder="비워두셔도 선택하신 옵션으로 매칭해 드립니다."
                          value={formData.ideal_description}
                          onChange={e => setFormData({...formData, ideal_description: e.target.value})}
                          className="w-full border border-[#D4D4D8] rounded-xl p-3 text-xs focus:outline-none focus:border-[#18181B]"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* ---------------- STEP 2: 최종 확인 & 필수 동의 ---------------- */}
                {registerStep === 2 && (
                  <div className="space-y-4">
                    <div className="border border-[#E6E4DD] rounded-2xl p-4 bg-white space-y-3">
                      <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-2">
                        <span className="text-xs font-bold text-[#18181B]">1. 내 프로필 요약 (비공개)</span>
                        <button type="button" onClick={() => setRegisterStep(1)} className="text-[11px] text-[#71717A] underline">
                          수정
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex -space-x-2">
                          {photoPreviews.map((src, i) => src && (
                            <img key={i} src={src} alt="" className="w-14 h-14 rounded-xl object-cover border-2 border-white shadow-sm" />
                          ))}
                        </div>
                        <div>
                          <div className="font-bold text-base text-[#18181B]">
                            {formData.nickname}, {formData.age}세 ({formData.gender})
                          </div>
                          <div className="text-xs text-[#52525B]">
                            {formData.height} · {formData.job} · {formData.education}
                          </div>
                          <div className="text-xs font-mono font-bold text-[#18181B] mt-0.5">
                            {formData.phone}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-center bg-[#FAF9F6] p-2.5 rounded-xl text-xs">
                        <div><span className="text-[#71717A] block text-[10px]">거주지</span><span className="font-semibold">{formData.region}</span></div>
                        <div><span className="text-[#71717A] block text-[10px]">페이스</span><span className="font-semibold">{formData.pace || '미선택'}</span></div>
                        <div><span className="text-[#71717A] block text-[10px]">MBTI</span><span className="font-semibold">{formData.mbti || '미선택'}</span></div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {formData.personality.map((p, i) => (
                          <span key={i} className="text-[11px] font-semibold bg-[#FAF9F6] border border-[#E6E4DD] px-2.5 py-1 rounded-md">
                            #{p}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="border border-[#E6E4DD] rounded-2xl p-4 bg-[#FAF9F6]/70 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-2">
                        <span className="font-bold text-[#18181B]">2. 희망 파트너 조건</span>
                        <button type="button" onClick={() => setRegisterStep(1)} className="text-[11px] text-[#71717A] underline">
                          수정
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div><span className="text-[#71717A] block text-[10px]">연령</span><span className="font-semibold">{formData.ideal_birth_year}</span></div>
                        <div><span className="text-[#71717A] block text-[10px]">키</span><span className="font-semibold">{formData.ideal_height}</span></div>
                        <div><span className="text-[#71717A] block text-[10px]">직업</span><span className="font-semibold">{formData.ideal_job}</span></div>
                        <div><span className="text-[#71717A] block text-[10px]">학력</span><span className="font-semibold">{formData.ideal_education}</span></div>
                        <div><span className="text-[#71717A] block text-[10px]">지역</span><span className="font-semibold">{formData.ideal_region}</span></div>
                        <div><span className="text-[#71717A] block text-[10px]">종교 / 흡연</span><span className="font-semibold">{formData.ideal_religion} / {formData.ideal_smoking}</span></div>
                      </div>
                    </div>

                    {/* 필수 동의 체크박스 */}
                    <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E6E4DD] space-y-2.5">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#18181B]">
                        <input
                          type="checkbox"
                          checked={agreePrivacy}
                          onChange={(e) => setAgreePrivacy(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#18181B]"
                        />
                        <span>
                          <strong>[필수]</strong> 개인정보 수집 및 이용 동의 (1:1 매칭 주선 및 연락 목적, 휴면/탈퇴 요청 시 파기)
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#18181B]">
                        <input
                          type="checkbox"
                          checked={agreeThirdParty}
                          onChange={(e) => setAgreeThirdParty(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#18181B]"
                        />
                        <span>
                          <strong>[필수]</strong> 매칭 후보 상대방에게 비공개 프로필 정보 및 등록 사진 제공 동의
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#18181B]">
                        <input
                          type="checkbox"
                          checked={agreeInstagram}
                          onChange={(e) => setAgreeInstagram(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#18181B]"
                        />
                        <span>
                          <strong>[필수]</strong> 공식 인스타그램 소개 콘텐츠 노출 동의 (<strong>얼굴은 반드시 모자이크 처리</strong>하여 익명 스펙 위주로 게시)
                        </span>
                      </label>
                    </div>
                  </div>
                )}

              </div>

              <div className="p-4 border-t border-[#E6E4DD] bg-white flex gap-2 shrink-0">
                {registerStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setRegisterStep(1)}
                    className="px-5 py-3.5 border border-[#D4D4D8] text-[#52525B] text-xs font-bold rounded-xl hover:bg-[#FAF9F6]"
                  >
                    이전
                  </button>
                )}
                {registerStep === 1 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    disabled={isCheckingPhone}
                    className="flex-1 py-3.5 bg-[#18181B] hover:bg-neutral-800 text-white text-xs font-bold rounded-xl transition-colors"
                  >
                    {isCheckingPhone ? '번호 확인 중...' : '입력 완료 및 최종 확인하기'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={isSubmitting || !allAgreed}
                    className={`flex-1 py-3.5 text-sm font-bold rounded-xl transition-colors ${
                      allAgreed
                        ? 'bg-[#18181B] hover:bg-neutral-800 text-white'
                        : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                    }`}
                  >
                    {isSubmitting ? '신청서 제출 중...' : '참가 신청 완료하기'}
                  </button>
                )}
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}