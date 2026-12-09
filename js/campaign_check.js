const KAKAO_CHANNEL_URL = 'http://pf.kakao.com/_xhxhRZxl/chat';
const CAMPAIGN_STORAGE_KEY = 'campaign_temp_regist';

// 기본 거래처 (내부 거래처 코드는 GAS에서 처리)
const CAMPAIGN_CONFIG = {
    defaultStoreName: '퀄리스포츠',
    minVisitDate: '2026-12-14'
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

function formatDateDisplay(val) {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return escapeHtml(val);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function formatDateTimeDisplay(val) {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return escapeHtml(val);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function showKakaoCopyModal(text, fallbackMessage) {
    const modal = document.getElementById('customCopyModal');
    const previewBox = document.getElementById('copyPreviewText');
    const btnGoKakao = document.getElementById('btnGoKakao');
    const btnCloseModal = document.getElementById('btnCloseModal');

    if (previewBox) {
        if (text) {
            previewBox.textContent = text;
            previewBox.style.display = 'block';
            if (!previewBox.dataset.selectBound) {
                previewBox.dataset.selectBound = '1';
                previewBox.addEventListener('selectstart', function (e) {
                    e.stopPropagation();
                });
            }
        } else {
            previewBox.textContent = '';
            previewBox.style.display = 'none';
        }
    }

    if (modal && btnGoKakao) {
        modal.style.display = 'flex';
        btnGoKakao.onclick = function () {
            // 모달의 '확인 완료 · 카카오톡 채널로 이동' 클릭 시점(신규 사용자 제스처)에 복사 + 즉시 이동
            if (text) {
                tryExecCommandCopy(text);
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).catch(function () {});
                }
            }
            modal.style.display = 'none';
            const opened = window.open(KAKAO_CHANNEL_URL, '_blank');
            if (!opened) {
                window.location.href = KAKAO_CHANNEL_URL;
            }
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
}

function tryExecCommandCopy(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '-9999px';
    textArea.style.opacity = '0';
    textArea.style.userSelect = 'text';
    textArea.style.webkitUserSelect = 'text';
    // common.js의 전역 selectstart 차단 우회 (복사용 임시 textarea만 허용)
    textArea.addEventListener('selectstart', function (e) {
        e.stopPropagation();
    });
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    let copied = false;
    try {
        copied = document.execCommand('copy');
    } catch (err) {
        copied = false;
    }
    document.body.removeChild(textArea);
    return copied;
}

function copyTextAndOpenKakao(text, fallbackMessage) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
            showKakaoCopyModal(text, fallbackMessage);
        }).catch(function () {
            tryExecCommandCopy(text);
            showKakaoCopyModal(text, fallbackMessage);
        });
        return;
    }

    tryExecCommandCopy(text);
    showKakaoCopyModal(text, fallbackMessage);
}

window.copyAndGoKakao = function (e, serial) {
    e.preventDefault();
    const text = [
        '[안전성 진단 캠페인 문의]',
        `차대번호 : ${serial}`,
        '문의 내용 : '
    ].join('\n');
    copyTextAndOpenKakao(text, '아래 내용을 복사해서 카카오톡 채널에 붙여넣기 해주세요.\n\n' + text);
};

