import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

// ⚠️ 실제 운영하실 카카오톡 오픈채팅 URL로 교체해 주세요
const KAKAO_OPENCHAT_URL = 'https://open.kakao.com/o/본인오픈채팅코드';

// 📌 public/images/ 폴더에 넣으신 실제 사진 경로 (인트로에서 사용)
const GALLERY_IMAGES = {
  intro: '/images/intro.jpg',
  card1: '/images/card-1.jpg',
  card2: '/images/card-2.jpg',
  card3: '/images/card-3.jpg',
  card4: '/images/card-4.jpg',
  card5: '/images/card-5.jpg',
};

const INTRO_LAYERS = [
  { src: GALLERY_IMAGES.card1, frameClass: 'inset-0 rounded-none' },
  { src: GALLERY_IMAGES.card2, frameClass: 'inset-[6%] sm:inset-[7%] rounded-2xl shadow-2xl' },
  { src: GALLERY_IMAGES.card4, frameClass: 'inset-[12%] sm:inset-[14%] rounded-2xl shadow-2xl' },
  { src: GALLERY_IMAGES.card5, frameClass: 'inset-[18%] sm:inset-[21%] rounded-3xl shadow-2xl' },
  { src: GALLERY_IMAGES.card3, frameClass: 'inset-[24%] sm:inset-[28%] rounded-3xl shadow-2xl' },
  { src: GALLERY_IMAGES.intro, frameClass: 'inset-0 rounded-none', isContain: true },
];

const PERSONALITY_OPTIONS = ['활발한', '다정한', '유머러스한', '섬세한', '진지한', '책임감 있는', '즉흥적인', '차분한', '긍정적인', '계획적인'];
const RELIGION_OPTIONS = ['무교', '기독교', '천주교', '불교', '기타'];
const SMOKING_OPTIONS = ['비흡연', '전자담배', '흡연'];
const TATTOO_OPTIONS = ['없음', '작은 타투', '있음'];

const MBTI_OPTIONS = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
const HEIGHT_OPTIONS = ['155cm 이하', '156~160', '161~165', '166~170', '171~175', '176~180', '181~185', '186cm 이상'];
const EDUCATION_OPTIONS = ['고졸', '전문대졸', '대졸', '석사', '박사', '기타'];
const JOB_OPTIONS = ['일반 직장인', '대기업/외국계', '공기업/공무원', '전문직(의사/변호사 등)', 'IT/개발/디자인', '금융/회계', '사업/자영업', '프리랜서', '학생/취준생', '기타'];
const REGION_OPTIONS = [
  '서울 강남/서초', '서울 송파/강동', '서울 광진/성동', '서울 용산/중구/종로', '서울 마포/서대문/은평',
  '서울 영등포/구로/금천', '서울 동대문/성북/강북', '서울 노원/도봉/중랑', '서울 동작/관악/양천/강서',
  '경기 성남/분당/판교', '경기 수원/용인/화성', '경기 고양/파주/김포', '경기 하남/구리/남양주', '경기 부천/안양/인천', '기타 지역'
];
const PACE_OPTIONS = ["4'30\" 미만", "4'30\"~5'00\"", "5'00\"~5'30\"", "5'30\"~6'00\"", "6'00\"~6'30\"", "6'30\" 이상"];
const WEEKLY_KM_OPTIONS = ['10km 미만', '10~20km', '20~30km', '30~50km', '50km 이상'];

const BIRTH_YEAR_OPTIONS = Array.from({ length: 28 }, (_, i) => 2007 - i);

const IDEAL_YEAR_OPTIONS = ['무관', '동갑~연상', '동갑~연하', '90~93년생', '94~96년생', '97~99년생', '00~03년생'];
const IDEAL_HEIGHT_OPTIONS = ['무관', '155~165', '160~170', '165~175', '170~180', '175cm↑', '180cm↑'];
const IDEAL_STYLE_OPTIONS = [
  '강아지상', '고양이상', '순둥/선한 인상', '웃는 상',
  '시크/도회적', '꾸안꾸 스타일', '단정/깔끔함', '스포티한 매력',
  '슬림/탄탄함', '듬직한 체격', '대화 잘 통하는', '자기관리 철저'
];

const formatPhoneNumber = (value) => {
  const nums = value.replace(/\D/g, '').slice(0, 11);
  if (nums.length <= 3) return nums;
  if (nums.length <= 7) return `${nums.slice(0, 3)}-${nums.slice(3)}`;
  return `${nums.slice(0, 3)}-${nums.slice(3, 7)}-${nums.slice(7)}`;
};

// 출생연도 표시 포맷 (1997 -> 97년생)
const formatBirthYear = (val) => {
  if (!val) return '-';
  const num = Number(val);
  if (num >= 1900 && num <= 2100) {
    return `${String(num).slice(2)}년생`;
  }
  return `${num}세`;
};

