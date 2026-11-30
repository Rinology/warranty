const KAKAO_CHANNEL_URL = 'http://pf.kakao.com/_xhxhRZxl/chat';
const CAMPAIGN_STORAGE_KEY = 'campaign_temp_regist';

// 1차는 퀄리스포츠만 표시 (거래처 코드 등 내부 식별자는 GAS에서 처리)
const CAMPAIGN_CONFIG = {
    currentRound: '1차',
    storesByRound: {
        '1차': ['퀄리스포츠']
    }
};

function escapeHtml(str) {
    if (!str) return '';
    return str.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function copyTextAndOpenKakao(text, fallbackMessage) {
    const showKakaoModal = function () {
        const modal = document.getElementById('customCopyModal');
        const btnGoKakao = document.getElementById('btnGoKakao');
        const btnCloseModal = document.getElementById('btnCloseModal');

        if (modal && btnGoKakao) {
            modal.style.display = 'flex';
            btnGoKakao.onclick = function () {
                modal.style.display = 'none';
                window.open(KAKAO_CHANNEL_URL, '_blank');
            };
            if (btnCloseModal) {
                btnCloseModal.onclick = function () {
                    modal.style.display = 'none';
                };
            }
        } else {
            Utils.showAlert(fallbackMessage, function () {
                window.open(KAKAO_CHANNEL_URL, '_blank');
            });
        }
    };

    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
        const copied = document.execCommand('copy');
        document.body.removeChild(textArea);
        if (copied) {
            showKakaoModal();
            return;
        }
    } catch (err) {
        document.body.removeChild(textArea);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(showKakaoModal).catch(function () {
            Utils.showAlert(fallbackMessage, function () {
                window.open(KAKAO_CHANNEL_URL, '_blank');
            });
        });
    } else {
        Utils.showAlert(fallbackMessage, function () {
            window.open(KAKAO_CHANNEL_URL, '_blank');
        });
    }
}

window.copyAndGoKakao = function (e, serial) {
    e.preventDefault();
    const text = '입력한 차대번호 : ' + serial;
    copyTextAndOpenKakao(text, '차대번호: ' + serial + '\n수동으로 복사해서 카카오톡에 입력해주세요.');
};

