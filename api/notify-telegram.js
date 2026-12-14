export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Webhook 시크릿 헤더 검증
  const authHeader = req.headers['x-webhook-secret'];
  if (process.env.WEBHOOK_SECRET && authHeader !== process.env.WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const payload = req.body;

    if (payload?.type !== 'INSERT' || !payload?.record) {
      return res.status(200).json({ ok: true, message: 'Ignored event' });
    }

    const r = payload.record;

    const escapeHtml = (str) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const memberCode = escapeHtml(r.member_code || '0000');
    const nickname = escapeHtml(r.nickname || r.name || '미입력');
    const gender = escapeHtml(r.gender || '');
    const age = escapeHtml(r.age || '');
    const region = escapeHtml(r.region || '');
    const course = escapeHtml(r.course || '');
    const pace = escapeHtml(r.pace || '');
    const mbti = escapeHtml(r.mbti || '');
    const phone = escapeHtml(r.phone || '미입력');
    const kakaoId = r.kakao_id ? escapeHtml(r.kakao_id) : '미입력';
    const avoid = r.avoid_affiliation
      ? `\n⚠️ <b>지인회피:</b> ${escapeHtml(r.avoid_affiliation)}`
      : '';
    const idealYear = escapeHtml(r.ideal_birth_year || '무관');
    const idealDesc = escapeHtml((r.ideal_description || '').slice(0, 80));

    const message =
      `🏃‍♂️ <b>[PACE MATE] 신규 러닝 소개팅 신청</b>\n\n` +
      `• <b>회원번호:</b> <code>#${memberCode}</code>\n` +
      `• <b>기본정보:</b> ${nickname} (${gender} · ${age}세)\n` +
      `• <b>연락처:</b> <code>${phone}</code> (카톡: ${kakaoId})\n` +
      `• <b>활동지역:</b> ${region} / ${course}\n` +
      `• <b>러닝스펙:</b> 페이스 ${pace} · ${mbti}` +
      `${avoid}\n\n` +
      `💌 <b>희망 조건 (${idealYear})</b>\n` +
      `"${idealDesc}${r.ideal_description?.length > 80 ? '...' : ''}"`;

    const adminUrl = process.env.ADMIN_PAGE_URL || 'https://runnerstation.cloud/admin/match';

    const telegramRes = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '📋 관리자 페이지에서 사진·상세 확인',
                  url: adminUrl,
                },
              ],
            ],
          },
        }),
      }
    );

    if (!telegramRes.ok) {
      const errText = await telegramRes.text();
      return res.status(502).json({ error: errText });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}