// 소프트 다크 테마용 Pill 버튼
const PillButton = ({ active, onClick, children, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 py-2 rounded-full text-xs border transition-all duration-150 ${
      active
        ? 'bg-white text-[#18181B] border-white font-bold shadow-sm'
        : 'bg-[#2C2C31] text-neutral-200 border-white/20 hover:border-white/50 hover:text-white'
    } ${className}`}
  >
    {children}
  </button>
);

// 슬림 궤도 애니메이션 (배경 장식용)
const CompactOrbitVisual = () => {
  const orbitPath = 'M 55,80 A 165,38 0 1,0 385,80 A 165,38 0 1,0 55,80 Z';

  return (
    <svg
      viewBox="0 0 440 160"
      className="w-full max-w-md h-auto mx-auto opacity-90 pointer-events-none"
      aria-hidden="true"
    >
      <g transform="rotate(-10 220 80)">
        <path
          id="pmOrbitPathCompact"
          d={orbitPath}
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1"
        />
        <circle r="4" fill="#FFFFFF">
          <animateMotion dur="9s" repeatCount="indefinite" begin="0s">
            <mpath href="#pmOrbitPathCompact" />
          </animateMotion>
        </circle>
        <circle r="3" fill="#FFFFFF" opacity="0.9">
          <animateMotion dur="9s" repeatCount="indefinite" begin="-2.25s">
            <mpath href="#pmOrbitPathCompact" />
          </animateMotion>
        </circle>
        <circle r="4.5" fill="#EA3800">
          <animateMotion dur="9s" repeatCount="indefinite" begin="-4.5s">
            <mpath href="#pmOrbitPathCompact" />
          </animateMotion>
        </circle>
        <circle r="3" fill="#FFFFFF" opacity="0.85">
          <animateMotion dur="9s" repeatCount="indefinite" begin="-6.75s">
            <mpath href="#pmOrbitPathCompact" />
          </animateMotion>
        </circle>
      </g>
    </svg>
  );
};

export default function RunMatch() {
  const [showIntro, setShowIntro] = useState(true);
  const [introStep, setIntroStep] = useState(0);
  const [introFadingOut, setIntroFadingOut] = useState(false);

  const [activeTab, setActiveTab] = useState('HOME');
  const [anonymousPool, setAnonymousPool] = useState([]);
  const [poolLoading, setPoolLoading] = useState(true);
  const [submittedCode, setSubmittedCode] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [applyStep, setApplyStep] = useState(1);
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeThirdParty, setAgreeThirdParty] = useState(false);
  const [agreeInstagram, setAgreeInstagram] = useState(false);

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
    ideal_birth_year: '무관',
    ideal_height: '무관',
    ideal_job: '무관',
    ideal_region: '무관',
    ideal_education: '무관',
    ideal_religion: '무관',
    ideal_smoking: '무관',
    ideal_mbti: '무관',
    ideal_style: [],
    ideal_personality: [],
    ideal_description: ''
  });

  const maleCount = anonymousPool.filter((item) => item.gender === '남성').length;
  const femaleCount = anonymousPool.filter((item) => item.gender === '여성').length;

  useEffect(() => {
    if (!showIntro) return;

    const isLast = introStep >= INTRO_LAYERS.length - 1;

    if (!isLast) {
      const timer = setTimeout(() => {
        setIntroStep((prev) => prev + 1);
      }, 240);
      return () => clearTimeout(timer);
    }

    const fadeTimer = setTimeout(() => {
      setIntroFadingOut(true);
    }, 850);

    const endTimer = setTimeout(() => {
      setShowIntro(false);
    }, 1350);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
    };
  }, [introStep, showIntro]);

  const skipIntro = () => {
    setIntroFadingOut(true);
    setTimeout(() => setShowIntro(false), 300);
  };

  const fetchAnonymousPool = async () => {
    setPoolLoading(true);
    try {
      const { data, error } = await supabase
        .from('public_runner_pool')
        .select('id, member_code, gender, age, region, course, pace, mbti, personality, verified')
        .order('created_at', { ascending: false })
        .limit(100);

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

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'APPLY') setApplyStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
      alert('매칭 진행을 위해 얼굴이 잘 보이는 메인 사진과 서브 사진(총 2장)을 등록해 주세요.');
      return;
    }
    if (!formData.nickname.trim()) {
      alert('이름을 입력해 주세요.');
      return;
    }
    if (!formData.age) {
      alert('출생연도를 선택해 주세요.');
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
    if (!formData.mbti) {
      alert('MBTI를 선택해 주세요.');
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

    setApplyStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

      const mergedIdealDescription = [
        formData.ideal_style.length > 0 ? `[선호 스타일: ${formData.ideal_style.join(', ')}]` : '',
        formData.ideal_description.trim()
      ].filter(Boolean).join('\n');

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
          mbti: formData.mbti,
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
          ideal_description: mergedIdealDescription,
          match_status: '심사/매칭대기'
        }]);

      if (insertError) throw insertError;

      setAgreePrivacy(false);
      setAgreeThirdParty(false);
      setAgreeInstagram(false);
      setSubmittedCode(newMemberCode);
      fetchAnonymousPool();
      setShowSuccessModal(true);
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
    <div className="min-h-screen bg-[#18181B] text-white font-sans relative overflow-x-hidden">

      {/* ================================================================= */}
      {/* 1. 풀스크린 인트로                                                 */}
      {/* ================================================================= */}
      {showIntro && (
        <div
          onClick={skipIntro}
          className={`fixed inset-0 z-50 w-screen h-screen bg-[#18181B] overflow-hidden cursor-pointer transition-opacity duration-500 ${
            introFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {INTRO_LAYERS.map((layer, idx) => {
            const isVisible = idx <= introStep;
            return (
              <div
                key={`${layer.src}-${idx}`}
                className={`absolute overflow-hidden transition-all duration-500 ease-out ${layer.frameClass} ${
                  isVisible
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-90 pointer-events-none'
                }`}
                style={{ zIndex: idx + 1 }}
              >
                {layer.isContain ? (
                  <>
                    <img
                      src={layer.src}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-75"
                    />
                    <img
                      src={layer.src}
                      alt="PACE MATE"
                      className="relative z-10 w-full h-full object-contain"
                    />
                  </>
                ) : (
                  <img
                    src={layer.src}
                    alt={`intro-layer-${idx}`}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            );
          })}

          <span className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[100] text-[11px] font-mono text-white/80 bg-black/45 backdrop-blur-sm px-3 py-1 rounded-full tracking-[0.2em] uppercase whitespace-nowrap">
            {String(introStep + 1).padStart(2, '0')} / {String(INTRO_LAYERS.length).padStart(2, '0')} · Tap to skip
          </span>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. 상단 플로팅 필 메뉴 (소프트 다크 글래스)                        */}
      {/* ================================================================= */}
      <header className="fixed top-4 left-0 right-0 z-40 px-4 flex justify-center">
        <nav className="bg-[#222226]/90 backdrop-blur-md border border-white/20 rounded-full px-2 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => switchTab('HOME')}
            className="px-3.5 py-1.5 text-sm font-black tracking-tight text-white whitespace-nowrap"
          >
            PACE MATE
          </button>

          <div className="h-4 w-px bg-white/20 hidden sm:block" />

          <button
            type="button"
            onClick={() => switchTab('POOL')}
            className={`px-3 py-1.5 text-xs rounded-full transition-colors whitespace-nowrap ${
              activeTab === 'POOL'
                ? 'font-bold text-white bg-white/15'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            대기 풀
          </button>

          <button
            type="button"
            onClick={() => switchTab('MANAGE')}
            className={`px-3 py-1.5 text-xs rounded-full transition-colors whitespace-nowrap ${
              activeTab === 'MANAGE'
                ? 'font-bold text-white bg-white/15'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            상태 관리
          </button>

          <button
            type="button"
            onClick={() => switchTab('APPLY')}
            className="px-4 py-2 bg-[#EA3800] hover:bg-[#ff4d14] text-white text-xs font-bold rounded-full transition-colors whitespace-nowrap ml-1"
          >
            참가 신청
          </button>
        </nav>
      </header>

      {/* ================================================================= */}
      {/* 3. 메인 콘텐츠                                                    */}
      {/* ================================================================= */}
      <main className={activeTab === 'HOME' ? 'pb-14' : 'pt-24 pb-20'}>

        {/* ---------------- HOME: 소프트 다크 궤도 + 한눈에 보이는 밀도 ---------------- */}
        {activeTab === 'HOME' && (
          <div>
            {/* 상단 히어로: 궤도 비주얼 + 핵심 헤드라인 */}
            <section className="w-full pt-20 pb-6 px-6 relative overflow-hidden">
              <div className="max-w-2xl mx-auto relative">
                <div className="opacity-80">
                  <CompactOrbitVisual />
                </div>

                <div className="text-center space-y-2.5 -mt-20 sm:-mt-28 relative z-10 pb-2">
                  <span className="inline-block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-200 border border-white/25 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm">
                    100% 사진 비공개 · 매니저 1:1 카카오톡 주선
                  </span>
                  <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-snug text-white">
                    같은 페이스, 같은 코스를<br />달리는 사람과의 자연스러운 만남.
                  </h1>
                  <p className="text-xs text-neutral-300 max-w-md mx-auto leading-relaxed">
                    신청서를 등록하면 고유 번호(#)가 발급되며, 매니저가 직접 검토해 카카오톡으로 1:1 프로필 카드를 전달해 드립니다.
                  </p>
                </div>
              </div>
            </section>

            {/* 하단 영역: 한눈에 들어오는 통계 바 + CTA + 진행 방식 */}
            <section className="max-w-2xl mx-auto px-5 pt-2 space-y-5">

              {/* 신청 완료 배너 (있을 경우만 표시) */}
              {submittedCode && (
                <div className="p-3.5 bg-[#222226] border-2 border-white/40 rounded-2xl flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="text-neutral-300 block">신청 완료 · 내 번호</span>
                    <span className="font-mono font-black text-base text-white">
                      #{submittedCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('POOL')}
                    className="px-4 py-2 bg-white text-[#18181B] text-xs font-bold rounded-full hover:bg-neutral-200 whitespace-nowrap"
                  >
                    대기 풀 보기 →
                  </button>
                </div>
              )}

              {/* 1. 현황 요약 바: 가로 3칸 한 줄 */}
              <div className="grid grid-cols-3 border-2 border-white/30 py-4 text-center bg-[#222226] rounded-2xl shadow-sm">
                <button
                  type="button"
                  onClick={() => switchTab('POOL')}
                  className="hover:opacity-75 transition-opacity"
                >
                  <span className="block text-[11px] text-neutral-300 mb-0.5">매칭 대기 풀</span>
                  <span className="text-lg sm:text-xl font-black text-white">
                    {poolLoading ? '-' : `${anonymousPool.length}명`}
                  </span>
                </button>

                <div className="border-x border-white/20 px-1">
                  <span className="block text-[11px] text-neutral-300 mb-0.5">현재 성비</span>
                  <span className="text-sm sm:text-lg font-black text-white">
                    {poolLoading ? '-' : `남 ${maleCount} : 여 ${femaleCount}`}
                  </span>
                </div>

                <div>
                  <span className="block text-[11px] text-neutral-300 mb-0.5">주선 비용</span>
                  <span className="text-base sm:text-lg font-black text-[#FF5722]">
                    오픈 무료
                  </span>
                </div>
              </div>

              {/* 2. 메인 액션 버튼 (신청 전/후 동적 전환) */}
              <div className="flex gap-2">
                {submittedCode ? (
                  <button
                    type="button"
                    onClick={() => switchTab('POOL')}
                    className="flex-1 py-3.5 bg-white hover:bg-neutral-200 text-[#18181B] text-sm font-bold rounded-full transition-colors"
                  >
                    현재 매칭 대기 풀 둘러보기 →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchTab('APPLY')}
                    className="flex-1 py-3.5 bg-white hover:bg-neutral-200 text-[#18181B] text-sm font-bold rounded-full transition-colors"
                  >
                    비공개 프로필 등록하고 매칭 신청하기 →
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenKakaoWithCopy}
                  className="px-4 py-3.5 bg-[#222226] border border-white/25 hover:border-white/55 text-white text-xs font-bold rounded-full transition-colors whitespace-nowrap"
                >
                  카톡 문의
                </button>
              </div>

              {/* 3. 진행 방식 01 ~ 03 */}
              <div className="pt-2">
                <h2 className="text-[11px] font-mono uppercase tracking-widest text-neutral-400 mb-2">
                  PACE MATE 매칭 진행 방식
                </h2>
                <div className="divide-y divide-white/15 border-t border-b border-white/20">
                  <div className="py-3 flex items-center gap-3.5">
                    <span className="text-[11px] font-mono font-bold text-[#FF6B3D] bg-[#EA3800]/20 px-2 py-0.5 rounded shrink-0">
                      01
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">비공개 신청서 & 사진 2장 등록</div>
                      <p className="text-xs text-neutral-300">등록 즉시 나만의 4자리 회원번호(#XXXX)가 발급됩니다.</p>
                    </div>
                  </div>

                  <div className="py-3 flex items-center gap-3.5">
                    <span className="text-[11px] font-mono font-bold text-[#FF6B3D] bg-[#EA3800]/20 px-2 py-0.5 rounded shrink-0">
                      02
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">매니저 1:1 이상형·페이스 교차 검토</div>
                      <p className="text-xs text-neutral-300">주력 코스와 연령대, 성향 조건을 바탕으로 적합한 상대를 선별합니다.</p>
                    </div>
                  </div>

                  <div className="py-3 flex items-center gap-3.5">
                    <span className="text-[11px] font-mono font-bold text-[#FF6B3D] bg-[#EA3800]/20 px-2 py-0.5 rounded shrink-0">
                      03
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">상호 수락 시 1:1 카카오톡 연결</div>
                      <p className="text-xs text-neutral-300">양측 모두 동의한 경우에만 연락처를 교환해 만남을 시작합니다.</p>
                    </div>
                  </div>
                </div>
              </div>

            </section>
          </div>
        )}

        {/* ---------------- APPLY: 원스크롤 2단계 신청 (선명한 스텝 테두리) ---------------- */}
        {activeTab === 'APPLY' && (
          <div className="max-w-lg mx-auto px-4 space-y-5">
            <div className="flex items-end justify-between pt-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                  STEP {applyStep} OF 2
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  {applyStep === 1 ? '프로필 & 이상형 등록' : '최종 확인 및 동의'}
                </h2>
              </div>
              <div className="flex gap-1.5">
                {[1, 2].map((s) => (
                  <div
                    key={s}
                    className={`h-1.5 w-8 rounded-full transition-colors ${
                      s <= applyStep ? 'bg-[#EA3800]' : 'bg-white/25'
                    }`}
                  />
                ))}
              </div>
            </div>

            {applyStep === 1 ? (
              <>
                <div className="p-3.5 bg-[#222226] border-2 border-white/30 rounded-2xl text-xs text-neutral-200 leading-relaxed">
                  선택 옵션을 많이 채워주실수록 나와 딱 맞는 이상형과 <strong className="text-white">매칭될 확률이 높아집니다.</strong>
                </div>

                {/* 카드 1: 사진 및 연락처 */}
                <div className="bg-[#222226] rounded-3xl p-5 border-2 border-white/40 space-y-4">
                  <span className="text-xs font-mono font-bold text-white/90 block border-b border-white/25 pb-2.5">
                    01 · CONTACT & PHOTO
                  </span>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-100 mb-1">휴대폰 번호 *</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={13}
                      placeholder="010-0000-0000"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: formatPhoneNumber(e.target.value) })}
                      className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl px-4 py-3 text-sm font-mono font-bold focus:outline-none focus:border-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-100 mb-1">프로필 사진 2장 *</label>
                    <p className="text-[11px] text-neutral-300 mb-2.5 leading-relaxed">
                      매칭 검토를 위해 <strong className="text-white">얼굴이 잘 보이는 사진</strong>을 올려주세요. 웹사이트에는 공개되지 않으며, <strong className="text-white">인스타그램 게시 시 얼굴은 모자이크 처리</strong>됩니다.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[0, 1].map(idx => (
                        <label
                          key={idx}
                          className="aspect-square rounded-2xl bg-[#2C2C31] border border-dashed border-white/30 flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:border-white/70 transition-colors"
                        >
                          {photoPreviews[idx] ? (
                            <img src={photoPreviews[idx]} alt={`preview-${idx}`} className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-center p-3">
                              <span className="block text-2xl text-neutral-300 mb-1">+</span>
                              <span className="text-[11px] font-semibold text-neutral-100 block">
                                {idx === 0 ? '메인 사진' : '서브 사진'}
                              </span>
                              <span className="text-[10px] text-neutral-400">
                                {idx === 0 ? '얼굴 잘 보이는 사진' : '러닝 · 일상 · 전신'}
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
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1">이름 *</label>
                      <input
                        type="text"
                        required
                        placeholder="예: 홍길동"
                        value={formData.nickname}
                        onChange={e => setFormData({ ...formData, nickname: e.target.value })}
                        className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1">카톡 ID (선택)</label>
                      <input
                        type="text"
                        placeholder="있을 경우 입력"
                        value={formData.kakao_id}
                        onChange={e => setFormData({ ...formData, kakao_id: e.target.value })}
                        className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-white"
                      />
                    </div>
                  </div>
                </div>

                {/* 카드 2: 내 기본 정보 */}
                <div className="bg-[#222226] rounded-3xl p-5 border-2 border-white/40 space-y-4">
                  <span className="text-xs font-mono font-bold text-white/90 block border-b border-white/25 pb-2.5">
                    02 · MY PROFILE
                  </span>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">성별 *</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['남성', '여성'].map(g => (
                          <PillButton
                            key={g}
                            active={formData.gender === g}
                            onClick={() => setFormData({ ...formData, gender: g })}
                            className="w-full py-2.5"
                          >
                            {g}
                          </PillButton>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">출생연도 *</label>
                      <select
                        value={formData.age}
                        onChange={e => setFormData({ ...formData, age: e.target.value })}
                        className="w-full bg-[#2C2C31] border border-white/25 text-white rounded-full px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-white"
                      >
                        <option value="" className="bg-[#222226]">선택</option>
                        {BIRTH_YEAR_OPTIONS.map(year => (
                          <option key={year} value={year} className="bg-[#222226]">{year}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">키 *</label>
                    <div className="flex flex-wrap gap-1.5">
                      {HEIGHT_OPTIONS.map(h => (
                        <PillButton key={h} active={formData.height === h} onClick={() => setFormData({ ...formData, height: h })}>
                          {h}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">학력 *</label>
                    <div className="flex flex-wrap gap-1.5">
                      {EDUCATION_OPTIONS.map(edu => (
                        <PillButton key={edu} active={formData.education === edu} onClick={() => setFormData({ ...formData, education: edu })}>
                          {edu}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">직업 *</label>
                      <select
                        value={formData.job}
                        onChange={e => setFormData({ ...formData, job: e.target.value })}
                        className="w-full bg-[#2C2C31] border border-white/25 text-white rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-white"
                      >
                        <option value="" className="bg-[#222226]">선택해 주세요</option>
                        {JOB_OPTIONS.map(j => <option key={j} value={j} className="bg-[#222226]">{j}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">사는 곳 *</label>
                      <select
                        value={formData.region}
                        onChange={e => setFormData({ ...formData, region: e.target.value })}
                        className="w-full bg-[#2C2C31] border border-white/25 text-white rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-white"
                      >
                        <option value="" className="bg-[#222226]">선택해 주세요</option>
                        {REGION_OPTIONS.map(r => <option key={r} value={r} className="bg-[#222226]">{r}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[11px] font-semibold text-neutral-200">MBTI *</label>
                      <span className="text-[11px] font-mono font-bold text-[#FF6B3D]">
                        {formData.mbti || '선택 안 됨'}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {MBTI_OPTIONS.map((m) => (
                        <PillButton
                          key={m}
                          active={formData.mbti === m}
                          onClick={() => setFormData({ ...formData, mbti: m })}
                          className="w-full py-2 text-[11px] font-mono text-center px-0"
                        >
                          {m}
                        </PillButton>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 카드 3: 러닝 & 성향 */}
                <div className="bg-[#222226] rounded-3xl p-5 border-2 border-white/40 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/25 pb-2.5">
                    <span className="text-xs font-mono font-bold text-white/90">
                      03 · RUNNING & VIBE
                    </span>
                    {formData.verified && (
                      <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                        GPS 인증됨
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">평균 페이스</label>
                    <div className="flex flex-wrap gap-1.5">
                      {PACE_OPTIONS.map(p => (
                        <PillButton key={p} active={formData.pace === p} onClick={() => setFormData({ ...formData, pace: p })}>
                          {p}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">주간 거리</label>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKLY_KM_OPTIONS.map(w => (
                        <PillButton key={w} active={formData.weekly_km === w} onClick={() => setFormData({ ...formData, weekly_km: w })}>
                          {w}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <label className="block w-full text-center py-2.5 bg-[#2C2C31] border border-dashed border-white/30 rounded-xl text-[11px] font-semibold text-neutral-100 cursor-pointer hover:border-white/70">
                    {isVerifying ? 'AI 기록 분석 중...' : '러닝 앱 기록 캡처로 인증하기 (선택)'}
                    <input type="file" accept="image/*" onChange={handleRecordVerify} disabled={isVerifying} className="hidden" />
                  </label>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[11px] font-semibold text-neutral-200">내 성격 키워드 (최소 1개 ~ 최대 3개) *</label>
                      <span className="text-[11px] font-mono text-neutral-300">
                        {formData.personality.length} / 3
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PERSONALITY_OPTIONS.map(item => (
                        <PillButton
                          key={item}
                          active={formData.personality.includes(item)}
                          onClick={() => toggleArrayField('personality', item, 3)}
                        >
                          #{item}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">종교</label>
                    <div className="flex flex-wrap gap-1.5">
                      {RELIGION_OPTIONS.map(rel => (
                        <PillButton key={rel} active={formData.religion === rel} onClick={() => setFormData({ ...formData, religion: rel })}>
                          {rel}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">흡연</label>
                      <div className="flex flex-wrap gap-1">
                        {SMOKING_OPTIONS.map(smk => (
                          <PillButton key={smk} active={formData.smoking === smk} onClick={() => setFormData({ ...formData, smoking: smk })} className="px-2.5 py-1.5">
                            {smk}
                          </PillButton>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">문신</label>
                      <div className="flex flex-wrap gap-1">
                        {TATTOO_OPTIONS.map(tat => (
                          <PillButton key={tat} active={formData.tattoo === tat} onClick={() => setFormData({ ...formData, tattoo: tat })} className="px-2.5 py-1.5">
                            {tat}
                          </PillButton>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1">지인 회피 소속 크루·직장 (선택)</label>
                    <input
                      type="text"
                      placeholder="마주치고 싶지 않은 소속 (비공개)"
                      value={formData.avoid_affiliation}
                      onChange={e => setFormData({ ...formData, avoid_affiliation: e.target.value })}
                      className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1">한 줄 자기소개 (선택)</label>
                    <textarea
                      rows={2}
                      placeholder="부담 없이 비워두셔도 괜찮아요!"
                      value={formData.bio}
                      onChange={e => setFormData({ ...formData, bio: e.target.value })}
                      className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl p-3 text-xs focus:outline-none focus:border-white"
                    />
                  </div>
                </div>

                {/* 카드 4: 희망 파트너 조건 (이상형) */}
                <div className="bg-[#222226] rounded-3xl p-5 border-2 border-white/40 space-y-4">
                  <span className="text-xs font-mono font-bold text-white/90 block border-b border-white/25 pb-2.5">
                    04 · IDEAL PARTNER
                  </span>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[11px] font-semibold text-neutral-200">원하는 인상 / 스타일 (최대 3개)</label>
                      <span className="text-[11px] font-mono text-neutral-300">{formData.ideal_style.length} / 3</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {IDEAL_STYLE_OPTIONS.map((style) => (
                        <PillButton
                          key={style}
                          active={formData.ideal_style.includes(style)}
                          onClick={() => toggleArrayField('ideal_style', style, 3)}
                        >
                          {style}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">희망 연령</label>
                    <div className="flex flex-wrap gap-1.5">
                      {IDEAL_YEAR_OPTIONS.map(opt => (
                        <PillButton key={opt} active={formData.ideal_birth_year === opt} onClick={() => setFormData({ ...formData, ideal_birth_year: opt })}>
                          {opt}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">희망 키</label>
                    <div className="flex flex-wrap gap-1.5">
                      {IDEAL_HEIGHT_OPTIONS.map(opt => (
                        <PillButton key={opt} active={formData.ideal_height === opt} onClick={() => setFormData({ ...formData, ideal_height: opt })}>
                          {opt}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">희망 직업</label>
                      <select
                        value={formData.ideal_job}
                        onChange={e => setFormData({ ...formData, ideal_job: e.target.value })}
                        className="w-full bg-[#2C2C31] border border-white/25 text-white rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-white"
                      >
                        <option value="무관" className="bg-[#222226]">무관</option>
                        {JOB_OPTIONS.map(opt => <option key={opt} value={opt} className="bg-[#222226]">{opt}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">희망 학력</label>
                      <select
                        value={formData.ideal_education}
                        onChange={e => setFormData({ ...formData, ideal_education: e.target.value })}
                        className="w-full bg-[#2C2C31] border border-white/25 text-white rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-white"
                      >
                        <option value="무관" className="bg-[#222226]">무관</option>
                        {EDUCATION_OPTIONS.map(opt => <option key={opt} value={opt} className="bg-[#222226]">{opt}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">희망 지역</label>
                    <select
                      value={formData.ideal_region}
                      onChange={e => setFormData({ ...formData, ideal_region: e.target.value })}
                      className="w-full bg-[#2C2C31] border border-white/25 text-white rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-white"
                    >
                      <option value="무관" className="bg-[#222226]">무관</option>
                      {REGION_OPTIONS.map(opt => <option key={opt} value={opt} className="bg-[#222226]">{opt}</option>)}
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[11px] font-semibold text-neutral-200">희망 MBTI</label>
                      <span className="text-[11px] font-mono font-bold text-[#FF6B3D]">
                        {formData.ideal_mbti || '무관'}
                      </span>
                    </div>
                    <div className="mb-1.5">
                      <PillButton
                        active={formData.ideal_mbti === '무관' || !formData.ideal_mbti}
                        onClick={() => setFormData({ ...formData, ideal_mbti: '무관' })}
                        className="w-full py-2 text-center"
                      >
                        MBTI 무관
                      </PillButton>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {MBTI_OPTIONS.map((m) => (
                        <PillButton
                          key={m}
                          active={formData.ideal_mbti === m}
                          onClick={() => setFormData({ ...formData, ideal_mbti: m })}
                          className="w-full py-2 text-[11px] font-mono text-center px-0"
                        >
                          {m}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">희망 종교</label>
                    <div className="flex flex-wrap gap-1.5">
                      <PillButton active={formData.ideal_religion === '무관'} onClick={() => setFormData({ ...formData, ideal_religion: '무관' })}>무관</PillButton>
                      {RELIGION_OPTIONS.map(opt => (
                        <PillButton key={opt} active={formData.ideal_religion === opt} onClick={() => setFormData({ ...formData, ideal_religion: opt })}>
                          {opt}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1.5">희망 흡연 여부</label>
                    <div className="flex flex-wrap gap-1.5">
                      <PillButton active={formData.ideal_smoking === '무관'} onClick={() => setFormData({ ...formData, ideal_smoking: '무관' })}>무관</PillButton>
                      {SMOKING_OPTIONS.map(opt => (
                        <PillButton key={opt} active={formData.ideal_smoking === opt} onClick={() => setFormData({ ...formData, ideal_smoking: opt })}>
                          {opt}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[11px] font-semibold text-neutral-200">희망 성격 (최대 3개)</label>
                      <span className="text-[11px] font-mono text-neutral-300">{formData.ideal_personality.length} / 3</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PERSONALITY_OPTIONS.map(item => (
                        <PillButton
                          key={item}
                          active={formData.ideal_personality.includes(item)}
                          onClick={() => toggleArrayField('ideal_personality', item, 3)}
                        >
                          #{item}
                        </PillButton>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-200 mb-1">추가로 바라는 점 (선택)</label>
                    <textarea
                      rows={2}
                      placeholder="비워두셔도 선택하신 옵션으로 매칭해 드립니다."
                      value={formData.ideal_description}
                      onChange={e => setFormData({ ...formData, ideal_description: e.target.value })}
                      className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl p-3 text-xs focus:outline-none focus:border-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={isCheckingPhone}
                  className="w-full py-4 bg-white hover:bg-neutral-200 text-[#18181B] text-sm font-bold rounded-full transition-colors"
                >
                  {isCheckingPhone ? '번호 확인 중...' : '입력 완료 및 최종 확인하기 →'}
                </button>
              </>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#222226] rounded-3xl p-5 border-2 border-white/40 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/25 pb-2">
                    <span className="text-xs font-mono font-bold text-white/90">01 · MY PROFILE</span>
                    <button type="button" onClick={() => setApplyStep(1)} className="text-xs font-semibold text-[#FF6B3D] underline">
                      수정
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {photoPreviews.map((src, i) => src && (
                        <img key={i} src={src} alt="" className="w-14 h-14 rounded-2xl object-cover border-2 border-[#222226] shadow-sm" />
                      ))}
                    </div>
                    <div>
                      <div className="font-bold text-base text-white">
                        {formData.nickname}, {formatBirthYear(formData.age)} ({formData.gender})
                      </div>
                      <div className="text-xs text-neutral-300">
                        {formData.height} · {formData.job} · {formData.education}
                      </div>
                      <div className="text-xs font-mono font-bold text-neutral-100 mt-0.5">
                        {formData.phone}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#222226] rounded-3xl p-5 border-2 border-white/40 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-white/25 pb-2">
                    <span className="font-mono font-bold text-white/90">02 · IDEAL PARTNER</span>
                    <button type="button" onClick={() => setApplyStep(1)} className="text-xs font-semibold text-[#FF6B3D] underline">
                      수정
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-neutral-400 block text-[10px]">연령</span><span className="font-semibold text-white">{formData.ideal_birth_year}</span></div>
                    <div><span className="text-neutral-400 block text-[10px]">키</span><span className="font-semibold text-white">{formData.ideal_height}</span></div>
                    <div><span className="text-neutral-400 block text-[10px]">직업</span><span className="font-semibold text-white">{formData.ideal_job}</span></div>
                    <div><span className="text-neutral-400 block text-[10px]">학력</span><span className="font-semibold text-white">{formData.ideal_education}</span></div>
                    <div><span className="text-neutral-400 block text-[10px]">지역</span><span className="font-semibold text-white">{formData.ideal_region}</span></div>
                    <div><span className="text-neutral-400 block text-[10px]">MBTI</span><span className="font-semibold text-[#FF6B3D]">{formData.ideal_mbti || '무관'}</span></div>
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-[#222226] border-2 border-white/40 space-y-3 text-neutral-200">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={agreePrivacy}
                      onChange={(e) => setAgreePrivacy(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#EA3800]"
                    />
                    <span><strong className="text-white">[필수]</strong> 개인정보 수집 및 이용 동의 (매칭 주선·연락 목적, 탈퇴 시 파기)</span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={agreeThirdParty}
                      onChange={(e) => setAgreeThirdParty(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#EA3800]"
                    />
                    <span><strong className="text-white">[필수]</strong> 매칭 상대방에게 얼굴이 포함된 사진 및 비공개 프로필 제공 동의</span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={agreeInstagram}
                      onChange={(e) => setAgreeInstagram(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#EA3800]"
                    />
                    <span><strong className="text-white">[필수]</strong> 공식 인스타그램 소개 콘텐츠 노출 동의 (<strong className="text-white">얼굴은 반드시 모자이크 처리</strong>)</span>
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setApplyStep(1)}
                    className="px-6 py-4 bg-[#222226] border-2 border-white/30 text-white text-xs font-semibold rounded-full hover:border-white/60"
                  >
                    ← 이전
                  </button>
                  <button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={isSubmitting || !allAgreed}
                    className={`flex-1 py-4 text-sm font-bold rounded-full transition-colors ${
                      allAgreed
                        ? 'bg-[#EA3800] hover:bg-[#ff4d14] text-white'
                        : 'bg-[#2C2C31] text-neutral-500 cursor-not-allowed'
                    }`}
                  >
                    {isSubmitting ? '제출 중...' : '참가 신청 완료하기'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---------------- POOL: 대기 러너 풀 ---------------- */}
        {activeTab === 'POOL' && (
          <div className="max-w-lg mx-auto px-4 space-y-4">
            <div className="flex items-end justify-between pt-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                  WAITING POOL
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white">현재 대기 러너</h2>
              </div>
              <span className="text-xs font-mono font-bold bg-white text-[#18181B] px-3 py-1 rounded-full">
                {anonymousPool.length}명
              </span>
            </div>

            {poolLoading ? (
              <div className="p-10 text-center bg-[#222226] border-2 border-white/30 rounded-3xl text-xs text-neutral-300">
                러너 풀을 불러오는 중...
              </div>
            ) : anonymousPool.length === 0 ? (
              <div className="p-10 text-center bg-[#222226] border-2 border-white/30 rounded-3xl space-y-2">
                <p className="text-sm font-bold text-white">아직 등록된 대기 러너가 없습니다</p>
                <button
                  type="button"
                  onClick={() => switchTab('APPLY')}
                  className="mt-2 px-5 py-2.5 bg-white text-[#18181B] text-xs font-bold rounded-full"
                >
                  첫 번째로 신청하기 →
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {anonymousPool.map((item) => (
                  <div key={item.id} className="p-5 border-2 border-white/30 rounded-3xl bg-[#222226] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold bg-white text-[#18181B] px-2.5 py-0.5 rounded-full">
                          #{item.member_code || '0000'}
                        </span>
                        <span className="text-xs font-semibold text-white">
                          {item.gender} · {formatBirthYear(item.age)}
                        </span>
                        <span className="text-xs text-neutral-300">{item.region}</span>
                      </div>
                      {item.verified && (
                        <span className="text-[10px] font-bold text-emerald-300 border border-emerald-400/40 px-2 py-0.5 rounded-full">
                          GPS
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-neutral-300">
                      <span>코스 · <strong className="text-white">{item.course}</strong></span>
                      <span className="font-mono font-bold text-white">{item.pace} {item.mbti ? `/ ${item.mbti}` : ''}</span>
                    </div>
                    {item.personality?.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {item.personality.map((p, i) => (
                          <span key={i} className="text-[11px] bg-[#2C2C31] border border-white/20 text-neutral-200 px-2.5 py-0.5 rounded-full font-medium">
                            #{p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------------- MANAGE: 휴면 / 재개 ---------------- */}
        {activeTab === 'MANAGE' && (
          <div className="max-w-lg mx-auto px-4 space-y-4">
            <div className="pt-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                STATUS
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-white">내 매칭 상태 관리</h2>
            </div>

            <form
              onSubmit={handleSelfManage}
              className="bg-[#222226] rounded-3xl p-6 border-2 border-white/40 space-y-4"
            >
              <div className="grid grid-cols-2 gap-1.5 bg-[#2C2C31] p-1 rounded-full">
                <button
                  type="button"
                  onClick={() => setManageMode('PAUSE')}
                  className={`py-2.5 rounded-full text-xs font-semibold transition-colors ${
                    manageMode === 'PAUSE' ? 'bg-white text-[#18181B]' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  일시 중단 (휴면)
                </button>
                <button
                  type="button"
                  onClick={() => setManageMode('RESUME')}
                  className={`py-2.5 rounded-full text-xs font-semibold transition-colors ${
                    manageMode === 'RESUME' ? 'bg-[#EA3800] text-white' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  매칭 다시 시작
                </button>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed">
                {manageMode === 'PAUSE'
                  ? '잠시 소개팅을 쉬고 싶으신 경우, 회원번호와 휴대폰 번호를 입력하시면 즉시 휴면 처리되어 공개 풀에서 제외됩니다.'
                  : '휴면 상태였던 기존 회원님은 회원번호와 휴대폰 번호를 입력하시면 즉시 매칭 대기 상태로 복구됩니다.'}
              </p>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-200 mb-1">회원번호 (4자리)</label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    placeholder="예: 3312"
                    value={pauseCode}
                    onChange={(e) => setPauseCode(e.target.value)}
                    className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-200 mb-1">등록한 휴대폰 번호</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={13}
                    placeholder="010-0000-0000"
                    value={pausePhone}
                    onChange={(e) => setPausePhone(formatPhoneNumber(e.target.value))}
                    className="w-full bg-[#2C2C31] border border-white/25 text-white placeholder-neutral-400 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPausing}
                className="w-full py-3.5 bg-white hover:bg-neutral-200 text-[#18181B] text-sm font-bold rounded-full transition-colors"
              >
                {isPausing ? '처리 중...' : manageMode === 'PAUSE' ? '휴면 전환하기' : '매칭 재개하기'}
              </button>
            </form>
          </div>
        )}

      </main>

      {/* ================================================================= */}
      {/* 4. 신청 완료 모달                                                  */}
      {/* ================================================================= */}
      {showSuccessModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => {
            setShowSuccessModal(false);
            switchTab('HOME');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#222226] border-2 border-white/40 rounded-3xl p-6 text-center space-y-5 shadow-2xl"
          >
            <div className="w-12 h-12 mx-auto rounded-full bg-[#EA3800]/20 border border-[#EA3800]/50 flex items-center justify-center text-[#FF6B3D] text-xl font-black">
              ✓
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-mono uppercase tracking-widest text-neutral-400">
                APPLICATION COMPLETE
              </span>
              <h3 className="text-xl font-black text-white">
                참가 신청이 완료되었습니다
              </h3>
              <p className="text-xs text-neutral-300 leading-relaxed pt-1">
                매니저가 프로필을 검토한 뒤, 조건에 맞는 분을 선별해 등록하신 휴대폰 번호로 카카오톡 안내를 드립니다.
              </p>
            </div>

            <div className="bg-[#2C2C31] border border-white/20 rounded-2xl py-3.5 px-4 flex items-center justify-between">
              <span className="text-xs text-neutral-300">발급된 회원번호</span>
              <span className="font-mono font-black text-lg text-[#FF6B3D]">
                #{submittedCode}
              </span>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  switchTab('POOL');
                }}
                className="w-full py-3.5 bg-white hover:bg-neutral-200 text-[#18181B] text-sm font-bold rounded-full transition-colors"
              >
                현재 대기 풀 보러가기 →
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  switchTab('HOME');
                }}
                className="w-full py-3 bg-[#2C2C31] hover:bg-white/15 border border-white/20 text-white text-xs font-semibold rounded-full transition-colors"
              >
                홈으로 돌아가기
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}