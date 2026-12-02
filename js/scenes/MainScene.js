class MainScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainScene' });
    }

    init() {
        // Настройка связи с интерфейсом окна
        this.uiHandler = window.UIHandler;
        if (this.uiHandler === null) {
            throw Error("No UI handler has been found.")
        }

        // Начальное игровое состояние
        this.updateDelay = 50;  // Промежуток времени (мс)
        this.ageTimer = null; // Таймер автоматического взросления
        this.isGameOver = false; // Защита от повторного завершения игры

        // Сохранение прогресса (только LocalStorage, без сервера)
        this.saveKey = 'stravita_game_save_v1';

        this.apples = 0; // Cчет игрока (кол-во яблок)
        this.ageMin = 18; // Уровень (возраст) в начале игры 
        this.age = this.ageMin; // Уровень (возраст) игрока
        this.ageMax = 60; // Уровень (возраст) окончания игры
        this.ageLevelProgress = 0.0; // Прогресс уровня (от 0.0 до 100.0). После перехода на новый уровень сбрасывается на 0.0
        this.ageLevelGainOnTap = 30.0; // Увеличение прогресса уровня за клик по дереву
        this.ageLevelGainOnDelay = 0.5; // Автоматическое увеличение прогресса уровня за промежуток времени
        this.isTreeActive = false; // Состояние роста дерева ДНПС 
        this.isTreePaused = false; // Взносы по ДНПС приостановлены игроком
        this.treePausedAtAge = null; // Возраст, в котором приостановлены взносы ДНПС
        this.isShieldActive = false; // Состояние щита НСЖ
        this.isShieldPaused = false; // Состояние приостановки щита НСЖ
        this.shieldDurationProgress = 100.0 // Прогресс оставшегося действия щита НСЖ (от 100.0 до 0.0)
        this.taxEventsRemained = 1; // Кол-во событий, связанных с налогами, которое может произойти за игровую сессию
        this.crisisEventsRemained = 1 // Кол-во событий, связанных с кризисными ситуациями, которое может произойти за игровую сессию
        this.inflationEventsRemained = 1; // Кол-во событий, связанных с инфляцией яблок
        this.incomeTax = 0.13; // Подоходный налог

        // Кнопки улучшений
        this.btnApple = document.getElementById('income-upgrade-button');
        this.btnShield = document.getElementById('shield-upgrade-button');

        // Игровые счетчики
        this.counterApples = document.getElementById('apple-score');
        this.counterAge = document.getElementById('player-age');

        // Хар-ки дерева ДНПС
        this.treeFertilizingCostPerLevel = 50;
        this.ageTreeActivation = 0;
        this.dnpsContributionCount = 0;
        this.dnpsContributedApples = 0; // Сумма личных взносов по ДНПС
        this.dnpsAccumulatedApples = 0; // Накоплено через программу ДНПС (с процентами)
        this.dnpsMinPercent = 1;
        this.dnpsMaxPercent = 10;
        this.dnpsContributionPercent = this.dnpsMinPercent;
        this.dnpsInterestRate = 0.10; // Годовая доходность ДНПС (сложный процент)

        // Хар-ки улучшений дохода
        this.incomeLevel = 1;
        this.incomeLevelUpCost = 200; // Кол-во яблок, необходимое для улучшения дохода
        this.ageLevelUpBonusApples = 100; // Кол-во яблок, получаемое игроком за новый уровень
        this.applesGainOnTap = 2; // Кол-во яблок, получаемое игроком за клик по дереву

        // Хар-ки улучшений щита НСЖ
        this.shieldLevel = 1;
        this.shieldCostPerLevel = 200;
        this.shieldLevelUpCost = 200; // Кол-во яблок, необходимое для улучшения щита НСЖ
        this.shieldDuration = 5 // Продолжительность действия щита (кол-во лет)
        this.shieldDurationCurrent = this.shieldDuration // Для отслеживания оставшегося времени
        this.shieldInsurancePayoutPercent = 0.25 // Доля убытков, которая будет возмещена при страховом случае
        this.shieldCumulativeBonusApples = 0; // Накопительный бонус НСЖ
        this.shieldInterestApples = 0;       // Начисленные проценты по щиту НСЖ
        this.shieldInterestRate = 0.15;       // Доля процентов по активному щиту
        this.shieldPausedInterestRate = 0.08; // Доля процентов при приостановке программы
        this.shieldMinCost = 10; // Мин. взнос на щит НСЖ
        this.shieldMaxCost = 500; // Макс. взнос на щит НСЖ

        // Итоговые выплаты по программам (для финального экрана)
        this.finalShieldPayout = 0;
        this.finalDnpsPayout = 0;

        // Настройки событий нажатия кнопок улучшений
        if (this.btnApple) {
            this.btnApple.addEventListener('click', () => {
                if (this.isTreeActive)
                    this.showDnpsUpgradePopup()
                else
                    this.showDnpsActivationPopup();
            });
        }
        this.setAppleButtonAvailablility(false);

        if (this.btnShield) {
            this.btnShield.addEventListener('click', () => {
                if (this.isShieldActive && this.isShieldPaused)
                    this.showShieldResumePopup();
                else if (this.isShieldActive)
                    this.showShieldUpgradePopup();
                else
                    this.showShieldActivationPopup();
            });
        }
        this.setShieldButtonAvailablility(false);

    }

    // Метод разблокировки / блокировки кнопки яблок в UI
    setAppleButtonAvailablility(isAvailable) {
        if (!this.btnApple) 
            return;

        if (isAvailable) {
            this.btnApple.removeAttribute('disabled');
        } else {
            this.btnApple.setAttribute('disabled', 'true');
        }
    }

    // Метод разблокировки / блокировки кнопки щита в UI
    setShieldButtonAvailablility(isAvailable) {
        if (!this.btnShield) 
            return;

        if (isAvailable) {
            this.btnShield.removeAttribute('disabled');
        } else {
            this.btnShield.setAttribute('disabled', 'true');
        }
    }

    preload() {
        // Игровые объекты
        this.load.svg('ground', 'assets/tree-sprites/ground.svg', {
            scale: 0.8
        });
        this.load.svg('weak-sapling', 'assets/tree-sprites/weak-sapling.svg', {
            scale: 0.8
        });
        this.load.svg('growing-sapling-1', 'assets/tree-sprites/growing-sapling-1.svg', {
            scale: 0.8
        });
        this.load.svg('growing-sapling-2', 'assets/tree-sprites/growing-sapling-2.svg', {
            scale: 0.8
        });
        this.load.svg('strong-tree', 'assets/tree-sprites/strong-tree.svg', {
            scale: 0.8
        });
        this.load.svg('shield', 'assets/shield-sprites/shield.svg', {
            scale: 0.8
        });
        this.load.svg('apple', 'assets/hud-icons/apple.svg', {
            scale: 0.8
        });

        // Иконки (svg)
        this.load.text('shield-upgrade-icon', 'assets/event-icons/shield_upgrade.svg');
        this.load.text('income-upgrade-icon', 'assets/event-icons/income_upgrade.svg');
        this.load.text('shield-activation-icon', 'assets/event-icons/shield_activation.svg');
        this.load.text('fertilizer-icon', 'assets/event-icons/fertilizer.svg');
        this.load.text('tornado-icon', 'assets/event-icons/tornado.svg');
        this.load.text('torn-bag-icon', 'assets/event-icons/torn_bag.svg');
        this.load.text('taxes-icon', 'assets/event-icons/taxes.svg');
        this.load.text('tree-icon', 'assets/event-icons/tree.svg');
        this.load.text('start-game-icon', 'assets/event-icons/start_game.svg');

        this.load.text('apple-icon', 'assets/hud-icons/apple.svg');
    }

    create() {
        const { width, height } = this.scale;
        
        this.ground = this.add.sprite(0, 0, 'ground');
        this.tree = this.add.sprite(0, 0, 'weak-sapling');
        this.shield = this.add.sprite(0, 0, 'shield');
        this.shield.visible = false;

        this.treeContainer = this.add.container(width / 2, height * 0.6, [
            this.ground,
            this.tree,
            this.shield
        ]);

        this.treeContainer.setSize(200, 250); 
        this.treeContainer.setInteractive();
        this.treeContainer.on('pointerdown', this.onTreeClicked, this);

        // Объекты, которые нужно временно отключать на время попапов
        this.interactiveObjects = [this.treeContainer];

        // Постепенное автоматическое накопление уровня
        this.ageTimer = this.time.addEvent({
            delay: this.updateDelay,
            callback: () => {
                this.addAgeLevelProgress(this.ageLevelGainOnDelay);
            },
            callbackScope: this,
            loop: true
        });

        // Инициализация UI
        if (window.UIHandler) {
            window.UIHandler.init(this);
        }

        this.updateAge(this.age);

        const savedGame = this.loadSavedGame();
        if (savedGame) {
            // Восстанавливаем прогресс и предлагаем продолжить
            this.applySaveData(savedGame);
            this.showContinuePopup(savedGame);
        } else {
            this.showWelcomePopup();
        }
    }

    pauseGame() {
        this.scene.pause();

        (this.interactiveObjects || []).forEach(child => {
            if (child.input) {
                child.disableInteractive();
            }
        });
    }

    resumeGame() {
        if (this.isGameOver) {
            return;
        }

        this.scene.resume();

        (this.interactiveObjects || []).forEach(child => {
            if (child.setInteractive) {
                child.setInteractive();
            }
        });
    }

    // --- Сохранение прогресса в LocalStorage (по требованиям ТЗ) ---

    getSaveData() {
        return {
            version: 1,
            savedAt: Date.now(),
            age: this.age,
            apples: this.apples,
            ageLevelProgress: this.ageLevelProgress,
            isTreeActive: this.isTreeActive,
            isTreePaused: this.isTreePaused,
            treePausedAtAge: this.treePausedAtAge,
            ageTreeActivation: this.ageTreeActivation,
            dnpsContributionCount: this.dnpsContributionCount,
            dnpsContributedApples: this.dnpsContributedApples,
            dnpsAccumulatedApples: this.dnpsAccumulatedApples,
            dnpsContributionPercent: this.dnpsContributionPercent,
            treeFertilizingCostPerLevel: this.treeFertilizingCostPerLevel,
            isShieldActive: this.isShieldActive,
            isShieldPaused: this.isShieldPaused,
            shieldDurationCurrent: this.shieldDurationCurrent,
            shieldDurationProgress: this.shieldDurationProgress,
            shieldCumulativeBonusApples: this.shieldCumulativeBonusApples,
            shieldInterestApples: this.shieldInterestApples,
            shieldCostPerLevel: this.shieldCostPerLevel,
            taxEventsRemained: this.taxEventsRemained,
            crisisEventsRemained: this.crisisEventsRemained,
            inflationEventsRemained: this.inflationEventsRemained,
        };
    }

    saveGame() {
        if (this.isGameOver) {
            return;
        }
        try {
            localStorage.setItem(this.saveKey, JSON.stringify(this.getSaveData()));
        } catch (e) {
            // LocalStorage может быть недоступен (приватный режим, ограничения iframe)
        }
    }

    loadSavedGame() {
        try {
            const raw = localStorage.getItem(this.saveKey);
            if (!raw) {
                return null;
            }
            const data = JSON.parse(raw);
            if (!data || data.version !== 1) {
                return null;
            }
            if (typeof data.age !== 'number' || data.age < this.ageMin || data.age >= this.ageMax) {
                return null;
            }
            return data;
        } catch (e) {
            return null;
        }
    }

    clearSavedGame() {
        try {
            localStorage.removeItem(this.saveKey);
        } catch (e) {
            // ignore
        }
    }

    applySaveData(data) {
        this.isGameOver = false;
        const clamp = Phaser.Math.Clamp;
        const num = (value, fallback) => {
            const parsed = Number(value);
            return Number.isFinite(parsed) ? parsed : fallback;
        };

        this.age = clamp(Math.round(num(data.age, this.ageMin)), this.ageMin, this.ageMax - 1);
        this.apples = Math.max(0, Math.round(num(data.apples, 0)));
        this.ageLevelProgress = clamp(num(data.ageLevelProgress, 0), 0, 99.999);

        this.isTreeActive = !!data.isTreeActive;
        this.isTreePaused = this.isTreeActive && !!data.isTreePaused;
        this.treePausedAtAge = this.isTreePaused
            ? Math.round(num(data.treePausedAtAge, this.age))
            : null;
        this.ageTreeActivation = Math.round(num(data.ageTreeActivation, this.age));
        this.dnpsContributionCount = Math.max(0, Math.round(num(data.dnpsContributionCount, 0)));
        this.dnpsContributedApples = Math.max(0, Math.round(num(data.dnpsContributedApples, 0)));
        this.dnpsAccumulatedApples = Math.max(0, Math.round(num(data.dnpsAccumulatedApples, 0)));
        this.dnpsContributionPercent = clamp(
            Math.round(num(data.dnpsContributionPercent, this.dnpsMinPercent)),
            this.dnpsMinPercent,
            this.dnpsMaxPercent
        );
        this.treeFertilizingCostPerLevel = Math.max(
            1,
            Math.round(num(data.treeFertilizingCostPerLevel, this.treeFertilizingCostPerLevel))
        );

        this.isShieldActive = !!data.isShieldActive;
        this.isShieldPaused = this.isShieldActive && !!data.isShieldPaused;
        this.shieldDurationCurrent = clamp(
            Math.round(num(data.shieldDurationCurrent, this.shieldDuration)),
            0,
            this.shieldDuration
        );
        this.shieldDurationProgress = clamp(
            num(data.shieldDurationProgress, 100),
            0,
            100
        );
        this.shieldCumulativeBonusApples = Math.max(0, Math.round(num(data.shieldCumulativeBonusApples, 0)));
        this.shieldInterestApples = Math.max(0, Math.round(num(data.shieldInterestApples, 0)));
        this.shieldCostPerLevel = clamp(
            Math.round(num(data.shieldCostPerLevel, 200)),
            this.shieldMinCost,
            this.shieldMaxCost
        );

        this.taxEventsRemained = Math.max(0, Math.round(num(data.taxEventsRemained, 1)));
        this.crisisEventsRemained = Math.max(0, Math.round(num(data.crisisEventsRemained, 1)));
        this.inflationEventsRemained = Math.max(0, Math.round(num(data.inflationEventsRemained, 1)));

        // Обновляем интерфейс под восстановленное состояние
        this.updateAge(this.age);
        this.uiHandler.updateApplesCount(this.apples);
        if (this.counterApples) {
            this.counterApples.innerText = this.apples;
        }
        this.uiHandler.updatePlayerAgeBar(this.ageLevelProgress);

        this.setAppleButtonAvailablility(this.age >= 23);
        this.setShieldButtonAvailablility(this.age >= 25);

        this.updateTreeTexture();
        if (this.tree) {
            this.tree.setAlpha(this.isTreePaused ? 0.5 : 1);
        }

        if (this.isShieldActive) {
            this.shield.visible = true;
            this.uiHandler.updateShieldDurationBar(this.shieldDurationProgress);
            this.uiHandler.updateShieldDurationRemainCounter(this.shieldDurationCurrent);
            this.uiHandler.updateShieldCumulationCounter(this.shieldCumulativeBonusApples);
            this.uiHandler.toggleShieldPausedIndicator(this.isShieldPaused);
            this.uiHandler.showShieldDurationPopup();
        } else {
            this.shield.visible = false;
            this.uiHandler.hideShieldDurationPopup();
        }
    }

    updateTreeTexture() {
        if (!this.tree) {
            return;
        }

        if (!this.isTreeActive) {
            this.tree.setTexture('weak-sapling');
            return;
        }

        const effectiveAge = (this.isTreePaused && this.treePausedAtAge != null)
            ? this.treePausedAtAge
            : this.age;
        const yearsPassed = Math.max(0, effectiveAge - this.ageTreeActivation);
        if (yearsPassed >= 30) {
            this.tree.setTexture('strong-tree');
        } else if (yearsPassed >= 18) {
            this.tree.setTexture('growing-sapling-2');
        } else if (yearsPassed >= 7) {
            this.tree.setTexture('growing-sapling-1');
        } else {
            this.tree.setTexture('weak-sapling');
        }
    }

    showContinuePopup(savedGame) {
        const savedAt = savedGame.savedAt
            ? new Date(savedGame.savedAt).toLocaleString('ru-RU')
            : '';

        const continuePopup = {
            title: "С возвращением!",
            subtitle: "Прогресс восстановлен",
            description:
                `Вы продолжаете с ${this.age} лет.\n` +
                `Накоплено: ${this.apples} яблок` +
                (savedAt ? `\nСохранено: ${savedAt}` : ''),

            eventIcon: this.cache.text.get("start-game-icon"),

            primaryButtonText: "Продолжить",
            secondaryButtonText: "Начать заново",

            onPrimaryClick: () => {
                // Состояние уже восстановлено в applySaveData()
            },

            onSecondaryClick: () => {
                this.clearSavedGame();
                window.location.reload();
            }
        };

        this.uiHandler.showPopup(continuePopup);
    }

    endGame() {
        if (this.isGameOver) {
            return;
        }
        this.isGameOver = true;

        // Игра завершена — сохранение больше не нужно
        this.clearSavedGame();

        // Останавливаем автоматическое взросление и клики
        if (this.ageTimer) {
            this.ageTimer.remove(false);
            this.ageTimer = null;
        }
        if (this.treeContainer) {
            this.treeContainer.disableInteractive();
        }

        // Закрываем активные программы и зачисляем итоговые выплаты
        if (this.isShieldActive) {
            this.finalShieldPayout = this.toggleShield(false, true);
        }

        this.finalDnpsPayout = Math.max(0, Math.round(this.dnpsAccumulatedApples));
        if (this.finalDnpsPayout > 0) {
            this.updateApples(this.apples + this.finalDnpsPayout, this.scale.width - 75, 0, false);
            this.dnpsAccumulatedApples = 0;
        }

        // Финальный экран открываем сразу под попап-итогами:
        // даже если игрок закроет попап крестиком, итоги и CTA не потеряются
        if (window.UIHandler && window.UIHandler.showResultScreen) {
            window.UIHandler.showResultScreen(this.apples);
        }

        this.showEndGamePopup();
        this.pauseGame();
    }



    // Событие клика на дерево ДНПС
    onTreeClicked(pointer) {
        if (this.isGameOver) {
            return;
        }

        this.tree.setScale(1);
        this.tree.setY(0);
        this.tweens.killTweensOf(this.tree);

        this.addAgeLevelProgress(this.ageLevelGainOnTap);

        // Клик мог завершить игру — тогда бонус за клик уже не начисляем
        if (this.isGameOver) {
            return;
        }

        this.updateApples(this.apples + this.applesGainOnTap, pointer.x, pointer.y - 75);
        
        // Анимация уменьшения/увеличения при клике
        this.tweens.add({
            targets: this.tree,
            scaleX: 1.05,
            scaleY: 1.05,
            y: this.tree.y - 5,
            duration: 100,
            yoyo: true
        });
    }

    // Обновить значение уровня (возраста)
    updateAge(newAge) {
        this.age = newAge;
        this.uiHandler.updatePlayerAge(this.age);

        if (this.counterAge) {
            this.counterAge.innerText = newAge;

            // Перезапускаем анимацию пульсации
            this.counterAge.classList.remove('text-pulse');
            void this.counterAge.offsetWidth;
            this.counterAge.classList.add('text-pulse');
        }
    }

    // Обновить счет игрока (кол-во яблок)
    // applyIncomeTax = false для страховых выплат и накоплений ДНПС (они не облагаются налогом)
    updateApples(newApples, effectX = 0, effectY = 0, applyIncomeTax = true) {
        let appleDiff = newApples - this.apples;
        if (appleDiff === 0)
            return;

        let effectSign = '+', effectColor = '#95C22A';
        if (appleDiff < 0) {
            effectSign = '';
            effectColor = '#c2482a';
        }

        if (appleDiff > 0 && applyIncomeTax) {
            const tax = Math.floor(appleDiff * this.incomeTax);
            const taxDeduction =
                Math.floor(this.treeFertilizingCostPerLevel * (this.isTreeActive && !this.isTreePaused ? this.incomeTax : 0)) +
                Math.floor(this.shieldCostPerLevel * (this.isShieldActive && !this.isShieldPaused ? this.incomeTax : 0));

            // Вычет уменьшает налог, но не может вернуть больше, чем было удержано
            appleDiff = appleDiff - tax + Math.min(tax, taxDeduction);
        }
        this.apples += appleDiff;
        this.uiHandler.updateApplesCount(this.apples);

        if (this.counterApples) {
            this.counterApples.innerText = this.apples;
            this.counterApples.classList.remove('text-pulse');
            void this.counterApples.offsetWidth;
            this.counterApples.classList.add('text-pulse');
        }

        // Визуальный эффект всплывающего текста над деревом
        const randomOffsetX = Phaser.Math.Between(-15, 15);
        const floatText = this.add.text(0, 0, `${effectSign}${appleDiff}`, {
            fontSize: '30px',
            color: effectColor,
            fontStyle: 'bold',
            fontFamily: 'PT Sans',
        });
        const icon = this.add.sprite(floatText.width + 15, 15, 'apple');
        icon.setTintMode(Phaser.TintModes.FILL);
        icon.setTint(Phaser.Display.Color.HexStringToColor(effectColor).color)

        const effectContainer = this.add.container(effectX + randomOffsetX, effectY + 50, [
            floatText,
            icon
        ]);

        this.tweens.add({
            targets: effectContainer,
            y: effectContainer.y - 40 + randomOffsetX,
            alpha: 0,
            duration: 800,
            onComplete: () => {
                effectContainer.destroy();
            }
        });
    }

    // Добавить прогресс уровня (возраста)
    addAgeLevelProgress(deltaProgress = 0.0) {
        if (this.isGameOver) {
            return;
        }

        this.ageLevelProgress += deltaProgress;

        if (this.ageLevelProgress >= 100) {
            // Не теряем «переполнение» прогресса при клике
            const overflow = this.ageLevelProgress - 100;
            this.ageLevelProgress = 0;
            this.ageLevelUp();

            if (this.isGameOver) {
                return;
            }
            if (overflow > 0) {
                this.addAgeLevelProgress(overflow);
            } else {
                this.uiHandler.updatePlayerAgeBar(0);
            }
            return;
        }

        this.uiHandler.updatePlayerAgeBar(this.ageLevelProgress);
    }

    // Поднять уровень (возраст)
    ageLevelUp() {
        if (this.isGameOver) {
            return;
        }

        this.updateAge(this.age + 1);
        this.updateApples(this.apples + this.ageLevelUpBonusApples, 75, 0);
        this.ageLevelProgress = 0.0;

        if (this.age >= this.ageMax) {
            this.endGame();
            return;
        }

        let eventHandled = false;

        // Сюжетные события
        switch (this.age) {
            case 23:
                if (!this.isTreeActive) {
                    this.showDnpsActivationPopup();
                    this.setAppleButtonAvailablility(true);
                    eventHandled = true;
                }
                break;

            case 25:
                if (!this.isShieldActive) {
                    this.showShieldActivationPopup();
                    this.setShieldButtonAvailablility(true);
                    eventHandled = true;
                }
                break;

            case 40:
                if (this.isTreeActive) {
                    this.showMidGamePopup();
                    eventHandled = true;
                }
                break;
        }

        // Случайные кризисные события
        if (!eventHandled) {
            const randomRoll = Math.random();

            switch (true) {
                case (this.taxEventsRemained > 0 && this.age >= 31 && this.age <= 50 && 
                    randomRoll < 0.1 && !eventHandled):
                    this.taxEventsRemained -= 1;
                    this.showTaxDeductionInfoPopup();
                    eventHandled = true;
                    break;

                case (this.crisisEventsRemained > 0 && this.age >= 32 && this.age <= 60 && 
                    randomRoll < 0.2 && !eventHandled):
                    this.crisisEventsRemained -= 1;
                    this.showCrisisPopup();
                    eventHandled = true;
                    break;

                case (this.inflationEventsRemained > 0 && this.age >= 33 && this.age <= 50 && 
                    randomRoll < 0.3 && !eventHandled):
                    this.inflationEventsRemained -= 1;
                    this.showInflationCrisisPopup();
                    eventHandled = true;
                    break;
            }
        }

        if (this.isShieldActive) {
            this.decreaseShieldDurationOnLevelUp();
        }

        if (this.isTreeActive) {
            this.executeDnpsContribution();
        }
        this.updateTreeTexture();

        // Сохраняем прогресс после каждого прожитого года
        this.saveGame();
    }



    // Отобразить попап продолжительности действия щита НСЖ
    showShieldDurationPopup() {
        this.uiHandler.showShieldDurationPopup();
    }

    // Скрыть попап продолжительности действия щита НСЖ
    hideShieldDurationPopup() {
        this.uiHandler.hideShieldDurationPopup();
    }

    // Поставить взносы для щита НСЖ на паузу
    toggleShieldPause(isPaused) {
        if (isPaused === this.isShieldPaused) {
            return;
        }

        if (isPaused) {
            this.uiHandler.toggleShieldPausedIndicator(true);
        }
        else {
            this.uiHandler.toggleShieldPausedIndicator(false);
        }

        this.isShieldPaused = isPaused;
    }

    // Активировать / завершить щит НСЖ. Возвращает сумму выплаты при завершении.
    toggleShield(isActive, isEarlyExit = false) {
        if (isActive === this.isShieldActive)
            return 0;

        if (isActive) {
            this.shieldDurationProgress = 100.0;
            this.shieldDurationCurrent = this.shieldDuration;
            this.shieldCumulativeBonusApples = 0;
            this.shieldInterestApples = 0;
            this.toggleShieldPause(false);

            this.isShieldActive = true;
            this.shield.visible = true;

            this.uiHandler.updateShieldDurationBar(this.shieldDurationProgress);
            this.uiHandler.updateShieldDurationRemainCounter(this.shieldDurationCurrent);
            this.uiHandler.updateShieldCumulationCounter(this.shieldCumulativeBonusApples);
            
            this.showShieldDurationPopup();
            return 0;
        }

        let principal = Math.max(0, Math.round(
            this.shieldCumulativeBonusApples * (1 - this.shieldDurationProgress / 100)
        ));
        let interest = Math.max(0, Math.round(this.shieldInterestApples));

        if (isEarlyExit) {
            // Досрочное расторжение: выкупная сумма меньше взносов
            principal = Math.round(principal * 0.5);
            interest = Math.round(interest * 0.5);
        }

        const totalPayout = principal + interest;

        this.isShieldActive = false;
        this.shield.visible = false;
        this.shieldDurationCurrent = 0;
        this.shieldDurationProgress = 0;
        this.toggleShieldPause(false);
        this.hideShieldDurationPopup();

        // Выплата зачисляется сразу, чтобы её нельзя было потерять при закрытии попапа
        if (totalPayout > 0) {
            this.updateApples(this.apples + totalPayout, this.scale.width - 75, 0, false);
        }

        this.shieldCumulativeBonusApples = 0;
        this.shieldInterestApples = 0;
        this.uiHandler.updateShieldDurationBar(0);
        this.uiHandler.updateShieldDurationRemainCounter(0);
        this.uiHandler.updateShieldCumulationCounter(0);

        this.showShieldCompletionPopup(principal, interest, isEarlyExit);
        return totalPayout;
    }

    // Уменьшить длительность щита НСЖ
    decreaseShieldDurationOnLevelUp() {
        // Сначала проходит очередной год действия программы
        this.shieldDurationCurrent -= 1;
        this.shieldDurationProgress = Math.max(
            0,
            this.shieldDurationCurrent / this.shieldDuration * 100
        );

        // Проценты за прошедший год начисляются на уже накопленный капитал
        const annualRate = this.isShieldPaused
            ? this.shieldPausedInterestRate
            : this.shieldInterestRate;
        this.shieldInterestApples += Math.round(this.shieldCumulativeBonusApples * annualRate);

        if (this.shieldDurationCurrent <= 0) {
            this.toggleShield(false);
            return;
        }

        // Взнос за новый год (при активной защите)
        if (!this.isShieldPaused) {
            if (this.apples >= this.shieldCostPerLevel) {
                this.updateApples(this.apples - this.shieldCostPerLevel, this.scale.width - 75, 0);
                this.shieldCumulativeBonusApples += this.shieldCostPerLevel;
                this.uiHandler.updateShieldCumulationCounter(this.shieldCumulativeBonusApples);
            }
            else {
                this.showShieldPausePopup();
            }
        }

        this.uiHandler.updateShieldDurationBar(this.shieldDurationProgress);
        this.uiHandler.updateShieldDurationRemainCounter(this.shieldDurationCurrent);
    }


    // Попап для включения щита НСЖ
    showShieldActivationPopup() {
        let selectedCost = Math.min(Math.max(this.shieldCostPerLevel || 100, this.shieldMinCost), this.shieldMaxCost);
        const canAfford = this.apples >= selectedCost;

        const popupShieldActivation = {
            title: "Щит НСЖ",
            subtitle: "НСЖ (Накопительное страхование жизни)",
            description:
                "Работает как 2 в 1: защищает капитал при негативных событиях и гарантированно возвращает накопления с приростом в конце срока. " +
                "Выберите комфортный размер взноса за год. Помните: при досрочном расторжении выплата будет меньше суммы взносов, " +
                "а полученный налоговый вычет придётся вернуть государству.",

            eventIcon: this.cache.text.get("shield-activation-icon"),

            slider: {
                min: this.shieldMinCost,
                max: this.shieldMaxCost,
                step: 10,
                value: selectedCost,
                label: "Взнос за год:",
                formatValue: (v) => `${v} ябл.`,
                onChange: (newCost) => {
                    selectedCost = newCost;

                    const primaryBtnText = document.getElementById("popup-primary-btn-text");
                    const primaryBtn = document.getElementById("popup-primary-btn");
                    const affordableNow = this.apples >= selectedCost;

                    if (primaryBtnText) {
                        primaryBtnText.innerText = `Активировать за ${selectedCost}`;
                    }
                    if (primaryBtn) {
                        primaryBtn.classList.toggle("disabled", !affordableNow);
                    }
                }
            },

            primaryButtonText: `Активировать за ${selectedCost}`,
            primaryButtonIcon: this.cache.text.get("apple-icon"),
            primaryButtonIsActive: canAfford,
            secondaryButtonText: "Позже",

            onPrimaryClick: (sliderValue) => {
                const finalCost = Number(sliderValue) || selectedCost;

                if (this.apples >= finalCost) {
                    this.shieldCostPerLevel = finalCost;

                    // Первый годовой взнос списывается при активации
                    this.updateApples(this.apples - finalCost, this.scale.width - 75, 0);
                    this.toggleShield(true);

                    this.shieldCumulativeBonusApples = finalCost;
                    this.uiHandler.updateShieldCumulationCounter(this.shieldCumulativeBonusApples);
                    this.saveGame();
                } else {
                    alert("Недостаточно яблок для активации щита НСЖ!");
                }
            }
        };

        this.uiHandler.showPopup(popupShieldActivation);
    }

    // Попап настройки взноса по активному щиту НСЖ
    showShieldUpgradePopup() {
        let selectedCost = Math.min(Math.max(this.shieldCostPerLevel || 100, this.shieldMinCost), this.shieldMaxCost);
        const canAfford = this.apples >= selectedCost;

        const popupShieldUpgrade = {
            title: "Настройка взноса НСЖ",
            subtitle: "Накопительное страхование жизни",
            description:
                "Измените сумму регулярного взноса за год. Чем выше взнос, тем крупнее итоговая выплата с процентами по окончании срока программы. " +
                "При досрочном расторжении выплата будет меньше суммы взносов.",

            eventIcon: this.cache.text.get("shield-upgrade-icon"),

            slider: {
                min: this.shieldMinCost,
                max: this.shieldMaxCost,
                step: 10,
                value: selectedCost,
                label: "Взнос за год:",
                formatValue: (v) => `${v} ябл.`,
                onChange: (newCost) => {
                    selectedCost = newCost;

                    const primaryBtnText = document.getElementById("popup-primary-btn-text");
                    const primaryBtn = document.getElementById("popup-primary-btn");
                    const affordableNow = this.apples >= selectedCost;

                    if (primaryBtnText) {
                        primaryBtnText.innerText = `Вносить по ${selectedCost}`;
                    }
                    if (primaryBtn) {
                        primaryBtn.classList.toggle("disabled", !affordableNow);
                    }
                }
            },

            primaryButtonText: `Сохранить (${selectedCost})`,
            primaryButtonIcon: this.cache.text.get("apple-icon"),
            primaryButtonIsActive: canAfford,
            secondaryButtonText: "Отмена",

            onPrimaryClick: (sliderValue) => {
                const finalCost = Number(sliderValue) || selectedCost;

                if (this.apples >= finalCost) {
                    this.shieldCostPerLevel = finalCost;
                    this.saveGame();
                } else {
                    alert("Недостаточно яблок для выбранного размера взноса НСЖ!");
                }
            }
        };

        this.uiHandler.showPopup(popupShieldUpgrade);
    }

    // Попап возобновления приостановленного щита НСЖ
    showShieldResumePopup() {
        const nextCost = Math.min(Math.max(this.shieldCostPerLevel || 100, this.shieldMinCost), this.shieldMaxCost);

        const popupShieldResume = {
            title: "Защита приостановлена",
            subtitle: "Щит НСЖ",
            description:
                `Взносов не хватило на продление, поэтому защита от кризисов приостановлена. ` +
                `Накопления не сгорают и продолжают расти по ставке ${Math.round(this.shieldPausedInterestRate * 100)}% годовых. ` +
                `Возобновите программу, чтобы вернуть полную защиту и ставку ${Math.round(this.shieldInterestRate * 100)}% годовых. ` +
                `Следующий взнос — ${nextCost} яблок.`,

            eventIcon: this.cache.text.get("shield-activation-icon"),

            primaryButtonText: "Возобновить защиту",
            secondaryButtonText: "Оставить на паузе",

            onPrimaryClick: () => {
                this.toggleShieldPause(false);
                this.saveGame();
            }
        };

        this.uiHandler.showPopup(popupShieldResume);
    }

    // Попап по истечении срока действия щита НСЖ
    showShieldCompletionPopup(principalApples, interestApples, isEarlyExit = false) {
        const principal = Math.max(0, Math.round(principalApples));
        const interest = Math.max(0, Math.round(interestApples));
        const totalPayout = principal + interest;

        const titleText = isEarlyExit
            ? "Выплата по щиту НСЖ"
            : "Срок действия щита НСЖ завершён!";

        const subtitleText = isEarlyExit
            ? "Итоговый расчёт накоплений"
            : "Программа НСЖ выполнила свои обязательства";

        let descriptionText =
            `Накоплено взносами: ${principal} яблок\n` +
            `Начислено процентов: +${interest} яблок\n` +
            `Итоговая выплата: ${totalPayout} яблок (уже зачислена на счёт)`;

        if (isEarlyExit) {
            descriptionText +=
                `\n\nДосрочное расторжение: выкупная сумма меньше суммы взносов. ` +
                `Полученный налоговый вычет при досрочном расторжении также пришлось бы вернуть государству.`;
        }

        const completionPopup = {
            title: titleText,
            subtitle: subtitleText,
            description: descriptionText,

            eventIcon: this.cache.text.get("shield-upgrade-icon"),

            primaryButtonText: "Понятно",
            primaryButtonIcon: this.cache.text.get("apple-icon"),

            onPrimaryClick: () => {
                // Выплата уже зачислена в toggleShield()
            }
        };

        this.uiHandler.showPopup(completionPopup);
    }

    // Попап настройки взноса ДНПС (1%–10% от бонуса за уровень)
    showDnpsUpgradePopup() {
        let selectedPercent = this.dnpsContributionPercent || this.dnpsMinPercent;

        const calcContribution = (percent) => {
            return Math.ceil(this.ageLevelUpBonusApples * (percent / 100));
        };

        let currentCost = calcContribution(selectedPercent);
        const canAfford = this.apples >= currentCost;
        const isPaused = this.isTreePaused;

        const dnpsUpgradePopup = {
            title: isPaused ? "Возобновление ДНПС" : "Настройка взноса ДНПС",
            subtitle: "Добровольное страхование дополнительной накопительной пенсии",
            description: isPaused
                ? `Взносы по программе приостановлены, поэтому сложный процент сейчас не начисляется. ` +
                  `Выберите долю взноса и возобновите накопления, чтобы вернуть рост капитала (около ${Math.round(this.dnpsInterestRate * 100)}% годовых).`
                : `Выберите долю взноса (от 1% до 10%), которая будет направляться на взнос по программе ДНПС. ` +
                  `Накопления ежегодно прирастают примерно на ${Math.round(this.dnpsInterestRate * 100)}% за счёт сложного процента. ` +
                  `Чем выше доля, тем быстрее растёт капитал, но меньше свободных яблок остаётся на руках.`,

            eventIcon: this.cache.text.get("fertilizer-icon"),

            slider: {
                min: this.dnpsMinPercent,
                max: this.dnpsMaxPercent,
                step: 1,
                value: selectedPercent,
                label: "Доля взноса ДНПС:",
                formatValue: (v) => `${v}%`,
                onChange: (newPercent) => {
                    selectedPercent = newPercent;
                    currentCost = calcContribution(selectedPercent);

                    const primaryBtnText = document.getElementById("popup-primary-btn-text");
                    const primaryBtn = document.getElementById("popup-primary-btn");
                    const affordableNow = this.apples >= currentCost;

                    if (primaryBtnText) {
                        primaryBtnText.innerText = isPaused
                            ? `Возобновить с взносом ${currentCost}`
                            : `Удобрять за ${currentCost}`;
                    }
                    if (primaryBtn) {
                        primaryBtn.classList.toggle("disabled", !affordableNow);
                    }
                }
            },

            primaryButtonText: isPaused ? `Возобновить накопления` : `Удобрять за ${currentCost}`,
            primaryButtonIcon: this.cache.text.get("apple-icon"),
            primaryButtonIsActive: canAfford,
            secondaryButtonText: "Отмена",

            onPrimaryClick: (sliderValue) => {
                const finalPercent = Number(sliderValue) || selectedPercent;
                const finalCost = calcContribution(finalPercent);

                if (this.apples >= finalCost) {
                    this.dnpsContributionPercent = finalPercent;
                    this.treeFertilizingCostPerLevel = finalCost;
                    if (isPaused) {
                        // Годы паузы не должны засчитываться в рост дерева
                        if (this.treePausedAtAge != null) {
                            this.ageTreeActivation += Math.max(0, this.age - this.treePausedAtAge);
                        }
                        this.treePausedAtAge = null;
                        this.isTreePaused = false;
                        if (this.tree) this.tree.setAlpha(1);
                        this.updateTreeTexture();
                    }
                    this.saveGame();
                } else {
                    alert("Недостаточно яблок для выбранного размера взноса по ДНПС!");
                }
            },

            onSecondaryClick: () => {
                // Оставляем текущие настройки взноса без изменений
            }
        };

        this.uiHandler.showPopup(dnpsUpgradePopup);
    }


    executeDnpsContribution() {
        if (!this.isTreeActive || this.isTreePaused) {
            return;
        }

        const cost = this.treeFertilizingCostPerLevel;
        if (cost <= 0) {
            return;
        }

        // Проценты начисляются на уже накопленный капитал (сложный процент)
        this.dnpsAccumulatedApples = Math.round(
            this.dnpsAccumulatedApples * (1 + this.dnpsInterestRate)
        );

        if (this.apples >= cost) {
            this.updateApples(this.apples - cost, this.scale.width - 75, 0);
            this.dnpsContributionCount += 1;
            this.dnpsContributedApples += cost;
            this.dnpsAccumulatedApples += cost;
        }
        // Если яблок не хватило, взнос пропускается, но накопления продолжают работать
    }

    // Попап для активации дерева ДНПС (Миф №3 — ранний старт / взносы 1%–3%)
    showDnpsActivationPopup() {
        let selectedPercent = this.dnpsContributionPercent || this.dnpsMinPercent;

        const calcContribution = (percent) => {
            return Math.ceil(this.ageLevelUpBonusApples * (percent / 100));
        };

        let currentCost = calcContribution(selectedPercent);
        const canAfford = this.apples >= currentCost;

        const dnpsPopup = {
            title: "Первый шаг к капиталу",
            subtitle: "ДНПС — добровольное страхование дополнительной накопительной пенсии",
            description:
                `Выберите долю взноса (от 1% до 10%). Регулярные отчисления и сложный процент ` +
                `(около ${Math.round(this.dnpsInterestRate * 100)}% годовых) со временем превращают ранние взносы ` +
                `в заметный капитал к зрелому возрасту.`,

            eventIcon: this.cache.text.get("fertilizer-icon"),

            slider: {
                min: this.dnpsMinPercent,
                max: this.dnpsMaxPercent,
                step: 1,
                value: selectedPercent,
                label: "Размер взноса ДНПС:",
                formatValue: (v) => `${v}%`,
                onChange: (newPercent) => {
                    selectedPercent = newPercent;
                    currentCost = calcContribution(selectedPercent);

                    const primaryBtnText = document.getElementById("popup-primary-btn-text");
                    const primaryBtn = document.getElementById("popup-primary-btn");
                    const affordableNow = this.apples >= currentCost;

                    if (primaryBtnText) {
                        primaryBtnText.innerText = `Начать удобрять за ${currentCost}`;
                    }
                    if (primaryBtn) {
                        primaryBtn.classList.toggle("disabled", !affordableNow);
                    }
                }
            },

            primaryButtonText: `Начать удобрять за ${currentCost}`,
            primaryButtonIcon: this.cache.text.get("apple-icon"),
            primaryButtonIsActive: canAfford,
            secondaryButtonText: "Позже",

            onPrimaryClick: (sliderValue) => {
                const finalPercent = Number(sliderValue) || selectedPercent;
                const finalCost = calcContribution(finalPercent);

                if (this.apples >= finalCost) {
                    this.dnpsContributionPercent = finalPercent;
                    this.isTreeActive = true;
                    this.isTreePaused = false;
                    this.treePausedAtAge = null;
                    this.ageTreeActivation = this.age;
                    this.treeFertilizingCostPerLevel = finalCost;
                    this.updateTreeTexture();
                    if (this.tree) this.tree.setAlpha(1);
                    this.saveGame();
                } else {
                    alert("Недостаточно яблок для первого взноса по ДНПС!");
                }
            },

            onSecondaryClick: () => {
                // Игрок отложил активацию — сюжетный триггер на 23 уровне или кнопка апгрейда всё равно позволят вернуться к выбору
            }
        };

        this.uiHandler.showPopup(dnpsPopup);
    }

    // Информационный попап о налоговом вычете при взносах
    showTaxDeductionInfoPopup() {
        const hasActivePrograms = (this.isTreeActive && !this.isTreePaused) || (this.isShieldActive && !this.isShieldPaused);

        const descriptionText = hasActivePrograms
            ? "Налоговый вычет уже учитывается при ваших взносах по программам: часть налога возвращается в счёт отчислений, снижая реальную нагрузку на бюджет. Дополнительных бонусов сверху нет — льгота работает в рамках самих взносов."
            : "При регулярных взносах в накопительные программы в игре уже действует налоговый вычет: часть налога компенсируется при отчислениях. Разовых бонусов сверх этого нет — выгода складывается за счёт самих взносов и долгосрочного роста.";

        const taxInfoPopup = {
            title: "Налоговый вычет",
            subtitle: "Льгота уже учитывается при взносах",
            description: descriptionText,

            eventIcon: this.cache.text.get("taxes-icon"),

            primaryButtonText: "Понятно",

            onPrimaryClick: () => {
                // Никаких дополнительных начислений или списаний — механика вычета уже учтена при взносах
            }
        };

        this.uiHandler.showPopup(taxInfoPopup);
    }

    // Попап кризисного события (Торнадо / Засуха)
    showCrisisPopup() {
        const baseLoss = Math.floor(this.apples * 0.5);
        let actualLoss = baseLoss;
        let description = "";
        let title = "";
        let subtitle = "";
        let iconKey = "";
        let type = Math.floor(Math.random() * 2);
        const compensatedPercent = Math.round(this.shieldInsurancePayoutPercent * 100);

        if (this.isShieldActive) {
            actualLoss = Math.floor(baseLoss * (1 - this.shieldInsurancePayoutPercent));
        }

        if (type === 0) {
            title = "Предупреждение!";
            subtitle = "Торнадо повредил ваши запасы!";
            iconKey = "tornado-icon";
            
            if (this.isShieldActive) {
                description = `Торнадо уничтожил бы половину запасов яблок, но щит НСЖ компенсировал ${compensatedPercent}% убытков.`;
            } else {
                description = `Торнадо уничтожил половину ваших запасов! С щитом НСЖ потери были бы на ${compensatedPercent}% меньше.`;
            }
        } else if (type === 1) {
            title = "Предупреждение!";
            subtitle = "Непредвиденный засушливый сезон!";
            iconKey = "torn-bag-icon";

            if (this.isShieldActive) {
                description = `Засуха испортила часть запасов яблок, но щит НСЖ компенсировал ${compensatedPercent}% убытков.`;
            } else {
                description = `Засуха уничтожила половину ваших запасов яблок! С щитом НСЖ потери были бы на ${compensatedPercent}% меньше.`;
            }
        }

        description += actualLoss > 0
            ? `\n(-${actualLoss} яблок)`
            : "\nПотерь нет — свободных яблок на счете не было.";

        if (actualLoss > 0) {
            this.updateApples(this.apples - actualLoss, this.scale.width - 75, 0);
        }

        let crisisPopup = {
            title: title,
            subtitle: subtitle,
            description: description,
            eventIcon: this.cache.text.get(iconKey),
            
            primaryButtonText: "Продолжить",

            onPrimaryClick: () => {

            },
        };

        this.uiHandler.showPopup(crisisPopup);
    }

    // Попап сюжетного события: Миф №6 (Середина пути / ДНПС)
    showMidGamePopup() {
        let midGamePopup = {
            title: "Середина пути - не время расслабляться!",
            subtitle: `Вы достигли ${this.age} года!`,
            description: "Кажется, что до финиша еще далеко и можно сделать паузу в накоплениях ДНПС. Но именно сейчас закладывается фундамент вашего будущего капитала — останавливаться нельзя! Если приостановить взносы, сложный процент перестанет работать на ваш капитал.",
            
            eventIcon: this.cache.text.get("tree-icon"),
            
            primaryButtonText: "Продолжить вклады",
            secondaryButtonText: "Приостановить взносы",
            
            onPrimaryClick: () => {
                // Игрок делает правильный финансовый выбор:
                // ДНПС остается активным, сложный процент продолжит работать на полную мощность
                this.saveGame();
            },

            onSecondaryClick: () => {
                // Игрок поддается мифу и приостанавливает взносы:
                // накопления замирают, сложный процент больше не начисляется
                this.isTreePaused = true;
                this.treePausedAtAge = this.age;
                if (this.tree) this.tree.setAlpha(0.5);
                this.saveGame();
            }
        };

        this.uiHandler.showPopup(midGamePopup);
    }

    // Попап приостановки программы НСЖ из-за нехватки взноса
    showShieldPausePopup() {
        // Защита отключается сразу: следующий взнос оплатить не удалось
        this.toggleShieldPause(true);

        const pausePopup = {
            title: "Приостановка щита",
            subtitle: "Недостаточно яблок для продления",
            description:
                "Яблок не хватило на очередной взнос, поэтому активная защита отключается — от кризисов щит больше не спасёт. " +
                "Но программа не сгорает с потерями: накопления продолжают расти по сниженной ставке, а итоговая выплата придёт в изначально установленный срок. " +
                "Возобновить защиту можно кнопкой щита.",

            eventIcon: this.cache.text.get("shield-activation-icon"),

            primaryButtonText: "Понятно",

            onPrimaryClick: () => {

            },
        };

        this.uiHandler.showPopup(pausePopup);
    }

    // Попап кризисного события: Яблочная инфляция (Миф №1)
    showInflationCrisisPopup() {
        // Инфляция обесценивает только свободные яблоки на балансе.
        // Средства в ДНПС и НСЖ защищены доходностью программ.
        const inflationLoss = Math.min(this.apples, Math.floor(this.apples * 0.5));

        if (inflationLoss > 0) {
            this.updateApples(this.apples - inflationLoss, this.scale.width - 75, 0);
        }

        const descriptionText = inflationLoss > 0
            ? `Часть ваших яблок на счете обесценилась (-${inflationLoss} яблок). Яблоки, вложенные в дерево ДНПС и щит НСЖ, не были тронуты — они защищены доходностью программ.`
            : "Инфляция обесценивает наличные, но свободных яблок на счете не было. Яблоки, вложенные в дерево ДНПС и щит НСЖ, не пострадали — они защищены доходностью программ.";

        const inflationPopup = {
            title: "Предупреждение!",
            subtitle: "Яблочная инфляция!",
            description: descriptionText,
            
            eventIcon: this.cache.text.get("torn-bag-icon"),
            
            primaryButtonText: "Понятно",
            onPrimaryClick: () => {

            }
        };

        this.uiHandler.showPopup(inflationPopup);
    }


    // Приветственный экран
    showWelcomePopup() {
        let welcomePopup = {
            title: "Добро пожаловать!",
            subtitle: "Путь к финансовой независимости",
            description: `Вам предстоит пройти путь финансового становления. Грамотно распределяйте доходы, используйте инструменты долгосрочных инвестиций и защиты капитала, чтобы защитить свои сбережения от инфляции и кризисов к ${this.ageMax} годам!`,
            
            eventIcon: this.cache.text.get("start-game-icon"),
            
            primaryButtonText: "Начать игру",
            
            onPrimaryClick: () => {
                this.uiHandler.showHint("Нажимайте на дерево, чтобы ускорить процесс и заработать дополнительные яблоки!");
            }
        };

        this.uiHandler.showPopup(welcomePopup);
    }

    // Экран окончания игры
    showEndGamePopup() {
        const dnpsPayout = Math.max(0, Math.round(this.finalDnpsPayout || 0));
        const dnpsContributed = Math.max(0, Math.round(this.dnpsContributedApples || 0));
        const dnpsGrowth = Math.max(0, dnpsPayout - dnpsContributed);

        let finalRating = "Отличный результат!";
        if (this.apples < 1000) {
            finalRating = "Вам есть к чему стремиться! Попробуйте применить другую тактику финансового планирования.";
        } else if (this.apples >= 2000) {
            finalRating = "Великолепно! Вы настоящий мастер финансового планирования!";
        }

        const shieldSummaryLine = this.finalShieldPayout > 0
            ? `Выплата по щиту НСЖ: ${Math.round(this.finalShieldPayout)} яблок\n`
            : "";

        const dnpsSummaryLine = this.dnpsContributionCount > 0 || dnpsPayout > 0
            ? `Выплата по ДНПС: ${dnpsPayout} яблок (взносов: ${this.dnpsContributionCount}, процентный доход: ${dnpsGrowth})`
            : "Взносы по программе ДНПС не совершались.";

        const victoryPopup = {
            title: "Игра завершена!",
            subtitle: `Вы достигли возраста ${this.ageMax} лет!`,
            description:
                `Ваш итоговый капитал составил: ${this.apples} яблок\n(включая выплаты по программам).\n` +
                `${shieldSummaryLine}` +
                `${dnpsSummaryLine}\n\n` +
                `${finalRating}`,
            
            eventIcon: this.cache.text.get("income-upgrade-icon"),
            
            primaryButtonText: "К результатам",
            
            onPrimaryClick: () => {
                if (window.UIHandler && window.UIHandler.showResultScreen) {
                    window.UIHandler.showResultScreen(this.apples);
                }
            }
        };

        this.uiHandler.showPopup(victoryPopup);
    }
}