document.addEventListener('DOMContentLoaded', function () {
    const btnCampaignCheck = document.getElementById('btnCampaignCheck');
    const serialInput = document.getElementById('serialInput');
    const serialCount = document.getElementById('serialCount');
    const loadingArea = document.getElementById('loadingArea');
    const resultBox = document.getElementById('resultBox');

    // 2단계: 약관 동의 요소
    const campaignTermsBox = document.getElementById('campaignTermsBox');
    const campAllAgree = document.getElementById('campAllAgree');
    const campAgreeItems = document.querySelectorAll('.camp-agree-item');
    const campPrivacyAgree = document.getElementById('campPrivacyAgree');
    const campThirdPartyAgree = document.getElementById('campThirdPartyAgree');
    const campTransferAgree = document.getElementById('campTransferAgree');
    const campMarketingAgree = document.getElementById('campMarketingAgree');
    const btnTermsNext = document.getElementById('btnTermsNext');

    // 3단계: 등록 폼 요소
    const campaignRegistBox = document.getElementById('campaignRegistBox');
    const campaignStoreSelect = document.getElementById('campaignStore');
    const regSerialNo = document.getElementById('regSerialNo');
    const regUserName = document.getElementById('regUserName');
    const regUserPhone = document.getElementById('regUserPhone');
    const regFrameColor = document.getElementById('regFrameColor');
    const regReplaceMethod = document.getElementById('regReplaceMethod');
    const visitDatetimeGroup = document.getElementById('visitDatetimeGroup');
    const regVisitDatetime = document.getElementById('regVisitDatetime');
    const regSerialImage = document.getElementById('regSerialImage');
    const regDamageImage = document.getElementById('regDamageImage');
    const btnCampaignSubmit = document.getElementById('btnCampaignSubmit');
    const submitLoadingArea = document.getElementById('submitLoadingArea');

    let verifiedSerial = '';
    let serialImageBase64 = null;
    let damageImageBase64 = null;

    function initCampaignStores() {
        if (!campaignStoreSelect) return;
        const round = CAMPAIGN_CONFIG.currentRound;
        const stores = CAMPAIGN_CONFIG.storesByRound[round] || [];
        campaignStoreSelect.innerHTML = '';

        stores.forEach(function (storeName) {
            const opt = document.createElement('option');
            opt.value = storeName;
            opt.textContent = `${storeName} (${round})`;
            campaignStoreSelect.appendChild(opt);
        });

        if (stores.length > 0) {
            campaignStoreSelect.selectedIndex = 0;
        }
    }

    function bindImageUpload(fileInput, previewBoxId, previewImgId, onSuccess) {
        if (!fileInput) return;
        fileInput.addEventListener('change', async function () {
            const box = document.getElementById(previewBoxId);
            const img = document.getElementById(previewImgId);
            const file = this.files && this.files[0];

            if (!file) {
                if (img) img.src = '';
                if (box) box.style.display = 'none';
                onSuccess(null);
                return;
            }

            const allowedExts = ['jpg', 'jpeg', 'png'];
            const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
            if (!allowedExts.includes(ext) || !file.type.startsWith('image/')) {
                Utils.showAlert('JPG, JPEG, PNG 이미지 파일만 업로드 가능합니다.');
                this.value = '';
                if (box) box.style.display = 'none';
                onSuccess(null);
                return;
            }

            if (file.size > Utils.MAX_FILE_SIZE) {
                Utils.showAlert('이미지 파일 용량이 3MB를 초과합니다.');
                this.value = '';
                if (box) box.style.display = 'none';
                onSuccess(null);
                return;
            }

            try {
                const compressedBase64 = await Utils.compressImage(file);
                if (img) img.src = compressedBase64;
                if (box) box.style.display = 'block';
                onSuccess(compressedBase64.split(',')[1]);
            } catch (e) {
                Utils.showAlert('이미지 처리 중 오류가 발생했습니다. 다른 사진을 선택해주세요.');
                this.value = '';
                if (box) box.style.display = 'none';
                onSuccess(null);
            }
        });
    }

    function renderRegisteredBox(serial, progressStatus, storeName) {
        const safeStatus = escapeHtml(progressStatus || '접수완료');
        const safeStore = escapeHtml(storeName);
        const storeRowHtml = safeStore
            ? `<div style="margin-top: 8px; font-size: 13px; color: #334155;">접수 대리점: <b>${safeStore}</b></div>`
            : '';

        resultBox.style.display = 'block';
        resultBox.style.backgroundColor = '#eff6ff';
        resultBox.style.border = '1px solid #93c5fd';
        resultBox.innerHTML = `
            <h3 style="color:#1d4ed8; text-align:center; margin-bottom:10px; font-weight:900;">이미 접수가 완료된 제품입니다</h3>
            <p style="color:#1e3a8a; font-size:14px; line-height:1.6; text-align:center; font-weight:700; margin-bottom:10px;">
                진행 상태 : <span style="color:#1d4ed8;">${safeStatus}</span>
                ${storeRowHtml}
            </p>
            <div style="text-align:center; margin-top:15px;">
                <a href="#" class="kakao-btn" style="display:inline-block; padding: 12px 20px; text-decoration:none; margin-bottom:0;" onclick="window.copyAndGoKakao(event, '${escapeHtml(serial)}')">카카오톡 채널로 문의하기</a>
            </div>
        `;
    }

    function saveTempRegistration() {
        const temp = {
            userName: regUserName ? regUserName.value.trim() : '',
            userPhone: regUserPhone ? regUserPhone.value.trim() : '',
            frameColor: regFrameColor ? regFrameColor.value : '',
            replaceMethod: regReplaceMethod ? regReplaceMethod.value : '',
            visitDatetime: regVisitDatetime ? regVisitDatetime.value : ''
        };
        try {
            sessionStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(temp));
        } catch (e) {}
    }

    function restoreTempRegistration() {
        try {
            const raw = sessionStorage.getItem(CAMPAIGN_STORAGE_KEY);
            if (!raw) return;
            const temp = JSON.parse(raw);
            if (regUserName && temp.userName) regUserName.value = temp.userName;
            if (regUserPhone && temp.userPhone) regUserPhone.value = temp.userPhone;
            if (regFrameColor && temp.frameColor) regFrameColor.value = temp.frameColor;
            if (regReplaceMethod && temp.replaceMethod) {
                regReplaceMethod.value = temp.replaceMethod;
                toggleVisitDatetime();
            }
            if (regVisitDatetime && temp.visitDatetime) regVisitDatetime.value = temp.visitDatetime;
        } catch (e) {}
    }

    function toggleVisitDatetime() {
        if (!regReplaceMethod || !visitDatetimeGroup) return;
        const isVisit = regReplaceMethod.value === '방문';
        visitDatetimeGroup.style.display = isVisit ? 'block' : 'none';
        if (!isVisit && regVisitDatetime) {
            regVisitDatetime.value = '';
        }
    }

    initCampaignStores();
    restoreTempRegistration();
    bindImageUpload(regSerialImage, 'serialImgPreviewBox', 'serialImgPreview', function (b64) { serialImageBase64 = b64; });
    bindImageUpload(regDamageImage, 'damageImgPreviewBox', 'damageImgPreview', function (b64) { damageImageBase64 = b64; });

    // 약관 전체 동의 연동
    if (campAllAgree) {
        campAllAgree.addEventListener('change', function () {
            campAgreeItems.forEach(item => { item.checked = campAllAgree.checked; });
        });
    }
    campAgreeItems.forEach(item => {
        item.addEventListener('change', function () {
            if (campAllAgree) {
                campAllAgree.checked = Array.from(campAgreeItems).every(cb => cb.checked);
            }
        });
    });

    if (btnTermsNext) {
        btnTermsNext.addEventListener('click', function () {
            if (!campPrivacyAgree.checked || !campThirdPartyAgree.checked || !campTransferAgree.checked) {
                Utils.showAlert('필수 약관(개인정보 수집·이용, 제3자 제공, 국외 이전)에 모두 동의해주세요.');
                return;
            }
            if (campaignTermsBox) campaignTermsBox.style.display = 'none';
            if (regSerialNo) regSerialNo.value = verifiedSerial;
            if (campaignRegistBox) campaignRegistBox.style.display = 'block';
        });
    }

    if (serialInput) {
        serialInput.addEventListener('input', function () {
            this.value = this.value.replace(/[^0-9]/g, '');

            if (verifiedSerial && this.value !== verifiedSerial) {
                verifiedSerial = '';
                if (campaignTermsBox) campaignTermsBox.style.display = 'none';
                if (campaignRegistBox) campaignRegistBox.style.display = 'none';
                if (regSerialNo) regSerialNo.value = '';
            }

            if (serialCount) {
                const len = this.value.length;
                serialCount.innerText = `${len}/15자`;
                serialCount.style.color = len < 15 ? '#e74c3c' : '#3498db';
            }
        });

        serialInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                checkCampaign();
            }
        });
    }

    if (regUserPhone) {
        regUserPhone.addEventListener('input', function (e) {
            e.target.value = Utils.formatPhone(e.target.value);
            saveTempRegistration();
        });
    }

    if (regReplaceMethod) {
        regReplaceMethod.addEventListener('change', function () {
            toggleVisitDatetime();
            saveTempRegistration();
        });
    }

    [regUserName, regFrameColor, regVisitDatetime, campaignStoreSelect].forEach(function (el) {
        if (el) {
            el.addEventListener('change', saveTempRegistration);
            el.addEventListener('input', saveTempRegistration);
        }
    });

    if (btnCampaignCheck) btnCampaignCheck.addEventListener('click', checkCampaign);
    if (btnCampaignSubmit) btnCampaignSubmit.addEventListener('click', submitCampaignRegistration);

    async function checkCampaign() {
        const val = serialInput.value.trim();

        if (!val) {
            Utils.showAlert('차대번호를 입력해주세요.');
            return;
        }
        if (val.length !== 15) {
            Utils.showAlert('차대번호 15자리를 정확히 입력해주세요.');
            return;
        }

        verifiedSerial = '';
        resultBox.style.display = 'none';
        resultBox.innerHTML = '';
        if (campaignTermsBox) campaignTermsBox.style.display = 'none';
        if (campaignRegistBox) campaignRegistBox.style.display = 'none';
        btnCampaignCheck.disabled = true;
        btnCampaignCheck.innerText = '진단 중...';
        loadingArea.style.display = 'flex';

        try {
            const response = await RegAPI.checkCampaign(val);

            loadingArea.style.display = 'none';
            btnCampaignCheck.disabled = false;
            btnCampaignCheck.innerText = '진단하기';
            resultBox.style.display = 'block';

            if (response.status === 'danger') {
                verifiedSerial = val;
                resultBox.style.backgroundColor = '#fff3e0';
                resultBox.style.border = '1px solid #ff9800';
                resultBox.innerHTML = `
                    <h3 style="color:#e65100; text-align:center; margin-bottom:10px; font-weight:900;">무상 예방 점검 대상입니다</h3>
                    <p style="color:#5d4037; font-size:14px; line-height:1.5; text-align:center; font-weight:700; margin-bottom:0;">
                        안전하고 쾌적한 라이딩을 위해 약관 동의 후<br>
                        안전성 진단 예약을 진행해 주세요!
                    </p>
                `;
                if (campaignTermsBox) campaignTermsBox.style.display = 'block';
            } else if (response.status === 'registered') {
                renderRegisteredBox(val, response.progressStatus || '접수완료', response.storeName || '');
            } else if (response.status === 'safe') {
                resultBox.style.backgroundColor = '#f0fdf4';
                resultBox.style.border = '1px solid #86efac';
                resultBox.innerHTML = `
                    <h3 style="color:#166534; text-align:center; margin-bottom:10px; font-weight:900;">무상 점검 대상이 아닙니다</h3>
                    <p style="color:#14532d; font-size:14px; line-height:1.5; text-align:center; font-weight:700; margin-bottom:0;">
                        고객님의 제품은 본 캠페인의 예방 점검 대상 모델이 아닙니다.<br>안심하고 즐거운 라이딩을 이어가세요!
                    </p>
                `;
            } else if (response.status === 'unknown') {
                resultBox.style.backgroundColor = '#f8fafc';
                resultBox.style.border = '1px solid #cbd5e1';
                resultBox.innerHTML = `
                    <h3 style="color:#334155; text-align:center; margin-bottom:10px; font-weight:900;">정보를 찾을 수 없습니다</h3>
                    <p style="color:#475569; font-size:14px; line-height:1.6; text-align:center; font-weight:700; margin-bottom:15px; word-break:keep-all;">
                        입력하신 번호와 일치하는 차대번호가 없습니다.<br>
                        오타가 있을 수 있으니 다시 한 번 확인해 주세요.
                    </p>
                    <div style="text-align:center; margin-top:20px;">
                        <a href="#" class="kakao-btn" style="display:inline-block; padding: 12px 20px; text-decoration:none; margin-bottom:0;" onclick="window.copyAndGoKakao(event, '${escapeHtml(val)}')">카카오톡 채널로 문의하기</a>
                    </div>
                `;
            } else {
                Utils.showAlert(response.message || '알 수 없는 오류가 발생했습니다.');
                resultBox.style.display = 'none';
            }
        } catch (error) {
            loadingArea.style.display = 'none';
            btnCampaignCheck.disabled = false;
            btnCampaignCheck.innerText = '진단하기';
            Utils.showAlert('조회 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.\n' + error.message);
        }
    }

    async function submitCampaignRegistration() {
        if (!verifiedSerial || verifiedSerial.length !== 15) {
            Utils.showAlert('먼저 차대번호 진단을 완료해주세요.');
            return;
        }
        if (!campPrivacyAgree.checked || !campThirdPartyAgree.checked || !campTransferAgree.checked) {
            Utils.showAlert('필수 약관에 동의해주세요.');
            return;
        }

        const storeName = campaignStoreSelect ? campaignStoreSelect.value : '퀄리스포츠';
        const campaignRound = CAMPAIGN_CONFIG.currentRound;
        const userName = regUserName ? regUserName.value.trim() : '';
        const userPhone = regUserPhone ? regUserPhone.value.trim() : '';
        const frameColor = regFrameColor ? regFrameColor.value : '';
        const replaceMethod = regReplaceMethod ? regReplaceMethod.value : '';
        const visitDatetime = regVisitDatetime ? regVisitDatetime.value : '';

        if (!userName) {
            Utils.showAlert('이름을 입력해주세요.', () => { if (regUserName) regUserName.focus(); });
            return;
        }
        if (!userPhone || userPhone.replace(/[^0-9]/g, '').length < 10) {
            Utils.showAlert('올바른 연락처를 입력해주세요.', () => { if (regUserPhone) regUserPhone.focus(); });
            return;
        }
        if (!frameColor) {
            Utils.showAlert('현재 프레임 색상을 선택해주세요.', () => { if (regFrameColor) regFrameColor.focus(); });
            return;
        }
        if (!replaceMethod) {
            Utils.showAlert('교체 방법을 선택해주세요.', () => { if (regReplaceMethod) regReplaceMethod.focus(); });
            return;
        }
        if (replaceMethod === '방문' && !visitDatetime) {
            Utils.showAlert('방문 희망 일시를 선택해주세요.', () => { if (regVisitDatetime) regVisitDatetime.focus(); });
            return;
        }
        if (!serialImageBase64) {
            Utils.showAlert('차대번호 사진을 첨부해주세요.');
            return;
        }

        saveTempRegistration();
        btnCampaignSubmit.disabled = true;
        btnCampaignSubmit.innerText = '접수 처리 중...';
        if (submitLoadingArea) submitLoadingArea.style.display = 'flex';
        const waitTextEl = document.getElementById('waitText');
        if (waitTextEl) waitTextEl.innerText = '잠시만 기다려주세요.';
        window.GLOBAL_RETRY_COUNT = 0;

        try {
            const res = await RegAPI.submitCampaign({
                campaignRound: campaignRound,
                storeName: storeName,
                userName: userName,
                userPhone: userPhone,
                serialNo: verifiedSerial,
                frameColor: frameColor,
                replaceMethod: replaceMethod,
                visitDatetime: replaceMethod === '방문' ? visitDatetime.replace('T', ' ') : '',
                transferConsent: campTransferAgree.checked,
                marketingConsent: campMarketingAgree ? campMarketingAgree.checked : false,
                serialImageData: serialImageBase64,
                damageImageData: damageImageBase64 || ''
            });

            btnCampaignSubmit.disabled = false;
            btnCampaignSubmit.innerText = '카카오톡 채널 예약하기';
            if (submitLoadingArea) submitLoadingArea.style.display = 'none';

            if (res.result !== 'success') {
                if (res.message && res.message.includes('이미 안전성 검사 접수가 완료된') && window.GLOBAL_RETRY_COUNT > 0) {
                    renderRegisteredBox(verifiedSerial, '접수완료', storeName);
                } else {
                    Utils.showAlert(res.message || '접수 중 오류가 발생했습니다.');
                    return;
                }
            }

            const messageLines = [
                '[안전성 진단 캠페인 예약]',
                `이름 : ${userName}`,
                `연락처 : ${userPhone}`,
                `차대번호 : ${verifiedSerial}`,
                `현재 프레임 색상 : ${frameColor}`,
                `교체 방법 : ${replaceMethod}`
            ];
            if (replaceMethod === '방문') {
                messageLines.push(`방문 희망 일시 : ${visitDatetime.replace('T', ' ')}`);
            }
            messageLines.push(`거래처 : ${storeName} (${campaignRound})`);

            const kakaoMessage = messageLines.join('\n');
            copyTextAndOpenKakao(
                kakaoMessage,
                '예약 정보가 접수되었습니다.\n아래 내용을 복사해서 카카오톡 채널에 붙여넣기 해주세요.\n\n' + kakaoMessage
            );
        } catch (error) {
            btnCampaignSubmit.disabled = false;
            btnCampaignSubmit.innerText = '카카오톡 채널 예약하기';
            if (submitLoadingArea) submitLoadingArea.style.display = 'none';
            Utils.showAlert('접수 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.\n' + error.message);
        }
    }
});
