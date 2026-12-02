window.UIHandler = {
    init(scene) {
        this.scene = scene;


        this.applesEl = document.getElementById('apple-score');
        this.ageEl = document.getElementById('player-age');
        this.ageProgressBarEl = document.getElementById('age-progress-bar');
        this.shieldDurationBarEl = document.getElementById('shield-duration-bar');
        this.shieldDurationRemainCounterEl = document.getElementById('shield-duration-remain-counter');
        this.shieldPausedIndicatorEl = document.getElementById('shield-paused-indicator');
        this.shieldCumulationCounterEl = document.getElementById('shield-cumulation-counter');
        

        this.popupOverlay = document.getElementById('game-popup');
        this.popupCloseBtn = document.getElementById('popup-close-btn');
        this.popupTitle = document.getElementById('popup-title');
        this.popupSubtitle = document.getElementById('popup-subtitle');
        this.popupDesc = document.getElementById('popup-desc');
        this.popupEventIcon = document.getElementById('popup-icon-container');
        this.popupPrimaryBtn = document.getElementById('popup-primary-btn');
        this.popupPrimaryBtnText = document.getElementById('popup-primary-btn-text');
        this.popupPrimaryBtnIcon = document.getElementById('popup-primary-btn-icon');
        this.popupSecondaryBtn = document.getElementById('popup-secondary-btn');

        if (this.popupCloseBtn) {
            this.popupCloseBtn.addEventListener('click', () => this.hidePopup());
        }
        if (this.popupOverlay) {
            this.popupOverlay.addEventListener('click', (e) => {
                if (e.target === this.popupOverlay) {
                    this.hidePopup();
                }
            });
        }


        this.popupShieldDuration = document.getElementById('shield-duration-popup');

        this.popupQueue = [];
    },

    // Обновление кол-ва яблок / игрового счета
    updateApplesCount(newApples) {
        if (newApples < 0) throw Error('Invalid apples count.');
        if (this.applesEl) this.applesEl.innerText = newApples;
    },

    // Обновление возраста игрока
    updatePlayerAge(newAge) {
        if (newAge < 1) throw Error('Invalid age value.');
        if (this.ageEl) this.ageEl.innerText = Math.floor(newAge);
    },

    // Обновление прогресса цикла игрока
    updatePlayerAgeBar(newProgressValue = 0.0) {
        if (newProgressValue < 0) newProgressValue = 0;
        if (newProgressValue > 100) newProgressValue = 100;
        if (this.ageProgressBarEl) {
            this.ageProgressBarEl.style.width = newProgressValue + '%';
        }
    },

    // Обновление длительности активного щита НСЖ
    updateShieldDurationBar(newProgressValue = 0.0) {
        if (newProgressValue < 0) newProgressValue = 0;
        if (newProgressValue > 100) newProgressValue = 100;
        if (this.shieldDurationBarEl) {
            this.shieldDurationBarEl.style.width = newProgressValue + '%';
        }
    },

    // Обновить остаток лет действия щита НСЖ
    updateShieldDurationRemainCounter(newValue = 0) {
        if (newValue < 0) newValue = 0;
        if (newValue > 100) newValue = 100;
        if (this.shieldDurationRemainCounterEl) {
            this.shieldDurationRemainCounterEl.innerHTML = newValue;
        }
    },

    // Обновить счетчик накоплений щита НСЖ
    updateShieldCumulationCounter(newValue = 0) {
        if (newValue < 0) newValue = 0;
        if (this.shieldCumulationCounterEl) {
            this.shieldCumulationCounterEl.innerHTML = newValue;
        }
    },

    // Индикация состояния щита НСЖ
    toggleShieldPausedIndicator(isPaused = false) {
        if (isPaused) {
            this.shieldPausedIndicatorEl.classList.add('visible');
        }
        else {
            this.shieldPausedIndicatorEl.classList.remove('visible');
        }
    },

    // Очередь попапов: события не должны перекрывать друг друга
    popupQueue: [],

    // Открыть попап
    showPopup(data) {
        if (!this.popupOverlay || !data) return;

        if (!this.popupOverlay.classList.contains('visible')) {
            this._renderPopup(data);
            return;
        }

        // Если попап уже открыт — покажем следующий после его закрытия
        this.popupQueue.push(data);
    },

    // Отрисовать попап
    _renderPopup(data) {
        this.scene.pauseGame();

        // Текст попапа
        if (this.popupTitle) this.popupTitle.innerText = data.title || '';
        if (this.popupSubtitle) this.popupSubtitle.innerText = data.subtitle || '';
        if (this.popupDesc) this.popupDesc.innerText = data.description || '';

        if (data.primaryButtonIsActive == null) data.primaryButtonIsActive = true;

        // Основная иконка
        if (this.popupEventIcon) {
            this.popupEventIcon.innerHTML = data.eventIcon || '';
        }

        // Настройка ползунка (если передан data.slider)
        const sliderContainer = document.getElementById('popup-slider-container');
        const sliderInput = document.getElementById('popup-slider-input');
        const sliderLabel = document.getElementById('popup-slider-label');
        const sliderValueEl = document.getElementById('popup-slider-value');
        const sliderMinEl = document.getElementById('popup-slider-min');
        const sliderMaxEl = document.getElementById('popup-slider-max');

        let currentSliderValue = null;

        if (sliderContainer && sliderInput) {
            if (data.slider) {
                const {
                    min = 1,
                    max = 3,
                    step = 1,
                    value = min,
                    label = 'Значение:',
                    unit = '',
                    formatValue = (v) => `${v}${unit}`
                } = data.slider;

                currentSliderValue = Number(value);
                sliderContainer.style.display = '';

                if (sliderLabel) sliderLabel.innerText = label;
                if (sliderMinEl) sliderMinEl.innerText = formatValue(min);
                if (sliderMaxEl) sliderMaxEl.innerText = formatValue(max);

                sliderInput.min = min;
                sliderInput.max = max;
                sliderInput.step = step;
                sliderInput.value = currentSliderValue;

                if (sliderValueEl) {
                    sliderValueEl.innerText = formatValue(currentSliderValue);
                }

                function updateProgress() {
                    var range = max - min;
                    var percent = 0;
                    if (range > 0) {
                        percent = ((currentSliderValue - min) / range) * 100;
                    }
                    sliderInput.style.setProperty('--val', percent + '%');
                }
                updateProgress();

                sliderInput.oninput = () => {
                    currentSliderValue = Number(sliderInput.value);
                    if (sliderValueEl) {
                        sliderValueEl.innerText = formatValue(currentSliderValue);
                    }
                    updateProgress();
                    if (typeof data.slider.onChange === 'function') {
                        data.slider.onChange(currentSliderValue);
                    }
                };
            } else {
                sliderContainer.style.display = 'none';
                sliderInput.oninput = null;
            }
        }

        // Флаг для защиты от случайных кликов (изначально кнопки заблокированы)
        let isPopupInteractive = false;
        const unlockTimeout = setTimeout(() => {
            isPopupInteractive = true;
        }, 500);

        // Настройка основной кнопки
        if (this.popupPrimaryBtn) {
            if (data.primaryButtonIsActive) {
                this.popupPrimaryBtn.classList.remove('disabled');
            }
            else {
                this.popupPrimaryBtn.classList.add('disabled');
            }
        }

        if (this.popupPrimaryBtn && data.onPrimaryClick) {
            this.popupPrimaryBtn.style.display = '';
            if (this.popupPrimaryBtnText) {
                this.popupPrimaryBtnText.innerText = data.primaryButtonText || 'Ок';
            }
            
            // Очищаем старые обработчики и вешаем новый
            this.popupPrimaryBtn.onclick = () => {
                if (!isPopupInteractive) return;
                clearTimeout(unlockTimeout);

                // Проверяем актуальное состояние кнопки: ползунок мог изменить доступность
                if (!this.popupPrimaryBtn.classList.contains('disabled')) {
                    data.onPrimaryClick(currentSliderValue);
                    if (data.closeOnPrimary !== false) {
                        this.hidePopup();
                    }
                }
            };

            // Иконка основной кнопки (может отсутствовать)
            if (this.popupPrimaryBtnIcon) {
                this.popupPrimaryBtnIcon.innerHTML = data.primaryButtonIcon || '';
            }

        } else if (this.popupPrimaryBtn) {
            this.popupPrimaryBtn.style.display = 'none';
        }

        // Настройка второстепенной кнопки
        if (this.popupSecondaryBtn) {
            if (data.secondaryButtonText) {
                this.popupSecondaryBtn.style.display = '';
                this.popupSecondaryBtn.innerText = data.secondaryButtonText;
                this.popupSecondaryBtn.onclick = () => {
                    if (!isPopupInteractive) return;
                    clearTimeout(unlockTimeout);
                    
                    if (data.onSecondaryClick) data.onSecondaryClick();
                    this.hidePopup();
                };
            } else {
                this.popupSecondaryBtn.style.display = 'none';
            }
        }

        this.popupOverlay.classList.add('visible');
    },

    // Скрыть попап
    hidePopup() {
        if (!this.popupOverlay || !this.popupOverlay.classList.contains('visible')) {
            return;
        }

        this.popupOverlay.classList.remove('visible');

        // Если в очереди есть ещё события — показываем следующее, игру не возобновляем
        if (this.popupQueue.length > 0) {
            const nextPopup = this.popupQueue.shift();
            this._renderPopup(nextPopup);
            return;
        }

        // После завершения игры сцену не возобновляем
        if (this.scene && !this.scene.isGameOver) {
            this.scene.resumeGame();
        }
    },


    // Открыть попап продолжительности действия щита НСЖ
    showShieldDurationPopup() {
        if (this.popupShieldDuration) {
            this.popupShieldDuration.classList.add('visible');
        }
    },

    // Скрыть попап продолжительности действия щита НСЖ
    hideShieldDurationPopup() {
        if (this.popupShieldDuration) {
            this.popupShieldDuration.classList.remove('visible');
        }
    },


    // Показать подсказку
    showHint(text) {
        const overlay = document.getElementById('hint-overlay');
        const textEl = document.getElementById('hint-text');

        if (textEl) textEl.innerText = text;

        overlay.classList.add('visible');

        overlay.onclick = () => {
            this.hideHint();
        };
    },

    // Скрыть подсказку
    hideHint() {
        const overlay = document.getElementById('hint-overlay');
        if (overlay) {
            overlay.classList.remove('visible');
        }
    },



    // Конфиг для соцсетей
    shareConfig: {
        url: 'https://stravita.by/game/',
        imageUrl: 'https://stravita.by/game/share.jpg',
        title: 'Игра Stravita: ваше будущее принесло плоды!',
        text: 'Мой урожай — {apples} яблок!\nА сколько накопите вы?',
        photoUrl: ''
    },

    enabledNetworks: ['tg', 'vk'],
    currentApples: 0, // Храним текущие яблоки прямо в объекте, чтобы не терять видимость

    // Картинка для нативного шеринга (готовится заранее на финальном экране)
    shareImageBlob: null,
    shareImageFile: null,
    shareImagePreparing: null,
    shareImageApples: null,

    // Соответствие текстур дерева и SVG-файлов для открытки
    treeAssetByKey: {
        'weak-sapling': './assets/tree-sprites/weak-sapling.svg',
        'growing-sapling-1': './assets/tree-sprites/growing-sapling-1.svg',
        'growing-sapling-2': './assets/tree-sprites/growing-sapling-2.svg',
        'strong-tree': './assets/tree-sprites/strong-tree.svg',
    },

    // Показать финальный экран
    showResultScreen(applesCount) {
        this.currentApples = applesCount; // Сохраняем для использования в других методах

        // Ссылка на текущую страницу игры (актуально и при встраивании через iframe)
        if (window.location && /^https?:$/.test(window.location.protocol)) {
            this.shareConfig.url = window.location.href.split('#')[0];
        }

        const resultScreen = document.getElementById('result-screen');
        const sharePopup = document.getElementById('share-popup');
        const shareButtonsContainer = document.getElementById('share-buttons');
        
        document.getElementById('result-apples').textContent = Number(applesCount).toLocaleString('ru-RU');
        
        if (this.shareConfig.photoUrl) {
            document.getElementById('result-photo').style.backgroundImage = `url("${this.shareConfig.photoUrl}")`;
        }

        // Рендер кнопок шеринга
        const enc = encodeURIComponent;
        const networks = {
            tg: { name: 'Telegram',   link: (c, t) => `https://t.me/share/url?url=${enc(c.url)}&text=${enc(t)}` },
            vk: { name: 'ВКонтакте',  link: (c, t) => `https://vk.com/share.php?url=${enc(c.url)}&title=${enc(c.title)}&comment=${enc(t)}&image=${enc(c.imageUrl)}&noparse=true` }
        };

        const postText = this.shareConfig.text.replace('{apples}', applesCount.toLocaleString('ru-RU'));
        document.getElementById('share-text').textContent = postText;
        
        shareButtonsContainer.innerHTML = '';
        this.enabledNetworks.forEach((key) => {
            const net = networks[key];
            const a = document.createElement('a');
            a.className = 'simple-green-button text-btn';
            a.href = net.link(this.shareConfig, postText);
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = net.name;
            shareButtonsContainer.appendChild(a);
        });

        const openShareBtn = document.getElementById('open-share-button');
        openShareBtn.onclick = () => {
            const isMobile = /Android|iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) &&
                (navigator.maxTouchPoints > 0 || !/Macintosh/i.test(navigator.userAgent));

            // На мобильных пробуем нативный share с картинкой, на ПК — попап
            if (isMobile && navigator.share) {
                this.shareResultAsImage();
            } else {
                sharePopup.classList.add('visible');
            }
        };

        const downloadBtn = document.getElementById('download-share-image-button');
        if (downloadBtn) {
            downloadBtn.onclick = async () => {
                let blob = this.shareImageBlob;
                if (!blob) {
                    try {
                        blob = await this.createShareImageBlob(this.currentApples);
                    } catch (e) {
                        blob = null;
                    }
                }
                if (blob) {
                    this.downloadBlobAsFile(blob, 'stravita-result.jpg');
                }
            };
        }

        const closeShare = () => sharePopup.classList.remove('visible');
        document.getElementById('close-share-button').onclick = closeShare;
        document.getElementById('back-to-results-button').onclick = closeShare;

        // Открываем финальный экран
        resultScreen.classList.add('is-open');

        // Заранее готовим открытку с деревом, чтобы share на мобильных
        // вызывался сразу по клику (важно для iOS/Android)
        const schedule = window.requestAnimationFrame || ((cb) => setTimeout(cb, 0));
        schedule(() => this.prepareShareImage(applesCount));
    },

    // Загрузка SVG/PNG в Image (для отрисовки на открытке)
    loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Не удалось загрузить ${src}`));
            img.src = src;
        });
    },

    // Скруглённый прямоугольник на canvas
    roundRect(ctx, x, y, width, height, radius) {
        const r = Math.min(radius, width / 2, height / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + width, y, x + width, y + height, r);
        ctx.arcTo(x + width, y + height, x, y + height, r);
        ctx.arcTo(x, y + height, x, y, r);
        ctx.arcTo(x, y, x + width, y, r);
        ctx.closePath();
    },

    // Собираем открытку 1080×1080: дерево игрока + результат + брендирование
    async createShareImageBlob(applesCount) {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return null;
        }

        const navy = '#0057A3';
        const green = '#95BF0B';
        const darkText = '#3B3B3B';

        // Фон и верхняя фирменная полоса
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const topGradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        topGradient.addColorStop(0, navy);
        topGradient.addColorStop(1, green);
        ctx.fillStyle = topGradient;
        ctx.fillRect(0, 0, canvas.width, 16);

        // Заголовки
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';

        ctx.fillStyle = navy;
        ctx.font = 'bold 54px "PT Sans", Arial, sans-serif';
        ctx.fillText('Моё будущее принесло плоды!', 540, 108);

        ctx.fillStyle = darkText;
        ctx.font = '33px "PT Sans", Arial, sans-serif';
        ctx.fillText('Мой результат в игре «Стравита»', 540, 162);

        // Панель под дерево
        const panel = { x: 150, y: 205, width: 780, height: 560 };
        ctx.fillStyle = '#F3F8E6';
        this.roundRect(ctx, panel.x, panel.y, panel.width, panel.height, 36);
        ctx.fill();
        ctx.strokeStyle = 'rgba(149, 191, 11, 0.35)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Текущая стадия дерева игрока
        const scene = window.game && window.game.scene.getScene('MainScene');
        const treeKey = scene && scene.tree ? scene.tree.texture.key : 'strong-tree';
        const treeSrc = this.treeAssetByKey[treeKey] || this.treeAssetByKey['strong-tree'];

        const [treeImg, groundImg, appleImg, logoImg] = await Promise.all([
            this.loadImage(treeSrc).catch(() => null),
            this.loadImage('./assets/tree-sprites/ground.svg').catch(() => null),
            this.loadImage('./assets/hud-icons/apple.svg').catch(() => null),
            this.loadImage('./assets/logo/STRAVITA_Logo_CMYK_horizontal.svg').catch(() => null),
        ]);

        // Дерево и земля рисуются с общим масштабом, чтобы сохранить пропорции
        if (treeImg || groundImg) {
            const box = {
                x: panel.x + 70,
                y: panel.y + 20,
                width: panel.width - 140,
                height: panel.height - 40,
            };
            const baseWidth = (groundImg && groundImg.naturalWidth) || (treeImg && treeImg.naturalWidth) || 388;
            const baseHeight = (groundImg && groundImg.naturalHeight) || (treeImg && treeImg.naturalHeight) || 458;
            const scale = Math.min(box.width / baseWidth, box.height / baseHeight);
            const baseX = box.x + (box.width - baseWidth * scale) / 2;
            const baseY = box.y + (box.height - baseHeight * scale);

            if (groundImg) {
                ctx.drawImage(
                    groundImg,
                    baseX,
                    baseY,
                    groundImg.naturalWidth * scale,
                    groundImg.naturalHeight * scale
                );
            }

            if (treeImg) {
                const treeWidth = treeImg.naturalWidth * scale;
                const treeHeight = treeImg.naturalHeight * scale;
                const treeX = baseX + (baseWidth * scale - treeWidth) / 2;
                ctx.drawImage(treeImg, treeX, baseY, treeWidth, treeHeight);
            }
        }

        // Результат
        ctx.textAlign = 'center';
        ctx.fillStyle = darkText;
        ctx.font = '34px "PT Sans", Arial, sans-serif';
        ctx.fillText('Накоплено яблок', 540, 828);

        const scoreText = Number(applesCount).toLocaleString('ru-RU');
        ctx.font = 'bold 96px "PT Sans", Arial, sans-serif';
        const scoreWidth = ctx.measureText(scoreText).width;
        const iconSize = 72;
        const iconGap = 20;
        const totalWidth = (appleImg ? iconSize + iconGap : 0) + scoreWidth;
        let scoreX = 540 - totalWidth / 2;

        if (appleImg) {
            ctx.drawImage(appleImg, scoreX, 852, iconSize, iconSize);
            scoreX += iconSize + iconGap;
        }

        ctx.fillStyle = navy;
        ctx.textAlign = 'left';
        ctx.fillText(scoreText, scoreX, 932);
        ctx.textAlign = 'center';

        // Логотип и адрес сайта
        if (logoImg) {
            const logoWidth = 320;
            const logoHeight = logoWidth * (logoImg.naturalHeight / logoImg.naturalWidth);
            ctx.drawImage(logoImg, (canvas.width - logoWidth) / 2, 968, logoWidth, logoHeight);
        } else {
            ctx.fillStyle = navy;
            ctx.font = 'bold 42px "PT Sans", Arial, sans-serif';
            ctx.fillText('СТРАВИТА', 540, 1014);
        }

        ctx.fillStyle = navy;
        ctx.font = '24px "PT Sans", Arial, sans-serif';
        ctx.fillText('stravita.by', 540, 1062);

        return new Promise((resolve) => {
            canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.92);
        });
    },

    // Готовим картинку заранее, чтобы нативный share сработал сразу по клику
    prepareShareImage(applesCount) {
        if (this.shareImageApples === applesCount &&
            (this.shareImageFile || this.shareImagePreparing)) {
            return this.shareImagePreparing;
        }

        this.shareImageApples = applesCount;
        this.shareImageBlob = null;
        this.shareImageFile = null;

        this.shareImagePreparing = (async () => {
            try {
                if (document.fonts && document.fonts.ready) {
                    try {
                        await document.fonts.ready;
                    } catch (e) {
                        // не критично: используем fallback-шрифт
                    }
                }

                const blob = await this.createShareImageBlob(applesCount);
                if (blob) {
                    this.shareImageBlob = blob;
                    if (typeof File !== 'undefined') {
                        this.shareImageFile = new File(
                            [blob],
                            'stravita-result.jpg',
                            { type: blob.type || 'image/jpeg' }
                        );
                    }
                }
                return blob;
            } catch (error) {
                console.warn('Не удалось подготовить картинку для шеринга:', error);
                return null;
            } finally {
                this.shareImagePreparing = null;
            }
        })();

        return this.shareImagePreparing;
    },

    // Нативный шеринг: картинка + текст со ссылкой
    async shareResultAsImage() {
        const sharePopup = document.getElementById('share-popup');
        const postText = this.shareConfig.text.replace(
            '{apples}',
            this.currentApples.toLocaleString('ru-RU')
        );
        const textWithUrl = `${postText}\n${this.shareConfig.url}`;

        if (!navigator.share) {
            if (sharePopup) sharePopup.classList.add('visible');
            return;
        }

        try {
            // Берём заранее подготовленный файл, чтобы не терять user gesture на iOS
            let file = this.shareImageFile;
            if (!file && this.shareImagePreparing) {
                try {
                    await this.shareImagePreparing;
                } catch (e) {
                    // продолжаем без картинки
                }
                file = this.shareImageFile;
            }

            if (!file) {
                const blob = await this.createShareImageBlob(this.currentApples);
                if (blob) {
                    this.shareImageBlob = blob;
                    this.shareImageApples = this.currentApples;
                    if (typeof File !== 'undefined') {
                        file = new File(
                            [blob],
                            'stravita-result.jpg',
                            { type: blob.type || 'image/jpeg' }
                        );
                        this.shareImageFile = file;
                    }
                }
            }

            let canShareFiles = false;
            if (file) {
                if (typeof navigator.canShare === 'function') {
                    try {
                        canShareFiles = navigator.canShare({ files: [file] });
                    } catch (e) {
                        canShareFiles = false;
                    }
                } else {
                    canShareFiles = true;
                }
            }

            if (canShareFiles) {
                const fileShareData = {
                    files: [file],
                    title: this.shareConfig.title,
                    text: textWithUrl,
                };

                // Некоторые платформы поддерживают и файл, и отдельный url
                try {
                    const withUrl = {
                        files: [file],
                        title: this.shareConfig.title,
                        text: textWithUrl,
                        url: this.shareConfig.url,
                    };
                    if (typeof navigator.canShare === 'function' && navigator.canShare(withUrl)) {
                        fileShareData.url = this.shareConfig.url;
                    }
                } catch (e) {
                    // оставляем url только в тексте
                }

                try {
                    await navigator.share(fileShareData);
                    return;
                } catch (error) {
                    if (error && error.name === 'AbortError') {
                        return;
                    }
                    console.warn('Не удалось отправить картинку, пробуем только текст:', error);
                }
            }

            // Fallback: текст + ссылка без файла
            await navigator.share({
                title: this.shareConfig.title,
                text: textWithUrl,
                url: this.shareConfig.url,
            });
        } catch (error) {
            if (error && error.name === 'AbortError') {
                return;
            }
            console.error('Ошибка нативного шеринга:', error);
            if (sharePopup) {
                sharePopup.classList.add('visible');
            }
        }
    },

    // Вспомогательная функция для скачивания файла
    downloadBlobAsFile(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

};

