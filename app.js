/* K-AEO Data landing — free diagnosis form (static, no server)
   Builds a mailto: draft to RECIPIENT and offers a one-click copy fallback. */
(function () {
  'use strict';

  var RECIPIENT = 'hennaktww@gmail.com';

  var form = document.getElementById('diagnose-form');
  if (!form) return;

  var resultPanel = document.getElementById('result-panel');
  var resultBody = document.getElementById('result-body');
  var mailtoLink = document.getElementById('mailto-link');
  var copyBodyBtn = document.getElementById('copy-body-btn');
  var copyEmailBtn = document.getElementById('copy-email-btn');
  var feedback = document.getElementById('copy-feedback');
  var errorBox = document.getElementById('form-error');

  function val(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function kstNow() {
    // Format current time in KST (UTC+9) regardless of the visitor's timezone.
    var now = new Date();
    var kst = new Date(now.getTime() + (9 * 60 + now.getTimezoneOffset()) * 60000);
    return kst.getFullYear() + '-' + pad2(kst.getMonth() + 1) + '-' + pad2(kst.getDate()) +
      ' ' + pad2(kst.getHours()) + ':' + pad2(kst.getMinutes()) + ' (KST)';
  }

  function isValidUrl(value) {
    if (!value) return false;
    try {
      var u = new URL(value);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      return u.hostname === 'localhost' || u.hostname.indexOf('.') > -1;
    } catch (e) {
      return false;
    }
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function collect() {
    var questions = [];
    for (var i = 1; i <= 5; i++) {
      questions.push(val('q' + i));
    }
    return {
      brand: val('brand'),
      url: val('url'),
      competitor1: val('competitor1'),
      competitor2: val('competitor2'),
      email: val('email'),
      questions: questions,
      consent: !!(document.getElementById('consent') && document.getElementById('consent').checked)
    };
  }

  function validate(data) {
    var errors = [];
    if (!data.brand) errors.push({ id: 'brand', msg: '브랜드명을 입력해 주세요.' });
    if (!data.url) {
      errors.push({ id: 'url', msg: '공식 URL을 입력해 주세요.' });
    } else if (!isValidUrl(data.url)) {
      errors.push({ id: 'url', msg: '공식 URL은 http:// 또는 https:// 로 시작하는 주소를 입력해 주세요.' });
    }
    if (!data.competitor1) errors.push({ id: 'competitor1', msg: '경쟁사 1을 입력해 주세요.' });
    if (!data.email) {
      errors.push({ id: 'email', msg: '수신 이메일을 입력해 주세요.' });
    } else if (!isValidEmail(data.email)) {
      errors.push({ id: 'email', msg: '수신 이메일 형식을 확인해 주세요.' });
    }
    if (!val('q1')) errors.push({ id: 'q1', msg: '핵심 질문 1은 필수입니다. 고객이 실제로 묻는 문장을 적어 주세요.' });
    if (!data.consent) errors.push({ id: 'consent', msg: '개인정보(이메일) 수집·이용에 동의해 주세요.' });
    return errors;
  }

  function buildSubject(data) {
    return '[K-AEO Data] 무료 5문항 진단 신청 — ' + data.brand;
  }

  function buildBody(data) {
    var lines = [];
    lines.push('[K-AEO Data 무료 5문항 진단 신청]');
    lines.push('');
    lines.push('브랜드명: ' + data.brand);
    lines.push('공식 URL: ' + data.url);
    lines.push('경쟁사 1: ' + data.competitor1);
    lines.push('경쟁사 2: ' + (data.competitor2 || '(미입력)'));
    lines.push('');
    lines.push('핵심 질문:');
    for (var i = 0; i < 5; i++) {
      lines.push('  ' + (i + 1) + '. ' + (data.questions[i] || '(미입력)'));
    }
    lines.push('');
    lines.push('수신 이메일: ' + data.email);
    lines.push('신청 일시: ' + kstNow());
    lines.push('');
    lines.push('—');
    lines.push('이 메일은 K-AEO Data 랜딩 페이지(https://masterkeydigital.github.io/k-aeo-data/)의 무료 진단 신청 폼에서 생성되었습니다.');
    return lines.join('\n');
  }

  function buildMailto(subject, body) {
    return 'mailto:' + RECIPIENT +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  }

  function clearErrors() {
    errorBox.textContent = '';
    errorBox.classList.remove('show');
    var fields = form.querySelectorAll('.field input, .q-row input, #consent');
    for (var i = 0; i < fields.length; i++) {
      fields[i].removeAttribute('aria-invalid');
    }
  }

  function showErrors(errors) {
    clearErrors();
    for (var i = 0; i < errors.length; i++) {
      var el = document.getElementById(errors[i].id);
      if (el) el.setAttribute('aria-invalid', 'true');
    }
    var first = document.getElementById(errors[0].id);
    if (first && typeof first.focus === 'function') first.focus();
    errorBox.textContent = errors.length === 1
      ? errors[0].msg
      : errors[0].msg + ' 외 ' + (errors.length - 1) + '개 항목을 확인해 주세요.';
    errorBox.classList.add('show');
  }

  function setFeedback(text) {
    feedback.textContent = text;
    if (text) {
      window.clearTimeout(setFeedback._t);
      setFeedback._t = window.setTimeout(function () { feedback.textContent = ''; }, 4000);
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = collect();
    var errors = validate(data);
    if (errors.length) {
      showErrors(errors);
      resultPanel.classList.remove('show');
      return;
    }
    clearErrors();

    var subject = buildSubject(data);
    var body = buildBody(data);
    var mailto = buildMailto(subject, body);

    mailtoLink.setAttribute('href', mailto);
    resultBody.value = '받는 사람: ' + RECIPIENT + '\n제목: ' + subject + '\n\n' + body;
    resultPanel.classList.add('show');
    setFeedback('');

    // Open the visitor's mail app with the draft pre-filled.
    try { window.location.href = mailto; } catch (err) { /* fallback buttons remain */ }

    if (resultPanel.scrollIntoView) {
      resultPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  copyBodyBtn.addEventListener('click', function () {
    var text = resultBody.value || '';
    if (!text) return;
    copyText(text).then(function (ok) {
      setFeedback(ok ? '신청 내용이 복사되었습니다. hennaktww@gmail.com 으로 보내주세요.' : '복사가 되지 않았으면 미리보기 내용을 길게 눌러 직접 복사해 주세요.');
    });
  });

  copyEmailBtn.addEventListener('click', function () {
    copyText(RECIPIENT).then(function (ok) {
      setFeedback(ok ? '메일 주소가 복사되었습니다: ' + RECIPIENT : '복사가 되지 않았으면 주소를 직접 입력해 주세요: ' + RECIPIENT);
    });
  });

  // Clear the error state as the visitor edits any field.
  form.addEventListener('input', function () {
    if (errorBox.classList.contains('show')) {
      clearErrors();
    }
  });
})();