document.addEventListener('DOMContentLoaded', function () {
    // 상단 탭 및 네비게이션 요소
    const topBackBtn = document.getElementById('topBackBtn');
    const tabRegistBtn = document.getElementById('tabRegistBtn');
    const tabSearchBtn = document.getElementById('tabSearchBtn');
    const panelRegist = document.getElementById('panelRegist');
    const panelSearch = document.getElementById('panelSearch');

    // STEP 1: 대상 안내 캐러셀 요소
    const campaignStepper = document.getElementById('campaignStepper');
    const guideCarouselViewport = document.getElementById('guideCarouselViewport');
    const guideCarouselTrack = document.getElementById('guideCarouselTrack');
    const guidePrevBtn = document.getElementById('guidePrevBtn');
    const guideNextBtn = document.getElementById('guideNextBtn');
    const guideCarouselCounter = document.getElementById('guideCarouselCounter');
    const guideDots = document.querySelectorAll('.guide-carousel-dot');
    const btnGuideNext = document.getElementById('btnGuideNext');

    // STEP 2: 대상 조회 요소
    const btnCampaignCheck = document.getElementById('btnCampaignCheck');
    const serialInput = document.getElementById('serialInput');
    const serialCount = document.getElementById('serialCount');
    const loadingArea = document.getElementById('loadingArea');
    const resultBox = document.getElementById('resultBox');

    // STEP 2: 약관 동의 요소
    const campAllAgree = document.getElementById('campAllAgree');
    const campAgreeItems = document.querySelectorAll('.camp-agree-item');
    const campGuideAgree = document.getElementById('campGuideAgree');
    const campPrivacyAgree = document.getElementById('campPrivacyAgree');
    const campThirdPartyAgree = document.getElementById('campThirdPartyAgree');
    const campTransferAgree = document.getElementById('campTransferAgree');
    const campMarketingAgree = document.getElementById('campMarketingAgree');
    const btnTermsNext = document.getElementById('btnTermsNext');

    // STEP 3: 등록 폼 요소
    const campaignStoreDisplay = document.getElementById('campaignStoreDisplay');
    const storeInfoDisplay = document.getElementById('storeInfoDisplay');
    const regUserName = document.getElementById('regUserName');
    const regUserPhone = document.getElementById('regUserPhone');
    const regPostalCode = document.getElementById('regPostalCode');
    const btnSearchAddress = document.getElementById('btnSearchAddress');
    const regAddress = document.getElementById('regAddress');
    const regAddressDetail = document.getElementById('regAddressDetail');
    const regFrameColor = document.getElementById('regFrameColor');
    const regReplaceMethod = document.getElementById('regReplaceMethod');
    const receiveMethodGroup = document.getElementById('receiveMethodGroup');
    const regReceiveMethod = document.getElementById('regReceiveMethod');
    const addressGroup = document.getElementById('addressGroup');
    const deliveryNoticeBox = document.getElementById('deliveryNoticeBox');
    const visitDatetimeGroup = document.getElementById('visitDatetimeGroup');
    const visitDateLabelText = document.getElementById('visitDateLabelText');
    const visitTimeLabelText = document.getElementById('visitTimeLabelText');
    const visitDatetimeNotice = document.getElementById('visitDatetimeNotice');
    const regVisitDate = document.getElementById('regVisitDate');
    const regVisitTime = document.getElementById('regVisitTime');
    const regAccessoryAgree = document.getElementById('regAccessoryAgree');
    const btnViewAccessoryNotice = document.getElementById('btnViewAccessoryNotice');
    const btnConfirmAccessoryNotice = document.getElementById('btnConfirmAccessoryNotice');
    const modalAccessoryInput1 = document.getElementById('modalAccessoryInput1');
    const modalAccessoryInput2 = document.getElementById('modalAccessoryInput2');
    const regSerialImage = document.getElementById('regSerialImage');
    const regDamageImage = document.getElementById('regDamageImage');
    const btnCampaignSubmit = document.getElementById('btnCampaignSubmit');
    const btnStep3Back = document.getElementById('btnStep3Back');
    const submitLoadingArea = document.getElementById('submitLoadingArea');

    // STEP 4: 완료 화면 요소
    const completeSummaryBox = document.getElementById('completeSummaryBox');
    const btnCompleteGoKakao = document.getElementById('btnCompleteGoKakao');
    const btnCompleteToSearch = document.getElementById('btnCompleteToSearch');
    const btnCompleteReset = document.getElementById('btnCompleteReset');

    // [탭 2] 접수 내역 조회 요소
    const searchNameInput = document.getElementById('searchNameInput');
    const searchPhoneInput = document.getElementById('searchPhoneInput');
    const btnSearchCampaign = document.getElementById('btnSearchCampaign');
    const searchLoadingArea = document.getElementById('searchLoadingArea');
    const searchResultMsg = document.getElementById('searchResultMsg');
    const searchResultContainer = document.getElementById('searchResultContainer');

    let currentStep = 1;
    let currentTab = 'regist';
    let verifiedSerial = '';
    let serialImageBase64 = null;
    let damageImageBase64 = null;
    let isStoreInfoLoaded = false;
    let lastKakaoMessage = '';
    let lastSubmittedUser = { name: '', phone: '' };
    let isSearching = false;
    let hasReadAccessoryNotice = false;

    function updateTopBackBtn() {
        if (!topBackBtn) return;
        const shouldShow = (currentTab === 'regist' && currentStep >= 2 && currentStep <= 4) || currentTab === 'search';
        topBackBtn.style.visibility = shouldShow ? 'visible' : 'hidden';
    }

    function switchTab(tabName) {
        currentTab = tabName;
        const isRegist = tabName === 'regist';
        if (tabRegistBtn) {
            tabRegistBtn.classList.toggle('active', isRegist);
            tabRegistBtn.setAttribute('aria-selected', isRegist ? 'true' : 'false');
        }
        if (tabSearchBtn) {
            tabSearchBtn.classList.toggle('active', !isRegist);
            tabSearchBtn.setAttribute('aria-selected', !isRegist ? 'true' : 'false');
        }
        if (panelRegist) panelRegist.classList.toggle('active', isRegist);
        if (panelSearch) panelSearch.classList.toggle('active', !isRegist);
        updateTopBackBtn();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (tabRegistBtn) {
        tabRegistBtn.addEventListener('click', () => {
            if (currentStep === 5) {
                resetCampaignFlow();
            } else if (currentTab === 'regist' && currentStep > 1) {
                showStep(1);
            }
            switchTab('regist');
        });
    }
    if (tabSearchBtn) tabSearchBtn.addEventListener('click', () => switchTab('search'));

    if (topBackBtn) {
        topBackBtn.addEventListener('click', function () {
            if (currentTab === 'search') {
                if (currentStep === 5) {
                    resetCampaignFlow();
                }
                switchTab('regist');
            } else if (currentStep === 4) {
                showStep(3);
            } else if (currentStep === 3) {
                showStep(2);
            } else if (currentStep === 2) {
                showStep(1);
            }
        });
    }

    // 4단계 스텝 전환 (1: 대상안내, 2: 대상조회, 3: 약관동의, 4: 정보입력, 5: 완료)
    function showStep(step) {
        currentStep = step;
        document.querySelectorAll('#panelRegist .form-step').forEach(el => el.classList.remove('active'));
        const targetStep = document.getElementById('step' + step);
        if (targetStep) targetStep.classList.add('active');

        if (campaignStepper) {
            campaignStepper.style.display = step === 5 ? 'none' : 'flex';
        }

        document.querySelectorAll('#campaignStepper .step-item').forEach(el => el.classList.remove('active', 'complete'));
        for (let i = 1; i <= 4; i++) {
            const tab = document.getElementById('step' + i + '-tab');
            if (!tab) continue;
            if (i < step) tab.classList.add('complete');
            else if (i === step) tab.classList.add('active');
        }
        updateTopBackBtn();
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (step === 3) {
            loadClosedDatesIfNeeded(false);
        }
    }

    // STEP 1 캐러셀 초기화 (수동 좌우 전환 + 터치 스와이프)
    let guideSlideIndex = 0;
    const totalGuideSlides = 4;
    function updateGuideCarousel(nextIdx) {
        guideSlideIndex = ((nextIdx % totalGuideSlides) + totalGuideSlides) % totalGuideSlides;
        if (guideCarouselTrack) {
            guideCarouselTrack.style.transform = `translateX(-${guideSlideIndex * 100}%)`;
        }
        guideDots.forEach((dot, idx) => {
            dot.classList.toggle('active', idx === guideSlideIndex);
        });
        if (guideCarouselCounter) {
            guideCarouselCounter.textContent = `${guideSlideIndex + 1} / ${totalGuideSlides}`;
        }
    }
    if (guidePrevBtn) guidePrevBtn.addEventListener('click', () => updateGuideCarousel(guideSlideIndex - 1));
    if (guideNextBtn) guideNextBtn.addEventListener('click', () => updateGuideCarousel(guideSlideIndex + 1));
    guideDots.forEach(dot => {
        dot.addEventListener('click', function () {
            const idx = parseInt(this.getAttribute('data-index'), 10);
            if (!isNaN(idx)) updateGuideCarousel(idx);
        });
    });
    if (guideCarouselViewport) {
        let touchStartX = 0;
        guideCarouselViewport.addEventListener('touchstart', function (e) {
            if (e.changedTouches && e.changedTouches.length > 0) {
                touchStartX = e.changedTouches[0].clientX;
            }
        }, { passive: true });
        guideCarouselViewport.addEventListener('touchend', function (e) {
            if (e.changedTouches && e.changedTouches.length > 0) {
                const dx = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(dx) > 40) {
                    updateGuideCarousel(dx < 0 ? guideSlideIndex + 1 : guideSlideIndex - 1);
                }
            }
        }, { passive: true });
    }
    if (btnGuideNext) {
        btnGuideNext.addEventListener('click', function () {
            showStep(2);
            if (serialInput) serialInput.focus();
        });
    }

    // 거래처정보 시트에서 퀄리스포츠 주소/연락처 조회 후 정품등록센터 스타일로 표시
    async function loadDefaultStoreInfo() {
        if (isStoreInfoLoaded || !storeInfoDisplay) return;
        try {
            const data = await RegAPI.fetchInitialData();
            const stores = (data && Array.isArray(data.stores)) ? data.stores : [];
            const targetName = CAMPAIGN_CONFIG.defaultStoreName;
            const matched = stores.find(s => s.name && s.name.trim() === targetName)
                || stores.find(s => s.name && s.name.includes(targetName));

            if (matched) {
                isStoreInfoLoaded = true;
                if (campaignStoreDisplay) {
                    campaignStoreDisplay.value = matched.agency ? `${matched.name} (${matched.agency})` : matched.name;
                }
                renderStoreInfoBox(matched.addr, matched.phone);
            } else {
                renderStoreInfoBox('', '1666-4756');
            }
        } catch (e) {
            renderStoreInfoBox('', '1666-4756');
        }
    }

    function renderStoreInfoBox(addr, phone) {
        if (!storeInfoDisplay) return;
        storeInfoDisplay.style.display = 'block';
        storeInfoDisplay.innerHTML = '';

        const addrLabel = document.createElement('strong');
        addrLabel.innerText = '주소:';
        storeInfoDisplay.append('📍 ', addrLabel, ` ${addr || '확인 중'}`);
        storeInfoDisplay.appendChild(document.createElement('br'));

        const phoneLabel = document.createElement('strong');
        phoneLabel.innerText = '연락처:';
        storeInfoDisplay.append('📞 ', phoneLabel, ` ${phone || '없음'}`);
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

    // 기접수 차대번호 안내 (보안: 상세 상태는 이름+연락처 조회 탭에서만 노출)
    function renderRegisteredNoticeBox() {
        resultBox.style.display = 'block';
        resultBox.style.backgroundColor = '#eff6ff';
        resultBox.style.border = '1px solid #93c5fd';
        resultBox.innerHTML = `
            <h3 style="color:#1d4ed8; text-align:center; margin-bottom:10px; font-weight:900;">이미 접수가 완료된 차대번호입니다</h3>
            <p style="color:#1e3a8a; font-size:14px; line-height:1.6; text-align:center; font-weight:700; margin-bottom:16px;">
                개인정보 보호를 위해 접수 내역 및 진행 상태는<br>
                <b>이름과 연락처</b>를 입력해 조회하실 수 있습니다.
            </p>
            <div style="text-align:center;">
                <button type="button" id="btnGoSearchTabFromNotice" class="search-btn"
                    style="background-color:#1d4ed8; width:auto; padding:12px 22px; font-size:14px; margin:0;">
                    접수 내역 조회하기 →
                </button>
            </div>
        `;
        const goBtn = document.getElementById('btnGoSearchTabFromNotice');
        if (goBtn) {
            goBtn.addEventListener('click', function () {
                switchTab('search');
                if (searchNameInput) searchNameInput.focus();
            });
        }
    }

    function renderCompleteScreen(info) {
        if (!completeSummaryBox) return;
        const rows = [
            ['이름', info.userName],
            ['연락처', info.userPhone],
            ['차대번호', info.serialNo],
            ['현재 프레임 색상', info.frameColor],
            ['교체 방법', info.replaceMethod],
            ['교체 후 수령 방법', info.receiveMethod]
        ];
        if (info.postalCode && info.address) {
            rows.splice(2, 0, ['수령지 주소', `(${info.postalCode}) ${info.address}`]);
        }
        if ((info.replaceMethod === '방문' || info.replaceMethod === '화물') && info.visitDatetime) {
            const datetimeLabel = info.replaceMethod === '화물' ? '도착 예정 일시' : '방문 희망 일시';
            rows.push([datetimeLabel, info.visitDatetime]);
        }

        completeSummaryBox.innerHTML = rows.map(([label, val]) => `
            <div class="complete-summary-row">
                <span class="complete-summary-label">${escapeHtml(label)}</span>
                <span class="complete-summary-value">${escapeHtml(val)}</span>
            </div>
        `).join('');

        showStep(5);
    }

    function clearTempStorage() {
        try {
            sessionStorage.removeItem(CAMPAIGN_STORAGE_KEY);
        } catch (e) {}
    }

    function resetCampaignFlow() {
        verifiedSerial = '';
        serialImageBase64 = null;
        damageImageBase64 = null;
        lastKakaoMessage = '';
        clearTempStorage();

        if (serialInput) serialInput.value = '';
        if (serialCount) {
            serialCount.innerText = '0자';
            serialCount.style.color = '#888';
        }
        if (resultBox) {
            resultBox.style.display = 'none';
            resultBox.innerHTML = '';
        }
        if (campAllAgree) campAllAgree.checked = false;
        campAgreeItems.forEach(item => { item.checked = false; });

        if (regUserName) regUserName.value = '';
        if (regUserPhone) regUserPhone.value = '';
        if (regPostalCode) regPostalCode.value = '';
        if (regAddress) regAddress.value = '';
        if (regAddressDetail) regAddressDetail.value = '';
        if (regFrameColor) regFrameColor.value = '';
        if (regReplaceMethod) regReplaceMethod.value = '';
        if (regReceiveMethod) regReceiveMethod.value = '';
        if (regVisitDate) regVisitDate.value = '';
        if (regVisitTime) regVisitTime.value = '';
        hasReadAccessoryNotice = false;
        if (regAccessoryAgree) regAccessoryAgree.checked = false;
        if (modalAccessoryInput1) modalAccessoryInput1.value = '';
        if (modalAccessoryInput2) modalAccessoryInput2.value = '';
        syncAccessoryModalConfirmBtn();
        toggleVisitDatetime();

        if (regSerialImage) regSerialImage.value = '';
        if (regDamageImage) regDamageImage.value = '';
        const serialPreviewBox = document.getElementById('serialImgPreviewBox');
        const damagePreviewBox = document.getElementById('damageImgPreviewBox');
        if (serialPreviewBox) serialPreviewBox.style.display = 'none';
        if (damagePreviewBox) damagePreviewBox.style.display = 'none';

        showStep(1);
    }

    function getTodayDateString() {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function getMinVisitDateString() {
        const todayStr = getTodayDateString();
        const minCfg = CAMPAIGN_CONFIG.minVisitDate || '';
        return (minCfg && minCfg > todayStr) ? minCfg : todayStr;
    }

    function isWeekendDate(dateStr) {
        if (!dateStr) return false;
        const [y, m, d] = dateStr.split('-').map(Number);
        const day = new Date(y, m - 1, d).getDay();
        return day === 0 || day === 6;
    }

    function toggleVisitDatetime() {
        if (!regReplaceMethod) return;
        const method = regReplaceMethod.value;
        const isVisit = method === '방문';
        const isFreight = method === '화물';
        const isParcel = method === '택배';
        const needsDatetime = isVisit || isFreight;

        if (deliveryNoticeBox) {
            deliveryNoticeBox.style.display = (isParcel || isFreight) ? 'block' : 'none';
        }

        if (receiveMethodGroup) {
            receiveMethodGroup.style.display = method ? 'block' : 'none';
        }
        if (!method && regReceiveMethod) {
            regReceiveMethod.value = '';
        }
        toggleAddressGroup();

        if (visitDatetimeGroup) {
            visitDatetimeGroup.style.display = needsDatetime ? 'block' : 'none';
        }

        if (needsDatetime) {
            if (visitDateLabelText) {
                visitDateLabelText.innerText = isFreight ? '도착 예정일 (평일)' : '방문 희망 날짜 (평일)';
            }
            if (visitTimeLabelText) {
                visitTimeLabelText.innerText = isFreight ? '도착 예정 시간' : '방문 희망 시간';
            }
            if (visitDatetimeNotice) {
                visitDatetimeNotice.innerHTML = isFreight
                    ? '※ 평일 10:00 ~ 17:00 선택 가능합니다. (주말 및 점심시간 13:00 ~ 14:00 제외)<br>※ 화물 도착 일정은 현장 상황에 따라 조율될 수 있습니다.'
                    : '※ 평일 10:00 ~ 17:00 선택 가능합니다. (주말 및 점심시간 13:00 ~ 14:00 제외)<br>※ 매장 상황에 따라 제품을 맡기고 가셔야 할 수 있습니다.<br>※ 예약이 꽉 찬 경우 일정이 조율될 수 있으며, 조율이 필요한 경우 카카오톡 채널로 안내드립니다.';
            }
            if (regVisitDate) {
                regVisitDate.min = getMinVisitDateString();
            }
            initVisitDatePicker();
            loadClosedDatesIfNeeded(false);
            syncAvailableTimes();
        } else {
            if (visitDatePicker) {
                visitDatePicker.clear();
            } else if (regVisitDate) {
                regVisitDate.value = '';
            }
            if (regVisitTime) regVisitTime.value = '';
            cachedSlotDate = '';
            cachedSlotMap = null;
            syncAvailableTimes();
        }
    }

    let cachedSlotDate = '';
    let cachedSlotMap = null;
    let slotFetchSeq = 0;
    let visitDatePicker = null;
    let closedDatesSet = new Set();
    let closedDatesLoaded = false;
    let closedDatesFetchedAt = 0;
    let closedDatesLoadingPromise = null;
    let defaultAllClosed = false;

    function formatDateObjLocal(dateObj) {
        const yyyy = dateObj.getFullYear();
        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
        const dd = String(dateObj.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function isVisitDateDisabled(date) {
        const day = date.getDay();
        if (day === 0 || day === 6) return true;
        if (defaultAllClosed) return true;
        return closedDatesSet.has(formatDateObjLocal(date));
    }

    function refreshVisitDatePickerState() {
        if (!visitDatePicker) return;
        visitDatePicker.set('minDate', getMinVisitDateString());
        visitDatePicker.set('disable', [isVisitDateDisabled]);
        if (regVisitDate && regVisitDate.value && (defaultAllClosed || closedDatesSet.has(regVisitDate.value))) {
            visitDatePicker.clear();
        }
    }

    function initVisitDatePicker() {
        if (!regVisitDate || typeof flatpickr !== 'function') return;
        const minDateStr = getMinVisitDateString();
        if (visitDatePicker) {
            refreshVisitDatePickerState();
            return;
        }
        visitDatePicker = flatpickr(regVisitDate, {
            locale: (flatpickr.l10ns && flatpickr.l10ns.ko) ? flatpickr.l10ns.ko : 'default',
            dateFormat: 'Y-m-d',
            minDate: minDateStr,
            disableMobile: true,
            disable: [isVisitDateDisabled],
            onOpen: function () {
                if (!closedDatesLoaded || (Date.now() - closedDatesFetchedAt > 30000)) {
                    loadClosedDatesIfNeeded(true);
                }
            },
            onChange: function (selectedDates, dateStr) {
                loadSafetySlotsForDate(dateStr);
            }
        });
    }

    async function loadClosedDatesIfNeeded(forceRefresh) {
        if (!regVisitDate) return;
        if (closedDatesLoaded && !forceRefresh) return;
        if (closedDatesLoadingPromise) return closedDatesLoadingPromise;

        const firstLoad = !closedDatesLoaded;
        if (firstLoad) {
            regVisitDate.disabled = true;
            regVisitDate.placeholder = '예약 가능 날짜 확인 중...';
        }
        closedDatesLoadingPromise = (async () => {
            try {
                const res = await RegAPI.getSafetyClosedDates();
                if (res && res.status === 'success') {
                    closedDatesSet = new Set(Array.isArray(res.closedDates) ? res.closedDates : []);
                    defaultAllClosed = Boolean(res.defaultClosed);
                    closedDatesLoaded = true;
                    closedDatesFetchedAt = Date.now();
                    refreshVisitDatePickerState();
                }
            } catch (err) {
                // 마감일 조회 실패 시 기존 날짜/시간별 검증으로 폴백
            } finally {
                closedDatesLoadingPromise = null;
                if (firstLoad) {
                    regVisitDate.disabled = false;
                    regVisitDate.placeholder = '날짜를 선택해주세요';
                }
            }
        })();
        return closedDatesLoadingPromise;
    }

    function isPastTimeToday(timeStr) {
        if (!timeStr) return false;
        const [hh, mm] = timeStr.split(':').map(Number);
        const now = new Date();
        const selectedMinutes = hh * 60 + mm;
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        return selectedMinutes <= nowMinutes;
    }

    function syncAvailableTimes() {
        if (!regVisitTime) return;
        const selectedDate = regVisitDate ? regVisitDate.value : '';
        const isToday = selectedDate && selectedDate === getTodayDateString();
        const hasSlotData = Boolean(selectedDate && cachedSlotDate === selectedDate && cachedSlotMap);
        let selectedOptionInvalid = false;

        Array.from(regVisitTime.options).forEach(opt => {
            if (!opt.value) return;
            if (!opt.dataset.baseText) {
                opt.dataset.baseText = opt.textContent;
            }
            const baseText = opt.dataset.baseText;
            const hour = opt.value.split(':')[0];
            const isPast = Boolean(isToday && isPastTimeToday(opt.value));
            const isClosed = Boolean(hasSlotData && cachedSlotMap[hour] && cachedSlotMap[hour].closed);

            opt.disabled = isPast || isClosed;
            opt.hidden = isPast;
            opt.textContent = isClosed ? `${baseText} (마감)` : baseText;

            if (regVisitTime.value === opt.value && opt.disabled) {
                selectedOptionInvalid = true;
            }
        });
        if (selectedOptionInvalid) {
            regVisitTime.value = '';
        }
    }

    async function loadSafetySlotsForDate(dateStr) {
        if (!regVisitTime) return;
        if (!dateStr) {
            cachedSlotDate = '';
            cachedSlotMap = null;
            syncAvailableTimes();
            return;
        }

        const seq = ++slotFetchSeq;
        const defaultOpt = regVisitTime.options[0];
        regVisitTime.disabled = true;
        if (defaultOpt) defaultOpt.textContent = '예약 가능 시간 확인 중...';

        try {
            const res = await RegAPI.getSafetySlots(dateStr);
            if (seq !== slotFetchSeq) return;

            if (res && res.status === 'success' && res.slots) {
                const allClosed = Object.values(res.slots).length > 0 && Object.values(res.slots).every(s => s.closed);
                if (allClosed) {
                    closedDatesSet.add(dateStr);
                    if (visitDatePicker) {
                        refreshVisitDatePickerState();
                        visitDatePicker.clear();
                    } else if (regVisitDate) {
                        regVisitDate.value = '';
                    }
                    if (regVisitTime) regVisitTime.value = '';
                    cachedSlotDate = '';
                    cachedSlotMap = null;
                    syncAvailableTimes();
                    Utils.showAlert('선택하신 날짜는 모든 시간대 예약이 마감되었습니다.\n다른 날짜를 선택해주세요.');
                    return;
                }
                cachedSlotDate = dateStr;
                cachedSlotMap = res.slots;
                syncAvailableTimes();
            } else {
                cachedSlotDate = '';
                cachedSlotMap = null;
                syncAvailableTimes();
            }
        } catch (err) {
            if (seq !== slotFetchSeq) return;
            cachedSlotDate = '';
            cachedSlotMap = null;
            syncAvailableTimes();
        } finally {
            if (seq === slotFetchSeq) {
                if (defaultOpt) defaultOpt.textContent = '시간 선택';
                regVisitTime.disabled = false;
            }
        }
    }

    if (regVisitDate) {
        if (typeof flatpickr === 'function') {
            initVisitDatePicker();
        } else {
            regVisitDate.min = getMinVisitDateString();
            regVisitDate.addEventListener('change', function () {
                const todayStr = getTodayDateString();
                const minCfg = CAMPAIGN_CONFIG.minVisitDate || '';
                if (this.value && minCfg && this.value < minCfg && minCfg > todayStr) {
                    Utils.showAlert('방문 및 화물 접수는 2026년 12월 14일(월)부터 선택 가능합니다.');
                    this.value = '';
                } else if (this.value && this.value < todayStr) {
                    Utils.showAlert('오늘 이전 날짜는 선택할 수 없습니다.');
                    this.value = '';
                } else if (isWeekendDate(this.value)) {
                    Utils.showAlert('주말(토·일)은 선택할 수 없습니다.\n평일(월~금) 날짜를 선택해주세요.');
                    this.value = '';
                }
                loadSafetySlotsForDate(this.value);
            });
        }
    }

    if (regVisitTime) {
        regVisitTime.addEventListener('focus', syncAvailableTimes);
    }

    // 기존에 남아있을 수 있는 임시 스토리지 정리 (공용 기기 개인정보 잔존 방지)
    clearTempStorage();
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
            if (!campGuideAgree.checked || !campPrivacyAgree.checked || !campThirdPartyAgree.checked || !campTransferAgree.checked) {
                Utils.showAlert('필수 약관(캠페인 진행 안내, 개인정보 수집·이용, 제3자 제공, 국외 이전)에 모두 동의해주세요.');
                return;
            }
            loadDefaultStoreInfo();
            showStep(4);
        });
    }

    if (btnCompleteGoKakao) {
        btnCompleteGoKakao.addEventListener('click', function () {
            if (!lastKakaoMessage) return;
            copyTextAndOpenKakao(
                lastKakaoMessage,
                '아래 내용을 복사해서 카카오톡 채널에 붙여넣기 해주세요.\n\n' + lastKakaoMessage
            );
        });
    }

    if (btnCompleteToSearch) {
        btnCompleteToSearch.addEventListener('click', function () {
            switchTab('search');
            if (lastSubmittedUser.name && searchNameInput) searchNameInput.value = lastSubmittedUser.name;
            if (lastSubmittedUser.phone && searchPhoneInput) searchPhoneInput.value = lastSubmittedUser.phone;
            if (lastSubmittedUser.name && lastSubmittedUser.phone) {
                searchCampaignRegistration();
            }
        });
    }

    if (btnCompleteReset) {
        btnCompleteReset.addEventListener('click', resetCampaignFlow);
    }

    if (serialInput) {
        serialInput.addEventListener('input', function () {
            this.value = this.value.replace(/[^0-9]/g, '');
            if (verifiedSerial && this.value !== verifiedSerial) {
                verifiedSerial = '';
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
        });
    }

    if (searchPhoneInput) {
        searchPhoneInput.addEventListener('input', function (e) {
            e.target.value = Utils.formatPhone(e.target.value);
        });
        searchPhoneInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchCampaignRegistration();
            }
        });
    }

    function openAddressSearch() {
        if (typeof daum === 'undefined' || !daum.Postcode) {
            Utils.showAlert('주소 검색 기능을 불러오는 중입니다. 잠시 후 다시 시도해주세요.');
            return;
        }
        const modalEl = document.getElementById('modalAddressSearch');
        const layerEl = document.getElementById('postcodeLayer');
        if (!modalEl || !layerEl) return;

        modalEl.style.display = 'flex';
        layerEl.innerHTML = '';

        new daum.Postcode({
            oncomplete: function (data) {
                const roadAddr = data.roadAddress || '';
                const jibunAddr = data.jibunAddress || '';
                let fullBaseAddr = roadAddr || jibunAddr;

                if (data.buildingName && roadAddr) {
                    fullBaseAddr += ` (${data.buildingName})`;
                }

                if (regPostalCode) regPostalCode.value = data.zonecode || '';
                if (regAddress) regAddress.value = fullBaseAddr;
                modalEl.style.display = 'none';
                if (regAddressDetail) regAddressDetail.focus();
            },
            width: '100%',
            height: '100%'
        }).embed(layerEl);
    }

    if (btnSearchAddress) btnSearchAddress.addEventListener('click', openAddressSearch);
    if (regPostalCode) regPostalCode.addEventListener('click', openAddressSearch);
    if (regAddress) regAddress.addEventListener('click', openAddressSearch);

    function isAccessoryInputsValid() {
        const val1 = modalAccessoryInput1 ? modalAccessoryInput1.value.replace(/\s+/g, '') : '';
        const val2 = modalAccessoryInput2 ? modalAccessoryInput2.value.replace(/\s+/g, '') : '';
        return val1 === '배터리분리' && val2 === '장착물탈거';
    }

    function syncAccessoryModalConfirmBtn() {
        const allValid = isAccessoryInputsValid();
        if (btnConfirmAccessoryNotice) {
            btnConfirmAccessoryNotice.disabled = !allValid;
            btnConfirmAccessoryNotice.style.opacity = allValid ? '1' : '0.5';
            btnConfirmAccessoryNotice.style.cursor = allValid ? 'pointer' : 'not-allowed';
        }
    }

    [modalAccessoryInput1, modalAccessoryInput2].forEach(inputEl => {
        if (inputEl) {
            inputEl.addEventListener('input', syncAccessoryModalConfirmBtn);
        }
    });

    if (regAccessoryAgree) {
        regAccessoryAgree.addEventListener('click', function (e) {
            if (!hasReadAccessoryNotice) {
                e.preventDefault();
                openModal('modalAccessoryNotice');
            }
        });
    }
    if (btnViewAccessoryNotice) {
        btnViewAccessoryNotice.addEventListener('click', function () {
            openModal('modalAccessoryNotice');
        });
    }
    if (btnConfirmAccessoryNotice) {
        btnConfirmAccessoryNotice.addEventListener('click', function () {
            if (!isAccessoryInputsValid()) {
                Utils.showAlert('각 안내 항목 아래에 "배터리분리"와 "장착물탈거"를 정확히 입력해주세요.');
                return;
            }
            hasReadAccessoryNotice = true;
            if (regAccessoryAgree) regAccessoryAgree.checked = true;
            closeModal('modalAccessoryNotice');
        });
    }

    function toggleAddressGroup() {
        if (!addressGroup || !regReceiveMethod) return;
        const receiveVal = regReceiveMethod.value;
        const needsAddress = (receiveVal === '택배' || receiveVal === '화물');
        addressGroup.style.display = needsAddress ? 'block' : 'none';
        if (!needsAddress) {
            if (regPostalCode) regPostalCode.value = '';
            if (regAddress) regAddress.value = '';
            if (regAddressDetail) regAddressDetail.value = '';
        }
    }

    if (regReplaceMethod) {
        regReplaceMethod.addEventListener('change', function () {
            if (regReceiveMethod) {
                regReceiveMethod.value = regReplaceMethod.value;
            }
            toggleVisitDatetime();
        });
    }

    if (regReceiveMethod) {
        regReceiveMethod.addEventListener('change', toggleAddressGroup);
    }

    if (btnStep3Back) {
        btnStep3Back.addEventListener('click', function () {
            showStep(3);
        });
    }

    [1, 2, 3].forEach(stepNum => {
        const tabEl = document.getElementById('step' + stepNum + '-tab');
        if (tabEl) {
            tabEl.style.cursor = 'pointer';
            tabEl.addEventListener('click', function () {
                if (currentStep > stepNum && currentStep < 5) {
                    showStep(stepNum);
                }
            });
        }
    });

    if (btnCampaignCheck) btnCampaignCheck.addEventListener('click', checkCampaign);
    if (btnCampaignSubmit) btnCampaignSubmit.addEventListener('click', submitCampaignRegistration);
    if (btnSearchCampaign) btnSearchCampaign.addEventListener('click', searchCampaignRegistration);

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
        btnCampaignCheck.disabled = true;
        btnCampaignCheck.innerText = '진단 중...';
        loadingArea.style.display = 'flex';

        try {
            const response = await RegAPI.checkCampaign(val);

            loadingArea.style.display = 'none';
            btnCampaignCheck.disabled = false;
            btnCampaignCheck.innerText = '진단하기';

            if (response.status === 'danger') {
                verifiedSerial = val;
                loadDefaultStoreInfo();
                showStep(3);
            } else if (response.status === 'registered') {
                renderRegisteredNoticeBox();
            } else if (response.status === 'safe') {
                resultBox.style.display = 'block';
                resultBox.style.backgroundColor = '#f0fdf4';
                resultBox.style.border = '1px solid #86efac';
                resultBox.innerHTML = `
                    <h3 style="color:#166534; text-align:center; margin-bottom:10px; font-weight:900;">안전성 진단 캠페인 대상이 아닙니다</h3>
                    <p style="color:#14532d; font-size:14px; line-height:1.5; text-align:center; font-weight:700; margin-bottom:0;">
                        고객님의 제품은 안전성 진단 캠페인 대상 모델이 아닙니다.<br>안심하고 즐거운 라이딩을 이어가세요!
                    </p>
                `;
            } else if (response.status === 'unknown') {
                resultBox.style.display = 'block';
                resultBox.style.backgroundColor = '#f8fafc';
                resultBox.style.border = '1px solid #cbd5e1';
                resultBox.innerHTML = `
                    <h3 style="color:#334155; text-align:center; margin-bottom:10px; font-weight:900;">캠페인 대상 목록에서 확인되지 않습니다</h3>
                    <p style="color:#475569; font-size:14px; line-height:1.6; text-align:center; font-weight:700; margin-bottom:15px; word-break:keep-all;">
                        입력하신 번호는 안전성 진단 캠페인 대상에 해당하지 않습니다.<br>
                        <strong style="color:#15803d;">대상 범위에 포함되지 않는 경우 안심하고 안전하게 이용하셔도 됩니다.</strong><br><br>
                        차대번호 오타가 있을 수 있으니 번호를 다시 한 번 확인해 주시고,<br>
                        추가로 궁금한 사항이 있으시면 카카오톡 채널로 편하게 문의해 주세요.
                    </p>
                    <div style="text-align:center; margin-top:20px;">
                        <a href="#" class="campaign-subtle-kakao-btn" onclick="window.copyAndGoKakao(event, '${escapeHtml(val)}')">카카오톡으로 문의하기</a>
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
            showStep(2);
            return;
        }
        if (!campGuideAgree.checked || !campPrivacyAgree.checked || !campThirdPartyAgree.checked || !campTransferAgree.checked) {
            Utils.showAlert('필수 약관에 동의해주세요.');
            showStep(3);
            return;
        }

        const storeName = CAMPAIGN_CONFIG.defaultStoreName;
        const userName = regUserName ? regUserName.value.trim() : '';
        const userPhone = regUserPhone ? regUserPhone.value.trim() : '';
        const postalCode = regPostalCode ? regPostalCode.value.trim() : '';
        const baseAddress = regAddress ? regAddress.value.trim() : '';
        const detailAddress = regAddressDetail ? regAddressDetail.value.trim() : '';
        const fullAddress = detailAddress ? `${baseAddress} ${detailAddress}` : baseAddress;
        const frameColor = regFrameColor ? regFrameColor.value : '';
        const replaceMethod = regReplaceMethod ? regReplaceMethod.value : '';
        const receiveMethod = regReceiveMethod ? regReceiveMethod.value : '';
        const needsAddress = (receiveMethod === '택배' || receiveMethod === '화물');
        const visitDate = regVisitDate ? regVisitDate.value : '';
        const visitTime = regVisitTime ? regVisitTime.value : '';
        const needsDatetime = (replaceMethod === '방문' || replaceMethod === '화물');
        const formattedVisit = (needsDatetime && visitDate && visitTime) ? `${visitDate} ${visitTime}` : '';

        if (!userName) {
            Utils.showAlert('이름을 입력해주세요.', () => { if (regUserName) regUserName.focus(); });
            return;
        }
        if (!/^[가-힣a-zA-Z\s]+$/.test(userName)) {
            Utils.showAlert('이름은 한글과 영문만 입력 가능합니다.', () => { if (regUserName) regUserName.focus(); });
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
        if (!receiveMethod) {
            Utils.showAlert('교체 후 수령 방법을 선택해주세요.', () => { if (regReceiveMethod) regReceiveMethod.focus(); });
            return;
        }
        if (needsAddress && (!postalCode || !baseAddress)) {
            Utils.showAlert('수령지 주소를 검색하여 입력해주세요.', () => { openAddressSearch(); });
            return;
        }
        if (needsDatetime) {
            const isFreight = replaceMethod === '화물';
            const todayStr = getTodayDateString();
            const minCfg = CAMPAIGN_CONFIG.minVisitDate || '';
            if (!visitDate) {
                Utils.showAlert(isFreight ? '도착 예정일을 선택해주세요.' : '방문 희망 날짜를 선택해주세요.', () => { if (regVisitDate) regVisitDate.focus(); });
                return;
            }
            if (minCfg && visitDate < minCfg && minCfg > todayStr) {
                Utils.showAlert('방문 및 화물 접수는 2026년 12월 14일(월)부터 선택 가능합니다.', () => { if (regVisitDate) regVisitDate.focus(); });
                return;
            }
            if (visitDate < todayStr) {
                Utils.showAlert('오늘 이전 날짜는 선택할 수 없습니다.', () => { if (regVisitDate) regVisitDate.focus(); });
                return;
            }
            if (isWeekendDate(visitDate)) {
                Utils.showAlert('주말(토·일)은 선택할 수 없습니다. 평일 날짜를 선택해주세요.', () => { if (regVisitDate) regVisitDate.focus(); });
                return;
            }
            if (!visitTime) {
                Utils.showAlert(isFreight ? '도착 예정 시간을 선택해주세요.' : '방문 희망 시간을 선택해주세요.', () => { if (regVisitTime) regVisitTime.focus(); });
                return;
            }
            if (visitDate === todayStr && isPastTimeToday(visitTime)) {
                syncAvailableTimes();
                Utils.showAlert('현재 시간 이후의 시간대를 선택해주세요.', () => { if (regVisitTime) regVisitTime.focus(); });
                return;
            }
            const visitHour = visitTime.split(':')[0];
            if (cachedSlotDate === visitDate && cachedSlotMap && cachedSlotMap[visitHour] && cachedSlotMap[visitHour].closed) {
                syncAvailableTimes();
                Utils.showAlert('선택하신 시간대는 예약이 마감되었습니다. 다른 시간대를 선택해주세요.', () => { if (regVisitTime) regVisitTime.focus(); });
                return;
            }
        }
        if (!hasReadAccessoryNotice || !regAccessoryAgree || !regAccessoryAgree.checked) {
            Utils.showAlert('배터리 및 액세서리 분리 안내문을 읽고 확인 체크를 완료해주세요.', () => {
                openModal('modalAccessoryNotice');
            });
            return;
        }
        if (!serialImageBase64) {
            Utils.showAlert('차대번호 사진을 첨부해주세요.');
            return;
        }

        btnCampaignSubmit.disabled = true;
        btnCampaignSubmit.innerText = '접수 처리 중...';
        if (submitLoadingArea) submitLoadingArea.style.display = 'flex';
        const waitTextEl = document.getElementById('waitText');
        if (waitTextEl) waitTextEl.innerText = '잠시만 기다려주세요.';
        window.GLOBAL_RETRY_COUNT = 0;

        try {
            const res = await RegAPI.submitCampaign({
                storeName: storeName,
                userName: userName,
                userPhone: userPhone,
                postalCode: postalCode,
                address: fullAddress,
                serialNo: verifiedSerial,
                frameColor: frameColor,
                replaceMethod: replaceMethod,
                receiveMethod: receiveMethod,
                visitDatetime: formattedVisit,
                accessoryNotice: '안내문확인완료',
                campaignGuideConsent: campGuideAgree.checked,
                transferConsent: campTransferAgree.checked,
                marketingConsent: campMarketingAgree ? campMarketingAgree.checked : false,
                serialImageData: serialImageBase64,
                damageImageData: damageImageBase64 || ''
            });

            btnCampaignSubmit.disabled = false;
            btnCampaignSubmit.innerText = '예약하기';
            if (submitLoadingArea) submitLoadingArea.style.display = 'none';

            if (res.result !== 'success') {
                if (!(res.message && res.message.includes('이미 안전성 검사 접수가 완료된') && window.GLOBAL_RETRY_COUNT > 0)) {
                    const isAlreadyRegistered = res.message && res.message.includes('이미 안전성 검사 접수가 완료된');
                    const isSlotFull = res.code === 'SLOT_FULL';
                    Utils.showAlert(res.message || '접수 중 오류가 발생했습니다.', function () {
                        if (isAlreadyRegistered) {
                            resetCampaignFlow();
                        } else if (isSlotFull && visitDate) {
                            loadClosedDatesIfNeeded(true);
                            loadSafetySlotsForDate(visitDate);
                            if (regVisitTime) regVisitTime.focus();
                        }
                    });
                    return;
                }
            }

            const messageLines = [
                '[안전성 진단 캠페인 예약]',
                `이름 : ${userName}`,
                `연락처 : ${userPhone}`,
                `차대번호 : ${verifiedSerial}`,
                `현재 프레임 색상 : ${frameColor}`,
                `교체 방법 : ${replaceMethod}`,
                `교체 후 수령 방법 : ${receiveMethod}`
            ];
            if (postalCode && fullAddress) {
                messageLines.splice(3, 0, `수령지 주소 : (${postalCode}) ${fullAddress}`);
            }
            if (needsDatetime && formattedVisit) {
                const datetimeLabel = replaceMethod === '화물' ? '도착 예정 일시' : '방문 희망 일시';
                messageLines.push(`${datetimeLabel} : ${formattedVisit}`);
            }

            lastKakaoMessage = messageLines.join('\n');
            lastSubmittedUser = { name: userName, phone: userPhone };
            clearTempStorage();

            // 완료 화면으로 전환 후 예약 메시지 복사 및 카카오톡 모달 오픈
            renderCompleteScreen({
                userName: userName,
                userPhone: userPhone,
                postalCode: postalCode,
                address: fullAddress,
                serialNo: verifiedSerial,
                frameColor: frameColor,
                replaceMethod: replaceMethod,
                receiveMethod: receiveMethod,
                visitDatetime: formattedVisit
            });

            copyTextAndOpenKakao(
                lastKakaoMessage,
                '예약 정보가 접수되었습니다.\n아래 내용을 복사해서 카카오톡 채널에 붙여넣기 해주세요.\n\n' + lastKakaoMessage
            );
        } catch (error) {
            btnCampaignSubmit.disabled = false;
            btnCampaignSubmit.innerText = '예약하기';
            if (submitLoadingArea) submitLoadingArea.style.display = 'none';
            Utils.showAlert('접수 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.\n' + error.message);
        }
    }

    async function searchCampaignRegistration() {
        const name = searchNameInput ? searchNameInput.value.trim() : '';
        const phone = searchPhoneInput ? searchPhoneInput.value.trim() : '';

        if (!name || !phone) {
            Utils.showAlert('이름과 연락처를 모두 입력해주세요.');
            return;
        }
        if (isSearching) return;
        isSearching = true;

        searchResultContainer.innerHTML = '';
        searchResultMsg.style.display = 'none';
        searchLoadingArea.style.display = 'flex';
        btnSearchCampaign.disabled = true;

        try {
            const res = await RegAPI.searchCampaign(name, phone);
            searchLoadingArea.style.display = 'none';
            btnSearchCampaign.disabled = false;
            isSearching = false;

            if (res.status === 'success' && Array.isArray(res.data) && res.data.length > 0) {
                searchResultMsg.style.display = 'block';
                searchResultMsg.style.backgroundColor = '#f0fdf4';
                searchResultMsg.style.border = '1px solid #86efac';
                searchResultMsg.innerHTML = `<span style="color:#166534; font-weight:700;">총 ${res.data.length}건의 안전성 진단 캠페인 접수 내역이 있습니다.</span>`;

                searchResultContainer.innerHTML = res.data.map((item, idx) => {
                    const visitLabel = item.replaceMethod === '화물' ? '도착 예정 일시' : '방문 희망 일시';
                    const visitRow = item.visitDatetime
                        ? `<div class="info-row"><span class="info-label">${visitLabel}</span><span class="info-value">${formatDateTimeDisplay(item.visitDatetime)}</span></div>`
                        : '';
                    const colorRow = item.frameColor
                        ? `<div class="info-row"><span class="info-label">현재 프레임 색상</span><span class="info-value">${escapeHtml(item.frameColor)}</span></div>`
                        : '';
                    const methodRow = item.replaceMethod
                        ? `<div class="info-row"><span class="info-label">교체 방법</span><span class="info-value">${escapeHtml(item.replaceMethod)}</span></div>`
                        : '';
                    const receiveRow = item.receiveMethod
                        ? `<div class="info-row"><span class="info-label">교체 후 수령 방법</span><span class="info-value">${escapeHtml(item.receiveMethod)}</span></div>`
                        : '';
                    return `
                        <div class="result-card" style="margin-bottom: 14px;">
                            <span class="index-badge"># ${res.data.length - idx} / ${res.data.length}</span>
                            <div style="text-align:center; margin-bottom:10px;">
                                <span class="status-badge" style="background:#e67e22; color:#fff;">${escapeHtml(item.status || '접수완료')}</span>
                            </div>
                            <div class="info-row"><span class="info-label">차대번호</span><span class="info-value" style="color:#e74c3c;">${escapeHtml(item.serial)}</span></div>
                            <div class="info-row"><span class="info-label">접수 거래처</span><span class="info-value">${escapeHtml(item.store || '-')}</span></div>
                            ${colorRow}
                            ${methodRow}
                            ${receiveRow}
                            ${visitRow}
                            <div class="info-row"><span class="info-label">접수일자</span><span class="info-value">${formatDateDisplay(item.date)}</span></div>
                        </div>
                    `;
                }).join('');
            } else {
                searchResultMsg.style.display = 'block';
                searchResultMsg.style.backgroundColor = '#fef2f2';
                searchResultMsg.style.border = '1px solid #fecaca';
                searchResultMsg.innerHTML = '<span class="error-text">❌ 일치하는 안전성 진단 접수 내역이 없습니다.</span>';
            }
        } catch (error) {
            searchLoadingArea.style.display = 'none';
            btnSearchCampaign.disabled = false;
            isSearching = false;
            Utils.showAlert('조회 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.\n' + error.message);
        }
    }
});
