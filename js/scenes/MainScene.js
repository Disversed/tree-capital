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
        this.updateDelay = 10;  // Промежуток времени (мс)

        this.apples = 0; // Cчет игрока (кол-во яблок)
        this.ageMin = 18; // Уровень (возраст) в начале игры 
        this.age = this.ageMin; // Уровень (возраст) игрока
        this.ageMax = 60; // Уровень (возраст) окончания игры
        this.ageLevelProgress = 0.0; // Прогресс уровня (от 0.0 до 100.0). После перехода на новый уровень сбрасывается на 0.0
        this.ageLevelGainOnTap = 30.0; // Увеличение прогресса уровня за клик по дереву
        this.ageLevelGainOnDelay = 0.1; // Автоматическое увеличение прогресса уровня за промежуток времени
        this.isTreeActive = false; // Состояние роста дерева ДНПС 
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
        this.dnpsAccumulatedApples = 0; // Накоплено через программу ДНПС
        this.dnpsMinPercent = 1;
        this.dnpsMaxPercent = 10;

        // Хар-ки улучшений дохода
        this.incomeLevel = 1;
        this.incomeLevelUpCost = 200; // Кол-во яблок, необходимое для улучшения дохода
        this.ageLevelUpBonusApples = 100; // Кол-во яблок, получаемое игроком за новый уровень
        this.applesGainOnTap = 0; // Кол-во яблок, получаемое игроком за клик по дереву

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
                if (this.isShieldActive)
                    this.showShieldUpgradePopup()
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

        // Постепенное автоматическое накопление уровня
        this.time.addEvent({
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
                
        this.showWelcomePopup();
    }

    pauseGame() {
        this.scene.pause();

        this.children.list.forEach(child => {
            if (child.input) {
                child.disableInteractive();
            }
        });
    }

    resumeGame() {
        this.scene.resume();

        this.children.list.forEach(child => {
            if (child.setInteractive) {
                child.setInteractive();
            }
        });
    }

    endGame() {
        this.toggleShield(false, true);
        this.showEndGamePopup();
        if (window.UIHandler && window.UIHandler.showResultScreen) {
            this.pauseGame();
            window.UIHandler.showResultScreen(this.apples);
        }
    }



    // Событие клика на дерево ДНПС
    onTreeClicked(pointer) {
        this.tree.setScale(1);
        this.tree.setY(0);
        this.tweens.killTweensOf(this.tree);

        this.addAgeLevelProgress(this.ageLevelGainOnTap);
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
    updateApples(newApples, effectX = 0, effectY = 0) {
        let appleDiff = newApples - this.apples;
        if (appleDiff === 0)
            return;

        let effectSign = '+', effectColor = '#95C22A';
        if (appleDiff < 0) {
            effectSign = '';
            effectColor = '#c2482a';
        }

        if (appleDiff > 0) {
            appleDiff = appleDiff - Math.floor(appleDiff * this.incomeTax) + 
                Math.floor(this.treeFertilizingCostPerLevel * (this.isTreeActive ? this.incomeTax : 0)) + 
                Math.floor(this.shieldCostPerLevel * (this.isShieldActive && !this.isShieldPaused ? this.incomeTax : 0));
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
        this.ageLevelProgress += deltaProgress;

        if (this.ageLevelProgress >= 100) {
            this.ageLevelUp();
            return;
        }
        else {
            this.uiHandler.updatePlayerAgeBar(this.ageLevelProgress);
        }
    }

    // Поднять уровень (возраст)
    ageLevelUp() {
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

            // Смена текстур дерева (относительно года активации)
            const yearsPassed = this.age - this.ageTreeActivation;
            if (yearsPassed === 7) {
                this.tree.setTexture('growing-sapling-1');
            } else if (yearsPassed === 18) {
                this.tree.setTexture('growing-sapling-2');
            } else if (yearsPassed === 30) {
                this.tree.setTexture('strong-tree');
            }
        }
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

    // Активировать щит НСЖ
    toggleShield(isActive, isEarlyExit = false) {
        if (isActive === this.isShieldActive)
            return;

        if (isActive) {
            this.shieldDurationProgress = 100.0;
            this.shieldDurationCurrent = this.shieldDuration;
            this.shieldCumulativeBonusApples = 0;
            this.toggleShieldPause(false);

            this.uiHandler.updateShieldDurationBar(this.shieldDurationProgress);
            this.uiHandler.updateShieldDurationRemainCounter(this.shieldDurationCurrent);
            this.uiHandler.updateShieldCumulationCounter(this.shieldCumulativeBonusApples);
            
            this.showShieldDurationPopup();
        }
        else {
            let principal = this.shieldCumulativeBonusApples * (1 - this.shieldDurationProgress / 100);
            let interest = this.shieldInterestApples;

            if (isEarlyExit) {
                principal *= 0.5;
                interest *= 0.5;
            }

            this.showShieldCompletionPopup(principal, interest, isEarlyExit);
            this.hideShieldDurationPopup();
        }

        this.isShieldActive = isActive;
        this.shield.visible = isActive;
    }

    // Уменьшить длительность щита НСЖ
    decreaseShieldDurationOnLevelUp() {
        if (this.apples >= this.shieldCostPerLevel && !this.isShieldPaused) {
            this.updateApples(this.apples - this.shieldCostPerLevel, this.scale.width - 75, 0);
            this.shieldCumulativeBonusApples += this.shieldCostPerLevel;
            this.uiHandler.updateShieldCumulationCounter(this.shieldCumulativeBonusApples);
            
            const accruedInterest = Math.round(this.shieldCumulativeBonusApples * this.shieldInterestRate);
            this.shieldInterestApples += accruedInterest;
        } 
        else if (this.isShieldPaused) {
            const pausedInterest = Math.round(this.shieldCumulativeBonusApples * this.shieldPausedInterestRate);
            this.shieldInterestApples += pausedInterest;
        }
        else {
            this.showShieldPausePopup(true)
            return;
        }

        this.shieldDurationCurrent -= 1;
        this.shieldDurationProgress = this.shieldDurationCurrent / this.shieldDuration * 100;
        
        if (this.shieldDurationCurrent <= 0) {
            this.toggleShield(false);
            return;
        }
        else {
            this.uiHandler.updateShieldDurationBar(this.shieldDurationProgress);
            this.uiHandler.updateShieldDurationRemainCounter(this.shieldDurationCurrent);
        }
    }


    // Попап для включения щита НСЖ
    showShieldActivationPopup() {
        let selectedCost = Math.min(Math.max(this.shieldCostPerLevel || 100, this.shieldMinCost), this.shieldMaxCost);
        const canAfford = this.apples >= selectedCost;

        const popupShieldActivation = {
            title: "Щит НСЖ",
            subtitle: "НСЖ (Накопительное страхование жизни)",
            description:
                "Работает как 2 в 1: защищает капитал при негативных событиях и гарантированно возвращает накопления с приростом в конце срока. Выберите комфортный размер взноса за год.",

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
                    this.toggleShield(true);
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
                "Измените сумму регулярного взноса за год. Чем выше взнос, тем крупнее итоговая выплата с процентами по окончании срока программы.",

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
                } else {
                    alert("Недостаточно яблок для выбранного размера взноса НСЖ!");
                }
            }
        };

        this.uiHandler.showPopup(popupShieldUpgrade);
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

        const descriptionText =
            `Накоплено взносами: ${principal} яблок\n` +
            `Начислено процентов: +${interest} яблок\n` +
            `Итоговая выплата: ${totalPayout} яблок`;

        const completionPopup = {
            title: titleText,
            subtitle: subtitleText,
            description: descriptionText,

            eventIcon: this.cache.text.get("shield-upgrade-icon"),

            primaryButtonText: "Забрать выплату",
            primaryButtonIcon: this.cache.text.get("apple-icon"),

            onPrimaryClick: () => {
                this.updateApples(this.apples + totalPayout, this.scale.width - 75, 0);
                this.shieldCumulativeBonusApples = 0;
                this.shieldInterestApples = 0;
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

        const dnpsUpgradePopup = {
            title: "Настройка взноса ДНПС",
            subtitle: "Добровольное накопительное пенсионное страхование",
            description:
                "Выберите долю взноса (от 1% до 10%), которая будет направляться на взнос по программе ДНПС. Чем выше доля, тем быстрее растёт капитал, но меньше свободных яблок остаётся на руках.",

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
                        primaryBtnText.innerText = `Удобрять за ${currentCost}`;
                    }
                    if (primaryBtn) {
                        primaryBtn.classList.toggle("disabled", !affordableNow);
                    }
                }
            },

            primaryButtonText: `Удобрять за ${currentCost}`,
            primaryButtonIcon: this.cache.text.get("apple-icon"),
            primaryButtonIsActive: canAfford,
            secondaryButtonText: "Отмена",

            onPrimaryClick: (sliderValue) => {
                const finalPercent = Number(sliderValue) || selectedPercent;
                const finalCost = calcContribution(finalPercent);

                if (this.apples >= finalCost) {
                    this.dnpsContributionPercent = finalPercent;
                    this.treeFertilizingCostPerLevel = finalCost;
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
        let totalContribution = this.treeFertilizingCostPerLevel;
        totalContribution += this.isShieldActive ? this.shieldCostPerLevel : 0;

        if (this.apples >= totalContribution) {
            this.updateApples(this.apples - this.treeFertilizingCostPerLevel, this.scale.width - 75, 0);
            this.dnpsContributionCount += 1;
            this.dnpsAccumulatedApples += this.treeFertilizingCostPerLevel;
        } 
        else if (this.apples >= this.treeFertilizingCostPerLevel && !this.isShieldPaused) {
            this.showShieldPausePopup(true);
        }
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
            subtitle: "ДНПС (Добровольное накопительное пенсионное страхование)",
            description:
                "Выберите долю взноса (от 1% до 10%). Регулярные отчисления и сложный процент со временем превращают ранние взносы в заметный капитал к зрелому возрасту.",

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
                    this.ageTreeActivation = this.age;
                    this.treeFertilizingCostPerLevel = finalCost;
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
        const hasActivePrograms = this.isTreeActive || (this.isShieldActive && !this.isShieldPaused);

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

        if (this.isShieldActive) {
            actualLoss = Math.floor(baseLoss * (1 - this.shieldInsurancePayoutPercent));
        }

        if (type === 0) {
            title = "Предупреждение!";
            subtitle = "Торнадо повредил ваши запасы!";
            iconKey = "tornado-icon";
            
            if (this.isShieldActive) {
                description = `Торнадо попытался разорвать ваши яблоки, но щит НСЖ спас ${this.shieldInsurancePayoutPercent * 100}% урожая.\n(-${actualLoss} яблок)`;
            } else {
                description = `Торнадо разорвал ваши запасы! Без защиты НСЖ вы несете полные потери.\n(-${actualLoss} яблок)`;
            }
        } else if (type === 1) {
            title = "Предупреждение!";
            subtitle = "Непредвиденный засушливый сезон!";
            iconKey = "torn-bag-icon";

            if (this.isShieldActive) {
                description = `Некоторые запасы ваших яблок были испорчены, но щит НСЖ спас ${this.shieldInsurancePayoutPercent * 100}% урожая.\n(-${actualLoss} яблок)`;
            } else {
                description = `Засуха испортила ваши запасы яблок! Без защиты НСЖ вы потеряли весь урожай этого сезона.\n(-${actualLoss} яблок)`;
            }
        }

        this.updateApples(this.apples - actualLoss, this.scale.width - 75, 0);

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
            description: "Кажется, что до финиша еще далеко и можно сделать паузу в накоплениях ДНПС. Но именно сейчас закладывается фундамент вашего будущего капитала - останавливаться нельзя!",
            
            eventIcon: this.cache.text.get("tree-icon"),
            
            primaryButtonText: "Продолжить вклады",
            secondaryButtonText: "Сделать паузу",
            
            onPrimaryClick: () => {
                // Игрок делает правильный финансовый выбор:
                // ДНПС остается активным, сложный процент продолжит работать на полную мощность
            },

            onSecondaryClick: () => {
                // Игрок поддается мифу и делает паузу:
                // Приостанавливаем активный рост ДНПС
                this.isTreeActive = false;
            }
        };

        this.uiHandler.showPopup(midGamePopup);
    }

    // Попап приостановки программы НСЖ
    showShieldPausePopup(isInsufficientFunds = false) {
        let titleText = "Приостановка щита";
        let subtitleText = "Приостановка программы НСЖ";
        let descriptionText =
            "Если приостановить программу НСЖ сейчас, активная защита щита перестанет действовать — от кризисов он больше не спасёт. Зато накопления не сгорают: на них продолжит капать процент, а вся сумма с процентами будет выплачена после окончания изначально заданного срока.";

        let primaryText = "Оставить защиту";
        let secondaryText = "Приостановить программу";

        if (isInsufficientFunds) {
            subtitleText = "Недостаточно яблок для продления";
            descriptionText =
                "Яблок не хватило на продление щита, поэтому активная защита отключается. Но программа не сгорает с потерями: процент на накопления продолжит капать, а итоговая выплата с процентами придёт в изначально установленный срок.";

            primaryText = "Понятно";
            secondaryText = null;
        }

        const pausePopup = {
            title: titleText,
            subtitle: subtitleText,
            description: descriptionText,

            eventIcon: this.cache.text.get("shield-activation-icon"),

            primaryButtonText: primaryText,
            secondaryButtonText: secondaryText,

            onPrimaryClick: () => {
                
            },
        };

        this.toggleShieldPause(true);
        this.uiHandler.showPopup(pausePopup);
    }

    // Попап кризисного события: Яблочная инфляция (Миф №1)
    showInflationCrisisPopup() {
        const inflationLoss = Math.floor(this.apples * 0.5); // Ущерб от инфляции по макету
        
        // Инфляция бьет по свободным яблокам на балансе игрока, 
        // но средства в ДНПС или под щитом НСЖ защищены индексацией.
        // Если свободных яблок меньше, списываем сколько есть (до 0).
        if (this.apples > 0) {
            this.updateApples(this.apples - inflationLoss, this.scale.width - 75, 0);
        }

        let inflationPopup = {
            title: "Предупреждение!",
            subtitle: "Яблочная инфляция!",
            description: `Часть ваших яблок на счете засохла (-${inflationLoss} яблок). Яблоки вложенные в дерево ДНПС и щит НСЖ не были тронуты, так как защищены индексацией/процентом.`,
            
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
        const dnpsSaved = Math.max(0, Math.round(this.dnpsAccumulatedApples || 0));

        let finalRating = "Отличный результат!";
        if (this.apples < 1000) {
            finalRating = "Вам есть к чему стремиться! Попробуйте применить другую тактику финансового планирования.";
        } else if (this.apples >= 2000) {
            finalRating = "Великолепно! Вы настоящий мастер финансового планирования!";
        }

        const dnpsSummaryLine = this.dnpsContributionCount > 0 || dnpsSaved > 0
            ? `Накоплено с помощью ДНПС: ${dnpsSaved} яблок (взносов: ${this.dnpsContributionCount})`
            : "Взносы по программе ДНПС не совершались.";

        let victoryPopup = {
            title: "Игра завершена!",
            subtitle: `Вы достигли возраста ${this.ageMax} лет!`,
            description:
                `Ваш итоговый капитал составил: ${this.apples} яблок.\n` +
                `${dnpsSummaryLine}\n\n` +
                `${finalRating}`,
            
            eventIcon: this.cache.text.get("income-upgrade-icon"),
            
            primaryButtonText: "К результатам",
            
            onPrimaryClick: () => {

            }
        };

        this.uiHandler.showPopup(victoryPopup);
    }
}